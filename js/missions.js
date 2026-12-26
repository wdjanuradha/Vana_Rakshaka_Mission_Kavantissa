// Stage 1 Guided Patrol Flow & 3D World GPS Waypoint Beacon
// Guides the player cleanly from Forest Beat Office -> 4x4 Jeep -> Deep Jungle Trailhead ->
// On-Foot Wewa Viewpoint Overlook -> Elephant Footprints Inspection -> Stage 1 Complete!

import * as THREE from 'three';

export class MissionDirector {
  constructor(scene, world, voiceSystem, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.voice = voiceSystem;
    this.cb = callbacks;

    this.lang = 'en';
    this.step = 0; // 1..4 active, 5 = complete (free patrol)
    this.nearInspectTarget = false;
    this.elapsed = 0;

    this.elStepTag = document.getElementById('objective-step-tag');
    this.elObjText = document.getElementById('objective-text');
    this.elObjDist = document.getElementById('objective-distance');
    this.elCompleteModal = document.getElementById('mission-complete-modal');

    this._build3DWaypointBeacon();
  }

  _build3DWaypointBeacon() {
    this.beaconGroup = new THREE.Group();

    // Translucent pulsing golden vertical light pillar with smooth vertical fade shader
    const pillarGeo = new THREE.CylinderGeometry(0.55, 0.95, 36, 18, 1, true);
    pillarGeo.translate(0, 18, 0);
    this.pillarUniforms = {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xf5c857) },
    };
    const pillarMat = new THREE.ShaderMaterial({
      uniforms: this.pillarUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float fadeTop = pow(1.0 - vUv.y, 1.75);
          float pulse = 0.65 + 0.35 * sin(uTime * 3.4 - vUv.y * 8.0);
          float alpha = fadeTop * 0.34 * pulse;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    this.beaconGroup.add(pillar);

    // Floating rotating golden GPS ring
    const ringGeo = new THREE.TorusGeometry(1.45, 0.085, 10, 28);
    ringGeo.rotateX(Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe07d,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.floatingRing = new THREE.Mesh(ringGeo, ringMat);
    this.floatingRing.position.y = 2.6;
    this.beaconGroup.add(this.floatingRing);

    // Ground target halo disc
    const haloGeo = new THREE.RingGeometry(1.1, 1.85, 28);
    haloGeo.rotateX(-Math.PI / 2);
    this.groundHalo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf5c857,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.groundHalo.position.y = 0.14;
    this.beaconGroup.add(this.groundHalo);

    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  setLanguage(lang) {
    this.lang = lang;
    this._refreshObjectiveUI();
  }

  startStage1() {
    this.step = 1;
    this.nearInspectTarget = false;
    this.elCompleteModal.classList.add('hidden');
    this._refreshObjectiveUI();

    // Step 1 Opening Radio Briefing from DWC HQ Control
    this.voice.transmit(
      {
        id: 'step1',
        speaker: 'hq',
        en: 'Alpha-One, this is DWC HQ Control. Welcome to Kavantissa Sanctuary. Board your 4x4 Wildlife Patrol Jeep parked outside the Beat Office to begin sector recon.',
        si: 'ඇල්ෆා-වන්, මේ වනජීවී මූලස්ථාන පාලන මැදිරිය. කාවන්තිස්ස අභයභූමියට සාදරයෙන් පිළිගනිමු. බීට් කාර්යාලය ඉදිරිපිට ඇති 4x4 මුර ජීප් රථයට නැග මුර සංචාරය අරඹන්න.',
        durationMs: 6200,
      },
      { interrupt: true }
    );
  }

  getActiveWaypoint(jeepPos) {
    if (this.step === 1) return jeepPos;
    if (this.step === 2) return this.world.missionPoints.trailhead;
    if (this.step === 3) return this.world.missionPoints.overlook;
    if (this.step === 4) return this.world.missionPoints.footprints;
    return null;
  }

  onBoardJeep() {
    if (this.step === 1) {
      this.step = 2;
      this._refreshObjectiveUI();
      this.voice.transmit(
        {
          id: 'step2',
          speaker: 'officer',
          en: 'Copy HQ, inside the 4x4 Patrol Jeep now. Heading east along the red-earth trail toward the Deep Jungle Trailhead.',
          si: 'පැහැදිලියි මූලස්ථානය, මම දැන් 4x4 ජීප් රථයේ සිටිමි. රතු පස් මාවත ඔස්සේ ඝන වන පිවිසුම වෙත ගමන් අරඹනවා.',
          durationMs: 5400,
        },
        { interrupt: true }
      );
    }
  }

  onDismountJeep() {
    if (this.step === 3 && this.cb.onToast) {
      this.cb.onToast(
        this.lang === 'si'
          ? '🥾 ඝන වන මාවත දිගේ වැව් නිරීක්ෂණ ස්ථානය වෙත පයින් යන්න'
          : '🥾 Follow the narrow jungle footpath to the Wewa Overlook'
      );
    }
  }

  canInspectTarget() {
    return this.step === 4 && this.nearInspectTarget;
  }

  triggerInspectAction() {
    if (!this.canInspectTarget()) return false;
    this.step = 5;
    this.nearInspectTarget = false;
    this.beaconGroup.visible = false;
    this._refreshObjectiveUI();

    // Officer reports fresh elephant tracks -> HQ confirms Stage 1 Complete!
    this.voice.transmit(
      {
        id: 'step4_officer',
        speaker: 'officer',
        en: 'HQ Control, I am at the Wewa Overlook. Confirmed fresh elephant tracks heading into the marshland — looks like a herd with a young calf passed recently.',
        si: 'මූලස්ථානය, මම වැව් නිරීක්ෂණ ස්ථානයේ සිටිමි. අලුත් වන අලි පා සටහන් හමු වුණා — අලි පැටවෙකු සමඟ රංචුවක් මෑතකදී මෙතැනින් ගමන් කර තිබෙනවා.',
        durationMs: 6200,
      },
      { interrupt: true }
    );

    this.voice.transmit({
      id: 'step4_hq',
      speaker: 'hq',
      en: 'Excellent recon, Alpha-One! Coordinates logged. Stage 1 patrol check complete — stand by for Rescue Operations.',
      si: 'විශිෂ්ටයි ඇල්ෆා-වන්! දත්ත සටහන් කරගත්තා. පළමු අදියරේ මුර සංචාරය සාර්ථකව අවසන් — ගලවා ගැනීමේ මෙහෙයුම් සඳහා සූදානම් වන්න.',
      durationMs: 5500,
    });

    setTimeout(() => {
      if (this.step === 5) {
        this.elCompleteModal.classList.remove('hidden');
      }
    }, 1100);
    return true;
  }

  _refreshObjectiveUI() {
    const texts = {
      1: {
        tag: 'STEP 1/4',
        en: 'Walk to the 4x4 Patrol Jeep & press E to board',
        si: '4x4 මුර ජීප් රථය අසලට ගොස් නගින්න (E)',
      },
      2: {
        tag: 'STEP 2/4',
        en: 'Drive along the red-earth trail to Deep Jungle Trailhead',
        si: 'රතු පස් මාවත ඔස්සේ ඝන වන පිවිසුම වෙත රිය පදවන්න',
      },
      3: {
        tag: 'STEP 3/4',
        en: 'Park & dismount (E) — hike on foot to Wewa Viewpoint Overlook',
        si: 'ජීප් රථයෙන් බැස (E) පයින් වැව් නිරීක්ෂණ ස්ථානය වෙත යන්න',
      },
      4: {
        tag: 'STEP 4/4',
        en: 'Inspect the fresh Elephant Footprints at the Wewa shore (E)',
        si: 'වැව් ඉවුරේ ඇති අලුත් අලි පා සටහන් පරීක්ෂා කරන්න (E)',
      },
      5: {
        tag: 'FREE PATROL',
        en: 'Stage 1 Complete · Explore Kavantissa Sanctuary freely',
        si: 'පළමු අදියර අවසන් · කාවන්තිස්ස අභයභූමිය නිදහසේ ගවේෂණය කරන්න',
      },
    };

    const info = texts[this.step] || texts[5];
    if (this.elStepTag) this.elStepTag.textContent = info.tag;
    if (this.elObjText) this.elObjText.textContent = this.lang === 'si' ? info.si : info.en;
  }

  update(dt, { focusPos, playerPos, jeepPos, inJeep }) {
    this.elapsed += dt;
    this.pillarUniforms.uTime.value = this.elapsed;

    // Step progression triggers
    if (this.step === 2) {
      const d = Math.hypot(
        focusPos.x - this.world.missionPoints.trailhead.x,
        focusPos.z - this.world.missionPoints.trailhead.z
      );
      if (d <= 15) {
        this.step = 3;
        this._refreshObjectiveUI();
        this.voice.transmit(
          {
            id: 'step3',
            speaker: 'hq',
            en: 'You have reached the Deep Jungle Barrier. The trail ahead is too thick for the 4x4. Park and dismount with E, then hike on foot to the Wewa Viewpoint Overlook.',
            si: 'ඔබ ඝන වන පිවිසුම වෙත පැමිණ ඇත. ඉදිරි මාවත ජීප් රථයට පටු වැඩියි. ජීප් රථය නවතා E ඔබා බැස පයින් වැව් නිරීක්ෂණ ස්ථානය වෙත යන්න.',
            durationMs: 6500,
          },
          { interrupt: true }
        );
      }
    } else if (this.step === 3) {
      const d = Math.hypot(
        playerPos.x - this.world.missionPoints.overlook.x,
        playerPos.z - this.world.missionPoints.overlook.z
      );
      if (!inJeep && d <= 9.5) {
        this.step = 4;
        this._refreshObjectiveUI();
        this.voice.transmit(
          {
            id: 'step4_arrive',
            speaker: 'officer',
            en: 'Wait — look down by the shoreline mud! Fresh elephant footprints right near the Wewa Overlook. Let me inspect them closely.',
            si: 'මඳක් බලන්න — වැව් ඉවුරේ මඩේ අලුත් වන අලි පා සටහන් තියෙනවා! ළඟට ගොස් පරීක්ෂා කර බලමු.',
            durationMs: 5200,
          },
          { interrupt: true }
        );
      }
    } else if (this.step === 4) {
      const d = Math.hypot(
        playerPos.x - this.world.missionPoints.footprints.x,
        playerPos.z - this.world.missionPoints.footprints.z
      );
      this.nearInspectTarget = !inJeep && d <= 5.2;
    } else {
      this.nearInspectTarget = false;
    }

    // Update 3D World GPS Waypoint Beacon position & animations
    const wp = this.getActiveWaypoint(jeepPos);
    if (wp) {
      this.beaconGroup.visible = true;
      const wy = this.world.getHeightAt(wp.x, wp.z);
      this.beaconGroup.position.set(wp.x, wy, wp.z);

      this.floatingRing.position.y = 2.4 + Math.sin(this.elapsed * 2.8) * 0.42;
      this.floatingRing.rotation.z = this.elapsed * 1.1;

      const s = 0.88 + 0.24 * Math.sin(this.elapsed * 3.8);
      this.groundHalo.scale.set(s, s, 1);

      const distMeters = Math.round(Math.hypot(wp.x - focusPos.x, wp.z - focusPos.z));
      if (this.elObjDist) {
        this.elObjDist.textContent = `${distMeters}m`;
        this.elObjDist.classList.remove('hidden');
      }
    } else {
      this.beaconGroup.visible = false;
      if (this.elObjDist) this.elObjDist.classList.add('hidden');
    }
  }
}
