// Stage 2 Semi-Realistic Sri Lankan Dry-Zone Sanctuary World
// Overhauls Kavantissa Wewa (sculpted basin, earthen bund, custom reflective depth-blended water,
// submerged deadwood trunks, perched white egrets, lotus clusters), dense Deep Jungle Zone
// (layered canopies, hanging vines, rotting logs, dense undergrowth, dappled forest haze),
// Beat Office Armory Rack, Illegal Logging Clearing, and Sri Lankan Police Checkpost.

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
    this.waterY = -0.35;

    // Scenic Kavantissa Wewa (Reservoir)
    this.wewaCenter = new THREE.Vector2(38, -32);
    this.wewaRadius = 33;

    // Atmosphere state
    this.targetNight = 0;
    this.nightFactor = 0;
    this.deepJungleFactor = 0;
    this.windUniform = { value: 0 };
    this.elapsed = 0;

    // Spatial hash for fast static collision checks
    this.colliders = [];
    this.gridCellSize = 12;
    this.colliderGrid = new Map();

    // Stage 2 Key Mission & Sanctuary Coordinates
    this.missionPoints = {
      beatOffice: new THREE.Vector3(-11, 0, 10),
      armoryRack: new THREE.Vector3(-5.6, 0, 12.2),
      jeepSpawn: new THREE.Vector3(1.8, 0, 9.0),
      trailhead: new THREE.Vector3(74, 0, -86),        // Deep Jungle Trailhead Barrier
      elephantSpot: new THREE.Vector3(56, 0, -98),     // Wild Elephant patrol spot
      deerSpot: new THREE.Vector3(38, 0, -110),        // Snared Spotted Deer spot
      loggingCamp: new THREE.Vector3(20, 0, -124),     // Illegal Loggers Clearing
      policeCheckpost: new THREE.Vector3(-24, 0, 56),  // Sri Lankan Police Checkpost
    };

    this.landmarks = [
      { id: 'beatOffice', icon: '🏠', en: 'Forest Beat Office', si: 'වනජීවී බීට්ටු කාර්යාලය', x: -11, z: 10, radius: 22 },
      { id: 'wewa', icon: '💧', en: 'Kavantissa Wewa', si: 'කාවන්තිස්ස වැව', x: 38, z: -32, radius: 44 },
      { id: 'trailhead', icon: '🚧', en: 'Deep Jungle Trailhead', si: 'ඝන වන පිවිසුම', x: 74, z: -86, radius: 18 },
      { id: 'loggingCamp', icon: '🪓', en: 'Illegal Logging Clearing', si: 'හොර දැව කපන ස්ථානය', x: 20, z: -124, radius: 26 },
      { id: 'policeCheckpost', icon: '🚔', en: 'Police Checkpost', si: 'පොලිස් මුරපොළ', x: -24, z: 56, radius: 22 },
      { id: 'ruins', icon: '🏛️', en: 'Ancient Kavantissa Ruins', si: 'පුරාණ කාවන්තිස්ස නටබුන්', x: -64, z: -64, radius: 24 },
    ];

    this.nightLanterns = [];
    this.instancedGroups = {};
    this.birds = [];
    this.egrets = [];
    this.policeBeaconLight = null;
    this.policeBlueBulb = null;
    this.policeRedBulb = null;
    this.armoryWeaponsGroup = null;
    this.armoryHalo = null;
    this.waterUniforms = null;
    this.motes = null;
    this.stars = null;

    this.pbr = {
      terrain: createTerrainDetailPBR(),
      road: createLateriteRoadPBR(),
      bark: createBarkPBR(),
      foliageAlpha: createFoliageAlphaTexture(),
      grassAlpha: createGrassTuftAlphaTexture(),
      granite: createGraniteMossPBR(),
      wood: createWoodPlankPBR(),
    };

    this._buildPathsData();
    this._setupPhysicalSkyAndLighting();
    this._buildTerrain();
    this._buildLateriteRoadRibbon();
    this._buildAuthenticWewa();
    this._buildBeatOfficeAndArmory();
    this._buildDeepJungleBarrier();
    this._buildLoggingClearing();
    this._buildPoliceCheckpost();
    this._buildAncientRuins();
    this._buildGraniteOutcrop();
    this._populateSanctuaryAndDeepJungle();
    this._populateSwayingGrassField();
    this._buildSoaringBirds();
    this._buildDustMotesAndFireflies();

    for (const key of Object.keys(this.missionPoints)) {
      const p = this.missionPoints[key];
      p.y = this.getHeightAt(p.x, p.z);
    }
  }

  _buildPathsData() {
    // Winding red-earth 4x4 patrol loop passing Beat Office, Wewa Bund, Deep Jungle Trailhead & Police Checkpost
    const roadPts = [
      new THREE.Vector3(2, 0, 10),
      new THREE.Vector3(26, 0, 24),
      new THREE.Vector3(64, 0, 26),
      new THREE.Vector3(96, 0, 2),
      new THREE.Vector3(106, 0, -38),
      new THREE.Vector3(94, 0, -72),
      new THREE.Vector3(74, 0, -86),   // Deep Jungle Trailhead
      new THREE.Vector3(46, 0, -78),   // Northern Wewa shore road
      new THREE.Vector3(-4, 0, -74),
      new THREE.Vector3(-68, 0, -48),
      new THREE.Vector3(-82, 0, 10),
      new THREE.Vector3(-56, 0, 56),
      new THREE.Vector3(-24, 0, 56),   // Police Checkpost right on entrance road!
      new THREE.Vector3(2, 0, 36),
    ];

    this.trackCurve = new THREE.CatmullRomCurve3(roadPts, true, 'catmullrom', 0.5);
    this.trackSamples = this.trackCurve.getSpacedPoints(260);

    // Winding Deep-Jungle Footpath: Trailhead (74,-86) -> Elephant (56,-98) -> Deer (38,-110) -> Logging Clearing (20,-124)
    const footPts = [
      new THREE.Vector3(74, 0, -86),
      new THREE.Vector3(64, 0, -93),
      new THREE.Vector3(56, 0, -98),
      new THREE.Vector3(46, 0, -104),
      new THREE.Vector3(38, 0, -110),
      new THREE.Vector3(29, 0, -118),
      new THREE.Vector3(20, 0, -124),
    ];
    this.footpathCurve = new THREE.CatmullRomCurve3(footPts, false);
    this.footpathSamples = this.footpathCurve.getSpacedPoints(70);

    // Wewa shoreline contour for minimap
    this.wewaContour = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      const wobble = 1.0 + 0.14 * Math.sin(a * 2.0 + 0.6) + 0.08 * Math.cos(a * 3.0 - 0.5);
      const r = this.wewaRadius * wobble;
      this.wewaContour.push({
        x: this.wewaCenter.x + Math.cos(a) * r,
        z: this.wewaCenter.z + Math.sin(a) * r,
      });
    }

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
    const a = grid[idx] + (grid[idx + 1] - grid[idx]) * fx;
    const b = grid[idx + this.gridRes] + (grid[idx + this.gridRes + 1] - grid[idx + this.gridRes]) * fx;
    return a + (b - a) * fz;
  }

  getTrackDistance(x, z) {
    return this._sampleGrid(this.trackDistGrid, x, z);
  }

  getFootpathDistance(x, z) {
    return this._sampleGrid(this.footDistGrid, x, z);
  }

  // Returns 0..1 indicating how deep inside the enclosed Deep Jungle Zone (north sector) a point is
  getDeepJungleFactorAt(x, z) {
    const d = Math.hypot(x - 42, z + 114);
    return 1.0 - smoothstep(22, 62, d);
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
    let h =
      Math.sin(x * 0.022) * Math.cos(z * 0.02) * 1.9 +
      Math.sin((x + z) * 0.048) * 0.68 +
      Math.cos(x * 0.082 - z * 0.065) * 0.3;

    // Scenic Granite Knoll (SW)
    const knollDist = Math.hypot(x + 76, z - 44);
    if (knollDist < 34) h += (1 - smoothstep(4, 34, knollDist)) * 4.8;

    // Perimeter hills
    const edgeDist = Math.hypot(x, z);
    if (edgeDist > 144) h += smoothstep(144, 180, edgeDist) * 12.0;

    // Flatten Beat Office courtyard
    const beatDist = Math.hypot(x + 7, z - 10);
    if (beatDist < 22) {
      const f = 1 - smoothstep(10, 22, beatDist);
      h = h * (1 - f) + 0.45 * f;
    }

    // Flatten Police Checkpost yard
    const polDist = Math.hypot(x + 24, z - 56);
    if (polDist < 18) {
      const f = 1 - smoothstep(8, 18, polDist);
      h = h * (1 - f) + 0.55 * f;
    }

    // Flatten Illegal Logging Clearing slightly
    const logDist = Math.hypot(x - 20, z + 124);
    if (logDist < 19) {
      const f = 1 - smoothstep(9, 19, logDist);
      h = h * (1 - f) + 0.9 * f;
    }

    // Authentic Sunken Wewa Reservoir Basin + Raised Earthen Wewa Bund (වැව් බැම්ම) on S/W side!
    const wd = this._wewaNormalizedDist(x, z);
    if (wd < 1.46) {
      const ang = Math.atan2(z - this.wewaCenter.z, x - this.wewaCenter.x);
      if (wd < 1.06) {
        const basin = 1 - smoothstep(0.28, 1.06, wd);
        const shoreBlend = 1 - smoothstep(0.82, 1.12, wd);
        h = h * (1 - shoreBlend) + (this.waterY - 2.65 * basin + 0.25 * (1 - basin)) * shoreBlend;
      } else {
        // Prominent raised earthen Wewa Bund along South-West arc (ang ~ 0.6..2.8 rad)
        const bundArc = Math.max(0, Math.sin(ang - 0.15));
        const bundProfile = Math.sin(((wd - 1.06) / 0.4) * Math.PI);
        h += bundProfile * (0.55 + bundArc * 1.45);
      }
    }

    // Smoothly grade red-earth patrol road
    const td = this.getTrackDistance(x, z);
    if (td < 7.4) {
      const trackFlat = 1 - smoothstep(3.2, 7.4, td);
      const smoothBase = Math.max(this.waterY + 0.72, h * 0.58 + 0.42);
      h = h * (1 - trackFlat) + smoothBase * trackFlat;
    }

    return h;
  }

  getSurfaceType(x, z) {
    const h = this.getHeightAt(x, z);
    if (h < this.waterY + 0.1) return 'water';
    if (this.getTrackDistance(x, z) < 4.2 || this.getFootpathDistance(x, z) < 2.0) return 'gravel';
    return 'grass';
  }

  isDeepWater(x, z) {
    return this.getHeightAt(x, z) < this.waterY - 0.55;
  }

  getNearestLocation(x, z, lang = 'si') {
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
    if (this.getDeepJungleFactorAt(x, z) > 0.35) {
      return lang === 'si' ? 'ඝන වනාන්තර කලාපය' : 'Dense Deep Jungle Zone';
    }
    return lang === 'si' ? 'කාවන්තිස්ස අභයභූමිය' : 'Kavantissa Sanctuary';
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
    this.fog = new THREE.FogExp2(0xdcc29a, 0.0052);
    this.scene.fog = this.fog;

    this.sky = new Sky();
    this.sky.scale.setScalar(650);
    this.scene.add(this.sky);

    const skyU = this.sky.material.uniforms;
    skyU['turbidity'].value = 8.2;
    skyU['rayleigh'].value = 2.15;
    skyU['mieCoefficient'].value = 0.0075;
    skyU['mieDirectionalG'].value = 0.85;

    this.sunVector = new THREE.Vector3();
    this._updateSkySunPosition(0);

    this.nightDomeMat = new THREE.MeshBasicMaterial({
      color: 0x071222,
      side: THREE.BackSide,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.nightDome = new THREE.Mesh(new THREE.SphereGeometry(285, 24, 16), this.nightDomeMat);
    this.scene.add(this.nightDome);

    this.moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(13, 28),
      new THREE.MeshBasicMaterial({ color: 0xe3efff, fog: false, transparent: true, opacity: 0 })
    );
    this.moonDisc.position.set(-125, 132, -108);
    this.moonDisc.lookAt(0, 0, 0);
    this.scene.add(this.moonDisc);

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

    this.hemiLight = new THREE.HemisphereLight(0xbcdbf7, 0x6b5638, 0.86);
    this.scene.add(this.hemiLight);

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
    this.scene.add(this.sunLight, this.sunLight.target);

    this.moonLight = new THREE.DirectionalLight(0x82b0e8, 0.0);
    this.moonLight.position.set(-70, 86, -55);
    this.scene.add(this.moonLight);
  }

  _updateSkySunPosition(n) {
    const elevation = THREE.MathUtils.lerp(13.5, -5.5, n);
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(58);
    this.sunVector.setFromSphericalCoords(1, phi, theta);
    this.sky.material.uniforms['sunPosition'].value.copy(this.sunVector);
  }

  _buildTerrain() {
    const segs = 156;
    const geo = new THREE.PlaneGeometry(this.worldSize, this.worldSize, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cTrack = new THREE.Color(0xaa532d);
    const cTrackEdge = new THREE.Color(0xbc7c46);
    const cFootpath = new THREE.Color(0x8e5c33);
    const cGrass1 = new THREE.Color(0x4b6e2e);
    const cGrass2 = new THREE.Color(0x2f4d20);
    const cDeepMoss = new THREE.Color(0x213d1a);
    const cDryScrub = new THREE.Color(0x7c7e3f);
    const cSand = new THREE.Color(0xcab07b);
    const cMud = new THREE.Color(0x4a3f2d);
    const cSawdust = new THREE.Color(0xcfa563);
    const cRock = new THREE.Color(0x6e6a60);
    const temp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getHeightAt(x, z);
      pos.setY(i, y);

      const n = 0.5 + 0.5 * Math.sin(x * 0.065) * Math.cos(z * 0.065);
      temp.copy(cGrass1).lerp(cGrass2, n);

      // Richer mossy undergrowth floor in Deep Jungle Zone
      const dj = this.getDeepJungleFactorAt(x, z);
      if (dj > 0.05) {
        temp.lerp(cDeepMoss, dj * 0.65);
      }

      const dryPatch = 0.5 + 0.5 * Math.sin(x * 0.032 + 1.4) * Math.sin(z * 0.038);
      if (dryPatch > 0.6 && dj < 0.3) {
        temp.lerp(cDryScrub, (dryPatch - 0.6) * 1.5);
      }

      if (y > 3.4) temp.lerp(cRock, smoothstep(3.4, 6.0, y) * 0.68);

      // Wewa sandy/muddy banks & underwater silt
      if (y < this.waterY + 1.15) {
        const sandT = 1 - smoothstep(this.waterY - 0.05, this.waterY + 1.15, y);
        temp.lerp(cSand, sandT * 0.85);
      }
      if (y < this.waterY - 0.12) {
        const mudT = 1 - smoothstep(this.waterY - 1.1, this.waterY - 0.12, y);
        temp.lerp(cMud, mudT * 0.9);
      }

      // Sawdust & churned earth at Illegal Logging Clearing
      const logD = Math.hypot(x - 20, z + 124);
      if (logD < 15) {
        const lT = 1 - smoothstep(5, 15, logD);
        temp.lerp(cSawdust, lT * 0.68);
      }

      // Beat Office & Police Checkpost gravel yards
      const beatDist = Math.hypot(x + 6, z - 10);
      if (beatDist < 14) temp.lerp(cTrackEdge, (1 - smoothstep(6, 14, beatDist)) * 0.8);

      const polDist = Math.hypot(x + 24, z - 56);
      if (polDist < 13) temp.lerp(cTrackEdge, (1 - smoothstep(5, 13, polDist)) * 0.82);

      // Narrow deep-jungle footpath
      const fd = this.getFootpathDistance(x, z);
      if (fd < 3.0) temp.lerp(cFootpath, (1 - smoothstep(1.1, 3.0, fd)) * 0.88);

      // Main red-earth patrol road verge
      const td = this.getTrackDistance(x, z);
      if (td < 6.4) {
        temp.lerp(cTrackEdge, (1 - smoothstep(3.4, 6.4, td)) * 0.84);
        temp.lerp(cTrack, (1 - smoothstep(2.4, 4.0, td)) * 0.92);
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
      if (i > 0) distAccum += Math.hypot(p.x - pPrev.x, p.z - pPrev.z);

      const tx = pNext.x - pPrev.x;
      const tz = pNext.z - pPrev.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;

      const lx = p.x + nx * roadHalfWidth;
      const lz = p.z + nz * roadHalfWidth;
      const rx = p.x - nx * roadHalfWidth;
      const rz = p.z - nz * roadHalfWidth;

      positions.push(lx, this.getHeightAt(lx, lz) + 0.035, lz, rx, this.getHeightAt(rx, rz) + 0.035, rz);
      normals.push(0, 1, 0, 0, 1, 0);
      const vCoord = distAccum * 0.14;
      uvs.push(0, vCoord, 1, vCoord);

      if (i < count) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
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

  // Authentic Sri Lankan Wewa (වැව): custom reflective depth-blended water shader,
  // lotus pads & pink blooms, weathered submerged deadwood trunks, and perched white egrets!
  _buildAuthenticWewa() {
    const planeGeo = new THREE.PlaneGeometry(this.wewaRadius * 2.55, this.wewaRadius * 2.55, 64, 64);
    planeGeo.rotateX(-Math.PI / 2);

    // Store true water depth per vertex so shoreline is translucent & center is rich emerald-blue!
    const pos = planeGeo.attributes.position;
    const depths = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const wx = this.wewaCenter.x + pos.getX(i);
      const wz = this.wewaCenter.z + pos.getZ(i);
      const bedY = this.getHeightAt(wx, wz);
      depths[i] = Math.max(0.0, this.waterY - bedY);
    }
    planeGeo.setAttribute('aDepth', new THREE.BufferAttribute(depths, 1));

    this.waterUniforms = {
      uTime: { value: 0 },
      uSunDir: { value: this.sunVector.clone().normalize() },
      uNight: { value: 0 },
      uShallowColor: { value: new THREE.Color(0x528d7b) },
      uDeepColor: { value: new THREE.Color(0x134e5e) },
      uSkyColor: { value: new THREE.Color(0xf4cf94) },
      uFogColor: { value: this.fog.color.clone() },
      uFogDensity: { value: this.fog.density },
    };

    const waterMat = new THREE.ShaderMaterial({
      uniforms: this.waterUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        attribute float aDepth;
        uniform float uTime;
        varying vec3 vWorldPos;
        varying float vDepth;
        varying float vWave;
        void main() {
          vec3 p = position;
          float w1 = sin(p.x * 0.32 + uTime * 1.65) * 0.042;
          float w2 = cos(p.z * 0.28 + uTime * 1.25) * 0.038;
          float w3 = sin((p.x + p.z) * 0.19 - uTime * 1.9) * 0.025;
          float edgeDamp = clamp(aDepth * 1.4, 0.0, 1.0);
          p.y += (w1 + w2 + w3) * edgeDamp;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          vDepth = aDepth;
          vWave = w1 + w2 + w3;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform float uNight;
        uniform vec3 uShallowColor;
        uniform vec3 uDeepColor;
        uniform vec3 uSkyColor;
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying vec3 vWorldPos;
        varying float vDepth;
        varying float vWave;
        void main() {
          if (vDepth <= 0.01) discard;
          vec3 viewDir = normalize(cameraPosition - vWorldPos);

          // Procedural multi-directional ripple normal
          float nx = cos(vWorldPos.x * 0.95 + uTime * 1.8) * 0.075 + cos((vWorldPos.x - vWorldPos.z) * 1.7 + uTime * 2.4) * 0.04;
          float nz = sin(vWorldPos.z * 0.88 + uTime * 1.5) * 0.075 + sin((vWorldPos.x + vWorldPos.z) * 1.5 - uTime * 2.1) * 0.04;
          vec3 N = normalize(vec3(nx, 1.0, nz));

          // Depth-based color blend (translucent olive-turquoise shore -> rich emerald-blue tank center)
          float depthT = smoothstep(0.05, 1.85, vDepth);
          vec3 waterCol = mix(uShallowColor, uDeepColor, depthT);

          // Fresnel sky reflection
          float fresnel = pow(1.0 - max(dot(viewDir, N), 0.0), 3.2);
          waterCol = mix(waterCol, uSkyColor, fresnel * 0.62);

          // Golden-hour sun / moon glittering specular reflection
          vec3 lightDir = normalize(uSunDir);
          vec3 H = normalize(lightDir + viewDir);
          float spec = pow(max(dot(N, H), 0.0), 96.0);
          vec3 specCol = mix(vec3(1.0, 0.87, 0.56), vec3(0.75, 0.88, 1.0), uNight);
          waterCol += specCol * spec * (1.15 - uNight * 0.55);

          // Subtle shoreline foam rim
          float foam = (1.0 - smoothstep(0.02, 0.18, vDepth)) * (0.45 + 0.55 * sin(uTime * 2.5 + vWorldPos.x * 1.4));
          waterCol = mix(waterCol, vec3(0.88, 0.86, 0.78), foam * 0.28);

          // Exponential distance fog matching scene
          float dist = length(cameraPosition - vWorldPos);
          float fogFactor = 1.0 - exp(-pow(dist * uFogDensity, 2.0));
          waterCol = mix(waterCol, uFogColor, clamp(fogFactor, 0.0, 1.0));

          float alpha = smoothstep(0.01, 0.32, vDepth) * 0.92;
          gl_FragColor = vec4(waterCol, alpha);
        }
      `,
    });

    this.waterMesh = new THREE.Mesh(planeGeo, waterMat);
    this.waterMesh.position.set(this.wewaCenter.x, this.waterY, this.wewaCenter.z);
    this.scene.add(this.waterMesh);

    const rng = createRNG(404);
    const dummy = new THREE.Object3D();

    // 1. Floating Lotus Leaf Clusters & Pink Sri Lankan Lotus Blooms
    const padGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.04, 14);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7d35, roughness: 0.58 });
    const bloomGeo = new THREE.ConeGeometry(0.18, 0.24, 7);
    const bloomMat = new THREE.MeshStandardMaterial({ color: 0xf7a8c6, roughness: 0.42 });

    const padCount = 72;
    const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const flowers = new THREE.InstancedMesh(bloomGeo, bloomMat, 26);
    let placed = 0;
    let fPlaced = 0;

    for (let attempt = 0; attempt < 360 && placed < padCount; attempt++) {
      const ang = rng() * Math.PI * 2;
      const dist = this.wewaRadius * (0.48 + rng() * 0.44);
      const px = this.wewaCenter.x + Math.cos(ang) * dist;
      const pz = this.wewaCenter.z + Math.sin(ang) * dist;
      const h = this.getHeightAt(px, pz);
      if (h < this.waterY - 0.14 && h > this.waterY - 1.7) {
        const s = 0.58 + rng() * 0.78;
        dummy.position.set(px, this.waterY + 0.03, pz);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(s, 1, s);
        dummy.updateMatrix();
        pads.setMatrixAt(placed++, dummy.matrix);
        if (fPlaced < 26 && rng() > 0.6) {
          dummy.position.set(px, this.waterY + 0.15, pz);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flowers.setMatrixAt(fPlaced++, dummy.matrix);
        }
      }
    }
    pads.count = placed;
    flowers.count = fPlaced;
    this.scene.add(pads, flowers);

    // 2. Weathered Half-Submerged Dead Tree Trunks rising out of the Wewa (iconic Sri Lankan tank detail!)
    const deadWoodMat = new THREE.MeshStandardMaterial({
      map: this.pbr.bark.map,
      bumpMap: this.pbr.bark.bumpMap,
      bumpScale: 0.22,
      color: 0x9b9284,
      roughness: 0.94,
    });
    const deadSpots = [
      [this.wewaCenter.x - 11, this.wewaCenter.z - 6, 3.6, 0.25],
      [this.wewaCenter.x + 14, this.wewaCenter.z + 9, 4.2, -0.32],
      [this.wewaCenter.x + 5, this.wewaCenter.z - 16, 3.1, 0.18],
      [this.wewaCenter.x - 17, this.wewaCenter.z + 12, 2.8, -0.2],
      [this.wewaCenter.x + 19, this.wewaCenter.z - 8, 3.4, 0.28],
    ];
    for (const [dx, dz, h, tilt] of deadSpots) {
      const stump = new THREE.Group();
      stump.position.set(dx, this.waterY - 0.6, dz);
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, h, 8), deadWoodMat);
      main.position.y = h * 0.5;
      main.rotation.z = tilt;
      main.castShadow = true;
      stump.add(main);
      const snag = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.12, h * 0.55, 6), deadWoodMat);
      snag.position.set(0.35, h * 0.65, 0.12);
      snag.rotation.z = -0.65;
      stump.add(snag);
      this.scene.add(stump);
    }

    // 3. Perched White Egrets (කොකා) along the shallow tank bank & deadwood!
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f8f4, roughness: 0.65 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf0b238, roughness: 0.5 });
    const legMat = new THREE.MeshStandardMaterial({ color: 0x262624, roughness: 0.8 });

    const egretCoords = [
      [this.wewaCenter.x - 24, this.wewaCenter.z + 17],
      [this.wewaCenter.x + 25, this.wewaCenter.z + 15],
      [this.wewaCenter.x + 27, this.wewaCenter.z - 12],
      [this.wewaCenter.x - 18, this.wewaCenter.z - 22],
      [this.wewaCenter.x + 4, this.wewaCenter.z + 29],
    ];
    for (let i = 0; i < egretCoords.length; i++) {
      const [ex, ez] = egretCoords[i];
      const ey = Math.max(this.waterY - 0.08, this.getHeightAt(ex, ez));
      const egret = new THREE.Group();
      egret.position.set(ex, ey, ez);
      egret.rotation.y = i * 1.4;

      // Slender legs
      for (const lx of [-0.05, 0.05]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5), legMat);
        leg.position.set(lx, 0.21, 0);
        egret.add(leg);
      }
      // Oval white body
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.22, 6, 8), whiteMat);
      body.rotation.x = Math.PI * 0.42;
      body.position.set(0, 0.46, 0);
      body.castShadow = true;
      egret.add(body);

      // Graceful curved neck & yellow beak
      const neckPivot = new THREE.Group();
      neckPivot.position.set(0, 0.52, 0.14);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 0.34, 6), whiteMat);
      neck.position.set(0, 0.15, 0.04);
      neck.rotation.x = 0.22;
      neckPivot.add(neck);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), whiteMat);
      head.position.set(0, 0.33, 0.08);
      neckPivot.add(head);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.16, 6), beakMat);
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.33, 0.19);
      neckPivot.add(beak);
      egret.add(neckPivot);

      this.scene.add(egret);
      this.egrets.push({ group: egret, neck: neckPivot, phase: i * 1.7 });
    }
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
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(titleTop, 256, 66);
    ctx.fillStyle = borderHex;
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(titleBottom, 256, 118);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildBeatOfficeAndArmory() {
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

    const roofGeo = new THREE.ConeGeometry(6.5, 2.25, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set(1.13, 1.0, 0.9);
    roof.position.set(0, 4.86, 0.3);
    roof.castShadow = true;
    group.add(roof);

    const signTex = this._makeSignTexture('වනජීවී බීට්ටු කාර්යාලය', 'DWC FOREST BEAT OFFICE');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.98, 0.12),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
    );
    sign.position.set(0, 3.58, 2.9);
    group.add(sign);

    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.08, 8.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xa2aca8, metalness: 0.55, roughness: 0.35 })
    );
    mast.position.set(4.6, 4.1, -1.6);
    group.add(mast);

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

    // Interactive Armory Equipment Rack right outside the Beat Office porch steps!
    const ax = this.missionPoints.armoryRack.x;
    const az = this.missionPoints.armoryRack.z;
    const ay = this.getHeightAt(ax, az);

    const rack = new THREE.Group();
    rack.position.set(ax, ay, az);
    rack.rotation.y = Math.PI * 0.42;

    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.82), woodPlankMat);
    tableTop.position.y = 0.88;
    tableTop.castShadow = true;
    rack.add(tableTop);
    for (const lx of [-0.74, 0.74]) {
      for (const lz of [-0.32, 0.32]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.88, 0.09), woodDark);
        leg.position.set(lx, 0.44, lz);
        rack.add(leg);
      }
    }

    // Glowing Armory Signboard behind table
    const armSign = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.44, 0.06),
      new THREE.MeshStandardMaterial({
        map: this._makeSignTexture('ආයුධ සහ උපකරණ', 'ARMORY · PISTOL & ALI-WEDI', '#173822', '#f0c05a'),
        roughness: 0.45,
      })
    );
    armSign.position.set(0, 1.38, -0.36);
    rack.add(armSign);

    // Visible 3D Pistol + Ali-Wedi Gun resting on table (hidden once officer collects them!)
    this.armoryWeaponsGroup = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x22262a, metalness: 0.72, roughness: 0.3 });
    const orangeAccent = new THREE.MeshStandardMaterial({ color: 0xe66824, roughness: 0.4 });
    const stockWood = new THREE.MeshStandardMaterial({ color: 0x6a4122, roughness: 0.75 });

    // Service Pistol prop
    const pSlide = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.045), gunMetal);
    pSlide.position.set(-0.38, 0.97, 0.08);
    pSlide.rotation.y = 0.25;
    this.armoryWeaponsGroup.add(pSlide);

    // Heavy Ali-Wedi Launcher prop
    const awBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.046, 0.62, 10), gunMetal);
    awBarrel.rotation.z = Math.PI / 2;
    awBarrel.position.set(0.22, 0.99, -0.05);
    const awBand = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.12, 10), orangeAccent);
    awBand.rotation.z = Math.PI / 2;
    awBand.position.set(0.42, 0.99, -0.05);
    const awStock = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.09, 0.065), stockWood);
    awStock.position.set(-0.15, 0.97, -0.05);
    this.armoryWeaponsGroup.add(awBarrel, awBand, awStock);

    // Ammo boxes
    const ammoBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.16, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x3f5430, roughness: 0.75 })
    );
    ammoBox.position.set(-0.46, 1.0, -0.18);
    this.armoryWeaponsGroup.add(ammoBox);
    rack.add(this.armoryWeaponsGroup);

    // Subtle glowing ring around armory table before pickup
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf5c857,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.08;
    rack.add(halo);
    this.armoryHalo = halo;

    this.scene.add(rack);
    this.addCollider(ax, az, 0.95, 'solid');
  }

  setArmoryCollected(collected) {
    if (this.armoryWeaponsGroup) this.armoryWeaponsGroup.visible = !collected;
    if (this.armoryHalo) this.armoryHalo.visible = !collected;
  }

  _buildDeepJungleBarrier() {
    const bx = this.missionPoints.trailhead.x;
    const bz = this.missionPoints.trailhead.z;
    const by = this.getHeightAt(bx, bz);

    const group = new THREE.Group();
    group.position.set(bx, by, bz);
    group.rotation.y = Math.PI * 0.25;

    const timber = new THREE.MeshStandardMaterial({
      map: this.pbr.wood.map,
      bumpMap: this.pbr.wood.bumpMap,
      bumpScale: 0.12,
      roughness: 0.88,
    });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.65 });

    for (const px of [-2.0, 2.0]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 10), timber);
      post.position.set(px, 1.1, 0);
      post.castShadow = true;
      group.add(post);
    }
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 4.2, 10), stripeMat);
    beam.rotation.z = Math.PI / 2;
    beam.position.set(0, 1.15, 0);
    beam.castShadow = true;
    group.add(beam);

    const signTex = this._makeSignTexture('ඝන වනාන්තරය · පයින් පමණයි', 'DEEP JUNGLE · FOOT PATROL ONLY', '#3c2514', '#f0c05a');
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.7, 8), timber);
    signPost.position.set(2.8, 1.35, 0.4);
    group.add(signPost);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 0.84, 0.1),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 })
    );
    signBoard.position.set(2.8, 2.3, 0.45);
    group.add(signBoard);

    this.scene.add(group);
    this.addCollider(bx - 1.4, bz - 1.4, 1.6, 'vehicle_barrier');
  }

  // Illegal Logging Clearing (Step 4): freshly cut giant logs, stumps, tarp camp
  _buildLoggingClearing() {
    const cx = this.missionPoints.loggingCamp.x;
    const cz = this.missionPoints.loggingCamp.z;
    const cy = this.getHeightAt(cx, cz);

    const camp = new THREE.Group();
    camp.position.set(cx, cy, cz);

    const barkMat = new THREE.MeshStandardMaterial({
      map: this.pbr.bark.map,
      bumpMap: this.pbr.bark.bumpMap,
      bumpScale: 0.2,
      roughness: 0.9,
    });
    const cutWoodMat = new THREE.MeshStandardMaterial({ color: 0xd9aa68, roughness: 0.78 });
    const tarpMat = new THREE.MeshStandardMaterial({ color: 0x2065a8, roughness: 0.68, side: THREE.DoubleSide });

    // Freshly cut tree stumps
    const stumps = [
      [-4.5, -2.2, 0.55],
      [3.8, -3.5, 0.48],
      [-2.0, 4.6, 0.6],
      [5.2, 2.5, 0.44],
    ];
    for (const [sx, sz, r] of stumps) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 1.15, 0.85, 10), [barkMat, cutWoodMat, barkMat]);
      s.position.set(sx, 0.42, sz);
      s.castShadow = true;
      camp.add(s);
    }

    // Stacked freshly felled timber logs
    const logs = [
      [0.6, 0.42, -0.8, 4.6, 0.38, 0.2],
      [1.2, 0.42, 0.2, 4.2, 0.35, 0.28],
      [0.9, 1.0, -0.3, 4.4, 0.34, 0.24],
      [-4.2, 0.38, 2.4, 3.8, 0.34, -0.7],
    ];
    for (const [lx, ly, lz, len, r, rotY] of logs) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, len, 10), [barkMat, cutWoodMat, cutWoodMat]);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = rotY;
      log.position.set(lx, ly, lz);
      log.castShadow = true;
      camp.add(log);
    }

    // Makeshift blue tarp logger shelter
    const tarp = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.8), tarpMat);
    tarp.position.set(-5.8, 1.75, -5.2);
    tarp.rotation.x = -Math.PI * 0.36;
    tarp.rotation.y = 0.3;
    tarp.castShadow = true;
    camp.add(tarp);

    for (const [px, pz] of [[-7.2, -6.2], [-4.2, -6.2], [-7.2, -4.0], [-4.2, -4.0]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.2, 6), barkMat);
      pole.position.set(px, 1.1, pz);
      camp.add(pole);
    }

    this.scene.add(camp);
  }

  // Sri Lankan Police Checkpost (පොලිස් මුරපොළ) with flashing Blue/Red Beacon & Police Officer NPC!
  _buildPoliceCheckpost() {
    const px = this.missionPoints.policeCheckpost.x;
    const pz = this.missionPoints.policeCheckpost.z;
    const py = this.getHeightAt(px, pz);

    const group = new THREE.Group();
    group.position.set(px, py, pz);
    group.rotation.y = -Math.PI * 0.05;

    const wallWhite = new THREE.MeshStandardMaterial({ color: 0xeef1f2, roughness: 0.72 });
    const policeBlue = new THREE.MeshStandardMaterial({ color: 0x1a3f78, roughness: 0.62 });
    const khakiMat = new THREE.MeshStandardMaterial({ color: 0x9b8b62, roughness: 0.85 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x24282c, roughness: 0.6, metalness: 0.4 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd9342c, roughness: 0.5 });

    // Police Guard Booth (offset north of road so jeep drives right beside it!)
    const booth = new THREE.Group();
    booth.position.set(0, 0, -5.6);

    const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.2), darkMetal);
    base.position.y = 0.15;
    booth.add(base);

    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.35, 2.8), policeBlue);
    lowerWall.position.y = 0.95;
    lowerWall.castShadow = true;
    booth.add(lowerWall);

    const upperWall = new THREE.Mesh(new THREE.BoxGeometry(3.15, 1.3, 2.75), wallWhite);
    upperWall.position.y = 2.25;
    upperWall.castShadow = true;
    booth.add(upperWall);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.22, 3.5), policeBlue);
    roof.position.y = 3.0;
    roof.castShadow = true;
    booth.add(roof);

    // Bilingual Police Signboard
    const signTex = this._makeSignTexture('ශ්‍රී ලංකා පොලිසිය · මුරපොළ', 'SRI LANKA POLICE CHECKPOST', '#143366', '#f2c84b');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.92, 0.1),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })
    );
    sign.position.set(0, 3.62, 1.48);
    booth.add(sign);

    // Rotating Blue & Red Police Beacon on Roof!
    this.policeBlueBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0x2288ff, emissive: 0x1a75ff, emissiveIntensity: 3.0 })
    );
    this.policeBlueBulb.position.set(-0.32, 3.24, 0.8);
    booth.add(this.policeBlueBulb);

    this.policeRedBulb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 0.24, 10),
      new THREE.MeshStandardMaterial({ color: 0xff2828, emissive: 0xff1e1e, emissiveIntensity: 3.0 })
    );
    this.policeRedBulb.position.set(0.32, 3.24, 0.8);
    booth.add(this.policeRedBulb);

    this.policeBeaconLight = new THREE.PointLight(0x2888ff, 3.2, 24, 1.5);
    this.policeBeaconLight.position.set(0, 3.6, 1.1);
    booth.add(this.policeBeaconLight);

    group.add(booth);
    this.addCollider(px, pz - 5.6, 2.3, 'building');

    // Red-and-White Striped Road Barrier Post beside booth
    const barrierPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.15, 0.32), policeBlue);
    barrierPost.position.set(2.5, 0.58, -3.4);
    group.add(barrierPost);
    const barrierArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.6, 8), redMat);
    barrierArm.position.set(2.5, 2.2, -3.4);
    barrierArm.rotation.z = -0.35; // Raised open so Patrol Jeep can pull in!
    group.add(barrierArm);

    // Sculpted Uniformed Sri Lankan Police Officer NPC standing on duty!
    const officer = new THREE.Group();
    officer.position.set(-2.3, 0, -3.2);
    officer.rotation.y = 0.25;

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x996845, roughness: 0.72 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x1c1a18, roughness: 0.5 });

    for (const lx of [-0.11, 0.11]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.62, 6, 8), khakiMat);
      leg.position.set(lx, 0.45, 0);
      leg.castShadow = true;
      officer.add(leg);
      const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.065, 0.12, 5, 8), bootMat);
      boot.rotation.x = Math.PI / 2;
      boot.position.set(lx, 0.08, 0.04);
      officer.add(boot);
    }
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 6, 12), khakiMat);
    torso.scale.set(1.08, 1.0, 0.72);
    torso.position.y = 1.16;
    torso.castShadow = true;
    officer.add(torso);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 6, 14), bootMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.12, 0.75, 1);
    belt.position.y = 0.94;
    officer.add(belt);
    for (const ax of [-0.26, 0.26]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.44, 5, 8), khakiMat);
      arm.position.set(ax, 1.14, 0);
      officer.add(arm);
    }
    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.05, 6, 10), skinMat);
    head.position.y = 1.62;
    officer.add(head);
    // Iconic Sri Lankan Police Peaked Cap
    const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.115, 0.09, 12), khakiMat);
    capCrown.position.y = 1.74;
    officer.add(capCrown);
    const capPeak = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.14), bootMat);
    capPeak.position.set(0, 1.7, 0.11);
    officer.add(capPeak);

    group.add(officer);
    this.policeHandoverSpot = new THREE.Vector3(px - 2.3, py, pz - 1.5);
    this.scene.add(group);
  }

  _buildAncientRuins() {
    const rx = -64;
    const rz = -64;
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
    group.add(base1);

    for (const [px, pz, h] of [[-3.1, -3.1, 4.0], [3.1, -3.1, 3.8], [-3.1, 3.1, 2.5], [3.1, 3.1, 4.1]]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.56, h, 0.56), stoneMat);
      p.position.set(px, 0.72 + h * 0.5, pz);
      p.castShadow = true;
      group.add(p);
    }
    this.scene.add(group);
    this.addCollider(rx, rz, 5.2, 'ruins');
  }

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
    const ox = -76;
    const oz = 44;
    const mat = new THREE.MeshStandardMaterial({
      map: this.pbr.granite.map,
      bumpMap: this.pbr.granite.bumpMap,
      bumpScale: 0.22,
      roughness: 0.9,
    });
    for (const [dx, dz, sx, sy, sz, seed] of [
      [0, 0, 5.2, 3.4, 4.6, 1.2],
      [4.5, -2.5, 3.2, 2.5, 3.0, 2.7],
      [-4.2, 2.2, 3.6, 2.8, 3.1, 4.1],
    ]) {
      const x = ox + dx;
      const z = oz + dz;
      const mesh = new THREE.Mesh(this._createDisplacedBoulderGeometry(seed), mat);
      mesh.position.set(x, this.getHeightAt(x, z) + sy * 0.36, z);
      mesh.scale.set(sx, sy, sz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.addCollider(x, z, Math.max(sx, sz) * 0.76, 'rock');
    }
  }

  _createGnarledTrunkGeometry() {
    const parts = [];
    const makeBranch = (points, rStart, rEnd, radialSegs = 6) => {
      const curve = new THREE.CatmullRomCurve3(points);
      const tubularSegs = 6;
      const geo = new THREE.TubeGeometry(curve, tubularSegs, rStart, radialSegs, false);
      const pos = geo.attributes.position;
      const ringSize = radialSegs + 1;
      for (let i = 0; i <= tubularSegs; i++) {
        const t = i / tubularSegs;
        const center = curve.getPointAt(t);
        const radiusScale = THREE.MathUtils.lerp(1.0, rEnd / rStart, t);
        for (let j = 0; j < ringSize; j++) {
          const idx = i * ringSize + j;
          pos.setXYZ(
            idx,
            center.x + (pos.getX(idx) - center.x) * radiusScale,
            center.y + (pos.getY(idx) - center.y) * radiusScale,
            center.z + (pos.getZ(idx) - center.z) * radiusScale
          );
        }
      }
      geo.computeVertexNormals();
      return geo;
    };

    parts.push(
      makeBranch(
        [
          new THREE.Vector3(0, -0.15, 0),
          new THREE.Vector3(0.12, 1.35, 0.06),
          new THREE.Vector3(-0.08, 2.75, -0.05),
          new THREE.Vector3(0.05, 3.95, 0.04),
        ],
        0.36,
        0.16,
        7
      )
    );
    for (let i = 0; i < 4; i++) {
      const a = 0.2 + i * 1.58;
      const hStart = 2.6 + (i % 2) * 0.55;
      const reach = 1.7 + (i % 2) * 0.45;
      parts.push(
        makeBranch(
          [
            new THREE.Vector3(0, hStart, 0),
            new THREE.Vector3(Math.cos(a) * reach * 0.55, hStart + 0.9, Math.sin(a) * reach * 0.55),
            new THREE.Vector3(Math.cos(a) * reach, 4.45 + (i % 3) * 0.32, Math.sin(a) * reach),
          ],
          0.14,
          0.045,
          5
        )
      );
    }
    return mergeGeometries(parts);
  }

  _createCanopyClusterGeometry() {
    const planes = [];
    for (const s of [
      { rx: 0.2, ry: 0, rz: 0, y: 0 },
      { rx: -0.22, ry: Math.PI / 3, rz: 0.12, y: 0.18 },
      { rx: 0.18, ry: (Math.PI * 2) / 3, rz: -0.14, y: -0.12 },
      { rx: Math.PI * 0.46, ry: 0.3, rz: 0, y: 0.38 },
    ]) {
      const p = new THREE.PlaneGeometry(2.75, 2.45);
      p.rotateX(s.rx);
      p.rotateY(s.ry);
      p.rotateZ(s.rz);
      p.translate(0, s.y, 0);
      planes.push(p);
    }
    return mergeGeometries(planes);
  }

  // Populates both sanctuary trees AND ultra-dense enclosed Deep Jungle canopy + vines + rotting logs!
  _populateSanctuaryAndDeepJungle() {
    const rng = createRNG(2026);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const maxTrees = 520; // 320 sanctuary + 200 ultra-dense Deep Jungle canopy trees!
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
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.82,
    });
    applyWindSway(foliageMat, this.windUniform, 0.11, 0.45);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
    const canopyClusters = new THREE.InstancedMesh(clusterGeo, foliageMat, maxTrees * 4);
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    canopyClusters.castShadow = true;
    canopyClusters.receiveShadow = true;

    const canopyTints = [0xd4ecbe, 0xbedd9e, 0xdce6b6, 0x9ec882, 0xc2d896];
    const deepTints = [0x8eb874, 0x76a35e, 0x9ac07b, 0x699455];
    const crownOffsets = [
      [0, 4.95, 0, 1.22],
      [1.55, 4.5, 0.45, 0.98],
      [-1.42, 4.55, -0.6, 1.0],
      [0.2, 4.4, -1.45, 0.95],
    ];

    let treeCount = 0;
    let clusterCount = 0;

    const tryPlaceTree = (x, z, isDeepZone) => {
      if (treeCount >= maxTrees) return;
      if (Math.abs(x) > this.halfWorld - 8 || Math.abs(z) > this.halfWorld - 8) return;
      if (this.getTrackDistance(x, z) < (isDeepZone ? 5.6 : 6.4)) return;
      if (this.getFootpathDistance(x, z) < 3.2) return;
      if (Math.hypot(x + 8, z - 10) < 16) return;
      if (Math.hypot(x + 24, z - 56) < 15) return;
      if (Math.hypot(x - 20, z + 124) < 13) return; // Keep Illegal Logging Clearing open
      if (Math.hypot(x - 74, z + 86) < 6.5) return;
      if (Math.hypot(x + 64, z + 64) < 12) return;
      if (Math.hypot(x + 76, z - 44) < 11) return;

      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.48) return;

      const scale = isDeepZone ? 1.08 + rng() * 0.95 : 0.82 + rng() * 0.78;
      const rotY = rng() * Math.PI * 2;
      const cosR = Math.cos(rotY);
      const sinR = Math.sin(rotY);

      dummy.position.set(x, y - 0.12, z);
      dummy.rotation.set((rng() - 0.5) * 0.06, rotY, (rng() - 0.5) * 0.06);
      dummy.scale.set(scale, scale * (isDeepZone ? 1.15 + rng() * 0.3 : 0.92 + rng() * 0.22), scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(treeCount, dummy.matrix);

      const palette = isDeepZone ? deepTints : canopyTints;
      const baseHex = palette[Math.floor(rng() * palette.length)];
      for (const [ox, oy, oz, cs] of crownOffsets) {
        const wx = x + (ox * cosR - oz * sinR) * scale;
        const wz = z + (ox * sinR + oz * cosR) * scale;
        dummy.position.set(wx, y + oy * scale * (isDeepZone ? 1.12 : 1.0), wz);
        dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
        const s = scale * cs * (isDeepZone ? 1.15 : 0.95);
        dummy.scale.set(s, s * 0.88, s);
        dummy.updateMatrix();
        canopyClusters.setMatrixAt(clusterCount, dummy.matrix);
        color.setHex(baseHex).offsetHSL(0, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.08);
        canopyClusters.setColorAt(clusterCount, color);
        clusterCount++;
      }

      if (Math.hypot(x, z) < this.playableRadius + 4) {
        this.addCollider(x, z, 0.52 * scale, 'tree');
      }
      treeCount++;
    };

    // 1A. General Dry-Zone Sanctuary Trees (~300)
    for (let i = 0; i < 1400 && treeCount < 305; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 14 + Math.sqrt(rng()) * 154;
      tryPlaceTree(Math.cos(ang) * rad, Math.sin(ang) * rad, false);
    }

    // 1B. Ultra-Dense Enclosed Deep Jungle Canopy Zone around Trailhead -> Elephant -> Deer -> Logging Camp (~215)
    for (let i = 0; i < 1200 && treeCount < maxTrees; i++) {
      const x = -18 + rng() * 135;
      const z = -156 + rng() * 82;
      tryPlaceTree(x, z, true);
    }

    trunks.count = treeCount;
    canopyClusters.count = clusterCount;
    this.scene.add(trunks, canopyClusters);
    this.instancedGroups.trunks = { list: [trunks], fullCount: treeCount };
    this.instancedGroups.canopies = { list: [canopyClusters], fullCount: clusterCount };

    // 2. Hanging Jungle Vines draping down inside the Deep Jungle Zone!
    const vineGeo = new THREE.CylinderGeometry(0.025, 0.018, 5.2, 5);
    const vineMat = new THREE.MeshStandardMaterial({ color: 0x3b5c28, roughness: 0.9 });
    applyWindSway(vineMat, this.windUniform, 0.22, 0.75);
    const maxVines = 110;
    const vines = new THREE.InstancedMesh(vineGeo, vineMat, maxVines);
    let vineCount = 0;
    for (let i = 0; i < 260 && vineCount < maxVines; i++) {
      const x = -6 + rng() * 105;
      const z = -148 + rng() * 68;
      if (this.getFootpathDistance(x, z) < 2.2) continue;
      if (Math.hypot(x - 20, z + 124) < 12) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.5) continue;
      dummy.position.set(x, y + 3.4 + rng() * 2.2, z);
      dummy.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI, (rng() - 0.5) * 0.14);
      dummy.scale.set(1, 0.7 + rng() * 0.7, 1);
      dummy.updateMatrix();
      vines.setMatrixAt(vineCount++, dummy.matrix);
    }
    vines.count = vineCount;
    this.scene.add(vines);
    this.instancedGroups.vines = { list: [vines], fullCount: vineCount };

    // 3. Thick Undergrowth Bushes & Thorny Scrub (heavily concentrated in Deep Jungle!)
    const maxBushes = 540;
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
    for (let i = 0; i < 1600 && bushCount < maxBushes; i++) {
      const deepPick = bushCount > 240;
      const x = deepPick ? -16 + rng() * 126 : (rng() - 0.5) * (this.worldSize - 32);
      const z = deepPick ? -154 + rng() * 80 : (rng() - 0.5) * (this.worldSize - 32);
      if (this.getTrackDistance(x, z) < 4.6) continue;
      if (this.getFootpathDistance(x, z) < 2.3) continue;
      if (Math.hypot(x + 8, z - 10) < 12) continue;
      if (Math.hypot(x + 24, z - 56) < 12) continue;
      if (Math.hypot(x - 20, z + 124) < 11) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.16) continue;

      const s = 0.45 + rng() * 0.52;
      dummy.position.set(x, y + 0.48 * s, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s * 1.18, s * 0.86, s * 1.18);
      dummy.updateMatrix();
      bushes.setMatrixAt(bushCount, dummy.matrix);
      color.setHex(deepPick ? deepTints[Math.floor(rng() * deepTints.length)] : canopyTints[Math.floor(rng() * canopyTints.length)]).multiplyScalar(0.8);
      bushes.setColorAt(bushCount, color);
      bushCount++;
    }
    bushes.count = bushCount;
    this.scene.add(bushes);
    this.instancedGroups.bushes = { list: [bushes], fullCount: bushCount };

    // 4. Mossy Fallen Rotting Logs & Displaced Boulders
    const logGeo = new THREE.CylinderGeometry(0.26, 0.34, 4.2, 8);
    logGeo.rotateZ(Math.PI / 2);
    const rotLogs = new THREE.InstancedMesh(logGeo, trunkMat, 28);
    let rlCount = 0;
    for (let i = 0; i < 80 && rlCount < 28; i++) {
      const x = -10 + rng() * 110;
      const z = -150 + rng() * 72;
      if (this.getFootpathDistance(x, z) < 3.4 || this.getTrackDistance(x, z) < 6.0) continue;
      if (Math.hypot(x - 20, z + 124) < 12) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.4) continue;
      dummy.position.set(x, y + 0.2, z);
      dummy.rotation.set(0, rng() * Math.PI, 0.04);
      dummy.scale.set(0.8 + rng() * 0.5, 0.8 + rng() * 0.4, 0.8 + rng() * 0.4);
      dummy.updateMatrix();
      rotLogs.setMatrixAt(rlCount++, dummy.matrix);
    }
    rotLogs.count = rlCount;
    this.scene.add(rotLogs);

    const maxRocks = 135;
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
    for (let i = 0; i < 450 && rockCount < maxRocks; i++) {
      const x = (rng() - 0.5) * (this.worldSize - 38);
      const z = (rng() - 0.5) * (this.worldSize - 38);
      if (this.getTrackDistance(x, z) < 5.6 || this.getFootpathDistance(x, z) < 2.8) continue;
      if (Math.hypot(x + 8, z - 10) < 14 || Math.hypot(x + 24, z - 56) < 13) continue;
      if (Math.hypot(x - 20, z + 124) < 12) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.06) continue;
      const s = 0.55 + rng() * 1.45;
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

  _populateSwayingGrassField() {
    const rng = createRNG(7331);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const p1 = new THREE.PlaneGeometry(0.95, 0.86);
    p1.translate(0, 0.43, 0);
    const p2 = new THREE.PlaneGeometry(0.95, 0.86);
    p2.rotateY(Math.PI / 2);
    p2.translate(0, 0.43, 0);
    const tuftGeo = mergeGeometries([p1, p2]);

    const grassMat = new THREE.MeshStandardMaterial({
      map: this.pbr.grassAlpha,
      alphaTest: 0.32,
      side: THREE.DoubleSide,
      roughness: 0.88,
    });
    applyWindSway(grassMat, this.windUniform, 0.16, 1.25);

    const maxGrass = 1850;
    const grassMesh = new THREE.InstancedMesh(tuftGeo, grassMat, maxGrass);
    grassMesh.receiveShadow = true;

    const grassTints = [0xcbe094, 0xbfd684, 0xdce29a, 0xa8c876, 0x8db866];
    let count = 0;

    // Roadside tufts (~800)
    for (let i = 0; i < 1200 && count < 800; i++) {
      const sample = this.trackSamples[Math.floor(rng() * this.trackSamples.length)];
      const ang = rng() * Math.PI * 2;
      const offset = 3.6 + rng() * 9.5;
      const x = sample.x + Math.cos(ang) * offset;
      const z = sample.z + Math.sin(ang) * offset;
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

    // Dense Wewa shoreline reeds (~450)
    for (let i = 0; i < 650 && count < 1250; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = this.wewaRadius * (0.94 + rng() * 0.25);
      const x = this.wewaCenter.x + Math.cos(ang) * dist;
      const z = this.wewaCenter.z + Math.sin(ang) * dist;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY - 0.18 || y > this.waterY + 1.2) continue;
      const s = 0.95 + rng() * 1.1;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * 1.42, s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(count, dummy.matrix);
      color.setHex(0xb4d078);
      grassMesh.setColorAt(count, color);
      count++;
    }

    // Thick Deep-Jungle Ferns & Undergrowth Grass (~600)
    for (let i = 0; i < 950 && count < maxGrass; i++) {
      const x = -14 + rng() * 120;
      const z = -152 + rng() * 78;
      if (this.getFootpathDistance(x, z) < 1.5 || this.getTrackDistance(x, z) < 3.6) continue;
      if (Math.hypot(x - 20, z + 124) < 9) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.15) continue;
      const s = 0.8 + rng() * 0.95;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * 1.15, s);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(count, dummy.matrix);
      color.setHex(0x88b45c);
      grassMesh.setColorAt(count, color);
      count++;
    }

    grassMesh.count = count;
    this.scene.add(grassMesh);
    this.instancedGroups.grass = { list: [grassMesh], fullCount: count };
  }

  _buildSoaringBirds() {
    const birdMat = new THREE.MeshStandardMaterial({ color: 0x26211c, roughness: 0.75, side: THREE.DoubleSide });
    const wingGeo = new THREE.BufferGeometry();
    wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, 0, 0, -0.22, 1.05, 0.08, -0.05], 3));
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
        altitude: 25 + rng() * 15,
        speed: 0.14 + rng() * 0.1,
        angle: rng() * Math.PI * 2,
        flapPhase: rng() * Math.PI * 2,
      });
    }
  }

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
    const isPerf = level === 'performance' || level === 'low';
    for (const key of Object.keys(this.instancedGroups)) {
      const grp = this.instancedGroups[key];
      const r = key === 'grass' ? (isPerf ? 0.42 : 1.0) : isPerf ? 0.62 : 1.0;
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

    const diff = this.targetNight - this.nightFactor;
    if (Math.abs(diff) > 0.001) this.nightFactor += diff * Math.min(1, dt * 2.1);
    else this.nightFactor = this.targetNight;
    const n = this.nightFactor;

    this._updateSkySunPosition(n);

    // Smooth dappled Deep-Jungle atmosphere haze when hiking under dense canopy
    const targetDJ = focusPosition ? this.getDeepJungleFactorAt(focusPosition.x, focusPosition.z) : 0;
    this.deepJungleFactor += (targetDJ - this.deepJungleFactor) * Math.min(1, dt * 2.2);
    const dj = this.deepJungleFactor;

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

    // Fog blends golden-hour haze -> dappled deep-jungle green mist -> moonlit night mist
    const dayFog = new THREE.Color(0xdec49b).lerp(new THREE.Color(0x526b4e), dj * 0.65);
    this.fog.color.copy(dayFog).lerp(new THREE.Color(0x091622), n);
    this.fog.density = 0.0046 + dj * 0.0052 + n * 0.0064;

    this.sunLight.intensity = (2.35 - dj * 0.55) * (1 - smoothstep(0.0, 0.78, n));
    this.moonLight.intensity = 0.65 * smoothstep(0.2, 0.9, n);

    this.hemiLight.color.setHex(0xc2dff8).lerp(new THREE.Color(0x6b9468), dj * 0.45).lerp(new THREE.Color(0x284768), n);
    this.hemiLight.groundColor.setHex(0x6c5739).lerp(new THREE.Color(0x0c1612), n);
    this.hemiLight.intensity = 0.88 * (1 - n) + 0.36 * n;

    this.nightDomeMat.opacity = smoothstep(0.28, 0.92, n);
    this.moonDisc.material.opacity = smoothstep(0.3, 0.9, n);
    this.moonDisc.position.y = 14 + n * 118;
    this.starMat.opacity = smoothstep(0.35, 0.95, n) * 0.94;

    for (const item of this.nightLanterns) {
      item.light.intensity = item.maxIntensity * smoothstep(0.25, 0.85, n);
      item.mat.emissiveIntensity = 0.25 + smoothstep(0.2, 0.85, n) * 2.4;
    }
    if (this.officeWindowMat) {
      this.officeWindowMat.emissiveIntensity = 0.08 + smoothstep(0.25, 0.85, n) * 1.05;
    }

    // Update Custom Wewa Water Shader Uniforms
    if (this.waterUniforms) {
      this.waterUniforms.uTime.value = this.elapsed;
      this.waterUniforms.uNight.value = n;
      this.waterUniforms.uSunDir.value.copy(n > 0.5 ? new THREE.Vector3(-0.6, 0.65, -0.45) : this.sunVector).normalize();
      this.waterUniforms.uShallowColor.value.setHex(0x528d7b).lerp(new THREE.Color(0x14333d), n);
      this.waterUniforms.uDeepColor.value.setHex(0x134e5e).lerp(new THREE.Color(0x071a29), n);
      this.waterUniforms.uSkyColor.value.setHex(0xf4cf94).lerp(new THREE.Color(0x162b42), n);
      this.waterUniforms.uFogColor.value.copy(this.fog.color);
      this.waterUniforms.uFogDensity.value = this.fog.density;
    }

    // Animate Armory Halo pulse
    if (this.armoryHalo && this.armoryHalo.visible) {
      const s = 0.92 + 0.16 * Math.sin(this.elapsed * 3.8);
      this.armoryHalo.scale.set(s, s, 1);
    }

    // Animate Police Checkpost Flashing Blue & Red Beacon!
    if (this.policeBeaconLight) {
      const flashBlue = Math.sin(this.elapsed * 9.0) > 0;
      this.policeBeaconLight.color.setHex(flashBlue ? 0x1e88ff : 0xff2828);
      this.policeBeaconLight.intensity = 2.6 + n * 3.2;
      this.policeBlueBulb.material.emissiveIntensity = flashBlue ? 3.5 : 0.25;
      this.policeRedBulb.material.emissiveIntensity = flashBlue ? 0.25 : 3.5;
    }

    // Animate perched white egrets subtle head looking
    for (const e of this.egrets) {
      e.neck.rotation.y = Math.sin(this.elapsed * 0.9 + e.phase) * 0.45;
      e.neck.rotation.x = Math.sin(this.elapsed * 1.4 + e.phase) * 0.12;
    }

    // Animate soaring sky birds
    for (const b of this.birds) {
      b.group.visible = n < 0.78;
      if (!b.group.visible) continue;
      b.angle += b.speed * dt;
      b.group.position.set(
        b.cx + Math.cos(b.angle) * b.radius,
        b.altitude + Math.sin(this.elapsed * 0.8 + b.flapPhase) * 1.6,
        b.cz + Math.sin(b.angle) * b.radius
      );
      b.group.rotation.y = -b.angle;
      const flap = Math.sin(this.elapsed * 5.2 + b.flapPhase) * 0.36;
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }

    // Animate golden dust motes / night fireflies
    if (this.motes) {
      this.moteMat.color.setHex(0xffe194).lerp(new THREE.Color(0xd2ff5e), n);
      this.moteMat.size = THREE.MathUtils.lerp(0.28, 0.48, n);
      this.moteMat.opacity = THREE.MathUtils.lerp(0.36, 0.78, n) * (0.78 + 0.22 * Math.sin(this.elapsed * 2.8));
      const pos = this.motes.geometry.attributes.position;
      for (let i = 0; i < this.moteSeeds.length; i++) {
        const s = this.moteSeeds[i];
        const t = this.elapsed * s.speed + s.phase;
        pos.setXYZ(i, s.x + Math.sin(t) * 1.25, s.y + Math.sin(t * 1.3) * 0.42, s.z + Math.cos(t * 0.85) * 1.25);
      }
      pos.needsUpdate = true;
    }
  }
}
