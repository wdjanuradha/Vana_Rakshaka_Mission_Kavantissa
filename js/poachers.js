// Director's Cut v2.0 — Mission 4 Stormy Night Armed Poacher Camp Raid
// Features a hidden northern forest camp with glowing crackling campfire + rising sparks,
// dark canvas tent, supply crates, confiscatable Illegal Poacher Rifle [E], and
// 2 armed fleeing poachers with headlamps & rifles (2 Service Pistol hits -> surrender -> [E] arrest!).

import * as THREE from 'three';

export class PoacherCampManager {
  constructor(scene, world, audio, voice, hud) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.voice = voice;
    this.hud = hud;

    this.campPos = this.world.missionPoints.poacherCamp.clone();
    this.campPos.y = this.world.getHeightAt(this.campPos.x, this.campPos.z);

    this.active = false;
    this.discovered = false;
    this.rifleConfiscated = false;
    this.elapsed = 0;
    this.poachers = [];
    this.embers = [];

    this._buildCampProps();
    this._spawnPoachers();
    this.setActive(false);
  }

  _buildCampProps() {
    this.campGroup = new THREE.Group();
    this.campGroup.position.copy(this.campPos);

    const logMat = new THREE.MeshStandardMaterial({ color: 0x3b2616, roughness: 0.94 });
    const emberMat = new THREE.MeshBasicMaterial({ color: 0xff5a18 });
    const tentMat = new THREE.MeshStandardMaterial({ color: 0x2a3524, roughness: 0.9, side: THREE.DoubleSide });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x5c4228, roughness: 0.88 });
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1e2226, metalness: 0.72, roughness: 0.32 });

    // 1. Crackling Poacher Campfire (crossed logs + animated flame cones + warm flickering light!)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 6), logMat);
      log.position.set(Math.cos(a) * 0.28, 0.14, Math.sin(a) * 0.28);
      log.rotation.z = Math.PI / 2 - 0.25;
      log.rotation.y = a;
      this.campGroup.add(log);
    }

    this.flameOuter = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.15, 7),
      new THREE.MeshBasicMaterial({ color: 0xff6a1a, transparent: true, opacity: 0.86 })
    );
    this.flameOuter.position.y = 0.62;
    this.campGroup.add(this.flameOuter);

    this.flameInner = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.78, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.94 })
    );
    this.flameInner.position.y = 0.48;
    this.campGroup.add(this.flameInner);

    this.fireLight = new THREE.PointLight(0xff7724, 5.5, 26, 1.4);
    this.fireLight.position.set(0, 1.25, 0);
    this.campGroup.add(this.fireLight);

    // Rising campfire embers
    for (let i = 0; i < 12; i++) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 4), emberMat);
      sp.position.set((Math.random() - 0.5) * 0.6, 0.5 + Math.random() * 2.2, (Math.random() - 0.5) * 0.6);
      this.campGroup.add(sp);
      this.embers.push({ mesh: sp, speed: 0.9 + Math.random() * 1.1, phase: Math.random() * 6.28 });
    }

    // 2. Dark Olive Poacher Canvas A-Frame Tent
    const tent = new THREE.Group();
    tent.position.set(-4.2, 0, -3.4);
    tent.rotation.y = 0.55;
    const roofL = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.3), tentMat);
    roofL.position.set(-0.78, 1.05, 0);
    roofL.rotation.z = 0.68;
    roofL.castShadow = true;
    const roofR = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.3), tentMat);
    roofR.position.set(0.78, 1.05, 0);
    roofR.rotation.z = -0.68;
    roofR.castShadow = true;
    tent.add(roofL, roofR);
    this.campGroup.add(tent);

    // 3. Poacher Supply Crate + Confiscatable Illegal Rifle Pickup [E]!
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.68, 0.72), crateMat);
    crate.position.set(2.4, 0.34, -1.6);
    crate.castShadow = true;
    this.campGroup.add(crate);

    this.riflePickupGroup = new THREE.Group();
    this.riflePickupGroup.position.set(2.4, 0.74, -1.6);

    const rStock = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.06), crateMat);
    rStock.position.x = -0.25;
    const rBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.95, 8), gunMetal);
    rBarrel.rotation.z = Math.PI / 2;
    rBarrel.position.set(0.32, 0.03, 0);
    this.riflePickupGroup.add(rStock, rBarrel);

    this.rifleHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.75, 1.05, 22),
      new THREE.MeshBasicMaterial({
        color: 0xffc940,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.rifleHalo.rotation.x = -Math.PI / 2;
    this.rifleHalo.position.y = -0.66;
    this.riflePickupGroup.add(this.rifleHalo);

    this.campGroup.add(this.riflePickupGroup);
    this.rifleWorldPos = new THREE.Vector3(this.campPos.x + 2.4, this.campPos.y, this.campPos.z - 1.6);

    this.scene.add(this.campGroup);
  }

  _spawnPoachers() {
    const specs = [
      { ox: -2.2, oz: 1.8, shirt: 0x262c22, fleeAngle: 2.4 },
      { ox: 2.5, oz: 2.1, shirt: 0x3b2a22, fleeAngle: -1.1 },
    ];

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x8e5c3b, roughness: 0.75 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1d201c, roughness: 0.9 });
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x1d2024, metalness: 0.65, roughness: 0.35 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff0b2 });

    specs.forEach((sp, idx) => {
      const root = new THREE.Group();
      const x = this.campPos.x + sp.ox;
      const z = this.campPos.z + sp.oz;
      root.position.set(x, this.world.getHeightAt(x, z), z);

      const body = new THREE.Group();
      root.add(body);

      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.84, 10), pantsMat);
      legs.position.y = 0.46;
      legs.castShadow = true;
      body.add(legs);

      const shirtMat = new THREE.MeshStandardMaterial({ color: sp.shirt, roughness: 0.88 });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 6, 10), shirtMat);
      torso.scale.set(1.08, 1.0, 0.74);
      torso.position.y = 1.16;
      torso.castShadow = true;
      body.add(torso);

      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.05, 6, 10), skinMat);
      head.position.y = 1.62;
      body.add(head);

      // Glowing night headlamp on poacher forehead!
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), lampMat);
      lamp.position.set(0, 1.68, 0.12);
      body.add(lamp);

      const leftArm = new THREE.Group();
      leftArm.position.set(0.25, 1.38, 0);
      const la = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 5, 8), shirtMat);
      la.position.y = -0.22;
      leftArm.add(la);
      body.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(-0.25, 1.38, 0);
      const ra = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 5, 8), shirtMat);
      ra.position.y = -0.22;
      rightArm.add(ra);

      // Carried Poacher Shotgun (dropped when surrendered)
      const rifle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.92, 6), gunMetal);
      rifle.rotation.x = Math.PI / 2;
      rifle.position.set(0, -0.4, 0.3);
      rightArm.add(rifle);
      body.add(rightArm);

      // Pulsing 3D Tracking Marker above poacher head
      const markerMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), markerMat);
      marker.position.y = 2.5;
      marker.visible = false;
      root.add(marker);

      this.scene.add(root);
      this.poachers.push({
        id: idx,
        root,
        body,
        leftArm,
        rightArm,
        rifle,
        marker,
        markerMat,
        homeX: x,
        homeZ: z,
        fleeAngle: sp.fleeAngle,
        hits: 0,
        staggerTimer: 0,
        runPhase: idx * 1.5,
        state: 'camping', // 'camping' | 'fleeing' | 'surrendered' | 'arrested'
      });
    });
  }

  setActive(active) {
    this.active = Boolean(active);
    this.campGroup.visible = this.active;
    for (const p of this.poachers) {
      p.root.visible = this.active && p.state !== 'arrested';
    }
  }

  reset() {
    this.discovered = false;
    this.rifleConfiscated = false;
    this.riflePickupGroup.visible = true;
    for (const p of this.poachers) {
      p.root.position.set(p.homeX, this.world.getHeightAt(p.homeX, p.homeZ), p.homeZ);
      p.body.position.set(0, 0, 0);
      p.leftArm.rotation.set(0, 0, 0);
      p.rightArm.rotation.set(0, 0, 0);
      p.rifle.visible = true;
      p.marker.visible = false;
      p.markerMat.color.setHex(0xff3b30);
      p.hits = 0;
      p.staggerTimer = 0;
      p.state = 'camping';
    }
    this.setActive(false);
  }

  getArrestedCount() {
    return this.poachers.filter((p) => p.state === 'arrested').length;
  }

  areBothArrested() {
    return this.getArrestedCount() === this.poachers.length;
  }

  getNearestActivePoacher(pos) {
    let best = null;
    let bestD = Infinity;
    for (const p of this.poachers) {
      if (p.state !== 'fleeing' && p.state !== 'surrendered' && p.state !== 'camping') continue;
      const d = Math.hypot(p.root.position.x - pos.x, p.root.position.z - pos.z);
      if (d < bestD) {
        best = p;
        bestD = d;
      }
    }
    return best;
  }

  getArrestablePoacher(playerPos, inJeep) {
    if (!this.active || inJeep) return null;
    for (const p of this.poachers) {
      if (p.state !== 'surrendered') continue;
      const d = Math.hypot(p.root.position.x - playerPos.x, p.root.position.z - playerPos.z);
      if (d <= 4.2) return p;
    }
    return null;
  }

  arrestPoacher(poacher) {
    if (!poacher || poacher.state !== 'surrendered') return false;
    poacher.state = 'arrested';
    poacher.marker.visible = false;
    poacher.root.visible = false;
    this.audio.playArrestClick();
    this.audio.playRewardChime();
    this.hud.addScore(300, this.hud.lang === 'si' ? 'දඩයක්කරු අත්අඩංගුවට ගත්තා!' : 'Poacher Arrested!');
    return true;
  }

  canConfiscateRifle(playerPos, inJeep) {
    if (!this.active || inJeep || this.rifleConfiscated || !this.areBothArrested()) return false;
    return Math.hypot(playerPos.x - this.rifleWorldPos.x, playerPos.z - this.rifleWorldPos.z) <= 4.2;
  }

  confiscateRifle() {
    if (this.rifleConfiscated) return false;
    this.rifleConfiscated = true;
    this.riflePickupGroup.visible = false;
    this.audio.playRewardChime();
    this.hud.addScore(250, this.hud.lang === 'si' ? 'හොර තුවක්කුව භාරයට ගත්තා!' : 'Illegal Rifle Confiscated!');
    return true;
  }

  // Compatible with WeaponSystem Soft Aim-Assist & Pistol raycast!
  getTargetableActors() {
    if (!this.active) return [];
    return this.poachers.filter((p) => p.state === 'fleeing' || p.state === 'camping');
  }

  checkBulletHit(ray, maxDist) {
    if (!this.active) return null;
    const pt = new THREE.Vector3();
    let bestHit = null;
    let bestDist = maxDist;

    for (const p of this.poachers) {
      if (p.state !== 'fleeing' && p.state !== 'camping') continue;
      const center = p.root.position.clone().add(new THREE.Vector3(0, 1.05, 0));
      const dOrigin = ray.origin.distanceTo(center);
      if (dOrigin > bestDist) continue;
      ray.closestPointToPoint(center, pt);
      if (pt.clone().sub(ray.origin).dot(ray.direction) > 0 && pt.distanceTo(center) <= 1.2) {
        bestDist = dOrigin;
        bestHit = { poacher: p, point: pt.clone() };
      }
    }

    if (bestHit) {
      const p = bestHit.poacher;
      if (!this.discovered) this._triggerDiscovery();
      p.hits++;
      p.staggerTimer = 0.75;

      if (p.hits >= 2) {
        p.state = 'surrendered';
        p.rifle.visible = false;
        p.body.position.y = -0.42;
        p.leftArm.rotation.set(-2.75, 0, -0.2);
        p.rightArm.rotation.set(-2.75, 0, 0.2);
        p.markerMat.color.setHex(0xffc940);
        this.hud.showFloatingStatus(this.hud.lang === 'en' ? '🙌 Poacher Surrendered! [E]' : '🙌 දඩයක්කරු යටත් වුණා! [E]');
      } else {
        this.hud.showFloatingStatus(this.hud.lang === 'en' ? '🎯 Hit! (1/2)' : '🎯 හරි! තව එකක් (1/2)');
      }
      return bestHit;
    }
    return null;
  }

  _triggerDiscovery() {
    if (this.discovered) return;
    this.discovered = true;
    for (const p of this.poachers) {
      if (p.state === 'camping') {
        p.state = 'fleeing';
        p.marker.visible = true;
      }
    }
    this.voice.say('m4_camp_found', { interrupt: true });
    this.voice.say('m4_poacher_shout', { interrupt: false });
  }

  update(dt, { focusPos, playerPos }) {
    if (!this.active) return;
    this.elapsed += dt;

    // Flickering campfire flame & rising embers
    const flick = 0.82 + 0.18 * Math.sin(this.elapsed * 18.0) + 0.1 * Math.cos(this.elapsed * 11.0);
    this.fireLight.intensity = 4.6 + flick * 2.2;
    this.flameOuter.scale.set(0.9 + flick * 0.14, 0.85 + flick * 0.25, 0.9 + flick * 0.14);
    this.flameInner.scale.set(0.85 + flick * 0.16, 0.8 + flick * 0.28, 0.85 + flick * 0.16);

    for (const em of this.embers) {
      em.mesh.position.y += em.speed * dt;
      em.mesh.position.x += Math.sin(this.elapsed * 3.5 + em.phase) * 0.28 * dt;
      if (em.mesh.position.y > 3.2) {
        em.mesh.position.y = 0.45;
        em.mesh.position.x = (Math.random() - 0.5) * 0.45;
        em.mesh.position.z = (Math.random() - 0.5) * 0.45;
      }
    }

    if (this.rifleHalo?.visible) {
      const s = 0.92 + 0.18 * Math.sin(this.elapsed * 4.0);
      this.rifleHalo.scale.set(s, s, 1);
      this.rifleHalo.visible = this.areBothArrested() && !this.rifleConfiscated;
    }

    // Trigger camp discovery within 28m
    if (!this.discovered && focusPos) {
      const d = Math.hypot(focusPos.x - this.campPos.x, focusPos.z - this.campPos.z);
      if (d <= 28) this._triggerDiscovery();
    }

    // Animate & move armed poachers
    for (const p of this.poachers) {
      if (p.state === 'arrested') continue;
      if (p.marker.visible) {
        p.marker.position.y = 2.45 + Math.sin(this.elapsed * 4.6 + p.id) * 0.15;
        p.marker.rotation.y += dt * 3.2;
      }

      if (p.state === 'camping') {
        p.root.rotation.y = Math.atan2(this.campPos.x - p.root.position.x, this.campPos.z - p.root.position.z);
      } else if (p.state === 'fleeing') {
        if (p.staggerTimer > 0) p.staggerTimer -= dt;
        const awayX = p.root.position.x - playerPos.x;
        const awayZ = p.root.position.z - playerPos.z;
        const dCamp = Math.hypot(p.root.position.x - this.campPos.x, p.root.position.z - this.campPos.z);

        let dirX = awayX * 0.65 + Math.sin(p.fleeAngle + Math.sin(this.elapsed * 0.6 + p.id) * 1.2) * 14;
        let dirZ = awayZ * 0.65 + Math.cos(p.fleeAngle + Math.cos(this.elapsed * 0.5 + p.id) * 1.2) * 14;
        if (dCamp > 42) {
          dirX += (this.campPos.x - p.root.position.x) * 1.8;
          dirZ += (this.campPos.z - p.root.position.z) * 1.8;
        }
        const len = Math.hypot(dirX, dirZ) || 1;
        const speed = p.staggerTimer > 0 ? 1.5 : 4.3;
        const nx = p.root.position.x + (dirX / len) * speed * dt;
        const nz = p.root.position.z + (dirZ / len) * speed * dt;
        if (!this.world.isDeepWater(nx, nz)) {
          p.root.position.x = nx;
          p.root.position.z = nz;
        }
        if (this.world.resolveCollision(p.root.position, 0.5, false)) p.fleeAngle += 0.9;
        p.root.position.y = this.world.getHeightAt(p.root.position.x, p.root.position.z);
        p.root.rotation.y = Math.atan2(dirX, dirZ);

        p.runPhase += dt * 11;
        p.leftArm.rotation.x = Math.sin(p.runPhase) * 0.85;
        p.rightArm.rotation.x = -Math.sin(p.runPhase) * 0.85;
      } else if (p.state === 'surrendered') {
        p.root.rotation.y = Math.atan2(playerPos.x - p.root.position.x, playerPos.z - p.root.position.z);
      }
    }
  }
}
