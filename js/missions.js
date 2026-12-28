// Director's Cut v2.0 — Unified 5-Mission Continuous Campaign Director
// Supports Auto-Save + Mission Select (Missions 1..5), 3D pulsing Waypoint Beacon,
// 1-line collapsible Mission Pill, dynamic BGM mood & weather triggers, and Cutscenes 1..6.

import * as THREE from 'three';

const SAVE_KEY = 'vr_campaign_save_v2';

export class MissionDirector {
  constructor(scene, world, voice, hud, audio, music, cutscenes, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.voice = voice;
    this.hud = hud;
    this.audio = audio;
    this.music = music;
    this.cutscenes = cutscenes;
    this.cb = callbacks;

    this.lang = 'si';
    this.mission = 1; // 1..5 active, 6 = Victory Complete
    this.stage = 'm1_armory';
    this.weaponsCollected = false;
    this.suspectsLoaded = false;
    this.farmerCutsceneDone = false;
    this.kavantissaFoundTriggered = false;
    this.missionStartMs = 0;
    this.elapsed = 0;

    this.unlockedMission = this._loadUnlockedMission();

    this.elStepTag = document.getElementById('objective-step-tag');
    this.elObjDot = document.getElementById('obj-dot');
    this.elObjShort = document.getElementById('objective-short');
    this.elObjText = document.getElementById('objective-text');
    this.elObjDist = document.getElementById('objective-distance');
    this.elMissionPill = document.getElementById('mission-pill');
    this.elMissionExpanded = document.getElementById('mission-expanded');
    this.elCompleteModal = document.getElementById('mission-complete-modal');
    this.expandTimer = null;

    this.elMissionPill?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.toggleExpandedBrief();
    });

    this._build3DWaypointBeacon();
  }

  _loadUnlockedMission() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}');
      return Math.max(1, Math.min(5, Number(saved.unlockedMission) || 1));
    } catch {
      return 1;
    }
  }

  _saveProgress(missionNum) {
    this.unlockedMission = Math.max(this.unlockedMission, Math.min(5, missionNum));
    try {
      localStorage.setItem(
        SAVE_KEY,
        JSON.stringify({
          unlockedMission: this.unlockedMission,
          lastMission: Math.min(5, missionNum),
          updatedAt: Date.now(),
        })
      );
    } catch {
      // Ignore storage restrictions
    }
    this.cb.onMissionProgressChanged?.(this.mission, this.unlockedMission);
  }

  toggleExpandedBrief() {
    if (!this.elMissionExpanded) return;
    const isHidden = this.elMissionExpanded.classList.contains('hidden');
    if (isHidden) {
      this.elMissionExpanded.classList.remove('hidden');
      clearTimeout(this.expandTimer);
      this.expandTimer = setTimeout(() => {
        this.elMissionExpanded?.classList.add('hidden');
      }, 4500);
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
    this._refreshObjectiveUI();
  }

  getElapsedSeconds() {
    if (!this.missionStartMs) return 1;
    return Math.max(1, Math.round((performance.now() - this.missionStartMs) / 1000));
  }

  // Launch fresh campaign from Mission 1 with Cutscene 1 Briefing!
  startCampaign() {
    this.mission = 1;
    this.stage = 'm1_armory';
    this.weaponsCollected = false;
    this.suspectsLoaded = false;
    this.farmerCutsceneDone = false;
    this.kavantissaFoundTriggered = false;
    this.missionStartMs = performance.now();

    this.world.setStormMode(false);
    this.world.setSunriseMode(false);
    this.world.setDayNight(false);
    this.world.setArmoryCollected(false);
    this.music?.setMood('EXPLORE');
    this.elCompleteModal?.classList.add('hidden');
    this._saveProgress(1);
    this._refreshObjectiveUI();

    // Cutscene 1: Beat Office Morning Briefing with Senior Wildlife Officer!
    this.cutscenes?.play('briefing');
  }

  // Jump directly into any Mission 1..5 from the Mission Select Drawer!
  jumpToMission(missionNum, { player, jeep, weapons, wildlife, loggers, poachers, kavantissa, exitJeepFn }) {
    const m = Math.max(1, Math.min(5, Number(missionNum) || 1));
    this.cutscenes?.skip();
    this.voice.clearQueue();
    if (exitJeepFn) exitJeepFn(true);

    this.missionStartMs = this.missionStartMs || performance.now();
    this.elCompleteModal?.classList.add('hidden');
    this.mission = m;
    this.weaponsCollected = m >= 2;
    this.suspectsLoaded = false;
    this.farmerCutsceneDone = m >= 3;
    this.kavantissaFoundTriggered = false;

    this.world.setArmoryCollected(this.weaponsCollected);
    if (this.weaponsCollected) weapons.unlockArmoryWeapons();
    else weapons.reset();

    wildlife.reset();
    loggers.reset();
    poachers.reset();
    kavantissa.reset();

    const placePair = (px, pz, jx, jz, yaw = 0) => {
      player.position.set(px, this.world.getHeightAt(px, pz), pz);
      player.yaw = yaw;
      jeep.position.set(jx, this.world.getHeightAt(jx, jz), jz);
      jeep.yaw = yaw;
      jeep.speed = 0;
    };

    if (m === 1) {
      this.world.setStormMode(false);
      this.world.setSunriseMode(false);
      this.world.setDayNight(false);
      this.music?.setMood('EXPLORE');
      player.resetToBeatOffice();
      jeep.resetToBeatOffice();
      this.stage = 'm1_armory';
      this._refreshObjectiveUI();
      this.cutscenes?.play('briefing');
    } else if (m === 2) {
      this.world.setStormMode(false);
      this.world.setSunriseMode(false);
      this.world.setDayNight(false);
      this.music?.setMood('EXPLORE');
      wildlife.elephant.state = 'deterred';
      wildlife.elephant.group.visible = false;
      placePair(96, -42, 99, -38, Math.PI * 0.9);
      this.stage = 'm2_farmer';
      this._refreshObjectiveUI();
    } else if (m === 3) {
      this.world.setStormMode(false);
      this.world.setSunriseMode(false);
      this.world.setDayNight(false);
      this.music?.setMood('ACTION');
      wildlife.elephant.state = 'deterred';
      wildlife.elephant.group.visible = false;
      wildlife.deer.state = 'rescued';
      wildlife.deer.group.visible = false;
      placePair(68, -90, 74, -84, -Math.PI * 0.72);
      this.stage = 'm3_loggers';
      this._refreshObjectiveUI();
      this.voice.say('m3_loggers_hq', { interrupt: true });
    } else if (m === 4) {
      this.world.setSunriseMode(false);
      this.world.setStormMode(true);
      this.music?.setMood('ACTION');
      poachers.setActive(true);
      placePair(-10, -76, -6, -74, -Math.PI * 0.65);
      jeep.setHeadlights(true);
      player.setTorch(true);
      this.stage = 'm4_raid';
      this._refreshObjectiveUI();
      this.audio.playDistantGunshot();
      this.voice.say('m4_poachers_hq', { interrupt: true });
    } else if (m === 5) {
      this.world.setSunriseMode(false);
      this.world.setStormMode(true);
      this.music?.setMood('EMOTIONAL');
      poachers.setActive(true);
      poachers.rifleConfiscated = true;
      for (const p of poachers.poachers) {
        p.state = 'arrested';
        p.root.visible = false;
      }
      kavantissa.setBloodTrailVisible(true);
      placePair(-26, -88, -30, -86, Math.PI * 0.35);
      player.setTorch(true);
      this.stage = 'm5_track';
      this._refreshObjectiveUI();
      this.voice.say('m5_kavantissa_hq', { interrupt: true });
    }

    this._saveProgress(m);
  }

  onWeaponsCollected() {
    if (this.weaponsCollected) return;
    this.weaponsCollected = true;
    this.world.setArmoryCollected(true);
    this.audio.playRewardChime();
    this.hud.addScore(100, this.lang === 'si' ? 'ආයුධ ලබාගත්තා!' : 'Weapons Equipped!');
    if (this.stage === 'm1_armory') {
      this.stage = 'm1_elephant';
      this._refreshObjectiveUI();
      this.voice.say('m1_weapons', { interrupt: true });
    }
  }

  onBoardJeep(loggers, jeep) {
    if (this.stage === 'm3_load_jeep' && loggers.areAllArrested() && !this.suspectsLoaded) {
      this.suspectsLoaded = true;
      loggers.boardSuspectsIntoJeep(jeep);
      this.stage = 'm3_police';
      this.audio.playRewardChime();
      this._refreshObjectiveUI();
    }
  }

  canCollectArmory(playerPos, inJeep) {
    if (inJeep || this.weaponsCollected) return false;
    const a = this.world.missionPoints.armoryRack;
    return Math.hypot(playerPos.x - a.x, playerPos.z - a.z) <= 3.8;
  }

  canTalkToFarmer(focusPos) {
    if (this.stage !== 'm2_farmer' || this.farmerCutsceneDone) return false;
    const h = this.world.missionPoints.villageWatchhut;
    return Math.hypot(focusPos.x - h.x, focusPos.z - h.z) <= 10.5;
  }

  triggerFarmerTipoff() {
    if (this.farmerCutsceneDone) return false;
    this.farmerCutsceneDone = true;
    this.audio.playRewardChime();
    this.hud.addScore(100, this.lang === 'si' ? 'ගැමි ඔත්තුව ලැබුණා!' : 'Village Tip-off Received!');
    this.cutscenes?.play('farmer', () => {
      this.stage = 'm2_deer';
      this._refreshObjectiveUI();
    });
    return true;
  }

  canHandOverAtPolice(focusPos) {
    if (this.stage !== 'm3_police' || !this.suspectsLoaded) return false;
    const pc = this.world.missionPoints.policeCheckpost;
    return Math.hypot(focusPos.x - pc.x, focusPos.z - pc.z) <= 14.5;
  }

  completePoliceHandover(loggers, poachers, jeep, player) {
    if (this.stage !== 'm3_police' || !this.suspectsLoaded) return false;
    loggers.handOverToPolice();
    this.audio.playRewardChime();
    this.hud.addScore(400, this.lang === 'si' ? 'පොලිසියට භාරදීමේ ලකුණු!' : 'Police Handover!');

    // Cutscene 3: Police Checkpost Handover -> transitions straight into Mission 4 Stormy Night Raid!
    this.cutscenes?.play('police', () => {
      this.mission = 4;
      this.stage = 'm4_raid';
      this._saveProgress(4);
      this.world.setStormMode(true);
      this.music?.setMood('ACTION');
      poachers.setActive(true);
      jeep?.setHeadlights(true);
      if (player && !player.inJeep) player.setTorch(true);
      this.audio.playDistantGunshot();
      this.voice.say('m4_poachers_hq', { interrupt: true });
      this._refreshObjectiveUI();
    });
    return true;
  }

  onPoacherRifleConfiscated(kavantissa) {
    if (this.stage !== 'm4_raid') return;
    this.mission = 5;
    this.stage = 'm5_track';
    this._saveProgress(5);
    this.music?.setMood('EMOTIONAL');
    kavantissa.setBloodTrailVisible(true);
    this.voice.say('m4_camp_cleared', { interrupt: true });
    this.voice.say('m5_kavantissa_hq', { interrupt: false });
    this._refreshObjectiveUI();
  }

  onKavantissaTreatmentComplete(loggers, poachers, wildlife) {
    if (this.stage === 'complete') return;
    this.stage = 'complete';
    this.mission = 6;
    this._refreshObjectiveUI();

    // Cutscene 6: Breathtaking Golden Sunrise Release over the lotus-filled Wewa!
    this.cutscenes?.play('sunrise_release', () => {
      const timeSec = this.getElapsedSeconds();
      const rescuedCount =
        1 +
        (wildlife.deer.state === 'rescued' ? 1 : 0) +
        (wildlife.elephant.state === 'deterred' ? 1 : 0);

      if (this.cb.onMissionVictory) {
        this.cb.onMissionVictory({
          score: this.hud.score,
          rescuedCount,
          arrestedCount: loggers.getArrestedCount() + poachers.getArrestedCount(),
          elephantDeterred: wildlife.elephant.state === 'deterred',
          deerRescued: wildlife.deer.state === 'rescued',
          timeSec,
        });
      }
    });
  }

  getWaypointInfo(jeepPos, playerPos, inJeep, loggers, poachers, kavantissa) {
    if (this.stage === 'm1_armory') return { pos: this.world.missionPoints.armoryRack, color: 'gold' };
    if (this.stage === 'm1_elephant') return { pos: this.world.missionPoints.elephantSpot, color: 'gold' };
    if (this.stage === 'm2_farmer') return { pos: this.world.missionPoints.villageWatchhut, color: 'gold' };
    if (this.stage === 'm2_deer') return { pos: this.world.missionPoints.deerSpot, color: 'gold' };
    if (this.stage === 'm3_loggers') {
      const target = loggers.getNearestActiveLogger(playerPos);
      return { pos: target ? target.root.position : this.world.missionPoints.loggingCamp, color: 'red' };
    }
    if (this.stage === 'm3_load_jeep') return { pos: jeepPos, color: 'gold' };
    if (this.stage === 'm3_police') return { pos: this.world.missionPoints.policeCheckpost, color: 'police' };
    if (this.stage === 'm4_raid') {
      if (poachers.areBothArrested() && !poachers.rifleConfiscated) {
        return { pos: poachers.rifleWorldPos, color: 'gold' };
      }
      const pTarget = poachers.getNearestActivePoacher(playerPos);
      return { pos: pTarget ? pTarget.root.position : this.world.missionPoints.poacherCamp, color: 'red' };
    }
    if (this.stage === 'm5_track' || this.stage === 'm5_treat') {
      return { pos: kavantissa.tuskerRoot.position, color: this.stage === 'm5_track' ? 'red' : 'gold' };
    }
    return { pos: null, color: 'gold' };
  }

  _refreshObjectiveUI(loggersCount = 0, poachersCount = 0, treatStep = 0) {
    const si = this.lang === 'si';
    this.elObjDot?.classList.remove('danger', 'police');

    let tag = '';
    let shortText = '';
    let text = '';

    if (this.stage === 'm1_armory') {
      tag = si ? 'මෙහෙයුම 1/5' : 'MISSION 1/5';
      shortText = si ? 'ආයුධ ගන්න' : 'Get Armory Gear';
      text = si
        ? 'බීට්ටු කාර්යාලයෙන් පිස්ටලයයි අලි වෙඩි තුවක්කුවයි ගන්න (E)'
        : 'Collect Service Pistol & Ali-Wedi Gun at Beat Office Armory (E)';
    } else if (this.stage === 'm1_elephant') {
      tag = si ? 'මෙහෙයුම 1/5' : 'MISSION 1/5';
      shortText = si ? 'වැව් මුර සංචාරය' : 'Wewa Patrol';
      text = si
        ? 'ජීප් එකෙන් වැව් පාරේ ගිහින් පාර අවහිර කරන අලියා අලි වෙඩි තුවක්කුවෙන් පන්නන්න'
        : 'Patrol the Wewa road by Jeep & safely deter the lone wild elephant using the Ali-Wedi gun';
    } else if (this.stage === 'm2_farmer') {
      tag = si ? 'මෙහෙයුම 2/5' : 'MISSION 2/5';
      shortText = si ? 'ගැමි පැලට යන්න' : 'Chena Watchhut';
      text = si
        ? 'උතුරු මායිමේ ගැමි හේන් පැලට ගොස් ගොවි මාමා හමුවන්න (E)'
        : 'Drive to the northern Chena Watchhut & speak with the Village Farmer (E)';
    } else if (this.stage === 'm2_deer') {
      tag = si ? 'මෙහෙයුම 2/5' : 'MISSION 2/5';
      shortText = si ? 'මුවා බේරාගන්න' : 'Free Snared Deer';
      text = si
        ? 'ඝන කැලෑවට පයින් ගොස් කම්බි මඳුවකට අහුවුණු තිත් මුවා බේරාගන්න (E)'
        : 'Hike into the Deep Jungle & rescue the Spotted Deer caught in an illegal wire snare (E)';
    } else if (this.stage === 'm3_loggers') {
      tag = si ? `මෙහෙයුම 3/5 (${loggersCount}/3)` : `MISSION 3/5 (${loggersCount}/3)`;
      shortText = si ? `දැව ජාවාරම් (${loggersCount}/3)` : `Loggers (${loggersCount}/3)`;
      text = si
        ? `කියත් සද්දේ පස්සේ ගිහින් හොර දැව ජාවාරම්කරුවන් 3 දෙනාම අත්අඩංගුවට ගන්න (${loggersCount}/3)`
        : `Track the chainsaw, stop & arrest all 3 fleeing illegal loggers (${loggersCount}/3)`;
      this.elObjDot?.classList.add('danger');
    } else if (this.stage === 'm3_load_jeep') {
      tag = si ? 'මෙහෙයුම 3/5' : 'MISSION 3/5';
      shortText = si ? 'ජීප් එකට නංවන්න' : 'Load Suspects';
      text = si
        ? '4x4 ජීප් රථයට ගොස් අත්අඩංගුවට ගත් ජාවාරම්කරුවන් නංවාගන්න (E)'
        : 'Board the 4x4 Jeep to load arrested loggers for transport (E)';
    } else if (this.stage === 'm3_police') {
      tag = si ? 'මෙහෙයුම 3/5' : 'MISSION 3/5';
      shortText = si ? 'පොලිස් මුරපොළ' : 'Police Handover';
      text = si
        ? 'ජීප් එක පොලිස් මුරපොළට අරන් ගොස් සැකකරුවන් භාර දෙන්න (E)'
        : 'Drive Jeep to the Police Checkpost & hand over the suspects (E)';
      this.elObjDot?.classList.add('police');
    } else if (this.stage === 'm4_raid') {
      tag = si ? `මෙහෙයුම 4/5 (${poachersCount}/2)` : `MISSION 4/5 (${poachersCount}/2)`;
      shortText =
        poachersCount < 2
          ? si ? `දඩයක්කරුවන් (${poachersCount}/2)` : `Poachers (${poachersCount}/2)`
          : si ? 'තුවක්කුව ගන්න' : 'Seize Rifle';
      text =
        poachersCount < 2
          ? si
            ? `රාත්‍රී වැස්සේ දඩයක්කාර කඳවුර වටලා දඩයක්කරුවන් දෙන්නාම අල්ලන්න (${poachersCount}/2)`
            : `Raid the stormy night Poacher Camp & arrest both armed poachers (${poachersCount}/2)`
          : si
          ? 'කඳවුරේ ඇති හොර තුවක්කුව භාරයට ගන්න (E)'
          : 'Confiscate the illegal poacher rifle at the camp crate (E)';
      this.elObjDot?.classList.add('danger');
    } else if (this.stage === 'm5_track') {
      tag = si ? 'අවසන් මෙහෙයුම 5/5' : 'FINALE 5/5';
      shortText = si ? 'කාවන්තිස්ස සොයන්න' : 'Find Kavantissa';
      text = si
        ? 'වැස්සේ ලේ සලකුණු ඔස්සේ උතුරු වැව් ඉවුරට ගොස් තුවාල වූ කාවන්තිස්ස සොයාගන්න'
        : 'Follow the glowing blood trail clues to the Northern Wewa Clearing & find Kavantissa';
      this.elObjDot?.classList.add('danger');
    } else if (this.stage === 'm5_treat') {
      tag = si ? `අවසන් මෙහෙයුම 5/5 (${treatStep}/3)` : `FINALE 5/5 (${treatStep}/3)`;
      shortText = si ? `ප්‍රතිකාර (${treatStep}/3)` : `Vet Rescue (${treatStep}/3)`;
      text = si
        ? `පශු වෛද්‍යවරිය සමඟ කාවන්තිස්සගේ වෙඩි තුවාලයට ප්‍රතිකාර කරන්න [E] (${treatStep}/3)`
        : `Assist the Wildlife Vet Team to treat Kavantissa’s gunshot wound [E] (${treatStep}/3)`;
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

  update(dt, { focusPos, playerPos, jeepPos, inJeep, wildlife, loggers, poachers, kavantissa }) {
    this.elapsed += dt;
    this.pillarUniforms.uTime.value = this.elapsed;

    // Automatic mission stage transitions
    if (this.stage === 'm1_elephant' && wildlife.elephant.state === 'deterred') {
      this.mission = 2;
      this.stage = 'm2_farmer';
      this._saveProgress(2);
      this._refreshObjectiveUI();
    } else if (this.stage === 'm2_farmer' && !this.farmerCutsceneDone) {
      const h = this.world.missionPoints.villageWatchhut;
      if (Math.hypot(focusPos.x - h.x, focusPos.z - h.z) <= 8.2) {
        this.triggerFarmerTipoff();
      }
    } else if (this.stage === 'm2_deer' && wildlife.deer.state === 'rescued') {
      this.mission = 3;
      this.stage = 'm3_loggers';
      this._saveProgress(3);
      this.music?.setMood('ACTION');
      this.voice.say('m3_loggers_hq', { interrupt: false });
      this._refreshObjectiveUI(0);
    } else if (this.stage === 'm3_loggers') {
      const cnt = loggers.getArrestedCount();
      this._refreshObjectiveUI(cnt);
      if (loggers.areAllArrested()) {
        this.stage = 'm3_load_jeep';
        this._refreshObjectiveUI(3);
      }
    } else if (this.stage === 'm4_raid') {
      this._refreshObjectiveUI(3, poachers.getArrestedCount());
    } else if (this.stage === 'm5_track' && !this.kavantissaFoundTriggered) {
      const kp = kavantissa.tuskerRoot.position;
      if (Math.hypot(focusPos.x - kp.x, focusPos.z - kp.z) <= 15.5) {
        this.kavantissaFoundTriggered = true;
        kavantissa.found = true;
        // Cutscene 4 (Finding Wounded Kavantissa) -> seamlessly triggers Cutscene 5 (Vet Team Arrival!)
        this.cutscenes?.play('found_kavantissa', () => {
          this.cutscenes?.play('vet_arrive', () => {
            this.stage = 'm5_treat';
            this._refreshObjectiveUI(3, 2, kavantissa.treatStep);
          });
        });
      }
    } else if (this.stage === 'm5_treat') {
      this._refreshObjectiveUI(3, 2, kavantissa.treatStep);
    }

    const wpInfo = this.getWaypointInfo(jeepPos, playerPos, inJeep, loggers, poachers, kavantissa);
    if (wpInfo.pos && !this.cutscenes?.active) {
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
