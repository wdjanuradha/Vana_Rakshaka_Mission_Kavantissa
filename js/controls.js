// Responsive Mobile Multi-Touch + Desktop Keyboard/Mouse Input Manager (Stage 2)
// Supports WASD, Mouse Drag / Pointer Lock, 1/2/3 & Scroll Weapon Switch, Click Fire, R Reload,
// Virtual Joystick, Multi-Touch Look, and Mobile Tactile Fire/Reload/Action buttons.

export class InputController {
  constructor(canvasContainer, callbacks = {}) {
    this.container = canvasContainer;
    this.cb = callbacks;
    this.active = false;

    this.keys = new Set();
    this.jumpQueued = false;
    this.touchHandbrake = false;
    this.touchHorn = false;

    // Mouse look & click-vs-drag detection
    this.isMouseDragging = false;
    this.mouseDownX = 0;
    this.mouseDownY = 0;
    this.mouseMovedDist = 0;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    // Virtual joystick state
    this.joyTouchId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyX = 0;
    this.joyY = 0;
    this.joyMaxRadius = 42;

    // Touch look pad state
    this.lookTouchId = null;
    this.lastTouchLookX = 0;
    this.lastTouchLookY = 0;

    this.touchMode = 'auto';
    this.sensitivity = 1.0;

    this._cacheElements();
    this._bindKeyboard();
    this._bindMouse();
    this._bindTouch();
    this.updateTouchVisibility();
  }

  _cacheElements() {
    this.elTouchControls = document.getElementById('touch-controls');
    this.elDesktopHints = document.getElementById('desktop-hints');
    this.elJoyZone = document.getElementById('joystick-zone');
    this.elJoyKnob = document.getElementById('joystick-knob');

    this.elTouchJump = document.getElementById('touch-jump');
    this.elTouchTorch = document.getElementById('touch-torch');
    this.elTouchHeadlights = document.getElementById('touch-headlights');
    this.elTouchCam = document.getElementById('touch-cam');
    this.elTouchExitJeep = document.getElementById('touch-exit-jeep');
    this.elTouchHorn = document.getElementById('touch-horn');
    this.elTouchFire = document.getElementById('touch-fire');
    this.elTouchReload = document.getElementById('touch-reload');
    this.elTouchWeaponToggle = document.getElementById('touch-weapon-toggle');
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!this.active) {
      this.keys.clear();
      this.joyX = 0;
      this.joyY = 0;
      this.touchHandbrake = false;
      this.touchHorn = false;
      this._resetJoystickVisual();
    }
    this.updateTouchVisibility();
  }

  isTouchDevice() {
    return (
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.innerWidth <= 860
    );
  }

  setTouchMode(mode) {
    this.touchMode = mode;
    this.updateTouchVisibility();
  }

  setSensitivity(mult) {
    this.sensitivity = Math.max(0.5, Math.min(2.0, Number(mult) || 1.0));
  }

  updateTouchVisibility() {
    if (!this.active) {
      this.elTouchControls.classList.add('hidden');
      this.elDesktopHints.classList.add('hidden');
      return;
    }

    const showTouch =
      this.touchMode === 'on' ||
      (this.touchMode === 'auto' && this.isTouchDevice());

    this.elTouchControls.classList.toggle('hidden', !showTouch);
    this.elDesktopHints.classList.toggle('hidden', showTouch);
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;

      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (!this.keys.has(code)) {
        this.keys.add(code);
        if (code === 'Space') this.jumpQueued = true;
        if (code === 'KeyV') this.cb.onToggleCamera?.();
        if (code === 'KeyE') this.cb.onEnterExitJeep?.();
        if (code === 'KeyF') this.cb.onToggleLight?.();
        if (code === 'KeyN') this.cb.onToggleDayNight?.();
        if (code === 'KeyR') this.cb.onReload?.();
        if (code === 'Digit1') this.cb.onSelectSlot?.(1);
        if (code === 'Digit2') this.cb.onSelectSlot?.(2);
        if (code === 'Digit3') this.cb.onSelectSlot?.(3);
        if (code === 'KeyH') this.cb.onHornChange?.(true);
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      this.keys.delete(code);
      if (code === 'KeyH') this.cb.onHornChange?.(this.touchHorn);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isMouseDragging = false;
      this.touchHandbrake = false;
      this.touchHorn = false;
      this.cb.onHornChange?.(false);
    });
  }

  _bindMouse() {
    this.container.addEventListener('mousedown', (e) => {
      if (!this.active || e.button !== 0) return;
      if (document.pointerLockElement === this.container) {
        this.cb.onFire?.();
        return;
      }
      this.isMouseDragging = true;
      this.mouseDownX = e.clientX;
      this.mouseDownY = e.clientY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.mouseMovedDist = 0;
    });

    this.container.addEventListener('dblclick', () => {
      if (!this.active) return;
      if (document.pointerLockElement === this.container) {
        document.exitPointerLock?.();
      } else {
        this.container.requestPointerLock?.();
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.active) return;
      if (document.pointerLockElement === this.container) {
        this.lookDeltaX += e.movementX * 0.0028 * this.sensitivity;
        this.lookDeltaY += e.movementY * 0.0024 * this.sensitivity;
      } else if (this.isMouseDragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.mouseMovedDist += Math.hypot(dx, dy);
        this.lookDeltaX += dx * 0.0048 * this.sensitivity;
        this.lookDeltaY += dy * 0.004 * this.sensitivity;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (!this.isMouseDragging) return;
      this.isMouseDragging = false;
      // Clean left-click (not a camera drag) fires equipped weapon!
      if (this.active && e.button === 0 && this.mouseMovedDist < 7) {
        this.cb.onFire?.();
      }
    });

    // Mouse wheel cycles weapons [1 -> 2 -> 3]
    window.addEventListener(
      'wheel',
      (e) => {
        if (!this.active) return;
        if (Math.abs(e.deltaY) > 10) {
          this.cb.onCycleSlot?.(e.deltaY > 0 ? 1 : -1);
        }
      },
      { passive: true }
    );
  }

  _bindTouch() {
    const updateJoy = (clientX, clientY) => {
      const dx = clientX - this.joyOriginX;
      const dy = clientY - this.joyOriginY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(this.joyMaxRadius, dist);
      const angle = Math.atan2(dy, dx);
      const kx = Math.cos(angle) * clamped;
      const ky = Math.sin(angle) * clamped;

      this.elJoyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
      this.joyX = kx / this.joyMaxRadius;
      this.joyY = -ky / this.joyMaxRadius;
    };

    this.elJoyZone.addEventListener(
      'touchstart',
      (e) => {
        if (!this.active) return;
        e.preventDefault();
        if (this.joyTouchId !== null) return;
        const t = e.changedTouches[0];
        this.joyTouchId = t.identifier;
        this.elJoyZone.classList.add('active');
        const rect = this.elJoyZone.getBoundingClientRect();
        this.joyOriginX = rect.left + rect.width / 2;
        this.joyOriginY = rect.top + rect.height / 2;
        updateJoy(t.clientX, t.clientY);
      },
      { passive: false }
    );

    this.elJoyZone.addEventListener(
      'touchmove',
      (e) => {
        if (!this.active) return;
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this.joyTouchId) updateJoy(t.clientX, t.clientY);
        }
      },
      { passive: false }
    );

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyTouchId) {
          this.joyTouchId = null;
          this.joyX = 0;
          this.joyY = 0;
          this.elJoyZone.classList.remove('active');
          this._resetJoystickVisual();
        }
      }
    };
    this.elJoyZone.addEventListener('touchend', endJoy);
    this.elJoyZone.addEventListener('touchcancel', endJoy);

    // Canvas Touch Look-Around
    this.container.addEventListener(
      'touchstart',
      (e) => {
        if (!this.active) return;
        for (const t of e.changedTouches) {
          if (this.lookTouchId === null && t.identifier !== this.joyTouchId) {
            this.lookTouchId = t.identifier;
            this.lastTouchLookX = t.clientX;
            this.lastTouchLookY = t.clientY;
          }
        }
      },
      { passive: true }
    );

    this.container.addEventListener(
      'touchmove',
      (e) => {
        if (!this.active) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.lookTouchId) {
            const dx = t.clientX - this.lastTouchLookX;
            const dy = t.clientY - this.lastTouchLookY;
            this.lastTouchLookX = t.clientX;
            this.lastTouchLookY = t.clientY;
            this.lookDeltaX += dx * 0.0062 * this.sensitivity;
            this.lookDeltaY += dy * 0.0052 * this.sensitivity;
          }
        }
      },
      { passive: true }
    );

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) this.lookTouchId = null;
      }
    };
    this.container.addEventListener('touchend', endLook);
    this.container.addEventListener('touchcancel', endLook);

    const bindTap = (el, fn) => {
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (this.active) fn();
      });
    };

    bindTap(this.elTouchCam, () => this.cb.onToggleCamera?.());
    bindTap(this.elTouchTorch, () => this.cb.onToggleLight?.());
    bindTap(this.elTouchHeadlights, () => this.cb.onToggleLight?.());
    bindTap(this.elTouchExitJeep, () => this.cb.onEnterExitJeep?.());
    bindTap(this.elTouchFire, () => this.cb.onFire?.());
    bindTap(this.elTouchReload, () => this.cb.onReload?.());
    bindTap(this.elTouchWeaponToggle, () => this.cb.onToggleWeaponFan?.());

    // Collapsible Weapon Fan Slot Buttons
    [1, 2, 3].forEach((slot) => {
      const btn = document.getElementById(`slot-${slot}`);
      bindTap(btn, () => {
        this.cb.onSelectSlot?.(slot);
        this.cb.onCloseWeaponFan?.();
      });
    });

    this.elTouchJump.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!this.active) return;
      this.jumpQueued = true;
      this.touchHandbrake = true;
      this.elTouchJump.classList.add('active');
    });
    const releaseJump = () => {
      this.touchHandbrake = false;
      this.elTouchJump.classList.remove('active');
    };
    this.elTouchJump.addEventListener('pointerup', releaseJump);
    this.elTouchJump.addEventListener('pointercancel', releaseJump);
    this.elTouchJump.addEventListener('pointerleave', releaseJump);

    this.elTouchHorn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (!this.active) return;
      this.touchHorn = true;
      this.elTouchHorn.classList.add('active');
      this.cb.onHornChange?.(true);
    });
    const releaseHorn = () => {
      if (this.touchHorn) {
        this.touchHorn = false;
        this.elTouchHorn.classList.remove('active');
        this.cb.onHornChange?.(this.keys.has('KeyH'));
      }
    };
    this.elTouchHorn.addEventListener('pointerup', releaseHorn);
    this.elTouchHorn.addEventListener('pointercancel', releaseHorn);
    this.elTouchHorn.addEventListener('pointerleave', releaseHorn);

    window.addEventListener('resize', () => this.updateTouchVisibility());
  }

  _resetJoystickVisual() {
    if (this.elJoyKnob) this.elJoyKnob.style.transform = 'translate(0px, 0px)';
  }

  consumeInput() {
    let moveForward = 0;
    let moveRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    if (Math.abs(this.joyY) > 0.08) moveForward = this.joyY;
    if (Math.abs(this.joyX) > 0.08) moveRight = this.joyX;

    const input = {
      moveForward: Math.max(-1, Math.min(1, moveForward)),
      moveRight: Math.max(-1, Math.min(1, moveRight)),
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      jumpPressed: this.jumpQueued,
      handbrake: this.keys.has('Space') || this.touchHandbrake,
      lookDeltaX: this.lookDeltaX,
      lookDeltaY: this.lookDeltaY,
    };

    this.jumpQueued = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return input;
  }
}
