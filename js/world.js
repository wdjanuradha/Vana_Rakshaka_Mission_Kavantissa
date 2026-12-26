// Sri Lankan Dry-Zone Wildlife Sanctuary World (Yala / Wilpattu / Anuradhapura vibe)
// Includes rolling terrain, winding red-earth patrol track, scenic wewa reservoir,
// Forest Beat Office outpost, wooden watchtower, ancient Kavantissa stone ruins,
// dense InstancedMesh low-poly flora/rocks, and smooth Day/Night lighting + atmosphere.

import * as THREE from 'three';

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

export class SanctuaryWorld {
  constructor(scene) {
    this.scene = scene;
    this.worldSize = 360;
    this.halfWorld = 180;
    this.playableRadius = 158;
    this.waterY = -0.35;

    // Wewa (Reservoir) center
    this.wewaCenter = new THREE.Vector2(58, -48);
    this.wewaRadius = 34;

    // Day/Night state (0 = golden tropical day, 1 = moonlit misty night)
    this.targetNight = 0;
    this.nightFactor = 0;

    // Spatial hash for fast collision checks
    this.colliders = [];
    this.gridCellSize = 12;
    this.colliderGrid = new Map();

    // Landmarks for compass & location HUD (extensible for Phase 2/3 missions)
    this.landmarks = [
      { id: 'beatOffice', icon: '🏠', en: 'Beat Office Outpost', si: 'වනජීවී බීට් කාර්යාලය', x: -11, z: 10, radius: 22 },
      { id: 'wewa', icon: '💧', en: 'Kavantissa Wewa', si: 'කාවන්තිස්ස වැව', x: 58, z: -48, radius: 52 },
      { id: 'watchtower', icon: '🗼', en: 'Wewa Watchtower', si: 'වැව් නිරීක්ෂණ කුළුණ', x: 24, z: -24, radius: 18 },
      { id: 'ruins', icon: '🏛️', en: 'Ancient Stone Ruins', si: 'පුරාණ කාවන්තිස්ස නටබුන්', x: -66, z: -64, radius: 28 },
      { id: 'rockOutcrop', icon: '🪨', en: 'Granite Rock Knoll', si: 'ගල් තලාව', x: -72, z: 54, radius: 26 },
    ];

    this.nightLanterns = [];
    this.instancedGroups = {};
    this.waterMesh = null;
    this.waterBasePos = null;
    this.fireflies = null;
    this.stars = null;
    this.elapsed = 0;

    // Build track distance lookup first so terrain, visuals & physics share it
    this._buildPatrolTrackData();
    this._setupAtmosphereAndLighting();
    this._buildTerrain();
    this._buildWewaWaterAndShore();
    this._buildBeatOffice();
    this._buildWatchtower();
    this._buildAncientRuins();
    this._buildGraniteOutcrop();
    this._populateDryZoneFlora();
    this._buildFireflies();
  }

  _buildPatrolTrackData() {
    // Winding red-earth patrol loop passing Beat Office, Wewa bund, deep jungle, Ancient Ruins & Granite Knoll
    const pts = [
      new THREE.Vector3(2, 0, 12),
      new THREE.Vector3(14, 0, -4),
      new THREE.Vector3(34, 0, -10),
      new THREE.Vector3(68, 0, -8),
      new THREE.Vector3(98, 0, -30),
      new THREE.Vector3(98, 0, -70),
      new THREE.Vector3(64, 0, -98),
      new THREE.Vector3(14, 0, -102),
      new THREE.Vector3(-42, 0, -84),
      new THREE.Vector3(-82, 0, -48),
      new THREE.Vector3(-90, 0, 8),
      new THREE.Vector3(-56, 0, 62),
      new THREE.Vector3(-12, 0, 64),
      new THREE.Vector3(6, 0, 38),
    ];

    this.trackCurve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.5);
    const samples = this.trackCurve.getSpacedPoints(220);

    // Precompute a 128x128 grid of distance-to-track for O(1) lookups
    this.trackGridRes = 128;
    this.trackDistGrid = new Float32Array(this.trackGridRes * this.trackGridRes);

    for (let gz = 0; gz < this.trackGridRes; gz++) {
      const wz = -this.halfWorld + (gz / (this.trackGridRes - 1)) * this.worldSize;
      for (let gx = 0; gx < this.trackGridRes; gx++) {
        const wx = -this.halfWorld + (gx / (this.trackGridRes - 1)) * this.worldSize;
        let minD2 = 1e9;
        for (let i = 0; i < samples.length; i++) {
          const dx = wx - samples[i].x;
          const dz = wz - samples[i].z;
          const d2 = dx * dx + dz * dz;
          if (d2 < minD2) minD2 = d2;
        }
        this.trackDistGrid[gz * this.trackGridRes + gx] = Math.sqrt(minD2);
      }
    }
  }

  getTrackDistance(x, z) {
    const u = ((x + this.halfWorld) / this.worldSize) * (this.trackGridRes - 1);
    const v = ((z + this.halfWorld) / this.worldSize) * (this.trackGridRes - 1);
    const x0 = Math.max(0, Math.min(this.trackGridRes - 2, Math.floor(u)));
    const z0 = Math.max(0, Math.min(this.trackGridRes - 2, Math.floor(v)));
    const fx = Math.max(0, Math.min(1, u - x0));
    const fz = Math.max(0, Math.min(1, v - z0));

    const idx = z0 * this.trackGridRes + x0;
    const d00 = this.trackDistGrid[idx];
    const d10 = this.trackDistGrid[idx + 1];
    const d01 = this.trackDistGrid[idx + this.trackGridRes];
    const d11 = this.trackDistGrid[idx + this.trackGridRes + 1];

    const a = d00 + (d10 - d00) * fx;
    const b = d01 + (d11 - d01) * fx;
    return a + (b - a) * fz;
  }

  // Organic wewa distance metric (< 1.0 means inside reservoir basin)
  _wewaNormalizedDist(x, z) {
    const dx = x - this.wewaCenter.x;
    const dz = z - this.wewaCenter.z;
    const angle = Math.atan2(dz, dx);
    const wobble =
      1.0 +
      0.14 * Math.sin(angle * 2.0 + 0.7) +
      0.08 * Math.cos(angle * 3.0 - 0.5);
    const r = this.wewaRadius * wobble;
    return Math.sqrt(dx * dx + dz * dz) / r;
  }

  getHeightAt(x, z) {
    // Gentle rolling Sri Lankan dry-zone terrain
    let h =
      Math.sin(x * 0.024) * Math.cos(z * 0.022) * 2.1 +
      Math.sin((x + z) * 0.052) * 0.75 +
      Math.cos(x * 0.085 - z * 0.068) * 0.35;

    // Scenic raised granite knoll in SW quadrant
    const knollDist = Math.hypot(x + 72, z - 54);
    if (knollDist < 36) {
      h += (1 - smoothstep(4, 36, knollDist)) * 5.2;
    }

    // Subtle raised perimeter rim beyond playable area so horizon feels enclosed by jungle hills
    const edgeDist = Math.hypot(x, z);
    if (edgeDist > 142) {
      h += smoothstep(142, 180, edgeDist) * 11.0;
    }

    // Flatten Beat Office yard cleanly
    const beatDist = Math.hypot(x + 8, z - 10);
    if (beatDist < 22) {
      const f = 1 - smoothstep(10, 22, beatDist);
      h = h * (1 - f) + 0.45 * f;
    }

    // Flatten Ancient Ruins terrace slightly
    const ruinsDist = Math.hypot(x + 66, z + 64);
    if (ruinsDist < 22) {
      const f = 1 - smoothstep(9, 22, ruinsDist);
      h = h * (1 - f) + 1.25 * f;
    }

    // Wewa reservoir basin depression & earthen tank bund (වැව් බැම්ම)
    const wd = this._wewaNormalizedDist(x, z);
    if (wd < 1.38) {
      if (wd < 1.05) {
        const basin = 1 - smoothstep(0.35, 1.05, wd);
        const shoreBlend = 1 - smoothstep(0.85, 1.15, wd);
        h = h * (1 - shoreBlend) + (this.waterY - 2.2 * basin + 0.32 * (1 - basin)) * shoreBlend;
      } else {
        // Gentle earthen bund along south/west edge of the wewa
        const bund = Math.sin(((wd - 1.05) / 0.33) * Math.PI);
        h += bund * 0.75;
      }
    }

    // Smoothly grade the red-earth gravel patrol track so 4x4 driving feels great
    const td = this.getTrackDistance(x, z);
    if (td < 7.5) {
      const trackFlat = 1 - smoothstep(3.2, 7.5, td);
      const smoothBase = Math.max(this.waterY + 0.65, h * 0.55 + 0.4);
      h = h * (1 - trackFlat) + smoothBase * trackFlat;
    }

    return h;
  }

  getSurfaceType(x, z) {
    const h = this.getHeightAt(x, z);
    if (h < this.waterY + 0.08) return 'water';
    if (this.getTrackDistance(x, z) < 4.1) return 'gravel';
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
    return lang === 'si' ? 'වියළි කලාපීය වන අඩවිය' : 'Dry-Zone Jungle Reserve';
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

  resolveCollision(pos, entityRadius) {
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

    // Keep inside sanctuary perimeter
    const r = Math.hypot(pos.x, pos.z);
    if (r > this.playableRadius) {
      const scale = this.playableRadius / r;
      pos.x *= scale;
      pos.z *= scale;
      hit = true;
    }

    return hit;
  }

  _setupAtmosphereAndLighting() {
    this.fog = new THREE.FogExp2(0xd8ccb4, 0.0068);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x9bc5d8);

    // Custom lightweight Sky Dome with smooth Day/Night gradient
    this.skyUniforms = {
      uTopColor: { value: new THREE.Color(0x3a7ca5) },
      uHorizonColor: { value: new THREE.Color(0xf1d4a4) },
      uBottomColor: { value: new THREE.Color(0x6c7c58) },
    };

    const skyGeo = new THREE.SphereGeometry(290, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uBottomColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.55, max(h, 0.0)));
          col = mix(col, uBottomColor, smoothstep(0.0, -0.25, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Sun & Moon visual discs
    this.sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(18, 24),
      new THREE.MeshBasicMaterial({ color: 0xfff0c4, fog: false })
    );
    this.sunDisc.position.set(145, 118, -110);
    this.sunDisc.lookAt(0, 0, 0);
    this.scene.add(this.sunDisc);

    this.moonDisc = new THREE.Mesh(
      new THREE.CircleGeometry(12, 24),
      new THREE.MeshBasicMaterial({ color: 0xddeaff, fog: false, transparent: true, opacity: 0 })
    );
    this.moonDisc.position.set(-125, 130, -105);
    this.moonDisc.lookAt(0, 0, 0);
    this.scene.add(this.moonDisc);

    // Starfield for night sky
    const starCount = 420;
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
      color: 0xeaf3ff,
      size: 1.7,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.scene.add(this.stars);

    // Lights
    this.hemiLight = new THREE.HemisphereLight(0xcbe6f7, 0x5c5338, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffe1a8, 1.85);
    this.sunLight.position.set(85, 78, -62);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    const sc = 72;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.moonLight = new THREE.DirectionalLight(0x7aa4d6, 0.0);
    this.moonLight.position.set(-70, 82, -55);
    this.scene.add(this.moonLight);
  }

  _buildTerrain() {
    const segs = 136;
    const geo = new THREE.PlaneGeometry(this.worldSize, this.worldSize, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);

    const cTrack = new THREE.Color(0xa64e2b);      // Sri Lankan red-earth gravel
    const cTrackEdge = new THREE.Color(0xb87342);  // Dusty ochre verge
    const cGrass1 = new THREE.Color(0x4f6d31);     // Dry-zone olive grass
    const cGrass2 = new THREE.Color(0x3a5426);     // Deep jungle moss/green
    const cDryScrub = new THREE.Color(0x767a3f);   // Sun-baked savanna patch
    const cSand = new THREE.Color(0xc2a874);       // Wewa sandy bank
    const cMud = new THREE.Color(0x4c4433);        // Underwater tank silt
    const cRock = new THREE.Color(0x6d6a62);       // Granite knoll tint
    const temp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = this.getHeightAt(x, z);
      pos.setY(i, y);

      // Base dry-zone grass variation
      const n = 0.5 + 0.5 * Math.sin(x * 0.07) * Math.cos(z * 0.07);
      temp.copy(cGrass1).lerp(cGrass2, n);
      const dryPatch = 0.5 + 0.5 * Math.sin(x * 0.035 + 1.5) * Math.sin(z * 0.04);
      if (dryPatch > 0.62) {
        temp.lerp(cDryScrub, (dryPatch - 0.62) * 1.6);
      }

      // Granite knoll tint
      if (y > 3.6) {
        temp.lerp(cRock, smoothstep(3.6, 6.2, y) * 0.65);
      }

      // Wewa sandy shore & mud bed
      if (y < this.waterY + 0.85) {
        const sandT = 1 - smoothstep(this.waterY - 0.1, this.waterY + 0.85, y);
        temp.lerp(cSand, sandT * 0.85);
      }
      if (y < this.waterY - 0.15) {
        const mudT = 1 - smoothstep(this.waterY - 1.1, this.waterY - 0.15, y);
        temp.lerp(cMud, mudT * 0.85);
      }

      // Beat Office gravel clearing
      const beatDist = Math.hypot(x + 6, z - 10);
      if (beatDist < 14) {
        const bT = 1 - smoothstep(6, 14, beatDist);
        temp.lerp(cTrackEdge, bT * 0.78);
      }

      // Winding red-earth gravel patrol track
      const td = this.getTrackDistance(x, z);
      if (td < 5.8) {
        const vergeT = 1 - smoothstep(3.4, 5.8, td);
        const coreT = 1 - smoothstep(2.2, 3.8, td);
        temp.lerp(cTrackEdge, vergeT * 0.82);
        temp.lerp(cTrack, coreT * 0.92);
      }

      // Subtle micro-variation so low-poly shading feels natural
      const micro = (Math.sin(x * 0.63 + z * 0.41) * 0.035);
      colors[i * 3] = Math.max(0, Math.min(1, temp.r + micro));
      colors[i * 3 + 1] = Math.max(0, Math.min(1, temp.g + micro));
      colors[i * 3 + 2] = Math.max(0, Math.min(1, temp.b + micro));
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
      flatShading: true,
    });

    this.terrainMesh = new THREE.Mesh(geo, mat);
    this.terrainMesh.receiveShadow = true;
    this.scene.add(this.terrainMesh);
  }

  _buildWewaWaterAndShore() {
    // Shimmering reflective low-poly reservoir surface with animated wave ripples
    const planeGeo = new THREE.PlaneGeometry(this.wewaRadius * 2.45, this.wewaRadius * 2.45, 28, 28);
    planeGeo.rotateX(-Math.PI / 2);
    this.waterBasePos = Float32Array.from(planeGeo.attributes.position.array);

    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x266b78,
      roughness: 0.14,
      metalness: 0.42,
      transparent: true,
      opacity: 0.86,
      flatShading: true,
    });

    this.waterMesh = new THREE.Mesh(planeGeo, this.waterMat);
    this.waterMesh.position.set(this.wewaCenter.x, this.waterY, this.wewaCenter.z);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    // Floating Lotus / Lily Pads around the shallow edges of the Wewa
    const rng = createRNG(404);
    const padGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.05, 7);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x3b7a38, roughness: 0.7 });
    const flowerGeo = new THREE.ConeGeometry(0.18, 0.24, 5);
    const flowerMat = new THREE.MeshStandardMaterial({ color: 0xf4a8c4, roughness: 0.5 });

    const padCount = 44;
    const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, 14);
    const dummy = new THREE.Object3D();

    let placed = 0;
    let fPlaced = 0;
    for (let attempt = 0; attempt < 260 && placed < padCount; attempt++) {
      const ang = rng() * Math.PI * 2;
      const dist = this.wewaRadius * (0.58 + rng() * 0.34);
      const px = this.wewaCenter.x + Math.cos(ang) * dist;
      const pz = this.wewaCenter.z + Math.sin(ang) * dist;
      const h = this.getHeightAt(px, pz);
      if (h < this.waterY - 0.15 && h > this.waterY - 1.3) {
        const s = 0.65 + rng() * 0.7;
        dummy.position.set(px, this.waterY + 0.03, pz);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(s, 1, s);
        dummy.updateMatrix();
        pads.setMatrixAt(placed++, dummy.matrix);

        if (fPlaced < 14 && rng() > 0.65) {
          dummy.position.set(px, this.waterY + 0.14, pz);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flowers.setMatrixAt(fPlaced++, dummy.matrix);
        }
      }
    }
    pads.count = placed;
    flowers.count = fPlaced;
    this.scene.add(pads);
    this.scene.add(flowers);
  }

  _makeSignTexture(titleTop, titleBottom) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#1b4328';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#e5bd67';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 144);

    ctx.fillStyle = '#f5f2e6';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(titleTop, 256, 68);

    ctx.fillStyle = '#e5bd67';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(titleBottom, 256, 118);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildBeatOffice() {
    // Authentic wooden Sri Lankan DWC Forest Beat Office Outpost
    const ox = -11;
    const oz = 10;
    const oy = this.getHeightAt(ox, oz);

    const group = new THREE.Group();
    group.position.set(ox, oy, oz);
    group.rotation.y = Math.PI * 0.42; // Faces toward patrol track & parked jeep

    const woodDark = new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.88 });
    const woodMid = new THREE.MeshStandardMaterial({ color: 0x7b5434, roughness: 0.85 });
    const plinthMat = new THREE.MeshStandardMaterial({ color: 0x7a776f, roughness: 0.92 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x8f3c26, roughness: 0.78 }); // Terracotta clay-tile roof
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x2a3b34,
      emissive: 0xffb85c,
      emissiveIntensity: 0.08,
      roughness: 0.3,
    });
    this.officeWindowMat = windowMat;

    // Raised stone plinth / veranda floor
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.75, 6.2), plinthMat);
    plinth.position.y = 0.37;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Veranda wooden steps
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.36, 1.0), woodDark);
    step.position.set(0, 0.18, 3.45);
    step.receiveShadow = true;
    group.add(step);

    // Main timber cabin walls
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.1, 4.2), woodMid);
    cabin.position.set(0, 2.28, -0.65);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    group.add(cabin);

    // Door & windows
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 0.12), woodDark);
    door.position.set(0, 1.85, 1.46);
    group.add(door);

    for (const wx of [-2.1, 2.1]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.05, 0.12), windowMat);
      win.position.set(wx, 2.35, 1.46);
      group.add(win);
    }

    // Porch posts
    for (const px of [-3.6, -1.2, 1.2, 3.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.05, 6), woodDark);
      post.position.set(px, 2.25, 2.7);
      post.castShadow = true;
      group.add(post);
    }

    // Pitched clay-tile roof with generous tropical eaves
    const roofGeo = new THREE.ConeGeometry(6.4, 2.2, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set(1.12, 1.0, 0.88);
    roof.position.set(0, 4.78, 0.3);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    // DWC Bilingual Signboard mounted on front porch beam
    const signTex = this._makeSignTexture('DWC BEAT OFFICE', 'වනජීවී බීට් කාර්යාලය');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.95, 0.1),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.55 })
    );
    sign.position.set(0, 3.55, 2.86);
    group.add(sign);

    // Radio mast beside office
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.07, 7.6, 6),
      new THREE.MeshStandardMaterial({ color: 0x9aa3a0, metalness: 0.5, roughness: 0.4 })
    );
    mast.position.set(4.6, 3.8, -1.6);
    group.add(mast);

    // Porch lantern (glows warmly at night)
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffe49e,
      emissive: 0xffa63d,
      emissiveIntensity: 0.3,
    });
    const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lanternMat);
    lanternBulb.position.set(0, 3.2, 2.3);
    group.add(lanternBulb);

    const lanternLight = new THREE.PointLight(0xffad4c, 0, 18, 1.6);
    lanternLight.position.set(0, 3.0, 2.4);
    group.add(lanternLight);
    this.nightLanterns.push({ light: lanternLight, mat: lanternMat, maxIntensity: 2.6 });

    // Wooden supply crates beside outpost
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), woodDark);
    crate.position.set(-4.7, 0.45, 0.5);
    crate.castShadow = true;
    group.add(crate);

    this.scene.add(group);
    this.addCollider(ox, oz, 4.6, 'building');
  }

  _buildWatchtower() {
    // Wooden wildlife viewing tower overlooking Kavantissa Wewa
    const tx = 24;
    const tz = -24;
    const ty = this.getHeightAt(tx, tz);

    const group = new THREE.Group();
    group.position.set(tx, ty, tz);
    group.rotation.y = -Math.PI * 0.25;

    const timber = new THREE.MeshStandardMaterial({ color: 0x624328, roughness: 0.88 });
    const thatch = new THREE.MeshStandardMaterial({ color: 0x9b8247, roughness: 0.95 });

    // 4 tall timber stilts
    for (const sx of [-1.6, 1.6]) {
      for (const sz of [-1.6, 1.6]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6.2, 6), timber);
        leg.position.set(sx, 3.1, sz);
        leg.castShadow = true;
        group.add(leg);
      }
    }

    // Viewing deck platform
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.24, 3.8), timber);
    deck.position.y = 4.2;
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Railings
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.14), timber);
    rail1.position.set(0, 5.1, 1.8);
    group.add(rail1);
    const rail2 = rail1.clone();
    rail2.position.z = -1.8;
    group.add(rail2);

    // Thatched pyramid roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.8, 4), thatch);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 7.0;
    roof.castShadow = true;
    group.add(roof);

    // Warm beacon lantern at night
    const lMat = new THREE.MeshStandardMaterial({
      color: 0xffe4a0,
      emissive: 0xff9f38,
      emissiveIntensity: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), lMat);
    bulb.position.set(0, 5.8, 0);
    group.add(bulb);

    const light = new THREE.PointLight(0xffa947, 0, 20, 1.5);
    light.position.set(0, 5.6, 0);
    group.add(light);
    this.nightLanterns.push({ light, mat: lMat, maxIntensity: 2.2 });

    this.scene.add(group);
    this.addCollider(tx, tz, 2.4, 'building');
  }

  _buildAncientRuins() {
    // Ancient mossy Sri Lankan stone pillars & terrace (foreshadowing Kavantissa Legacy!)
    const rx = -66;
    const rz = -64;
    const ry = this.getHeightAt(rx, rz);

    const group = new THREE.Group();
    group.position.set(rx, ry, rz);

    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x7a7b71,
      roughness: 0.94,
      flatShading: true,
    });
    const mossStoneMat = new THREE.MeshStandardMaterial({
      color: 0x627058,
      roughness: 0.95,
      flatShading: true,
    });

    // Stepped ancient terrace
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(11, 0.7, 11), mossStoneMat);
    base1.position.y = 0.35;
    base1.receiveShadow = true;
    base1.castShadow = true;
    group.add(base1);

    const base2 = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.6, 8.2), stoneMat);
    base2.position.y = 0.95;
    base2.receiveShadow = true;
    group.add(base2);

    // Ancient carved granite pillars (some standing, some tilted/broken)
    const pillarSpecs = [
      [-3.1, -3.1, 4.1, 0.03, 0],
      [3.1, -3.1, 3.8, -0.04, 0.02],
      [-3.1, 3.1, 2.5, 0.12, -0.05],
      [3.1, 3.1, 4.2, -0.02, -0.03],
      [0, -3.1, 3.3, 0.05, 0.06],
    ];

    for (const [px, pz, h, rotX, rotZ] of pillarSpecs) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.55), stoneMat);
      p.position.set(px, 1.2 + h * 0.5, pz);
      p.rotation.set(rotX, 0.1, rotZ);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.25, 0.82), mossStoneMat);
      cap.position.set(px, 1.2 + h, pz);
      group.add(cap);
    }

    // Moonstone-inspired semicircular entrance slab
    const moonstone = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7, 1.8, 0.16, 12, 1, false, 0, Math.PI),
      stoneMat
    );
    moonstone.position.set(0, 0.09, 5.7);
    moonstone.rotation.y = -Math.PI / 2;
    group.add(moonstone);

    this.scene.add(group);
    this.addCollider(rx, rz, 5.2, 'ruins');
  }

  _buildGraniteOutcrop() {
    // Iconic Yala/Wilpattu weathered granite boulders on the SW knoll
    const ox = -72;
    const oz = 54;
    const mat = new THREE.MeshStandardMaterial({
      color: 0x6e6a61,
      roughness: 0.92,
      flatShading: true,
    });

    const boulders = [
      [0, 0, 5.2, 3.4, 4.6],
      [4.5, -2.5, 3.2, 2.5, 3.0],
      [-4.2, 2.2, 3.6, 2.8, 3.1],
      [1.2, 4.1, 2.6, 2.0, 2.5],
    ];

    for (const [dx, dz, sx, sy, sz] of boulders) {
      const x = ox + dx;
      const z = oz + dz;
      const y = this.getHeightAt(x, z);
      const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), mat);
      mesh.position.set(x, y + sy * 0.42, z);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.set(dx * 0.2, dz * 0.3, 0.15);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
      this.addCollider(x, z, Math.max(sx, sz) * 0.78, 'rock');
    }
  }

  _populateDryZoneFlora() {
    const rng = createRNG(2026);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    // 1. Umbrella Dry-Zone Canopy Trees (Palu / Weera / Acacia style)
    const maxTrees = 420;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 3.8, 6);
    trunkGeo.translate(0, 1.9, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.92, flatShading: true });

    // Layered broad canopy
    const crownGeo = new THREE.DodecahedronGeometry(2.3, 0);
    crownGeo.scale(1.25, 0.56, 1.25);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86, flatShading: true });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, maxTrees);
    const crownsUpper = new THREE.InstancedMesh(crownGeo, crownMat, maxTrees);
    trunks.castShadow = true;
    crowns.castShadow = true;
    crowns.receiveShadow = true;

    const foliagePalette = [0x2f5a27, 0x3b6b2b, 0x4b742f, 0x294d23, 0x5a7832];

    let treeCount = 0;
    for (let i = 0; i < 1400 && treeCount < maxTrees; i++) {
      const ang = rng() * Math.PI * 2;
      const rad = 14 + Math.sqrt(rng()) * 155;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;

      if (Math.abs(x) > this.halfWorld - 8 || Math.abs(z) > this.halfWorld - 8) continue;
      // Keep patrol track, Beat Office, Watchtower, Ruins & Wewa clear
      if (this.getTrackDistance(x, z) < 6.4) continue;
      if (Math.hypot(x + 8, z - 10) < 16) continue;
      if (Math.hypot(x - 24, z + 24) < 7) continue;
      if (Math.hypot(x + 66, z + 64) < 12) continue;
      if (Math.hypot(x + 72, z - 54) < 10) continue;

      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.45) continue;

      const scale = 0.78 + rng() * 0.85;
      const rotY = rng() * Math.PI * 2;

      dummy.position.set(x, y - 0.15, z);
      dummy.rotation.set((rng() - 0.5) * 0.08, rotY, (rng() - 0.5) * 0.08);
      dummy.scale.set(scale, scale * (0.9 + rng() * 0.3), scale);
      dummy.updateMatrix();
      trunks.setMatrixAt(treeCount, dummy.matrix);

      // Lower broad canopy
      dummy.position.set(x, y + 3.4 * scale, z);
      dummy.rotation.set(0, rotY, 0);
      dummy.scale.set(scale * (0.95 + rng() * 0.35), scale, scale * (0.95 + rng() * 0.35));
      dummy.updateMatrix();
      crowns.setMatrixAt(treeCount, dummy.matrix);

      // Upper offset canopy tuft
      dummy.position.set(x + (rng() - 0.5) * 0.9, y + 4.35 * scale, z + (rng() - 0.5) * 0.9);
      dummy.scale.set(scale * 0.72, scale * 0.82, scale * 0.72);
      dummy.updateMatrix();
      crownsUpper.setMatrixAt(treeCount, dummy.matrix);

      color.setHex(foliagePalette[Math.floor(rng() * foliagePalette.length)]);
      crowns.setColorAt(treeCount, color);
      color.offsetHSL(0, 0.04, 0.05);
      crownsUpper.setColorAt(treeCount, color);

      if (rad < this.playableRadius + 4) {
        this.addCollider(x, z, 0.55 * scale, 'tree');
      }
      treeCount++;
    }

    trunks.count = treeCount;
    crowns.count = treeCount;
    crownsUpper.count = treeCount;
    this.scene.add(trunks, crowns, crownsUpper);
    this.instancedGroups.trees = { list: [trunks, crowns, crownsUpper], fullCount: treeCount };

    // 2. Scrub Bushes & Dry-Zone Shrubs
    const maxBushes = 440;
    const bushGeo = new THREE.IcosahedronGeometry(0.95, 0);
    bushGeo.scale(1.25, 0.72, 1.25);
    const bushMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, flatShading: true });
    const bushes = new THREE.InstancedMesh(bushGeo, bushMat, maxBushes);
    bushes.receiveShadow = true;

    const bushColors = [0x3d6328, 0x4d732f, 0x627a34, 0x2d4f22];
    let bushCount = 0;
    for (let i = 0; i < 1200 && bushCount < maxBushes; i++) {
      const x = (rng() - 0.5) * (this.worldSize - 30);
      const z = (rng() - 0.5) * (this.worldSize - 30);
      if (this.getTrackDistance(x, z) < 4.9) continue;
      if (Math.hypot(x + 8, z - 10) < 12) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.15) continue;

      const s = 0.65 + rng() * 0.95;
      dummy.position.set(x, y + 0.35 * s, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * (0.8 + rng() * 0.4), s);
      dummy.updateMatrix();
      bushes.setMatrixAt(bushCount, dummy.matrix);

      color.setHex(bushColors[Math.floor(rng() * bushColors.length)]);
      bushes.setColorAt(bushCount, color);
      bushCount++;
    }
    bushes.count = bushCount;
    this.scene.add(bushes);
    this.instancedGroups.bushes = { list: [bushes], fullCount: bushCount };

    // 3. Scattered Rocks & Boulders
    const maxRocks = 130;
    const rockGeo = new THREE.DodecahedronGeometry(0.9, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x767268, roughness: 0.93, flatShading: true });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, maxRocks);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    let rockCount = 0;
    for (let i = 0; i < 400 && rockCount < maxRocks; i++) {
      const x = (rng() - 0.5) * (this.worldSize - 40);
      const z = (rng() - 0.5) * (this.worldSize - 40);
      if (this.getTrackDistance(x, z) < 5.8) continue;
      if (Math.hypot(x + 8, z - 10) < 14) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.05) continue;

      const s = 0.55 + rng() * 1.45;
      dummy.position.set(x, y + 0.25 * s, z);
      dummy.rotation.set(rng() * 3, rng() * 3, rng() * 3);
      dummy.scale.set(s * 1.2, s * 0.72, s);
      dummy.updateMatrix();
      rocks.setMatrixAt(rockCount, dummy.matrix);

      if (s > 1.05) {
        this.addCollider(x, z, s * 0.82, 'rock');
      }
      rockCount++;
    }
    rocks.count = rockCount;
    this.scene.add(rocks);
    this.instancedGroups.rocks = { list: [rocks], fullCount: rockCount };

    // 4. Tall Reeds & Dry-Zone Grass Blades around Wewa shoreline and track verges
    const maxReeds = 420;
    const reedGeo = new THREE.ConeGeometry(0.14, 1.35, 4);
    reedGeo.translate(0, 0.65, 0);
    const reedMat = new THREE.MeshStandardMaterial({ color: 0x7d8c3e, roughness: 0.9, flatShading: true });
    const reeds = new THREE.InstancedMesh(reedGeo, reedMat, maxReeds);

    let reedCount = 0;
    // Shoreline reeds around Wewa
    for (let i = 0; i < 240 && reedCount < maxReeds; i++) {
      const ang = rng() * Math.PI * 2;
      const dist = this.wewaRadius * (0.94 + rng() * 0.22);
      const x = this.wewaCenter.x + Math.cos(ang) * dist;
      const z = this.wewaCenter.z + Math.sin(ang) * dist;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY - 0.35 || y > this.waterY + 1.1) continue;

      const s = 0.7 + rng() * 0.85;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      reeds.setMatrixAt(reedCount++, dummy.matrix);
    }
    // Scattered dry grass tufts
    for (let i = 0; i < 260 && reedCount < maxReeds; i++) {
      const x = (rng() - 0.5) * 260;
      const z = (rng() - 0.5) * 260;
      const td = this.getTrackDistance(x, z);
      if (td < 3.6 || td > 14) continue;
      const y = this.getHeightAt(x, z);
      if (y < this.waterY + 0.3) continue;

      const s = 0.45 + rng() * 0.55;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(s, s * 0.8, s);
      dummy.updateMatrix();
      reeds.setMatrixAt(reedCount++, dummy.matrix);
    }
    reeds.count = reedCount;
    this.scene.add(reeds);
    this.instancedGroups.reeds = { list: [reeds], fullCount: reedCount };
  }

  _buildFireflies() {
    const count = 95;
    const rng = createRNG(909);
    const positions = new Float32Array(count * 3);
    this.fireflySeeds = [];

    for (let i = 0; i < count; i++) {
      const x = (rng() - 0.5) * 180;
      const z = (rng() - 0.5) * 180;
      const y = Math.max(this.waterY + 0.6, this.getHeightAt(x, z)) + 0.7 + rng() * 2.2;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.fireflySeeds.push({ x, y, z, phase: rng() * Math.PI * 2, speed: 0.7 + rng() * 0.9 });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.fireflyMat = new THREE.PointsMaterial({
      color: 0xd9ff6b,
      size: 0.45,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fireflies = new THREE.Points(geo, this.fireflyMat);
    this.scene.add(this.fireflies);
  }

  toggleDayNight() {
    this.targetNight = this.targetNight > 0.5 ? 0 : 1;
    return this.targetNight > 0.5;
  }

  setQuality(level) {
    const ratio = level === 'low' ? 0.55 : level === 'medium' ? 0.82 : 1.0;
    for (const key of Object.keys(this.instancedGroups)) {
      const grp = this.instancedGroups[key];
      const count = Math.floor(grp.fullCount * ratio);
      for (const m of grp.list) m.count = count;
    }

    if (level === 'low') {
      this.sunLight.castShadow = false;
    } else {
      this.sunLight.castShadow = true;
      const sz = level === 'high' ? 2048 : 1024;
      if (this.sunLight.shadow.mapSize.width !== sz) {
        this.sunLight.shadow.mapSize.set(sz, sz);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
    }
  }

  update(dt, focusPosition) {
    this.elapsed += dt;

    // Smooth Day <-> Night transition
    const diff = this.targetNight - this.nightFactor;
    if (Math.abs(diff) > 0.001) {
      this.nightFactor += diff * Math.min(1, dt * 2.2);
    } else {
      this.nightFactor = this.targetNight;
    }

    const n = this.nightFactor;

    // Keep shadow frustum centered near player/jeep for crisp shadows everywhere
    if (focusPosition) {
      this.sunLight.position.set(focusPosition.x + 65, 72, focusPosition.z - 52);
      this.sunLight.target.position.set(focusPosition.x, focusPosition.y, focusPosition.z);
      this.sunLight.target.updateMatrixWorld();
      this.skyDome.position.set(focusPosition.x, 0, focusPosition.z);
    }

    // Interpolate Sky Dome, Fog & Lighting
    this.skyUniforms.uTopColor.value.setHex(0x377ca6).lerp(new THREE.Color(0x060f1d), n);
    this.skyUniforms.uHorizonColor.value.setHex(0xf2d199).lerp(new THREE.Color(0x132635), n);
    this.skyUniforms.uBottomColor.value.setHex(0x6e7b54).lerp(new THREE.Color(0x071115), n);

    this.fog.color.setHex(0xdccdb0).lerp(new THREE.Color(0x0b1922), n);
    this.fog.density = 0.0056 + n * 0.0062;

    this.sunLight.intensity = 1.85 * (1 - n);
    this.moonLight.intensity = 0.58 * n;

    this.hemiLight.color.setHex(0xd4ebfa).lerp(new THREE.Color(0x284768), n);
    this.hemiLight.groundColor.setHex(0x63573b).lerp(new THREE.Color(0x0d1712), n);
    this.hemiLight.intensity = 0.88 * (1 - n) + 0.34 * n;

    // Sun, Moon & Stars visibility
    this.sunDisc.visible = n < 0.88;
    this.sunDisc.position.y = 118 - n * 130;
    this.moonDisc.material.opacity = smoothstep(0.25, 0.9, n);
    this.moonDisc.position.y = 10 + n * 120;
    this.starMat.opacity = smoothstep(0.3, 0.95, n) * 0.92;

    // Outpost lanterns & window glow at night
    for (const item of this.nightLanterns) {
      item.light.intensity = item.maxIntensity * smoothstep(0.25, 0.85, n);
      item.mat.emissiveIntensity = 0.2 + smoothstep(0.2, 0.85, n) * 2.2;
    }
    if (this.officeWindowMat) {
      this.officeWindowMat.emissiveIntensity = 0.06 + smoothstep(0.25, 0.85, n) * 0.95;
    }

    // Water color & subtle surface ripples
    this.waterMat.color.setHex(0x276e7a).lerp(new THREE.Color(0x0c2434), n);
    if (this.waterMesh && this.waterBasePos) {
      const pos = this.waterMesh.geometry.attributes.position;
      const t = this.elapsed * 1.4;
      for (let i = 0; i < pos.count; i++) {
        const bx = this.waterBasePos[i * 3];
        const bz = this.waterBasePos[i * 3 + 2];
        const wave = Math.sin(bx * 0.22 + t) * 0.055 + Math.cos(bz * 0.19 + t * 0.8) * 0.045;
        pos.setY(i, wave);
      }
      pos.needsUpdate = true;
    }

    // Drifting fireflies at night
    if (this.fireflies) {
      const ffOpacity = smoothstep(0.35, 0.9, n) * (0.72 + 0.28 * Math.sin(this.elapsed * 3.0));
      this.fireflyMat.opacity = ffOpacity;
      this.fireflies.visible = ffOpacity > 0.02;
      if (this.fireflies.visible) {
        const pos = this.fireflies.geometry.attributes.position;
        for (let i = 0; i < this.fireflySeeds.length; i++) {
          const s = this.fireflySeeds[i];
          const t = this.elapsed * s.speed + s.phase;
          pos.setXYZ(
            i,
            s.x + Math.sin(t) * 1.1,
            s.y + Math.sin(t * 1.4) * 0.35,
            s.z + Math.cos(t * 0.9) * 1.1
          );
        }
        pos.needsUpdate = true;
      }
    }
  }
}
