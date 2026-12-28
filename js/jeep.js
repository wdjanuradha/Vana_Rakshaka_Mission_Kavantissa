// Upgraded Sculpted 4x4 Sri Lankan Wildlife Patrol Jeep
// Features beveled/extruded chassis panels, sloped hood, flared wheel arches, front metal bullbar,
// raised snorkel, expedition roof rack with spare tire & fuel jerrycans, PBR olive-green metallic
// paint with lower mud splatter, deep-tread alloy wheels, volumetric headlights, rear-wheel dirt
// dust particle trail, and optional assets/models/jeep.glb swap-in hook.

import * as THREE from 'three';
import {
  createJeepPaintPBR,
  createTireTreadPBR,
  createDustPuffTexture,
} from './textures.js';
import { loadOptionalModel } from './modelLoader.js';

export class WildlifePatrolJeep {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.root = new THREE.Group();
    this.chassisGroup = new THREE.Group();
    this.proceduralVisuals = new THREE.Group();
    this.chassisGroup.add(this.proceduralVisuals);
    this.root.add(this.chassisGroup);

    this.position = this.root.position;
    this.yaw = 0.99; // Aimed right down the red-earth trail from Beat Office
    this.speed = 0;
    this.steerAngle = 0;
    this.wheelSpin = 0;
    this.radius = 1.85;

    this.headlightsOn = false;
    this.braking = false;
    this.reversing = false;
    this.occupied = false;

    this.wheels = [];
    this.frontWheelPivots = [];

    this._buildSculptedJeepMesh();
    this._setupHeadlights();
    this._setupDustTrail();
    this._trySwapOptionalGLB();

    this.scene.add(this.root);
    this.resetToBeatOffice();
  }

  resetToBeatOffice() {
    const jx = 1.8;
    const jz = 9.0;
    const jy = this.world.getHeightAt(jx, jz);
    this.position.set(jx, jy, jz);
    this.yaw = 0.99; // Aimed down the winding red-earth patrol trail toward Deep Jungle Trailhead
    this.speed = 0;
    this.steerAngle = 0;
    this._alignToTerrain(1.0);
  }

  async _trySwapOptionalGLB() {
    const loaded = await loadOptionalModel('./assets/models/jeep.glb', {
      targetLength: 4.4,
      groundToZero: true,
    });
    if (!loaded) return;
    this.proceduralVisuals.visible = false;
    this.chassisGroup.add(loaded.scene);
  }

  _makeDecalTexture(line1, line2) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#3b4f30';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#ece7d6';
    ctx.fillRect(0, 8, 512, 12);
    ctx.fillRect(0, 108, 512, 10);

    // Gold DWC circular emblem on left of door decal
    ctx.beginPath();
    ctx.arc(54, 64, 30, 0, Math.PI * 2);
    ctx.fillStyle = '#194025';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f0c05a';
    ctx.stroke();
    ctx.fillStyle = '#f0c05a';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DWC', 54, 71);

    ctx.fillStyle = '#f8f5e9';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText(line1, 290, 56);
    ctx.fillStyle = '#f0c05a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(line2, 290, 92);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _makeDashboardTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#191d1a';
    ctx.fillRect(0, 0, 512, 160);

    // RHD Speedometer & RPM behind right-hand steering wheel (canvas right -> x = -0.42)
    const dials = [
      { x: 360, r: 44, label: 'KM/H' },
      { x: 452, r: 40, label: 'RPM' },
      { x: 278, r: 27, label: 'FUEL' },
    ];
    for (const d of dials) {
      ctx.beginPath();
      ctx.arc(d.x, 82, d.r, 0, Math.PI * 2);
      ctx.fillStyle = '#0e1310';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#6f856a';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(d.x, 82);
      ctx.lineTo(d.x + d.r * 0.55, 82 - d.r * 0.5);
      ctx.strokeStyle = '#f2853c';
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#d8ecd6';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(d.label, d.x, 82 + d.r * 0.52);
    }

    // Center DWC VHF Radio Display
    ctx.fillStyle = '#123320';
    ctx.fillRect(120, 40, 122, 72);
    ctx.strokeStyle = '#4ad17d';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(120, 40, 122, 72);
    ctx.fillStyle = '#7bf5a8';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('DWC CH-04', 181, 70);
    ctx.font = '13px monospace';
    ctx.fillText('GPS ACTIVE', 181, 94);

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
    ctx.font = 'bold 30px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WP · DWC 4041', 128, 43);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  _buildSculptedJeepMesh() {
    const paintPBR = createJeepPaintPBR();
    const tirePBR = createTireTreadPBR();

    const oliveMat = new THREE.MeshStandardMaterial({
      map: paintPBR.map,
      roughnessMap: paintPBR.roughnessMap,
      bumpMap: paintPBR.bumpMap,
      bumpScale: 0.05,
      roughness: 0.58,
      metalness: 0.28,
    });
    const whiteRoofMat = new THREE.MeshStandardMaterial({ color: 0xede9dc, roughness: 0.45, metalness: 0.12 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x202422, roughness: 0.55, metalness: 0.55 });
    const interiorMat = new THREE.MeshStandardMaterial({ color: 0x262925, roughness: 0.88 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x473c2e, roughness: 0.88 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x9fd0da,
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.28,
    });
    const tireMat = new THREE.MeshStandardMaterial({
      map: tirePBR.map,
      bumpMap: tirePBR.bumpMap,
      bumpScale: 0.16,
      roughness: 0.88,
    });
    const alloyMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.28, metalness: 0.78 });

    const target = this.proceduralVisuals;

    // 1. Beveled Undercarriage & Skid Plate
    const underbody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 4.18), darkSteel);
    underbody.position.set(0, 0.52, 0);
    underbody.castShadow = true;
    target.add(underbody);

    const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.08, 0.58), alloyMat);
    skidPlate.position.set(0, 0.48, 2.02);
    skidPlate.rotation.x = -0.38;
    target.add(skidPlate);

    // 2. Sculpted Beveled Sloped Hood via ExtrudeGeometry (smooth automotive profile!)
    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(0.55, 0.62);
    hoodShape.lineTo(2.14, 0.62);
    hoodShape.lineTo(2.14, 1.15);
    hoodShape.lineTo(1.88, 1.24); // Sloped nose bevel
    hoodShape.lineTo(0.55, 1.32); // Gentle rise toward cowl
    hoodShape.closePath();

    const hoodGeo = new THREE.ExtrudeGeometry(hoodShape, {
      depth: 1.66,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    // Orient profile along Z (+Z front), centered on X
    hoodGeo.rotateY(-Math.PI / 2);
    hoodGeo.translate(0.83, 0, 0);
    const hoodMesh = new THREE.Mesh(hoodGeo, oliveMat);
    hoodMesh.castShadow = true;
    hoodMesh.receiveShadow = true;
    target.add(hoodMesh);

    // Sculpted Hood Power Bulge
    const bulge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 1.24), oliveMat);
    bulge.position.set(0, 1.32, 1.3);
    bulge.rotation.x = 0.05;
    target.add(bulge);

    // 3. Beveled Side Body Panels (leaving clean open cabin space inside!)
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-2.1, 0.62);
    sideShape.lineTo(0.62, 0.62);
    sideShape.lineTo(0.62, 1.31);
    sideShape.lineTo(-2.1, 1.31);
    sideShape.closePath();

    const sideGeo = new THREE.ExtrudeGeometry(sideShape, {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    });
    sideGeo.rotateY(-Math.PI / 2);

    const leftBody = new THREE.Mesh(sideGeo, oliveMat);
    leftBody.position.set(0.89, 0, 0);
    leftBody.castShadow = true;
    target.add(leftBody);

    const rightBody = new THREE.Mesh(sideGeo, oliveMat);
    rightBody.position.set(-0.77, 0, 0);
    rightBody.castShadow = true;
    target.add(rightBody);

    // Side running boards / rock sliders
    for (const sx of [-0.94, 0.94]) {
      const stepBar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.78, 8), darkSteel);
      stepBar.rotation.x = Math.PI / 2;
      stepBar.position.set(sx, 0.48, 0.04);
      target.add(stepBar);
    }

    // DWC Bilingual Door Decals
    const decalTex = this._makeDecalTexture('වනජීවී සංරක්ෂණ දෙපාර්තමේන්තුව', 'DWC PATROL · SRI LANKA');
    const decalMat = new THREE.MeshStandardMaterial({ map: decalTex, roughness: 0.58 });
    const leftDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.38), decalMat);
    leftDecal.position.set(0.925, 0.98, -0.05);
    leftDecal.rotation.y = Math.PI / 2;
    target.add(leftDecal);

    const rightDecal = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.38), decalMat);
    rightDecal.position.set(-0.925, 0.98, -0.05);
    rightDecal.rotation.y = -Math.PI / 2;
    target.add(rightDecal);

    // Floor & Tailgate
    const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.14, 2.68), interiorMat);
    bedFloor.position.set(0, 0.68, -0.74);
    target.add(bedFloor);

    const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 0.16), oliveMat);
    tailgate.position.set(0, 1.0, -2.08);
    tailgate.castShadow = true;
    target.add(tailgate);

    // 4. Sculpted Flared Wheel Arches (curved Torus arcs)
    const archGeo = new THREE.TorusGeometry(0.55, 0.075, 7, 14, Math.PI);
    archGeo.rotateY(Math.PI / 2);
    for (const sx of [-0.92, 0.92]) {
      for (const sz of [1.34, -1.26]) {
        const arch = new THREE.Mesh(archGeo, darkSteel);
        arch.position.set(sx, 0.56, sz);
        target.add(arch);
      }
    }

    // 5. Cabin Pillars, Sloped Tinted Windshield & Beveled White Safari Roof
    const pillarSpecs = [
      [-0.81, 1.64, 0.54, 0.08, 0.76, 0.09, -0.18],
      [0.81, 1.64, 0.54, 0.08, 0.76, 0.09, -0.18],
      [-0.82, 1.64, -0.58, 0.09, 0.76, 0.11, 0],
      [0.82, 1.64, -0.58, 0.09, 0.76, 0.11, 0],
      [-0.82, 1.64, -1.98, 0.11, 0.76, 0.14, 0],
      [0.82, 1.64, -1.98, 0.11, 0.76, 0.14, 0],
    ];
    for (const [px, py, pz, w, h, d, rx] of pillarSpecs) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), whiteRoofMat);
      p.position.set(px, py, pz);
      p.rotation.x = rx;
      p.castShadow = true;
      target.add(p);
    }

    // Side Wing Mirrors
    for (const sx of [-0.98, 0.98]) {
      const mirrorBox = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), darkSteel);
      mirrorBox.position.set(sx, 1.44, 0.52);
      target.add(mirrorBox);
    }

    // Raised 4x4 Air Intake Snorkel (climbing right A-pillar, iconic Sri Lankan Safari 4x4!)
    const snorkelPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.92, 8), darkSteel);
    snorkelPipe.position.set(-0.92, 1.56, 0.56);
    snorkelPipe.rotation.x = -0.18;
    target.add(snorkelPipe);
    const snorkelElbow = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), darkSteel);
    snorkelElbow.rotation.x = Math.PI / 2;
    snorkelElbow.position.set(-0.92, 1.12, 0.82);
    target.add(snorkelElbow);
    const snorkelHead = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.11, 0.16), darkSteel);
    snorkelHead.position.set(-0.92, 2.02, 0.46);
    target.add(snorkelHead);

    // Beveled Off-White Safari Roof
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-0.88, -1.35);
    roofShape.lineTo(0.88, -1.35);
    roofShape.lineTo(0.88, 1.35);
    roofShape.lineTo(-0.88, 1.35);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.05,
      bevelSegments: 3,
    });
    roofGeo.rotateX(Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, whiteRoofMat);
    roof.position.set(0, 2.08, -0.74);
    roof.castShadow = true;
    roof.receiveShadow = true;
    target.add(roof);

    // Tinted Windshield + Wipers
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.68), glassMat);
    windshield.position.set(0, 1.63, 0.56);
    windshield.rotation.x = -0.18;
    target.add(windshield);

    for (const wx of [-0.34, 0.24]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.02), darkSteel);
      wiper.position.set(wx, 1.34, 0.63);
      wiper.rotation.z = 0.15;
      target.add(wiper);
    }

    // 6. Expedition Roof Rack with Strapped Spare Tire, Fuel Jerrycans & LED Light Bar
    const rackGroup = new THREE.Group();
    rackGroup.position.set(0, 2.16, -0.78);
    for (const rx of [-0.82, 0.82]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 2.35, 8), darkSteel);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, 0.07, 0);
      rackGroup.add(rail);
    }
    for (const bz of [-1.12, -0.38, 0.38, 1.12]) {
      const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.66, 8), darkSteel);
      cross.rotation.z = Math.PI / 2;
      cross.position.set(0, 0.04, bz);
      rackGroup.add(cross);
    }
    // Roof-mounted Spare Tire
    const roofSpare = this._createWheelMesh(tireMat, alloyMat, 0.36, 0.22);
    roofSpare.rotation.z = Math.PI / 2;
    roofSpare.position.set(-0.22, 0.16, -0.52);
    rackGroup.add(roofSpare);

    // Twin Fuel Jerrycans (Red & Olive)
    const redCan = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.44),
      new THREE.MeshStandardMaterial({ color: 0xb83022, roughness: 0.52, metalness: 0.2 })
    );
    redCan.position.set(0.45, 0.16, -0.52);
    rackGroup.add(redCan);

    const greenCan = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x3b5832, roughness: 0.6 })
    );
    greenCan.position.set(0.45, 0.16, 0.05);
    rackGroup.add(greenCan);

    // Front Roof Aux Spotlights
    for (const lx of [-0.52, -0.18, 0.18, 0.52]) {
      const aux = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.08, 10), darkSteel);
      aux.rotation.x = Math.PI / 2;
      aux.position.set(lx, 0.11, 1.15);
      rackGroup.add(aux);
    }
    target.add(rackGroup);

    // 7. Front Slatted Grille, Tubular Steel Bullbar & Winch
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 0.08), darkSteel);
    grille.position.set(0, 0.96, 2.18);
    target.add(grille);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.2, 0.28), darkSteel);
    frontBumper.position.set(0, 0.62, 2.26);
    frontBumper.castShadow = true;
    target.add(frontBumper);

    // Curved tubular bullbar hoop
    const bullBarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.36, 8), darkSteel);
    bullBarTop.rotation.z = Math.PI / 2;
    bullBarTop.position.set(0, 1.16, 2.34);
    target.add(bullBarTop);
    for (const bx of [-0.66, 0.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.58, 8), darkSteel);
      post.position.set(bx, 0.9, 2.34);
      target.add(post);
    }

    const plateMat = new THREE.MeshStandardMaterial({ map: this._makePlateTexture(), roughness: 0.4 });
    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.03), plateMat);
    frontPlate.position.set(0, 0.62, 2.41);
    target.add(frontPlate);
    const rearPlate = frontPlate.clone();
    rearPlate.position.set(0.52, 0.78, -2.17);
    target.add(rearPlate);

    // Headlight & Tail Light Lenses
    this.headlightLensMat = new THREE.MeshStandardMaterial({
      color: 0xfff6dc,
      emissive: 0xffeba8,
      emissiveIntensity: 0.2,
    });
    for (const hx of [-0.68, 0.68]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 14), this.headlightLensMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(hx, 0.99, 2.19);
      target.add(hl);
    }

    this.taillightMat = new THREE.MeshStandardMaterial({
      color: 0x991818,
      emissive: 0xff2218,
      emissiveIntensity: 0.25,
    });
    for (const tx of [-0.75, 0.75]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.06), this.taillightMat);
      tl.position.set(tx, 0.98, -2.16);
      target.add(tl);
    }

    // Rear Tailgate Spare Wheel
    const rearSpare = this._createWheelMesh(tireMat, alloyMat, 0.39, 0.25);
    rearSpare.rotation.y = Math.PI / 2;
    rearSpare.position.set(-0.1, 1.18, -2.29);
    target.add(rearSpare);

    // 8. Interior Dashboard (RHD), Rotating Steering Wheel, Gear Lever & Seats (FPV Ready!)
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.36, 0.44), interiorMat);
    dash.position.set(0, 1.17, 0.54);
    target.add(dash);

    const dashPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(1.38, 0.28),
      new THREE.MeshStandardMaterial({
        map: this._makeDashboardTexture(),
        emissive: 0x264830,
        emissiveIntensity: 0.55,
      })
    );
    dashPanel.position.set(0, 1.19, 0.315);
    dashPanel.rotation.y = Math.PI;
    target.add(dashPanel);

    // Rotating 3-Spoke Steering Wheel (RHD: x = -0.42)
    this.steeringWheel = new THREE.Group();
    this.steeringWheel.position.set(-0.42, 1.25, 0.23);
    this.steeringWheel.rotation.x = -0.35;
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 10, 22), darkSteel);
    this.steeringWheel.add(wheelRim);
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), darkSteel);
    wheelHub.rotation.x = Math.PI / 2;
    this.steeringWheel.add(wheelHub);
    const spoke1 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.024), darkSteel);
    const spoke2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.18, 0.024), darkSteel);
    spoke2.position.y = -0.09;
    this.steeringWheel.add(spoke1, spoke2);
    target.add(this.steeringWheel);

    // Gear Shifter & Rear-view Mirror
    const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.36, 6), darkSteel);
    shifter.position.set(0, 0.94, 0.12);
    shifter.rotation.x = 0.22;
    target.add(shifter);

    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.07, 0.04), darkSteel);
    mirror.position.set(0, 1.85, 0.44);
    target.add(mirror);

    for (const sx of [-0.42, 0.42]) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), seatMat);
      cushion.position.set(sx, 0.82, -0.2);
      target.add(cushion);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 0.12), seatMat);
      backrest.position.set(sx, 1.16, -0.42);
      backrest.rotation.x = -0.14;
      target.add(backrest);
    }

    // Anchors for Seated Driver & FPV Driver Camera
    this.driverSeatAnchor = new THREE.Object3D();
    this.driverSeatAnchor.position.set(-0.42, 0.94, -0.18);
    this.chassisGroup.add(this.driverSeatAnchor);

    this.fpvCamAnchor = new THREE.Object3D();
    this.fpvCamAnchor.position.set(-0.42, 1.62, -0.15);
    this.chassisGroup.add(this.fpvCamAnchor);

    // Rear Cargo Bench Anchors for seating the 3 arrested illegal loggers during Step 5 transport!
    this.rearSuspectAnchors = [];
    for (const [rx, ry, rz] of [[-0.45, 0.96, -1.18], [0.0, 0.96, -1.42], [0.45, 0.96, -1.18]]) {
      const a = new THREE.Object3D();
      a.position.set(rx, ry, rz);
      this.chassisGroup.add(a);
      this.rearSuspectAnchors.push(a);
    }

    // 9. Four Detailed Deep-Tread Alloy Wheels
    const wheelCoords = [
      { x: -0.96, y: 0.45, z: 1.34, front: true },
      { x: 0.96, y: 0.45, z: 1.34, front: true },
      { x: -0.96, y: 0.45, z: -1.26, front: false },
      { x: 0.96, y: 0.45, z: -1.26, front: false },
    ];
    for (const wc of wheelCoords) {
      const pivot = new THREE.Group();
      pivot.position.set(wc.x, wc.y, wc.z);
      const wheel = this._createWheelMesh(tireMat, alloyMat, 0.45, 0.29);
      pivot.add(wheel);
      this.root.add(pivot);
      this.wheels.push(wheel);
      if (wc.front) this.frontWheelPivots.push(pivot);
    }
  }

  _createWheelMesh(tireMat, alloyMat, radius, width) {
    const g = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    g.add(tire);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.025, 14), alloyMat);
    rim.rotation.z = Math.PI / 2;
    g.add(rim);

    // 5-spoke alloy rim styling
    for (let i = 0; i < 3; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, radius * 0.92, 0.055), alloyMat);
      spoke.rotation.x = (i * Math.PI) / 3;
      g.add(spoke);
    }
    return g;
  }

  _setupHeadlights() {
    this.headlights = [];
    this.headlightBeams = [];

    const coneGeo = new THREE.ConeGeometry(2.7, 14.5, 16, 1, true);
    coneGeo.translate(0, -7.25, 0);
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
      const spot = new THREE.SpotLight(0xfff1c4, 0, 68, Math.PI * 0.27, 0.5, 1.15);
      spot.position.set(hx, 1.0, 2.24);
      const target = new THREE.Object3D();
      target.position.set(hx * 0.85, 0.25, 24);
      this.chassisGroup.add(spot, target);
      spot.target = target;
      this.headlights.push(spot);

      const cone = new THREE.Mesh(coneGeo, this.headlightBeamMat);
      cone.position.set(hx, 0.98, 2.28);
      cone.rotation.x = 0.06;
      cone.visible = false;
      this.chassisGroup.add(cone);
      this.headlightBeams.push(cone);
    }
  }

  // Rear-wheel terracotta red-earth dirt dust particle trail
  _setupDustTrail() {
    this.dustCount = 56;
    const positions = new Float32Array(this.dustCount * 3);
    this.dustPool = [];
    for (let i = 0; i < this.dustCount; i++) {
      positions[i * 3 + 1] = -999; // Hidden below ground until emitted
      this.dustPool.push({
        age: 99,
        maxAge: 1.0,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }
    this.dustCursor = 0;
    this.dustEmitTimer = 0;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dustMat = new THREE.PointsMaterial({
      map: createDustPuffTexture(),
      color: 0xd48454,
      size: 1.85,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(geo, this.dustMat);
    this.dustPoints.frustumCulled = false;
    this.scene.add(this.dustPoints);
  }

  _updateDustTrail(dt) {
    const pos = this.dustPoints.geometry.attributes.position;
    const absSpeed = Math.abs(this.speed);
    const surface = this.world.getSurfaceType(this.position.x, this.position.z);

    // Emit red-earth dust puffs behind both rear wheels when driving fast on dirt/grass
    if (absSpeed > 2.2 && surface !== 'water') {
      this.dustEmitTimer -= dt;
      const interval = Math.max(0.032, 0.12 - absSpeed * 0.004);
      if (this.dustEmitTimer <= 0) {
        this.dustEmitTimer = interval;
        const sinY = Math.sin(this.yaw);
        const cosY = Math.cos(this.yaw);
        const sideX = cosY;
        const sideZ = -sinY;

        for (const side of [-0.95, 0.95]) {
          const idx = this.dustCursor;
          this.dustCursor = (this.dustCursor + 1) % this.dustCount;
          const p = this.dustPool[idx];
          p.age = 0;
          p.maxAge = 0.75 + Math.random() * 0.45;

          const wx = this.position.x - sinY * 1.45 + sideX * side + (Math.random() - 0.5) * 0.25;
          const wz = this.position.z - cosY * 1.45 + sideZ * side + (Math.random() - 0.5) * 0.25;
          const wy = this.world.getHeightAt(wx, wz) + 0.28;
          pos.setXYZ(idx, wx, wy, wz);

          p.vx = -sinY * absSpeed * 0.14 + (Math.random() - 0.5) * 0.9;
          p.vy = 0.7 + Math.random() * 0.85;
          p.vz = -cosY * absSpeed * 0.14 + (Math.random() - 0.5) * 0.9;
        }
      }
    }

    // Drift & fade active dust puffs
    let activeAny = false;
    for (let i = 0; i < this.dustCount; i++) {
      const p = this.dustPool[i];
      if (p.age < p.maxAge) {
        p.age += dt;
        activeAny = true;
        const x = pos.getX(i) + p.vx * dt;
        const y = pos.getY(i) + p.vy * dt;
        const z = pos.getZ(i) + p.vz * dt;
        p.vx *= 0.96;
        p.vz *= 0.96;
        p.vy *= 0.95;
        if (p.age >= p.maxAge) {
          pos.setY(i, -999);
        } else {
          pos.setXYZ(i, x, y, z);
        }
      }
    }
    if (activeAny) pos.needsUpdate = true;

    // Tint dust slightly darker at night
    this.dustMat.color.setHex(0xd68452).lerp(new THREE.Color(0x4b423c), this.world.nightFactor);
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
      spot.intensity = this.headlightsOn ? 5.8 * nightBoost : 0;
    }
    this.headlightLensMat.emissiveIntensity = this.headlightsOn ? 3.2 : 0.15;
    for (const beam of this.headlightBeams) {
      beam.visible = this.headlightsOn;
    }
    this.headlightBeamMat.opacity = this.headlightsOn ? 0.025 + this.world.nightFactor * 0.13 : 0;

    const tailLevel = this.braking ? 3.4 : this.headlightsOn ? 1.4 : this.occupied ? 0.55 : 0.15;
    this.taillightMat.emissiveIntensity = tailLevel;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getDismountPosition() {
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
        const collided = this.world.resolveCollision(test, 0.5, false);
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
    const steerInput = this.occupied ? -input.moveRight : 0;
    const handbrake = this.occupied ? input.handbrake : false;

    const maxFwd = 19.8;
    const maxRev = -7.5;
    const accelRate = 12.2;
    const brakeRate = 22.5;

    this.braking = false;
    this.reversing = this.speed < -0.2;

    if (handbrake) {
      this.braking = true;
      const dec = brakeRate * 1.15 * dt;
      if (Math.abs(this.speed) <= dec) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * dec;
    } else if (Math.abs(throttle) > 0.05) {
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
      const drag = this.occupied ? 3.8 : 7.5;
      if (Math.abs(this.speed) <= drag * dt) this.speed = 0;
      else this.speed -= Math.sign(this.speed) * drag * dt;
    }

    this.speed = Math.max(maxRev, Math.min(maxFwd, this.speed));

    const targetSteer = steerInput * 0.58;
    this.steerAngle += (targetSteer - this.steerAngle) * Math.min(1, dt * 8.5);

    if (Math.abs(this.speed) > 0.12) {
      const speedFactor = Math.min(1, Math.abs(this.speed) / 4.2);
      const highSpeedDamp = 1.0 - Math.min(0.45, Math.abs(this.speed) / 36);
      const turnRate = this.steerAngle * 2.55 * speedFactor * highSpeedDamp * Math.sign(this.speed);
      this.yaw += turnRate * dt;
    }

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

    const hit = this.world.resolveCollision(this.position, this.radius, true);
    if (hit) this.speed *= 0.42;

    this._alignToTerrain(Math.min(1, dt * 11), throttle, handbrake);

    this.wheelSpin += (this.speed * dt) / 0.45;
    for (const w of this.wheels) w.rotation.x = this.wheelSpin;
    for (const p of this.frontWheelPivots) p.rotation.y = this.steerAngle;
    if (this.steeringWheel) this.steeringWheel.rotation.z = -this.steerAngle * 2.6;

    this._syncLights();
    this._updateDustTrail(dt);
  }

  _alignToTerrain(lerpFactor, throttle = 0, handbrake = false) {
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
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
