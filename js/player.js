// Playable Sri Lankan Department of Wildlife Conservation (DWC) Field Officer
// Procedural articulated low-poly 3D character with olive-khaki uniform, bush hat,
// cargo pants, jungle boots, backpack, belt walkie-talkie, and toggleable flashlight.

import * as THREE from 'three';

export class WildlifeOfficer {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.root = new THREE.Group();
    this.position = this.root.position;
    this.velocity = new THREE.Vector3();
    this.yaw = Math.PI * 0.42; // Faces parked patrol jeep at startup
    this.radius = 0.45;
    this.eyeHeight = 1.62;

    this.isGrounded = true;
    this.inJeep = false;
    this.isFPV = false;
    this.torchOn = false;

    this.walkCycle = 0;
    this.stepPhase = 0;
    this.idleTime = 0;
    this.currentSpeed = 0;

    this._buildCharacterMesh();
    this._buildTorchSystem();
    this._buildFpvViewmodel();

    this.scene.add(this.root);
    this.resetToBeatOffice();
  }

  resetToBeatOffice() {
    const sx = -4.2;
    const sz = 11.2;
    const sy = this.world.getHeightAt(sx, sz);
    this.position.set(sx, sy, sz);
    this.velocity.set(0, 0, 0);
    this.yaw = Math.PI * 0.58;
    this.root.rotation.set(0, this.yaw, 0);
  }

  _buildCharacterMesh() {
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x6b7546, roughness: 0.85, flatShading: true });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x566037, roughness: 0.85, flatShading: true });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x353d2f, roughness: 0.9, flatShading: true });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x261f19, roughness: 0.82, flatShading: true });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9c6b47, roughness: 0.78, flatShading: true });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1a18, roughness: 0.9 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0x5c663d, roughness: 0.88, flatShading: true });
    const hatBandMat = new THREE.MeshStandardMaterial({ color: 0x2a4524, roughness: 0.85 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x4b5336, roughness: 0.9, flatShading: true });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x2a221b, roughness: 0.7 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b252, metalness: 0.65, roughness: 0.35 });
    const radioMat = new THREE.MeshStandardMaterial({ color: 0x222628, roughness: 0.6 });

    // Body container (hips pivot)
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    this.hips = new THREE.Group();
    this.hips.position.y = 0.92;
    this.bodyGroup.add(this.hips);

    // Pelvis / Belt area
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.24), pantsMat);
    pelvis.castShadow = true;
    this.hips.add(pelvis);

    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.065, 0.27), beltMat);
    belt.position.y = 0.08;
    this.hips.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.03), brassMat);
    buckle.position.set(0, 0.08, 0.14);
    this.hips.add(buckle);

    // Belt-mounted Walkie-Talkie Radio (left hip: +X when facing +Z)
    const radioGroup = new THREE.Group();
    radioGroup.position.set(0.25, 0.05, 0.03);
    const radioBody = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.17, 0.055), radioMat);
    radioGroup.add(radioBody);
    const radioAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.22, 5), radioMat);
    radioAntenna.position.set(0.015, 0.18, 0);
    radioGroup.add(radioAntenna);
    const radioLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.02, 0.02),
      new THREE.MeshBasicMaterial({ color: 0x39e572 })
    );
    radioLed.position.set(0, 0.06, 0.03);
    radioGroup.add(radioLed);
    this.hips.add(radioGroup);

    // Torso (Olive-khaki collared DWC uniform shirt)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.12;
    this.hips.add(this.torso);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.54, 0.26), shirtMat);
    chest.position.y = 0.27;
    chest.castShadow = true;
    this.torso.add(chest);

    // Shirt collar & epaulettes
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 7), collarMat);
    collar.position.y = 0.56;
    this.torso.add(collar);

    for (const sx of [-0.19, 0.19]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.03, 0.08), hatBandMat);
      ep.position.set(sx, 0.55, 0);
      this.torso.add(ep);
    }

    // Two DWC chest pockets with flaps
    for (const px of [-0.115, 0.115]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.03), collarMat);
      pocket.position.set(px, 0.36, 0.135);
      this.torso.add(pocket);
      const btn = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.02), brassMat);
      btn.position.set(px, 0.39, 0.155);
      this.torso.add(btn);
    }

    // Field Backpack on back (-Z)
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.3, -0.2);
    const packMain = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 0.18), packMat);
    packMain.castShadow = true;
    packGroup.add(packMain);
    const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.2), collarMat);
    packFlap.position.y = 0.19;
    packGroup.add(packFlap);
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.38, 7), hatBandMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, -0.24, -0.02);
    packGroup.add(bedroll);
    this.torso.add(packGroup);

    // Head Group (hidden in FPV to prevent clipping!)
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 0.58;
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 7), skinMat);
    neck.position.y = 0.04;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.24), skinMat);
    head.position.y = 0.2;
    head.castShadow = true;
    this.headGroup.add(head);

    // Hair & face details
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.14), hairMat);
    hairBack.position.set(0, 0.24, -0.06);
    this.headGroup.add(hairBack);

    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.025, 0.02), hairMat);
    mustache.position.set(0, 0.14, 0.125);
    this.headGroup.add(mustache);

    for (const ex of [-0.055, 0.055]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.02), hairMat);
      eye.position.set(ex, 0.22, 0.122);
      this.headGroup.add(eye);
    }

    // Iconic Wide-Brim Sri Lankan Wildlife Jungle Bush Hat
    const hatGroup = new THREE.Group();
    hatGroup.position.y = 0.32;
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.035, 10), hatMat);
    hatBrim.castShadow = true;
    hatGroup.add(hatBrim);
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.055, 9), hatBandMat);
    hatBand.position.y = 0.04;
    hatGroup.add(hatBand);
    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.155, 0.13, 9), hatMat);
    hatCrown.position.y = 0.11;
    hatCrown.castShadow = true;
    hatGroup.add(hatCrown);
    this.headGroup.add(hatGroup);

    // Arms (Left arm at +X, Right arm at -X when facing +Z)
    this.leftArmPivot = this._createArm(shirtMat, skinMat, false);
    this.leftArmPivot.position.set(0.3, 0.48, 0);
    this.torso.add(this.leftArmPivot);

    this.rightArmPivot = this._createArm(shirtMat, skinMat, true);
    this.rightArmPivot.position.set(-0.3, 0.48, 0);
    this.torso.add(this.rightArmPivot);

    // Legs (Cargo pants + Rugged Jungle Boots)
    this.leftLegPivot = this._createLeg(pantsMat, bootMat);
    this.leftLegPivot.position.set(0.12, -0.05, 0);
    this.hips.add(this.leftLegPivot);

    this.rightLegPivot = this._createLeg(pantsMat, bootMat);
    this.rightLegPivot.position.set(-0.12, -0.05, 0);
    this.hips.add(this.rightLegPivot);
  }

  _createArm(shirtMat, skinMat, withTorch) {
    const pivot = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.28, 0.13), shirtMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    pivot.add(upper);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.11), skinMat);
    forearm.position.y = -0.39;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 0.095), skinMat);
    hand.position.y = -0.54;
    pivot.add(hand);

    if (withTorch) {
      this.tpvTorchGroup = this._buildTorchMesh();
      this.tpvTorchGroup.position.set(0, -0.55, 0.09);
      this.tpvTorchGroup.rotation.x = Math.PI * 0.45;
      pivot.add(this.tpvTorchGroup);
    }

    return pivot;
  }

  _createLeg(pantsMat, bootMat) {
    const pivot = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.44, 0.18), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    // Side cargo pocket
    const cargoPocket = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.15, 0.13), pantsMat);
    cargoPocket.position.y = -0.22;
    pivot.add(cargoPocket);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 0.16), pantsMat);
    shin.position.y = -0.58;
    shin.castShadow = true;
    pivot.add(shin);

    // Rugged jungle boot
    const bootShaft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.18), bootMat);
    bootShaft.position.y = -0.78;
    pivot.add(bootShaft);

    const bootFoot = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.1, 0.27), bootMat);
    bootFoot.position.set(0, -0.84, 0.045);
    bootFoot.castShadow = true;
    pivot.add(bootFoot);

    return pivot;
  }

  _buildTorchMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d2022, metalness: 0.65, roughness: 0.35 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x34383b, roughness: 0.85 });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.024, 0.24, 8), gripMat);
    g.add(barrel);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.028, 0.075, 8), bodyMat);
    head.position.y = 0.14;
    g.add(head);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe8a3,
      emissiveIntensity: 0.0,
    });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 8), lensMat);
    lens.rotation.x = -Math.PI / 2;
    lens.position.y = 0.179;
    g.add(lens);

    g.userData.lensMat = lensMat;
    return g;
  }

  _buildTorchSystem() {
    // Real Three.js SpotLight beam + subtle volumetric haze cone for atmospheric night exploration
    this.torchLight = new THREE.SpotLight(0xfff1cc, 0, 44, Math.PI * 0.22, 0.48, 1.35);
    this.torchLight.castShadow = false;
    this.torchTarget = new THREE.Object3D();
    this.scene.add(this.torchLight);
    this.scene.add(this.torchTarget);
    this.torchLight.target = this.torchTarget;

    // Subtle volumetric cone attached dynamically to active torch
    const coneGeo = new THREE.ConeGeometry(2.3, 9.5, 14, 1, true);
    coneGeo.translate(0, -4.75, 0);
    coneGeo.rotateX(-Math.PI / 2);
    this.torchBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfff2c2,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.torchBeamMesh = new THREE.Mesh(coneGeo, this.torchBeamMat);
    this.scene.add(this.torchBeamMesh);
  }

  _buildFpvViewmodel() {
    // First-person held hand & flashlight viewmodel attached to camera
    this.fpvViewGroup = new THREE.Group();

    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x6b7546, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9c6b47, roughness: 0.78 });

    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.34), sleeveMat);
    arm.position.set(0.05, -0.04, 0.2);
    this.fpvViewGroup.add(arm);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.1), skinMat);
    hand.position.set(0.01, -0.01, 0.02);
    this.fpvViewGroup.add(hand);

    this.fpvTorchMesh = this._buildTorchMesh();
    this.fpvTorchMesh.rotation.x = -Math.PI * 0.5;
    this.fpvTorchMesh.position.set(0, 0.01, -0.08);
    this.fpvViewGroup.add(this.fpvTorchMesh);

    this.fpvViewGroup.position.set(0.28, -0.25, -0.45);
    this.fpvViewGroup.visible = false;
  }

  attachFpvViewmodelTo(camera) {
    camera.add(this.fpvViewGroup);
  }

  toggleTorch() {
    this.torchOn = !this.torchOn;
    this._syncTorchVisuals();
    return this.torchOn;
  }

  setTorch(on) {
    this.torchOn = Boolean(on);
    this._syncTorchVisuals();
  }

  _syncTorchVisuals() {
    const active = this.torchOn && !this.inJeep;
    this.torchLight.intensity = active ? 3.8 : 0;
    this.tpvTorchGroup.userData.lensMat.emissiveIntensity = active ? 2.5 : 0;
    this.fpvTorchMesh.userData.lensMat.emissiveIntensity = active ? 2.5 : 0;
    this.torchBeamMesh.visible = active;
  }

  setViewMode(isFPV) {
    this.isFPV = isFPV;
    if (this.inJeep) {
      // In jeep: hide officer in FPV (clear view of dashboard/steering wheel), show seated in TPV
      this.bodyGroup.visible = !isFPV;
      this.headGroup.visible = !isFPV;
      this.fpvViewGroup.visible = false;
    } else {
      // On foot: hide head & body in FPV, show held torch/hand slightly in view
      this.headGroup.visible = !isFPV;
      this.bodyGroup.visible = !isFPV;
      this.fpvViewGroup.visible = isFPV;
    }
    this._syncTorchVisuals();
  }

  setInJeep(inJeep, seatAnchor) {
    this.inJeep = inJeep;
    if (inJeep && seatAnchor) {
      seatAnchor.add(this.root);
      this.root.position.set(0, -0.42, 0);
      this.root.rotation.set(0, 0, 0);
      this.velocity.set(0, 0, 0);
      this._applySeatedPose();
    } else {
      this.scene.add(this.root);
      this._resetLimbRotations();
    }
    this.setViewMode(this.isFPV);
  }

  _applySeatedPose() {
    this.hips.position.y = 0.72;
    this.leftLegPivot.rotation.set(-1.35, 0, 0);
    this.rightLegPivot.rotation.set(-1.35, 0, 0);
    this.leftArmPivot.rotation.set(-1.05, 0, -0.18);
    this.rightArmPivot.rotation.set(-1.05, 0, 0.18);
    this.torso.rotation.set(0.08, 0, 0);
  }

  _resetLimbRotations() {
    this.hips.position.y = 0.92;
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
    this.leftArmPivot.rotation.set(0, 0, 0);
    this.rightArmPivot.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
  }

  update(dt, input, cameraYaw, cameraPitch, camera) {
    if (this.inJeep) {
      // Subtle steering arm motion while seated in jeep
      this.leftArmPivot.rotation.x = -1.05;
      this.rightArmPivot.rotation.x = -1.05;
      this._syncTorchVisuals();
      return;
    }

    this.idleTime += dt;

    // Input direction relative to cameraYaw
    const fwdX = Math.sin(cameraYaw);
    const fwdZ = Math.cos(cameraYaw);
    const rightX = -Math.cos(cameraYaw);
    const rightZ = Math.sin(cameraYaw);

    let moveX = fwdX * input.moveForward + rightX * input.moveRight;
    let moveZ = fwdZ * input.moveForward + rightZ * input.moveRight;
    const moveMag = Math.hypot(moveX, moveZ);

    const surface = this.world.getSurfaceType(this.position.x, this.position.z);
    const waterSlow = surface === 'water' ? 0.62 : 1.0;
    const isSprinting = (input.sprint || moveMag > 0.92) && moveMag > 0.15;
    const maxSpeed = (isSprinting ? 7.6 : 4.6) * waterSlow;

    if (moveMag > 0.05) {
      const clampedMag = Math.min(1, moveMag);
      const dirX = moveX / moveMag;
      const dirZ = moveZ / moveMag;
      const targetVx = dirX * maxSpeed * clampedMag;
      const targetVz = dirZ * maxSpeed * clampedMag;
      const accel = this.isGrounded ? 14 : 5;
      this.velocity.x += (targetVx - this.velocity.x) * Math.min(1, dt * accel);
      this.velocity.z += (targetVz - this.velocity.z) * Math.min(1, dt * accel);

      // Character facing
      if (!this.isFPV) {
        const targetYaw = Math.atan2(dirX, dirZ);
        let diff = targetYaw - this.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.yaw += diff * Math.min(1, dt * 11);
      }
    } else {
      const drag = this.isGrounded ? 12 : 3;
      this.velocity.x *= Math.max(0, 1 - dt * drag);
      this.velocity.z *= Math.max(0, 1 - dt * drag);
    }

    if (this.isFPV) {
      this.yaw = cameraYaw;
    }

    // Jump & Gravity
    if (input.jumpPressed && this.isGrounded) {
      this.velocity.y = 6.2;
      this.isGrounded = false;
    }
    this.velocity.y -= 17.5 * dt;

    // Predict horizontal position & guard deep water
    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;
    if (!this.world.isDeepWater(nextX, nextZ)) {
      this.position.x = nextX;
      this.position.z = nextZ;
    } else {
      this.velocity.x *= -0.2;
      this.velocity.z *= -0.2;
    }

    // Collide with trees, rocks, buildings
    this.world.resolveCollision(this.position, this.radius);

    // Vertical ground clamp
    const groundY = this.world.getHeightAt(this.position.x, this.position.z);
    this.position.y += this.velocity.y * dt;
    if (this.position.y <= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    this.root.rotation.y = this.yaw;
    this.currentSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    // Limb Animations & Footstep Audio
    this._animateLimbs(dt, surface);

    // Update Flashlight SpotLight & Volumetric Beam
    this._updateTorchLight(camera, cameraYaw, cameraPitch);
  }

  _animateLimbs(dt, surface) {
    const speedRatio = Math.min(1.4, this.currentSpeed / 4.6);

    if (speedRatio > 0.08 && this.isGrounded) {
      const freq = 6.5 + speedRatio * 3.8;
      this.walkCycle += dt * freq;

      // Trigger footstep sounds on stride crossings
      const prevStep = Math.floor(this.stepPhase / Math.PI);
      this.stepPhase += dt * freq;
      const curStep = Math.floor(this.stepPhase / Math.PI);
      if (curStep !== prevStep && this.audio) {
        this.audio.playFootstep(surface);
      }

      const swing = Math.sin(this.walkCycle) * (0.55 + speedRatio * 0.28);
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;

      this.leftArmPivot.rotation.x = -swing * 0.78;
      // Right arm holds torch forward when torch is ON
      if (this.torchOn) {
        this.rightArmPivot.rotation.x = -1.22 + swing * 0.12;
      } else {
        this.rightArmPivot.rotation.x = swing * 0.78;
      }

      this.hips.position.y = 0.92 + Math.abs(Math.cos(this.walkCycle)) * 0.045;
      this.torso.rotation.x = 0.05 * speedRatio;
    } else if (!this.isGrounded) {
      // Mid-air jump pose
      this.leftLegPivot.rotation.x = 0.35;
      this.rightLegPivot.rotation.x = -0.35;
      this.leftArmPivot.rotation.x = -0.5;
      this.rightArmPivot.rotation.x = this.torchOn ? -1.1 : -0.5;
    } else {
      // Relaxed idle breathing
      const breath = Math.sin(this.idleTime * 2.1) * 0.015;
      this.leftLegPivot.rotation.x *= 0.82;
      this.rightLegPivot.rotation.x *= 0.82;
      this.leftArmPivot.rotation.x *= 0.82;
      this.rightArmPivot.rotation.x += ((this.torchOn ? -1.15 : 0) - this.rightArmPivot.rotation.x) * 0.16;
      this.hips.position.y = 0.92 + breath;
      this.torso.rotation.x *= 0.85;
    }

    // Subtle FPV torch viewmodel sway
    if (this.isFPV && this.fpvViewGroup.visible) {
      const bobX = Math.cos(this.walkCycle) * 0.014 * Math.min(1, speedRatio);
      const bobY = Math.abs(Math.sin(this.walkCycle)) * 0.016 * Math.min(1, speedRatio);
      const idleY = Math.sin(this.idleTime * 2.0) * 0.004;
      this.fpvViewGroup.position.set(0.27 + bobX, -0.25 - bobY + idleY, -0.45);
    }
  }

  _updateTorchLight(camera, cameraYaw, cameraPitch) {
    if (!this.torchOn || this.inJeep) {
      this.torchLight.intensity = 0;
      this.torchBeamMesh.visible = false;
      return;
    }

    const origin = new THREE.Vector3();
    const lookDir = new THREE.Vector3(
      Math.sin(cameraYaw) * Math.cos(cameraPitch),
      Math.sin(cameraPitch),
      Math.cos(cameraYaw) * Math.cos(cameraPitch)
    ).normalize();

    if (this.isFPV && camera) {
      // Emit from FPV held flashlight tip
      this.fpvTorchMesh.getWorldPosition(origin);
      origin.addScaledVector(lookDir, 0.18);
    } else {
      this.tpvTorchGroup.getWorldPosition(origin);
      // Aim toward where character / camera is facing in TPV
      lookDir.set(
        Math.sin(this.yaw) * Math.cos(cameraPitch * 0.55),
        Math.max(-0.35, Math.min(0.3, Math.sin(cameraPitch * 0.6) - 0.08)),
        Math.cos(this.yaw) * Math.cos(cameraPitch * 0.55)
      ).normalize();
    }

    this.torchLight.position.copy(origin);
    this.torchTarget.position.copy(origin).addScaledVector(lookDir, 14);
    this.torchTarget.updateMatrixWorld();

    // Boost torch visibility dramatically at night while keeping a subtle beam during day
    const nightBoost = 0.35 + this.world.nightFactor * 0.65;
    this.torchLight.intensity = 4.5 * nightBoost;

    this.torchBeamMesh.visible = true;
    this.torchBeamMesh.position.copy(origin);
    this.torchBeamMesh.lookAt(this.torchTarget.position);
    this.torchBeamMat.opacity = 0.03 + this.world.nightFactor * 0.11;
  }
}
