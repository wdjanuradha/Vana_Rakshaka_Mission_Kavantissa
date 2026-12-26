// Vana Rakshaka: Legacy of Kavantissa (වනරක්ෂක: කාවන්තිස්ස උපහාර මෙහෙයුම)
// Stage 2 Main Game Orchestrator — Spoken Sinhala Default (si)
// Connects Physical Sky & Authentic Wewa World, Sculpted Officer, Beveled 4x4 Jeep,
// Realistic Weapon Switching (Torch / Pistol / Ali-Wedi), Survival HUD, Sculpted Wildlife
// (Charging Elephant + Snared Spotted Deer), 3 Fleeing Illegal Loggers, Police Checkpost Handover,
// Circular Tactical Radar Minimap, 3D Waypoints, and 3-Layer Sinhala Walkie-Talkie Comms.

import * as THREE from 'three';
import { JungleAudio } from './audio.js';
import { SanctuaryWorld } from './world.js';
import { WildlifeOfficer } from './player.js';
import { WildlifePatrolJeep } from './jeep.js';
import { InputController } from './controls.js';
import { RadioVoiceSystem } from './voice.js';
import { TacticalMinimap } from './minimap.js';
import { MissionDirector } from './missions.js';
import { SurvivalHUD } from './hud.js';
import { WeaponSystem } from './weapons.js';
import { WildlifeManager } from './wildlife.js';
import { IllegalLoggersManager } from './loggers.js';

const I18N = {
  si: {
    gameSubtitle: 'කාවන්තිස්ස උපහාර මෙහෙයුම · 2 වන අදියර',
    startDesc:
      'කැලේ ඇතුළේ හොරෙන් ගස් කපන ජාවාරම්කාරයෝ ටික අල්ලන්න වනජීවී මුර සංචාරයට සූදානම් වෙන්න! පිස්ටලයයි අලි වෙඩි තුවක්කුවයි අරන් ජීප් එකෙන් වැව් පාරේ ඝන කැලෑවට යන්න, වන සතුන් ආරක්ෂා කරලා ජාවාරම්කාරයෝ පොලිසියට භාර දෙන්න.',
    startQualLabel: 'ග්‍රැෆික් තත්ත්වය:',
    qualBtnHigh: 'ඉහළ',
    qualBtnPerf: 'වේගවත්',
    featArms: 'පිස්ටලය + අලි වෙඩි (1-3)',
    featWild: 'වන අලි + මුවා බේරාගැනීම',
    featLoggers: 'දැව ජාවාරම්කරුවන් ඇල්ලීම',
    featPolice: 'පොලිස් මුරපොළට භාරදීම',
    btnStart: 'මෙහෙයුම අරඹන්න',
    startFoot: 'පරිගණක: WASD + මවුස් + 1/2/3 ආයුධ + Click වෙඩි · ජංගම: ජොයිස්ටික් + ස්පර්ශ පාලන',
    modeFoot: 'පයින් ගමන · වනජීවී නිලධාරී',
    modeJeep: '4x4 වනජීවී මුර ජීප් රථය',
    locBeatOffice: 'බීට්ටු කාර්යාලය',
    objDefault: 'බීට්ටු කාර්යාලයෙන් පිස්ටලයයි අලි වෙඩි තුවක්කුවයි ගන්න (E)',
    lblHp: '❤️ සෞඛ්‍යය',
    lblStamina: '⚡ ශක්තිය',
    lblScore: 'ලකුණු',
    slotTorch: 'ටෝච්',
    slotPistol: 'පිස්ටලය',
    slotAliWedi: 'අලි වෙඩි',
    dayLabel: 'දිවා',
    nightLabel: 'රාත්‍රී',
    enterJeep: 'ජීප් එකට නගින්න',
    loadJeep: 'සැකකරුවන් නංවාගන්න',
    exitJeep: 'ජීප් එකෙන් බහින්න',
    collectArmory: 'පිස්ටලය සහ අලි වෙඩි ගන්න',
    rescueDeer: 'මුවා මඳුවෙන් බේරාගන්න',
    arrestLogger: 'අත්අඩංගුවට ගන්න',
    handoverPolice: 'පොලිසියට සැකකරුවන් භාර දෙන්න',
    btnCam: 'කැමරා',
    btnLight: 'ආලෝකය',
    btnReload: 'රීලෝඩ්',
    btnHorn: 'හෝන්',
    btnFire: 'වෙඩි',
    btnEnter: 'නගින්න',
    btnExit: 'බහින්න',
    btnTake: 'ගන්න',
    btnRescue: 'බේරාගන්න',
    btnArrest: 'අල්ලන්න',
    btnHandover: 'භාරදෙන්න',
    btnJump: 'පනින්න',
    btnBrake: 'බ්‍රේක්',
    hintMove: 'ගමන්',
    hintWeapons: 'ආයුධ',
    hintFire: 'වෙඩි',
    hintReload: 'රීලෝඩ්',
    hintInteract: 'ක්‍රියා/ජීප්',
    hintCam: 'කැමරා',
    hintLight: 'ආලෝකය',
    hintTime: 'දිවා/රාත්‍රී',
    settingsTitle: 'මුර සංචාර සැකසුම්',
    setQuality: 'ග්‍රැෆික් තත්ත්වය',
    qualHigh: 'ඉහළ (High)',
    qualPerf: 'වේගවත් (Performance)',
    setAudio: 'වනාන්තර හඬ සහ එන්ජිම',
    setVoice: 'වෝකි-ටෝකි හඬ',
    setTouch: 'ස්පර්ශ පාලන (Touch)',
    optAuto: 'ස්වයංක්‍රීය',
    optOn: 'සැමවිටම පෙන්වන්න',
    optOff: 'වසා දමන්න',
    setFps: 'FPS අගය පෙන්වන්න',
    setReset: 'සිරවුණාද? කාර්යාලයට යන්න',
    btnReset: 'බීට්ටු කාර්යාලයට',
    completeBadge: '🏆 2 වන අදියර සම්පූර්ණයි!',
    completeTitle: 'මෙහෙයුම සාර්ථකයි!',
    completeSub: 'Stage 2 Complete · Mission Kavantissa (Stage 3) සඳහා සූදානම්',
    repLoggers: 'අත්අඩංගුවට ගත් ජාවාරම්කරුවන්',
    repElephant: 'වන අලියා ආරක්ෂිතව පන්නා දැමීම',
    repDeer: 'මඳුවෙන් මුවා බේරාගැනීම',
    repTotal: 'මුළු ලකුණු',
    btnContinue: 'නිදහස් මුර සංචාරයට',
    btnReplay: 'මෙහෙයුම නැවත අරඹන්න',
    toastFPV: '👁️ පළමු පුද්ගල දර්ශනය (FPV)',
    toastTPV: '👁️ තෙවන පුද්ගල දර්ශනය (TPV)',
    toastEnterJeep: '🚙 4x4 ජීප් රථයට නැග්ගා',
    toastExitJeep: '🥾 ජීප් රථයෙන් බැස්සා',
    toastTorchOn: '🔦 ටෝච් එක දැල්වුණා',
    toastTorchOff: '🔦 ටෝච් එක නිවා දැමුවා',
    toastLightsOn: '💡 ජීප් ලයිට් දැල්වුණා',
    toastLightsOff: '💡 ජීප් ලයිට් නිවා දැමුවා',
    toastNight: '🌙 රාත්‍රී මුර සංචාරය',
    toastDay: '☀️ රන්වන් සැඳෑ දිවා කාලය',
    toastReset: '🏠 බීට්ටු කාර්යාලයට ආවා',
    toastMuted: '🔇 හඬ නිහඬ කළා',
    toastUnmuted: '🔊 හඬ සක්‍රීය කළා',
    toastSlotLocked: '🔒 මුලින්ම බීට්ටු කාර්යාලයෙන් ආයුධ ටික ගන්න!',
    cardinals: ['උ', 'ඊ', 'නැ', 'ගි', 'ද', 'නි', 'බ', 'ව'],
  },
  en: {
    gameSubtitle: 'Legacy of Kavantissa · Stage 2',
    startDesc:
      'Gear up for anti-poaching and anti-logging duty inside the Sri Lankan dry-zone sanctuary! Collect your Service Pistol & Ali-Wedi Deterrent Gun at the Beat Office, drive past the Wewa, protect wildlife, arrest 3 illegal loggers, and deliver them to the Police Checkpost.',
    startQualLabel: 'Graphics Preset:',
    qualBtnHigh: 'High',
    qualBtnPerf: 'Performance',
    featArms: 'Pistol + Ali-Wedi (1-3)',
    featWild: 'Wild Elephant + Deer Rescue',
    featLoggers: 'Chase & Arrest 3 Loggers',
    featPolice: 'Police Checkpost Handover',
    btnStart: 'START PATROL',
    startFoot: 'Desktop: WASD + Mouse + 1/2/3 Weapons + Click Fire · Mobile: Joystick + Touch',
    modeFoot: 'On Foot · DWC Officer',
    modeJeep: '4x4 Wildlife Patrol Jeep',
    locBeatOffice: 'Beat Office Outpost',
    objDefault: 'Collect Pistol & Ali-Wedi Gun at Beat Office Armory (E)',
    lblHp: '❤️ Health',
    lblStamina: '⚡ Stamina',
    lblScore: 'Score',
    slotTorch: 'Torch',
    slotPistol: 'Pistol',
    slotAliWedi: 'Ali-Wedi',
    dayLabel: 'Day',
    nightLabel: 'Night',
    enterJeep: 'Enter Jeep',
    loadJeep: 'Load Suspects & Board',
    exitJeep: 'Exit Jeep',
    collectArmory: 'Collect Pistol & Ali-Wedi Gun',
    rescueDeer: 'Free Spotted Deer from Snare',
    arrestLogger: 'Arrest Suspect',
    handoverPolice: 'Hand Over Suspects to Police',
    btnCam: 'CAM',
    btnLight: 'LIGHT',
    btnReload: 'RELOAD',
    btnHorn: 'HORN',
    btnFire: 'FIRE',
    btnEnter: 'ENTER',
    btnExit: 'EXIT',
    btnTake: 'TAKE',
    btnRescue: 'RESCUE',
    btnArrest: 'ARREST',
    btnHandover: 'HANDOVER',
    btnJump: 'JUMP',
    btnBrake: 'BRAKE',
    hintMove: 'Move',
    hintWeapons: 'Weapons',
    hintFire: 'Fire',
    hintReload: 'Reload',
    hintInteract: 'Interact/Jeep',
    hintCam: 'Cam',
    hintLight: 'Light',
    hintTime: 'Day/Night',
    settingsTitle: 'Patrol Settings',
    setQuality: 'Graphics Quality',
    qualHigh: 'High (Detailed Shadows)',
    qualPerf: 'Performance (Mobile / Battery)',
    setAudio: 'Jungle Audio & Engine',
    setVoice: 'Walkie-Talkie Voice',
    setTouch: 'Touch Controls',
    optAuto: 'Auto Detect',
    optOn: 'Always On',
    optOff: 'Off',
    setFps: 'Show FPS Counter',
    setReset: 'Stuck? Return to Outpost',
    btnReset: 'Reset to Beat Office',
    completeBadge: '🏆 STAGE 2 COMPLETE!',
    completeTitle: 'Mission Accomplished!',
    completeSub: 'Ready for Stage 3: Mission Kavantissa',
    repLoggers: 'Illegal Loggers Arrested',
    repElephant: 'Wild Elephant Safely Deterred',
    repDeer: 'Snared Spotted Deer Rescued',
    repTotal: 'Total Score',
    btnContinue: 'Continue Free Patrol',
    btnReplay: 'Replay Stage 2',
    toastFPV: '👁️ First-Person View (FPV)',
    toastTPV: '👁️ Third-Person View (TPV)',
    toastEnterJeep: '🚙 Boarded 4x4 Patrol Jeep',
    toastExitJeep: '🥾 Dismounted Jeep',
    toastTorchOn: '🔦 Torch: ON',
    toastTorchOff: '🔦 Torch: OFF',
    toastLightsOn: '💡 Jeep Headlights: ON',
    toastLightsOff: '💡 Jeep Headlights: OFF',
    toastNight: '🌙 Night Ops — Moonlit Mist',
    toastDay: '☀️ Golden Hour Daylight',
    toastReset: '🏠 Returned to Beat Office',
    toastMuted: '🔇 Voice Muted',
    toastUnmuted: '🔊 Voice Enabled',
    toastSlotLocked: '🔒 Collect weapons from the Beat Office Armory first!',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
};

class VanaRakshakaGame {
  constructor() {
    this.lang = 'si'; // Default Spoken Sinhala!
    this.started = false;
    this.isFPV = false;
    this.inJeep = false;
    this.nearJeep = false;
    this.quality = 'high';
    this.voiceMuted = false;

    this.camYaw = Math.PI * 0.6;
    this.camPitch = -0.14;
    this.jeepFpvYawOffset = 0;
    this.jeepFpvPitchOffset = -0.05;
    this.timeSinceManualLook = 99;

    this.curCamPos = new THREE.Vector3(12, 7.5, 22);
    this.curCamLook = new THREE.Vector3(-1, 2.0, 9.5);

    this.fpsFrames = 0;
    this.fpsAccum = 0;

    this._cacheUI();
    this._initThree();

    this.audio = new JungleAudio();
    this.hud = new SurvivalHUD();
    this.world = new SanctuaryWorld(this.scene);
    this.player = new WildlifeOfficer(this.scene, this.world, this.audio);
    this.jeep = new WildlifePatrolJeep(this.scene, this.world, this.audio);
    this.voice = new RadioVoiceSystem(this.audio);
    this.minimap = new TacticalMinimap(this.world);
    this.weapons = new WeaponSystem(this.scene, this.camera, this.player, this.audio, this.voice, this.hud);
    this.wildlife = new WildlifeManager(this.scene, this.world, this.audio, this.voice, this.hud);
    this.loggers = new IllegalLoggersManager(this.scene, this.world, this.audio, this.voice, this.hud);
    this.missions = new MissionDirector(this.scene, this.world, this.voice, this.hud, this.audio);

    this.scene.add(this.camera);
    this.player.attachFpvViewmodelTo(this.camera);

    this.controls = new InputController(this.container, {
      onToggleCamera: () => this.toggleCameraMode(),
      onEnterExitJeep: () => this.handleContextInteract(),
      onToggleLight: () => this.toggleActiveLight(),
      onToggleDayNight: () => this.toggleDayNight(),
      onFire: () => this.handleWeaponFire(),
      onReload: () => this.weapons.startReload(),
      onSelectSlot: (slot) => this.selectWeaponSlot(slot),
      onCycleSlot: (dir) => this.weapons.cycleSlot(dir),
      onHornChange: (on) => {
        if (this.inJeep) this.audio.setHorn(on);
        else this.audio.setHorn(false);
      },
    });

    this._bindUIEvents();
    this._applyLanguage();
    this.applyQuality('high');

    window.VanaRakshaka = this;

    this.clock = new THREE.Clock();
    this._animate();
  }

  _cacheUI() {
    this.container = document.getElementById('game-container');
    this.elStartScreen = document.getElementById('start-screen');
    this.elHudTop = document.getElementById('hud-top');
    this.elInteractPrompt = document.getElementById('interact-prompt');
    this.elInteractText = document.getElementById('interact-text');
    this.elInteractIcon = document.getElementById('interact-icon');
    this.elToastContainer = document.getElementById('toast-container');

    this.elModeIcon = document.getElementById('mode-icon');
    this.elModeLabel = document.getElementById('mode-label');
    this.elLocationLabel = document.getElementById('location-label');
    this.elSpeedPill = document.getElementById('speed-pill');
    this.elSpeedValue = document.getElementById('speed-value');
    this.elFpsPill = document.getElementById('fps-pill');
    this.elFpsValue = document.getElementById('fps-value');

    this.elCompassTrack = document.getElementById('compass-track');
    this.elDayNightIcon = document.getElementById('daynight-icon');
    this.elDayNightLabel = document.getElementById('daynight-label');
    this.elLangLabel = document.getElementById('lang-label');
    this.elCamModeLabel = document.getElementById('cam-mode-label');
    this.elVoiceMuteIcon = document.getElementById('voice-mute-icon');

    this.elBtnLangSi = document.getElementById('btn-lang-si');
    this.elBtnLangEn = document.getElementById('btn-lang-en');
    this.elBtnQualHigh = document.getElementById('btn-qual-high');
    this.elBtnQualPerf = document.getElementById('btn-qual-perf');

    this.elTouchJeep = document.getElementById('touch-jeep');
    this.elTouchJeepIcon = document.getElementById('touch-jeep-icon');
    this.elTouchJeepLabel = document.getElementById('touch-jeep-label');
    this.elTouchHorn = document.getElementById('touch-horn');
    this.elTouchJumpIcon = document.getElementById('touch-jump-icon');
    this.elTouchJumpLabel = document.getElementById('touch-jump-label');

    this.elSettingsModal = document.getElementById('settings-modal');
    this.elCompleteModal = document.getElementById('mission-complete-modal');
    this.elSelectQuality = document.getElementById('select-quality');
    this.elToggleAudio = document.getElementById('toggle-audio');
    this.elToggleVoice = document.getElementById('toggle-voice');
    this.elSelectTouch = document.getElementById('select-touch');
    this.elToggleFps = document.getElementById('toggle-fps');
  }

  _initThree() {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.12, 420);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _bindUIEvents() {
    document.getElementById('btn-start-game').addEventListener('click', () => this.startPatrol());
    this.elBtnLangSi.addEventListener('click', () => this.setLanguage('si'));
    this.elBtnLangEn.addEventListener('click', () => this.setLanguage('en'));
    this.elBtnQualHigh.addEventListener('click', () => this.applyQuality('high'));
    this.elBtnQualPerf.addEventListener('click', () => this.applyQuality('performance'));

    document.getElementById('btn-lang').addEventListener('click', () => {
      this.setLanguage(this.lang === 'si' ? 'en' : 'si');
    });
    document.getElementById('btn-daynight').addEventListener('click', () => this.toggleDayNight());
    document.getElementById('btn-cam-top').addEventListener('click', () => this.toggleCameraMode());
    document.getElementById('btn-voice-mute').addEventListener('click', () => this.toggleVoiceMute());
    document.getElementById('btn-interact-prompt').addEventListener('click', () => this.handleContextInteract());

    document.getElementById('btn-settings').addEventListener('click', () => {
      this.elSettingsModal.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock?.();
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.elSettingsModal.classList.add('hidden');
    });
    this.elSettingsModal.addEventListener('click', (e) => {
      if (e.target === this.elSettingsModal) this.elSettingsModal.classList.add('hidden');
    });

    this.elSelectQuality.addEventListener('change', (e) => this.applyQuality(e.target.value));
    this.elToggleAudio.addEventListener('change', (e) => this.audio.setEnabled(e.target.checked));
    this.elToggleVoice.addEventListener('change', (e) => this.setVoiceMuted(!e.target.checked));
    this.elSelectTouch.addEventListener('change', (e) => this.controls.setTouchMode(e.target.value));
    this.elToggleFps.addEventListener('change', (e) => {
      this.elFpsPill.classList.toggle('hidden', !e.target.checked);
    });
    document.getElementById('btn-reset-pos').addEventListener('click', () => {
      this.resetToBeatOffice();
      this.elSettingsModal.classList.add('hidden');
    });

    document.getElementById('btn-continue-patrol').addEventListener('click', () => {
      this.elCompleteModal.classList.add('hidden');
    });
    document.getElementById('btn-replay-mission').addEventListener('click', () => {
      this.elCompleteModal.classList.add('hidden');
      this.restartStage2();
    });
  }

  startPatrol() {
    this.audio.init();
    this.audio.playClick(true);
    this.started = true;
    this.elStartScreen.classList.add('hidden');
    this.elHudTop.classList.remove('hidden');
    this.controls.setActive(true);
    this.camYaw = Math.PI * 1.45; // Face Beat Office Armory Rack & Jeep cleanly
    this.camPitch = -0.14;
    this._syncModeHUD();
    this.missions.startStage2();
  }

  restartStage2() {
    if (this.inJeep) this.exitJeep(true);
    this.player.resetToBeatOffice();
    this.jeep.resetToBeatOffice();
    this.hud.reset();
    this.weapons.reset();
    this.wildlife.reset();
    this.loggers.reset();
    this.missions.startStage2();
  }

  resetToBeatOffice() {
    if (this.inJeep) this.exitJeep(true);
    this.player.resetToBeatOffice();
    this.jeep.resetToBeatOffice();
    this.camYaw = this.player.yaw;
    this.camPitch = -0.13;
    this.showToast(this.t('toastReset'));
  }

  applyQuality(level) {
    this.quality = level === 'performance' ? 'performance' : 'high';
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(Math.min(dpr, this.quality === 'performance' ? 1.0 : 1.5));
    this.world.setQuality(this.quality);

    if (this.elSelectQuality) this.elSelectQuality.value = this.quality;
    this.elBtnQualHigh?.classList.toggle('active', this.quality === 'high');
    this.elBtnQualPerf?.classList.toggle('active', this.quality === 'performance');
  }

  t(key) {
    return I18N[this.lang][key] ?? I18N.si[key] ?? key;
  }

  setLanguage(lang) {
    this.lang = lang === 'en' ? 'en' : 'si';
    this.audio.playClick(false);
    this._applyLanguage();
  }

  _applyLanguage() {
    document.documentElement.lang = this.lang;
    this.elLangLabel.textContent = this.lang === 'si' ? 'EN' : 'සිං';
    this.elBtnLangSi?.classList.toggle('active', this.lang === 'si');
    this.elBtnLangEn?.classList.toggle('active', this.lang === 'en');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && I18N[this.lang][key]) el.textContent = I18N[this.lang][key];
    });

    this.hud.setLanguage(this.lang);
    this.voice.setLanguage(this.lang);
    this.missions.setLanguage(this.lang);
    this._syncModeHUD();
    this._syncDayNightButton();
  }

  selectWeaponSlot(slot) {
    if (this.inJeep) return;
    const ok = this.weapons.equipSlot(slot);
    if (!ok) {
      this.showToast(this.t('toastSlotLocked'));
    }
  }

  handleWeaponFire() {
    if (!this.started || this.inJeep) return;
    if (this.weapons.activeSlot === 1) return;
    this.weapons.fire({ wildlife: this.wildlife, loggers: this.loggers });
  }

  toggleVoiceMute() {
    this.setVoiceMuted(!this.voiceMuted);
    this.showToast(this.voiceMuted ? this.t('toastMuted') : this.t('toastUnmuted'));
  }

  setVoiceMuted(muted) {
    this.voiceMuted = Boolean(muted);
    this.voice.setMuted(this.voiceMuted);
    this.elVoiceMuteIcon.textContent = this.voiceMuted ? '🔇' : '🔊';
    if (this.elToggleVoice) this.elToggleVoice.checked = !this.voiceMuted;
  }

  toggleDayNight() {
    const isNight = this.world.toggleDayNight();
    this.audio.playClick(true);
    this._syncDayNightButton();

    if (isNight) {
      if (this.inJeep && !this.jeep.headlightsOn) this.jeep.setHeadlights(true);
      if (!this.inJeep && !this.player.torchOn) this.player.setTorch(true);
      this.showToast(this.t('toastNight'));
    } else {
      this.showToast(this.t('toastDay'));
    }
  }

  _syncDayNightButton() {
    const night = this.world.targetNight > 0.5;
    this.elDayNightIcon.textContent = night ? '🌙' : '☀️';
    this.elDayNightLabel.textContent = night ? this.t('nightLabel') : this.t('dayLabel');
  }

  toggleCameraMode() {
    this.isFPV = !this.isFPV;
    this.audio.playClick(true);
    this.player.setViewMode(this.isFPV);
    this.elCamModeLabel.textContent = this.isFPV ? 'FPV' : 'TPV';

    if (this.inJeep && this.isFPV) {
      this.jeepFpvYawOffset = 0;
      this.jeepFpvPitchOffset = -0.04;
    } else if (!this.inJeep && this.isFPV) {
      this.camYaw = this.player.yaw;
      this.camPitch = 0;
    }

    this.showToast(this.isFPV ? this.t('toastFPV') : this.t('toastTPV'));
  }

  toggleActiveLight() {
    this.audio.playClick(true);
    if (this.inJeep) {
      const on = this.jeep.toggleHeadlights();
      this.showToast(on ? this.t('toastLightsOn') : this.t('toastLightsOff'));
    } else {
      const on = this.player.toggleTorch();
      this.showToast(on ? this.t('toastTorchOn') : this.t('toastTorchOff'));
    }
  }

  // Unified Priority Context Interaction [E]
  handleContextInteract() {
    const focusPos = this.inJeep ? this.jeep.position : this.player.position;

    // 1. Beat Office Armory Rack Pickup
    if (this.missions.canCollectArmory(this.player.position, this.inJeep)) {
      this.weapons.unlockArmoryWeapons();
      this.missions.onWeaponsCollected();
      return;
    }

    // 2. Police Checkpost Suspect Handover (works from Jeep or on foot!)
    if (this.missions.canHandOverAtPolice(focusPos)) {
      this.missions.completePoliceHandover(this.loggers, this.wildlife);
      return;
    }

    // 3. Arrest Surrendered Illegal Logger
    const arrestTarget = this.loggers.getArrestableLogger(this.player.position, this.inJeep);
    if (arrestTarget) {
      this.loggers.arrestLogger(arrestTarget);
      return;
    }

    // 4. Rescue Snared Spotted Deer
    if (this.wildlife.canRescueDeer()) {
      this.wildlife.rescueDeer();
      return;
    }

    // 5. Enter / Exit 4x4 Wildlife Patrol Jeep
    if (this.inJeep) {
      this.exitJeep(false);
    } else if (this.nearJeep) {
      this.enterJeep();
    }
  }

  enterJeep() {
    this.inJeep = true;
    this.jeep.occupied = true;
    this.player.setInJeep(true, this.jeep.driverSeatAnchor);
    this.player.setViewMode(this.isFPV);
    this.audio.playIgnition();

    if (this.world.nightFactor > 0.45 && !this.jeep.headlightsOn) {
      this.jeep.setHeadlights(true);
    }

    this.camYaw = this.jeep.yaw;
    this.camPitch = -0.18;
    this.jeepFpvYawOffset = 0;
    this.jeepFpvPitchOffset = -0.04;

    this._syncModeHUD();
    this.showToast(this.t('toastEnterJeep'));
    this.missions.onBoardJeep(this.loggers, this.jeep);
  }

  exitJeep(silent = false) {
    this.inJeep = false;
    this.jeep.occupied = false;
    this.audio.setHorn(false);

    const exitPos = this.jeep.getDismountPosition();
    this.player.setInJeep(false, null);
    this.player.position.copy(exitPos);
    this.player.yaw = this.jeep.yaw;
    this.player.setViewMode(this.isFPV);

    this.camYaw = this.player.yaw;
    this.camPitch = -0.1;

    this._syncModeHUD();
    if (!silent) {
      this.audio.playClick(false);
      this.showToast(this.t('toastExitJeep'));
    }
  }

  _syncModeHUD() {
    if (this.inJeep) {
      this.elModeIcon.textContent = '🚙';
      this.elModeLabel.textContent = this.t('modeJeep');
      this.elSpeedPill.classList.remove('hidden');
      this.elTouchHorn.classList.remove('hidden');
      this.elTouchJumpIcon.textContent = '🛑';
      this.elTouchJumpLabel.textContent = this.t('btnBrake');
      this.elTouchJeep.classList.remove('hidden');
      this.elTouchJeepIcon.textContent = '🥾';
      this.elTouchJeepLabel.textContent = this.t('btnExit');
    } else {
      this.elModeIcon.textContent = '🥾';
      this.elModeLabel.textContent = this.t('modeFoot');
      this.elSpeedPill.classList.add('hidden');
      this.elTouchHorn.classList.add('hidden');
      this.elTouchJumpIcon.textContent = '⬆️';
      this.elTouchJumpLabel.textContent = this.t('btnJump');
    }
  }

  showToast(message) {
    const node = document.createElement('div');
    node.className = 'toast-msg';
    node.textContent = message;
    this.elToastContainer.appendChild(node);
    setTimeout(() => node.remove(), 2600);
  }

  _updateCamera(dt, input) {
    const hasLook = Math.abs(input.lookDeltaX) > 1e-4 || Math.abs(input.lookDeltaY) > 1e-4;
    if (hasLook) this.timeSinceManualLook = 0;
    else this.timeSinceManualLook += dt;

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (!this.started) {
      // Cinematic Golden-Hour orbit overlooking Beat Office, 4x4 Jeep & Kavantissa Wewa
      const t = performance.now() * 0.00014;
      const center = new THREE.Vector3(6, 2.2, -2);
      desiredPos.set(center.x + Math.cos(t) * 24, center.y + 7.2, center.z + Math.sin(t) * 24);
      desiredLook.set(center.x + 8, 1.2, center.z - 10);
      this.curCamPos.copy(desiredPos);
      this.curCamLook.copy(desiredLook);
      this.camera.position.copy(desiredPos);
      this.camera.lookAt(desiredLook);
      return;
    }

    if (this.inJeep) {
      if (this.isFPV) {
        this.jeepFpvYawOffset = Math.max(-1.2, Math.min(1.2, this.jeepFpvYawOffset - input.lookDeltaX));
        this.jeepFpvPitchOffset = Math.max(-0.35, Math.min(0.45, this.jeepFpvPitchOffset - input.lookDeltaY));

        if (Math.abs(this.jeep.speed) > 1.5 && this.timeSinceManualLook > 1.8) {
          this.jeepFpvYawOffset *= Math.max(0, 1 - dt * 3.0);
          this.jeepFpvPitchOffset += (-0.05 - this.jeepFpvPitchOffset) * Math.min(1, dt * 3.0);
        }

        this.jeep.fpvCamAnchor.getWorldPosition(desiredPos);
        const localLook = new THREE.Vector3(
          Math.sin(this.jeepFpvYawOffset) * Math.cos(this.jeepFpvPitchOffset),
          Math.sin(this.jeepFpvPitchOffset),
          Math.cos(this.jeepFpvYawOffset) * Math.cos(this.jeepFpvPitchOffset)
        );
        localLook.applyQuaternion(this.jeep.root.quaternion);
        desiredLook.copy(desiredPos).addScaledVector(localLook, 12);

        this.camera.position.copy(desiredPos);
        this.camera.lookAt(desiredLook);
        this.curCamPos.copy(desiredPos);
        this.curCamLook.copy(desiredLook);
        return;
      } else {
        this.camYaw -= input.lookDeltaX;
        this.camPitch = Math.max(-0.68, Math.min(0.28, this.camPitch - input.lookDeltaY));

        if (Math.abs(this.jeep.speed) > 0.6 && this.timeSinceManualLook > 1.2) {
          const targetYaw = this.jeep.speed >= -0.2 ? this.jeep.yaw : this.jeep.yaw + Math.PI;
          let diff = targetYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * Math.min(1, dt * 3.2);
        }

        const dist = 7.4;
        const heightOffset = 2.75 - Math.sin(this.camPitch) * 3.6;
        const horiz = Math.cos(this.camPitch) * dist;

        desiredPos.set(
          this.jeep.position.x - Math.sin(this.camYaw) * horiz,
          this.jeep.position.y + heightOffset,
          this.jeep.position.z - Math.cos(this.camYaw) * horiz
        );

        const groundAtCam = this.world.getHeightAt(desiredPos.x, desiredPos.z);
        if (desiredPos.y < groundAtCam + 0.75) desiredPos.y = groundAtCam + 0.75;

        desiredLook.set(
          this.jeep.position.x + Math.sin(this.jeep.yaw) * 1.4,
          this.jeep.position.y + 1.45,
          this.jeep.position.z + Math.cos(this.jeep.yaw) * 1.4
        );
      }
    } else {
      this.camYaw -= input.lookDeltaX;
      this.camPitch = Math.max(-1.18, Math.min(1.12, this.camPitch - input.lookDeltaY));

      if (this.isFPV) {
        const bob =
          this.player.currentSpeed > 0.4 && this.player.isGrounded
            ? Math.sin(this.player.walkCycle * 2) * 0.035
            : 0;
        desiredPos.set(
          this.player.position.x,
          this.player.position.y + this.player.eyeHeight + bob,
          this.player.position.z
        );
        desiredLook.set(
          desiredPos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * 10,
          desiredPos.y + Math.sin(this.camPitch) * 10,
          desiredPos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * 10
        );
        this.camera.position.copy(desiredPos);
        this.camera.lookAt(desiredLook);
        this.curCamPos.copy(desiredPos);
        this.curCamLook.copy(desiredLook);
        return;
      } else {
        this.camPitch = Math.max(-0.78, Math.min(0.45, this.camPitch));
        const dist = this.player.holdingWeapon ? 3.45 : 4.15;
        const shoulderRight = this.player.holdingWeapon ? 0.56 : 0.42;
        const rightX = -Math.cos(this.camYaw);
        const rightZ = Math.sin(this.camYaw);
        const horiz = Math.cos(this.camPitch) * dist;

        desiredPos.set(
          this.player.position.x - Math.sin(this.camYaw) * horiz + rightX * shoulderRight,
          this.player.position.y + 1.92 - Math.sin(this.camPitch) * dist,
          this.player.position.z - Math.cos(this.camYaw) * horiz + rightZ * shoulderRight
        );

        const groundAtCam = this.world.getHeightAt(desiredPos.x, desiredPos.z);
        if (desiredPos.y < groundAtCam + 0.55) desiredPos.y = groundAtCam + 0.55;

        desiredLook.set(
          this.player.position.x + Math.sin(this.camYaw) * 6.0 + rightX * 0.25,
          this.player.position.y + 1.48 + Math.sin(this.camPitch) * 5.5,
          this.player.position.z + Math.cos(this.camYaw) * 6.0 + rightZ * 0.25
        );
      }
    }

    const lerpRate = Math.min(1, dt * 9.5);
    this.curCamPos.lerp(desiredPos, lerpRate);
    this.curCamLook.lerp(desiredLook, lerpRate);
    this.camera.position.copy(this.curCamPos);
    this.camera.lookAt(this.curCamLook);
  }

  _updateCompassPromptsAndRadar(dt, focusPos, wpInfo) {
    this.elLocationLabel.textContent = this.world.getNearestLocation(focusPos.x, focusPos.z, this.lang);

    if (this.inJeep) {
      this.elSpeedValue.textContent = String(this.jeep.getSpeedKmh());
    }

    // Dynamic Contextual Prompt Priority
    let promptIcon = null;
    let promptText = null;
    let touchText = null;

    if (this.missions.canCollectArmory(this.player.position, this.inJeep)) {
      promptIcon = '🔫';
      promptText = this.t('collectArmory');
      touchText = this.t('btnTake');
    } else if (this.missions.canHandOverAtPolice(focusPos)) {
      promptIcon = '🚔';
      promptText = this.t('handoverPolice');
      touchText = this.t('btnHandover');
    } else if (this.loggers.getArrestableLogger(this.player.position, this.inJeep)) {
      promptIcon = '🔗';
      promptText = this.t('arrestLogger');
      touchText = this.t('btnArrest');
    } else if (this.wildlife.canRescueDeer()) {
      promptIcon = '🦌';
      promptText = this.t('rescueDeer');
      touchText = this.t('btnRescue');
    } else if (!this.inJeep) {
      this.nearJeep = this.player.position.distanceTo(this.jeep.position) <= 4.35;
      if (this.nearJeep) {
        const loadingSuspects = this.missions.step === 5 && !this.missions.suspectsLoaded && this.loggers.areAllArrested();
        promptIcon = '🚙';
        promptText = loadingSuspects ? this.t('loadJeep') : this.t('enterJeep');
        touchText = this.t('btnEnter');
      }
    } else {
      this.nearJeep = false;
    }

    if (promptIcon) {
      this.elInteractIcon.textContent = promptIcon;
      this.elInteractText.textContent = promptText;
      this.elInteractPrompt.classList.remove('hidden');
      this.elTouchJeepIcon.textContent = promptIcon;
      this.elTouchJeepLabel.textContent = touchText;
      this.elTouchJeep.classList.remove('hidden');
    } else {
      this.elInteractPrompt.classList.add('hidden');
      if (!this.inJeep) {
        this.elTouchJeep.classList.add('hidden');
      } else {
        this.elTouchJeepIcon.textContent = '🥾';
        this.elTouchJeepLabel.textContent = this.t('btnExit');
        this.elTouchJeep.classList.remove('hidden');
      }
    }

    // Compass heading & Radar Minimap
    const lookVec = new THREE.Vector3();
    this.camera.getWorldDirection(lookVec);
    const headingRad = Math.atan2(lookVec.x, -lookVec.z);
    const headingDeg = (headingRad * (180 / Math.PI) + 360) % 360;

    this.minimap.update(dt, {
      focusPos,
      headingRad,
      jeepPos: this.jeep.position,
      inJeep: this.inJeep,
      waypointPos: wpInfo.pos,
      waypointColor: wpInfo.color,
      wildlife: this.wildlife,
      loggers: this.loggers,
      step: this.missions.step,
    });

    const cardinals = this.t('cardinals');
    const items = [];
    for (let i = 0; i < 8; i++) {
      items.push({
        deg: i * 45,
        label: cardinals[i],
        cls: i === 0 ? 'cardinal north' : i % 2 === 0 ? 'cardinal' : '',
      });
    }
    if (wpInfo.pos) {
      const dx = wpInfo.pos.x - focusPos.x;
      const dz = wpInfo.pos.z - focusPos.z;
      if (Math.hypot(dx, dz) > 4) {
        const icon = wpInfo.color === 'red' ? '🔴' : wpInfo.color === 'police' ? '🚔' : '⭐';
        items.push({ deg: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, label: icon, cls: 'poi' });
      }
    }
    for (const lm of this.world.landmarks) {
      const dx = lm.x - focusPos.x;
      const dz = lm.z - focusPos.z;
      if (Math.hypot(dx, dz) > 12) {
        items.push({ deg: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, label: lm.icon, cls: 'poi' });
      }
    }

    let html = '';
    for (const it of items) {
      let diff = it.deg - headingDeg;
      while (diff > 180) diff -= 360;
      while (diff < -180) diff += 360;
      if (Math.abs(diff) <= 82) {
        const pct = 50 + (diff / 82) * 48;
        html += `<span class="compass-mark ${it.cls}" style="left:${pct.toFixed(1)}%">${it.label}</span>`;
      }
    }
    this.elCompassTrack.innerHTML = html;
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    const input = this.started
      ? this.controls.consumeInput()
      : { moveForward: 0, moveRight: 0, sprint: false, jumpPressed: false, handbrake: false, lookDeltaX: 0, lookDeltaY: 0 };

    this.jeep.update(dt, input);

    if (this.started) {
      const canSprint = this.hud.updateStamina(dt, this.player.isSprintingNow && !this.inJeep);
      this.player.update(dt, input, this.camYaw, this.camPitch, this.camera, canSprint);
    }

    const focusPos = this.inJeep ? this.jeep.position : this.player.position;
    this.world.update(dt, focusPos);
    this._updateCamera(dt, input);

    if (this.started) {
      this.weapons.update(dt, { wildlife: this.wildlife });
      this.wildlife.update(dt, { playerPos: this.player.position, inJeep: this.inJeep, player: this.player });
      this.loggers.update(dt, { playerPos: this.player.position, inJeep: this.inJeep });

      const wpInfo = this.missions.update(dt, {
        focusPos,
        playerPos: this.player.position,
        jeepPos: this.jeep.position,
        inJeep: this.inJeep,
        loggers: this.loggers,
      });

      this._updateCompassPromptsAndRadar(dt, focusPos, wpInfo);
      this.hud.syncWeaponUI(this.weapons, {
        started: this.started,
        inJeep: this.inJeep,
        isFPV: this.isFPV,
      });
    }

    // Spatial Deep-Jungle & Directional Chainsaw Audio
    this.audio.update(dt, {
      nightFactor: this.world.nightFactor,
      deepJungleFactor: this.world.deepJungleFactor,
      chainsawIntensity: this.started ? this.loggers.getChainsawIntensity(focusPos) : 0,
      inJeep: this.inJeep,
      jeepSpeedRatio: Math.abs(this.jeep.speed) / 18,
      jeepThrottle: this.inJeep ? input.moveForward : 0,
    });

    this.fpsFrames++;
    this.fpsAccum += dt;
    if (this.fpsAccum >= 0.5) {
      this.elFpsValue.textContent = String(Math.round(this.fpsFrames / this.fpsAccum));
      this.fpsFrames = 0;
      this.fpsAccum = 0;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new VanaRakshakaGame();
