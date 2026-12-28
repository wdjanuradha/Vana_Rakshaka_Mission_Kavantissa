// Upgraded Organic Sri Lankan DWC Field Officer
// Sculpted with CapsuleGeometry & LatheGeometry (zero blocky cubes),
// procedural PBR twill uniform weave, curved wide-brim bush hat, utility belt + walkie-talkie,
// backpack, toggleable tactical flashlight, smooth animations, and optional .glb model swap hook.

import * as THREE from 'three';
import { createFabricWeavePBR, tryLoadOptionalGLB } from './textures.js';

export class WildlifeOfficer {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.root = new THREE.Group();
    this.position = this.root.position;
    this.velocity = new THREE.Vector3();
    this.yaw = Math.PI * 0.61;
    this.radius = 0.45;
    this.eyeHeight = 1.63;

    this.isGrounded = true;
    this.inJeep = false;
    this.isFPV = false;
    this.torchOn = false;
    this.holdingWeapon = false;
    this.weaponAiming = false;
    this.isSprintingNow = false;

    this.walkCycle = 0;
    this.stepPhase = 0;
    this.idleTime = 0;
    this.currentSpeed = 0;

    this._buildOrganicCharacterMesh();
    this._buildTorchSystem();
    this._buildFpvViewmodel();
    this._trySwapOptionalGLB();

    this.scene.add(this.root);
    this.resetToBeatOffice();
  }

  resetToBeatOffice() {
    const sx = -4.2;
    const sz = 11.2;
    const sy = this.world.getHeightAt(sx, sz);
    this.position.set(sx, sy, sz);
    this.velocity.set(0, 0, 0);
    this.yaw = Math.PI * 0.61;
    this.root.rotation.set(0, this.yaw, 0);
  }

  async _trySwapOptionalGLB() {
    const gltf = await tryLoadOptionalGLB('./assets/models/officer.glb');
    if (!gltf) return;
    this.customModel = gltf.scene;
    // Normalize height ~1.78m and swap cleanly into bodyGroup
    const box = new THREE.Box3().setFromObject(this.customModel);
    const h = box.max.y - box.min.y || 1.78;
    const scale = 1.78 / h;
    this.customModel.scale.setScalar(scale);
    this.customModel.position.y = -box.min.y * scale;
    this.hips.visible = false;
    this.bodyGroup.add(this.customModel);
  }

  _buildOrganicCharacterMesh() {
    const shirtPBR = createFabricWeavePBR('#6d7747');
    const pantsPBR = createFabricWeavePBR('#363f30');
    const hatPBR = createFabricWeavePBR('#5c663c');

    const shirtMat = new THREE.MeshStandardMaterial({
      map: shirtPBR.map,
      bumpMap: shirtPBR.bumpMap,
      bumpScale: 0.04,
      roughness: 0.86,
    });
    const collarMat = new THREE.MeshStandardMaterial({ color: 0x535e35, roughness: 0.86 });
    const pantsMat = new THREE.MeshStandardMaterial({
      map: pantsPBR.map,
      bumpMap: pantsPBR.bumpMap,
      bumpScale: 0.045,
      roughness: 0.9,
    });
    const hatMat = new THREE.MeshStandardMaterial({
      map: hatPBR.map,
      bumpMap: hatPBR.bumpMap,
      bumpScale: 0.04,
      roughness: 0.88,
      side: THREE.DoubleSide,
    });
    const hatBandMat = new THREE.MeshStandardMaterial({ color: 0x264121, roughness: 0.82 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x261e18, roughness: 0.72 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9b6a46, roughness: 0.68 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1c1816, roughness: 0.88 });
    const packMat = new THREE.MeshStandardMaterial({ color: 0x495236, roughness: 0.88 });
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x282019, roughness: 0.62 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xdeb655, metalness: 0.72, roughness: 0.28 });
    const radioMat = new THREE.MeshStandardMaterial({ color: 0x202527, roughness: 0.55 });

    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    this.hips = new THREE.Group();
    this.hips.position.y = 0.93;
    this.bodyGroup.add(this.hips);

    // Sculpted Pelvis & Utility Belt
    const pelvis = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.12, 8, 12), pantsMat);
    pelvis.rotation.z = Math.PI / 2;
    pelvis.scale.set(1.0, 1.0, 0.76);
    pelvis.castShadow = true;
    this.hips.add(pelvis);

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.028, 8, 18), beltMat);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.18, 0.76, 1.0);
    belt.position.y = 0.075;
    this.hips.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.025), brassMat);
    buckle.position.set(0, 0.075, 0.15);
    this.hips.add(buckle);

    // Belt-mounted Walkie-Talkie Radio (left hip +X)
    const radioGroup = new THREE.Group();
    radioGroup.position.set(0.24, 0.05, 0.03);
    const radioBody = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.1, 6, 8), radioMat);
    radioGroup.add(radioBody);
    const radioAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.24, 6), radioMat);
    radioAntenna.position.set(0.014, 0.17, 0);
    radioGroup.add(radioAntenna);
    const radioLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0x45f07d })
    );
    radioLed.position.set(0, 0.06, 0.032);
    radioGroup.add(radioLed);
    this.hips.add(radioGroup);

    // Sculpted Organic Torso (LatheGeometry chest taper + Capsule shoulders)
    this.torso = new THREE.Group();
    this.torso.position.y = 0.1;
    this.hips.add(this.torso);

    const torsoProfile = [
      new THREE.Vector2(0.01, 0.0),
      new THREE.Vector2(0.175, 0.04),
      new THREE.Vector2(0.168, 0.18),
      new THREE.Vector2(0.198, 0.38),
      new THREE.Vector2(0.215, 0.5),
      new THREE.Vector2(0.125, 0.56),
      new THREE.Vector2(0.01, 0.57),
    ];
    const chestGeo = new THREE.LatheGeometry(torsoProfile, 16);
    chestGeo.scale(1.12, 1.0, 0.72);
    const chest = new THREE.Mesh(chestGeo, shirtMat);
    chest.castShadow = true;
    chest.receiveShadow = true;
    this.torso.add(chest);

    // Rounded shoulders & collared shirt neckline
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.34, 6, 12), shirtMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, 0.47, 0);
    shoulders.castShadow = true;
    this.torso.add(shoulders);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.028, 8, 14), collarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.555, 0.01);
    this.torso.add(collar);

    // Shoulder Epaulettes & DWC Chest Pockets
    for (const sx of [-0.175, 0.175]) {
      const ep = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.08, 4, 6), hatBandMat);
      ep.rotation.z = Math.PI / 2;
      ep.position.set(sx, 0.555, 0);
      this.torso.add(ep);
    }

    for (const px of [-0.095, 0.095]) {
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.025), collarMat);
      pocket.position.set(px, 0.36, 0.138);
      this.torso.add(pocket);
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), brassMat);
      btn.position.set(px, 0.39, 0.153);
      this.torso.add(btn);
    }

    // Rounded Field Backpack on back (-Z)
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.31, -0.19);
    const packMain = new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.22, 8, 12), packMat);
    packMain.scale.set(1.18, 1.0, 0.72);
    packMain.castShadow = true;
    packGroup.add(packMain);

    const packPocket = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.08, 6, 10), collarMat);
    packPocket.scale.set(1.2, 1.0, 0.65);
    packPocket.position.set(0, -0.05, -0.09);
    packGroup.add(packPocket);

    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.36, 10), hatBandMat);
    bedroll.rotation.z = Math.PI / 2;
    bedroll.position.set(0, -0.22, -0.02);
    packGroup.add(bedroll);
    this.torso.add(packGroup);

    // Sculpted Head Group (hidden in FPV)
    this.headGroup = new THREE.Group();
    this.headGroup.position.y = 0.57;
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.074, 0.11, 10), skinMat);
    neck.position.y = 0.04;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.06, 8, 14), skinMat);
    head.scale.set(0.96, 1.02, 1.0);
    head.position.y = 0.2;
    head.castShadow = true;
    this.headGroup.add(head);

    // Hair cap & subtle facial features
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 0.225, -0.012);
    hair.rotation.x = -0.25;
    this.headGroup.add(hair);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), skinMat);
    nose.position.set(0, 0.19, 0.118);
    this.headGroup.add(nose);

    const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.055, 4, 6), hairMat);
    mustache.rotation.z = Math.PI / 2;
    mustache.position.set(0, 0.155, 0.112);
    this.headGroup.add(mustache);

    for (const ex of [-0.044, 0.044]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), hairMat);
      eye.position.set(ex, 0.22, 0.106);
      this.headGroup.add(eye);
    }

    // Sculpted Wide-Brim DWC Jungle Bush Hat via LatheGeometry!
    const hatPts = [
      new THREE.Vector2(0.0, 0.18),
      new THREE.Vector2(0.095, 0.185),
      new THREE.Vector2(0.135, 0.15),
      new THREE.Vector2(0.148, 0.04),
      new THREE.Vector2(0.24, 0.015),
      new THREE.Vector2(0.35, -0.025),
      new THREE.Vector2(0.365, -0.042),
    ];
    const bushHat = new THREE.Mesh(new THREE.LatheGeometry(hatPts, 20), hatMat);
    bushHat.position.set(0, 0.265, 0);
    bushHat.rotation.x = -0.06;
    bushHat.castShadow = true;
    this.headGroup.add(bushHat);

    const hatBand = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.018, 6, 18), hatBandMat);
    hatBand.rotation.x = Math.PI / 2;
    hatBand.position.set(0, 0.305, 0);
    this.headGroup.add(hatBand);

    // Organic Capsule Arms & Legs
    this.leftArmPivot = this._createOrganicArm(shirtMat, skinMat, false);
    this.leftArmPivot.position.set(0.275, 0.47, 0);
    this.torso.add(this.leftArmPivot);

    this.rightArmPivot = this._createOrganicArm(shirtMat, skinMat, true);
    this.rightArmPivot.position.set(-0.275, 0.47, 0);
    this.torso.add(this.rightArmPivot);

    this.leftLegPivot = this._createOrganicLeg(pantsMat, bootMat);
    this.leftLegPivot.position.set(0.115, -0.04, 0);
    this.hips.add(this.leftLegPivot);

    this.rightLegPivot = this._createOrganicLeg(pantsMat, bootMat);
    this.rightLegPivot.position.set(-0.115, -0.04, 0);
    this.hips.add(this.rightLegPivot);
  }

  _createOrganicArm(shirtMat, skinMat, withTorch) {
    const pivot = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.18, 6, 10), shirtMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    pivot.add(upper);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.19, 6, 10), skinMat);
    forearm.position.y = -0.37;
    forearm.castShadow = true;
    pivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
    hand.position.y = -0.52;
    pivot.add(hand);

    if (withTorch) {
      this.tpvTorchGroup = this._buildTorchMesh();
      this.tpvTorchGroup.position.set(0, -0.53, 0.09);
      this.tpvTorchGroup.rotation.x = Math.PI * 0.46;
      pivot.add(this.tpvTorchGroup);
    }
    return pivot;
  }

  _createOrganicLeg(pantsMat, bootMat) {
    const pivot = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.28, 6, 10), pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    pivot.add(thigh);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.26, 6, 10), pantsMat);
    shin.position.y = -0.56;
    shin.castShadow = true;
    pivot.add(shin);

    // Contoured rugged jungle boot
    const bootAnkle = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.16, 10), bootMat);
    bootAnkle.position.y = -0.77;
    pivot.add(bootAnkle);

    const bootToe = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.14, 6, 10), bootMat);
    bootToe.rotation.x = Math.PI / 2;
    bootToe.scale.set(1.15, 1.0, 0.78);
    bootToe.position.set(0, -0.84, 0.055);
    bootToe.castShadow = true;
    pivot.add(bootToe);

    return pivot;
  }

  _buildTorchMesh() {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1b1e21, metalness: 0.72, roughness: 0.28 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x2f3437, roughness: 0.85 });

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.023, 0.24, 10), gripMat);
    g.add(barrel);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.027, 0.078, 10), bodyMat);
    head.position.y = 0.14;
    g.add(head);

    const lensMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe8a3,
      emissiveIntensity: 0.0,
    });
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 10), lensMat);
    lens.rotation.x = -Math.PI / 2;
    lens.position.y = 0.18;
    g.add(lens);

    g.userData.lensMat = lensMat;
    return g;
  }

  _buildTorchSystem() {
    this.torchLight = new THREE.SpotLight(0xfff1cc, 0, 48, Math.PI * 0.22, 0.48, 1.3);
    this.torchLight.castShadow = false;
    this.torchTarget = new THREE.Object3D();
    this.scene.add(this.torchLight, this.torchTarget);
    this.torchLight.target = this.torchTarget;

    const coneGeo = new THREE.ConeGeometry(2.35, 9.8, 16, 1, true);
    coneGeo.translate(0, -4.9, 0);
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
    this.fpvViewGroup = new THREE.Group();
    const shirtPBR = createFabricWeavePBR('#6d7747');
    const sleeveMat = new THREE.MeshStandardMaterial({ map: shirtPBR.map, roughness: 0.85 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0x9b6a46, roughness: 0.7 });

    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.28, 6, 10), sleeveMat);
    arm.rotation.x = Math.PI / 2;
    arm.position.set(0.045, -0.04, 0.22);
    this.fpvViewGroup.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), skinMat);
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
    this.torchLight.intensity = active ? 4.2 : 0;
    this.tpvTorchGroup.userData.lensMat.emissiveIntensity = active ? 2.6 : 0;
    this.fpvTorchMesh.userData.lensMat.emissiveIntensity = active ? 2.6 : 0;
    this.torchBeamMesh.visible = active;
  }

  setViewMode(isFPV) {
    this.isFPV = isFPV;
    if (this.inJeep) {
      this.bodyGroup.visible = !isFPV;
      this.headGroup.visible = !isFPV;
      this.fpvViewGroup.visible = false;
    } else {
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
    this.hips.position.y = 0.93;
    this.leftLegPivot.rotation.set(0, 0, 0);
    this.rightLegPivot.rotation.set(0, 0, 0);
    this.leftArmPivot.rotation.set(0, 0, 0);
    this.rightArmPivot.rotation.set(0, 0, 0);
    this.torso.rotation.set(0, 0, 0);
  }

  update(dt, input, cameraYaw, cameraPitch, camera, canSprint = true) {
    if (this.inJeep) {
      this.leftArmPivot.rotation.x = -1.05;
      this.rightArmPivot.rotation.x = -1.05;
      this.isSprintingNow = false;
      this._syncTorchVisuals();
      return;
    }

    this.idleTime += dt;

    const fwdX = Math.sin(cameraYaw);
    const fwdZ = Math.cos(cameraYaw);
    const rightX = -Math.cos(cameraYaw);
    const rightZ = Math.sin(cameraYaw);

    const moveX = fwdX * input.moveForward + rightX * input.moveRight;
    const moveZ = fwdZ * input.moveForward + rightZ * input.moveRight;
    const moveMag = Math.hypot(moveX, moveZ);

    const surface = this.world.getSurfaceType(this.position.x, this.position.z);
    const waterSlow = surface === 'water' ? 0.62 : 1.0;
    const wantsSprint = (input.sprint || moveMag > 0.92) && moveMag > 0.15;
    const isSprinting = wantsSprint && canSprint;
    this.isSprintingNow = isSprinting && this.isGrounded;
    const maxSpeed = (isSprinting ? 7.8 : 4.7) * waterSlow;

    if (moveMag > 0.05) {
      const clampedMag = Math.min(1, moveMag);
      const dirX = moveX / moveMag;
      const dirZ = moveZ / moveMag;
      const targetVx = dirX * maxSpeed * clampedMag;
      const targetVz = dirZ * maxSpeed * clampedMag;
      const accel = this.isGrounded ? 14 : 5;
      this.velocity.x += (targetVx - this.velocity.x) * Math.min(1, dt * accel);
      this.velocity.z += (targetVz - this.velocity.z) * Math.min(1, dt * accel);

      if (!this.isFPV && !this.weaponAiming) {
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

    if (this.isFPV || this.weaponAiming) {
      this.yaw = cameraYaw;
    }

    if (input.jumpPressed && this.isGrounded) {
      this.velocity.y = 6.3;
      this.isGrounded = false;
    }
    this.velocity.y -= 17.5 * dt;

    const nextX = this.position.x + this.velocity.x * dt;
    const nextZ = this.position.z + this.velocity.z * dt;
    if (!this.world.isDeepWater(nextX, nextZ)) {
      this.position.x = nextX;
      this.position.z = nextZ;
    } else {
      this.velocity.x *= -0.2;
      this.velocity.z *= -0.2;
    }

    this.world.resolveCollision(this.position, this.radius, false);

    const groundY = this.world.getHeightAt(this.position.x, this.position.z);
    this.position.y += this.velocity.y * dt;
    if (this.position.y <= groundY) {
      this.position.y = groundY;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    this.root.rotation.y = this.yaw;
    this.currentSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    this._animateLimbs(dt, surface);
    this._updateTorchLight(camera, cameraYaw, cameraPitch);
  }

  _animateLimbs(dt, surface) {
    const speedRatio = Math.min(1.4, this.currentSpeed / 4.7);

    if (speedRatio > 0.08 && this.isGrounded) {
      const freq = 6.5 + speedRatio * 3.8;
      this.walkCycle += dt * freq;

      const prevStep = Math.floor(this.stepPhase / Math.PI);
      this.stepPhase += dt * freq;
      const curStep = Math.floor(this.stepPhase / Math.PI);
      if (curStep !== prevStep && this.audio) {
        this.audio.playFootstep(surface);
      }

      const swing = Math.sin(this.walkCycle) * (0.55 + speedRatio * 0.28);
      this.leftLegPivot.rotation.x = swing;
      this.rightLegPivot.rotation.x = -swing;

      const raisedRight = this.torchOn || this.holdingWeapon;
      this.leftArmPivot.rotation.x = -swing * 0.78;
      this.rightArmPivot.rotation.x = raisedRight ? -1.32 + swing * 0.1 : swing * 0.78;

      this.hips.position.y = 0.93 + Math.abs(Math.cos(this.walkCycle)) * 0.045;
      this.torso.rotation.x = 0.055 * speedRatio;
      this.torso.rotation.y = Math.sin(this.walkCycle) * 0.07 * speedRatio;
    } else if (!this.isGrounded) {
      this.leftLegPivot.rotation.x = 0.35;
      this.rightLegPivot.rotation.x = -0.35;
      this.leftArmPivot.rotation.x = -0.5;
      this.rightArmPivot.rotation.x = this.torchOn ? -1.1 : -0.5;
    } else {
      const breath = Math.sin(this.idleTime * 2.1) * 0.014;
      this.leftLegPivot.rotation.x *= 0.82;
      this.rightLegPivot.rotation.x *= 0.82;
      this.leftArmPivot.rotation.x *= 0.82;
      const targetRightArm = this.weaponAiming ? -1.48 : this.torchOn || this.holdingWeapon ? -1.18 : 0;
      this.rightArmPivot.rotation.x += (targetRightArm - this.rightArmPivot.rotation.x) * 0.18;
      this.hips.position.y = 0.93 + breath;
      this.torso.rotation.x *= 0.85;
      this.torso.rotation.y *= 0.85;
      this.torso.scale.y = 1.0 + Math.sin(this.idleTime * 2.1) * 0.012;
    }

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
      this.fpvTorchMesh.getWorldPosition(origin);
      origin.addScaledVector(lookDir, 0.18);
    } else {
      this.tpvTorchGroup.getWorldPosition(origin);
      lookDir
        .set(
          Math.sin(this.yaw) * Math.cos(cameraPitch * 0.55),
          Math.max(-0.35, Math.min(0.3, Math.sin(cameraPitch * 0.6) - 0.08)),
          Math.cos(this.yaw) * Math.cos(cameraPitch * 0.55)
        )
        .normalize();
    }

    this.torchLight.position.copy(origin);
    this.torchTarget.position.copy(origin).addScaledVector(lookDir, 15);
    this.torchTarget.updateMatrixWorld();

    const nightBoost = 0.38 + this.world.nightFactor * 0.62;
    this.torchLight.intensity = 4.8 * nightBoost;

    this.torchBeamMesh.visible = true;
    this.torchBeamMesh.position.copy(origin);
    this.torchBeamMesh.lookAt(this.torchTarget.position);
    this.torchBeamMat.opacity = 0.025 + this.world.nightFactor * 0.12;
  }
}
