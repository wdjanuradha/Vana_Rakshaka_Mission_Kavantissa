// Full 6-Step Guided Mission Director (Stages 1–3 Finale: Legacy of Kavantissa)
// Step 1: Collect Pistol & Ali-Wedi Gun at Beat Office Armory Rack
// Step 2: Board 4x4 Jeep & Drive past Kavantissa Wewa to Deep Jungle Trailhead
// Step 3: Dismount & Hike into Deep Jungle (Deter Elephant w/ Ali-Wedi, Rescue Snared Deer)
// Step 4: Chase, Disable (2 pistol hits w/ Aim-Assist) & Arrest all 3 Illegal Loggers
// Step 5: Load Cuffed Suspects into Jeep & Hand Over at Sri Lankan Police Checkpost
// Step 6 (Finale): Rush to Ancient Ruins, Shut Off Illegal Electric Fence & Save Kavantissa!

import * as THREE from 'three';

export class MissionDirector {
  constructor(scene, world, voice, hud, audio, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.voice = voice;
    this.hud = hud;
    this.audio = audio;
    this.cb = callbacks;

    this.lang = 'si';
    this.step = 0; // 1..6 active, 7 = Grand Victory Complete
    this.weaponsCollected = false;
    this.suspectsLoaded = false;
    this.missionStartMs = 0;
    this.elapsed = 0;

    this.elStepTag = document.getElementById('objective-step-tag');
    this.elObjDot = document.getElementById('obj-dot');
    this.elObjShort = document.getElementById('objective-short');
    this.elObjText = document.getElementById('objective-text');
    this.elObjDist = document.getElementById('objective-distance');
    this.elMissionPill = document.getElementById('mission-pill');
    this.elMissionExpanded = document.getElementById('mission-expanded');
    this.elCompleteModal = document.getElementById('mission-complete-modal');
    this.expandTimer = null;

    // Tap 1-line mission pill to expand full mission brief for 4s then auto-collapse!
    this.elMissionPill?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleExpandedBrief();
    });

    this._build3DWaypointBeacon();
  }

  toggleExpandedBrief() {
    if (!this.elMissionExpanded) return;
    const isHidden = this.elMissionExpanded.classList.contains('hidden');
    if (isHidden) {
      this.elMissionExpanded.classList.remove('hidden');
      clearTimeout(this.expandTimer);
      this.expandTimer = setTimeout(() => {
        this.elMissionExpanded?.classList.add('hidden');
      }, 4000);
    } else {
      clearTimeout(this.expandTimer);
      this.elMissionExpanded.classList.add('hidden');
    }
  }

  _build3DWaypointBeacon() {
    this.beaconGroup = new THREE.Group();

    const pillarGeo = new THREE.CylinderGeometry(0.55, 0.98, 44, 18, 1, true);
    pillarGeo.translate(0, 22, 0);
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
          float pulse = 0.65 + 0.35 * sin(uTime * 3.6 - vUv.y * 8.0);
          gl_FragColor = vec4(uColor, fadeTop * 0.36 * pulse);
        }
      `,
    });
    this.beaconGroup.add(new THREE.Mesh(pillarGeo, pillarMat));

    const ringGeo = new THREE.TorusGeometry(1.5, 0.09, 10, 28);
    ringGeo.rotateX(Math.PI / 2);
    this.ringMat = new THREE.MeshBasicMaterial({
      color: 0xffe07d,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.floatingRing = new THREE.Mesh(ringGeo, this.ringMat);
    this.floatingRing.position.y = 2.6;
    this.beaconGroup.add(this.floatingRing);

    const haloGeo = new THREE.RingGeometry(1.15, 1.9, 28);
    haloGeo.rotateX(-Math.PI / 2);
    this.haloMat = new THREE.MeshBasicMaterial({
      color: 0xf5c857,
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.groundHalo = new THREE.Mesh(haloGeo, this.haloMat);
    this.groundHalo.position.y = 0.14;
    this.beaconGroup.add(this.groundHalo);

    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  setLanguage(lang) {
    this.lang = lang;
    this._refreshObjectiveUI(0, true);
  }

  startCampaign() {
    this.step = 1;
    this.weaponsCollected = false;
    this.suspectsLoaded = false;
    this.missionStartMs = performance.now();
    this.world.setArmoryCollected(false);
    this.elCompleteModal.classList.add('hidden');
    this._refreshObjectiveUI(0, true);
    this.voice.say('step1_start', { interrupt: true });
  }

  getElapsedSeconds() {
    if (!this.missionStartMs) return 1;
    return Math.max(1, Math.round((performance.now() - this.missionStartMs) / 1000));
  }

  onWeaponsCollected() {
    if (this.weaponsCollected) return;
    this.weaponsCollected = true;
    this.world.setArmoryCollected(true);
    this.audio.playRewardChime();
    this.hud.addScore(100, this.lang === 'si' ? 'ආයුධ ලබාගත්තා!' : 'Weapons Equipped!');
    if (this.step === 1) {
      this.step = 2;
      this._refreshObjectiveUI(0, true);
      this.voice.say('step2_weapons', { interrupt: true });
    }
  }

  onBoardJeep(loggers, jeep) {
    if (this.step === 5 && loggers.areAllArrested() && !this.suspectsLoaded) {
      this.suspectsLoaded = true;
      loggers.boardSuspectsIntoJeep(jeep);
      this.audio.playRewardChime();
      this.voice.say('step5_police_drive', { interrupt: true });
      this._refreshObjectiveUI(3, true);
    }
  }

  canCollectArmory(playerPos, inJeep) {
    if (inJeep || this.weaponsCollected) return false;
    const a = this.world.missionPoints.armoryRack;
    return Math.hypot(playerPos.x - a.x, playerPos.z - a.z) <= 3.6;
  }

  canHandOverAtPolice(focusPos) {
    if (this.step !== 5 || !this.suspectsLoaded) return false;
    const pc = this.world.missionPoints.policeCheckpost;
    return Math.hypot(focusPos.x - pc.x, focusPos.z - pc.z) <= 13.5;
  }

  completePoliceHandover(loggers) {
    if (this.step !== 5 || !this.suspectsLoaded) return false;
    this.step = 6; // Launch Mission 3 Finale: Save Kavantissa!
    loggers.handOverToPolice();
    this.audio.playRewardChime();
    this.hud.addScore(400, this.lang === 'si' ? 'පොලිසියට භාරදීමේ ලකුණු!' : 'Police Handover!');
    this.voice.say('step5_handover_done', { interrupt: true });
    this.voice.say('step6_kavantissa_alert', { interrupt: false });
    this._refreshObjectiveUI(3, true);
    return true;
  }

  onKavantissaRescued(loggers, wildlife) {
    if (this.step === 7) return;
    this.step = 7;
    this._refreshObjectiveUI(3, false);
    this.voice.say('step6_kavantissa_saved', { interrupt: true });

    const timeSec = this.getElapsedSeconds();
    const rescuedCount =
      1 + // Kavantissa saved
      (wildlife.deer.state === 'rescued' ? 1 : 0) +
      (wildlife.elephant.state === 'deterred' ? 1 : 0);

    if (this.cb.onMissionVictory) {
      setTimeout(() => {
        this.cb.onMissionVictory({
          score: this.hud.score,
          rescuedCount,
          arrestedCount: loggers.getArrestedCount(),
          elephantDeterred: wildlife.elephant.state === 'deterred',
          deerRescued: wildlife.deer.state === 'rescued',
          timeSec,
        });
      }, 1500);
    }
  }

  getWaypointInfo(jeepPos, playerPos, inJeep, loggers, kavantissa) {
    if (this.step === 1) {
      return { pos: this.world.missionPoints.armoryRack, color: 'gold' };
    }
    if (this.step === 2) {
      return { pos: inJeep ? this.world.missionPoints.trailhead : jeepPos, color: 'gold' };
    }
    if (this.step === 3) {
      return { pos: this.world.missionPoints.loggingCamp, color: 'red' };
    }
    if (this.step === 4) {
      const targetLogger = loggers.getNearestActiveLogger(playerPos);
      if (targetLogger) return { pos: targetLogger.root.position, color: 'red' };
      return { pos: this.world.missionPoints.loggingCamp, color: 'red' };
    }
    if (this.step === 5) {
      if (!this.suspectsLoaded) return { pos: jeepPos, color: 'gold' };
      return { pos: this.world.missionPoints.policeCheckpost, color: 'police' };
    }
    if (this.step === 6 && kavantissa) {
      return kavantissa.fenceActive
        ? { pos: kavantissa.switchPos, color: 'red' }
        : { pos: kavantissa.tuskerPos, color: 'gold' };
    }
    return { pos: null, color: 'gold' };
  }

  _refreshObjectiveUI(arrestedCount = 0, fenceActive = true) {
    const si = this.lang === 'si';
    this.elObjDot?.classList.remove('danger', 'police');

    let tag = '';
    let shortText = '';
    let text = '';

    if (this.step === 1) {
      tag = si ? 'පියවර 1/6' : 'STEP 1/6';
      shortText = si ? 'ආයුධ ගන්න' : 'Get Weapons';
      text = si
        ? 'බීට්ටු කාර්යාලයෙන් පිස්ටලයයි අලි වෙඩි තුවක්කුවයි ගන්න (E)'
        : 'Collect Service Pistol & Ali-Wedi Gun at Beat Office Armory (E)';
    } else if (this.step === 2) {
      tag = si ? 'පියවර 2/6' : 'STEP 2/6';
      shortText = si ? 'කැලෑවට යන්න' : 'Drive to Jungle';
      text = si
        ? '4x4 ජීප් එකට නැගලා වැව් පාරෙන් ඝන කැලෑ පිවිසුමට යන්න'
        : 'Board 4x4 Jeep & drive past the Wewa to Deep Jungle Trailhead';
    } else if (this.step === 3) {
      tag = si ? 'පියවර 3/6' : 'STEP 3/6';
      shortText = si ? 'පයින් ඇතුළට' : 'Jungle Recon';
      text = si
        ? 'පයින් ඝන කැලෑවට යන්න — අලියා පන්නලා මුවා බේරගෙන ගස් කපන සද්දේ පස්සේ යන්න'
        : 'Hike into Deep Jungle — deter Elephant (Ali-Wedi), rescue Deer & track chainsaw';
      this.elObjDot?.classList.add('danger');
    } else if (this.step === 4) {
      tag = si ? `පියවර 4/6 (${arrestedCount}/3)` : `STEP 4/6 (${arrestedCount}/3)`;
      shortText = si ? `ජාවාරම්කරුවන් (${arrestedCount}/3)` : `Loggers (${arrestedCount}/3)`;
      text = si
        ? `ජාවාරම්කරුවන් 3 දෙනාට පිස්ටලයෙන් වෙඩි තියලා අත්අඩංගුවට ගන්න (${arrestedCount}/3)`
        : `Stop fleeing loggers with Pistol (2 hits) & arrest all 3 (${arrestedCount}/3)`;
      this.elObjDot?.classList.add('danger');
    } else if (this.step === 5) {
      tag = si ? 'පියවර 5/6' : 'STEP 5/6';
      if (!this.suspectsLoaded) {
        shortText = si ? 'ජීප් එකට නංවන්න' : 'Load Jeep';
        text = si
          ? '4x4 ජීප් එක ළඟට ගිහින් සැකකරුවන් නංවාගන්න (E)'
          : 'Return to 4x4 Jeep to load arrested suspects (E)';
      } else {
        shortText = si ? 'පොලිසියට යන්න' : 'Police Checkpost';
        text = si
          ? 'ජීප් එක පොලිස් මුරපොළට අරන් ගිහින් සැකකරුවන් භාර දෙන්න (E)'
          : 'Drive Jeep to Police Checkpost & hand over suspects (E)';
        this.elObjDot?.classList.add('police');
      }
    } else if (this.step === 6) {
      tag = si ? 'අවසන් මෙහෙයුම 6/6' : 'FINALE 6/6';
      if (fenceActive) {
        shortText = si ? 'විදුලි වැට ඕෆ්' : 'Cut Fence';
        text = si
          ? 'පුරාණ නටබුන් ළඟ හොර විදුලි වැටේ ස්විචය විසන්ධි කරන්න (E)'
          : 'Rush to Ancient Ruins & shut off the Illegal Electric Fence switch (E)';
        this.elObjDot?.classList.add('danger');
      } else {
        shortText = si ? 'කාවන්තිස්ස බේරන්න' : 'Save Kavantissa';
        text = si
          ? 'තුවාල වූ කාවන්තිස්ස දළ ඇතා ළඟට ගොස් ප්‍රතිකාර කර බේරාගන්න (E)'
          : 'Approach injured Tusker Kavantissa & administer field treatment (E)';
      }
    } else {
      tag = si ? '🏆 ජයග්‍රහණය' : '🏆 VICTORY';
      shortText = si ? 'නිදහස් මුර සංචාරය' : 'Free Patrol';
      text = si
        ? 'කාවන්තිස්ස උපහාර මෙහෙයුම සම්පූර්ණයි! නිදහසේ ගවේෂණය කරන්න'
        : 'Legacy of Kavantissa Complete! Explore the sanctuary freely';
    }

    if (this.elStepTag) this.elStepTag.textContent = tag;
    if (this.elObjShort) this.elObjShort.textContent = shortText;
    if (this.elObjText) this.elObjText.textContent = text;
  }

  update(dt, { focusPos, playerPos, jeepPos, inJeep, loggers, kavantissa }) {
    this.elapsed += dt;
    this.pillarUniforms.uTime.value = this.elapsed;

    if (this.step === 2) {
      const th = this.world.missionPoints.trailhead;
      if (Math.hypot(focusPos.x - th.x, focusPos.z - th.z) <= 16.5) {
        this.step = 3;
        this._refreshObjectiveUI(0, true);
        this.voice.say('step3_trailhead', { interrupt: true });
      }
    } else if (this.step === 3) {
      if (loggers.spotted) {
        this.step = 4;
        this._refreshObjectiveUI(loggers.getArrestedCount(), true);
      }
    } else if (this.step === 4) {
      this._refreshObjectiveUI(loggers.getArrestedCount(), true);
      if (loggers.areAllArrested()) {
        this.step = 5;
        this._refreshObjectiveUI(3, true);
      }
    } else if (this.step === 6 && kavantissa) {
      this._refreshObjectiveUI(3, kavantissa.fenceActive);
    }

    const wpInfo = this.getWaypointInfo(jeepPos, playerPos, inJeep, loggers, kavantissa);
    if (wpInfo.pos) {
      this.beaconGroup.visible = true;
      const wy = this.world.getHeightAt(wpInfo.pos.x, wpInfo.pos.z);
      this.beaconGroup.position.set(wpInfo.pos.x, wy, wpInfo.pos.z);

      let hex = 0xf5c857;
      if (wpInfo.color === 'red') hex = 0xff453a;
      else if (wpInfo.color === 'police') hex = Math.sin(this.elapsed * 8.5) > 0 ? 0x2b95ff : 0xff3830;

      this.pillarUniforms.uColor.value.setHex(hex);
      this.ringMat.color.setHex(hex);
      this.haloMat.color.setHex(hex);

      this.floatingRing.position.y = 2.5 + Math.sin(this.elapsed * 2.9) * 0.42;
      this.floatingRing.rotation.z = this.elapsed * 1.15;
      const s = 0.88 + 0.24 * Math.sin(this.elapsed * 3.8);
      this.groundHalo.scale.set(s, s, 1);

      const distMeters = Math.round(Math.hypot(wpInfo.pos.x - focusPos.x, wpInfo.pos.z - focusPos.z));
      if (this.elObjDist) {
        this.elObjDist.textContent = `${distMeters}m`;
        this.elObjDist.classList.remove('hidden');
      }
    } else {
      this.beaconGroup.visible = false;
      if (this.elObjDist) this.elObjDist.classList.add('hidden');
    }

    return wpInfo;
  }
}
