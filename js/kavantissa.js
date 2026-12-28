// Director's Cut v2.0 — Realistic Gunshot-Wounded Kavantissa Finale & Wildlife Vet Medical Rescue
// Replaces electric fence with a dignified, deeply emotional rescue at the misty Northern Wewa Clearing:
// - High-craft sculpted Sri Lankan Tusker with wrinkled dark charcoal-grey canvas PBR skin,
//   twin-domed skull, wide expressive ears with pale-pink speckled rims, tapering curved trunk,
//   sturdy pillar legs with toenails, and long gleaming creamy-ivory smoothly curved tusks!
// - Resting heavily on front knees/tilted flank with clear gunshot wound visual on front-right leg,
//   floating medical badge ("🩺 වෙඩි තුවාලය — ප්‍රතිකාර කරන්න"), spent shotgun shells & broken branches.
// - Glowing blood trail clues leading from Poacher Camp to Kavantissa during Mission 5.
// - Flashing Vet 4x4 Rescue Jeep, sculpted Wildlife Vet Doctor NPC, and 2 bright warm LED Tripod Floodlights!
// - 3-Step Interactive Vet Rescue (Step 2 wraps a visible clean white medical bandage around his leg!)
//   -> Golden Dawn Sunrise release where Kavantissa rises, trumpets proudly, and strides toward the Wewa!

import * as THREE from 'three';
import { createElephantSkinPBR } from './textures.js';
import { loadOptionalModel } from './modelLoader.js';

function makeMedicalBadgeTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 112;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(26, 12, 12, 0.86)';
  ctx.strokeStyle = '#ff6b52';
  ctx.lineWidth = 5;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(6, 6, 500, 100, 24);
  else ctx.rect(6, 6, 500, 100);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffe07a';
  ctx.font = 'bold 28px "Noto Sans Sinhala", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('🩺 වෙඩි තුවාලය — ප්‍රතිකාර කරන්න', 256, 52);
  ctx.fillStyle = '#f8cbc2';
  ctx.font = '600 20px "Outfit", sans-serif';
  ctx.fillText('GUNSHOT WOUND — PRESS [E] TO TREAT', 256, 86);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeEarSpeckleTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#474340';
  ctx.fillRect(0, 0, 256, 256);

  // Authentic Sri Lankan tusker pale-pink speckled depigmentation along outer ear rims
  for (let i = 0; i < 180; i++) {
    const ang = (i / 180) * Math.PI * 2;
    const r = 82 + (i % 7) * 6;
    const x = 128 + Math.cos(ang) * r;
    const y = 128 + Math.sin(ang) * r;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(206, 152, 146, 0.72)' : 'rgba(182, 134, 128, 0.45)';
    ctx.beginPath();
    ctx.arc(x, y, 4 + (i % 5) * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class KavantissaFinaleManager {
  constructor(scene, world, audio, voice, hud, lore) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.voice = voice;
    this.hud = hud;
    this.lore = lore;

    this.tuskerPos = this.world.missionPoints.kavantissaClearing.clone();
    this.tuskerPos.y = this.world.getHeightAt(this.tuskerPos.x, this.tuskerPos.z);

    // Rescue progression state:
    // 'hidden_trail' -> 'injured_unfound' -> 'found_awaiting_vet' -> 'vet_ready' (treatStep 0..2) -> 'sunrise_walking'
    this.found = false;
    this.vetArrived = false;
    this.treatStep = 0; // 0: extract bullet & clean, 1: antibiotics & bandage, 2: help rise, 3: complete!
    this.rescued = false;
    this.walkProgress = 0;
    this.rumbleTimer = 2.5;
    this.elapsed = 0;

    this._buildBloodTrailClues();
    this._buildCrimeSceneDetails();
    this._buildMajesticKavantissa();
    this._buildVetRescueTeamAndFloodlights();
    this._trySwapOptionalGLB();

    this.reset();
  }

  reset() {
    this.found = false;
    this.vetArrived = false;
    this.treatStep = 0;
    this.rescued = false;
    this.walkProgress = 0;
    this.rumbleTimer = 2.5;

    this.tuskerRoot.position.copy(this.tuskerPos);
    // Facing slightly toward the Wewa (southeast) so he can walk into the misty Wewa at sunrise!
    this.tuskerRoot.rotation.set(0, Math.PI * 0.22, 0);

    if (this.proceduralTusker) {
      this.proceduralTusker.position.set(0, -0.68, 0);
      this.proceduralTusker.rotation.set(0.14, 0, 0.22); // Resting heavily on knees / tilted flank
    }
    if (this.woundPatch) this.woundPatch.visible = true;
    if (this.bandageMesh) this.bandageMesh.visible = false;
    if (this.medBadgeSprite) this.medBadgeSprite.visible = false;
    if (this.vetGroup) this.vetGroup.visible = false;
    if (this.bloodTrailGroup) this.bloodTrailGroup.visible = false;
    if (this.vetDoctorRig) this.vetDoctorRig.talking = false;
  }

  async _trySwapOptionalGLB() {
    const loaded = await loadOptionalModel('./assets/models/kavantissa.glb', {
      targetHeight: 3.7,
      groundToZero: true,
    });
    if (!loaded) return;
    this.customModel = loaded.scene;
    this.proceduralTusker.visible = false;
    this.tuskerRoot.add(this.customModel);
  }

  // Glowing rain-soaked blood trail markers leading from Poacher Camp (-36,-96) -> Kavantissa (14,-66)
  _buildBloodTrailClues() {
    this.bloodTrailGroup = new THREE.Group();
    const start = this.world.missionPoints.poacherCamp;
    const end = this.tuskerPos;

    const stainMat = new THREE.MeshBasicMaterial({
      color: 0x991616,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff4c3b,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.trailHalos = [];
    const steps = 11;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const sway = Math.sin(t * Math.PI * 2.0) * 5.2;
      const x = THREE.MathUtils.lerp(start.x, end.x, t) + sway * 0.4;
      const z = THREE.MathUtils.lerp(start.z, end.z, t) + sway * 0.6;
      const y = this.world.getHeightAt(x, z);

      const stain = new THREE.Mesh(new THREE.CircleGeometry(0.45 + (i % 3) * 0.14, 12), stainMat);
      stain.rotation.x = -Math.PI / 2;
      stain.position.set(x, y + 0.06, z);
      this.bloodTrailGroup.add(stain);

      const halo = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 18), glowMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(x, y + 0.08, z);
      this.bloodTrailGroup.add(halo);
      this.trailHalos.push(halo);
    }

    this.bloodTrailGroup.visible = false;
    this.scene.add(this.bloodTrailGroup);
  }

  // Scattered spent red poacher shotgun shells & broken jungle branches near Kavantissa
  _buildCrimeSceneDetails() {
    this.sceneDetails = new THREE.Group();
    this.sceneDetails.position.copy(this.tuskerPos);

    const shellRed = new THREE.MeshStandardMaterial({ color: 0xc4221d, roughness: 0.45 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4ad46, metalness: 0.8, roughness: 0.3 });
    const branchMat = new THREE.MeshStandardMaterial({ color: 0x4b3421, roughness: 0.92 });

    const shellOffsets = [
      [3.8, 2.2, 0.6],
      [4.3, 1.8, -0.4],
      [3.1, 3.0, 1.2],
      [-2.8, 3.4, 0.9],
    ];
    for (const [sx, sz, rot] of shellOffsets) {
      const sg = new THREE.Group();
      const wy = this.world.getHeightAt(this.tuskerPos.x + sx, this.tuskerPos.z + sz) - this.tuskerPos.y;
      sg.position.set(sx, wy + 0.05, sz);
      sg.rotation.set(Math.PI / 2, 0, rot);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 8), shellRed);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 8), brassMat);
      cap.position.y = -0.07;
      sg.add(body, cap);
      this.sceneDetails.add(sg);
    }

    // Broken snapped branches showing Kavantissa's desperate struggle
    for (const [bx, bz, rot] of [[-2.4, -1.8, 0.5], [2.6, -2.2, -0.8], [-3.2, 1.4, 1.1]]) {
      const wy = this.world.getHeightAt(this.tuskerPos.x + bx, this.tuskerPos.z + bz) - this.tuskerPos.y;
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.075, 1.8, 6), branchMat);
      b.rotation.z = Math.PI / 2;
      b.rotation.y = rot;
      b.position.set(bx, wy + 0.08, bz);
      this.sceneDetails.add(b);
    }

    this.scene.add(this.sceneDetails);
  }

  _buildMajesticKavantissa() {
    this.tuskerRoot = new THREE.Group();
    this.tuskerRoot.position.copy(this.tuskerPos);

    this.proceduralTusker = new THREE.Group();
    this.tuskerRoot.add(this.proceduralTusker);

    const hidePBR = createElephantSkinPBR();
    const skinMat = new THREE.MeshStandardMaterial({
      map: hidePBR.map,
      bumpMap: hidePBR.bumpMap,
      bumpScale: 0.24,
      color: 0x5c5855,
      roughness: 0.88,
    });
    const earMat = new THREE.MeshStandardMaterial({
      map: makeEarSpeckleTexture(),
      bumpMap: hidePBR.bumpMap,
      bumpScale: 0.14,
      roughness: 0.86,
      side: THREE.DoubleSide,
    });
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xfff6dc,
      roughness: 0.18,
      metalness: 0.06,
      emissive: 0x261d0e,
      emissiveIntensity: 0.12,
    });
    const nailMat = new THREE.MeshStandardMaterial({ color: 0xbcb39f, roughness: 0.62 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161210, roughness: 0.12 });

    // Sculpted noble Sri Lankan tusker body (smooth organic curves, zero blockiness)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.38, 1.95, 12, 20), skinMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(0.96, 1.0, 1.12);
    torso.position.set(0, 2.38, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.proceduralTusker.add(torso);

    // Prominent arched Sri Lankan elephant spine & broad shoulder hump
    const shoulderArch = new THREE.Mesh(new THREE.SphereGeometry(1.28, 16, 14), skinMat);
    shoulderArch.scale.set(0.95, 1.08, 0.96);
    shoulderArch.position.set(0, 2.72, 0.88);
    shoulderArch.castShadow = true;
    this.proceduralTusker.add(shoulderArch);

    const rump = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 12), skinMat);
    rump.scale.set(0.94, 0.96, 1.0);
    rump.position.set(0, 2.28, -1.05);
    rump.castShadow = true;
    this.proceduralTusker.add(rump);

    // Sculpted Head Group (iconic twin-domed Asian elephant skull!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.92, 1.92);

    const skullMain = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 16), skinMat);
    skullMain.scale.set(0.92, 1.15, 0.98);
    skullMain.castShadow = true;
    this.headGroup.add(skullMain);

    for (const dx of [-0.34, 0.34]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), skinMat);
      dome.position.set(dx, 0.66, 0.1);
      dome.castShadow = true;
      this.headGroup.add(dome);
    }

    // Wide Expressive Ears with Pale-Pink Speckled Sri Lankan Rim Depigmentation!
    const makeEar = (side) => {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.84, 0.08, -0.18);
      const shape = new THREE.CircleGeometry(0.92, 20);
      const ear = new THREE.Mesh(shape, earMat);
      ear.scale.set(0.84, 1.18, 1.0);
      ear.rotation.y = side * 0.54;
      ear.castShadow = true;
      pivot.add(ear);
      return pivot;
    };
    this.leftEar = makeEar(1);
    this.rightEar = makeEar(-1);
    this.headGroup.add(this.leftEar, this.rightEar);

    // Soulful dark eyes
    for (const ex of [-0.54, 0.54]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), eyeMat);
      eye.position.set(ex, 0.16, 0.68);
      this.headGroup.add(eye);
    }

    // Iconic Long Gleaming Smoothly Curved Creamy-Ivory Tusks of Kavantissa!
    for (const side of [-1, 1]) {
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.38, -0.34, 0.48),
        new THREE.Vector3(side * 0.52, -0.74, 1.24),
        new THREE.Vector3(side * 0.44, -0.46, 2.08),
        new THREE.Vector3(side * 0.28, 0.18, 2.58),
      ]);
      const tuskGeo = new THREE.TubeGeometry(tuskCurve, 18, 0.105, 10, false);
      const pos = tuskGeo.attributes.position;
      const ringSize = 11;
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const center = tuskCurve.getPointAt(t);
        const s = 1.0 - t * 0.86;
        for (let j = 0; j < ringSize; j++) {
          const idx = i * ringSize + j;
          pos.setXYZ(
            idx,
            center.x + (pos.getX(idx) - center.x) * s,
            center.y + (pos.getY(idx) - center.y) * s,
            center.z + (pos.getZ(idx) - center.z) * s
          );
        }
      }
      tuskGeo.computeVertexNormals();
      const tusk = new THREE.Mesh(tuskGeo, ivoryMat);
      tusk.castShadow = true;
      this.headGroup.add(tusk);
    }

    // Gracefully Tapering Curved Trunk
    this.trunkPivot = new THREE.Group();
    this.trunkPivot.position.set(0, -0.14, 0.8);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.78, 0.36),
      new THREE.Vector3(0, -1.62, 0.26),
      new THREE.Vector3(0, -2.06, 0.62),
    ]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 16, 0.24, 10, false);
    const tPos = trunkGeo.attributes.position;
    const tRing = 11;
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const center = trunkCurve.getPointAt(t);
      const s = 1.0 - t * 0.56;
      for (let j = 0; j < tRing; j++) {
        const idx = i * tRing + j;
        tPos.setXYZ(
          idx,
          center.x + (tPos.getX(idx) - center.x) * s,
          center.y + (tPos.getY(idx) - center.y) * s,
          center.z + (tPos.getZ(idx) - center.z) * s
        );
      }
    }
    trunkGeo.computeVertexNormals();
    const trunk = new THREE.Mesh(trunkGeo, skinMat);
    trunk.castShadow = true;
    this.trunkPivot.add(trunk);
    this.headGroup.add(this.trunkPivot);
    this.proceduralTusker.add(this.headGroup);

    // 4 Sturdy Pillar Legs with Visible Toenails!
    this.legs = [];
    const legSpecs = [
      { x: 0.74, z: 1.12, injured: false }, // front-left
      { x: -0.74, z: 1.12, injured: true }, // front-right (Gunshot wounded leg!)
      { x: 0.74, z: -1.12, injured: false }, // hind-left
      { x: -0.74, z: -1.12, injured: false }, // hind-right
    ];

    for (const sp of legSpecs) {
      const piv = new THREE.Group();
      piv.position.set(sp.x, 1.62, sp.z);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.62, 14), skinMat);
      leg.position.y = -0.81;
      leg.castShadow = true;
      piv.add(leg);

      // 4 Realistic Elephant Toenails around lower foot front
      for (let n = -1.5; n <= 1.5; n += 1) {
        const a = n * 0.34;
        const nail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 6, 6), nailMat);
        nail.scale.set(1.0, 0.65, 0.7);
        nail.position.set(Math.sin(a) * 0.34, -1.54, Math.cos(a) * 0.34);
        piv.add(nail);
      }

      if (sp.injured) {
        // Dignified dark crimson gunshot wound patch on front-right upper leg/shoulder
        this.woundPatch = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 10),
          new THREE.MeshStandardMaterial({
            color: 0x6b0f0f,
            emissive: 0x450606,
            emissiveIntensity: 0.65,
            roughness: 0.55,
          })
        );
        this.woundPatch.scale.set(0.6, 1.1, 1.0);
        this.woundPatch.position.set(-0.26, -0.35, 0.16);
        piv.add(this.woundPatch);

        // Clean White Medical Bandage Wrap (becomes visible on Treatment Step 2!)
        this.bandageMesh = new THREE.Group();
        const wrapMat = new THREE.MeshStandardMaterial({ color: 0xf7f9fa, roughness: 0.62 });
        const crossRed = new THREE.MeshStandardMaterial({ color: 0xd93025, roughness: 0.5 });
        const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.39, 0.58, 14), wrapMat);
        wrap.position.y = -0.45;
        this.bandageMesh.add(wrap);
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.06), crossRed);
        c1.position.set(-0.37, -0.45, 0.08);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.22), crossRed);
        c2.position.set(-0.37, -0.45, 0.08);
        this.bandageMesh.add(c1, c2);
        this.bandageMesh.visible = false;
        piv.add(this.bandageMesh);
      }

      this.proceduralTusker.add(piv);
      this.legs.push(piv);
    }

    // Swishing Tail
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 1.15, 6), skinMat);
    tail.position.set(0, 1.72, -2.0);
    tail.rotation.x = 0.24;
    this.proceduralTusker.add(tail);

    // Floating Golden-Red Medical Cross Sprite above gunshot wound!
    const badgeMat = new THREE.SpriteMaterial({ map: makeMedicalBadgeTexture(), transparent: true, depthTest: false });
    this.medBadgeSprite = new THREE.Sprite(badgeMat);
    this.medBadgeSprite.scale.set(4.2, 0.92, 1);
    this.medBadgeSprite.position.set(-0.5, 3.3, 1.2);
    this.medBadgeSprite.visible = false;
    this.tuskerRoot.add(this.medBadgeSprite);

    this.scene.add(this.tuskerRoot);
  }

  // Vet Rescue Jeep + 2 Bright Warm LED Tripod Floodlights + Kneeling Wildlife Vet Doctor NPC!
  _buildVetRescueTeamAndFloodlights() {
    this.vetGroup = new THREE.Group();
    this.vetGroup.position.copy(this.tuskerPos);

    // 1. Vet 4x4 Rescue Jeep parked nearby with flashing amber roof beacon & warm headlights
    const vetJeep = new THREE.Group();
    vetJeep.position.set(-6.8, 0, 5.2);
    vetJeep.rotation.y = Math.PI * 0.65;

    const whiteBody = new THREE.MeshStandardMaterial({ color: 0xecf0ec, roughness: 0.42, metalness: 0.2 });
    const greenStripe = new THREE.MeshStandardMaterial({ color: 0x1e6b3a, roughness: 0.48 });
    const darkTire = new THREE.MeshStandardMaterial({ color: 0x1d1f21, roughness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x223846, roughness: 0.18, metalness: 0.4 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.78, 4.1), whiteBody);
    chassis.position.y = 0.88;
    chassis.castShadow = true;
    vetJeep.add(chassis);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 4.12), greenStripe);
    stripe.position.y = 0.85;
    vetJeep.add(stripe);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.82, 2.35), whiteBody);
    cabin.position.set(0, 1.65, -0.35);
    cabin.castShadow = true;
    vetJeep.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 0.1), glassMat);
    windshield.position.set(0, 1.66, 0.85);
    windshield.rotation.x = -0.22;
    vetJeep.add(windshield);

    for (const [wx, wz] of [[-0.95, 1.3], [0.95, 1.3], [-0.95, -1.3], [0.95, -1.3]]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), darkTire);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.42, wz);
      vetJeep.add(wheel);
    }

    // Flashing Amber Rescue Beacon on Vet Jeep Roof
    this.vetBeaconMat = new THREE.MeshStandardMaterial({
      color: 0xffae24,
      emissive: 0xff9800,
      emissiveIntensity: 3.5,
    });
    const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 10), this.vetBeaconMat);
    beacon.position.set(0, 2.16, 0.15);
    vetJeep.add(beacon);

    this.vetBeaconLight = new THREE.PointLight(0xffa420, 3.2, 22, 1.5);
    this.vetBeaconLight.position.set(0, 2.5, 0.15);
    vetJeep.add(this.vetBeaconLight);

    this.vetJeep = vetJeep;
    this.vetGroup.add(vetJeep);

    // 2. Two Bright Warm LED Tripod Floodlights dramatically illuminating Kavantissa through the rain!
    const tripodMat = new THREE.MeshStandardMaterial({ color: 0x26292c, metalness: 0.6, roughness: 0.4 });
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0xfff4d4,
      emissive: 0xffe4a0,
      emissiveIntensity: 5.5,
    });

    const floodPositions = [
      [-4.2, 2.6, 0.55],
      [3.2, 3.6, -0.58],
    ];
    for (const [fx, fz, rotY] of floodPositions) {
      const tripod = new THREE.Group();
      const fy = this.world.getHeightAt(this.tuskerPos.x + fx, this.tuskerPos.z + fz) - this.tuskerPos.y;
      tripod.position.set(fx, fy, fz);
      tripod.rotation.y = rotY;

      // 3 angled tripod legs + center mast
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 6), tripodMat);
        leg.position.set(Math.cos(a) * 0.32, 0.58, Math.sin(a) * 0.32);
        leg.rotation.z = Math.cos(a) * 0.32;
        leg.rotation.x = -Math.sin(a) * 0.32;
        tripod.add(leg);
      }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.45, 8), tripodMat);
      mast.position.y = 1.25;
      tripod.add(mast);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.16), tripodMat);
      housing.position.set(0, 2.48, 0);
      tripod.add(housing);
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.28), ledMat);
      panel.position.set(0, 2.48, -0.09);
      panel.rotation.y = Math.PI;
      tripod.add(panel);

      // Bright warm floodlight beam aimed directly onto Kavantissa!
      const spot = new THREE.PointLight(0xffe7b8, 9.5, 24, 1.35);
      spot.position.set(0, 2.45, -0.45);
      tripod.add(spot);

      this.vetGroup.add(tripod);
    }

    // 3. Sculpted Wildlife Vet Doctor NPC (kneeling/standing beside Kavantissa's wounded leg!)
    const vet = new THREE.Group();
    vet.position.set(-2.35, 0, 1.55);
    vet.rotation.y = Math.PI * 0.62;

    const coatMat = new THREE.MeshStandardMaterial({ color: 0xf0f4f5, roughness: 0.72 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x2b4036, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9c6c4a, roughness: 0.7 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1716, roughness: 0.88 });

    const vetBody = new THREE.Group();
    vet.add(vetBody);

    for (const lx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.56, 5, 8), pantsMat);
      leg.position.set(lx, 0.42, 0);
      vetBody.add(leg);
    }
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 10), coatMat);
    torso.scale.set(1.02, 1.0, 0.74);
    torso.position.y = 1.1;
    torso.castShadow = true;
    vetBody.add(torso);

    const leftArm = new THREE.Group();
    leftArm.position.set(0.24, 1.3, 0);
    const la = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 5, 8), coatMat);
    la.position.y = -0.21;
    leftArm.add(la);
    vetBody.add(leftArm);

    const rightArm = new THREE.Group();
    rightArm.position.set(-0.24, 1.3, 0);
    const ra = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 5, 8), coatMat);
    ra.position.y = -0.21;
    rightArm.add(ra);
    vetBody.add(rightArm);

    const head = new THREE.Group();
    head.position.y = 1.46;
    const skull = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.05, 6, 10), skinMat);
    skull.position.y = 0.11;
    head.add(skull);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65), hairMat);
    hair.position.set(0, 0.14, -0.02);
    head.add(hair);
    // Medical headlamp glowing softly
    const headlamp = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), ledMat);
    headlamp.position.set(0, 0.16, 0.11);
    head.add(headlamp);
    vetBody.add(head);

    // Vet Medical Kit beside Doctor
    const medBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.34, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xf4f7f6, roughness: 0.45 })
    );
    medBox.position.set(0.58, 0.17, 0.35);
    vet.add(medBox);
    const redStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.06, 0.34),
      new THREE.MeshStandardMaterial({ color: 0xd93025 })
    );
    redStripe.position.set(0.58, 0.2, 0.35);
    vet.add(redStripe);

    this.vetGroup.add(vet);
    this.vetGroup.visible = false;
    this.scene.add(this.vetGroup);

    this.vetDoctorRig = { root: vet, body: vetBody, head, leftArm, rightArm, talking: false };
  }

  setBloodTrailVisible(visible) {
    if (this.bloodTrailGroup) this.bloodTrailGroup.visible = Boolean(visible);
  }

  deployVetTeam() {
    this.vetArrived = true;
    if (this.vetGroup) this.vetGroup.visible = true;
    if (this.medBadgeSprite) this.medBadgeSprite.visible = !this.rescued;
  }

  // Returns current interactive treatment step label (1..3) if player is within range
  getTreatmentPrompt(playerPos, inJeep, lang = 'si') {
    if (inJeep || !this.vetArrived || this.rescued) return null;
    const d = Math.hypot(playerPos.x - this.tuskerRoot.position.x, playerPos.z - this.tuskerRoot.position.z);
    if (d > 6.4) return null;

    if (this.treatStep === 0) {
      return {
        icon: '🩺',
        text: lang === 'en' ? '1. Extract Bullet & Clean Wound' : '1. වෙඩි උණ්ඩය ඉවත් කර පිරිසිදු කරන්න',
      };
    }
    if (this.treatStep === 1) {
      return {
        icon: '🩹',
        text: lang === 'en' ? '2. Antibiotics & Wrap Bandage' : '2. ප්‍රතිජීවක එන්නත සහ බැන්දේජ් දමන්න',
      };
    }
    if (this.treatStep === 2) {
      return {
        icon: '🐘',
        text: lang === 'en' ? '3. Safely Help Kavantissa Rise' : '3. ආරක්ෂිතව නැගිටුවන්න',
      };
    }
    return null;
  }

  // Advances the 3-step interactive Vet medical rescue! Returns 'step_done' | 'rescued' | null
  performTreatmentStep() {
    if (!this.vetArrived || this.rescued) return null;

    if (this.treatStep === 0) {
      this.treatStep = 1;
      this.audio.playClick(true);
      this.audio.playRewardChime();
      this.hud.addScore(150, this.hud.lang === 'si' ? 'වෙඩි උණ්ඩය ඉවත් කළා!' : 'Bullet Extracted & Cleaned!');
      return 'step_done';
    }

    if (this.treatStep === 1) {
      this.treatStep = 2;
      // Visually wrap the clean white medical bandage around Kavantissa's wounded front-right leg!
      if (this.woundPatch) this.woundPatch.visible = false;
      if (this.bandageMesh) this.bandageMesh.visible = true;
      this.audio.playRewardChime();
      this.hud.addScore(200, this.hud.lang === 'si' ? 'ප්‍රතිජීවක සහ බැන්දේජ් දැම්මා!' : 'Bandaged & Treated!');
      this.voice.say('m5_treat_done', { interrupt: true });
      return 'step_done';
    }

    if (this.treatStep === 2) {
      this.treatStep = 3;
      this.rescued = true;
      if (this.medBadgeSprite) this.medBadgeSprite.visible = false;
      this.audio.playElephantTrumpet();
      this.audio.playRewardChime();
      this.hud.addScore(500, this.hud.lang === 'si' ? 'කාවන්තිස්ස ඇතා බේරාගත්තා!' : 'Kavantissa Saved!');
      this.lore?.trigger('kavantissa');
      return 'rescued';
    }

    return null;
  }

  update(dt, { playerPos, active }) {
    this.elapsed += dt;

    // Pulse glowing rain-soaked blood trail halos
    if (this.bloodTrailGroup?.visible) {
      const s = 0.92 + 0.18 * Math.sin(this.elapsed * 3.8);
      for (const h of this.trailHalos) h.scale.set(s, s, 1);
    }

    // Vet rescue amber beacon flash + kneeling/working animation
    if (this.vetGroup?.visible) {
      const flash = Math.sin(this.elapsed * 8.5) > 0;
      this.vetBeaconLight.intensity = flash ? 4.2 : 0.8;
      this.vetBeaconMat.emissiveIntensity = flash ? 4.5 : 0.6;

      const vr = this.vetDoctorRig;
      if (vr.talking) {
        vr.body.position.y += (0 - vr.body.position.y) * Math.min(1, dt * 5);
        vr.head.rotation.x = Math.sin(this.elapsed * 5.2) * 0.12;
        vr.leftArm.rotation.x = -0.45 + Math.sin(this.elapsed * 4.2) * 0.25;
      } else if (!this.rescued) {
        // Kneel attentively beside Kavantissa's wounded leg!
        vr.body.position.y += (-0.36 - vr.body.position.y) * Math.min(1, dt * 4);
        vr.leftArm.rotation.x = -0.75 + Math.sin(this.elapsed * 2.8) * 0.12;
        vr.rightArm.rotation.x = -0.82 + Math.cos(this.elapsed * 2.8) * 0.12;
      } else {
        // Stand proudly watching Kavantissa walk to the Wewa at sunrise!
        vr.body.position.y += (0 - vr.body.position.y) * Math.min(1, dt * 4);
        vr.leftArm.rotation.x *= Math.max(0, 1 - dt * 5);
        vr.rightArm.rotation.x *= Math.max(0, 1 - dt * 5);
      }
    }

    // Animate Kavantissa's wounded breathing & distress rumbles OR triumphant sunrise walk!
    if (this.proceduralTusker && this.proceduralTusker.visible) {
      const breath = Math.sin(this.elapsed * 1.85) * 0.032;

      if (!this.rescued) {
        // Resting heavily on knees/tilted flank, breathing visibly with subtle distress
        const targetY = this.treatStep >= 2 ? -0.32 : -0.68;
        const targetTilt = this.treatStep >= 2 ? 0.08 : 0.22;
        this.proceduralTusker.position.y += (targetY + breath - this.proceduralTusker.position.y) * Math.min(1, dt * 3);
        this.proceduralTusker.rotation.z += (targetTilt - this.proceduralTusker.rotation.z) * Math.min(1, dt * 3);
        this.proceduralTusker.rotation.x += ((this.treatStep >= 2 ? 0.05 : 0.14) - this.proceduralTusker.rotation.x) * Math.min(1, dt * 3);

        this.trunkPivot.rotation.x = 0.34 + Math.sin(this.elapsed * 1.4) * 0.08;
        this.leftEar.rotation.y = Math.sin(this.elapsed * 1.1) * 0.1;
        this.rightEar.rotation.y = -Math.sin(this.elapsed * 1.1) * 0.1;

        if (active && playerPos) {
          const d = Math.hypot(playerPos.x - this.tuskerRoot.position.x, playerPos.z - this.tuskerRoot.position.z);
          if (d < 22) {
            this.rumbleTimer -= dt;
            if (this.rumbleTimer <= 0) {
              this.audio.playElephantRumble();
              this.rumbleTimer = 6.5 + Math.random() * 3.5;
            }
          }
        }
      } else {
        // Rises powerfully, trumpets with raised trunk, and walks proudly toward the misty lotus Wewa!
        this.proceduralTusker.position.y += (0.0 + breath - this.proceduralTusker.position.y) * Math.min(1, dt * 2.2);
        this.proceduralTusker.rotation.z += (0 - this.proceduralTusker.rotation.z) * Math.min(1, dt * 2.6);
        this.proceduralTusker.rotation.x += (0 - this.proceduralTusker.rotation.x) * Math.min(1, dt * 2.6);

        this.walkProgress += dt;
        // Turn gently toward Wewa center (38, -32) and stride slowly toward the glowing shoreline!
        const toWewaYaw = Math.atan2(
          this.world.wewaCenter.x - this.tuskerRoot.position.x,
          this.world.wewaCenter.z - this.tuskerRoot.position.z
        );
        let diff = toWewaYaw - this.tuskerRoot.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.tuskerRoot.rotation.y += diff * Math.min(1, dt * 1.4);

        // Wait 1.6s to stand up fully, then stride gracefully toward the Wewa bank (stops at shore)
        const distWewa = Math.hypot(
          this.tuskerRoot.position.x - this.world.wewaCenter.x,
          this.tuskerRoot.position.z - this.world.wewaCenter.z
        );
        const walking = this.walkProgress > 1.6 && distWewa > this.world.wewaRadius + 4.5;
        if (walking) {
          const walkSpeed = 1.65;
          this.tuskerRoot.position.x += Math.sin(this.tuskerRoot.rotation.y) * walkSpeed * dt;
          this.tuskerRoot.position.z += Math.cos(this.tuskerRoot.rotation.y) * walkSpeed * dt;
          this.tuskerRoot.position.y = this.world.getHeightAt(this.tuskerRoot.position.x, this.tuskerRoot.position.z);

          const wp = this.elapsed * 4.2;
          this.legs[0].rotation.x = Math.sin(wp) * 0.28;
          this.legs[3].rotation.x = Math.sin(wp) * 0.28;
          this.legs[1].rotation.x = -Math.sin(wp) * 0.28;
          this.legs[2].rotation.x = -Math.sin(wp) * 0.28;
        } else {
          for (const leg of this.legs) leg.rotation.x *= Math.max(0, 1 - dt * 4);
        }

        // Majestic triumphant trunk salute & joyful ear flapping!
        this.trunkPivot.rotation.x += (-0.88 + Math.sin(this.elapsed * 2.1) * 0.16 - this.trunkPivot.rotation.x) * Math.min(1, dt * 2.5);
        this.leftEar.rotation.y = 0.25 + Math.sin(this.elapsed * 2.8) * 0.22;
        this.rightEar.rotation.y = -0.25 - Math.sin(this.elapsed * 2.8) * 0.22;
      }
    }

    if (this.medBadgeSprite?.visible) {
      this.medBadgeSprite.position.y = 3.25 + Math.sin(this.elapsed * 3.0) * 0.14;
    }
  }
}
