// Realistic Weapon Switching, FPV/TPV 3D Models, Recoil, Muzzle Flash, Smoke & Ali-Wedi Flare System
// Slots: [1] Torch / Hands, [2] 9mm DWC Service Pistol, [3] Ali-Wedi Deterrent Gun
// Enforces strict Sri Lankan Wildlife Protection Rule (blocks pistol damage to animals!).

import * as THREE from 'three';

export class WeaponSystem {
  constructor(scene, camera, player, audio, voice, hud) {
    this.scene = scene;
    this.camera = camera;
    this.player = player;
    this.audio = audio;
    this.voice = voice;
    this.hud = hud;

    this.unlocked = false;
    this.activeSlot = 1; // 1 = Torch, 2 = Pistol, 3 = Ali-Wedi

    // Ammo counts
    this.pistolMag = 12;
    this.pistolMagSize = 12;
    this.pistolReserve = 48;

    this.aliWediLoaded = 1;
    this.aliWediReserve = 8;

    // Animation & cooldown states
    this.fireCooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.recoilAmount = 0;
    this.equipProgress = 1.0; // 0 -> 1 smooth raise animation
    this.muzzleTimer = 0;
    this.aimStanceTimer = 0;
    this.wildlifeWarnCooldown = 0;

    // Active projectiles (Ali-Wedi aerial flares), tracers & flash-bang shockwaves
    this.flares = [];
    this.tracers = [];
    this.explosions = [];
    this.smokePuffs = [];
    this.lockedLogger = null;

    this._buildFpvWeapons();
    this._buildTpvWeapons();
    this._syncHeldModels();
  }

  reset() {
    this.unlocked = false;
    this.activeSlot = 1;
    this.pistolMag = 12;
    this.pistolReserve = 48;
    this.aliWediLoaded = 1;
    this.aliWediReserve = 8;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.equipProgress = 1;
    this._syncHeldModels();
  }

  unlockArmoryWeapons() {
    this.unlocked = true;
    this.pistolMag = 12;
    this.pistolReserve = 48;
    this.aliWediLoaded = 1;
    this.aliWediReserve = 8;
    this.equipSlot(2);
  }

  equipSlot(slotNum) {
    if (slotNum < 1 || slotNum > 3) return false;
    if ((slotNum === 2 || slotNum === 3) && !this.unlocked) return false;
    if (this.activeSlot === slotNum) return true;

    this.activeSlot = slotNum;
    this.reloading = false;
    this.reloadTimer = 0;
    this.equipProgress = 0.0;
    this.audio.playClick(true);
    this._syncHeldModels();
    return true;
  }

  cycleSlot(dir) {
    if (!this.unlocked) return;
    let next = this.activeSlot + (dir > 0 ? 1 : -1);
    if (next > 3) next = 1;
    if (next < 1) next = 3;
    this.equipSlot(next);
  }

  _buildPistolMesh() {
    const g = new THREE.Group();
    const gunMetal = new THREE.MeshStandardMaterial({ color: 0x202428, metalness: 0.78, roughness: 0.28 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x181a1c, roughness: 0.88 });
    const sightMat = new THREE.MeshBasicMaterial({ color: 0x62f598 });

    // Sculpted slide + barrel
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.044, 0.22), gunMetal);
    slide.position.set(0, 0.045, -0.05);
    g.add(slide);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.04, 8), gunMetal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.048, -0.17);
    g.add(barrel);

    // Ergonomic angled grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.115, 0.055), gripMat);
    grip.position.set(0, -0.025, 0.025);
    grip.rotation.x = 0.24;
    g.add(grip);

    // Trigger guard
    const guard = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 5, 10), gunMetal);
    guard.rotation.y = Math.PI / 2;
    guard.position.set(0, 0.008, -0.02);
    g.add(guard);

    // Glowing tritium rear sights
    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.008), sightMat);
    sight.position.set(0, 0.07, 0.05);
    g.add(sight);

    return g;
  }

  _buildAliWediLauncherMesh() {
    const g = new THREE.Group();
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0x24292e, metalness: 0.72, roughness: 0.34 });
    const hiVisOrange = new THREE.MeshStandardMaterial({ color: 0xe86c24, roughness: 0.42, metalness: 0.18 });
    const woodStock = new THREE.MeshStandardMaterial({ color: 0x6b4022, roughness: 0.76 });

    // Heavy wide-bore thunder-flash barrel
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 0.52, 12), barrelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.045, -0.22);
    g.add(barrel);

    // High-visibility safety orange wildlife deterrent band near muzzle
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.1, 12), hiVisOrange);
    band.rotation.x = Math.PI / 2;
    band.position.set(0, 0.045, -0.38);
    g.add(band);

    // Breech receiver & wooden forend/stock
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.15), barrelMat);
    receiver.position.set(0, 0.025, 0.05);
    g.add(receiver);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.095, 0.24), woodStock);
    stock.position.set(0, -0.015, 0.22);
    stock.rotation.x = 0.14;
    g.add(stock);

    const foregrip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.2, 10), woodStock);
    foregrip.rotation.x = Math.PI / 2;
    foregrip.position.set(0, 0.015, -0.14);
    g.add(foregrip);

    return g;
  }

  _buildFpvWeapons() {
    this.fpvRig = new THREE.Group();
    this.camera.add(this.fpvRig);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9b6a46, roughness: 0.7 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x6b7546, roughness: 0.85 });

    // Shared FPV holding forearm + hand
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.26, 6, 10), sleeveMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0.04, -0.055, 0.22);
    this.fpvRig.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.position.set(0, -0.02, 0.03);
    this.fpvRig.add(hand);

    this.fpvPistol = this._buildPistolMesh();
    this.fpvRig.add(this.fpvPistol);

    this.fpvAliWedi = this._buildAliWediLauncherMesh();
    this.fpvAliWedi.position.set(0.02, 0.01, -0.02);
    this.fpvRig.add(this.fpvAliWedi);

    // Muzzle Flash Sprite + Dynamic PointLight
    const flashGeo = new THREE.OctahedronGeometry(0.095, 0);
    this.muzzleFlashMat = new THREE.MeshBasicMaterial({
      color: 0xffdf78,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.fpvMuzzleMesh = new THREE.Mesh(flashGeo, this.muzzleFlashMat);
    this.fpvMuzzleMesh.visible = false;
    this.fpvRig.add(this.fpvMuzzleMesh);

    this.muzzleLight = new THREE.PointLight(0xffcb66, 0, 14, 1.8);
    this.fpvRig.add(this.muzzleLight);

    this.fpvRig.position.set(0.24, -0.22, -0.44);
    this.fpvRig.visible = false;
  }

  _buildTpvWeapons() {
    this.tpvPistol = this._buildPistolMesh();
    this.tpvPistol.position.set(0, -0.54, 0.09);
    this.tpvPistol.rotation.y = Math.PI; // Faces +Z forward along officer's arm
    this.player.rightArmPivot.add(this.tpvPistol);

    this.tpvAliWedi = this._buildAliWediLauncherMesh();
    this.tpvAliWedi.position.set(0, -0.54, 0.14);
    this.tpvAliWedi.rotation.y = Math.PI;
    this.player.rightArmPivot.add(this.tpvAliWedi);
  }

  _syncHeldModels() {
    const inJeep = this.player.inJeep;
    const isFPV = this.player.isFPV;
    const s = this.activeSlot;

    // Slot 1 uses the player's existing torch viewmodel / TPV torch
    if (this.player.tpvTorchGroup) {
      this.player.tpvTorchGroup.visible = s === 1;
    }
    if (this.player.fpvViewGroup) {
      this.player.fpvViewGroup.visible = !inJeep && isFPV && s === 1;
    }

    // Slots 2 & 3 show sculpted Pistol or Ali-Wedi
    this.tpvPistol.visible = !inJeep && !isFPV && s === 2;
    this.tpvAliWedi.visible = !inJeep && !isFPV && s === 3;

    this.fpvRig.visible = !inJeep && isFPV && (s === 2 || s === 3);
    this.fpvPistol.visible = s === 2;
    this.fpvAliWedi.visible = s === 3;
    this.fpvMuzzleMesh.position.set(0, 0.05, s === 2 ? -0.24 : -0.52);

    // Inform player arm animation whether holding a firearm
    this.player.holdingWeapon = s === 2 || s === 3;
  }

  startReload() {
    if (this.reloading || this.player.inJeep) return;
    if (this.activeSlot === 2 && this.pistolMag < this.pistolMagSize && this.pistolReserve > 0) {
      this.reloading = true;
      this.reloadTimer = 1.25;
      this.audio.playReload();
    } else if (this.activeSlot === 3 && this.aliWediLoaded === 0 && this.aliWediReserve > 0) {
      this.reloading = true;
      this.reloadTimer = 1.35;
      this.audio.playReload();
    }
  }

  fire({ wildlife, loggers, poachers, onCameraNudge }) {
    if (this.player.inJeep || this.reloading || this.fireCooldown > 0) return;
    if (this.activeSlot === 1) return;

    if (this.activeSlot === 2) {
      if (this.pistolMag <= 0) {
        this.startReload();
        return;
      }
      this._fireServicePistol(wildlife, loggers, poachers, onCameraNudge);
    } else if (this.activeSlot === 3) {
      if (this.aliWediLoaded <= 0) {
        this.startReload();
        return;
      }
      this._fireAliWediGun();
    }
  }

  _getAimRay() {
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    return raycaster;
  }

  _getMuzzleWorldPos() {
    const v = new THREE.Vector3();
    if (this.player.isFPV) {
      this.fpvMuzzleMesh.getWorldPosition(v);
    } else {
      const gun = this.activeSlot === 2 ? this.tpvPistol : this.tpvAliWedi;
      gun.getWorldPosition(v);
      v.y += 0.06;
    }
    return v;
  }

  _spawnSmokePuff(pos, scale = 0.25) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(scale, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xd8dcd4, transparent: true, opacity: 0.55, depthWrite: false })
    );
    mesh.position.copy(pos);
    this.scene.add(mesh);
    this.smokePuffs.push({ mesh, age: 0, maxAge: 0.55 });
  }

  // Soft Aim-Assist scanner: locks onto active Loggers OR Armed Poachers within 45m & 11-deg cone!
  findAimAssistTarget(loggers, poachers = null) {
    if (this.player.inJeep || this.activeSlot !== 2) return null;
    const camPos = new THREE.Vector3();
    const camDir = new THREE.Vector3();
    this.camera.getWorldPosition(camPos);
    this.camera.getWorldDirection(camDir);

    const cosMaxAngle = Math.cos(THREE.MathUtils.degToRad(11));
    let best = null;
    let bestDot = cosMaxAngle;

    const candidates = [];
    if (loggers?.loggers) {
      for (const lg of loggers.loggers) {
        if (lg.state === 'fleeing' || lg.state === 'working') candidates.push(lg);
      }
    }
    if (poachers?.getTargetableActors) {
      for (const p of poachers.getTargetableActors()) candidates.push(p);
    }

    for (const actor of candidates) {
      const targetTorso = actor.root.position.clone().add(new THREE.Vector3(0, 1.12, 0));
      const toTarget = targetTorso.clone().sub(camPos);
      const dist = toTarget.length();
      if (dist > 45 || dist < 0.8) continue;
      const dot = toTarget.normalize().dot(camDir);
      if (dot > bestDot) {
        bestDot = dot;
        best = { actor, torsoPos: targetTorso };
      }
    }
    return best;
  }

  _fireServicePistol(wildlife, loggers, poachers, onCameraNudge) {
    this.pistolMag--;
    this.fireCooldown = 0.25;
    this.recoilAmount = 1.0;
    this.muzzleTimer = 0.065;
    this.aimStanceTimer = 1.25;
    this.audio.playPistolShot();
    this.hud.bloomCrosshair();

    const muzzlePos = this._getMuzzleWorldPos();
    this._spawnSmokePuff(muzzlePos, 0.14);

    const raycaster = this._getAimRay();
    const ray = raycaster.ray;

    // 1. WILDLIFE PROTECTION RULE: Check if aiming/shooting at Elephant or Spotted Deer!
    if (wildlife && wildlife.checkRayHitsWildlife(ray, 55)) {
      if (this.wildlifeWarnCooldown <= 0) {
        this.voice.say('m1_warn_pistol', { interrupt: true });
        this.wildlifeWarnCooldown = 6.5;
      }
      this._spawnTracer(muzzlePos, ray.origin.clone().addScaledVector(ray.direction, 18), 0xff6655);
      if (this.pistolMag === 0 && this.pistolReserve > 0) this.startReload();
      return;
    }

    // 2. Soft Aim-Assist Magnetization (within 11-deg cone & 45m!)
    const locked = this.findAimAssistTarget(loggers, poachers);
    if (locked) {
      const aimDir = locked.torsoPos.clone().sub(ray.origin).normalize();
      ray.direction.copy(aimDir);
      if (onCameraNudge) onCameraNudge(locked.torsoPos);
    }

    // 3. Check Illegal Loggers OR Armed Poachers hit!
    let endPoint = ray.origin.clone().addScaledVector(ray.direction, 58);
    let hitInfo = loggers ? loggers.checkBulletHit(ray, 68) : null;
    if (!hitInfo && poachers) {
      hitInfo = poachers.checkBulletHit(ray, 68);
    }
    if (hitInfo) {
      endPoint = hitInfo.point;
      this._spawnSmokePuff(hitInfo.point, 0.22);
      this.hud.flashHitmarker();
      this.audio.playHitmarker();
    }

    this._spawnTracer(muzzlePos, endPoint, 0xffe48a);

    if (this.pistolMag === 0 && this.pistolReserve > 0) {
      this.startReload();
    }
  }

  _fireAliWediGun() {
    this.aliWediLoaded = 0;
    this.fireCooldown = 0.65;
    this.recoilAmount = 1.65;
    this.muzzleTimer = 0.11;
    this.aimStanceTimer = 1.4;
    this.audio.playAliWediLaunch();
    this.hud.bloomCrosshair();

    const muzzlePos = this._getMuzzleWorldPos();
    this._spawnSmokePuff(muzzlePos, 0.32);

    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    // Arc slightly upward so the thunder-flash bursts clearly in the sky ahead
    dir.y = Math.max(0.18, dir.y + 0.14);
    dir.normalize();

    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffb838 })
    );
    orb.position.copy(muzzlePos);
    const flareLight = new THREE.PointLight(0xff9b28, 3.5, 22);
    orb.add(flareLight);
    this.scene.add(orb);

    this.flares.push({
      mesh: orb,
      velocity: dir.multiplyScalar(28),
      age: 0,
      detonateAt: 0.44,
    });

    if (this.aliWediReserve > 0) {
      setTimeout(() => this.startReload(), 350);
    }
  }

  _detonateAliWedi(pos, wildlife) {
    this.audio.playAliWediBoom();

    // Bright aerial flash-bang burst + expanding golden shockwave ring
    const burst = new THREE.Group();
    burst.position.copy(pos);

    const flashSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 12, 12),
      new THREE.MeshBasicMaterial({
        color: 0xfff6c2,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    burst.add(flashSphere);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1.5, 24),
      new THREE.MeshBasicMaterial({
        color: 0xffb840,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    ring.lookAt(this.camera.position);
    burst.add(ring);

    const flashLight = new THREE.PointLight(0xffe8a0, 18, 65, 1.2);
    burst.add(flashLight);

    this.scene.add(burst);
    this.explosions.push({ group: burst, flashSphere, ring, flashLight, age: 0, maxAge: 0.65 });

    // Safely deter aggressive wild elephant within 36m!
    if (wildlife) {
      wildlife.onAliWediDetonation(pos);
    }
  }

  _spawnTracer(start, end, colorHex) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, age: 0, maxAge: 0.08 });
  }

  update(dt, { wildlife, loggers, poachers }) {
    this._syncHeldModels();

    // Update live Soft Aim-Assist lock reticle indicator for mobile & desktop
    this.lockedLogger = this.findAimAssistTarget(loggers, poachers);
    this.hud.setAimLocked(Boolean(this.lockedLogger));

    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.wildlifeWarnCooldown > 0) this.wildlifeWarnCooldown -= dt;
    if (this.aimStanceTimer > 0) this.aimStanceTimer -= dt;
    this.player.weaponAiming = this.aimStanceTimer > 0;

    // Reload completion
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        if (this.activeSlot === 2) {
          const need = this.pistolMagSize - this.pistolMag;
          const take = Math.min(need, this.pistolReserve);
          this.pistolMag += take;
          this.pistolReserve -= take;
        } else if (this.activeSlot === 3 && this.aliWediReserve > 0) {
          this.aliWediLoaded = 1;
          this.aliWediReserve--;
        }
      }
    }

    // Equip raise & recoil kickback animations on FPV rig
    this.equipProgress = Math.min(1, this.equipProgress + dt * 4.5);
    this.recoilAmount = Math.max(0, this.recoilAmount - dt * 6.5);

    if (this.fpvRig.visible) {
      const speedRatio = Math.min(1, this.player.currentSpeed / 4.8);
      const bobX = Math.cos(this.player.walkCycle) * 0.012 * speedRatio;
      const bobY = Math.abs(Math.sin(this.player.walkCycle)) * 0.014 * speedRatio;
      const equipDrop = (1 - this.equipProgress) * 0.24 + (this.reloading ? 0.14 : 0);

      this.fpvRig.position.set(
        0.23 + bobX,
        -0.22 - bobY - equipDrop + this.recoilAmount * 0.025,
        -0.44 + this.recoilAmount * 0.075
      );
      this.fpvRig.rotation.set(
        this.recoilAmount * 0.22 - (this.reloading ? 0.45 : 0),
        0,
        this.reloading ? 0.28 : 0
      );
    }

    // Muzzle flash fade
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      this.fpvMuzzleMesh.visible = this.player.isFPV;
      this.fpvMuzzleMesh.rotation.z += dt * 30;
      this.muzzleLight.intensity = 6.5;
    } else {
      this.fpvMuzzleMesh.visible = false;
      this.muzzleLight.intensity = 0;
    }

    // Update Ali-Wedi flying flare projectiles
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const f = this.flares[i];
      f.age += dt;
      f.velocity.y -= 8.5 * dt;
      f.mesh.position.addScaledVector(f.velocity, dt);
      if (f.age >= f.detonateAt) {
        const detPos = f.mesh.position.clone();
        this.scene.remove(f.mesh);
        this.flares.splice(i, 1);
        this._detonateAliWedi(detPos, wildlife);
      }
    }

    // Update Ali-Wedi flash-bang shockwave explosions
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i];
      e.age += dt;
      const t = e.age / e.maxAge;
      e.flashSphere.scale.setScalar(1 + t * 5.2);
      e.flashSphere.material.opacity = Math.max(0, 1 - t * 1.35);
      e.ring.scale.setScalar(1 + t * 9.5);
      e.ring.material.opacity = Math.max(0, 0.9 - t);
      e.flashLight.intensity = Math.max(0, 18 * (1 - t * 1.4));
      if (e.age >= e.maxAge) {
        this.scene.remove(e.group);
        this.explosions.splice(i, 1);
      }
    }

    // Update bullet tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.age += dt;
      tr.line.material.opacity = Math.max(0, 1 - tr.age / tr.maxAge);
      if (tr.age >= tr.maxAge) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Update smoke puffs
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sp = this.smokePuffs[i];
      sp.age += dt;
      const t = sp.age / sp.maxAge;
      sp.mesh.position.y += dt * 0.9;
      sp.mesh.scale.setScalar(1 + t * 2.6);
      sp.mesh.material.opacity = Math.max(0, 0.55 * (1 - t));
      if (sp.age >= sp.maxAge) {
        this.scene.remove(sp.mesh);
        this.smokePuffs.splice(i, 1);
      }
    }
  }
}
