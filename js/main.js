// Vana Rakshaka: Legacy of Kavantissa (වනරක්ෂක: කාවන්තිස්ස උපහාර මෙහෙයුම)
// High-Craft Upgraded Phase 1 Main Orchestrator
// Connects Physical Sky & PBR Sanctuary World, Sculpted DWC Officer, Beveled 4x4 Patrol Jeep,
// Circular Tactical Radar Minimap, 3D GPS Waypoints, Guided Stage 1 Mission Flow,
// Bilingual Walkie-Talkie Radio Voice Comms, and Mobile/Desktop Controls.

import * as THREE from 'three';
import { JungleAudio } from './audio.js';
import { SanctuaryWorld } from './world.js';
import { WildlifeOfficer } from './player.js';
import { WildlifePatrolJeep } from './jeep.js';
import { InputController } from './controls.js';
import { RadioVoiceSystem } from './voice.js';
import { TacticalMinimap } from './minimap.js';
import { MissionDirector } from './missions.js';

const I18N = {
  en: {
    gameSubtitle: 'Legacy of Kavantissa · කාවන්තිස්ස උපහාර මෙහෙයුම',
    startDesc:
      'Report for Golden Hour field patrol across a Sri Lankan dry-zone sanctuary. Drive your 4x4 Wildlife Patrol Jeep along red-earth trails, hike deep jungle paths on foot, follow live GPS radar waypoints, and receive HQ radio briefings.',
    startQualLabel: 'Graphics Preset:',
    qualBtnHigh: 'High',
    qualBtnPerf: 'Performance',
    featJeep: '4x4 Patrol Jeep (E)',
    featRadar: 'Live Radar & GPS',
    featRadio: 'Bilingual Radio Comms',
    featCam: 'TPV ↔ FPV View (V)',
    btnStart: 'මෙහෙයුම අරඹන්න / START PATROL',
    startFoot: 'Desktop: WASD + Mouse Drag · Mobile: Virtual Joystick + Touch Look · Press N for Night Ops',
    modeFoot: 'On Foot · DWC Officer',
    modeJeep: '4x4 Patrol Jeep',
    locBeatOffice: 'Forest Beat Office',
    objDefault: 'Walk to the 4x4 Patrol Jeep & press E to board',
    dayLabel: 'Day',
    nightLabel: 'Night',
    enterJeep: 'Enter Jeep',
    exitJeep: 'Exit Jeep',
    inspectTracks: 'Inspect Elephant Footprints',
    btnCam: 'CAM',
    btnLight: 'LIGHT',
    btnHorn: 'HORN',
    btnEnter: 'ENTER',
    btnExit: 'EXIT',
    btnInspect: 'INSPECT',
    btnJump: 'JUMP',
    btnBrake: 'BRAKE',
    hintMove: 'Move',
    hintLook: 'Look',
    hintCam: 'Cam',
    hintInteract: 'Interact / Jeep',
    hintLight: 'Torch / Lights',
    hintHorn: 'Horn',
    hintJumpBrake: 'Jump / Brake',
    hintTime: 'Day / Night',
    settingsTitle: 'Patrol Settings',
    setQuality: 'Graphics Quality',
    qualHigh: 'High (2048 Shadows + Lush Grass)',
    qualPerf: 'Performance (Battery / Older Phones)',
    setAudio: 'Jungle Audio & Engine',
    setVoice: 'Walkie-Talkie Radio Voice',
    setTouch: 'Touch Controls',
    optAuto: 'Auto Detect',
    optOn: 'Always On',
    optOff: 'Off',
    setFps: 'Show FPS Counter',
    setReset: 'Stuck? Return to Outpost',
    btnReset: 'Reset to Beat Office',
    completeTitle: 'Patrol Check Complete',
    completeSub: 'Ready for Rescue Ops — Phase 2 Wildlife Missions Ready',
    completeDesc:
      'Fresh elephant tracks logged at Kavantissa Wewa Overlook and transmitted to DWC HQ. Continue free patrol across the sanctuary or test Night Ops.',
    btnContinue: 'Continue Free Patrol',
    btnReplay: 'Replay Stage 1',
    toastFPV: '👁️ First-Person View (FPV)',
    toastTPV: '👁️ Third-Person View (TPV)',
    toastEnterJeep: '🚙 Boarded 4x4 Wildlife Patrol Jeep',
    toastExitJeep: '🥾 Dismounted — Exploring on Foot',
    toastTorchOn: '🔦 Tactical Torch: ON',
    toastTorchOff: '🔦 Tactical Torch: OFF',
    toastLightsOn: '💡 Jeep Headlights: ON',
    toastLightsOff: '💡 Jeep Headlights: OFF',
    toastNight: '🌙 Night Ops — Moonlit Mist & Fireflies',
    toastDay: '☀️ Golden Hour — Sri Lankan Dry Zone',
    toastReset: '🏠 Returned to Forest Beat Office',
    toastMuted: '🔇 Radio Voice Muted',
    toastUnmuted: '🔊 Radio Voice Enabled',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
  si: {
    gameSubtitle: 'කාවන්තිස්ස උපහාර මෙහෙයුම · Legacy of Kavantissa',
    startDesc:
      'ශ්‍රී ලංකා වියළි කලාපීය අභයභූමියේ රන්වන් සැඳෑ මුර සංචාරයට එක්වන්න. රතු පස් මාවත් ඔස්සේ 4x4 වනජීවී මුර ජීප් රථය පදවමින්, ඝන වනාන්තර මාවත් පයින් ගවේෂණය කරමින් සජීවී රේඩාර් සහ රේඩියෝ උපදෙස් අනුගමනය කරන්න.',
    startQualLabel: 'ග්‍රැෆික් තත්ත්වය:',
    qualBtnHigh: 'ඉහළ (High)',
    qualBtnPerf: 'වේගවත් (Performance)',
    featJeep: '4x4 මුර ජීප් රථය (E)',
    featRadar: 'සජීවී රේඩාර් සහ GPS',
    featRadio: 'සිංහල / ඉංග්‍රීසි රේඩියෝ',
    featCam: 'TPV ↔ FPV කැමරාව (V)',
    btnStart: 'මෙහෙයුම අරඹන්න / START PATROL',
    startFoot: 'පරිගණක: WASD + මවුස් · ජංගම දුරකථන: ජොයිස්ටික් + ස්පර්ශ පාලනය · රාත්‍රී මාරුව: N',
    modeFoot: 'පයින් ගමන · වනජීවී නිලධාරී',
    modeJeep: '4x4 වනජීවී මුර ජීප් රථය',
    locBeatOffice: 'වනජීවී බීට් කාර්යාලය',
    objDefault: '4x4 මුර ජීප් රථය අසලට ගොස් නගින්න (E)',
    dayLabel: 'දිවා',
    nightLabel: 'රාත්‍රී',
    enterJeep: 'ජීප් එකට නගින්න',
    exitJeep: 'ජීප් එකෙන් බහින්න',
    inspectTracks: 'අලි පා සටහන් පරීක්ෂා කරන්න',
    btnCam: 'කැමරා',
    btnLight: 'ආලෝකය',
    btnHorn: 'හෝන්',
    btnEnter: 'නගින්න',
    btnExit: 'බහින්න',
    btnInspect: 'පරීක්ෂා',
    btnJump: 'පනින්න',
    btnBrake: 'බ්‍රේක්',
    hintMove: 'ගමන්',
    hintLook: 'බලන්න',
    hintCam: 'කැමරා',
    hintInteract: 'ක්‍රියා / ජීප්',
    hintLight: 'ආලෝකය',
    hintHorn: 'හෝන්',
    hintJumpBrake: 'පනින්න/බ්‍රේක්',
    hintTime: 'දිවා/රාත්‍රී',
    settingsTitle: 'මුර සංචාර සැකසුම්',
    setQuality: 'ග්‍රැෆික් තත්ත්වය',
    qualHigh: 'ඉහළ (2048 සෙවනැලි + තෘණ)',
    qualPerf: 'වේගවත් (පැරණි දුරකථන සඳහා)',
    setAudio: 'වනාන්තර හඬ සහ එන්ජිම',
    setVoice: 'වෝකි-ටෝකි රේඩියෝ හඬ',
    setTouch: 'ස්පර්ශ පාලන (Touch)',
    optAuto: 'ස්වයංක්‍රීය',
    optOn: 'සැමවිටම පෙන්වන්න',
    optOff: 'වසා දමන්න',
    setFps: 'FPS අගය පෙන්වන්න',
    setReset: 'සිරවුණාද? කාර්යාලයට යන්න',
    btnReset: 'බීට් කාර්යාලයට යන්න',
    completeTitle: 'මුර සංචාර පරීක්ෂාව සම්පූර්ණයි!',
    completeSub: 'ගලවා ගැනීමේ මෙහෙයුම් සඳහා සූදානම් (Phase 2)',
    completeDesc:
      'කාවන්තිස්ස වැව් නිරීක්ෂණ ස්ථානයේ අලුත් අලි පා සටහන් සටහන් කර මූලස්ථානයට දැනුම් දෙන ලදී. අභයභූමිය නිදහසේ ගවේෂණය කරන්න හෝ රාත්‍රී මුර සංචාරය අත්හදා බලන්න.',
    btnContinue: 'නිදහස් මුර සංචාරයට',
    btnReplay: 'පළමු අදියර නැවත අරඹන්න',
    toastFPV: '👁️ පළමු පුද්ගල දර්ශනය (FPV)',
    toastTPV: '👁️ තෙවන පුද්ගල දර්ශනය (TPV)',
    toastEnterJeep: '🚙 4x4 වනජීවී මුර ජීප් රථයට නැග්ගා',
    toastExitJeep: '🥾 ජීප් රථයෙන් බැස්සා — පයින් ගවේෂණය',
    toastTorchOn: '🔦 විදුලි පන්දම: දැල්වුණා',
    toastTorchOff: '🔦 විදුලි පන්දම: නිවා දැමුවා',
    toastLightsOn: '💡 ජීප් ප්‍රධාන ලාම්පු: දැල්වුණා',
    toastLightsOff: '💡 ජීප් ප්‍රධාන ලාම්පු: නිවා දැමුවා',
    toastNight: '🌙 රාත්‍රී මුර සංචාරය — සඳ එළිය සහ කණාමැදිරියන්',
    toastDay: '☀️ රන්වන් සැඳෑ දිවා කාලය',
    toastReset: '🏠 වනජීවී බීට් කාර්යාලය වෙත පැමිණියා',
    toastMuted: '🔇 රේඩියෝ හඬ නිහඬ කළා',
    toastUnmuted: '🔊 රේඩියෝ හඬ සක්‍රීය කළා',
    cardinals: ['උ', 'ඊ', 'නැ', 'ගි', 'ද', 'නි', 'බ', 'ව'],
  },
};

class VanaRakshakaGame {
  constructor() {
    this.lang = 'en';
    this.started = false;
    this.isFPV = false;
    this.inJeep = false;
    this.nearJeep = false;
    this.quality = 'high';
    this.voiceMuted = false;

    // Camera orbit / look angles
    this.camYaw = Math.PI * 0.58;
    this.camPitch = -0.14;
    this.jeepFpvYawOffset = 0;
    this.jeepFpvPitchOffset = -0.05;
    this.timeSinceManualLook = 99;

    // Smooth camera state (seeded from cinematic title orbit for seamless transition into gameplay!)
    this.curCamPos = new THREE.Vector3(12, 7.5, 22);
    this.curCamLook = new THREE.Vector3(-1, 2.0, 9.5);

    this.fpsFrames = 0;
    this.fpsAccum = 0;

    this._cacheUI();
    this._initThree();

    this.audio = new JungleAudio();
    this.world = new SanctuaryWorld(this.scene);
    this.player = new WildlifeOfficer(this.scene, this.world, this.audio);
    this.jeep = new WildlifePatrolJeep(this.scene, this.world, this.audio);
    this.voice = new RadioVoiceSystem(this.audio);
    this.minimap = new TacticalMinimap(this.world);
    this.missions = new MissionDirector(this.scene, this.world, this.voice, {
      onToast: (msg) => this.showToast(msg),
    });

    this.scene.add(this.camera);
    this.player.attachFpvViewmodelTo(this.camera);

    this.controls = new InputController(this.container, {
      onToggleCamera: () => this.toggleCameraMode(),
      onEnterExitJeep: () => this.handleContextInteract(),
      onToggleLight: () => this.toggleActiveLight(),
      onToggleDayNight: () => this.toggleDayNight(),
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
    this.elCrosshair = document.getElementById('crosshair');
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

    // Start screen selectors
    this.elBtnLangSi = document.getElementById('btn-lang-si');
    this.elBtnLangEn = document.getElementById('btn-lang-en');
    this.elBtnQualHigh = document.getElementById('btn-qual-high');
    this.elBtnQualPerf = document.getElementById('btn-qual-perf');

    // Touch buttons
    this.elTouchJeep = document.getElementById('touch-jeep');
    this.elTouchJeepIcon = document.getElementById('touch-jeep-icon');
    this.elTouchJeepLabel = document.getElementById('touch-jeep-label');
    this.elTouchHorn = document.getElementById('touch-horn');
    this.elTouchJumpIcon = document.getElementById('touch-jump-icon');
    this.elTouchJumpLabel = document.getElementById('touch-jump-label');

    // Settings & Completion modals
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

    this.camera = new THREE.PerspectiveCamera(
      62,
      window.innerWidth / window.innerHeight,
      0.12,
      420
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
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

    // Start Screen Language & Quality Segmented Controls
    this.elBtnLangSi.addEventListener('click', () => this.setLanguage('si'));
    this.elBtnLangEn.addEventListener('click', () => this.setLanguage('en'));
    this.elBtnQualHigh.addEventListener('click', () => this.applyQuality('high'));
    this.elBtnQualPerf.addEventListener('click', () => this.applyQuality('performance'));

    // HUD Quick Buttons
    document.getElementById('btn-lang').addEventListener('click', () => {
      this.setLanguage(this.lang === 'en' ? 'si' : 'en');
    });
    document.getElementById('btn-daynight').addEventListener('click', () => this.toggleDayNight());
    document.getElementById('btn-cam-top').addEventListener('click', () => this.toggleCameraMode());
    document.getElementById('btn-voice-mute').addEventListener('click', () => this.toggleVoiceMute());
    document.getElementById('btn-interact-prompt').addEventListener('click', () => this.handleContextInteract());

    // Settings Modal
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

    // Stage 1 Complete Modal Actions
    document.getElementById('btn-continue-patrol').addEventListener('click', () => {
      this.elCompleteModal.classList.add('hidden');
    });
    document.getElementById('btn-replay-mission').addEventListener('click', () => {
      this.elCompleteModal.classList.add('hidden');
      this.resetToBeatOffice();
      this.missions.startStage1();
    });
  }

  startPatrol() {
    this.audio.init();
    this.audio.playClick(true);
    this.started = true;
    this.elStartScreen.classList.add('hidden');
    this.elHudTop.classList.remove('hidden');
    this.controls.setActive(true);
    this.camYaw = this.player.yaw;
    this.camPitch = -0.13;
    this._syncModeHUD();
    this.missions.startStage1();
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
    // Cap pixel ratio at 1.5 for crisp mobile & desktop 50-60 FPS
    this.renderer.setPixelRatio(Math.min(dpr, this.quality === 'performance' ? 1.0 : 1.5));
    this.world.setQuality(this.quality);

    if (this.elSelectQuality) this.elSelectQuality.value = this.quality;
    this.elBtnQualHigh?.classList.toggle('active', this.quality === 'high');
    this.elBtnQualPerf?.classList.toggle('active', this.quality === 'performance');
  }

  t(key) {
    return I18N[this.lang][key] ?? I18N.en[key] ?? key;
  }

  setLanguage(lang) {
    this.lang = lang === 'si' ? 'si' : 'en';
    this.audio.playClick(false);
    this._applyLanguage();
  }

  _applyLanguage() {
    document.documentElement.lang = this.lang === 'si' ? 'si' : 'en';
    this.elLangLabel.textContent = this.lang === 'en' ? 'සිං' : 'EN';
    this.elBtnLangSi?.classList.toggle('active', this.lang === 'si');
    this.elBtnLangEn?.classList.toggle('active', this.lang === 'en');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && I18N[this.lang][key]) {
        el.textContent = I18N[this.lang][key];
      }
    });

    this.voice.setLanguage(this.lang);
    this.missions.setLanguage(this.lang);
    this._syncModeHUD();
    this._syncDayNightButton();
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
    this.elCrosshair.classList.toggle('hidden', !(this.isFPV && !this.inJeep && this.started));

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

  // Unified contextual E / Tap action: inspect mission target OR enter/exit 4x4 Jeep
  handleContextInteract() {
    if (this.missions.canInspectTarget()) {
      this.audio.playClick(true);
      this.missions.triggerInspectAction();
      return;
    }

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
    this.missions.onBoardJeep();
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
      this.missions.onDismountJeep();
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
      this.elInteractPrompt.classList.add('hidden');
    } else {
      this.elModeIcon.textContent = '🥾';
      this.elModeLabel.textContent = this.t('modeFoot');
      this.elSpeedPill.classList.add('hidden');
      this.elTouchHorn.classList.add('hidden');
      this.elTouchJumpIcon.textContent = '⬆️';
      this.elTouchJumpLabel.textContent = this.t('btnJump');
    }

    this.elCrosshair.classList.toggle('hidden', !(this.isFPV && !this.inJeep && this.started));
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
      const center = new THREE.Vector3(2, 2.2, 4);
      desiredPos.set(center.x + Math.cos(t) * 20, center.y + 6.8, center.z + Math.sin(t) * 20);
      desiredLook.set(center.x + 4, 1.4, center.z - 6);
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
        const dist = 4.15;
        const shoulderRight = 0.42;
        const rightX = -Math.cos(this.camYaw);
        const rightZ = Math.sin(this.camYaw);
        const horiz = Math.cos(this.camPitch) * dist;

        desiredPos.set(
          this.player.position.x - Math.sin(this.camYaw) * horiz + rightX * shoulderRight,
          this.player.position.y + 1.95 - Math.sin(this.camPitch) * dist,
          this.player.position.z - Math.cos(this.camYaw) * horiz + rightZ * shoulderRight
        );

        const groundAtCam = this.world.getHeightAt(desiredPos.x, desiredPos.z);
        if (desiredPos.y < groundAtCam + 0.55) desiredPos.y = groundAtCam + 0.55;

        desiredLook.set(
          this.player.position.x + Math.sin(this.camYaw) * 2.5 + rightX * 0.25,
          this.player.position.y + 1.48 + Math.sin(this.camPitch) * 1.4,
          this.player.position.z + Math.cos(this.camYaw) * 2.5 + rightZ * 0.25
        );
      }
    }

    const lerpRate = Math.min(1, dt * 8.5);
    this.curCamPos.lerp(desiredPos, lerpRate);
    this.curCamLook.lerp(desiredLook, lerpRate);
    this.camera.position.copy(this.curCamPos);
    this.camera.lookAt(this.curCamLook);
  }

  _updateCompassPromptsAndRadar(dt, focusPos) {
    this.elLocationLabel.textContent = this.world.getNearestLocation(focusPos.x, focusPos.z, this.lang);

    if (this.inJeep) {
      this.elSpeedValue.textContent = String(this.jeep.getSpeedKmh());
    }

    // Contextual Interact Prompt (Elephant Footprints Inspection OR Enter Jeep)
    if (!this.inJeep) {
      const canInspect = this.missions.canInspectTarget();
      const distToJeep = this.player.position.distanceTo(this.jeep.position);
      this.nearJeep = distToJeep <= 4.35;

      if (canInspect) {
        this.elInteractIcon.textContent = '🐾';
        this.elInteractText.textContent = this.t('inspectTracks');
        this.elInteractPrompt.classList.remove('hidden');
        this.elTouchJeepIcon.textContent = '🐾';
        this.elTouchJeepLabel.textContent = this.t('btnInspect');
        this.elTouchJeep.classList.remove('hidden');
      } else if (this.nearJeep) {
        this.elInteractIcon.textContent = '🚙';
        this.elInteractText.textContent = this.t('enterJeep');
        this.elInteractPrompt.classList.remove('hidden');
        this.elTouchJeepIcon.textContent = '🚙';
        this.elTouchJeepLabel.textContent = this.t('btnEnter');
        this.elTouchJeep.classList.remove('hidden');
      } else {
        this.elInteractPrompt.classList.add('hidden');
        this.elTouchJeep.classList.add('hidden');
      }
    } else {
      this.nearJeep = false;
    }

    // Compass heading (0 = North / -Z, +PI/2 = East / +X)
    const lookVec = new THREE.Vector3();
    this.camera.getWorldDirection(lookVec);
    const headingRad = Math.atan2(lookVec.x, -lookVec.z);
    const headingDeg = (headingRad * (180 / Math.PI) + 360) % 360;

    // Update Circular Tactical Radar Minimap
    const activeWp = this.missions.getActiveWaypoint(this.jeep.position);
    this.minimap.update(dt, {
      focusPos,
      headingRad,
      jeepPos: this.jeep.position,
      inJeep: this.inJeep,
      waypointPos: activeWp,
    });

    // Update Top Compass Ribbon
    const cardinals = this.t('cardinals');
    const items = [];
    for (let i = 0; i < 8; i++) {
      items.push({
        deg: i * 45,
        label: cardinals[i],
        cls: i === 0 ? 'cardinal north' : i % 2 === 0 ? 'cardinal' : '',
      });
    }
    if (activeWp) {
      const dx = activeWp.x - focusPos.x;
      const dz = activeWp.z - focusPos.z;
      if (Math.hypot(dx, dz) > 4) {
        items.push({ deg: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, label: '⭐', cls: 'poi' });
      }
    }
    for (const lm of this.world.landmarks) {
      const dx = lm.x - focusPos.x;
      const dz = lm.z - focusPos.z;
      if (Math.hypot(dx, dz) > 10) {
        items.push({ deg: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, label: lm.icon, cls: 'poi' });
      }
    }
    if (!this.inJeep) {
      const dx = this.jeep.position.x - focusPos.x;
      const dz = this.jeep.position.z - focusPos.z;
      if (Math.hypot(dx, dz) > 5) {
        items.push({ deg: (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, label: '🚙', cls: 'poi' });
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
      this.player.update(dt, input, this.camYaw, this.camPitch, this.camera);
    }

    const focusPos = this.inJeep ? this.jeep.position : this.player.position;
    this.world.update(dt, focusPos);
    this._updateCamera(dt, input);

    if (this.started) {
      this.missions.update(dt, {
        focusPos,
        playerPos: this.player.position,
        jeepPos: this.jeep.position,
        inJeep: this.inJeep,
      });
      this._updateCompassPromptsAndRadar(dt, focusPos);
    }

    this.audio.update(dt, {
      nightFactor: this.world.nightFactor,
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
