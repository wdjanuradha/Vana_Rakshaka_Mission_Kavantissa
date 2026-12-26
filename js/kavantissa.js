// Stage 3 / Finale: Kavantissa the Majestic Tusker Rescue & Illegal High-Voltage Electric Fence
// Supports optional DRACO .glb swap via assets/models/kavantissa.glb,
// falling back to a richly sculpted majestic tusker (smooth head dome, wide flapping ears with
// subtle Sri Lankan pink-depigmentation ear rim accents, glossy creamy-ivory curved tusks,
// articulated curved trunk, subtle breathing & injury shiver -> triumphant standing salute!).

import * as THREE from 'three';
import { loadOptionalModel } from './modelLoader.js';

export class KavantissaFinaleManager {
  constructor(scene, world, audio, voice, hud, lore) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.voice = voice;
    this.hud = hud;
    this.lore = lore;

    // Sacred rescue glade near Ancient Ruins off the western patrol road
    this.tuskerPos = new THREE.Vector3(-48, 0, -44);
    this.switchPos = new THREE.Vector3(-42.5, 0, -37.5);
    this.tuskerPos.y = this.world.getHeightAt(this.tuskerPos.x, this.tuskerPos.z);
    this.switchPos.y = this.world.getHeightAt(this.switchPos.x, this.switchPos.z);

    this.fenceActive = true;
    this.rescued = false;
    this.announcedFence = false;
    this.announcedKavantissa = false;
    this.elapsed = 0;

    this._buildIllegalElectricFence();
    this._buildMajesticKavantissa();
    this._trySwapOptionalGLB();
  }

  reset() {
    this.fenceActive = true;
    this.rescued = false;
    this.announcedFence = false;
    this.announcedKavantissa = false;
    this._syncFenceVisuals();
    if (this.proceduralTusker) {
      this.proceduralTusker.position.y = -0.35; // Injured kneeling/weakened posture
      this.proceduralTusker.rotation.z = 0.08;
    }
  }

  async _trySwapOptionalGLB() {
    const loaded = await loadOptionalModel('assets/models/kavantissa.glb', {
      targetHeight: 3.6,
      groundToZero: true,
    });
    if (!loaded) return;
    this.customModel = loaded.scene;
    this.proceduralTusker.visible = false;
    this.tuskerRoot.add(this.customModel);
  }

  _buildIllegalElectricFence() {
    this.fenceGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({ color: 0x4f3520, roughness: 0.92 });
    const insulatorMat = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.4 });
    this.wireMat = new THREE.MeshBasicMaterial({ color: 0xff4238 });

    // Semicircular illegal high-voltage wire fence trapping Kavantissa
    const posts = [];
    const postCount = 9;
    for (let i = 0; i < postCount; i++) {
      const a = -0.55 + (i / (postCount - 1)) * (Math.PI * 1.35);
      const px = this.tuskerPos.x + Math.cos(a) * 6.8;
      const pz = this.tuskerPos.z + Math.sin(a) * 6.8;
      const py = this.world.getHeightAt(px, pz);
      posts.push(new THREE.Vector3(px, py, pz));

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 7), postMat);
      post.position.set(px, py + 1.0, pz);
      post.castShadow = true;
      this.fenceGroup.add(post);

      for (const wy of [0.85, 1.55]) {
        const ins = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), insulatorMat);
        ins.position.set(px, py + wy, pz);
        this.fenceGroup.add(ins);
      }
    }

    // Glowing electric wire strands between posts
    this.wireMeshes = [];
    for (const wy of [0.85, 1.55]) {
      const pts = posts.map((p) => new THREE.Vector3(p.x, p.y + wy, p.z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.024, 5, false), this.wireMat);
      this.fenceGroup.add(wire);
      this.wireMeshes.push(wire);
    }

    // Crackling spark light near fence
    this.sparkLight = new THREE.PointLight(0xff5238, 2.8, 16, 1.6);
    this.sparkLight.position.set(this.switchPos.x - 1.5, this.switchPos.y + 1.4, this.switchPos.z - 1.2);
    this.fenceGroup.add(this.sparkLight);

    // Illegal Generator & Power Switch Box (press E to shut off power!)
    const sx = this.switchPos.x;
    const sz = this.switchPos.z;
    const sy = this.switchPos.y;

    const genGroup = new THREE.Group();
    genGroup.position.set(sx, sy, sz);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.15, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x3a3d40, metalness: 0.45, roughness: 0.6 })
    );
    box.position.y = 0.58;
    box.castShadow = true;
    genGroup.add(box);

    this.switchLedMat = new THREE.MeshStandardMaterial({
      color: 0xff2820,
      emissive: 0xff2820,
      emissiveIntensity: 3.0,
    });
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), this.switchLedMat);
    led.position.set(0, 1.24, 0);
    genGroup.add(led);

    // Subtle hazard beacon ring around switch box
    this.switchHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 22),
      new THREE.MeshBasicMaterial({
        color: 0xff4a3d,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.switchHalo.rotation.x = -Math.PI / 2;
    this.switchHalo.position.y = 0.08;
    genGroup.add(this.switchHalo);

    this.fenceGroup.add(genGroup);
    this.scene.add(this.fenceGroup);
  }

  _buildMajesticKavantissa() {
    this.tuskerRoot = new THREE.Group();
    this.tuskerRoot.position.copy(this.tuskerPos);
    this.tuskerRoot.rotation.y = Math.PI * 0.28; // Faces approaching officer

    this.proceduralTusker = new THREE.Group();
    this.proceduralTusker.position.y = -0.35; // Weakened posture until rescued
    this.proceduralTusker.rotation.z = 0.08;
    this.tuskerRoot.add(this.proceduralTusker);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x524e4b, roughness: 0.88 });
    const earInnerPink = new THREE.MeshStandardMaterial({
      color: 0xb98a82, // Authentic Sri Lankan tusker pink ear-rim pigmentation!
      roughness: 0.86,
      side: THREE.DoubleSide,
    });
    const earOuter = new THREE.MeshStandardMaterial({ color: 0x4c4845, roughness: 0.9, side: THREE.DoubleSide });
    const ivoryMat = new THREE.MeshStandardMaterial({
      color: 0xfff5db,
      roughness: 0.22,
      metalness: 0.08,
    });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x161412, roughness: 0.18 });

    // Massive grand sculpted body (larger & nobler than ordinary wild elephant)
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(1.34, 1.85, 10, 18), skinMat);
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(0.96, 1.0, 1.1);
    torso.position.set(0, 2.35, 0);
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.proceduralTusker.add(torso);

    // Prominent majestic Sri Lankan shoulder arch
    const shoulderArch = new THREE.Mesh(new THREE.SphereGeometry(1.25, 14, 12), skinMat);
    shoulderArch.scale.set(0.95, 1.05, 0.92);
    shoulderArch.position.set(0, 2.65, 0.82);
    shoulderArch.castShadow = true;
    this.proceduralTusker.add(shoulderArch);

    // Sculpted Head Dome (classic twin-domed Asian elephant skull!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 2.86, 1.82);

    const skullMain = new THREE.Mesh(new THREE.SphereGeometry(0.92, 16, 14), skinMat);
    skullMain.scale.set(0.94, 1.12, 0.96);
    skullMain.castShadow = true;
    this.headGroup.add(skullMain);

    for (const dx of [-0.34, 0.34]) {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), skinMat);
      dome.position.set(dx, 0.62, 0.12);
      this.headGroup.add(dome);
    }

    // Wide Flapping Ears with subtle pink depigmented rim accents!
    const makeEar = (side) => {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.82, 0.08, -0.14);

      const earMain = new THREE.Mesh(new THREE.CircleGeometry(0.84, 16), earOuter);
      earMain.scale.set(0.86, 1.12, 1.0);
      earMain.rotation.y = side * 0.56;
      earMain.castShadow = true;
      earPivot.add(earMain);

      const pinkRim = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.84, 16, 1, -Math.PI * 0.45, Math.PI * 0.9), earInnerPink);
      pinkRim.scale.set(0.86, 1.12, 1.0);
      pinkRim.rotation.y = side * 0.56;
      pinkRim.position.z = 0.015;
      earPivot.add(pinkRim);

      return earPivot;
    };

    this.leftEar = makeEar(1);
    this.rightEar = makeEar(-1);
    this.headGroup.add(this.leftEar, this.rightEar);

    // Gentle noble eyes
    for (const ex of [-0.52, 0.52]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
      eye.position.set(ex, 0.16, 0.66);
      this.headGroup.add(eye);
    }

    // Iconic Long Sweeping Creamy-Ivory Glossy Tusks of Kavantissa!
    for (const side of [-1, 1]) {
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.36, -0.32, 0.48),
        new THREE.Vector3(side * 0.48, -0.68, 1.18),
        new THREE.Vector3(side * 0.42, -0.44, 1.95),
        new THREE.Vector3(side * 0.28, 0.12, 2.38),
      ]);
      const tuskGeo = new THREE.TubeGeometry(tuskCurve, 14, 0.095, 8, false);
      // Taper tusk smoothly to an elegant ivory point!
      const pos = tuskGeo.attributes.position;
      const ringSize = 9;
      for (let i = 0; i <= 14; i++) {
        const t = i / 14;
        const center = tuskCurve.getPointAt(t);
        const s = 1.0 - t * 0.84;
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

    // Articulated Curved Trunk
    this.trunkPivot = new THREE.Group();
    this.trunkPivot.position.set(0, -0.14, 0.76);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.78, 0.32),
      new THREE.Vector3(0, -1.58, 0.24),
      new THREE.Vector3(0, -1.96, 0.56),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 12, 0.19, 10, false), skinMat);
    trunk.castShadow = true;
    this.trunkPivot.add(trunk);
    this.headGroup.add(this.trunkPivot);
    this.proceduralTusker.add(this.headGroup);

    // 4 Grand Sturdy Legs
    for (const [lx, lz] of [[0.72, 1.08], [-0.72, 1.08], [0.72, -1.08], [-0.72, -1.08]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.37, 1.55, 12), skinMat);
      leg.position.set(lx, 0.78, lz);
      leg.castShadow = true;
      this.proceduralTusker.add(leg);
    }

    // Subtle golden sacred rescue aura around Kavantissa
    this.rescueAura = new THREE.Mesh(
      new THREE.RingGeometry(2.6, 3.2, 30),
      new THREE.MeshBasicMaterial({
        color: 0xffd66e,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.rescueAura.rotation.x = -Math.PI / 2;
    this.rescueAura.position.y = 0.12;
    this.tuskerRoot.add(this.rescueAura);

    this.scene.add(this.tuskerRoot);
  }

  _syncFenceVisuals() {
    for (const w of this.wireMeshes) w.visible = this.fenceActive;
    this.sparkLight.intensity = this.fenceActive ? 3.2 : 0;
    this.switchLedMat.color.setHex(this.fenceActive ? 0xff2820 : 0x3de878);
    this.switchLedMat.emissive.setHex(this.fenceActive ? 0xff2820 : 0x3de878);
    this.switchHalo.visible = this.fenceActive;
  }

  canCutFence(playerPos, inJeep) {
    if (inJeep || !this.fenceActive) return false;
    return Math.hypot(playerPos.x - this.switchPos.x, playerPos.z - this.switchPos.z) <= 4.2;
  }

  cutElectricFence() {
    if (!this.fenceActive) return false;
    this.fenceActive = false;
    this._syncFenceVisuals();
    this.audio.playClick(true);
    this.audio.playRewardChime();
    this.hud.addScore(250, this.hud.lang === 'si' ? 'අනවසර විදුලි වැට විසන්ධි කළා!' : 'Illegal Electric Fence Disabled!');
    this.lore?.trigger('electric_fence');
    return true;
  }

  canTreatKavantissa(playerPos, inJeep) {
    if (inJeep || this.fenceActive || this.rescued) return false;
    return Math.hypot(playerPos.x - this.tuskerPos.x, playerPos.z - this.tuskerPos.z) <= 6.2;
  }

  treatKavantissa() {
    if (this.fenceActive || this.rescued) return false;
    this.rescued = true;
    this.audio.playElephantTrumpet();
    this.audio.playRewardChime();
    this.hud.addScore(500, this.hud.lang === 'si' ? 'කාවන්තිස්ස ඇතා බේරාගත්තා!' : 'Kavantissa Saved!');
    this.lore?.trigger('kavantissa');
    return true;
  }

  update(dt, { playerPos, active }) {
    this.elapsed += dt;

    // Trigger Lore #4 & #5 gently when discovering the fence / Kavantissa
    if (active) {
      const dFence = Math.hypot(playerPos.x - this.switchPos.x, playerPos.z - this.switchPos.z);
      const dTusker = Math.hypot(playerPos.x - this.tuskerPos.x, playerPos.z - this.tuskerPos.z);
      if (this.fenceActive && !this.announcedFence && dFence < 24) {
        this.announcedFence = true;
        this.lore?.trigger('electric_fence');
      }
      if (!this.announcedKavantissa && dTusker < 22) {
        this.announcedKavantissa = true;
        this.lore?.trigger('kavantissa');
      }
    }

    // Crackling high-voltage electric fence pulse
    if (this.fenceActive) {
      const flicker = 0.55 + 0.45 * Math.sin(this.elapsed * 26.0) * Math.cos(this.elapsed * 13.0);
      this.sparkLight.intensity = 2.2 + flicker * 2.8;
      this.wireMat.color.setHex(flicker > 0.65 ? 0xffe478 : 0xff3b30);
      const s = 0.92 + 0.16 * Math.sin(this.elapsed * 4.5);
      this.switchHalo.scale.set(s, s, 1);
    }

    // Animate Kavantissa's breathing, injury shiver (before rescue) OR triumphant trunk salute (after rescue!)
    if (this.proceduralTusker && this.proceduralTusker.visible) {
      const breath = Math.sin(this.elapsed * 1.9) * 0.025;
      if (!this.rescued) {
        const shiver = Math.sin(this.elapsed * 16.0) * 0.012;
        this.proceduralTusker.position.y += (-0.35 + breath - this.proceduralTusker.position.y) * Math.min(1, dt * 4);
        this.proceduralTusker.rotation.z = 0.075 + shiver;
        this.trunkPivot.rotation.x = 0.25 + Math.sin(this.elapsed * 1.6) * 0.08;
        this.leftEar.rotation.y = Math.sin(this.elapsed * 1.3) * 0.14;
        this.rightEar.rotation.y = -Math.sin(this.elapsed * 1.3) * 0.14;
      } else {
        // Stands tall & raises curved trunk majestically!
        this.proceduralTusker.position.y += (0.0 + breath - this.proceduralTusker.position.y) * Math.min(1, dt * 2.4);
        this.proceduralTusker.rotation.z += (0 - this.proceduralTusker.rotation.z) * Math.min(1, dt * 3);
        this.trunkPivot.rotation.x += (-0.95 + Math.sin(this.elapsed * 2.2) * 0.18 - this.trunkPivot.rotation.x) * Math.min(1, dt * 3);
        this.leftEar.rotation.y = 0.28 + Math.sin(this.elapsed * 3.0) * 0.24;
        this.rightEar.rotation.y = -0.28 - Math.sin(this.elapsed * 3.0) * 0.24;
      }
    }

    if (this.rescueAura) {
      const s = 0.94 + 0.1 * Math.sin(this.elapsed * 2.6);
      this.rescueAura.scale.set(s, s, 1);
      this.rescueAura.visible = !this.rescued;
    }
  }
}
