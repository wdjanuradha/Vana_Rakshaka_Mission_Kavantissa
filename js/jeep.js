// Drivable 4x4 Sri Lankan Department of Wildlife Conservation (DWC) Patrol Jeep
// Low-poly Land Rover Defender / Double-Cab inspired 4x4 with olive-green & white livery,
// roof rack, rear spare wheel, working headlights & tail lights, interior dashboard for FPV,
// articulated steering wheels, and smooth arcade 4x4 off-road physics.

import * as THREE from 'three';

export class WildlifePatrolJeep {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.root = new THREE.Group();
    this.chassisGroup = new THREE.Group();
    this.root.add(this.chassisGroup);

    this.position = this.root.position;
    this.yaw = -Math.PI * 0.82; // Oriented neatly along the red-earth track toward Wewa
    this.speed = 0; // m/s forward (+Z)
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.radius = 1.85; // Intentionally wide so deep tight jungle trees require going on foot

    this.headlightsOn = false;
    this.braking = false;
    this.reversing = false;
    this.occupied = false;

    this.wheels = [];
    this.frontWheelPivots = [];

    this._buildJeepMesh();
    this._setupHeadlights();

    this.scene.add(this.root);
    this.resetToBeatOffice();
  }

  resetToBeatOffice() {
    const jx = 1.8;
    const jz = 9.0;
    const jy = this.world.getHeightAt(jx, jz);
    this.position.set(jx, jy, jz);
    this.yaw = Math.PI * 0.78; // Aimed north-east down the red-earth track toward the Wewa
    this.speed = 0;
    this.steerAngle = 0;
    this._alignToTerrain(1.0);
  }

  _makeDecalTexture(line1, line2) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3b4e30';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#ebe7d8';
    ctx.fillRect(0, 12, 512, 14);
    ctx.fillRect(0, 102, 512, 10);

    ctx.fillStyle = '#f5f2e4';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(line1, 256, 62);
    ctx.fillStyle = '#e6c169';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(line2, 256, 92);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeDashboardTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b1f1c';
    ctx.fillRect(0, 0, 512, 160);

    // Draw speedometer & RPM gauges on right-hand side of canvas (aligns directly behind RHD steering wheel at x = -0.42)
    const dials = [
      { x: 360, r: 44, label: 'KM/H' },
      { x: 452, r: 40, label: 'RPM' },
      { x: 278, r: 27, label: 'FUEL' },
    ];
    for (const d of dials) {
      ctx.beginPath();
      ctx.arc(d.x, 82, d.r, 0, Math.PI * 2);
      ctx.fillStyle = '#101412';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#6f826a';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(d.x, 82);
      ctx.lineTo(d.x + d.r * 0.55, 82 - d.r * 0.5);
      ctx.strokeStyle = '#ef7e3b';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#d4e8d2';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, d.x, 82 + d.r * 0.52);
    }

    // Center DWC Radio display
    ctx.fillStyle = '#143322';
    ctx.fillRect(126, 42, 114, 68);
    ctx.strokeStyle = '#48b872';
    ctx.lineWidth = 2;
    ctx.strokeRect(126, 42, 114, 68);
    ctx.fillStyle = '#79f0a4';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DWC CH-04', 183, 72);
    ctx.font = '13px monospace';
    ctx.fillText('PATROL OK', 183, 94);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makePlateTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f2c744';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#161616';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 250, 58);
    ctx.fillStyle = '#141414';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SL DWC-01', 128, 44);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildJeepMesh() {
    const oliveMat = new THREE.MeshStandardMaterial({ color: 0x3b4e30, roughness: 0.65, metalness: 0.15, flatShading: true });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xebe7da, roughness: 0.55, metalness: 0.1, flatShading: true });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222624, roughness: 0.72, metalness: 0.35 });
    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x2b2d29, roughness: 0.88 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x453b2f, roughness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xaad4dc,
      roughness: 0.15,
      metalness: 0.2,
      transparent: true,
      opacity: 0.28,
    });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x1b1d1d, roughness: 0.92, flatShading: true });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xdedad0, roughness: 0.45, metalness: 0.45 });

    // 1. Undercarriage & Lower Body
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.24, 4.15), darkMetal);
    chassis.position.set(0, 0.52, 0);
    chassis.castShadow = true;
    this.chassisGroup.add(chassis);

    // Front Hood (+Z)
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 1.55), oliveMat);
    hood.position.set(0, 0.95, 1.38);
    hood.castShadow = true;
    hood.receiveShadow = true;
    this.chassisGroup.add(hood);

    // Raised Defender hood center ridge + white stripe
    const hoodRidge = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 1.35), oliveMat);
    hoodRidge.position.set(0, 1.28, 1.32);
    this.chassisGroup.add(hoodRidge);

    // Side body panels (left & right doors / rear tub, leaving open cabin space inside!)
    for (const sx of [-0.84, 0.84]) {
      const sideLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 2.75), oliveMat);
      sideLower.position.set(sx, 0.95, -0.75);
      sideLower.castShadow = true;
      this.chassisGroup.add(sideLower);
    }

    // DWC Patrol Door Decals on both sides
    const decalTex = this._makeDecalTexture('DWC PATROL', 'වනජීවී මුර රථය');
    const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.6 });
    const leftDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), decalMat);
    leftDecal.position.set(0.915, 0.97, -0.05);
    leftDecal.rotation.y = Math.PI / 2;
    this.chassisGroup.add(leftDecal);

    const rightDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), decalMat);
    rightDecal.position.set(-0.915, 0.97, -0.05);
    rightDecal.rotation.y = -Math.PI / 2;
    this.chassisGroup.add(rightDecal);

    // Rear tailgate & cargo bed floor
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.14, 2.65), interiorMat);
    bedFloor.position.set(0, 0.68, -0.72);
    this.chassisGroup.add(bedFloor);

    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.72, 0.14), oliveMat);
    tailgate.position.set(0, 1.0, -2.06);
    tailgate.castShadow = true;
    this.chassisGroup.add(tailgate);

    // Cabin Pillars (A, B, C pillars)
    const pillarSpecs = [
      [-0.82, 1.62, 0.56, 0.09, 0.78, 0.09],
      [0.82, 1.62, 0.56, 0.09, 0.78, 0.09],
      [-0.82, 1.62, -0.58, 0.09, 0.78, 0.11],
      [0.82, 1.62, -0.58, 0.09, 0.78, 0.11],
      [-0.82, 1.62, -1.98, 0.11, 0.78, 0.14],
      [0.82, 1.62, -1.98, 0.11, 0.78, 0.14],
    ];
    for (const [px, py, pz, w, h, d] of pillarSpecs) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteMat);
      p.position.set(px, py, pz);
      p.castShadow = true;
      this.chassisGroup.add(p);
    }

    // Iconic Off-White Safari Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.14, 2.74), whiteMat);
    roof.position.set(0, 2.02, -0.72);
    roof.castShadow = true;
    roof.receiveShadow = true;
    this.chassisGroup.add(roof);

    // Front Windshield Frame & Glass
    const windshieldTop = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.1, 0.12), whiteMat);
    windshieldTop.position.set(0, 1.96, 0.6);
    this.chassisGroup.add(windshieldTop);

    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.66), glassMat);
    windshield.position.set(0, 1.6, 0.62);
    windshield.rotation.x = -0.14;
    this.chassisGroup.add(windshield);

    // Roof Rack + Expedition Gear (Fuel Jerrycans & Tarp)
    const rackGroup = new THREE.Group();
    rackGroup.position.set(0, 2.13, -0.78);
    const railLong1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 2.3), darkMetal);
    railLong1.position.set(-0.82, 0.06, 0);
    const railLong2 = railLong1.clone();
    railLong2.position.x = 0.82;
    rackGroup.add(railLong1, railLong2);
    for (const bz of [-1.1, -0.35, 0.35, 1.1]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.06), darkMetal);
      bar.position.set(0, 0.03, bz);
      rackGroup.add(bar);
    }
    // Red & olive jerrycans on roof rack
    const redCan = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.22, 0.48),
      new THREE.MeshStandardMaterial({ color: 0xb53224, roughness: 0.6 })
    );
    redCan.position.set(0.42, 0.15, -0.52);
    rackGroup.add(redCan);

    const tarpRoll = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 1.35, 8),
      new THREE.MeshStandardMaterial({ color: 0x8e7c52, roughness: 0.9 })
    );
    tarpRoll.rotation.z = Math.PI / 2;
    tarpRoll.position.set(-0.08, 0.16, 0.32);
    rackGroup.add(tarpRoll);

    // Roof auxiliary spotlight bar
    for (const lx of [-0.52, -0.18, 0.18, 0.52]) {
      const aux = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 8), darkMetal);
      aux.rotation.x = Math.PI / 2;
      aux.position.set(lx, 0.11, 1.15);
      rackGroup.add(aux);
    }
    this.chassisGroup.add(rackGroup);

    // Front Grille, Bullbar, Bumper & License Plates
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.42, 0.08), darkMetal);
    grille.position.set(0, 0.98, 2.16);
    this.chassisGroup.add(grille);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.26), darkMetal);
    frontBumper.position.set(0, 0.62, 2.22);
    frontBumper.castShadow = true;
    this.chassisGroup.add(frontBumper);

    const bullbarTop = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.07, 0.07), darkMetal);
    bullbarTop.position.set(0, 1.15, 2.28);
    this.chassisGroup.add(bullbarTop);
    for (const bx of [-0.62, 0.62]) {
      const barPost = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.07), darkMetal);
      barPost.position.set(bx, 0.9, 2.28);
      this.chassisGroup.add(barPost);
    }

    const plateMat = new THREE.MeshStandardMaterial({ map: this._makePlateTexture(), roughness: 0.4 });
    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.03), plateMat);
    frontPlate.position.set(0, 0.62, 2.36);
    this.chassisGroup.add(frontPlate);
    const rearPlate = frontPlate.clone();
    rearPlate.position.set(0.52, 0.78, -2.14);
    this.chassisGroup.add(rearPlate);

    // Headlight & Taillight Lenses
    this.headlightLensMat = new THREE.MeshStandardMaterial({
      color: 0xfff4d4,
      emissive: 0xffeba8,
      emissiveIntensity: 0.15,
    });
    for (const hx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 10), this.headlightLensMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(hx, 1.0, 2.16);
      this.chassisGroup.add(hl);
    }

    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0x991818,
      emissive: 0xff2218,
      emissiveIntensity: 0.25,
    });
    for (const tx of [-0.74, 0.74]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.06), this.taillightMat);
      tl.position.set(tx, 0.98, -2.13);
      this.chassisGroup.add(tl);
    }

    // Rear-mounted Spare Wheel on Tailgate
    const spareWheel = this._createWheelMesh(tireMat, rimMat, 0.39, 0.24);
    spareWheel.rotation.y = Math.PI / 2;
    spareWheel.position.set(-0.1, 1.18, -2.26);
    this.chassisGroup.add(spareWheel);

    // Wheel Arch Flares
    for (const sx of [-0.94, 0.94]) {
      for (const sz of [1.34, -1.26]) {
        const flare = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.98), darkMetal);
        flare.position.set(sx, 0.92, sz);
        this.chassisGroup.add(flare);
      }
    }

    // Interior: Dashboard, Instrument Cluster, Steering Wheel (Right-Hand Drive: x = -0.44), Seats
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.36, 0.44), interiorMat);
    dash.position.set(0, 1.16, 0.56);
    this.chassisGroup.add(dash);

    const dashPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.28),
      new THREE.MeshStandardMaterial({
        map: this._makeDashboardTexture(),
        emissive: 0x26422c,
        emissiveIntensity: 0.45,
      })
    );
    dashPanel.position.set(0, 1.18, 0.335);
    dashPanel.rotation.y = Math.PI;
    this.chassisGroup.add(dashPanel);

    // Steering Column & Rotating Steering Wheel (RHD: x = -0.42 when facing +Z)
    this.steeringWheel = new THREE.Group();
    this.steeringWheel.position.set(-0.42, 1.24, 0.25);
    this.steeringWheel.rotation.x = -0.35;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 8, 18), darkMetal);
    this.steeringWheel.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 8), darkMetal);
    hub.rotation.x = Math.PI / 2;
    this.steeringWheel.add(hub);
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.024), darkMetal);
    this.steeringWheel.add(spoke);
    const spokeDown = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.18, 0.024), darkMetal);
    spokeDown.position.y = -0.09;
    this.steeringWheel.add(spokeDown);
    this.chassisGroup.add(this.steeringWheel);

    // Rear-view mirror
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.04), darkMetal);
    mirror.position.set(0, 1.84, 0.48);
    this.chassisGroup.add(mirror);

    // Front Seats
    for (const sx of [-0.42, 0.42]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), seatMat);
      cushion.position.set(sx, 0.82, -0.2);
      this.chassisGroup.add(cushion);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.12), seatMat);
      backrest.position.set(sx, 1.16, -0.42);
      backrest.rotation.x = -0.14;
      this.chassisGroup.add(backrest);
    }

    // Anchors for Seated Driver & First-Person Driver Camera
    this.driverSeatAnchor = new THREE.Object3D();
    this.driverSeatAnchor.position.set(-0.42, 0.94, -0.18);
    this.chassisGroup.add(this.driverSeatAnchor);

    this.fpvCamAnchor = new THREE.Object3D();
    this.fpvCamAnchor.position.set(-0.42, 1.61, -0.14);
    this.chassisGroup.add(this.fpvCamAnchor);

    // 4 Articulated Off-Road Wheels
    const wheelCoords = [
      { x: -0.95, y: 0.44, z: 1.34, front: true },
      { x: 0.95, y: 0.44, z: 1.34, front: true },
      { x: -0.95, y: 0.44, z: -1.26, front: false },
      { x: 0.95, y: 0.44, z: -1.26, front: false },
    ];

    for (const wc of wheelCoords) {
      const pivot = new THREE.Group();
      pivot.position.set(wc.x, wc.y, wc.z);
      const wheel = this._createWheelMesh(tireMat, rimMat, 0.44, 0.28);
      pivot.add(wheel);
      this.root.add(pivot);
      this.wheels.push(wheel);
      if (wc.front) this.frontWheelPivots.push(pivot);
    }
  }

  _createWheelMesh(tireMat, rimMat, radius, width) {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 14), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    g.add(rim);

    // Lug / hub detail so wheel spin is clearly visible
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 0.82, 0.07), rimMat);
    g.add(spoke);
    return g;
  }

  _setupHeadlights() {
    this.headlights = [];
    this.headlightBeams = [];

    const coneGeo = new THREE.ConeGeometry(2.6, 13.5, 14, 1, true);
    coneGeo.translate(0, -6.75, 0);
    coneGeo.rotateX(-Math.PI / 2);

    this.headlightBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfff3c8,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    for (const hx of [-0.68, 0.68]) {
      const spot = new THREE.SpotLight(0xfff1c4, 0, 62, Math.PI * 0.26, 0.5, 1.2);
      spot.position.set(hx, 1.0, 2.2);
      const target = new THREE.Object3D();
      target.position.set(hx * 0.85, 0.25, 22);
      this.chassisGroup.add(spot);
      this.chassisGroup.add(target);
      spot.target = target;
      this.headlights.push(spot);

      const cone = new THREE.Mesh(coneGeo, this.headlightBeamMat);
      cone.position.set(hx, 0.98, 2.24);
      cone.rotation.x = 0.06;
      cone.visible = false;
      this.chassisGroup.add(cone);
      this.headlightBeams.push(cone);
    }
  }

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this._syncLights();
    return this.headlightsOn;
  }

  setHeadlights(on) {
    this.headlightsOn = Boolean(on);
    this._syncLights();
  }

  _syncLights() {
    const nightBoost = 0.45 + this.world.nightFactor * 0.55;
    for (const spot of this.headlights) {
      spot.intensity = this.headlightsOn ? 5.2 * nightBoost : 0;
    }
    this.headlightLensMat.emissiveIntensity = this.headlightsOn ? 3.0 : 0.12;
    for (const beam of this.headlightBeams) {
      beam.visible = this.headlightsOn;
    }
    this.headlightBeamMat.opacity = this.headlightsOn ? 0.025 + this.world.nightFactor * 0.11 : 0;

    // Tail lights brighten when headlights on, braking, or reversing
    const tailLevel = this.braking ? 3.2 : this.headlightsOn ? 1.4 : this.occupied ? 0.55 : 0.15;
    this.taillightMat.emissiveIntensity = tailLevel;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getDismountPosition() {
    // Check right-hand driver door first (-X in local), then passenger side (+X), then rear (-Z)
    const candidates = [
      new THREE.Vector3(-2.35, 0, -0.1),
      new THREE.Vector3(2.35, 0, -0.1),
      new THREE.Vector3(0, 0, -3.2),
      new THREE.Vector3(0, 0, 3.2),
    ];

    const worldPos = new THREE.Vector3();
    for (const c of candidates) {
      worldPos.copy(c).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw).add(this.position);
      if (!this.world.isDeepWater(worldPos.x, worldPos.z)) {
        const test = worldPos.clone();
        const collided = this.world.resolveCollision(test, 0.5);
        if (!collided || test.distanceTo(this.position) > 1.9) {
          test.y = this.world.getHeightAt(test.x, test.z);
          return test;
        }
      }
    }

    const fallback = this.position.clone().add(new THREE.Vector3(-2.4, 0, 0));
    fallback.y = this.world.getHeightAt(fallback.x, fallback.z);
    return fallback;
  }

  update(dt, input) {
    const throttle = this.occupied ? input.moveForward : 0;
    const steerInput = this.occupied ? -input.moveRight : 0; // Right key = turn clockwise (negative yaw)
    const handbrake = this.occupied ? input.handbrake : false;

    const maxFwd = 19.5;  // ~70 km/h
    const maxRev = -7.5;  // ~27 km/h
    const accelRate = 12.0;
    const brakeRate = 22.0;

    this.braking = false;
    this.reversing = this.speed < -0.2;

    if (handbrake) {
      this.braking = true;
      const dec = brakeRate * 1.15 * dt;
      if (Math.abs(this.speed) <= dec) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * dec;
    } else if (Math.abs(throttle) > 0.05) {
      // Braking if throttle opposes velocity
      if (this.speed > 0.5 && throttle < 0) {
        this.braking = true;
        this.speed = Math.max(0, this.speed - brakeRate * dt);
      } else if (this.speed < -0.5 && throttle > 0) {
        this.braking = true;
        this.speed = Math.min(0, this.speed + brakeRate * dt);
      } else {
        const surface = this.world.getSurfaceType(this.position.x, this.position.z);
        const traction = surface === 'gravel' ? 1.0 : surface === 'water' ? 0.58 : 0.84;
        this.speed += throttle * accelRate * traction * dt;
      }
    } else {
      // Natural rolling resistance
      const drag = this.occupied ? 3.8 : 7.5;
      if (Math.abs(this.speed) <= drag * dt) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drag * dt;
    }

    this.speed = Math.max(maxRev, Math.min(maxFwd, this.speed));

    // Smooth steering angle
    const targetSteer = steerInput * 0.58;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 8.5);

    // Apply steering to heading proportional to vehicle movement
    if (Math.abs(this.speed) > 0.12) {
      const speedFactor = Math.min(1, Math.abs(this.speed) / 4.2);
      const highSpeedDamp = 1.0 - Math.min(0.45, Math.abs(this.speed) / 36);
      const turnRate = this.steerAngle * 2.55 * speedFactor * highSpeedDamp * Math.sign(this.speed);
      this.yaw += turnRate * dt;
    }

    // Move along forward vector
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    const nextX = this.position.x + fwdX * this.speed * dt;
    const nextZ = this.position.z + fwdZ * this.speed * dt;

    if (this.world.isDeepWater(nextX, nextZ)) {
      this.speed *= -0.25;
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }

    // World collision (trees, rocks, buildings)
    const hit = this.world.resolveCollision(this.position, this.radius);
    if (hit) {
      this.speed *= 0.42;
    }

    // Align jeep height, pitch & roll to terrain contour
    this._alignToTerrain(Math.min(1, dt * 11), throttle, handbrake);

    // Spin wheels & rotate front steering pivots + interior steering wheel
    this.wheelSpin += (this.speed * dt) / 0.44;
    for (const w of this.wheels) {
      w.rotation.x = this.wheelSpin;
    }
    for (const p of this.frontWheelPivots) {
      p.rotation.y = this.steerAngle;
    }
    if (this.steeringWheel) {
      this.steeringWheel.rotation.z = -this.steerAngle * 2.6;
    }

    // Update headlights & brake lights
    this._syncLights();
  }

  _alignToTerrain(lerpFactor, throttle = 0, handbrake = false) {
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    // Local +X (left side when facing +Z) maps to (cosY, -sinY)
    const posXX = cosY;
    const posXZ = -sinY;

    const frontPosX = this.world.getHeightAt(this.position.x + sinY * 1.3 + posXX * 0.9, this.position.z + cosY * 1.3 + posXZ * 0.9);
    const frontNegX = this.world.getHeightAt(this.position.x + sinY * 1.3 - posXX * 0.9, this.position.z + cosY * 1.3 - posXZ * 0.9);
    const rearPosX = this.world.getHeightAt(this.position.x - sinY * 1.3 + posXX * 0.9, this.position.z - cosY * 1.3 + posXZ * 0.9);
    const rearNegX = this.world.getHeightAt(this.position.x - sinY * 1.3 - posXX * 0.9, this.position.z - cosY * 1.3 - posXZ * 0.9);

    const avgY = (frontPosX + frontNegX + rearPosX + rearNegX) * 0.25;
    this.position.y += (avgY - this.position.y) * lerpFactor;

    const frontAvg = (frontPosX + frontNegX) * 0.5;
    const rearAvg = (rearPosX + rearNegX) * 0.5;
    const posXAvg = (frontPosX + rearPosX) * 0.5;
    const negXAvg = (frontNegX + rearNegX) * 0.5;

    const terrainPitch = -Math.atan2(frontAvg - rearAvg, 2.6);
    const terrainRoll = Math.atan2(posXAvg - negXAvg, 1.8);

    // Subtle arcade suspension pitch & roll
    const accelSquat = -throttle * 0.032 + (handbrake ? 0.04 : 0);
    const turnRoll = -this.steerAngle * Math.min(1, Math.abs(this.speed) / 14) * 0.095;

    this.root.rotation.order = 'YXZ';
    this.root.rotation.y = this.yaw;
    this.root.rotation.x += (terrainPitch - this.root.rotation.x) * lerpFactor;
    this.root.rotation.z += (terrainRoll - this.root.rotation.z) * lerpFactor;

    this.chassisGroup.rotation.x += (accelSquat - this.chassisGroup.rotation.x) * 0.14;
    this.chassisGroup.rotation.z += (turnRoll - this.chassisGroup.rotation.z) * 0.14;
  }
}
