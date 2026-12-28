// Procedural High-Detail Canvas PBR Texture Generator & Optional GLB Model Loader
// Synthesizes seamless Albedo, Bump, Roughness, and Alpha textures at runtime
// so there are zero blocky flat-shaded primitives and zero external asset dependencies.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

function makeRNG(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { srgb = true, repeat = 1, wrap = THREE.RepeatWrapping } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeat, repeat);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Tileable micro-detail terrain texture (multiplies cleanly with biome vertex colors)
export function createTerrainDetailPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(1122);

  // Neutral-bright warm base so vertex colors drive biome hues accurately
  ctxA.fillStyle = '#dcdad2';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Organic soil blotches & grassy speckles (wrapped across edges for seamlessness)
  for (let i = 0; i < 1600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.2 + rng() * 4.5;
    const v = Math.floor(195 + (rng() - 0.5) * 65);
    const bv = Math.floor(128 + (rng() - 0.5) * 110);

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
        ctxA.fillStyle = `rgba(${v},${v - 2},${v - 8},0.28)`;
        ctxA.beginPath();
        ctxA.arc(x + ox, y + oy, r, 0, Math.PI * 2);
        ctxA.fill();

        ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
        ctxB.beginPath();
        ctxB.arc(x + ox, y + oy, r * 0.85, 0, Math.PI * 2);
        ctxB.fill();
      }
    }
  }

  // Fine gravel pebbles & grass blades
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 3 + rng() * 6;
    const ang = rng() * Math.PI * 2;
    ctxA.strokeStyle = rng() > 0.5 ? 'rgba(255,252,238,0.22)' : 'rgba(92,86,70,0.25)';
    ctxA.lineWidth = 1;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxA.stroke();

    ctxB.strokeStyle = rng() > 0.5 ? 'rgba(215,215,215,0.4)' : 'rgba(55,55,55,0.4)';
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxB.stroke();
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 48 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 48 }),
  };
}

// Dedicated Laterite Sri Lankan red-earth dirt road with gravel grain & faint tire tracks
export function createLateriteRoadPBR() {
  const w = 256;
  const h = 256;
  const cAlb = makeCanvas(w, h);
  const cBump = makeCanvas(w, h);
  const cRough = makeCanvas(w, h);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const ctxR = cRough.getContext('2d');
  const rng = makeRNG(3344);

  // Rich Sri Lankan laterite terracotta base
  ctxA.fillStyle = '#a44d29';
  ctxA.fillRect(0, 0, w, h);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, w, h);
  ctxR.fillStyle = '#e0e0e0';
  ctxR.fillRect(0, 0, w, h);

  // Soft dusty verges on left/right edges
  const edgeGrad = ctxA.createLinearGradient(0, 0, w, 0);
  edgeGrad.addColorStop(0.0, 'rgba(130, 96, 52, 0.55)');
  edgeGrad.addColorStop(0.14, 'rgba(164, 77, 41, 0.0)');
  edgeGrad.addColorStop(0.86, 'rgba(164, 77, 41, 0.0)');
  edgeGrad.addColorStop(1.0, 'rgba(130, 96, 52, 0.55)');
  ctxA.fillStyle = edgeGrad;
  ctxA.fillRect(0, 0, w, h);

  // Twin faint compacted jeep tire tracks running along V (y axis)
  for (const tx of [w * 0.31, w * 0.69]) {
    const rutGrad = ctxA.createLinearGradient(tx - 24, 0, tx + 24, 0);
    rutGrad.addColorStop(0, 'rgba(72, 30, 14, 0)');
    rutGrad.addColorStop(0.5, 'rgba(72, 30, 14, 0.34)');
    rutGrad.addColorStop(1, 'rgba(72, 30, 14, 0)');
    ctxA.fillStyle = rutGrad;
    ctxA.fillRect(tx - 24, 0, 48, h);

    // Compacted track slightly lower in bump & slightly smoother in roughness
    ctxB.fillStyle = 'rgba(55,55,55,0.28)';
    ctxB.fillRect(tx - 15, 0, 30, h);
    ctxR.fillStyle = 'rgba(175,175,175,0.5)';
    ctxR.fillRect(tx - 15, 0, 30, h);

    // Subtle chevron tire lug impressions
    ctxB.fillStyle = 'rgba(40,40,40,0.22)';
    for (let y = 0; y < h; y += 14) {
      ctxB.fillRect(tx - 11, y, 22, 4);
    }
  }

  // Laterite gravel pebbles & ochre dust grain
  for (let i = 0; i < 2400; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.8 + rng() * 2.6;
    const pick = rng();
    ctxA.fillStyle =
      pick > 0.65
        ? 'rgba(196, 114, 62, 0.45)'
        : pick > 0.3
        ? 'rgba(112, 46, 22, 0.4)'
        : 'rgba(218, 178, 128, 0.32)';
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();

    const bv = pick > 0.5 ? 195 : 70;
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 1 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 1 }),
    roughnessMap: toTexture(cRough, { srgb: false, repeat: 1 }),
  };
}

// Rough tropical tree bark PBR (furrowed ridges + dry-zone moss/lichen flecks)
export function createBarkPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(5566);

  ctxA.fillStyle = '#4e3927';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#707070';
  ctxB.fillRect(0, 0, size, size);

  // Vertical bark fissures
  for (let i = 0; i < 140; i++) {
    const x = rng() * size;
    const w = 1.5 + rng() * 5.5;
    const dark = rng() > 0.42;
    ctxA.fillStyle = dark ? 'rgba(38,25,15,0.55)' : 'rgba(102,78,54,0.45)';
    ctxA.fillRect(x, 0, w, size);
    ctxB.fillStyle = dark ? 'rgba(30,30,30,0.65)' : 'rgba(210,210,210,0.55)';
    ctxB.fillRect(x, 0, w, size);
  }

  // Cross bark cracks & subtle dry-zone olive lichen
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.5 + rng() * 6;
    if (rng() > 0.86) {
      ctxA.fillStyle = 'rgba(96, 114, 68, 0.28)';
      ctxA.beginPath();
      ctxA.arc(x, y, r, 0, Math.PI * 2);
      ctxA.fill();
    } else {
      ctxB.fillStyle = rng() > 0.5 ? 'rgba(220,220,220,0.3)' : 'rgba(35,35,35,0.35)';
      ctxB.fillRect(x, y, r * 1.4, 2);
    }
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 2 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 2 }),
  };
}

// Alpha-textured multi-leaf tropical foliage cluster (airy organic crowns!)
export function createFoliageAlphaTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = makeRNG(7788);

  ctx.clearRect(0, 0, size, size);

  // Draw ~70 overlapping organic tropical leaves radiating in a lush cluster
  for (let i = 0; i < 74; i++) {
    const ang = rng() * Math.PI * 2;
    const dist = Math.sqrt(rng()) * 86;
    const cx = size * 0.5 + Math.cos(ang) * dist;
    const cy = size * 0.5 + Math.sin(ang) * dist;
    const leafRot = ang + (rng() - 0.5) * 1.1;
    const len = 24 + rng() * 26;
    const wid = 10 + rng() * 11;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(leafRot);

    // Rich shaded greens (darker interior, sunlit outer leaves)
    const shade = 0.72 + (dist / 95) * 0.42 + (rng() - 0.5) * 0.18;
    const r = Math.min(255, Math.floor(72 * shade));
    const g = Math.min(255, Math.floor(126 * shade));
    const b = Math.min(255, Math.floor(48 * shade));

    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(0, -wid, len * 0.5, 0);
    ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
    ctx.fill();

    // Subtle sunlit midrib vein
    ctx.strokeStyle = `rgba(176, 212, 102, 0.32)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(len * 0.42, 0);
    ctx.stroke();

    ctx.restore();
  }

  return toTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

// Alpha-textured tropical grass tuft & fern blades
export function createGrassTuftAlphaTexture() {
  const size = 128;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const rng = makeRNG(9900);

  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const baseX = size * 0.5 + (rng() - 0.5) * 44;
    const tipX = baseX + (rng() - 0.5) * 48;
    const tipY = 8 + rng() * 44;
    const ctrlX = (baseX + tipX) * 0.5 + (rng() - 0.5) * 16;
    const ctrlY = (size + tipY) * 0.48;
    const w = 4 + rng() * 4;

    const grad = ctx.createLinearGradient(baseX, size, tipX, tipY);
    grad.addColorStop(0, '#2a451c');
    grad.addColorStop(0.55, '#557b30');
    grad.addColorStop(1, '#9db14c');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX - w * 0.5, size);
    ctx.quadraticCurveTo(ctrlX - w * 0.2, ctrlY, tipX, tipY);
    ctx.quadraticCurveTo(ctrlX + w * 0.25, ctrlY, baseX + w * 0.5, size);
    ctx.closePath();
    ctx.fill();
  }

  return toTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

// Metallic matte olive-green Jeep paint with lower Sri Lankan red-earth mud/dust splatter
export function createJeepPaintPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cRough = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxR = cRough.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(4242);

  // Subtle metallic olive-green base gradient
  const grad = ctxA.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#445a36');
  grad.addColorStop(0.65, '#3b4f30');
  grad.addColorStop(1, '#344429');
  ctxA.fillStyle = grad;
  ctxA.fillRect(0, 0, size, size);

  ctxR.fillStyle = '#929292'; // Semi-matte painted metal
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Fine metallic paint grain
  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    ctxA.fillStyle = rng() > 0.5 ? 'rgba(255,255,240,0.035)' : 'rgba(10,18,10,0.045)';
    ctxA.fillRect(x, y, 2, 2);
  }

  // Red-earth dust haze & mud splatter along lower portion (y > 60%)
  const dustGrad = ctxA.createLinearGradient(0, size * 0.55, 0, size);
  dustGrad.addColorStop(0, 'rgba(154, 82, 46, 0)');
  dustGrad.addColorStop(0.6, 'rgba(154, 82, 46, 0.25)');
  dustGrad.addColorStop(1, 'rgba(128, 60, 30, 0.62)');
  ctxA.fillStyle = dustGrad;
  ctxA.fillRect(0, size * 0.55, size, size * 0.45);

  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const y = size * (0.58 + Math.pow(rng(), 0.7) * 0.42);
    const r = 1.2 + rng() * 5.2;
    ctxA.fillStyle = rng() > 0.35 ? 'rgba(126, 56, 26, 0.55)' : 'rgba(168, 96, 56, 0.45)';
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();

    // Mud is rough & raised
    ctxR.fillStyle = 'rgba(245,245,245,0.75)';
    ctxR.beginPath();
    ctxR.arc(x, y, r, 0, Math.PI * 2);
    ctxR.fill();

    ctxB.fillStyle = 'rgba(190,190,190,0.55)';
    ctxB.beginPath();
    ctxB.arc(x, y, r, 0, Math.PI * 2);
    ctxB.fill();
  }

  return {
    map: toTexture(cAlb, { srgb: true, wrap: THREE.ClampToEdgeWrapping }),
    roughnessMap: toTexture(cRough, { srgb: false, wrap: THREE.ClampToEdgeWrapping }),
    bumpMap: toTexture(cBump, { srgb: false, wrap: THREE.ClampToEdgeWrapping }),
  };
}

// Deep-tread off-road 4x4 rubber tire PBR
export function createTireTreadPBR() {
  const w = 128;
  const h = 256;
  const cAlb = makeCanvas(w, h);
  const cBump = makeCanvas(w, h);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');

  ctxA.fillStyle = '#1d1e1e';
  ctxA.fillRect(0, 0, w, h);
  ctxB.fillStyle = '#303030';
  ctxB.fillRect(0, 0, w, h);

  // Chunky mud-terrain tread blocks + light red-earth dust in grooves
  ctxA.fillStyle = 'rgba(120, 62, 34, 0.38)';
  ctxA.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y += 22) {
    // Left & right staggered lugs
    ctxA.fillStyle = '#171919';
    ctxB.fillStyle = '#ebebeb';

    ctxA.fillRect(8, y + 2, 46, 14);
    ctxB.fillRect(8, y + 2, 46, 14);

    ctxA.fillRect(w - 54, (y + 11) % h, 46, 14);
    ctxB.fillRect(w - 54, (y + 11) % h, 46, 14);

    // Center rib lugs
    ctxA.fillRect(54, y + 5, 20, 12);
    ctxB.fillRect(54, y + 5, 20, 12);
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 2 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 2 }),
  };
}

// Woven khaki-olive uniform cotton twill fabric PBR
export function createFabricWeavePBR(baseHex = '#6d7748') {
  const size = 128;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');

  ctxA.fillStyle = baseHex;
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  // Diagonal twill weave
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const bright = ((x + y) / 4) % 2 === 0;
      ctxA.fillStyle = bright ? 'rgba(255,255,235,0.06)' : 'rgba(18,22,12,0.07)';
      ctxA.fillRect(x, y, 2, 2);
      ctxB.fillStyle = bright ? '#a8a8a8' : '#5c5c5c';
      ctxB.fillRect(x, y, 2, 2);
    }
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 4 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 4 }),
  };
}

// Weathered Sri Lankan granite & moss PBR for displaced boulders and ruins
export function createGraniteMossPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(6060);

  ctxA.fillStyle = '#737067';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 1200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.5 + rng() * 7;
    const p = rng();
    if (p > 0.84) {
      ctxA.fillStyle = 'rgba(78, 108, 56, 0.34)'; // Moss patch
    } else if (p > 0.45) {
      ctxA.fillStyle = 'rgba(148, 143, 130, 0.25)';
    } else {
      ctxA.fillStyle = 'rgba(54, 52, 48, 0.32)';
    }
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();

    const bv = p > 0.5 ? 185 : 65;
    ctxB.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    ctxB.beginPath();
    ctxB.arc(x, y, r * 0.9, 0, Math.PI * 2);
    ctxB.fill();
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 2 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 2 }),
  };
}

// Weathered timber plank PBR for Beat Office & Watchtower
export function createWoodPlankPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(8181);

  ctxA.fillStyle = '#6c492d';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#888888';
  ctxB.fillRect(0, 0, size, size);

  const plankH = 32;
  for (let y = 0; y < size; y += plankH) {
    const shade = Math.floor((rng() - 0.5) * 24);
    ctxA.fillStyle = `rgb(${112 + shade}, ${76 + Math.floor(shade * 0.7)}, ${46 + Math.floor(shade * 0.5)})`;
    ctxA.fillRect(0, y + 2, size, plankH - 3);

    // Plank seam
    ctxA.fillStyle = '#2d1c10';
    ctxA.fillRect(0, y, size, 2);
    ctxB.fillStyle = '#202020';
    ctxB.fillRect(0, y, size, 3);

    // Wood grain streaks
    for (let g = 0; g < 18; g++) {
      const gy = y + 3 + rng() * (plankH - 6);
      ctxA.fillStyle = rng() > 0.5 ? 'rgba(42,24,12,0.22)' : 'rgba(155,112,72,0.16)';
      ctxA.fillRect(0, gy, size, 1.4);
      ctxB.fillStyle = rng() > 0.5 ? 'rgba(170,170,170,0.25)' : 'rgba(60,60,60,0.25)';
      ctxB.fillRect(0, gy, size, 1.4);
    }
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 2 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 2 }),
  };
}

// Fresh Sri Lankan elephant footprint impression decal for Stage 1 Step 4
export function createElephantTracksTexture() {
  const size = 256;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');

  ctx.clearRect(0, 0, size, size);

  // Soft wet mud patch
  const mudGrad = ctx.createRadialGradient(128, 128, 16, 128, 128, 118);
  mudGrad.addColorStop(0, 'rgba(72, 52, 34, 0.92)');
  mudGrad.addColorStop(0.7, 'rgba(94, 68, 44, 0.7)');
  mudGrad.addColorStop(1, 'rgba(94, 68, 44, 0)');
  ctx.fillStyle = mudGrad;
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fill();

  // Draw two large distinct circular elephant footprints with 4 toenail scallops
  const prints = [
    { x: 96, y: 152, r: 34, rot: -0.35 },
    { x: 162, y: 102, r: 30, rot: -0.25 },
  ];
  for (const p of prints) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);

    // Recessed rim highlight
    ctx.fillStyle = 'rgba(162, 124, 82, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.12, p.r * 1.04, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deep footprint sole impression
    ctx.fillStyle = 'rgba(38, 26, 16, 0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 2, p.r * 0.92, p.r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iconic front toenail arcs
    ctx.fillStyle = 'rgba(26, 16, 10, 0.95)';
    for (let t = -1.5; t <= 1.5; t += 1) {
      const a = -Math.PI * 0.5 + t * 0.36;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * p.r * 0.85, Math.sin(a) * p.r * 0.82, p.r * 0.18, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  return toTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

// Soft radial dust sprite texture for rear-wheel dirt trail
export function createDustPuffTexture() {
  const size = 64;
  const c = makeCanvas(size, size);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  g.addColorStop(0, 'rgba(220, 152, 106, 0.92)');
  g.addColorStop(0.45, 'rgba(184, 114, 72, 0.52)');
  g.addColorStop(1, 'rgba(160, 96, 60, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return toTexture(c, { srgb: true, wrap: THREE.ClampToEdgeWrapping });
}

// High-craft wrinkled Sri Lankan elephant hide PBR (dark charcoal-grey with deep organic creases)
export function createElephantSkinPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(9421);

  ctxA.fillStyle = '#474340';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#868686';
  ctxB.fillRect(0, 0, size, size);

  // Subtle dusty earth blotches & mottled hide tone
  for (let i = 0; i < 650; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 2 + rng() * 10;
    const warm = rng() > 0.65;
    ctxA.fillStyle = warm ? 'rgba(92, 81, 68, 0.22)' : 'rgba(42, 40, 39, 0.26)';
    ctxA.beginPath();
    ctxA.arc(x, y, r, 0, Math.PI * 2);
    ctxA.fill();
  }

  // Intersecting deep leathery elephant skin wrinkles
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 8 + rng() * 26;
    const ang = (rng() > 0.35 ? 0 : Math.PI * 0.5) + (rng() - 0.5) * 0.65;
    const x2 = x + Math.cos(ang) * len;
    const y2 = y + Math.sin(ang) * len;

    ctxA.strokeStyle = 'rgba(26, 24, 22, 0.45)';
    ctxA.lineWidth = 1.0 + rng() * 1.4;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.lineTo(x2, y2);
    ctxA.stroke();

    ctxB.strokeStyle = 'rgba(28, 28, 28, 0.72)';
    ctxB.lineWidth = 1.5 + rng() * 1.6;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x2, y2);
    ctxB.stroke();

    // Raised crease ridge highlight
    ctxB.strokeStyle = 'rgba(210, 210, 210, 0.35)';
    ctxB.lineWidth = 1.0;
    ctxB.beginPath();
    ctxB.moveTo(x + 1.2, y + 1.2);
    ctxB.lineTo(x2 + 1.2, y2 + 1.2);
    ctxB.stroke();
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 3 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 3 }),
  };
}

// Woven Sri Lankan cadjan/thatch roof texture for Village Chena Watchhut (පැල)
export function createThatchPBR() {
  const size = 256;
  const cAlb = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxA = cAlb.getContext('2d');
  const ctxB = cBump.getContext('2d');
  const rng = makeRNG(7711);

  ctxA.fillStyle = '#7e6338';
  ctxA.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);

  for (let i = 0; i < 900; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const h = 14 + rng() * 28;
    const shade = Math.floor((rng() - 0.5) * 44);
    ctxA.strokeStyle = `rgb(${128 + shade}, ${100 + Math.floor(shade * 0.8)}, ${54 + Math.floor(shade * 0.5)})`;
    ctxA.lineWidth = 1.5 + rng() * 1.8;
    ctxA.beginPath();
    ctxA.moveTo(x, y);
    ctxA.lineTo(x + (rng() - 0.5) * 5, y + h);
    ctxA.stroke();

    const bv = Math.floor(128 + shade * 1.8);
    ctxB.strokeStyle = `rgb(${bv},${bv},${bv})`;
    ctxB.lineWidth = 2;
    ctxB.beginPath();
    ctxB.moveTo(x, y);
    ctxB.lineTo(x + (rng() - 0.5) * 5, y + h);
    ctxB.stroke();
  }

  return {
    map: toTexture(cAlb, { srgb: true, repeat: 3 }),
    bumpMap: toTexture(cBump, { srgb: false, repeat: 3 }),
  };
}

// Future-proof optional GLB loader: seamlessly swaps in custom .glb models if placed under ./assets/models/
const _gltfLoader = new GLTFLoader();

export async function tryLoadOptionalGLB(url) {
  if (!window.VR_ENABLE_CUSTOM_GLB) return null;
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return null;
    const gltf = await _gltfLoader.loadAsync(url);
    gltf.scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    return gltf;
  } catch {
    return null;
  }
}
