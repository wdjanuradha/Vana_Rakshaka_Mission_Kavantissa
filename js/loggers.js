// Illegal Loggers AI System (Stage 2 Step 4 & Step 5)
// 3 distinct sculpted Sri Lankan illegal loggers in checked sarongs & t-shirts with axes/chainsaw.
// Spotted within 26m -> shout & sprint away -> 2 Service Pistol hits -> drop to knees & surrender ->
// press E to arrest (+250 each) -> seated in the rear of the 4x4 Patrol Jeep -> Police handover!

import * as THREE from 'three';

function makeSarongTexture(primaryHex, stripeHex) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = primaryHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = stripeHex;
  for (let i = 0; i < 128; i += 24) {
    ctx.fillRect(i, 0, 7, 128);
    ctx.fillRect(0, i, 128, 7);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  for (let i = 10; i < 128; i += 24) {
    ctx.fillRect(i, 0, 2, 128);
    ctx.fillRect(0, i, 128, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class IllegalLoggersManager {
  constructor(scene, world, audio, voice, hud) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.voice = voice;
    this.hud = hud;

    this.spotted = false;
    this.allArrestedAnnounced = false;
    this.loadedInJeep = false;
    this.handedOver = false;
    this.elapsed = 0;

    this.loggers = [];
    this._spawnLoggers();
  }

  _spawnLoggers() {
    const camp = this.world.missionPoints.loggingCamp;
    const specs = [
      { ox: -1.8, oz: -1.6, shirt: 0xb8382e, sarongA: '#1d4c6b', sarongB: '#3ca0c4', tool: 'chainsaw', fleeAngle: -2.4 },
      { ox: 2.6, oz: -0.6, shirt: 0xd9a832, sarongA: '#54243e', sarongB: '#b85272', tool: 'axe', fleeAngle: -0.75 },
      { ox: 0.4, oz: 2.8, shirt: 0x355c7d, sarongA: '#23593a', sarongB: '#66b876', tool: 'axe', fleeAngle: 2.2 },
    ];

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x946240, roughness: 0.74 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x1b1715, roughness: 0.9 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x8e969a, metalness: 0.65, roughness: 0.35 });
    const sawYellow = new THREE.MeshStandardMaterial({ color: 0xe69f1e, roughness: 0.45 });

    specs.forEach((sp, idx) => {
      const root = new THREE.Group();
      const x = camp.x + sp.ox;
      const z = camp.z + sp.oz;
      root.position.set(x, this.world.getHeightAt(x, z), z);

      const shirtMat = new THREE.MeshStandardMaterial({ color: sp.shirt, roughness: 0.85 });
      const sarongMat = new THREE.MeshStandardMaterial({ map: makeSarongTexture(sp.sarongA, sp.sarongB), roughness: 0.88 });

      const body = new THREE.Group();
      root.add(body);

      // Wrapped Sri Lankan Sarong lower garment + legs
      const sarong = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.82, 12), sarongMat);
      sarong.position.y = 0.5;
      sarong.castShadow = true;
      body.add(sarong);

      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.36, 6, 10), shirtMat);
      torso.scale.set(1.08, 1.0, 0.72);
      torso.position.y = 1.18;
      torso.castShadow = true;
      body.add(torso);

      const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.05, 6, 10), skinMat);
      head.position.y = 1.62;
      head.castShadow = true;
      body.add(head);

      const hair = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      hair.position.set(0, 1.65, -0.01);
      body.add(hair);

      // Arms
      const leftArm = new THREE.Group();
      leftArm.position.set(0.25, 1.38, 0);
      const laMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 5, 8), skinMat);
      laMesh.position.y = -0.22;
      leftArm.add(laMesh);
      body.add(leftArm);

      const rightArm = new THREE.Group();
      rightArm.position.set(-0.25, 1.38, 0);
      const raMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.42, 5, 8), skinMat);
      raMesh.position.y = -0.22;
      rightArm.add(raMesh);

      // Tool (Chainsaw or Axe — dropped on surrender!)
      const toolGroup = new THREE.Group();
      toolGroup.position.set(0, -0.44, 0.14);
      if (sp.tool === 'chainsaw') {
        const sawBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.28), sawYellow);
        const sawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.46), metalMat);
        sawBlade.position.z = 0.34;
        toolGroup.add(sawBody, sawBlade);
      } else {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.65, 6), new THREE.MeshStandardMaterial({ color: 0x6b4324 }));
        handle.rotation.x = Math.PI / 2;
        const headAxe = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.14, 0.16), metalMat);
        headAxe.position.z = 0.28;
        toolGroup.add(handle, headAxe);
      }
      rightArm.add(toolGroup);
      body.add(rightArm);

      // Floating 3D Tracking Marker above head (red when fleeing, amber when surrendered!)
      const markerMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), markerMat);
      marker.position.y = 2.45;
      marker.visible = false;
      root.add(marker);

      this.scene.add(root);
      this.loggers.push({
        id: idx,
        root,
        body,
        leftArm,
        rightArm,
        toolGroup,
        marker,
        markerMat,
        homeX: x,
        homeZ: z,
        fleeAngle: sp.fleeAngle,
        yaw: idx * 2.1,
        hits: 0,
        staggerTimer: 0,
        runPhase: idx * 1.4,
        state: 'working', // 'working' | 'fleeing' | 'surrendered' | 'arrested' | 'in_jeep' | 'handed_over'
      });
    });
  }

  reset() {
    this.spotted = false;
    this.allArrestedAnnounced = false;
    this.loadedInJeep = false;
    this.handedOver = false;
    for (const lg of this.loggers) {
      this.scene.add(lg.root);
      lg.root.visible = true;
      lg.root.position.set(lg.homeX, this.world.getHeightAt(lg.homeX, lg.homeZ), lg.homeZ);
      lg.body.position.set(0, 0, 0);
      lg.leftArm.rotation.set(0, 0, 0);
      lg.rightArm.rotation.set(0, 0, 0);
      lg.toolGroup.visible = true;
      lg.marker.visible = false;
      lg.markerMat.color.setHex(0xff3b30);
      lg.hits = 0;
      lg.staggerTimer = 0;
      lg.state = 'working';
    }
  }

  getArrestedCount() {
    return this.loggers.filter((l) => l.state === 'arrested' || l.state === 'in_jeep' || l.state === 'handed_over').length;
  }

  areAllArrested() {
    return this.getArrestedCount() === this.loggers.length;
  }

  // Returns nearest un-arrested logger for waypoint/compass tracking during Step 4
  getNearestActiveLogger(pos) {
    let best = null;
    let bestD = Infinity;
    for (const lg of this.loggers) {
      if (lg.state !== 'fleeing' && lg.state !== 'surrendered' && lg.state !== 'working') continue;
      const d = Math.hypot(lg.root.position.x - pos.x, lg.root.position.z - pos.z);
      if (d < bestD) {
        best = lg;
        bestD = d;
      }
    }
    return best;
  }

  // Returns surrendered logger within 3.9m for [E] Arrest prompt
  getArrestableLogger(playerPos, inJeep) {
    if (inJeep) return null;
    for (const lg of this.loggers) {
      if (lg.state !== 'surrendered') continue;
      const d = Math.hypot(lg.root.position.x - playerPos.x, lg.root.position.z - playerPos.z);
      if (d <= 3.9) return lg;
    }
    return null;
  }

  arrestLogger(logger) {
    if (!logger || logger.state !== 'surrendered') return false;
    logger.state = 'arrested';
    logger.marker.visible = false;
    // Lower hands behind back (handcuffed)
    logger.leftArm.rotation.set(0.45, 0, -0.3);
    logger.rightArm.rotation.set(0.45, 0, 0.3);
    this.audio.playArrestClick();
    this.audio.playRewardChime();
    this.hud.addScore(250, this.hud.lang === 'si' ? 'ජාවාරම්කරු අත්අඩංගුවට ගත්තා!' : 'Suspect Arrested!');

    if (this.areAllArrested() && !this.allArrestedAnnounced) {
      this.allArrestedAnnounced = true;
      this.voice.say('step4_all_arrested', { interrupt: true });
    }
    return true;
  }

  // Seat all 3 cuffed suspects visibly in the rear of the 4x4 Patrol Jeep!
  boardSuspectsIntoJeep(jeep) {
    if (this.loadedInJeep || !this.areAllArrested()) return;
    this.loadedInJeep = true;
    const anchors = jeep.rearSuspectAnchors;
    this.loggers.forEach((lg, idx) => {
      lg.state = 'in_jeep';
      lg.marker.visible = false;
      lg.toolGroup.visible = false;
      const anchor = anchors[idx % anchors.length];
      anchor.add(lg.root);
      lg.root.position.set(0, -0.38, 0);
      lg.root.rotation.set(0, 0, 0);
      lg.body.position.y = -0.18;
      lg.leftArm.rotation.set(-0.6, 0, -0.2);
      lg.rightArm.rotation.set(-0.6, 0, 0.2);
    });
  }

  // Dismount suspects neatly beside the Police Officer at the Checkpost!
  handOverToPolice() {
    if (this.handedOver) return;
    this.handedOver = true;
    const spot = this.world.policeHandoverSpot || this.world.missionPoints.policeCheckpost;
    this.loggers.forEach((lg, idx) => {
      lg.state = 'handed_over';
      this.scene.add(lg.root);
      const sx = spot.x - 1.2 + idx * 1.1;
      const sz = spot.z - 1.2;
      lg.root.position.set(sx, this.world.getHeightAt(sx, sz), sz);
      lg.root.rotation.y = 0.2;
      lg.body.position.y = 0;
    });
  }

  // Check Service Pistol bullet ray against fleeing loggers (2 hits -> knees & hands up surrender!)
  checkBulletHit(ray, maxDist) {
    const pt = new THREE.Vector3();
    let bestHit = null;
    let bestDist = maxDist;

    for (const lg of this.loggers) {
      if (lg.state !== 'fleeing' && lg.state !== 'working') continue;
      const center = lg.root.position.clone().add(new THREE.Vector3(0, 1.05, 0));
      const dOrigin = ray.origin.distanceTo(center);
      if (dOrigin > bestDist) continue;
      ray.closestPointToPoint(center, pt);
      // Generous mobile-friendly hit capsule radius (1.15m)
      if (pt.clone().sub(ray.origin).dot(ray.direction) > 0 && pt.distanceTo(center) <= 1.15) {
        bestDist = dOrigin;
        bestHit = { logger: lg, point: pt.clone() };
      }
    }

    if (bestHit) {
      const lg = bestHit.logger;
      if (!this.spotted) this._triggerScatter();
      lg.hits++;
      lg.staggerTimer = 0.72;

      if (lg.hits >= 2) {
        // Surrender pose: drop to knees with hands raised high!
        lg.state = 'surrendered';
        lg.toolGroup.visible = false;
        lg.body.position.y = -0.42;
        lg.leftArm.rotation.set(-2.75, 0, -0.2);
        lg.rightArm.rotation.set(-2.75, 0, 0.2);
        lg.markerMat.color.setHex(0xffc940);
        this.hud.showFloatingStatus(this.hud.lang === 'en' ? '🙌 Surrendered! Press E' : '🙌 යටත් වුණා! අල්ලන්න [E]');
      } else {
        this.hud.showFloatingStatus(this.hud.lang === 'en' ? '🎯 Hit! (1/2)' : '🎯 හරි! තව එකක් (1/2)');
      }
      return bestHit;
    }
    return null;
  }

  _triggerScatter() {
    if (this.spotted) return;
    this.spotted = true;
    for (const lg of this.loggers) {
      if (lg.state === 'working') {
        lg.state = 'fleeing';
        lg.marker.visible = true;
      }
    }
    this.voice.say('step4_loggers_spotted', { interrupt: true });
    this.voice.say('event_logger_shout', { interrupt: false });
  }

  getChainsawIntensity(focusPos) {
    if (this.spotted) return 0; // Saw stops as soon as loggers bolt!
    const camp = this.world.missionPoints.loggingCamp;
    const d = Math.hypot(focusPos.x - camp.x, focusPos.z - camp.z);
    if (d > 82) return 0;
    return Math.pow(Math.max(0, 1 - d / 82), 1.6);
  }

  update(dt, { playerPos, inJeep }) {
    this.elapsed += dt;
    const camp = this.world.missionPoints.loggingCamp;

    // Trigger logger discovery within 26m of clearing!
    if (!this.spotted && !inJeep) {
      const dCamp = Math.hypot(playerPos.x - camp.x, playerPos.z - camp.z);
      if (dCamp <= 26) {
        this._triggerScatter();
      }
    }

    for (const lg of this.loggers) {
      if (lg.marker.visible) {
        lg.marker.position.y = 2.4 + Math.sin(this.elapsed * 4.5 + lg.id) * 0.16;
        lg.marker.rotation.y += dt * 3.0;
      }

      if (lg.state === 'working') {
        // Sawing / chopping animation at camp
        lg.rightArm.rotation.x = -0.85 + Math.sin(this.elapsed * 6.5 + lg.id) * 0.35;
        lg.leftArm.rotation.x = -0.65;
      } else if (lg.state === 'fleeing') {
        if (lg.staggerTimer > 0) {
          lg.staggerTimer -= dt;
          lg.body.rotation.x = 0.25;
        } else {
          lg.body.rotation.x = 0.08;
        }

        // Sprint away from player while looping organically inside a 48m deep-jungle chase zone
        const awayX = lg.root.position.x - playerPos.x;
        const awayZ = lg.root.position.z - playerPos.z;
        const distFromCamp = Math.hypot(lg.root.position.x - camp.x, lg.root.position.z - camp.z);

        let dirX = awayX * 0.65 + Math.sin(lg.fleeAngle + Math.sin(this.elapsed * 0.55 + lg.id) * 1.1) * 14;
        let dirZ = awayZ * 0.65 + Math.cos(lg.fleeAngle + Math.cos(this.elapsed * 0.45 + lg.id) * 1.1) * 14;

        // Steer gently back toward deep jungle bounds if too far from clearing
        if (distFromCamp > 44) {
          dirX += (camp.x - lg.root.position.x) * 1.6;
          dirZ += (camp.z - lg.root.position.z) * 1.6;
        }

        const len = Math.hypot(dirX, dirZ) || 1;
        const speed = lg.staggerTimer > 0 ? 1.6 : 4.25; // Catchable by sprinting officer or accurate pistol shots!
        const nx = lg.root.position.x + (dirX / len) * speed * dt;
        const nz = lg.root.position.z + (dirZ / len) * speed * dt;

        if (!this.world.isDeepWater(nx, nz)) {
          lg.root.position.x = nx;
          lg.root.position.z = nz;
        }
        const hitCol = this.world.resolveCollision(lg.root.position, 0.5, false);
        if (hitCol) lg.fleeAngle += 0.9;

        lg.root.position.y = this.world.getHeightAt(lg.root.position.x, lg.root.position.z);
        lg.yaw = Math.atan2(dirX, dirZ);
        lg.root.rotation.y = lg.yaw;

        lg.runPhase += dt * 11;
        lg.leftArm.rotation.x = Math.sin(lg.runPhase) * 0.9;
        lg.rightArm.rotation.x = -Math.sin(lg.runPhase) * 0.9;
        lg.body.position.y = Math.abs(Math.cos(lg.runPhase)) * 0.08;
      } else if (lg.state === 'surrendered') {
        // Look nervously at officer while kneeling with hands up
        const yaw = Math.atan2(playerPos.x - lg.root.position.x, playerPos.z - lg.root.position.z);
        lg.root.rotation.y = yaw;
        lg.body.rotation.x = 0;
      }
    }
  }
}
