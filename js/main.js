// Vana Rakshaka: Legacy of Kavantissa — Director's Cut v2.0
// Main Orchestrator — Real Spoken Sinhala AI Audio + Walkie-Talkie DSP, Adaptive BGM +
// 4x4 Jeep Retro Cassette/Radio Player, 6 In-Engine 3D Video-Style Cutscenes, Dense Deep
// Sri Lankan Jungle, Gunshot-Wounded Kavantissa & Vet Floodlight Rescue, Unified 5-Mission
// Campaign with Auto-Save + Mission Select, Collapsible Mobile HUD, Live Cloud Top-20
// Leaderboard, and Viral WhatsApp Status Certificate.

import * as THREE from 'three';
import { JungleAudio } from './audio.js';
import { MusicEngine } from './music.js';
import { SanctuaryWorld } from './world.js';
import { WildlifeOfficer } from './player.js';
import { WildlifePatrolJeep } from './jeep.js';
import { InputController } from './controls.js';
import { RadioVoiceSystem } from './voice.js';
import { TacticalMinimap } from './minimap.js';
import { MissionDirector } from './missions.js';
import { CutsceneManager } from './cutscenes.js';
import { SurvivalHUD } from './hud.js';
import { WeaponSystem } from './weapons.js';
import { WildlifeManager } from './wildlife.js';
import { IllegalLoggersManager } from './loggers.js';
import { PoacherCampManager } from './poachers.js';
import { WildlifeLoreSystem } from './lore.js';
import { KavantissaFinaleManager } from './kavantissa.js';
import {
  getSavedPlayerName,
  savePlayerName,
  getRankInfo,
  fetchLeaderboard,
  submitScore,
} from './leaderboard.js';
import { downloadCertificatePNG, shareCertificate } from './certificate.js';

const LOADING_TIPS = [
  '💡 ඉඟිය: 4x4 ජීප් එකේ 📻 බට්න් එකෙන් ඔබේම MP3 සින්දු හෝ කැසට් ප්ලේ කරන්න!',
  '💡 ඉඟිය: සතුන් පන්නන්න අලි වෙඩි තුවක්කුව (🧨) විතරක් පාවිච්චි කරන්න — පිස්ටලයෙන් වෙඩි තියන්න එපා!',
  '💡 ඉඟිය: 🧰 පාලන මෙනුවෙන් මෙහෙයුම් 1–5 තෝරන්න සහ සිංහල වොයිස් පරීක්ෂා කරන්න',
  '💡 ඉඟිය: කැමරාව මාරු කිරීමට 👁️ බට්න් එක (හෝ V) ඔබන්න',
];

const I18N = {
  si: {
    gameSubtitle: 'කාවන්තිස්ස උපහාර මෙහෙයුම · Director’s Cut v2.0',
    startDesc:
      'වනජීවී නිලධාරියෙක් වී 4x4 ජීප් එකෙන් ඝන කැලේ මුර සංචාරය කරන්න, හොර දැව ජාවාරම්කරුවන් සහ රාත්‍රී දඩයක්කරුවන් අල්ලන්න, පශු වෛද්‍ය කණ්ඩායමත් එක්ක වෙඩි වැදුණු කාවන්තිස්ස දළ ඇතා බේරාගන්න!',
    startQualLabel: 'ග්‍රැෆික්:',
    qualBtnHigh: 'ඉහළ (High)',
    qualBtnLow: 'වේගවත් (Low)',
    btnStart: 'මෙහෙයුම අරඹන්න',
    startFoot: 'පරිගණක: WASD + මවුස් + 1/2/3 ආයුධ · ජංගම: ජොයිස්ටික් + ස්පර්ශ පාලන',
    drawerTitle: '🧰 පාලන සහ සැකසුම්',
    dayLabel: 'දිවා',
    nightLabel: 'රාත්‍රී',
    lblMuteVoice: 'හඬ / Voice',
    lblFullscreen: 'Fullscreen',
    lblTop20: 'Top 20',
    lblJeepRadio: 'ජීප් කැසට්',
    lblTestVoice: 'වොයිස් පරීක්ෂාව',
    lblMissionSelect: '🗺️ මෙහෙයුම් තෝරන්න (Missions 1–5)',
    setCleanView: '👁️‍🗨️ ස්ක්‍රීන් පිරිසිදු කරන්න (Clean View)',
    setQuality: 'ග්‍රැෆික් තත්ත්වය',
    qualHigh: 'ඉහළ (High)',
    qualLow: 'වේගවත් (Low)',
    setSensitivity: 'කැමරා වේගය',
    setAudio: 'සමස්ත ශබ්දය (Master)',
    setTouch: 'ස්පර්ශ පාලන',
    optAuto: 'ස්වයංක්‍රීය',
    optOn: 'පෙන්වන්න',
    optOff: 'වසන්න',
    setFps: 'FPS පෙන්වන්න',
    btnReset: '🏠 බීට්ටු කාර්යාලයට ආපසු යන්න',
    enterJeep: 'නගින්න',
    loadJeep: 'සැකකරුවන් නංවන්න',
    collectArmory: 'ආයුධ ගන්න',
    talkFarmer: 'ගොවි මාමා හමුවන්න',
    rescueDeer: 'මුවා බේරාගන්න',
    arrestLogger: 'අත්අඩංගුවට ගන්න',
    seizeRifle: 'හොර තුවක්කුව ගන්න',
    handoverPolice: 'පොලිසියට භාර දෙන්න',
    hintMove: 'ගමන්',
    hintWeapons: 'ආයුධ',
    hintFire: 'වෙඩි',
    hintReload: 'රීලෝඩ්',
    hintInteract: 'ක්‍රියා',
    hintCam: 'කැමරා',
    hintLight: 'ආලෝකය',
    completeBadge: '🏆 කාවන්තිස්ස උපහාර මෙහෙයුම සම්පූර්ණයි!',
    completeTitle: 'වනරක්ෂක මෙහෙයුම සාර්ථකයි!',
    repLoggers: 'අත්අඩංගුවට ගත් ජාවාරම්කරුවන් + දඩයක්කරුවන්',
    repElephant: 'වන අලියා + මුවා බේරාගැනීම',
    repKavantissa: 'කාවන්තිස්ස ඇතා බේරාගැනීම',
    repTime: 'ගතවූ කාලය',
    repTotal: 'මුළු ලකුණු',
    btnContinue: 'නිදහස් මුර සංචාරයට',
    btnReplay: 'නැවත ප්ලේ කරන්න',
    toastFPV: '👁️ පළමු පුද්ගල (FPV)',
    toastTPV: '👁️ තෙවන පුද්ගල (TPV)',
    toastEnterJeep: '🚙 4x4 ජීප් රථයට නැග්ගා · 📻 කැසට් සූදානම්',
    toastExitJeep: '🥾 ජීප් රථයෙන් බැස්සා',
    toastTorchOn: '🔦 ටෝච්: ON',
    toastTorchOff: '🔦 ටෝච්: OFF',
    toastLightsOn: '💡 ජීප් ලයිට්: ON',
    toastLightsOff: '💡 ජීප් ලයිට්: OFF',
    toastNight: '🌙 රාත්‍රී මුර සංචාරය',
    toastDay: '☀️ රන්වන් සැඳෑ දිවා කාලය',
    toastReset: '🏠 බීට්ටු කාර්යාලයට ආවා',
    toastMuted: '🔇 හඬ නිහඬ කළා',
    toastUnmuted: '🔊 හඬ සක්‍රීය කළා',
    toastVoiceTest: '🎙️ සිංහල වෝකි-ටෝකි හඬ පරීක්ෂාව...',
    toastSlotLocked: '🔒 මුලින්ම බීට්ටු කාර්යාලයෙන් ආයුධ ගන්න!',
    toastCertSaved: '📥 WhatsApp Status සහතිකය බාගත වුණා!',
    toastShared: '📲 සහතිකය බෙදාගන්න සූදානම්!',
    cardinals: ['උ', 'ඊ', 'නැ', 'ගි', 'ද', 'නි', 'බ', 'ව'],
  },
  en: {
    gameSubtitle: 'Legacy of Kavantissa · Director’s Cut v2.0',
    startDesc:
      'Step into the boots of a Sri Lankan DWC Officer! Patrol dense canopy trails by 4x4 Jeep, arrest illegal loggers & night poachers, and save gunshot-wounded Tusker Kavantissa alongside the Wildlife Vet Team!',
    startQualLabel: 'Graphics:',
    qualBtnHigh: 'High',
    qualBtnLow: 'Low (Mobile)',
    btnStart: 'START PATROL',
    startFoot: 'Desktop: WASD + Mouse + 1/2/3 Weapons · Mobile: Joystick + Touch',
    drawerTitle: '🧰 Tools & Settings',
    dayLabel: 'Day',
    nightLabel: 'Night',
    lblMuteVoice: 'Voice',
    lblFullscreen: 'Fullscreen',
    lblTop20: 'Top 20',
    lblJeepRadio: 'Jeep Radio',
    lblTestVoice: 'Test Voice',
    lblMissionSelect: '🗺️ Mission Select (1–5)',
    setCleanView: '👁️‍🗨️ Clean View (Hide HUD)',
    setQuality: 'Graphics Quality',
    qualHigh: 'High',
    qualLow: 'Low (Max FPS)',
    setSensitivity: 'Camera Speed',
    setAudio: 'Master Sound',
    setTouch: 'Touch Controls',
    optAuto: 'Auto',
    optOn: 'Show',
    optOff: 'Hide',
    setFps: 'Show FPS',
    btnReset: '🏠 Reset to Beat Office',
    enterJeep: 'Enter Jeep',
    loadJeep: 'Load Suspects',
    collectArmory: 'Get Weapons',
    talkFarmer: 'Talk to Farmer',
    rescueDeer: 'Free Deer',
    arrestLogger: 'Arrest',
    seizeRifle: 'Seize Rifle',
    handoverPolice: 'Hand Over',
    hintMove: 'Move',
    hintWeapons: 'Weapons',
    hintFire: 'Fire',
    hintReload: 'Reload',
    hintInteract: 'Interact',
    hintCam: 'Cam',
    hintLight: 'Light',
    completeBadge: '🏆 LEGACY OF KAVANTISSA COMPLETE!',
    completeTitle: 'Mission Accomplished!',
    repLoggers: 'Loggers & Poachers Arrested',
    repElephant: 'Wild Elephant + Deer Saved',
    repKavantissa: 'Kavantissa Tusker Rescued',
    repTime: 'Completion Time',
    repTotal: 'Total Score',
    btnContinue: 'Continue Free Patrol',
    btnReplay: 'Play Again',
    toastFPV: '👁️ First-Person (FPV)',
    toastTPV: '👁️ Third-Person (TPV)',
    toastEnterJeep: '🚙 Boarded 4x4 Jeep · 📻 Radio Ready',
    toastExitJeep: '🥾 Dismounted Jeep',
    toastTorchOn: '🔦 Torch: ON',
    toastTorchOff: '🔦 Torch: OFF',
    toastLightsOn: '💡 Headlights: ON',
    toastLightsOff: '💡 Headlights: OFF',
    toastNight: '🌙 Night Ops',
    toastDay: '☀️ Golden Hour Day',
    toastReset: '🏠 Returned to Beat Office',
    toastMuted: '🔇 Voice Muted',
    toastUnmuted: '🔊 Voice Enabled',
    toastVoiceTest: '🎙️ Testing Sinhala Walkie-Talkie Audio...',
    toastSlotLocked: '🔒 Collect weapons at Beat Office first!',
    toastCertSaved: '📥 Certificate PNG downloaded!',
    toastShared: '📲 Certificate ready to share!',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
};

function formatTimeSec(sec) {
  const s = Math.max(1, Math.round(sec || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

class VanaRakshakaGame {
  constructor() {
    this.lang = 'si';
    this.started = false;
    this.isFPV = false;
    this.inJeep = false;
    this.nearJeep = false;
    this.voiceMuted = false;
    this.rotateDismissed = false;
    this.playerName = getSavedPlayerName();
    this.lastVictoryStats = null;

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth <= 820;
    this.quality = isMobile ? 'low' : 'high';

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
    this._bootWithProgress();
  }

  _setLoadProgress(pct, statusText) {
    if (this.elLoadFill) this.elLoadFill.style.width = `${pct}%`;
    if (this.elLoadPct) this.elLoadPct.textContent = `${pct}%`;
    if (this.elLoadStatus && statusText) this.elLoadStatus.textContent = statusText;
  }

  async _bootWithProgress() {
    let tipIdx = 0;
    const tipTimer = setInterval(() => {
      tipIdx = (tipIdx + 1) % LOADING_TIPS.length;
      if (this.elLoadTip) this.elLoadTip.textContent = LOADING_TIPS[tipIdx];
    }, 2400);

    const nextTick = () => new Promise((r) => requestAnimationFrame(() => r()));

    this._setLoadProgress(16, '3D එන්ජිම සහ ආලෝකකරණය සකසමින්...');
    await nextTick();
    this._initThree();

    this._setLoadProgress(42, 'ඝන වනාන්තරය, ගැමි පැල සහ වැව නිර්මාණය වෙමින්...');
    await nextTick();
    this.audio = new JungleAudio();
    this.music = new MusicEngine(this.audio);
    this.hud = new SurvivalHUD();
    this.lore = new WildlifeLoreSystem(this.audio);
    this.world = new SanctuaryWorld(this.scene);

    this._setLoadProgress(68, 'වනජීවී නිලධාරියා, 4x4 ජීප් රථය සහ සිංහල හඬ සකසමින්...');
    await nextTick();
    this.player = new WildlifeOfficer(this.scene, this.world, this.audio);
    this.jeep = new WildlifePatrolJeep(this.scene, this.world, this.audio);
    this.voice = new RadioVoiceSystem(this.audio);
    this.voice.onVoiceActivity = (speaking) => this.music.setDucking(speaking);
    this.minimap = new TacticalMinimap(this.world);

    this._setLoadProgress(88, 'වන සතුන්, දඩයක්කාර කඳවුර සහ කාවන්තිස්ස ඇතා සූදානම් කරමින්...');
    await nextTick();
    this.weapons = new WeaponSystem(this.scene, this.camera, this.player, this.audio, this.voice, this.hud);
    this.wildlife = new WildlifeManager(this.scene, this.world, this.audio, this.voice, this.hud, this.lore);
    this.loggers = new IllegalLoggersManager(this.scene, this.world, this.audio, this.voice, this.hud);
    this.poachers = new PoacherCampManager(this.scene, this.world, this.audio, this.voice, this.hud);
    this.kavantissa = new KavantissaFinaleManager(this.scene, this.world, this.audio, this.voice, this.hud, this.lore);
    this.cutscenes = new CutsceneManager(
      this.camera,
      this.world,
      this.player,
      this.jeep,
      this.kavantissa,
      this.voice,
      this.music
    );
    this.missions = new MissionDirector(
      this.scene,
      this.world,
      this.voice,
      this.hud,
      this.audio,
      this.music,
      this.cutscenes,
      {
        onMissionVictory: (stats) => this._handleMissionVictory(stats),
        onMissionProgressChanged: (cur) => this._syncMissionSelectButtons(cur),
      }
    );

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
      onToggleWeaponFan: () => this.hud.toggleWeaponFan(),
      onCloseWeaponFan: () => this.hud.closeWeaponFan(),
      onHornChange: (on) => {
        if (this.inJeep) this.audio.setHorn(on);
        else this.audio.setHorn(false);
      },
    });

    this._bindUIEvents();
    this._applyLanguage();
    this.applyQuality(this.quality);
    this._syncMissionSelectButtons(1);

    if (this.elNameInput) {
      this.elNameInput.value = localStorage.getItem('vr_player_name_v1') || '';
    }

    this._setLoadProgress(100, 'සියල්ල සූදානම්! සුබ මුර සංචාරයක්!');
    window.VanaRakshaka = this;

    this.clock = new THREE.Clock();
    this._animate();

    setTimeout(() => {
      clearInterval(tipTimer);
      if (this.elLoadScreen) {
        this.elLoadScreen.classList.add('fade-out');
        setTimeout(() => this.elLoadScreen.classList.add('hidden'), 520);
      }
    }, 340);
  }

  _cacheUI() {
    this.elLoadScreen = document.getElementById('loading-screen');
    this.elLoadFill = document.getElementById('loading-bar-fill');
    this.elLoadPct = document.getElementById('loading-percent');
    this.elLoadStatus = document.getElementById('loading-status');
    this.elLoadTip = document.getElementById('loading-tip');

    this.container = document.getElementById('game-container');
    this.elStartScreen = document.getElementById('start-screen');
    this.elNameInput = document.getElementById('player-name-input');
    this.elHudTop = document.getElementById('hud-top');
    this.elInteractPrompt = document.getElementById('interact-prompt');
    this.elInteractText = document.getElementById('interact-text');
    this.elInteractIcon = document.getElementById('interact-icon');
    this.elToastContainer = document.getElementById('toast-container');

    this.elSpeedPill = document.getElementById('speed-pill');
    this.elSpeedValue = document.getElementById('speed-value');
    this.elFpsPill = document.getElementById('fps-pill');
    this.elFpsValue = document.getElementById('fps-value');
    this.elMpHeading = document.getElementById('mp-heading');
    this.elRotateChip = document.getElementById('rotate-hint-chip');

    this.elToolsBackdrop = document.getElementById('tools-backdrop');
    this.elToolsDrawer = document.getElementById('tools-drawer');
    this.elDayNightIcon = document.getElementById('daynight-icon');
    this.elDayNightLabel = document.getElementById('daynight-label');
    this.elLangLabel = document.getElementById('lang-label');
    this.elCamModeLabel = document.getElementById('cam-mode-label');
    this.elVoiceMuteIcon = document.getElementById('voice-mute-icon');
    this.elToggleCleanView = document.getElementById('toggle-clean-view');

    this.elBtnLangSi = document.getElementById('btn-lang-si');
    this.elBtnLangEn = document.getElementById('btn-lang-en');
    this.elBtnQualHigh = document.getElementById('btn-qual-high');
    this.elBtnQualLow = document.getElementById('btn-qual-low');

    this.elCompleteModal = document.getElementById('mission-complete-modal');
    this.elLbModal = document.getElementById('leaderboard-modal');
    this.elLbList = document.getElementById('lb-list');
    this.elLbSource = document.getElementById('lb-source-badge');

    this.elSelectQuality = document.getElementById('select-quality');
    this.elSliderSens = document.getElementById('slider-sensitivity');
    this.elValSens = document.getElementById('val-sensitivity');
    this.elToggleAudio = document.getElementById('toggle-audio');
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
      this._updateRotateChipVisibility();
    });
  }

  openToolsDrawer() {
    this.elToolsBackdrop.classList.remove('hidden');
    this.elToolsDrawer.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock?.();
  }

  closeToolsDrawer() {
    this.elToolsBackdrop.classList.add('hidden');
    this.elToolsDrawer.classList.add('hidden');
  }

  _updateRotateChipVisibility() {
    if (!this.elRotateChip) return;
    const isNarrowPortrait =
      this.started && !this.rotateDismissed && window.innerWidth <= 560 && window.innerHeight > window.innerWidth;
    this.elRotateChip.classList.toggle('hidden', !isNarrowPortrait);
  }

  _syncMissionSelectButtons(activeMission) {
    document.querySelectorAll('#mission-select-grid .ms-btn').forEach((btn) => {
      const m = Number(btn.getAttribute('data-mission'));
      btn.classList.toggle('active', m === activeMission);
    });
  }

  _bindUIEvents() {
    document.getElementById('btn-start-game').addEventListener('click', () => this.startPatrol());
    this.elBtnLangSi.addEventListener('click', () => this.setLanguage('si'));
    this.elBtnLangEn.addEventListener('click', () => this.setLanguage('en'));
    this.elBtnQualHigh.addEventListener('click', () => this.applyQuality('high'));
    this.elBtnQualLow.addEventListener('click', () => this.applyQuality('low'));

    this.elNameInput?.addEventListener('input', (e) => {
      this.playerName = savePlayerName(e.target.value);
    });

    document.getElementById('btn-tools-toggle').addEventListener('click', () => this.openToolsDrawer());
    document.getElementById('btn-close-drawer').addEventListener('click', () => this.closeToolsDrawer());
    this.elToolsBackdrop.addEventListener('click', () => this.closeToolsDrawer());

    this.elRotateChip?.addEventListener('click', () => {
      this.rotateDismissed = true;
      this.elRotateChip.classList.add('hidden');
    });

    this.elToggleCleanView.addEventListener('change', (e) => {
      document.body.classList.toggle('clean-view', e.target.checked);
    });

    document.getElementById('btn-fullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      this.closeToolsDrawer();
    });

    document.getElementById('btn-drawer-cam').addEventListener('click', () => {
      this.toggleCameraMode();
      this.closeToolsDrawer();
    });

    document.getElementById('btn-drawer-lb').addEventListener('click', () => {
      this.closeToolsDrawer();
      this.openLeaderboard();
    });

    // Jeep Cassette / Radio Player toggle inside drawer
    document.getElementById('btn-drawer-radio')?.addEventListener('click', () => {
      this.closeToolsDrawer();
      this.music.toggleDeck();
    });

    // Test Sinhala Walkie-Talkie Voice button (plays m5_radio_check.mp3!)
    document.getElementById('btn-test-voice')?.addEventListener('click', () => {
      this.audio.init();
      this.audio.ctx?.resume?.().catch(() => {});
      this.closeToolsDrawer();
      this.voice.say('m5_radio_check', { interrupt: true });
      this.showToast(this.t('toastVoiceTest'));
    });

    // 5-Mission Select buttons inside drawer
    document.querySelectorAll('#mission-select-grid .ms-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = Number(btn.getAttribute('data-mission'));
        this.closeToolsDrawer();
        this.missions.jumpToMission(m, {
          player: this.player,
          jeep: this.jeep,
          weapons: this.weapons,
          wildlife: this.wildlife,
          loggers: this.loggers,
          poachers: this.poachers,
          kavantissa: this.kavantissa,
          exitJeepFn: (silent) => this.exitJeep(silent),
        });
        this.camYaw = this.player.yaw;
        this.camPitch = -0.14;
        this._syncDayNightButton();
      });
    });

    document.getElementById('btn-start-leaderboard').addEventListener('click', () => this.openLeaderboard());
    document.getElementById('btn-victory-leaderboard').addEventListener('click', () => this.openLeaderboard());
    document.getElementById('btn-close-lb').addEventListener('click', () => this.elLbModal.classList.add('hidden'));
    this.elLbModal.addEventListener('click', (e) => {
      if (e.target === this.elLbModal) this.elLbModal.classList.add('hidden');
    });

    document.getElementById('btn-download-cert').addEventListener('click', () => {
      const stats = this.lastVictoryStats || this._buildCurrentStats();
      downloadCertificatePNG(stats);
      this.showToast(this.t('toastCertSaved'));
    });
    document.getElementById('btn-share-cert').addEventListener('click', async () => {
      const stats = this.lastVictoryStats || this._buildCurrentStats();
      await shareCertificate(stats);
      this.showToast(this.t('toastShared'));
    });

    document.getElementById('btn-lang').addEventListener('click', () => {
      this.setLanguage(this.lang === 'si' ? 'en' : 'si');
    });
    document.getElementById('btn-daynight').addEventListener('click', () => this.toggleDayNight());
    document.getElementById('btn-voice-mute').addEventListener('click', () => this.toggleVoiceMute());
    document.getElementById('btn-interact-prompt').addEventListener('click', () => this.handleContextInteract());

    this.elSelectQuality.addEventListener('change', (e) => this.applyQuality(e.target.value));
    this.elSliderSens.addEventListener('input', (e) => {
      const val = parseFloat(e.target.value) || 1.0;
      this.controls.setSensitivity(val);
      if (this.elValSens) this.elValSens.textContent = `${val.toFixed(1)}x`;
    });
    this.elToggleAudio.addEventListener('change', (e) => {
      this.audio.setEnabled(e.target.checked);
      this.music.setEnabled(e.target.checked);
    });
    this.elSelectTouch.addEventListener('change', (e) => this.controls.setTouchMode(e.target.value));
    this.elToggleFps.addEventListener('change', (e) => {
      this.elFpsPill.classList.toggle('hidden', !e.target.checked);
    });
    document.getElementById('btn-reset-pos').addEventListener('click', () => {
      this.resetToBeatOffice();
      this.closeToolsDrawer();
    });

    document.getElementById('btn-continue-patrol').addEventListener('click', () => {
      this.elCompleteModal.classList.add('hidden');
    });
    document.getElementById('btn-replay-mission').addEventListener('click', () => {
      this.elCompleteModal.classList.add('hidden');
      this.restartCampaign();
    });
  }

  _buildCurrentStats() {
    return {
      playerName: this.playerName,
      score: this.hud.score,
      rescuedCount: 1 + (this.wildlife.deer.state === 'rescued' ? 1 : 0) + (this.wildlife.elephant.state === 'deterred' ? 1 : 0),
      arrestedCount: this.loggers.getArrestedCount() + this.poachers.getArrestedCount(),
      timeSec: this.missions.getElapsedSeconds(),
    };
  }

  async _handleMissionVictory(stats) {
    this.playerName = savePlayerName(this.elNameInput?.value || this.playerName);
    const rankObj = getRankInfo(stats.score, this.lang);

    this.lastVictoryStats = {
      playerName: this.playerName,
      score: stats.score,
      rescuedCount: stats.rescuedCount,
      arrestedCount: stats.arrestedCount,
      timeSec: stats.timeSec,
    };

    await submitScore({
      name: this.playerName,
      score: stats.score,
      rank: rankObj.si,
      timeSec: stats.timeSec,
    });

    const elRank = document.getElementById('complete-rank-pill');
    const elLog = document.getElementById('rep-loggers');
    const elEle = document.getElementById('rep-elephant');
    const elKav = document.getElementById('rep-kavantissa');
    const elTime = document.getElementById('rep-time');
    const elScore = document.getElementById('rep-score');

    if (elRank) elRank.textContent = rankObj.label;
    if (elLog) elLog.textContent = `${stats.arrestedCount} / 5`;
    if (elEle) elEle.textContent = `${stats.elephantDeterred ? '🐘 ✓' : '—'} · ${stats.deerRescued ? '🦌 ✓' : '—'}`;
    if (elKav) elKav.textContent = '🐘 ✓ (+850)';
    if (elTime) elTime.textContent = formatTimeSec(stats.timeSec);
    if (elScore) elScore.textContent = String(stats.score);

    this.elCompleteModal.classList.remove('hidden');
  }

  async openLeaderboard() {
    this.elLbModal.classList.remove('hidden');
    this.elLbList.innerHTML = '<div class="lb-loading">ලකුණු පුවරුව පූරණය වෙමින් පවතී...</div>';

    const { online, top } = await fetchLeaderboard();
    this.elLbSource.textContent = online ? '🌐 සජීවී Top 20' : '📁 දේශීය Top 20';

    const curName = savePlayerName(this.elNameInput?.value || this.playerName);
    const medals = ['🥇', '🥈', '🥉'];

    this.elLbList.innerHTML = '';
    top.forEach((row, idx) => {
      const div = document.createElement('div');
      const isMe = row.name.toLowerCase() === curName.toLowerCase();
      div.className = `lb-row${isMe ? ' highlight-me' : ''}`;

      const posEl = document.createElement('div');
      posEl.className = 'lb-pos';
      posEl.textContent = idx < 3 ? medals[idx] : `#${idx + 1}`;

      const infoEl = document.createElement('div');
      infoEl.className = 'lb-info';
      const nameEl = document.createElement('div');
      nameEl.className = 'lb-name';
      nameEl.textContent = row.name;
      const rankEl = document.createElement('div');
      rankEl.className = 'lb-rank';
      rankEl.textContent = `${row.rank || 'වනජීවී මිතුරා'} · ${formatTimeSec(row.timeSec)}`;
      infoEl.append(nameEl, rankEl);

      const scoreEl = document.createElement('div');
      scoreEl.className = 'lb-score';
      scoreEl.textContent = String(row.score);

      div.append(posEl, infoEl, scoreEl);
      this.elLbList.appendChild(div);
    });
  }

  startPatrol() {
    this.playerName = savePlayerName(this.elNameInput?.value || this.playerName);
    // Unlock Web Audio Context immediately on user tap/click so Sinhala MP3 voices play 100%!
    this.audio.init();
    this.audio.ctx?.resume?.().catch(() => {});
    this.music.init();
    this.audio.playClick(true);

    this.started = true;
    this.elStartScreen.classList.add('hidden');
    this.elHudTop.classList.remove('hidden');
    this.controls.setActive(true);
    this.camYaw = Math.PI * 1.45;
    this.camPitch = -0.14;
    this._syncModeHUD();
    this._updateRotateChipVisibility();
    this.missions.startCampaign();
  }

  restartCampaign() {
    if (this.inJeep) this.exitJeep(true);
    this.player.resetToBeatOffice();
    this.jeep.resetToBeatOffice();
    this.hud.reset();
    this.weapons.reset();
    this.wildlife.reset();
    this.loggers.reset();
    this.poachers.reset();
    this.kavantissa.reset();
    this.lore.reset();
    this.missions.startCampaign();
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
    this.quality = level === 'low' || level === 'performance' ? 'low' : 'high';
    const dpr = window.devicePixelRatio || 1;
    this.renderer.setPixelRatio(Math.min(dpr, this.quality === 'low' ? 1.0 : 1.5));
    this.world.setQuality(this.quality);

    if (this.elSelectQuality) this.elSelectQuality.value = this.quality;
    this.elBtnQualHigh?.classList.toggle('active', this.quality === 'high');
    this.elBtnQualLow?.classList.toggle('active', this.quality === 'low');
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
    this.elLangLabel.textContent = this.lang === 'si' ? 'EN / සිං' : 'සිං / EN';
    this.elBtnLangSi?.classList.toggle('active', this.lang === 'si');
    this.elBtnLangEn?.classList.toggle('active', this.lang === 'en');

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && I18N[this.lang][key]) el.textContent = I18N[this.lang][key];
    });

    this.hud.setLanguage(this.lang);
    this.lore.setLanguage(this.lang);
    this.voice.setLanguage(this.lang);
    this.music.setLanguage(this.lang);
    this.cutscenes.setLanguage(this.lang);
    this.missions.setLanguage(this.lang);
    this._syncModeHUD();
    this._syncDayNightButton();
  }

  selectWeaponSlot(slot) {
    if (this.inJeep || this.cutscenes.active) return;
    const ok = this.weapons.equipSlot(slot);
    if (!ok) this.showToast(this.t('toastSlotLocked'));
  }

  handleWeaponFire() {
    if (!this.started || this.inJeep || this.cutscenes.active) return;
    if (this.weapons.activeSlot === 1) return;

    this.weapons.fire({
      wildlife: this.wildlife,
      loggers: this.loggers,
      poachers: this.poachers,
      onCameraNudge: (torsoPos) => {
        const dx = torsoPos.x - this.player.position.x;
        const dz = torsoPos.z - this.player.position.z;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * 0.28;
      },
    });
  }

  toggleVoiceMute() {
    this.voiceMuted = !this.voiceMuted;
    this.voice.setMuted(this.voiceMuted);
    this.elVoiceMuteIcon.textContent = this.voiceMuted ? '🔇' : '🔊';
    this.showToast(this.voiceMuted ? this.t('toastMuted') : this.t('toastUnmuted'));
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
    if (this.cutscenes.active) return;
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
    if (this.cutscenes.active) return;
    this.audio.playClick(true);
    if (this.inJeep) {
      const on = this.jeep.toggleHeadlights();
      this.showToast(on ? this.t('toastLightsOn') : this.t('toastLightsOff'));
    } else {
      const on = this.player.toggleTorch();
      this.showToast(on ? this.t('toastTorchOn') : this.t('toastTorchOff'));
    }
  }

  handleContextInteract() {
    if (this.cutscenes.active) return;
    const focusPos = this.inJeep ? this.jeep.position : this.player.position;

    if (this.missions.canCollectArmory(this.player.position, this.inJeep)) {
      this.weapons.unlockArmoryWeapons();
      this.missions.onWeaponsCollected();
      return;
    }

    if (this.missions.canTalkToFarmer(focusPos)) {
      this.missions.triggerFarmerTipoff();
      return;
    }

    // Mission 5: Interactive 3-Step Vet Medical Rescue for Gunshot-Wounded Kavantissa!
    if (this.kavantissa.getTreatmentPrompt(this.player.position, this.inJeep, this.lang)) {
      const res = this.kavantissa.performTreatmentStep();
      if (res === 'rescued') {
        this.missions.onKavantissaTreatmentComplete(this.loggers, this.poachers, this.wildlife);
      }
      return;
    }

    // Mission 4: Arrest Poacher or Confiscate Illegal Rifle!
    const poacherArrest = this.poachers.getArrestablePoacher(this.player.position, this.inJeep);
    if (poacherArrest) {
      this.poachers.arrestPoacher(poacherArrest);
      return;
    }

    if (this.poachers.canConfiscateRifle(this.player.position, this.inJeep)) {
      if (this.poachers.confiscateRifle()) {
        this.missions.onPoacherRifleConfiscated(this.kavantissa);
      }
      return;
    }

    if (this.missions.canHandOverAtPolice(focusPos)) {
      this.missions.completePoliceHandover(this.loggers, this.poachers, this.jeep, this.player);
      return;
    }

    const arrestTarget = this.loggers.getArrestableLogger(this.player.position, this.inJeep);
    if (arrestTarget) {
      this.loggers.arrestLogger(arrestTarget);
      return;
    }

    if (this.wildlife.canRescueDeer()) {
      this.wildlife.rescueDeer();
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
    this.missions.onBoardJeep(this.loggers, this.jeep);
  }

  exitJeep(silent = false) {
    this.inJeep = false;
    this.jeep.occupied = false;
    this.audio.setHorn(false);
    this.music.toggleDeck(false);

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
    this.elSpeedPill?.classList.toggle('hidden', !this.inJeep);
  }

  showToast(message) {
    const node = document.createElement('div');
    node.className = 'toast-msg';
    node.textContent = message;
    this.elToastContainer.appendChild(node);
    setTimeout(() => node.remove(), 2600);
  }

  _updateCamera(dt, input) {
    if (this.cutscenes.active) {
      this.cutscenes.update(dt);
      return;
    }

    const hasLook = Math.abs(input.lookDeltaX) > 1e-4 || Math.abs(input.lookDeltaY) > 1e-4;
    if (hasLook) this.timeSinceManualLook = 0;
    else this.timeSinceManualLook += dt;

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (!this.started) {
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

  _updatePromptsAndRadar(dt, focusPos, wpInfo) {
    const distWewa = Math.hypot(focusPos.x - this.world.wewaCenter.x, focusPos.z - this.world.wewaCenter.z);
    if (distWewa < 56) this.lore.trigger('wewa');

    if (this.inJeep && this.elSpeedValue) {
      this.elSpeedValue.textContent = String(this.jeep.getSpeedKmh());
    }

    let promptIcon = null;
    let promptText = null;

    const treatPrompt = this.kavantissa.getTreatmentPrompt(this.player.position, this.inJeep, this.lang);

    if (this.missions.canCollectArmory(this.player.position, this.inJeep)) {
      promptIcon = '🔫';
      promptText = this.t('collectArmory');
    } else if (this.missions.canTalkToFarmer(focusPos)) {
      promptIcon = '🌾';
      promptText = this.t('talkFarmer');
    } else if (treatPrompt) {
      promptIcon = treatPrompt.icon;
      promptText = treatPrompt.text;
    } else if (this.poachers.getArrestablePoacher(this.player.position, this.inJeep)) {
      promptIcon = '🔗';
      promptText = this.t('arrestLogger');
    } else if (this.poachers.canConfiscateRifle(this.player.position, this.inJeep)) {
      promptIcon = '🔫';
      promptText = this.t('seizeRifle');
    } else if (this.missions.canHandOverAtPolice(focusPos)) {
      promptIcon = '🚔';
      promptText = this.t('handoverPolice');
    } else if (this.loggers.getArrestableLogger(this.player.position, this.inJeep)) {
      promptIcon = '🔗';
      promptText = this.t('arrestLogger');
    } else if (this.wildlife.canRescueDeer()) {
      promptIcon = '🦌';
      promptText = this.t('rescueDeer');
    } else if (!this.inJeep) {
      this.nearJeep = this.player.position.distanceTo(this.jeep.position) <= 4.35;
      if (this.nearJeep) {
        const loadingSuspects =
          this.missions.stage === 'm3_load_jeep' && !this.missions.suspectsLoaded && this.loggers.areAllArrested();
        promptIcon = '🚙';
        promptText = loadingSuspects ? this.t('loadJeep') : this.t('enterJeep');
      }
    } else {
      this.nearJeep = false;
    }

    if (promptIcon && !this.cutscenes.active) {
      this.elInteractIcon.textContent = promptIcon;
      this.elInteractText.textContent = promptText;
      this.elInteractPrompt.classList.remove('hidden');
    } else {
      this.elInteractPrompt.classList.add('hidden');
    }

    const lookVec = new THREE.Vector3();
    this.camera.getWorldDirection(lookVec);
    const headingRad = Math.atan2(lookVec.x, -lookVec.z);
    const headingDeg = (headingRad * (180 / Math.PI) + 360) % 360;
    const cardinals = this.t('cardinals');
    const cIdx = Math.round(headingDeg / 45) % 8;
    if (this.elMpHeading) this.elMpHeading.textContent = cardinals[cIdx];

    this.minimap.update(dt, {
      focusPos,
      headingRad,
      jeepPos: this.jeep.position,
      inJeep: this.inJeep,
      waypointPos: wpInfo.pos,
      waypointColor: wpInfo.color,
      wildlife: this.wildlife,
      loggers: this.loggers,
      poachers: this.poachers,
      step: this.missions.mission,
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(0.05, this.clock.getDelta());
    const allowInput = this.started && !this.cutscenes.active;
    const input = allowInput
      ? this.controls.consumeInput()
      : { moveForward: 0, moveRight: 0, sprint: false, jumpPressed: false, handbrake: false, lookDeltaX: 0, lookDeltaY: 0 };

    if (!allowInput && this.started) {
      // Drain buffered inputs cleanly while cutscene is playing
      this.controls.consumeInput();
    }

    this.jeep.update(dt, input);

    if (this.started) {
      const canSprint = this.hud.updateStamina(dt, this.player.isSprintingNow && !this.inJeep);
      this.player.update(dt, input, this.camYaw, this.camPitch, this.camera, canSprint);
    }

    const focusPos = this.inJeep ? this.jeep.position : this.player.position;
    this.world.update(dt, focusPos);
    this._updateCamera(dt, input);

    if (this.started) {
      this.weapons.update(dt, { wildlife: this.wildlife, loggers: this.loggers, poachers: this.poachers });
      this.wildlife.update(dt, { playerPos: focusPos, inJeep: this.inJeep, player: this.player });
      this.loggers.update(dt, { playerPos: this.player.position, inJeep: this.inJeep });
      this.poachers.update(dt, { focusPos, playerPos: this.player.position });
      this.kavantissa.update(dt, { playerPos: focusPos, active: this.missions.mission >= 5 });

      const wpInfo = this.missions.update(dt, {
        focusPos,
        playerPos: this.player.position,
        jeepPos: this.jeep.position,
        inJeep: this.inJeep,
        wildlife: this.wildlife,
        loggers: this.loggers,
        poachers: this.poachers,
        kavantissa: this.kavantissa,
      });

      this._updatePromptsAndRadar(dt, focusPos, wpInfo);
      this.hud.syncWeaponUI(this.weapons, {
        started: this.started && !this.cutscenes.active,
        inJeep: this.inJeep,
        isFPV: this.isFPV,
      });
    }

    this.audio.update(dt, {
      nightFactor: this.world.nightFactor,
      deepJungleFactor: this.world.deepJungleFactor,
      stormFactor: this.world.stormFactor,
      chainsawIntensity: this.started && this.missions.mission === 3 ? this.loggers.getChainsawIntensity(focusPos) : 0,
      inJeep: this.inJeep,
      jeepSpeedRatio: Math.abs(this.jeep.speed) / 18,
      jeepThrottle: this.inJeep ? input.moveForward : 0,
    });

    this.music.update(dt, { started: this.started });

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
