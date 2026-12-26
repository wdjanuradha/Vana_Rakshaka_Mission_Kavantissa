// Upgraded Semi-Realistic Sri Lankan Dry-Zone Wildlife Sanctuary
// Features Three.js Physical Sky (Golden Hour <-> Moonlit Night), PBR terrain &
// laterite red-earth road ribbon, multi-branched gnarled trees with swaying alpha foliage,
// 1,650+ swaying grass tufts/ferns, displaced mossy boulders, animated reflective wewa,
// ambient soaring birds, golden dust motes / night fireflies, and Stage 1 mission landmarks.

import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import {
  createTerrainDetailPBR,
  createLateriteRoadPBR,
  createBarkPBR,
  createFoliageAlphaTexture,
  createGrassTuftAlphaTexture,
  createGraniteMossPBR,
  createWoodPlankPBR,
  createElephantTracksTexture,
} from './textures.js';

function createRNG(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Lightweight geometry merger for custom multi-branched trunks & grass tufts
function mergeGeometries(geos) {
  const nonIndexed = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  let totalVerts = 0;
  for (const g of nonIndexed) totalVerts += g.attributes.position.count;

  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);

  let offset = 0;
  for (const g of nonIndexed) {
    const p = g.attributes.position.array;
    const n = g.attributes.normal.array;
    const u = g.attributes.uv ? g.attributes.uv.array : null;
    const count = g.attributes.position.count;

    pos.set(p, offset * 3);
    norm.set(n, offset * 3);
    if (u) uv.set(u, offset * 2);
    offset += count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return merged;
}

// Attach subtle GPU vertex wind sway to grass & foliage materials
function applyWindSway(material, windUniform, strength = 0.14, heightFactor = 1.0) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWindTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float swayH = max(0.0, transformed.y * ${heightFactor.toFixed(2)});
        #ifdef USE_INSTANCING
          vec3 instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 instPos = vec3(0.0);
        #endif
        float wave = sin(uWindTime * 1.9 + instPos.x * 0.27 + instPos.z * 0.21 + transformed.x * 1.5);
        transformed.x += wave * ${strength.toFixed(3)} * swayH;
        transformed.z += cos(uWindTime * 1.45 + instPos.z * 0.3) * ${(strength * 0.55).toFixed(3)} * swayH;`
      );
  };
}

export class SanctuaryWorld {
  constructor(scene) {
    this.scene = scene;
    this.worldSize = 360;
    this.halfWorld = 180;
    this.playableRadius = 158;
    this.waterY = -0.38;

    // Scenic Kavantissa Wewa (Reservoir)
    this.wewaCenter = new THREE.Vector2(38, -36);
    this.wewaRadius = 31;

    // Day/Night state (0 = Golden Hour, 1 = Moonlit Night)
    this.targetNight = 0;
    this.nightFactor = 0;
    this.windUniform = { value: 0 };
    this.elapsed = 0;

    // Spatial hash for fast static collision checks
    this.colliders = [];
    this.gridCellSize = 12;
    this.colliderGrid = new Map();

    // Key Mission 1 & Sanctuary Coordinates
    this.missionPoints = {
      beatOffice: new THREE.Vector3(-11, 0, 10),
      jeepSpawn: new THREE.Vector3(1.8, 0, 9.0),
      trailhead: new THREE.Vector3(74, 0, -90),      // ~185m drive along red-earth trail
      overlook: new THREE.Vector3(50, 0, -64),       // ~36m on-foot jungle hike from trailhead
      footprints: new THREE.Vector3(48.5, 0, -62.5), // Fresh elephant tracks on wewa shore
    };

    // Landmarks for compass, location HUD & minimap
    this.landmarks = [
      { id: 'beatOffice', icon: '🏠', en: 'Forest Beat Office', si: 'වනජීවී බීට් කාර්යාලය', x: -11, z: 10, radius: 22 },
      { id: 'wewa', icon: '💧', en: 'Kavantissa Wewa', si: 'කාවන්තිස්ස වැව', x: 38, z: -36, radius: 44 },
      { id: 'trailhead', icon: '🚧', en: 'Deep Jungle Trailhead', si: 'ඝන වන පිවිසුම', x: 74, z: -90, radius: 18 },
      { id: 'overlook', icon: '🐾', en: 'Wewa Viewpoint Overlook', si: 'වැව් නිරීක්ෂණ ස්ථානය', x: 50, z: -64, radius: 16 },
      { id: 'ruins', icon: '🏛️', en: 'Ancient Kavantissa Ruins', si: 'පුරාණ කාවන්තිස්ස නටබුන්', x: -58, z: -70, radius: 26 },
      { id: 'rockOutcrop', icon: '🪨', en: 'Granite Rock Knoll', si: 'ගල් තලාව', x: -74, z: 50, radius: 24 },
    ];

    this.nightLanterns = [];
    this.instancedGroups = {};
    this.birds = [];
    this.waterMesh = null;
    this.waterBasePos = null;
    this.motes = null;
    this.stars = null;

    // Generate shared procedural PBR textures once
    this.pbr = {
      terrain: createTerrainDetailPBR(),
      road: createLateriteRoadPBR(),
      bark: createBarkPBR(),
      foliageAlpha: createFoliageAlphaTexture(),
      grassAlpha: createGrassTuftAlphaTexture(),
      granite: createGraniteMossPBR(),
      wood: createWoodPlankPBR(),
      elephantTracks: createElephantTracksTexture(),
    };

    // Build patrol road & footpath lookup grids first
    this._buildPathsData();
    this._setupPhysicalSkyAndLighting();
    this._buildTerrain();
    this._buildLateriteRoadRibbon();
    this._buildWewaWaterAndShore();
    this._buildBeatOffice();
    this._buildDeepJungleBarrier();
    this._buildWewaOverlookAndTracks();
    this._buildAncientRuins();
    this._buildGraniteOutcrop();
    this._populateOrganicDryZoneFlora();
    this._populateSwayingGrassField();
    this._buildSoaringBirds();
    this._buildDustMotesAndFireflies();

    // Sync exact ground Y onto mission points
    for (const key of Object.keys(this.missionPoints)) {
      const p = this.missionPoints[key];
      p.y = this.getHeightAt(p.x, p.z);
    }
  }

  _buildPathsData() {
    // Winding red-earth 4x4 patrol loop (~185m scenic drive from Beat Office to Deep Jungle Trailhead)
    const roadPts = [
      new THREE.Vector3(2, 0, 10),
      new THREE.Vector3(28, 0, 26),
      new THREE.Vector3(68, 0, 30),
      new THREE.Vector3(102, 0, 6),
      new THREE.Vector3(110, 0, -34),
      new THREE.Vector3(98, 0, -72),
      new THREE.Vector3(74, 0, -90), // Deep Jungle Trailhead / Barrier
      new THREE.Vector3(26, 0, -104),
      new THREE.Vector3(-34, 0, -92),
      new THREE.Vector3(-76, 0, -52),
      new THREE.Vector3(-88, 0, 10),
      new THREE.Vector3(-56, 0, 60),
      new THREE.Vector3(-12, 0, 56),
      new THREE.Vector3(2, 0, 32),
    ];

    this.trackCurve = new THREE.CatmullRomCurve3(roadPts, true, 'catmullrom', 0.5);
    this.trackSamples = this.trackCurve.getSpacedPoints(260);

    // Narrow on-foot jungle recon footpath from Deep Jungle Barrier (74, -90) to Wewa Overlook (50, -64)
    const footPts = [
      new THREE.Vector3(74, 0, -90),
      new THREE.Vector3(66, 0, -82),
      new THREE.Vector3(59, 0, -73),
      new THREE.Vector3(50, 0, -64),
    ];
    this.footpathCurve = new THREE.CatmullRomCurve3(footPts, false);
    this.footpathSamples = this.footpathCurve.getSpacedPoints(48);

    // Precompute Wewa shoreline contour for the Radar Minimap
    this.wewaContour = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const wobble = 1.0 + 0.14 * Math.sin(a * 2.0 + 0.6) + 0.08 * Math.cos(a * 3.0 - 0.5);
      const r = this.wewaRadius * wobble;
      this.wewaContour.push({
        x: this.wewaCenter.x + Math.cos(a) * r,
        z: this.wewaCenter.z + Math.sin(a) * r,
      });
    }

    // 128x128 fast O(1) distance grids for road & footpath
    this.gridRes = 128;
    this.trackDistGrid = new Float32Array(this.gridRes * this.gridRes);
    this.footDistGrid = new Float32Array(this.gridRes * this.gridRes);

    for (let gz = 0; gz < this.gridRes; gz++) {
      const wz = -this.halfWorld + (gz / (this.gridRes - 1)) * this.worldSize;
      for (let gx = 0; gx < this.gridRes; gx++) {
        const wx = -this.halfWorld + (gx / (this.gridRes - 1)) * this.worldSize;
        let minR2 = 1e9;
        for (let i = 0; i < this.trackSamples.length; i++) {
          const dx = wx - this.trackSamples[i].x;
          const dz = wz - this.trackSamples[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < minR2) minR2 = d2;
        }
        let minF2 = 1e9;
        for (let i = 0; i < this.footpathSamples.length; i++) {
          const dx = wx - this.footpathSamples[i].x;
          const dz = wz - this.footpathSamples[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < minF2) minF2 = d2;
        }
        const idx = gz * this.gridRes + gx;
        this.trackDistGrid[idx] = Math.sqrt(minR2);
        this.footDistGrid[idx] = Math.sqrt(minF2);
      }
    }
  }

  _sampleGrid(grid, x, z) {
    const u = ((x + this.halfWorld) / this.worldSize) * (this.gridRes - 1);
    const v = ((z + this.halfWorld) / this.worldSize) * (this.gridRes - 1);
    const x0 = Math.max(0, Math.min(this.gridRes - 2, Math.floor(u)));
    const z0 = Math.max(0, Math.min(this.gridRes - 2, Math.floor(v)));
    const fx = Math.max(0, Math.min(1, u - x0));
    const fz = Math.max(0, Math.min(1, v - z0));

    const idx = z0 * this.gridRes + x0;
    const d00 = grid[idx];
    const d10 = grid[idx + 1];
    const d01 = grid[idx + this.gridRes];
    const d11 = grid[idx + this.gridRes + 1];
    const a = d00 + (d10 - d00) * fx;
    const b = d01 + (d11 - d01) * fx;
    return a + (b - a) * fz;
  }

  getTrackDistance(x, z) {
    return this._sampleGrid(this.trackDistGrid, x, z);
  }

  getFootpathDistance(x, z) {
    return this._sampleGrid(this.footDistGrid, x, z);
  }

  _wewaNormalizedDist(x, z) {
    const dx = x - this.wewaCenter.x;
    const dz = z - this.wewaCenter.z;
    const angle = Math.atan2(dz, dx);
    const wobble =
      1.0 +
      0.14 * Math.sin(angle * 2.0 + 0.6) +
      0.08 * Math.cos(angle * 3.0 - 0.5);
    const r = this.wewaRadius * wobble;
    return Math.sqrt(dx * dx + dz * dz) / r;
  }

  getHeightAt(x, z) {
    // Organic rolling dry-zone contours
    let h =
      Math.sin(x * 0.022) * Math.cos(z * 0.02) * 2.0 +
      Math.sin((x + z) * 0.048) * 0.72 +
      Math.cos(x * 0.082 - z * 0.065) * 0.32;

    // Scenic Granite Knoll (SW)
    const knollDist = Math.hypot(x + 74, z - 50);
    if (knollDist < 36) {
      h += (1 - smoothstep(4, 36, knollDist)) * 5.0;
    }

    // Perimeter hills framing the horizon
    const edgeDist = Math.hypot(x, z);
    if (edgeDist > 142) {
      h += smoothstep(142, 180, edgeDist) * 11.5;
    }

    // Beat Office flat clearing
    const beatDist = Math.hypot(x + 7, z - 10);
    if (beatDist < 22) {
      const f = 1 - smoothstep(10, 22, beatDist);
      h = h * (1 - f) + 0.45 * f;
    }

    // Ancient Ruins terrace
    const ruinsDist = Math.hypot(x + 58, z + 70);
    if (ruinsDist < 22) {
      const f = 1 - smoothstep(9, 22, ruinsDist);
      h = h * (1 - f) + 1.2 * f;
    }

    // Wewa basin & gently elevated earthen bund
    const wd = this._wewaNormalizedDist(x, z);
    if (wd < 1.38) {
      if (wd < 1.05) {
        const basin = 1 - smoothstep(0.32, 1.05, wd);
        const shoreBlend = 1 - smoothstep(0.84, 1.15, wd);
        h = h * (1 - shoreBlend) + (this.waterY - 2.15 * basin + 0.34 * (1 - basin)) * shoreBlend;
      } else {
        const bund = Math.sin(((wd - 1.05) / 0.33) * Math.PI);
        h += bund * 0.65;
      }
    }

    // Gentle flattening along the Wewa Overlook ledge
    const ovDist = Math.hypot(x - 50, z + 64);
    if (ovDist < 12) {
      const f = 1 - smoothstep(4, 12, ovDist);
      h = h * (1 - f) + (this.waterY + 0.62) * f;
    }

    // Smoothly grade the red-earth 4x4 patrol road
    const td = this.getTrackDistance(x, z);
    if (td < 7.5) {
      const trackFlat = 1 - smoothstep(3.2, 7.5, td);
      const smoothBase = Math.max(this.waterY + 0.68, h * 0.55 + 0.42);
      h = h * (1 - trackFlat) + smoothBase * trackFlat;
    }

    return h;
  }

  getSurfaceType(x, z) {
    const h = this.getHeightAt(x, z);
    if (h < this.waterY + 0.1) return 'water';
    if (this.getTrackDistance(x, z) < 4.2 || this.getFootpathDistance(x, z) < 1.9) return 'gravel';
    return 'grass';
  }

  isDeepWater(x, z) {
    return this.getHeightAt(x, z) < this.waterY - 0.52;
  }

  getNearestLocation(x, z, lang = 'en') {
    let best = null;
    let bestDist = Infinity;
    for (const lm of this.landmarks) {
      const d = Math.hypot(x - lm.x, z - lm.z);
      if (d < lm.radius && d < bestDist) {
        best = lm;
        bestDist = d;
      }
    }
    if (best) return lang === 'si' ? best.si : best.en;
    return lang === 'si' ? 'වියළි කලාපීය වන අඩවිය' : 'Dry-Zone Jungle Sanctuary';
  }

  addCollider(x, z, radius, kind = 'solid') {
    const col = { x, z, radius, kind };
    this.colliders.push(col);
    const minCx = Math.floor((x - radius) / this.gridCellSize);
    const maxCx = Math.floor((x + radius) / this.gridCellSize);
    const minCz = Math.floor((z - radius) / this.gridCellSize);
    const maxCz = Math.floor((z + radius) / this.gridCellSize);
    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const key = `${cx},${cz}`;
        if (!this.colliderGrid.has(key)) this.colliderGrid.set(key, []);
        this.colliderGrid.get(key).push(col);
      }
    }
  }

  resolveCollision(pos, entityRadius, isVehicle = false) {
    let hit = false;
    const minCx = Math.floor((pos.x - entityRadius - 4) / this.gridCellSize);
    const maxCx = Math.floor((pos.x + entityRadius + 4) / this.gridCellSize);
    const minCz = Math.floor((pos.z - entityRadius - 4) / this.gridCellSize);
    const maxCz = Math.floor((pos.z + entityRadius + 4) / this.gridCellSize);
    const checked = new Set();

    for (let cx = minCx; cx <= maxCx; cx++) {
      for (let cz = minCz; cz <= maxCz; cz++) {
        const bucket = this.colliderGrid.get(`${cx},${cz}`);
        if (!bucket) continue;
        for (const col of bucket) {
          if (checked.has(col)) continue;
          checked.add(col);
          // Vehicle-only barrier posts let the officer squeeze past on foot!
          if (col.kind === 'vehicle_barrier' && !isVehicle) continue;

          const dx = pos.x - col.x;
          const dz = pos.z - col.z;
          const minDist = entityRadius + col.radius;
          const d2 = dx * dx + dz * dz;
          if (d2 < minDist * minDist && d2 > 1e-6) {
            const d = Math.sqrt(d2);
            const push = minDist - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
            hit = true;
          }
        }
      }
    }

    const r = Math.hypot(pos.x, pos.z);
    if (r > this.playableRadius) {
      const scale = this.playableRadius / r;
      pos.x *= scale;
      pos.z *= scale;
      hit = true;
    }

    return hit;
  }

  _setupPhysicalSkyAndLighting() {
    // Atmospheric Golden-Hour Fog matching Sri Lankan dry-zone horizon haze
    this.fog = new THREE.FogExp2(0xdcc29a, 0.0052);
    this.scene.fog = this.fog;

    // Three.js Physical Sky Addon
    this.sky = new Sky();
    this.sky.scale.setScalar(650);
    this.scene.add(this.sky);

    const skyUniforms = this.sky.material.uniforms;
    skyUniforms['turbidity'].value = 8.2;
    skyUniforms['rayleigh'].value = 2.15;
    skyUniforms['mieCoefficient'].value = 0.0075;
    skyUniforms['mieDirectionalG'].value = 0.85;

    this.sunVector = new THREE.Vector3();
    this._updateSkySunPosition(0);

    // Night Sky Backdrop Sphere (smoothly fades in when nightFactor > 0.3)
    const nightGeo = new THREE.SphereGeometry(285, 24, 16);
    this.nightDomeMat = new THREE.MeshBasicMaterial({
      color: 0x071222,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.nightDome = new THREE.Mesh(nightGeo, this.nightDomeMat);
    this.scene.add(this.nightDome);

    // Luminous Moon Disc
    this.moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(13, 28),
      new THREE.MeshBasicMaterial({ color: 0xe3efff, fog: false, transparent: true, opacity: 0 })
    );
    this.moonDisc.position.set(-125, 132, -108);
    this.moonDisc.lookAt(0, 0, 0);
    this.scene.add(this.moonDisc);

    // Twinkling Night Starfield
    const starCount = 520;
    const starPos = new Float32Array(starCount * 3);
    const rng = createRNG(101);
    for (let i = 0; i < starCount; i++) {
      const theta = rng() * Math.PI * 2;
      const phi = rng() * Math.PI * 0.44;
      const rad = 265;
      starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = rad * Math.cos(phi) + 12;
      starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xeaf4ff,
      size: 1.8,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);

    // Cool sky / warm tropical earth Hemisphere ambient fill
    this.hemiLight = new THREE.HemisphereLight(0xbcdbf7, 0x6b5638, 0.85);
    this.scene.add(this.hemiLight);

    // Warm Golden-Hour Directional Sunlight casting crisp 2048x2048 PCFSoft shadows
    this.sunLight = new THREE.DirectionalLight(0xffcf88, 2.35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    const sc = 68;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.03;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Silvery Moonlight for Night Ops
    this.moonLight = new THREE.DirectionalLight(0x82b0e8, 0.0);
    this.moonLight.position.set(-70, 86, -55);
    this.scene.add(this.moonLight);
  }

  _updateSkySunPosition(n) {
    // Golden Hour elevation = 13 deg -> dips smoothly below horizon at night (-6 deg)
    const elevation = THREE.MathUtils.lerp(13.5, -5.5, n);
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(58);
    this.sunVector.setFromSphericalCoords(1, phi, theta);
    this.sky.material.uniforms['sunPosition'].value.copy(this.sunVector);
  }

  _buildTerrain() {
    const segs = 152;
    const geo = new THREE.PlaneGeometry(this.worldSize, this.worldSize, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cTrack = new THREE.Color(0xaa532d);      // Laterite red-earth
    const cTrackEdge = new THREE.Color(0xbc7c46);  // Dusty ochre verge
    const cFootpath = new THREE.Color(0x9a6539);   // Jungle dirt footpath
    const cGrass1 = new THREE.Color(0x4b6e2e);     // Lush mossy green
    const cGrass2 = new THREE.Color(0x365224);     // Deep dry-evergreen shade
    const cDryScrub = new THREE.Color(0x7c7e3f);   // Warm dry savanna patch
    const cSand = new THREE.Color(0xcab07b);       // Wewa sandy shoreline
    const cMud = new THREE.Color(0x4d4330);        // Tank silt bed
    const cRock = new THREE.Color(0x6e6a60);       // Granite knoll soil
    const temp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getHeightAt(x, z);
      pos.setY(i, y);

      const n = 0.5 + 0.5 * Math.sin(x * 0.065) * Math.cos(z * 0.065);
      temp.copy(cGrass1).lerp(cGrass2, n);

      const dryPatch = 0.5 + 0.5 * Math.sin(x * 0.032 + 1.4) * Math.sin(z * 0.038);
      if (dryPatch > 0.6) {
        temp.lerp(cDryScrub, (dryPatch - 0.6) * 1.65);
      }

      if (y > 3.4) {
        temp.lerp(cRock, smoothstep(3.4, 6.0, y) * 0.7);
      }

      if (y < this.waterY + 0.95) {
        const sandT = 1 - smoothstep(this.waterY - 0.1, this.waterY + 0.95, y);
        temp.lerp(cSand, sandT * 0.88);
      }
      if (y < this.waterY - 0.15) {
        const mudT = 1 - smoothstep(this.waterY - 1.15, this.waterY - 0.15, y);
        temp.lerp(cMud, mudT * 0.88);
      }

      // Beat Office red-earth courtyard
      const beatDist = Math.hypot(x + 6, z - 10);
      if (beatDist < 14) {
        const bT = 1 - smoothstep(6, 14, beatDist);
        temp.lerp(cTrackEdge, bT * 0.8);
      }

      // Narrow on-foot jungle trail to Wewa Overlook
      const fd = this.getFootpathDistance(x, z);
      if (fd < 3.0) {
        const fT = 1 - smoothstep(1.1, 3.0, fd);
        temp.lerp(cFootpath, fT * 0.88);
      }

      // Patrol Road verges & base tint
      const td = this.getTrackDistance(x, z);
      if (td < 6.4) {
        const vergeT = 1 - smoothstep(3.4, 6.4, td);
        const coreT = 1 - smoothstep(2.4, 4.0, td);
        temp.lerp(cTrackEdge, vergeT * 0.84);
        temp.lerp(cTrack, coreT * 0.92);
      }

      colors[i * 3] = temp.r;
      colors[i * 3 + 1] = temp.g;
      colors[i * 3 + 2] = temp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.pbr.terrain.map,
      bumpMap: this.pbr.terrain.bumpMap,
      bumpScale: 0.22,
      roughness: 0.92,
      metalness: 0.02,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
  }

  // Smooth UV-mapped Laterite Red-Earth Patrol Road Ribbon with tire tracks & gravel grain
  _buildLateriteRoadRibbon() {
    const count = this.trackSamples.length;
    const roadHalfWidth = 3.25;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    let distAccum = 0;
    for (let i = 0; i <= count; i++) {
      const idx = i % count;
      const p = this.trackSamples[idx];
      const pNext = this.trackSamples[(idx + 1) % count];
      const pPrev = this.trackSamples[(idx - 1 + count) % count];

      if (i > 0) {
        distAccum += Math.hypot(p.x - pPrev.x, p.z - pPrev.z);
      }

      const tx = pNext.x - pPrev.x;
      const tz = pNext.z - pPrev.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;

      const lx = p.x + nx * roadHalfWidth;
      const lz = p.z + nz * roadHalfWidth;
      const rx = p.x - nx * roadHalfWidth;
      const rz = p.z - nz * roadHalfWidth;

      const ly = this.getHeightAt(lx, lz) + 0.035;
      const ry = this.getHeightAt(rx, rz) + 0.035;

      positions.push(lx, ly, lz, rx, ry, rz);
      normals.push(0, 1, 0, 0, 1, 0);
      const vCoord = distAccum * 0.14;
      uvs.push(0, vCoord, 1, vCoord);

      if (i < count) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: this.pbr.road.map,
      bumpMap: this.pbr.road.bumpMap,
      bumpScale: 0.16,
      roughnessMap: this.pbr.road.roughnessMap,
      roughness: 0.9,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });

    const roadMesh = new THREE.Mesh(geo, mat);
    roadMesh.receiveShadow = true;
    this.scene.add(roadMesh);
  }

  _buildWewaWaterAndShore() {
    const planeGeo = new THREE.PlaneGeometry(this.wewaRadius * 2.5, this.wewaRadius * 2.5, 42, 42);
    planeGeo.rotateX(-Math.PI / 2);
    this.waterBasePos = Float32Array.from(planeGeo.attributes.position.array);

    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x226875,
      roughness: 0.09,
      metalness: 0.62,
      transparent: true,
      opacity: 0.88,
    });

    this.waterMesh = new THREE.Mesh(planeGeo, this.waterMat);
    this.waterMesh.position.set(this.wewaCenter.x, this.waterY, this.wewaCenter.z);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Lotus pads & blooming pink Sri Lankan water lilies
    const rng = createRNG(404);
    const padGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.04, 12);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7b35, roughness: 0.6 });
    const petalGeo = new THREE.ConeGeometry(0.16, 0.22, 7);
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xf7b2cc, roughness: 0.45 });

    const padCount = 52;
    const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const flowers = new THREE.InstancedMesh(petalGeo, petalMat, 18);
    const dummy = new THREE.Object3D();

    let placed = 0;
    let fPlaced = 0;
    for (let attempt = 0; attempt < 300 && placed < padCount; attempt++) {
      const ang = rng() * Math.PI * 2;
      const dist = this.wewaRadius * (0.55 + rng() * 0.38);
      const px = this.wewaCenter.x + Math.cos(ang) * dist;
      const pz = this.wewaCenter.z + Math.sin(ang) * dist;
      const h = this.getHeightAt(px, pz);
      if (h < this.waterY - 0.14 && h > this.waterY - 1.35) {
        const s = 0.6 + rng() * 0.72;
        dummy.position.set(px, this.waterY + 0.03, pz);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(s, 1, s);
        dummy.updateMatrix();
        pads.setMatrixAt(placed++, dummy.matrix);

        if (fPlaced < 18 && rng() > 0.62) {
          dummy.position.set(px, this.waterY + 0.14, pz);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flowers.setMatrixAt(fPlaced++, dummy.matrix);
        }
      }
    }
    pads.count = placed;
    flowers.count = fPlaced;
    this.scene.add(pads, flowers);
  }

  _makeSignTexture(titleTop, titleBottom, bgHex = '#1b4328', borderHex = '#e6bd64') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);
    ctx.fillStyle = '#f6f3e8';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(titleTop, 256, 66);
    ctx.fillStyle = borderHex;
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText(titleBottom, 256, 118);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildBeatOffice() {
    const ox = -11;
    const oz = 10;
    const oy = this.getHeightAt(ox, oz);

    const group = new THREE.Group();
    group.position.set(ox, oy, oz);
    group.rotation.y = Math.PI * 0.42;

    const woodPlankMat = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      bumpMap: this.pbr.wood.bumpMap,
      bumpScale: 0.12,
      roughness: 0.86,
    });
    const woodDark = new THREE.MeshStandardMaterial({ color: 0x4b311d, roughness: 0.88 });
    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.pbr.granite.map,
      bumpMap: this.pbr.granite.bumpMap,
      bumpScale: 0.14,
      roughness: 0.92,
    });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8d3b25, roughness: 0.76 });
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x263932,
      emissive: 0xffb85c,
      emissiveIntensity: 0.12,
      roughness: 0.28,
    });
    this.officeWindowMat = windowMat;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.78, 6.4), stoneMat);
    plinth.position.y = 0.39;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    const step = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.36, 1.05), woodDark);
    step.position.set(0, 0.18, 3.55);
    step.receiveShadow = true;
    group.add(step);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.9, 3.15, 4.3), woodPlankMat);
    cabin.position.set(0, 2.34, -0.65);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    group.add(cabin);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.25, 0.14), woodDark);
    door.position.set(0, 1.9, 1.52);
    group.add(door);

    for (const wx of [-2.15, 2.15]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.08, 0.14), windowMat);
      win.position.set(wx, 2.38, 1.52);
      group.add(win);
    }

    for (const px of [-3.65, -1.25, 1.25, 3.65]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.1, 10), woodDark);
      post.position.set(px, 2.3, 2.75);
      post.castShadow = true;
      group.add(post);
    }

    // Porch railing
    for (const rx of [-2.45, 2.45]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.1), woodDark);
      rail.position.set(rx, 1.65, 2.75);
      group.add(rail);
    }

    const roofGeo = new THREE.ConeGeometry(6.5, 2.25, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set(1.13, 1.0, 0.9);
    roof.position.set(0, 4.86, 0.3);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    const signTex = this._makeSignTexture('DWC FOREST BEAT OFFICE', 'වනජීවී බීට් කාර්යාලය');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.98, 0.12),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
    );
    sign.position.set(0, 3.58, 2.9);
    group.add(sign);

    // Tall VHF Communications Antenna Mast
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.08, 8.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xa2aca8, metalness: 0.55, roughness: 0.35 })
    );
    mast.position.set(4.6, 4.1, -1.6);
    group.add(mast);

    // Warm Porch Lantern
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffa63d,
      emissiveIntensity: 0.35,
    });
    const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 12), lanternMat);
    lanternBulb.position.set(0, 3.22, 2.35);
    group.add(lanternBulb);

    const lanternLight = new THREE.PointLight(0xffad4c, 0, 20, 1.5);
    lanternLight.position.set(0, 3.0, 2.45);
    group.add(lanternLight);
    this.nightLanterns.push({ light: lanternLight, mat: lanternMat, maxIntensity: 3.0 });

    this.scene.add(group);
    this.addCollider(ox, oz, 4.7, 'building');
  }

  // Deep Jungle Trailhead & Forestry Vehicle Barrier (Step 2 destination -> Step 3 on-foot start)
  _buildDeepJungleBarrier() {
    const bx = this.missionPoints.trailhead.x;
    const bz = this.missionPoints.trailhead.z;
    const by = this.getHeightAt(bx, bz);

    const group = new THREE.Group();
    group.position.set(bx, by, bz);
    group.rotation.y = Math.PI * 0.28; // Faces approaching jeep from SE, footpath goes SW

    const timber = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      bumpMap: this.pbr.wood.bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
    });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.65 });

    // Twin heavy wooden forestry gate posts flanking the narrow footpath entrance
    for (const px of [-2.0, 2.0]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 10), timber);
      post.position.set(px, 1.1, 0);
      post.castShadow = true;
      group.add(post);
    }

    // Vehicle-blocking wooden barrier beam at waist height (officer walks right around the narrow side gap!)
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.2, 10), stripeMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 1.15, 0);
    beam.castShadow = true;
    group.add(beam);

    // Trailhead Signboard
    const signTex = this._makeSignTexture('DEEP JUNGLE · FOOT PATROL ONLY', 'ඝන වනය · පයින් ගමන පමණයි', '#3c2514', '#f0c05a');
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 8), timber);
    signPost.position.set(2.8, 1.35, 0.4);
    group.add(signPost);

    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.82, 0.1),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
    );
    signBoard.position.set(2.8, 2.3, 0.45);
    group.add(signBoard);

    // Warm trailhead solar lantern for night visibility
    const lMat = new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffa63d, emissiveIntensity: 0.4 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), lMat);
    bulb.position.set(-2.0, 2.3, 0);
    group.add(bulb);
    const light = new THREE.PointLight(0xffb454, 0, 16, 1.5);
    light.position.set(-2.0, 2.3, 0);
    group.add(light);
    this.nightLanterns.push({ light, mat: lMat, maxIntensity: 2.2 });

    this.scene.add(group);
    // Blocks the 4x4 Jeep from driving onto the footpath while letting the officer hike past on foot
    this.addCollider(bx - 1.5, bz + 1.5, 1.5, 'vehicle_barrier');
  }

  // Wewa Viewpoint Overlook, Watchtower & Fresh Elephant Footprints Marker (Step 3 & Step 4)
  _buildWewaOverlookAndTracks() {
    // Wooden Wildlife Watchtower overlooking Kavantissa Wewa
    const tx = 36;
    const tz = -69;
    const ty = this.getHeightAt(tx, tz);

    const tower = new THREE.Group();
    tower.position.set(tx, ty, tz);
    tower.rotation.y = Math.PI * 0.08;

    const timber = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      bumpMap: this.pbr.wood.bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
    });
    const thatch = new THREE.MeshStandardMaterial({ color: 0x9b8045, roughness: 0.94 });

    for (const sx of [-1.65, 1.65]) {
      for (const sz of [-1.65, 1.65]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 6.4, 10), timber);
        leg.position.set(sx, 3.2, sz);
        leg.castShadow = true;
        tower.add(leg);
      }
    }

    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 3.9), timber);
    deck.position.y = 4.3;
    deck.castShadow = true;
    deck.receiveShadow = true;
    tower.add(deck);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.9, 4), thatch);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 7.15;
    roof.castShadow = true;
    tower.add(roof);

    const lMat = new THREE.MeshStandardMaterial({ color: 0xffe4a0, emissive: 0xff9f38, emissiveIntensity: 0.25 });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), lMat);
    bulb.position.set(0, 5.9, 0);
    tower.add(bulb);
    const light = new THREE.PointLight(0xffa947, 0, 22, 1.5);
    light.position.set(0, 5.7, 0);
    tower.add(light);
    this.nightLanterns.push({ light, mat: lMat, maxIntensity: 2.5 });

    this.scene.add(tower);
    this.addCollider(tx, tz, 2.4, 'building');

    // Wewa Overlook Sign & Fresh Elephant Footprints Decal right on the shoreline sand/mud
    const fx = this.missionPoints.footprints.x;
    const fz = this.missionPoints.footprints.z;
    const fy = this.getHeightAt(fx, fz);

    const footprintPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 2.8),
      new THREE.MeshStandardMaterial({
        map: this.pbr.elephantTracks,
        transparent: true,
        roughness: 0.85,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
      })
    );
    footprintPlane.rotation.x = -Math.PI / 2;
    footprintPlane.position.set(fx, fy + 0.04, fz);
    this.scene.add(footprintPlane);

    // Subtle wooden overlook marker post beside footprints
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 8), timber);
    post.position.set(fx + 2.4, this.getHeightAt(fx + 2.4, fz - 1.2) + 0.8, fz - 1.2);
    post.castShadow = true;
    this.scene.add(post);

    const ovSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.56, 0.08),
      new THREE.MeshStandardMaterial({
        map: this._makeSignTexture('WEWA OVERLOOK', 'වැව් නිරීක්ෂණ ස්ථානය'),
        roughness: 0.55,
      })
    );
    ovSign.position.set(fx + 2.4, this.getHeightAt(fx + 2.4, fz - 1.2) + 1.55, fz - 1.2);
    ovSign.rotation.y = Math.PI * 0.25;
    this.scene.add(ovSign);
  }

  _buildAncientRuins() {
    const rx = -58;
    const rz = -70;
    const ry = this.getHeightAt(rx, rz);

    const group = new THREE.Group();
    group.position.set(rx, ry, rz);

    const stoneMat = new THREE.MeshStandardMaterial({
      map: this.pbr.granite.map,
      bumpMap: this.pbr.granite.bumpMap,
      bumpScale: 0.18,
      roughness: 0.92,
    });

    const base1 = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.72, 11.2), stoneMat);
    base1.position.y = 0.36;
    base1.receiveShadow = true;
    base1.castShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.62, 8.4), stoneMat);
    base2.position.y = 0.98;
    base2.receiveShadow = true;
    group.add(base2);

    const pillarSpecs = [
      [-3.1, -3.1, 4.1, 0.03, 0],
      [3.1, -3.1, 3.8, -0.04, 0.02],
      [-3.1, 3.1, 2.5, 0.12, -0.05],
      [3.1, 3.1, 4.2, -0.02, -0.03],
      [0, -3.1, 3.3, 0.05, 0.06],
    ];
    for (const [px, pz, h, rotX, rotZ] of pillarSpecs) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.56, h, 0.56), stoneMat);
      p.position.set(px, 1.22 + h * 0.5, pz);
      p.rotation.set(rotX, 0.1, rotZ);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.25, 0.84), stoneMat);
      cap.position.set(px, 1.22 + h, pz);
      group.add(cap);
    }

    const moonstone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.85, 0.16, 18, 1, false, 0, Math.PI),
      stoneMat
    );
    moonstone.position.set(0, 0.1, 5.8);
    moonstone.rotation.y = -Math.PI / 2;
    group.add(moonstone);

    this.scene.add(group);
    this.addCollider(rx, rz, 5.2, 'ruins');
  }

  // Smooth displaced granite boulder geometry helper (no flat boxy rock primitives!)
  _createDisplacedBoulderGeometry(seed = 1) {
    const geo = new THREE.IcosahedronGeometry(1.0, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n =
        0.16 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.9 - seed) +
        0.1 * Math.cos(y * 4.2 + x * 2.3) +
        0.07 * Math.sin((x + y + z) * 5.0);
      const s = 1.0 + n;
      pos.setXYZ(i, x * s, y * s * 0.78, z * s);
    }
    geo.computeVertexNormals();
    return geo;
  }

  _buildGraniteOutcrop() {
    const ox = -74;
    const oz = 50;
    const mat = new THREE.MeshStandardMaterial({
      map: this.pbr.granite.map,
      bumpMap: this.pbr.granite.bumpMap,
      bumpScale: 0.22,
      roughness: 0.9,
    });

    const boulders = [
      [0, 0, 5.4, 3.6, 4.8, 1.2],
      [4.6, -2.6, 3.3, 2.6, 3.1, 2.7],
      [-4.3, 2.3, 3.7, 2.9, 3.2, 4.1],
      [1.2, 4.2, 2.7, 2.1, 2.6, 5.5],
    ];

    for (const [dx, dz, sx, sy, sz, seed] of boulders) {
      const x = ox + dx;
      const z = oz + dz;
      const y = this.getHeightAt(x, z);
      const mesh = new THREE.Mesh(this._createDisplacedBoulderGeometry(seed), mat);
      mesh.position.set(x, y + sy * 0.36, z);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.set(0.1, seed, 0.08);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.addCollider(x, z, Math.max(sx, sz) * 0.76, 'rock');
    }
  }

  // Multi-branched gnarled tropical tree trunk (curved tapered main stem + 4 organic spreading limbs)
  _createGnarledTrunkGeometry() {
    const parts = [];

    const makeBranch = (points, rStart, rEnd, radialSegs = 7) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const tubularSegs = 7;
      const geo = new THREE.TubeGeometry(curve, tubularSegs, rStart, radialSegs, false);
      const pos = geo.attributes.position;
      const ringSize = radialSegs + 1;
      for (let i = 0; i <= tubularSegs; i++) {
        const t = i / tubularSegs;
        const center = curve.getPointAt(t);
        const radiusScale = THREE.MathUtils.lerp(1.0, rEnd / rStart, t);
        for (let j = 0; j < ringSize; j++) {
          const idx = i * ringSize + j;
          const vx = pos.getX(idx) - center.x;
          const vy = pos.getY(idx) - center.y;
          const vz = pos.getZ(idx) - center.z;
          pos.setXYZ(idx, center.x + vx * radiusScale, center.y + vy * radiusScale, center.z + vz * radiusScale);
        }
      }
      geo.computeVertexNormals();
      return geo;
    };

    // Main curved gnarled trunk
    parts.push(
      makeBranch(
        [
          new THREE.Vector3(0, -0.15, 0),
          new THREE.Vector3(0.12, 1.3, 0.06),
          new THREE.Vector3(-0.08, 2.7, -0.05),
          new THREE.Vector3(0.05, 3.85, 0.04),
        ],
        0.36,
        0.16,
        7
      )
    );

    // 4 Spreading umbrella canopy branches
    const branchAngles = [0.2, 1.85, 3.35, 4.95];
    for (let i = 0; i < branchAngles.length; i++) {
      const a = branchAngles[i];
      const hStart = 2.6 + (i % 2) * 0.55;
      const reach = 1.65 + (i % 2) * 0.45;
      const hEnd = 4.35 + (i % 3) * 0.35;
      parts.push(
        makeBranch(
          [
            new THREE.Vector3(0, hStart, 0),
            new THREE.Vector3(Math.cos(a) * reach * 0.55, hStart + 0.9, Math.sin(a) * reach * 0.55),
            new THREE.Vector3(Math.cos(a) * reach, hEnd, Math.sin(a) * reach),
          ],
          0.14,
          0.045,
          5
        )
      );
    }

    return mergeGeometries(parts);
  }

  // Organic multi-plane leafy canopy cluster card (textured with alpha multi-leaf texture!)
  _createCanopyClusterGeometry() {
    const planes = [];
    const specs = [
      { rx: 0.2, ry: 0, rz: 0, y: 0 },
      { rx: -0.22, ry: Math.PI / 3, rz: 0.12, y: 0.18 },
      { rx: 0.18, ry: (Math.PI * 2) / 3, rz: -0.14, y: -0.12 },
      { rx: Math.PI * 0.46, ry: 0.3, rz: 0, y: 0.38 }, // Horizontal umbrella shade layer
    ];
    for (const s of specs) {
      const p = new THREE.PlaneGeometry(2.6, 2.3);
      p.rotateX(s.rx);
      p.rotateY(s.ry);
      p.rotateZ(s.rz);
      p.translate(0, s.y, 0);
      planes.push(p);
    }
    return mergeGeometries(planes);
  }

  _populateOrganicDryZoneFlora() {
    const rng = createRNG(2026);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // 1. Multi-branched gnarled trees + layered swaying alpha-textured leafy canopies
    const maxTrees = 340;
    const trunkGeo = this._createGnarledTrunkGeometry();
    const trunkMat = new THREE.MeshStandardMaterial({
      map: this.pbr.bark.map,
      bumpMap: this.pbr.bark.bumpMap,
      bumpScale: 0.18,
      roughness: 0.92,
    });

    const clusterGeo = this._createCanopyClusterGeometry();
    const foliageMat = new THREE.MeshStandardMaterial({
      map: this.pbr.foliageAlpha,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.82,
      metalness: 0.0,
    });
    applyWindSway(foliageMat, this.windUniform, 0.11, 0.45);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
    const canopyClusters = new THREE.InstancedMesh(clusterGeo, foliageMat, maxTrees * 4);
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    canopyClusters.castShadow = true;
    canopyClusters.receiveShadow = true;

    const canopyTints = [0xdaf0c4, 0xc8e4a8, 0xe4ecc0, 0xb8d99c, 0xd4e2a0];
    const crownOffsets = [
      [0, 4.9, 0, 1.15],
      [1.45, 4.45, 0.45, 0.92],
      [-1.35, 4.5, -0.6, 0.95],
      [0.2, 4.35, -1.35, 0.88],
    ];

    let treeCount = 0;
    let clusterCount = 0;

    for (let i = 0; i < 1600 && treeCount < maxTrees; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 14 + Math.sqrt(rng()) * 156;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;

      if (Math.abs(x) > this.halfWorld - 8 || Math.abs(z) > this.halfWorld - 8) continue;
      if (this.getTrackDistance(x, z) < 6.4) continue;
      if (this.getFootpathDistance(x, z) < 2.8) continue; // Keep narrow jungle footpath clear for hiking!
      if (Math.hypot(x + 8, z - 10) < 16) continue;
      if (Math.hypot(x - 36, z + 69) < 7) continue;
      if (Math.hypot(x - 50, z + 64) < 8) continue;
      if (Math.hypot(x - 74, z + 90) < 6.5) continue;
      if (Math.hypot(x + 58, z + 70) < 12) continue;
      if (Math.hypot(x + 74, z - 50) < 11) continue;

      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.48) continue;

      const scale = 0.82 + rng() * 0.78;
      const rotY = rng() * Math.PI * 2;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);

      dummy.position.set(x, y - 0.1, z);
      dummy.rotation.set((rng() - 0.5) * 0.06, rotY, (rng() - 0.5) * 0.06);
      dummy.scale.set(scale, scale * (0.92 + rng() * 0.22), scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(treeCount, dummy.matrix);

      const baseHex = canopyTints[Math.floor(rng() * canopyTints.length)];
      for (const [ox, oy, oz, cs] of crownOffsets) {
        const wx = x + (ox * cosR - oz * sinR) * scale;
        const wz = z + (ox * sinR + oz * cosR) * scale;
        dummy.position.set(wx, y + oy * scale, wz);
        dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
        const s = scale * cs * (0.88 + rng() * 0.26);
        dummy.scale.set(s, s * 0.85, s);
        dummy.updateMatrix();
        canopyClusters.setMatrixAt(clusterCount, dummy.matrix);
        color.setHex(baseHex).offsetHSL(0, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.08);
        canopyClusters.setColorAt(clusterCount, color);
        clusterCount++;
      }

      if (rad < this.playableRadius + 4) {
        this.addCollider(x, z, 0.52 * scale, 'tree');
      }
      treeCount++;
    }

    trunks.count = treeCount;
    canopyClusters.count = clusterCount;
    this.scene.add(trunks, canopyClusters);
    this.instancedGroups.trunks = { list: [trunks], fullCount: treeCount };
    this.instancedGroups.canopies = { list: [canopyClusters], fullCount: clusterCount };

    // 2. Lush Leafy Jungle Bushes (alpha-textured multi-leaf clusters near ground)
    const maxBushes = 380;
    const bushMat = new THREE.MeshStandardMaterial({
      map: this.pbr.foliageAlpha,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.88,
    });
    applyWindSway(bushMat, this.windUniform, 0.08, 0.7);
    const bushes = new THREE.InstancedMesh(clusterGeo, bushMat, maxBushes);
    bushes.receiveShadow = true;

    let bushCount = 0;
    for (let i = 0; i < 1200 && bushCount < maxBushes; i++) {
      const x = (rng() - 0.5) * (this.worldSize - 32);
      const z = (rng() - 0.5) * (this.worldSize - 32);
      if (this.getTrackDistance(x, z) < 4.8) continue;
      if (this.getFootpathDistance(x, z) < 2.2) continue;
      if (Math.hypot(x + 8, z - 10) < 12) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.16) continue;

      const s = 0.42 + rng() * 0.45;
      dummy.position.set(x, y + 0.45 * s, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s * 1.15, s * 0.85, s * 1.15);
      dummy.updateMatrix();
      bushes.setMatrixAt(bushCount, dummy.matrix);
      color.setHex(canopyTints[Math.floor(rng() * canopyTints.length)]).multiplyScalar(0.82);
      bushes.setColorAt(bushCount, color);
      bushCount++;
    }
    bushes.count = bushCount;
    this.scene.add(bushes);
    this.instancedGroups.bushes = { list: [bushes], fullCount: bushCount };

    // 3. Displaced Smooth Mossy Boulders scattered across the sanctuary
    const maxRocks = 125;
    const rockGeo = this._createDisplacedBoulderGeometry(3.3);
    const rockMat = new THREE.MeshStandardMaterial({
      map: this.pbr.granite.map,
      bumpMap: this.pbr.granite.bumpMap,
      bumpScale: 0.2,
      roughness: 0.9,
    });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, maxRocks);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    let rockCount = 0;
    for (let i = 0; i < 420 && rockCount < maxRocks; i++) {
      const x = (rng() - 0.5) * (this.worldSize - 38);
      const z = (rng() - 0.5) * (this.worldSize - 38);
      if (this.getTrackDistance(x, z) < 5.6) continue;
      if (this.getFootpathDistance(x, z) < 2.5) continue;
      if (Math.hypot(x + 8, z - 10) < 14) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.06) continue;

      const s = 0.55 + rng() * 1.5;
      dummy.position.set(x, y + 0.25 * s, z);
      dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      dummy.scale.set(s * 1.25, s * 0.78, s);
      dummy.updateMatrix();
      rocks.setMatrixAt(rockCount, dummy.matrix);

      if (s > 1.0) this.addCollider(x, z, s * 0.78, 'rock');
      rockCount++;
    }
    rocks.count = rockCount;
    this.scene.add(rocks);
    this.instancedGroups.rocks = { list: [rocks], fullCount: rockCount };
  }

  // 1,650+ InstancedMesh swaying grass tufts & ferns lining the road, footpath & wewa shore
  _populateSwayingGrassField() {
    const rng = createRNG(7331);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // Crossed dual-plane grass tuft geometry
    const p1 = new THREE.PlaneGeometry(0.95, 0.82);
    p1.translate(0, 0.41, 0);
    const p2 = new THREE.PlaneGeometry(0.95, 0.82);
    p2.rotateY(Math.PI / 2);
    p2.translate(0, 0.41, 0);
    const tuftGeo = mergeGeometries([p1, p2]);

    const grassMat = new THREE.MeshStandardMaterial({
      map: this.pbr.grassAlpha,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.88,
    });
    applyWindSway(grassMat, this.windUniform, 0.16, 1.25);

    const maxGrass = 1650;
    const grassMesh = new THREE.InstancedMesh(tuftGeo, grassMat, maxGrass);
    grassMesh.receiveShadow = true;

    const grassTints = [0xcbe094, 0xbfd684, 0xdce29a, 0xa8c876, 0xe2d488];
    let count = 0;

    // 1) Dense roadside tufts & ferns (~900)
    for (let i = 0; i < 1400 && count < 950; i++) {
      const sample = this.trackSamples[Math.floor(rng() * this.trackSamples.length)];
      const side = rng() > 0.5 ? 1 : -1;
      const ang = rng() * Math.PI * 2;
      const offset = 3.6 + rng() * 9.5;
      const x = sample.x + Math.cos(ang) * offset * side;
      const z = sample.z + Math.sin(ang) * offset * side;
      if (this.getTrackDistance(x, z) < 3.55) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.12) continue;

      const s = 0.65 + rng() * 0.85;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * (0.85 + rng() * 0.45), s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(count, dummy.matrix);
      color.setHex(grassTints[Math.floor(rng() * grassTints.length)]);
      grassMesh.setColorAt(count, color);
      count++;
    }

    // 2) Wewa shoreline reeds & sedge (~350)
    for (let i = 0; i < 500 && count < 1300; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = this.wewaRadius * (0.94 + rng() * 0.25);
      const x = this.wewaCenter.x + Math.cos(ang) * dist;
      const z = this.wewaCenter.z + Math.sin(ang) * dist;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY - 0.2 || y > this.waterY + 1.2) continue;

      const s = 0.9 + rng() * 1.0;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * 1.35, s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(count, dummy.matrix);
      color.setHex(0xb4d078);
      grassMesh.setColorAt(count, color);
      count++;
    }

    // 3) Footpath & sanctuary clearings (~350)
    for (let i = 0; i < 650 && count < maxGrass; i++) {
      const x = (rng() - 0.5) * 240;
      const z = (rng() - 0.5) * 240;
      if (this.getTrackDistance(x, z) < 3.6) continue;
      if (this.getFootpathDistance(x, z) < 1.3) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.15) continue;

      const s = 0.65 + rng() * 0.8;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(count, dummy.matrix);
      color.setHex(grassTints[Math.floor(rng() * grassTints.length)]);
      grassMesh.setColorAt(count, color);
      count++;
    }

    grassMesh.count = count;
    this.scene.add(grassMesh);
    this.instancedGroups.grass = { list: [grassMesh], fullCount: count };
  }

  // Ambient soaring Sri Lankan eagles / painted storks circling over the sanctuary & wewa
  _buildSoaringBirds() {
    const birdMat = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.75, side: THREE.DoubleSide });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0, 0.25, 0, 0, -0.22, 1.05, 0.08, -0.05],
        3
      )
    );
    wingGeo.computeVertexNormals();

    const rng = createRNG(888);
    for (let i = 0; i < 9; i++) {
      const bird = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 4, 6), birdMat);
      body.rotation.x = Math.PI / 2;
      bird.add(body);

      const leftWing = new THREE.Mesh(wingGeo, birdMat);
      const rightWing = new THREE.Mesh(wingGeo, birdMat);
      rightWing.scale.x = -1;
      bird.add(leftWing, rightWing);

      this.scene.add(bird);
      this.birds.push({
        group: bird,
        leftWing,
        rightWing,
        cx: this.wewaCenter.x + (rng() - 0.5) * 90,
        cz: this.wewaCenter.z + (rng() - 0.5) * 90,
        radius: 24 + rng() * 34,
        altitude: 24 + rng() * 16,
        speed: 0.14 + rng() * 0.1,
        angle: rng() * Math.PI * 2,
        flapPhase: rng() * Math.PI * 2,
      });
    }
  }

  // Atmospheric floating golden dust motes (Day) seamlessly shifting to glowing fireflies (Night)
  _buildDustMotesAndFireflies() {
    const count = 140;
    const rng = createRNG(909);
    const positions = new Float32Array(count * 3);
    this.moteSeeds = [];

    for (let i = 0; i < count; i++) {
      const x = (rng() - 0.5) * 190;
      const z = (rng() - 0.5) * 190;
      const y = Math.max(this.waterY + 0.6, this.getHeightAt(x, z)) + 0.7 + rng() * 3.2;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.moteSeeds.push({ x, y, z, phase: rng() * Math.PI * 2, speed: 0.55 + rng() * 0.85 });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.moteMat = new THREE.PointsMaterial({
      color: 0xffe49c,
      size: 0.34,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.motes = new THREE.Points(geo, this.moteMat);
    this.scene.add(this.motes);
  }

  toggleDayNight() {
    this.targetNight = this.targetNight > 0.5 ? 0 : 1;
    return this.targetNight > 0.5;
  }

  setQuality(level) {
    // 'high' vs 'performance'
    const isPerf = level === 'performance' || level === 'low';
    const foliageRatio = isPerf ? 0.55 : 1.0;
    const grassRatio = isPerf ? 0.45 : 1.0;

    for (const key of Object.keys(this.instancedGroups)) {
      const grp = this.instancedGroups[key];
      const r = key === 'grass' ? grassRatio : foliageRatio;
      const count = Math.floor(grp.fullCount * r);
      for (const m of grp.list) m.count = count;
    }

    const sz = isPerf ? 1024 : 2048;
    this.sunLight.castShadow = true;
    if (this.sunLight.shadow.mapSize.width !== sz) {
      this.sunLight.shadow.mapSize.set(sz, sz);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
  }

  update(dt, focusPosition) {
    this.elapsed += dt;
    this.windUniform.value = this.elapsed;

    // Smooth Golden Hour <-> Moonlit Night transition
    const diff = this.targetNight - this.nightFactor;
    if (Math.abs(diff) > 0.001) {
      this.nightFactor += diff * Math.min(1, dt * 2.1);
    } else {
      this.nightFactor = this.targetNight;
    }
    const n = this.nightFactor;

    // Update Physical Sky sun elevation
    this._updateSkySunPosition(n);

    // Keep shadow frustum & sky domes centered on focus
    if (focusPosition) {
      this.sunLight.position.set(
        focusPosition.x + this.sunVector.x * 95,
        Math.max(22, this.sunVector.y * 95 + 16),
        focusPosition.z + this.sunVector.z * 95
      );
      this.sunLight.target.position.set(focusPosition.x, focusPosition.y, focusPosition.z);
      this.sunLight.target.updateMatrixWorld();

      this.sky.position.set(focusPosition.x, 0, focusPosition.z);
      this.nightDome.position.set(focusPosition.x, 0, focusPosition.z);
    }

    // Atmosphere & Lighting interpolation
    this.fog.color.setHex(0xdec49b).lerp(new THREE.Color(0x091622), n);
    this.fog.density = 0.0048 + n * 0.0068;

    this.sunLight.intensity = 2.35 * (1 - smoothstep(0.0, 0.78, n));
    this.moonLight.intensity = 0.65 * smoothstep(0.2, 0.9, n);

    this.hemiLight.color.setHex(0xc2dff8).lerp(new THREE.Color(0x284768), n);
    this.hemiLight.groundColor.setHex(0x6c5739).lerp(new THREE.Color(0x0c1612), n);
    this.hemiLight.intensity = 0.88 * (1 - n) + 0.36 * n;

    this.nightDomeMat.opacity = smoothstep(0.28, 0.92, n);
    this.moonDisc.material.opacity = smoothstep(0.3, 0.9, n);
    this.moonDisc.position.y = 14 + n * 118;
    this.starMat.opacity = smoothstep(0.35, 0.95, n) * 0.94;

    // Outpost & trailhead lanterns at night
    for (const item of this.nightLanterns) {
      item.light.intensity = item.maxIntensity * smoothstep(0.25, 0.85, n);
      item.mat.emissiveIntensity = 0.25 + smoothstep(0.2, 0.85, n) * 2.4;
    }
    if (this.officeWindowMat) {
      this.officeWindowMat.emissiveIntensity = 0.08 + smoothstep(0.25, 0.85, n) * 1.05;
    }

    // Reflective Wewa ripples
    this.waterMat.color.setHex(0x256c78).lerp(new THREE.Color(0x0b2232), n);
    if (this.waterMesh && this.waterBasePos) {
      const pos = this.waterMesh.geometry.attributes.position;
      const t = this.elapsed * 1.5;
      for (let i = 0; i < pos.count; i++) {
        const bx = this.waterBasePos[i * 3];
        const bz = this.waterBasePos[i * 3 + 2];
        const wave =
          Math.sin(bx * 0.26 + t) * 0.048 +
          Math.cos(bz * 0.22 + t * 0.85) * 0.042 +
          Math.sin((bx + bz) * 0.14 - t * 1.2) * 0.025;
        pos.setY(i, wave);
      }
      pos.needsUpdate = true;
    }

    // Animate soaring birds (active by day, roosted/high at night)
    for (const b of this.birds) {
      b.group.visible = n < 0.78;
      if (!b.group.visible) continue;
      b.angle += b.speed * dt;
      const nx = b.cx + Math.cos(b.angle) * b.radius;
      const nz = b.cz + Math.sin(b.angle) * b.radius;
      const ny = b.altitude + Math.sin(this.elapsed * 0.8 + b.flapPhase) * 1.6;
      b.group.position.set(nx, ny, nz);
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(this.elapsed * 5.2 + b.flapPhase) * 0.36;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Animate floating golden dust motes (day) / glowing fireflies (night)
    if (this.motes) {
      this.moteMat.color.setHex(0xffe194).lerp(new THREE.Color(0xd2ff5e), n);
      this.moteMat.size = THREE.MathUtils.lerp(0.28, 0.48, n);
      this.moteMat.opacity =
        THREE.MathUtils.lerp(0.36, 0.78, n) * (0.78 + 0.22 * Math.sin(this.elapsed * 2.8));

      const pos = this.motes.geometry.attributes.position;
      for (let i = 0; i < this.moteSeeds.length; i++) {
        const s = this.moteSeeds[i];
        const t = this.elapsed * s.speed + s.phase;
        pos.setXYZ(
          i,
          s.x + Math.sin(t) * 1.25,
          s.y + Math.sin(t * 1.3) * 0.42,
          s.z + Math.cos(t * 0.85) * 1.25
        );
      }
      pos.needsUpdate = true;
    }
  }
}
