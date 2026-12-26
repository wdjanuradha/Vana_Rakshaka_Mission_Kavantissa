// Responsive Mobile Multi-Touch + Desktop Keyboard/Mouse Input Manager

export class InputController {
  constructor(canvasContainer, callbacks = {}) {
    this.container = canvasContainer;
    this.cb = callbacks;
    this.active = false;

    // Keyboard state
    this.keys = new Set();
    this.jumpQueued = false;
    this.touchHandbrake = false;
    this.touchHorn = false;

    // Mouse look state (drag always works; double-click toggles pointer lock)
    this.isMouseDragging = false;
    this.lastMouseX = 0;
    this.lastMouseY = 0;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    // Virtual joystick state
    this.joyTouchId = null;
    this.joyOriginX = 0;
    this.joyOriginY = 0;
    this.joyX = 0; // -1..1 (right positive)
    this.joyY = 0; // -1..1 (forward positive)
    this.joyMaxRadius = 44;

    // Touch look pad state
    this.lookTouchId = null;
    this.lastTouchLookX = 0;
    this.lastTouchLookY = 0;

    this.touchMode = 'auto'; // 'auto' | 'on' | 'off'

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
    this.elTouchCam = document.getElementById('touch-cam');
    this.elTouchJeep = document.getElementById('touch-jeep');
    this.elTouchHorn = document.getElementById('touch-horn');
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
        if (code === 'KeyV' && this.cb.onToggleCamera) this.cb.onToggleCamera();
        if (code === 'KeyE' && this.cb.onEnterExitJeep) this.cb.onEnterExitJeep();
        if (code === 'KeyF' && this.cb.onToggleLight) this.cb.onToggleLight();
        if (code === 'KeyN' && this.cb.onToggleDayNight) this.cb.onToggleDayNight();
        if (code === 'KeyH' && this.cb.onHornChange) this.cb.onHornChange(true);
      }
    });

    window.addEventListener('keyup', (e) => {
      const code = e.code;
      this.keys.delete(code);
      if (code === 'KeyH' && this.cb.onHornChange) {
        this.cb.onHornChange(this.touchHorn);
      }
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isMouseDragging = false;
      this.touchHandbrake = false;
      this.touchHorn = false;
      if (this.cb.onHornChange) this.cb.onHornChange(false);
    });
  }

  _bindMouse() {
    this.container.addEventListener('mousedown', (e) => {
      if (!this.active || e.button !== 0) return;
      this.isMouseDragging = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    });

    // Double-click canvas to optionally enter FPS Pointer Lock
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
        this.lookDeltaX += e.movementX * 0.0028;
        this.lookDeltaY += e.movementY * 0.0024;
      } else if (this.isMouseDragging) {
        const dx = e.clientX - this.lastMouseX;
        const dy = e.clientY - this.lastMouseY;
        this.lastMouseX = e.clientX;
        this.lastMouseY = e.clientY;
        this.lookDeltaX += dx * 0.0048;
        this.lookDeltaY += dy * 0.004;
      }
    });

    window.addEventListener('mouseup', () => {
      this.isMouseDragging = false;
    });
  }

  _bindTouch() {
    // 1. Virtual Left Joystick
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
      this.joyY = -ky / this.joyMaxRadius; // Up on screen = positive forward
    };

    this.elJoyZone.addEventListener('touchstart', (e) => {
      if (!this.active) return;
      e.preventDefault();
      if (this.joyTouchId !== null) return;
      const t = e.changedTouches[0];
      this.joyTouchId = t.identifier;
      const rect = this.elJoyZone.getBoundingClientRect();
      this.joyOriginX = rect.left + rect.width / 2;
      this.joyOriginY = rect.top + rect.height / 2;
      updateJoy(t.clientX, t.clientY);
    }, { passive: false });

    this.elJoyZone.addEventListener('touchmove', (e) => {
      if (!this.active) return;
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyTouchId) {
          updateJoy(t.clientX, t.clientY);
        }
      }
    }, { passive: false });

    const endJoy = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.joyTouchId) {
          this.joyTouchId = null;
          this.joyX = 0;
          this.joyY = 0;
          this._resetJoystickVisual();
        }
      }
    };
    this.elJoyZone.addEventListener('touchend', endJoy);
    this.elJoyZone.addEventListener('touchcancel', endJoy);

    // Also allow pointer dragging joystick when testing touch controls with mouse
    let mouseJoyActive = false;
    this.elJoyZone.addEventListener('mousedown', (e) => {
      if (!this.active) return;
      e.stopPropagation();
      mouseJoyActive = true;
      const rect = this.elJoyZone.getBoundingClientRect();
      this.joyOriginX = rect.left + rect.width / 2;
      this.joyOriginY = rect.top + rect.height / 2;
      updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => {
      if (mouseJoyActive) updateJoy(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => {
      if (mouseJoyActive) {
        mouseJoyActive = false;
        this.joyX = 0;
        this.joyY = 0;
        this._resetJoystickVisual();
      }
    });

    // 2. Canvas Touch Look-Around (multi-touch safe)
    this.container.addEventListener('touchstart', (e) => {
      if (!this.active) return;
      for (const t of e.changedTouches) {
        if (this.lookTouchId === null && t.identifier !== this.joyTouchId) {
          this.lookTouchId = t.identifier;
          this.lastTouchLookX = t.clientX;
          this.lastTouchLookY = t.clientY;
        }
      }
    }, { passive: true });

    this.container.addEventListener('touchmove', (e) => {
      if (!this.active) return;
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) {
          const dx = t.clientX - this.lastTouchLookX;
          const dy = t.clientY - this.lastTouchLookY;
          this.lastTouchLookX = t.clientX;
          this.lastTouchLookY = t.clientY;
          this.lookDeltaX += dx * 0.0062;
          this.lookDeltaY += dy * 0.0052;
        }
      }
    }, { passive: true });

    const endLook = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.lookTouchId) {
          this.lookTouchId = null;
        }
      }
    };
    this.container.addEventListener('touchend', endLook);
    this.container.addEventListener('touchcancel', endLook);

    // 3. Tactile Circular Action Buttons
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
    bindTap(this.elTouchJeep, () => this.cb.onEnterExitJeep?.());

    // Jump / Handbrake (hold-capable)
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

    // Horn (hold-capable)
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
    if (this.elJoyKnob) {
      this.elJoyKnob.style.transform = 'translate(0px, 0px)';
    }
  }

  consumeInput() {
    let moveForward = 0;
    let moveRight = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveForward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveForward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveRight += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveRight -= 1;

    // Blend virtual joystick analog input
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

    // Reset one-shot triggers & look deltas
    this.jumpQueued = false;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    return input;
  }
}
