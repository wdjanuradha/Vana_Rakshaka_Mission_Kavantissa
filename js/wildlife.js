// Interactive Sculpted Sri Lankan Wildlife & Survival Supplies
// 1. Aggressive Wild Elephant (charges if approached closely; safely deterred by Ali-Wedi flare -> +150)
// 2. Snared Spotted Deer (caught in wire snare; press E to free & heal -> +200)
// 3. Collectible First-Aid Kits (+35 HP) & Water Bottles (+50 Stamina)

import * as THREE from 'three';

function makeSpottedDeerTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a86534';
  ctx.fillRect(0, 0, 256, 128);
  // Characteristic Sri Lankan Axis Deer (තිත් මුවා) white spots
  ctx.fillStyle = '#f4ebd9';
  for (let i = 0; i < 65; i++) {
    const x = (i * 37) % 248 + 4;
    const y = ((i * 53) % 92) + 14;
    ctx.beginPath();
    ctx.arc(x, y, 3.2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class WildlifeManager {
  constructor(scene, world, audio, voice, hud, lore = null) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;
    this.voice = voice;
    this.hud = hud;
    this.lore = lore;

    this.elapsed = 0;
    this.pickups = [];

    this._buildElephant();
    this._buildSnaredDeer();
    this._buildCollectibles();
  }

  reset() {
    // Reset Elephant
    const ep = this.world.missionPoints.elephantSpot;
    this.elephant.group.position.set(ep.x, this.world.getHeightAt(ep.x, ep.z), ep.z);
    this.elephant.group.visible = true;
    this.elephant.state = 'patrol'; // 'patrol' | 'charging' | 'deterred'
    this.elephant.announced = false;
    this.elephant.hitCooldown = 0;
    this.elephant.yaw = Math.PI * 0.35;

    // Reset Snared Deer
    const dp = this.world.missionPoints.deerSpot;
    this.deer.group.position.set(dp.x, this.world.getHeightAt(dp.x, dp.z), dp.z);
    this.deer.group.visible = true;
    this.deer.state = 'snared'; // 'snared' | 'rescued'
    this.deer.announced = false;
    this.deer.snareMesh.visible = true;
    this.deer.nearPlayer = false;

    // Reset Collectibles
    for (const p of this.pickups) {
      p.collected = false;
      p.group.visible = true;
    }
  }

  _buildElephant() {
    const ep = this.world.missionPoints.elephantSpot;
    const g = new THREE.Group();
    g.position.set(ep.x, this.world.getHeightAt(ep.x, ep.z), ep.z);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0x5c5854, roughness: 0.92 });
    const earMat = new THREE.MeshStandardMaterial({ color: 0x524d4a, roughness: 0.94, side: THREE.DoubleSide });
    const tuskMat = new THREE.MeshStandardMaterial({ color: 0xf4eedc, roughness: 0.38 });
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x151412, roughness: 0.2 });

    // Organic sculpted torso
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 1.55, 8, 14), skinMat);
    body.rotation.x = Math.PI / 2;
    body.scale.set(0.95, 1.0, 1.08);
    body.position.set(0, 2.05, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Head dome + flapping ears + ivory tusks + animated curved trunk
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 2.45, 1.52);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.82, 14, 12), skinMat);
    skull.scale.set(0.92, 1.08, 0.95);
    skull.castShadow = true;
    headGroup.add(skull);

    // Flapping ears
    const earGeo = new THREE.CircleGeometry(0.68, 12);
    const leftEar = new THREE.Mesh(earGeo, earMat);
    leftEar.position.set(0.75, 0.05, -0.15);
    leftEar.rotation.y = 0.6;
    const rightEar = new THREE.Mesh(earGeo, earMat);
    rightEar.position.set(-0.75, 0.05, -0.15);
    rightEar.rotation.y = -0.6;
    headGroup.add(leftEar, rightEar);

    // Eyes
    for (const ex of [-0.45, 0.45]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
      eye.position.set(ex, 0.14, 0.58);
      headGroup.add(eye);
    }

    // Curved Ivory Tusks
    for (const tx of [-0.32, 0.32]) {
      const tuskCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(tx, -0.28, 0.42),
        new THREE.Vector3(tx * 1.15, -0.45, 0.92),
        new THREE.Vector3(tx * 1.05, -0.18, 1.25),
      ]);
      const tusk = new THREE.Mesh(new THREE.TubeGeometry(tuskCurve, 8, 0.065, 6, false), tuskMat);
      tusk.castShadow = true;
      headGroup.add(tusk);
    }

    // Animated Trunk Pivot
    const trunkPivot = new THREE.Group();
    trunkPivot.position.set(0, -0.12, 0.65);
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, -0.65, 0.25),
      new THREE.Vector3(0, -1.35, 0.15),
      new THREE.Vector3(0, -1.65, 0.38),
    ]);
    const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 10, 0.17, 8, false), skinMat);
    trunk.castShadow = true;
    trunkPivot.add(trunk);
    headGroup.add(trunkPivot);
    g.add(headGroup);

    // 4 Sturdy Articulated Legs
    const legSpecs = [
      [0.62, 1.22, 0.95],
      [-0.62, 1.22, 0.95],
      [0.62, 1.22, -0.95],
      [-0.62, 1.22, -0.95],
    ];
    const legs = [];
    for (const [lx, ly, lz] of legSpecs) {
      const piv = new THREE.Group();
      piv.position.set(lx, ly, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.35, 10), skinMat);
      leg.position.y = -0.62;
      leg.castShadow = true;
      piv.add(leg);
      g.add(piv);
      legs.push(piv);
    }

    // Tail
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.95, 6), skinMat);
    tail.position.set(0, 1.65, -1.65);
    tail.rotation.x = 0.28;
    g.add(tail);

    this.scene.add(g);
    this.elephant = {
      group: g,
      headGroup,
      trunkPivot,
      leftEar,
      rightEar,
      legs,
      state: 'patrol',
      announced: false,
      hitCooldown: 0,
      yaw: Math.PI * 0.35,
      home: new THREE.Vector3(ep.x, 0, ep.z),
      walkPhase: 0,
    };
  }

  _buildSnaredDeer() {
    const dp = this.world.missionPoints.deerSpot;
    const g = new THREE.Group();
    g.position.set(dp.x, this.world.getHeightAt(dp.x, dp.z), dp.z);

    const coatMat = new THREE.MeshStandardMaterial({ map: makeSpottedDeerTexture(), roughness: 0.85 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xede5d2, roughness: 0.88 });
    const antlerMat = new THREE.MeshStandardMaterial({ color: 0xcfc2a4, roughness: 0.72 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.65, 6, 10), coatMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.86, 0);
    body.castShadow = true;
    g.add(body);

    const neck = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.36, 5, 8), coatMat);
    neck.position.set(0, 1.15, 0.44);
    neck.rotation.x = 0.42;
    g.add(neck);

    const head = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.16, 5, 8), coatMat);
    head.rotation.x = Math.PI / 2;
    head.position.set(0, 1.38, 0.58);
    g.add(head);

    // Delicate Sri Lankan Axis Deer Antlers
    for (const ax of [-0.07, 0.07]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.34, 5), antlerMat);
      ant.position.set(ax * 1.4, 1.58, 0.5);
      ant.rotation.z = ax < 0 ? 0.35 : -0.35;
      ant.rotation.x = -0.25;
      g.add(ant);
    }

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.22, 6), bellyMat);
    tail.position.set(0, 0.94, -0.52);
    tail.rotation.x = -0.5;
    g.add(tail);

    const legs = [];
    for (const [lx, lz] of [[0.15, 0.32], [-0.15, 0.32], [0.15, -0.32], [-0.15, -0.32]]) {
      const piv = new THREE.Group();
      piv.position.set(lx, 0.72, lz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.72, 6), coatMat);
      leg.position.y = -0.36;
      leg.castShadow = true;
      piv.add(leg);
      g.add(piv);
      legs.push(piv);
    }

    // Illegal Metallic Wire Snare Loop + Wooden Stake trapping the deer's front leg
    const snareGroup = new THREE.Group();
    const wire = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.016, 6, 16),
      new THREE.MeshStandardMaterial({ color: 0xd9483b, emissive: 0x801810, emissiveIntensity: 0.7 })
    );
    wire.rotation.x = Math.PI / 2;
    wire.position.set(0.1, 0.14, 0.34);
    snareGroup.add(wire);

    const stake = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.55, 6),
      new THREE.MeshStandardMaterial({ color: 0x5c3e24, roughness: 0.9 })
    );
    stake.position.set(0.55, 0.25, 0.52);
    snareGroup.add(stake);
    g.add(snareGroup);

    this.scene.add(g);
    this.deer = {
      group: g,
      legs,
      snareMesh: snareGroup,
      state: 'snared',
      announced: false,
      nearPlayer: false,
      runYaw: -Math.PI * 0.65,
      runPhase: 0,
      runTimer: 0,
    };
  }

  _buildCollectibles() {
    // Collectible First-Aid Kits (+35 HP) & Water Bottles (+50 Stamina) along trail & camps
    const spots = [
      { type: 'medkit', x: -2.0, z: 13.5 },
      { type: 'water', x: 71.0, z: -83.5 },
      { type: 'medkit', x: 47.0, z: -103.0 },
      { type: 'water', x: 26.5, z: -119.5 },
    ];

    const medRed = new THREE.MeshStandardMaterial({ color: 0xdf3b34, roughness: 0.45 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f9f8, roughness: 0.4 });
    const bottleMat = new THREE.MeshStandardMaterial({
      color: 0x45c4eb,
      roughness: 0.2,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85,
    });

    for (const s of spots) {
      const g = new THREE.Group();
      const y = this.world.getHeightAt(s.x, s.z);
      g.position.set(s.x, y + 0.55, s.z);

      if (s.type === 'medkit') {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.22), whiteMat);
        box.castShadow = true;
        const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.24), medRed);
        const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.24), medRed);
        g.add(box, c1, c2);
      } else {
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.44, 10), bottleMat);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8), whiteMat);
        cap.position.y = 0.25;
        g.add(bottle, cap);
      }

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.38, 0.52, 18),
        new THREE.MeshBasicMaterial({
          color: s.type === 'medkit' ? 0x52eb88 : 0x56d2ff,
          transparent: true,
          opacity: 0.58,
          side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.45;
      g.add(ring);

      this.scene.add(g);
      this.pickups.push({ ...s, baseY: y + 0.55, group: g, collected: false });
    }
  }

  // Wildlife protection ray check: blocks pistol shots aimed at Elephant or Deer!
  checkRayHitsWildlife(ray, maxDist) {
    const targets = [];
    if (this.elephant.group.visible) {
      targets.push({ pos: this.elephant.group.position.clone().add(new THREE.Vector3(0, 1.9, 0)), r: 2.1 });
    }
    if (this.deer.group.visible) {
      targets.push({ pos: this.deer.group.position.clone().add(new THREE.Vector3(0, 0.9, 0)), r: 0.95 });
    }

    const pt = new THREE.Vector3();
    for (const t of targets) {
      const distToOrigin = ray.origin.distanceTo(t.pos);
      if (distToOrigin > maxDist) continue;
      ray.closestPointToPoint(t.pos, pt);
      // Ensure target is in front of shooter
      if (pt.clone().sub(ray.origin).dot(ray.direction) > 0 && pt.distanceTo(t.pos) <= t.r) {
        return true;
      }
    }
    return false;
  }

  // Triggered when Ali-Wedi thunder-flash detonates in the air!
  onAliWediDetonation(detPos) {
    if (this.elephant.state === 'deterred') return;
    const dist = detPos.distanceTo(this.elephant.group.position);
    if (dist <= 38) {
      this.elephant.state = 'deterred';
      this.audio.playElephantTrumpet();
      // Retreat safely east/north away from footpath into deep jungle
      this.elephant.yaw = Math.atan2(
        this.elephant.group.position.x - detPos.x + 18,
        this.elephant.group.position.z - detPos.z - 20
      );
      this.audio.playRewardChime();
      this.hud.addScore(150, this.hud.lang === 'si' ? 'වන අලියා ආරක්ෂිතව පන්නා දැමුවා!' : 'Elephant Deterred Safely!');
    }
  }

  canRescueDeer() {
    return this.deer.state === 'snared' && this.deer.nearPlayer;
  }

  rescueDeer() {
    if (!this.canRescueDeer()) return false;
    this.deer.state = 'rescued';
    this.deer.snareMesh.visible = false;
    this.deer.nearPlayer = false;
    this.audio.playRewardChime();
    this.hud.addScore(200, this.hud.lang === 'si' ? 'තිත් මුවා බේරාගත්තා!' : 'Spotted Deer Rescued!');
    this.lore?.trigger('deer_snare');
    return true;
  }

  update(dt, { playerPos, inJeep, player }) {
    this.elapsed += dt;

    // 1. Update Aggressive Wild Elephant
    const el = this.elephant;
    if (el.hitCooldown > 0) el.hitCooldown -= dt;

    const distToPlayer = Math.hypot(
      playerPos.x - el.group.position.x,
      playerPos.z - el.group.position.z
    );

    if (el.state === 'patrol') {
      // Gentle idle swaying & ear flapping on footpath
      el.trunkPivot.rotation.x = Math.sin(this.elapsed * 1.6) * 0.22;
      el.leftEar.rotation.y = 0.62 + Math.sin(this.elapsed * 2.2) * 0.25;
      el.rightEar.rotation.y = -0.62 - Math.sin(this.elapsed * 2.2) * 0.25;

      // Face approaching player & trigger dramatic trumpet + charge!
      if (!inJeep && distToPlayer < 21) {
        el.state = 'charging';
        this.audio.playElephantTrumpet();
        if (!el.announced) {
          el.announced = true;
          this.voice.say('event_elephant', { interrupt: true });
          this.lore?.trigger('elephant');
        }
      }
    } else if (el.state === 'charging') {
      const dx = playerPos.x - el.group.position.x;
      const dz = playerPos.z - el.group.position.z;
      const targetYaw = Math.atan2(dx, dz);
      el.yaw += (targetYaw - el.yaw) * Math.min(1, dt * 4.5);

      const speed = distToPlayer > 3.4 ? 4.4 : 0;
      const nx = el.group.position.x + Math.sin(el.yaw) * speed * dt;
      const nz = el.group.position.z + Math.cos(el.yaw) * speed * dt;

      // Keep elephant patrolling within reasonable distance of its territory
      if (Math.hypot(nx - el.home.x, nz - el.home.z) < 26) {
        el.group.position.x = nx;
        el.group.position.z = nz;
      } else if (distToPlayer > 28) {
        el.state = 'patrol';
      }

      el.walkPhase += dt * 7.5;
      el.trunkPivot.rotation.x = -0.55 + Math.sin(el.walkPhase) * 0.25; // Raised aggressive trunk!
      el.leftEar.rotation.y = 0.25 + Math.sin(el.walkPhase * 1.4) * 0.28;
      el.rightEar.rotation.y = -0.25 - Math.sin(el.walkPhase * 1.4) * 0.28;
      el.legs[0].rotation.x = Math.sin(el.walkPhase) * 0.42;
      el.legs[3].rotation.x = Math.sin(el.walkPhase) * 0.42;
      el.legs[1].rotation.x = -Math.sin(el.walkPhase) * 0.42;
      el.legs[2].rotation.x = -Math.sin(el.walkPhase) * 0.42;

      // Knockback + HP loss if elephant reaches officer
      if (!inJeep && distToPlayer < 3.6 && el.hitCooldown <= 0) {
        el.hitCooldown = 2.4;
        this.audio.playElephantTrumpet();
        this.hud.damage(22);
        if (player) {
          player.velocity.x += Math.sin(el.yaw) * 11;
          player.velocity.z += Math.cos(el.yaw) * 11;
          player.velocity.y = 3.8;
        }
      }
    } else if (el.state === 'deterred') {
      // Trots safely away deep into the forest!
      const speed = 6.2;
      el.group.position.x += Math.sin(el.yaw) * speed * dt;
      el.group.position.z += Math.cos(el.yaw) * speed * dt;
      el.walkPhase += dt * 9.0;
      el.legs[0].rotation.x = Math.sin(el.walkPhase) * 0.5;
      el.legs[3].rotation.x = Math.sin(el.walkPhase) * 0.5;
      el.legs[1].rotation.x = -Math.sin(el.walkPhase) * 0.5;
      el.legs[2].rotation.x = -Math.sin(el.walkPhase) * 0.5;
      if (Math.hypot(el.group.position.x - el.home.x, el.group.position.z - el.home.z) > 58) {
        el.group.visible = false;
      }
    }

    el.group.position.y = this.world.getHeightAt(el.group.position.x, el.group.position.z);
    el.group.rotation.y = el.yaw;

    // 2. Update Snared Spotted Deer
    const dr = this.deer;
    if (dr.state === 'snared') {
      const dDist = Math.hypot(playerPos.x - dr.group.position.x, playerPos.z - dr.group.position.z);
      dr.nearPlayer = !inJeep && dDist <= 4.3;

      // Gentle struggling animation in wire snare
      dr.group.rotation.z = Math.sin(this.elapsed * 4.5) * 0.08;
      dr.legs[0].rotation.x = Math.sin(this.elapsed * 6.5) * 0.25;

      if (!inJeep && !dr.announced && dDist < 13.5) {
        dr.announced = true;
        this.voice.say('event_deer', { interrupt: false });
      }
    } else if (dr.state === 'rescued' && dr.group.visible) {
      dr.runTimer += dt;
      dr.runPhase += dt * 13;
      dr.group.rotation.z = 0;
      dr.group.rotation.y = dr.runYaw;
      dr.group.position.x += Math.sin(dr.runYaw) * 8.2 * dt;
      dr.group.position.z += Math.cos(dr.runYaw) * 8.2 * dt;
      dr.group.position.y =
        this.world.getHeightAt(dr.group.position.x, dr.group.position.z) +
        Math.abs(Math.sin(dr.runPhase)) * 0.45;
      dr.legs[0].rotation.x = Math.sin(dr.runPhase) * 0.7;
      dr.legs[1].rotation.x = Math.sin(dr.runPhase) * 0.7;
      dr.legs[2].rotation.x = -Math.sin(dr.runPhase) * 0.7;
      dr.legs[3].rotation.x = -Math.sin(dr.runPhase) * 0.7;
      if (dr.runTimer > 5.0) dr.group.visible = false;
    }

    // 3. Collectible First-Aid Kits & Water Bottles
    for (const p of this.pickups) {
      if (p.collected) continue;
      p.group.rotation.y += dt * 1.4;
      p.group.position.y = p.baseY + Math.sin(this.elapsed * 2.5 + p.x) * 0.1;

      if (!inJeep && Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < 1.8) {
        p.collected = true;
        p.group.visible = false;
        this.audio.playRewardChime();
        if (p.type === 'medkit') {
          this.hud.heal(35);
          this.hud.addScore(50, this.hud.lang === 'si' ? 'ප්‍රථමාධාර (+35 HP)' : 'First-Aid (+35 HP)');
        } else {
          this.hud.restoreStamina(55);
          this.hud.addScore(30, this.hud.lang === 'si' ? 'ජල බෝතලය (+55 ශක්තිය)' : 'Water (+55 Stamina)');
        }
      }
    }
  }
}
