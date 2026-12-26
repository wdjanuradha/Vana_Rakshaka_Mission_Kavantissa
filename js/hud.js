// Compact Survival HUD Manager (HP, Stamina, Ammo, Score, Floating Popups, Weapon Slots)

export class SurvivalHUD {
  constructor() {
    this.hp = 100;
    this.maxHp = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.score = 0;
    this.lang = 'si';

    this.elBarHp = document.getElementById('bar-hp');
    this.elValHp = document.getElementById('val-hp');
    this.elBarStam = document.getElementById('bar-stamina');
    this.elValStam = document.getElementById('val-stamina');
    this.elValScore = document.getElementById('val-score');
    this.elAmmoIcon = document.getElementById('hud-ammo-icon');
    this.elAmmoText = document.getElementById('hud-ammo-text');
    this.elPopups = document.getElementById('score-popups');
    this.elVignette = document.getElementById('damage-vignette');
    this.elWeaponBar = document.getElementById('weapon-bar');
    this.elCrosshair = document.getElementById('crosshair');
    this.elHitmarker = document.getElementById('hitmarker');
    this.elAimLockLabel = document.getElementById('aim-lock-label');

    this.slotEls = [
      document.getElementById('slot-1'),
      document.getElementById('slot-2'),
      document.getElementById('slot-3'),
    ];
    this.lock2 = document.getElementById('slot-2-lock');
    this.lock3 = document.getElementById('slot-3-lock');

    this.elTouchFire = document.getElementById('touch-fire');
    this.elTouchReload = document.getElementById('touch-reload');

    this.vignetteTimer = null;
  }

  setLanguage(lang) {
    this.lang = lang;
  }

  reset() {
    this.hp = 100;
    this.stamina = 100;
    this.score = 0;
    this.refreshBars();
  }

  damage(amount) {
    this.hp = Math.max(5, this.hp - amount); // Keep playable instead of sudden hard game-over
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
    if (isSprintingMoving) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 16 * dt);
    }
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
      setTimeout(() => pop.remove(), 1650);
    }
  }

  refreshBars() {
    const hpPct = Math.round((this.hp / this.maxHp) * 100);
    const stPct = Math.round((this.stamina / this.maxStamina) * 100);
    if (this.elBarHp) this.elBarHp.style.width = `${hpPct}%`;
    if (this.elValHp) this.elValHp.textContent = String(Math.round(this.hp));
    if (this.elBarStam) this.elBarStam.style.width = `${stPct}%`;
    if (this.elValStam) this.elValStam.textContent = String(Math.round(this.stamina));
    if (this.elValScore) this.elValScore.textContent = String(this.score);
  }

  syncWeaponUI(weapons, { started, inJeep, isFPV }) {
    if (!started) {
      this.elWeaponBar?.classList.add('hidden');
      return;
    }

    // Hide weapon quick-slots while driving inside jeep
    this.elWeaponBar?.classList.toggle('hidden', inJeep);

    const unlocked = weapons.unlocked;
    this.slotEls[1]?.classList.toggle('locked', !unlocked);
    this.slotEls[2]?.classList.toggle('locked', !unlocked);
    this.lock2?.classList.toggle('hidden', unlocked);
    this.lock3?.classList.toggle('hidden', unlocked);

    this.slotEls.forEach((el, idx) => {
      el?.classList.toggle('active', weapons.activeSlot === idx + 1);
    });

    // Ammo & active item readout
    const slot = weapons.activeSlot;
    if (slot === 1) {
      this.elAmmoIcon.textContent = '🔦';
      this.elAmmoText.textContent = this.lang === 'si' ? 'ටෝච්' : 'Torch';
    } else if (slot === 2) {
      this.elAmmoIcon.textContent = '🔫';
      this.elAmmoText.textContent = weapons.reloading
        ? this.lang === 'si'
          ? 'රීලෝඩ්...'
          : 'Reload...'
        : `${weapons.pistolMag} / ${weapons.pistolReserve}`;
    } else if (slot === 3) {
      this.elAmmoIcon.textContent = '💥';
      this.elAmmoText.textContent = weapons.reloading
        ? this.lang === 'si'
          ? 'රීලෝඩ්...'
          : 'Reload...'
        : `${weapons.aliWediLoaded} / ${weapons.aliWediReserve}`;
    }

    // Mobile FIRE & RELOAD buttons visible ONLY when holding a weapon on foot!
    const holdingWeapon = !inJeep && (slot === 2 || slot === 3);
    this.elTouchFire?.classList.toggle('hidden', !holdingWeapon);
    this.elTouchReload?.classList.toggle('hidden', !holdingWeapon);

    // Dynamic center aim crosshair: visible in FPV on foot OR whenever holding a weapon on foot!
    const showCrosshair = started && !inJeep && (isFPV || holdingWeapon);
    this.elCrosshair?.classList.toggle('hidden', !showCrosshair);
    this.elCrosshair?.classList.toggle('armed', holdingWeapon);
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
