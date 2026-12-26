// Vana Rakshaka: Legacy of Kavantissa (වනරක්ෂක: කාවන්තිස්ස උපහාර මෙහෙයුම)
// Phase 1 Entry Point — Orchestrates Three.js renderer, Sri Lankan dry-zone sanctuary,
// DWC Wildlife Officer, Drivable 4x4 Patrol Jeep, seamless TPV<->FPV camera,
// procedural Web Audio, responsive controls, and bilingual Sinhala/English HUD.

import * as THREE from 'three';
import { JungleAudio } from './audio.js';
import { SanctuaryWorld } from './world.js';
import { WildlifeOfficer } from './player.js';
import { WildlifePatrolJeep } from './jeep.js';
import { InputController } from './controls.js';

const I18N = {
  en: {
    gameTitle: 'Vana Rakshaka',
    gameSubtitle: 'Legacy of Kavantissa',
    gameTagline: 'වනරක්ෂක: කාවන්තිස්ස උපහාර මෙහෙයුම',
    startDesc:
      'Step into the boots of a Sri Lankan Department of Wildlife Conservation officer. Patrol the dry-zone sanctuary on foot or drive your 4x4 Wildlife Patrol Jeep along red-earth tracks, explore the scenic wewa reservoir, and test day & night field operations.',
    featJeep: 'Drivable 4x4 Jeep (E)',
    featCam: 'TPV ↔ FPV Camera (V)',
    featTorch: 'Torch & Headlights (F)',
    featCycle: 'Day / Night Cycle (N)',
    btnStart: 'Start Patrol',
    startFoot: 'Desktop: WASD + Mouse Drag / Dbl-Click Lock · Mobile: Virtual Joystick + Touch Look',
    modeFoot: 'On Foot · DWC Officer',
    modeJeep: '4x4 Patrol Jeep',
    locBeatOffice: 'Beat Office Outpost',
    objPatrol: 'Patrol the sanctuary on foot or by 4x4 Jeep — explore the Wewa & Ancient Ruins',
    dayLabel: 'Day',
    nightLabel: 'Night',
    enterJeep: 'Enter Jeep',
    exitJeep: 'Exit Jeep',
    btnCam: 'CAM',
    btnLight: 'LIGHT',
    btnHorn: 'HORN',
    btnEnter: 'ENTER',
    btnExit: 'EXIT',
    btnJump: 'JUMP',
    btnBrake: 'BRAKE',
    hintMove: 'Move',
    hintLook: 'Look',
    hintCam: 'Cam',
    hintJeep: 'Jeep',
    hintLight: 'Torch/Lights',
    hintHorn: 'Horn',
    hintJumpBrake: 'Jump/Brake',
    hintTime: 'Day/Night',
    settingsTitle: 'Patrol Settings',
    setQuality: 'Graphics Quality',
    qualLow: 'Low (Max Battery / FPS)',
    qualMed: 'Medium (Balanced)',
    qualHigh: 'High (Detailed Shadows)',
    setAudio: 'Jungle Audio & Engine',
    setTouch: 'Touch Controls',
    optAuto: 'Auto Detect',
    optOn: 'Always On',
    optOff: 'Off',
    setFps: 'Show FPS Counter',
    setReset: 'Stuck? Return to Outpost',
    btnReset: 'Reset to Beat Office',
    toastFPV: '👁️ First-Person View (FPV)',
    toastTPV: '👁️ Third-Person View (TPV)',
    toastEnterJeep: '🚙 Boarded 4x4 Wildlife Patrol Jeep',
    toastExitJeep: '🥾 Dismounted — Exploring on Foot',
    toastTorchOn: '🔦 Tactical Torch: ON',
    toastTorchOff: '🔦 Tactical Torch: OFF',
    toastLightsOn: '💡 Jeep Headlights: ON',
    toastLightsOff: '💡 Jeep Headlights: OFF',
    toastNight: '🌙 Night Patrol Mode — Moonlit Mist',
    toastDay: '☀️ Golden Dry-Zone Daylight',
    toastReset: '🏠 Returned to Forest Beat Office',
    cardinals: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  },
  si: {
    gameTitle: 'වනරක්ෂක',
    gameSubtitle: 'කාවන්තිස්ස උපහාර මෙහෙයුම',
    gameTagline: 'Vana Rakshaka: Legacy of Kavantissa',
    startDesc:
      'ශ්‍රී ලංකා වනජීවී සංරක්ෂණ දෙපාර්තමේන්තුවේ නිලධාරියෙකු ලෙස වියළි කලාපීය අභයභූමියේ මුර සංචාරයේ යෙදෙන්න. රතු පස් මාවත් ඔස්සේ 4x4 මුර ජීප් රථය පදවාගෙන හෝ පයින් ගමන් කරමින් වැව සහ පුරාණ නටබුන් ගවේෂණය කරන්න.',
    featJeep: '4x4 මුර ජීප් රථය (E)',
    featCam: 'TPV ↔ FPV කැමරාව (V)',
    featTorch: 'විදුලි පන්දම / ලාම්පු (F)',
    featCycle: 'දිවා / රාත්‍රී මාරුව (N)',
    btnStart: 'මුර සංචාරය අරඹන්න',
    startFoot: 'පරිගණක: WASD + මවුස් · ජංගම දුරකථන: ජොයිස්ටික් + ස්පර්ශ පාලනය',
    modeFoot: 'පයින් ගමන · වනජීවී නිලධාරී',
    modeJeep: '4x4 වනජීවී මුර ජීප් රථය',
    locBeatOffice: 'වනජීවී බීට් කාර්යාලය',
    objPatrol: 'පයින් හෝ 4x4 ජීප් රථයෙන් අභයභූමිය, වැව සහ පුරාණ නටබුන් වෙත මුර සංචාරය කරන්න',
    dayLabel: 'දිවා',
    nightLabel: 'රාත්‍රී',
    enterJeep: 'ජීප් එකට නගින්න',
    exitJeep: 'ජීප් එකෙන් බහින්න',
    btnCam: 'කැමරා',
    btnLight: 'ආලෝකය',
    btnHorn: 'හෝන්',
    btnEnter: 'නගින්න',
    btnExit: 'බහින්න',
    btnJump: 'පනින්න',
    btnBrake: 'බ්‍රේක්',
    hintMove: 'ගමන්',
    hintLook: 'බලන්න',
    hintCam: 'කැමරා',
    hintJeep: 'ජීප්',
    hintLight: 'ආලෝකය',
    hintHorn: 'හෝන්',
    hintJumpBrake: 'පනින්න/බ්‍රේක්',
    hintTime: 'දිවා/රාත්‍රී',
    settingsTitle: 'මුර සංචාර සැකසුම්',
    setQuality: 'ග්‍රැෆික් තත්ත්වය',
    qualLow: 'අඩු (වැඩි වේගය / බැටරි)',
    qualMed: 'මධ්‍යම (සමතුලිත)',
    qualHigh: 'ඉහළ (සවිස්තර සෙවනැලි)',
    setAudio: 'වනාන්තර හඬ සහ එන්ජිම',
    setTouch: 'ස්පර්ශ පාලන (Touch)',
    optAuto: 'ස්වයංක්‍රීය',
    optOn: 'සැමවිටම පෙන්වන්න',
    optOff: 'වසා දමන්න',
    setFps: 'FPS අගය පෙන්වන්න',
    setReset: 'සිරවුණාද? කාර්යාලයට යන්න',
    btnReset: 'බීට් කාර්යාලයට යන්න',
    toastFPV: '👁️ පළමු පුද්ගල දර්ශනය (FPV)',
    toastTPV: '👁️ තෙවන පුද්ගල දර්ශනය (TPV)',
    toastEnterJeep: '🚙 4x4 වනජීවී මුර ජීප් රථයට නැග්ගා',
    toastExitJeep: '🥾 ජීප් රථයෙන් බැස්සා — පයින් ගවේෂණය',
    toastTorchOn: '🔦 විදුලි පන්දම: දැල්වුණා',
    toastTorchOff: '🔦 විදුලි පන්දම: නිවා දැමුවා',
    toastLightsOn: '💡 ජීප් ප්‍රධාන ලාම්පු: දැල්වුණා',
    toastLightsOff: '💡 ජීප් ප්‍රධාන ලාම්පු: නිවා දැමුවා',
    toastNight: '🌙 රාත්‍රී මුර සංචාරය — සඳ එළිය සහ මීදුම',
    toastDay: '☀️ වියළි කලාපීය දිවා කාලය',
    toastReset: '🏠 වනජීවී බීට් කාර්යාලය වෙත පැමිණියා',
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
    this.quality = 'medium';

    // Camera orbit / look angles
    this.camYaw = Math.PI * 0.56;
    this.camPitch = -0.14;
    this.jeepFpvYawOffset = 0;
    this.jeepFpvPitchOffset = -0.05;
    this.timeSinceManualLook = 99;

    // Smooth camera vectors
    this.curCamPos = new THREE.Vector3(-9, 3.8, 12);
    this.curCamLook = new THREE.Vector3(0, 1.5, 9);

    // FPS tracking
    this.fpsFrames = 0;
    this.fpsAccum = 0;

    this._cacheUI();
    this._initThree();

    this.audio = new JungleAudio();
    this.world = new SanctuaryWorld(this.scene);
    this.player = new WildlifeOfficer(this.scene, this.world, this.audio);
    this.jeep = new WildlifePatrolJeep(this.scene, this.world, this.audio);

    // Attach FPV hand+torch viewmodel to the camera and add camera to scene so viewmodel renders
    this.scene.add(this.camera);
    this.player.attachFpvViewmodelTo(this.camera);

    this.controls = new InputController(this.container, {
      onToggleCamera: () => this.toggleCameraMode(),
      onEnterExitJeep: () => this.tryEnterOrExitJeep(),
      onToggleLight: () => this.toggleActiveLight(),
      onToggleDayNight: () => this.toggleDayNight(),
      onHornChange: (on) => {
        if (this.inJeep) this.audio.setHorn(on);
        else this.audio.setHorn(false);
      },
    });

    this._bindUIEvents();
    this._applyLanguage();
    this.applyQuality('medium');

    // Expose lightweight debug handle for inspection & future Phase 2/3 hooks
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

    // Touch dynamic buttons
    this.elTouchJeep = document.getElementById('touch-jeep');
    this.elTouchJeepLabel = document.getElementById('touch-jeep-label');
    this.elTouchHorn = document.getElementById('touch-horn');
    this.elTouchJumpIcon = document.getElementById('touch-jump-icon');
    this.elTouchJumpLabel = document.getElementById('touch-jump-label');

    // Settings modal
    this.elSettingsModal = document.getElementById('settings-modal');
    this.elSelectQuality = document.getElementById('select-quality');
    this.elToggleAudio = document.getElementById('toggle-audio');
    this.elSelectTouch = document.getElementById('select-touch');
    this.elToggleFps = document.getElementById('toggle-fps');
  }

  _initThree() {
    this.scene = new THREE.Scene();

    this.camera = new THREE.PerspectiveCamera(
      64,
      window.innerWidth / window.innerHeight,
      0.12,
      360
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  _bindUIEvents() {
    document.getElementById('btn-start-game').addEventListener('click', () => {
      this.startPatrol();
    });

    document.getElementById('btn-start-lang').addEventListener('click', () => {
      this.toggleLanguage();
    });

    document.getElementById('btn-lang').addEventListener('click', () => {
      this.toggleLanguage();
    });

    document.getElementById('btn-daynight').addEventListener('click', () => {
      this.toggleDayNight();
    });

    document.getElementById('btn-cam-top').addEventListener('click', () => {
      this.toggleCameraMode();
    });

    document.getElementById('btn-interact-prompt').addEventListener('click', () => {
      this.tryEnterOrExitJeep();
    });

    document.getElementById('btn-settings').addEventListener('click', () => {
      this.elSettingsModal.classList.remove('hidden');
      if (document.pointerLockElement) document.exitPointerLock?.();
    });

    document.getElementById('btn-close-settings').addEventListener('click', () => {
      this.elSettingsModal.classList.add('hidden');
    });

    this.elSettingsModal.addEventListener('click', (e) => {
      if (e.target === this.elSettingsModal) {
        this.elSettingsModal.classList.add('hidden');
      }
    });

    this.elSelectQuality.addEventListener('change', (e) => {
      this.applyQuality(e.target.value);
    });

    this.elToggleAudio.addEventListener('change', (e) => {
      this.audio.setEnabled(e.target.checked);
    });

    this.elSelectTouch.addEventListener('change', (e) => {
      this.controls.setTouchMode(e.target.value);
    });

    this.elToggleFps.addEventListener('change', (e) => {
      this.elFpsPill.classList.toggle('hidden', !e.target.checked);
    });

    document.getElementById('btn-reset-pos').addEventListener('click', () => {
      this.resetToBeatOffice();
      this.elSettingsModal.classList.add('hidden');
    });
  }

  startPatrol() {
    this.audio.init();
    this.audio.playClick(true);
    this.started = true;
    this.elStartScreen.classList.add('hidden');
    this.elHudTop.classList.remove('hidden');
    this.controls.setActive(true);
    this._syncModeHUD();
  }

  resetToBeatOffice() {
    if (this.inJeep) {
      this.exitJeep(true);
    }
    this.player.resetToBeatOffice();
    this.jeep.resetToBeatOffice();
    this.camYaw = this.player.yaw;
    this.camPitch = -0.12;
    this.showToast(this.t('toastReset'));
  }

  applyQuality(level) {
    this.quality = level;
    const dpr = window.devicePixelRatio || 1;
    const maxDpr = level === 'low' ? 1.0 : level === 'medium' ? 1.5 : 2.0;
    this.renderer.setPixelRatio(Math.min(dpr, maxDpr));
    this.renderer.shadowMap.enabled = level !== 'low';
    this.world.setQuality(level);
  }

  t(key) {
    return I18N[this.lang][key] ?? I18N.en[key] ?? key;
  }

  toggleLanguage() {
    this.lang = this.lang === 'en' ? 'si' : 'en';
    this.audio.playClick(false);
    this._applyLanguage();
  }

  _applyLanguage() {
    document.documentElement.lang = this.lang === 'si' ? 'si' : 'en';
    this.elLangLabel.textContent = this.lang === 'en' ? 'සිං' : 'EN';

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key && I18N[this.lang][key]) {
        el.textContent = I18N[this.lang][key];
      }
    });

    this._syncModeHUD();
    this._syncDayNightButton();
  }

  toggleDayNight() {
    const isNight = this.world.toggleDayNight();
    this.audio.playClick(true);
    this._syncDayNightButton();

    // Thoughtful UX: auto-switch lights on at night for immediate atmosphere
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

  tryEnterOrExitJeep() {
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
      this.elTouchJeepLabel.textContent = this.t('btnExit');
      this.elInteractIcon.textContent = '🥾';
      this.elInteractText.textContent = this.t('exitJeep');
      this.elInteractPrompt.classList.add('hidden'); // Exit via E or touch button without cluttering driving view
    } else {
      this.elModeIcon.textContent = '🥾';
      this.elModeLabel.textContent = this.t('modeFoot');
      this.elSpeedPill.classList.add('hidden');
      this.elTouchHorn.classList.add('hidden');
      this.elTouchJumpIcon.textContent = '⬆️';
      this.elTouchJumpLabel.textContent = this.t('btnJump');
      this.elInteractIcon.textContent = '🚙';
      this.elInteractText.textContent = this.t('enterJeep');
      this.elTouchJeepLabel.textContent = this.t('btnEnter');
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
    if (hasLook) {
      this.timeSinceManualLook = 0;
    } else {
      this.timeSinceManualLook += dt;
    }

    const desiredPos = new THREE.Vector3();
    const desiredLook = new THREE.Vector3();

    if (!this.started) {
      // Scenic cinematic orbit around Beat Office & parked 4x4 Jeep on the title screen
      const t = performance.now() * 0.00018;
      const center = new THREE.Vector3(-3, 2.0, 9.5);
      desiredPos.set(center.x + Math.cos(t) * 16, center.y + 5.2, center.z + Math.sin(t) * 16);
      desiredLook.copy(center);
      this.camera.position.copy(desiredPos);
      this.camera.lookAt(desiredLook);
      return;
    }

    if (this.inJeep) {
      if (this.isFPV) {
        // Realistic Driver-Seat First-Person Perspective (dashboard, rotating steering wheel, hood)
        this.jeepFpvYawOffset = Math.max(-1.2, Math.min(1.2, this.jeepFpvYawOffset - input.lookDeltaX));
        this.jeepFpvPitchOffset = Math.max(-0.35, Math.min(0.45, this.jeepFpvPitchOffset - input.lookDeltaY));

        // Gently recenter head look when driving forward without manual look
        if (Math.abs(this.jeep.speed) > 1.5 && this.timeSinceManualLook > 1.8) {
          this.jeepFpvYawOffset *= Math.max(0, 1 - dt * 3.0);
          this.jeepFpvPitchOffset += (-0.05 - this.jeepFpvPitchOffset) * Math.min(1, dt * 3.0);
        }

        this.jeep.fpvCamAnchor.getWorldPosition(desiredPos);

        // Compute world forward from jeep orientation + driver head look offset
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
        // Smooth 4x4 Chase Camera (TPV)
        this.camYaw -= input.lookDeltaX;
        this.camPitch = Math.max(-0.68, Math.min(0.28, this.camPitch - input.lookDeltaY));

        // Gently auto-align chase camera behind jeep while moving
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
      // On Foot Camera
      this.camYaw -= input.lookDeltaX;
      this.camPitch = Math.max(-1.18, Math.min(1.12, this.camPitch - input.lookDeltaY));

      if (this.isFPV) {
        // Eye-level First-Person View
        const bob = this.player.currentSpeed > 0.4 && this.player.isGrounded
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
        // Over-the-Shoulder Third-Person Follow Camera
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

    const lerpRate = Math.min(1, dt * 10.5);
    this.curCamPos.lerp(desiredPos, lerpRate);
    this.curCamLook.lerp(desiredLook, lerpRate);
    this.camera.position.copy(this.curCamPos);
    this.camera.lookAt(this.curCamLook);
  }

  _updateCompassAndHUD(focusPos) {
    // Location banner
    this.elLocationLabel.textContent = this.world.getNearestLocation(focusPos.x, focusPos.z, this.lang);

    // Speedometer when driving
    if (this.inJeep) {
      this.elSpeedValue.textContent = String(this.jeep.getSpeedKmh());
    }

    // Jeep proximity prompt (<= 4.2m when on foot)
    if (!this.inJeep) {
      const distToJeep = this.player.position.distanceTo(this.jeep.position);
      const isNear = distToJeep <= 4.3;
      if (isNear !== this.nearJeep) {
        this.nearJeep = isNear;
        this.elInteractPrompt.classList.toggle('hidden', !isNear);
        this.elTouchJeep.classList.toggle('hidden', !isNear);
      }
    } else {
      this.nearJeep = false;
    }

    // Mini Compass Ribbon (North = -Z in world space, heading 0 = North)
    const lookVec = new THREE.Vector3();
    this.camera.getWorldDirection(lookVec);
    // Compass angle in degrees: 0 = North (-Z), 90 = East (+X), 180 = South (+Z), 270 = West (-X)
    const headingDeg = (Math.atan2(lookVec.x, -lookVec.z) * 180 / Math.PI + 360) % 360;

    const cardinals = this.t('cardinals');
    const items = [];
    for (let i = 0; i < 8; i++) {
      items.push({
        deg: i * 45,
        label: cardinals[i],
        cls: i === 0 ? 'cardinal north' : i % 2 === 0 ? 'cardinal' : '',
      });
    }

    // Add Landmark & Jeep POI markers onto compass
    for (const lm of this.world.landmarks) {
      const dx = lm.x - focusPos.x;
      const dz = lm.z - focusPos.z;
      const d = Math.hypot(dx, dz);
      if (d > 8) {
        const deg = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
        items.push({ deg, label: lm.icon, cls: 'poi' });
      }
    }
    if (!this.inJeep) {
      const dx = this.jeep.position.x - focusPos.x;
      const dz = this.jeep.position.z - focusPos.z;
      if (Math.hypot(dx, dz) > 5) {
        const deg = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
        items.push({ deg, label: '🚙', cls: 'poi' });
      }
    }

    // Render markers within +-85 degrees of center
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

    // Update Jeep & Officer
    this.jeep.update(dt, input);
    if (this.started) {
      this.player.update(dt, input, this.camYaw, this.camPitch, this.camera);
    }

    const focusPos = this.inJeep ? this.jeep.position : this.player.position;

    // Update World (Day/Night, Water ripples, Fireflies, Shadow focus)
    this.world.update(dt, focusPos);

    // Update Camera
    this._updateCamera(dt, input);

    // Update Procedural Web Audio
    this.audio.update(dt, {
      nightFactor: this.world.nightFactor,
      inJeep: this.inJeep,
      jeepSpeedRatio: Math.abs(this.jeep.speed) / 18,
      jeepThrottle: this.inJeep ? input.moveForward : 0,
    });

    // Update Compass & HUD
    if (this.started) {
      this._updateCompassAndHUD(focusPos);
    }

    // FPS Counter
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
