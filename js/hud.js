// Ultra-Slim Survival HUD & Strict Context-Aware Touch Button Controller
// Manages top-left micro-strip (HP, Stamina, Ammo, Score), collapsible single-button
// weapon fan selector, auto-hiding Fire/Reload/Jeep controls, and crisp Hitmarker feedback.

export class SurvivalHUD {
  constructor() {
    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.score = 0;
    this.lang = 'si';

    this.elValHp = document.getElementById('val-hp');
    this.elValStam = document.getElementById('val-stamina');
    this.elValScore = document.getElementById('val-score');
    this.elAmmoIcon = document.getElementById('hud-ammo-icon');
    this.elAmmoText = document.getElementById('hud-ammo-text');
    this.elPopups = document.getElementById('score-popups');
    this.elVignette = document.getElementById('damage-vignette');
    this.elCrosshair = document.getElementById('crosshair');
    this.elHitmarker = document.getElementById('hitmarker');
    this.elAimLockLabel = document.getElementById('aim-lock-label');

    // Context-aware mobile touch controls
    this.elWeaponToggle = document.getElementById('touch-weapon-toggle');
    this.elWeaponIcon = document.getElementById('touch-weapon-icon');
    this.elWeaponFan = document.getElementById('weapon-fan');
    this.slotEls = [
      document.getElementById('slot-1'),
      document.getElementById('slot-2'),
      document.getElementById('slot-3'),
    ];
    this.lock2 = document.getElementById('slot-2-lock');
    this.lock3 = document.getElementById('slot-3-lock');

    this.elTouchTorch = document.getElementById('touch-torch');
    this.elTouchFire = document.getElementById('touch-fire');
    this.elTouchReload = document.getElementById('touch-reload');
    this.elTouchHeadlights = document.getElementById('touch-headlights');
    this.elTouchHorn = document.getElementById('touch-horn');
    this.elTouchRadio = document.getElementById('touch-radio');
    this.elTouchExitJeep = document.getElementById('touch-exit-jeep');
    this.elTouchJumpIcon = document.getElementById('touch-jump-icon');

    this.weaponFanTimer = null;
    this.vignetteTimer = null;
  }

  setLanguage(lang) {
    this.lang = lang;
  }

  reset() {
    this.hp = 100;
    this.stamina = 100;
    this.score = 0;
    this.closeWeaponFan();
    this.refreshBars();
  }

  toggleWeaponFan() {
    if (!this.elWeaponFan) return;
    const isHidden = this.elWeaponFan.classList.contains('hidden');
    if (isHidden) {
      this.elWeaponFan.classList.remove('hidden');
      clearTimeout(this.weaponFanTimer);
      // Auto-collapse after 3 seconds to keep viewport crystal clear
      this.weaponFanTimer = setTimeout(() => this.closeWeaponFan(), 3000);
    } else {
      this.closeWeaponFan();
    }
  }

  closeWeaponFan() {
    clearTimeout(this.weaponFanTimer);
    this.elWeaponFan?.classList.add('hidden');
  }

  damage(amount) {
    this.hp = Math.max(5, this.hp - amount);
    this.refreshBars();
    if (this.elVignette) {
      this.elVignette.classList.add('hit');
      clearTimeout(this.vignetteTimer);
      this.vignetteTimer = setTimeout(() => this.elVignette.classList.remove('hit'), 380);
    }
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.refreshBars();
  }

  restoreStamina(amount) {
    this.stamina = Math.min(this.maxStamina, this.stamina + amount);
    this.refreshBars();
  }

  updateStamina(dt, isSprintingMoving) {
    if (isSprintingMoving) this.stamina = Math.max(0, this.stamina - 22 * dt);
    else this.stamina = Math.min(this.maxStamina, this.stamina + 16 * dt);
    this.refreshBars();
    return this.stamina > 4;
  }

  addScore(points, label = '') {
    this.score += points;
    if (this.elValScore) this.elValScore.textContent = String(this.score);
    if (this.elPopups) {
      const pop = document.createElement('div');
      pop.className = 'score-pop';
      pop.textContent = label ? `+${points} ${label}` : `+${points}`;
      this.elPopups.appendChild(pop);
      setTimeout(() => pop.remove(), 1500);
    }
  }

  refreshBars() {
    if (this.elValHp) this.elValHp.textContent = String(Math.round(this.hp));
    if (this.elValStam) this.elValStam.textContent = String(Math.round(this.stamina));
    if (this.elValScore) this.elValScore.textContent = String(this.score);
  }

  syncWeaponUI(weapons, { started, inJeep, isFPV }) {
    if (!started) return;

    const unlocked = weapons.unlocked;
    const slot = weapons.activeSlot;
    const holdingGun = !inJeep && (slot === 2 || slot === 3);

    // Update Weapon Fan slots
    this.slotEls[1]?.classList.toggle('locked', !unlocked);
    this.slotEls[2]?.classList.toggle('locked', !unlocked);
    this.lock2?.classList.toggle('hidden', unlocked);
    this.lock3?.classList.toggle('hidden', unlocked);
    this.slotEls.forEach((el, idx) => el?.classList.toggle('active', slot === idx + 1));

    const icons = { 1: '🔦', 2: '🔫', 3: '🧨' };
    if (this.elWeaponIcon) this.elWeaponIcon.textContent = icons[slot] || '🔦';

    // Update Micro-Strip Ammo/Tool indicator
    if (slot === 1) {
      this.elAmmoIcon.textContent = '🔦';
      this.elAmmoText.textContent = this.lang === 'si' ? 'ටෝච්' : 'Torch';
    } else if (slot === 2) {
      this.elAmmoIcon.textContent = '🔫';
      this.elAmmoText.textContent = weapons.reloading ? '...' : `${weapons.pistolMag}/${weapons.pistolReserve}`;
    } else {
      this.elAmmoIcon.textContent = '🧨';
      this.elAmmoText.textContent = weapons.reloading ? '...' : `${weapons.aliWediLoaded}/${weapons.aliWediReserve}`;
    }

    // STRICT CONTEXT-AWARE TOUCH CONTROLS:
    if (inJeep) {
      // Driving Jeep: HIDE Weapon Toggle, Fan, Fire, Reload, Torch!
      this.closeWeaponFan();
      this.elWeaponToggle?.classList.add('hidden');
      this.elTouchTorch?.classList.add('hidden');
      this.elTouchFire?.classList.add('hidden');
      this.elTouchReload?.classList.add('hidden');

      // SHOW ONLY Driving controls: Brake, Headlights, Horn, Radio, Exit Jeep (plus Camera)
      this.elTouchHeadlights?.classList.remove('hidden');
      this.elTouchHorn?.classList.remove('hidden');
      this.elTouchRadio?.classList.remove('hidden');
      this.elTouchExitJeep?.classList.remove('hidden');
      if (this.elTouchJumpIcon) this.elTouchJumpIcon.textContent = '🛑';
    } else {
      // On Foot: HIDE Driving controls
      this.elTouchHeadlights?.classList.add('hidden');
      this.elTouchHorn?.classList.add('hidden');
      this.elTouchRadio?.classList.add('hidden');
      this.elTouchExitJeep?.classList.add('hidden');
      if (this.elTouchJumpIcon) this.elTouchJumpIcon.textContent = '⬆️';

      // Show single-button collapsible Weapon Toggle
      this.elWeaponToggle?.classList.remove('hidden');

      // Show Torch light toggle ONLY in Slot 1; Fire & Reload ONLY in Slots 2/3!
      this.elTouchTorch?.classList.toggle('hidden', holdingGun);
      this.elTouchFire?.classList.toggle('hidden', !holdingGun);
      this.elTouchReload?.classList.toggle('hidden', !holdingGun);
    }

    // Dynamic Center Aim Crosshair
    const showCrosshair = started && !inJeep && (isFPV || holdingGun);
    this.elCrosshair?.classList.toggle('hidden', !showCrosshair);
    this.elCrosshair?.classList.toggle('armed', holdingGun);
    this.elCrosshair?.classList.toggle('aliwedi', slot === 3);
  }

  bloomCrosshair() {
    if (!this.elCrosshair) return;
    this.elCrosshair.classList.add('bloom');
    setTimeout(() => this.elCrosshair.classList.remove('bloom'), 130);
  }

  setAimLocked(locked) {
    if (this.elCrosshair) this.elCrosshair.classList.toggle('locked', locked);
    if (this.elAimLockLabel) {
      this.elAimLockLabel.textContent = this.lang === 'en' ? '🎯 Target Locked' : '🎯 ඉලක්කය ලොක් විය';
      this.elAimLockLabel.classList.toggle('hidden', !locked);
    }
  }

  flashHitmarker() {
    if (!this.elHitmarker) return;
    this.elHitmarker.classList.remove('hidden', 'active');
    void this.elHitmarker.offsetWidth;
    this.elHitmarker.classList.add('active');
    clearTimeout(this._hitTimer);
    this._hitTimer = setTimeout(() => {
      this.elHitmarker.classList.remove('active');
      this.elHitmarker.classList.add('hidden');
    }, 180);
  }

  showFloatingStatus(text) {
    if (!this.elPopups) return;
    const pop = document.createElement('div');
    pop.className = 'score-pop';
    pop.textContent = text;
    this.elPopups.appendChild(pop);
    setTimeout(() => pop.remove(), 1450);
  }
}
