// Procedural Web Audio API sound engine for Vana Rakshaka
// Zero external audio assets required — synthesizes jungle ambience, birds,
// night crickets, jeep engine hum, horn, footsteps, and tactical clicks.

export class JungleAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = true;
    this.initialized = false;

    this.nightFactor = 0; // 0 = day, 1 = night
    this.windGain = null;
    this.cricketGain = null;

    // Engine nodes
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineActive = false;

    // Horn nodes
    this.hornGain = null;
    this.hornOsc1 = null;
    this.hornOsc2 = null;
    this.hornActive = false;

    // Timers for procedural wildlife calls
    this.birdTimer = 1.4;
    this.owlTimer = 4.0;
    this.cricketPulseTimer = 0;
    this.noiseBuffer = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? 0.65 : 0.0;
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(2.5);

    this._setupWindBed();
    this._setupEngineSynth();
    this._setupHornSynth();

    this.initialized = true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? 0.65 : 0.0,
        this.ctx.currentTime,
        0.08
      );
    }
  }

  _createNoiseBuffer(seconds) {
    const sampleRate = this.ctx.sampleRate;
    const length = Math.floor(sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // Soft pink-ish noise for warm natural rustling
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.04) * 0.55;
    }
    return buffer;
  }

  _setupWindBed() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.9;

    // Gentle LFO for breeze swells
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.16;

    src.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    src.start();
  }

  _setupEngineSynth() {
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 170;
    this.engineFilter.Q.value = 2.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

    // Rugged 4x4 diesel rumble (two detuned low oscillators)
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc1.type = 'sawtooth';
    this.engineOsc1.frequency.value = 46;

    this.engineOsc2 = this.ctx.createOscillator();
    this.engineOsc2.type = 'triangle';
    this.engineOsc2.frequency.value = 91;

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.45;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(subGain);
    subGain.connect(this.engineFilter);

    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  _setupHornSynth() {
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 1.4;

    this.hornGain = this.ctx.createGain();
    this.hornGain.gain.value = 0.0;

    // Dual-tone 4x4 horn (F#4 + A#4 rough interval)
    this.hornOsc1 = this.ctx.createOscillator();
    this.hornOsc1.type = 'sawtooth';
    this.hornOsc1.frequency.value = 370;

    this.hornOsc2 = this.ctx.createOscillator();
    this.hornOsc2.type = 'sawtooth';
    this.hornOsc2.frequency.value = 466;

    this.hornOsc1.connect(filter);
    this.hornOsc2.connect(filter);
    filter.connect(this.hornGain);
    this.hornGain.connect(this.masterGain);

    this.hornOsc1.start();
    this.hornOsc2.start();
  }

  setHorn(active) {
    if (!this.initialized || !this.ctx || !this.hornGain) return;
    if (this.hornActive === active) return;
    this.hornActive = active;
    const now = this.ctx.currentTime;
    this.hornGain.gain.cancelScheduledValues(now);
    this.hornGain.gain.setTargetAtTime(active ? 0.24 : 0.0, now, active ? 0.015 : 0.04);
  }

  playIgnition() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Brief starter crank pulse
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.linearRampToValueAtTime(115, now + 0.14);
    osc.frequency.linearRampToValueAtTime(75, now + 0.26);
    osc.frequency.linearRampToValueAtTime(135, now + 0.42);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + 0.48);
  }

  playClick(high = false) {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(high ? 1180 : 720, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 580 : 320, now + 0.045);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playFootstep(surface = 'grass') {
    if (!this.initialized || !this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const offset = Math.random() * 1.5;

    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (surface === 'water') {
      filter.type = 'bandpass';
      filter.frequency.value = 1050 + Math.random() * 350;
      filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, offset, 0.18);
    } else if (surface === 'gravel') {
      filter.type = 'bandpass';
      filter.frequency.value = 1400 + Math.random() * 450;
      filter.Q.value = 0.8;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, offset, 0.1);
    } else {
      // Grass / leaf litter
      filter.type = 'lowpass';
      filter.frequency.value = 480 + Math.random() * 180;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now, offset, 0.11);
    }
  }

  _playBirdChirp() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const style = Math.floor(Math.random() * 3);

    if (style === 0) {
      // Melodic dry-zone robin / songbird two-note chirp
      const base = 2100 + Math.random() * 900;
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * (i === 0 ? 1.32 : 0.86), t + 0.1);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.032, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
      }
    } else if (style === 1) {
      // Distant Sri Lankan Koel-like rising whistle
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f = 920 + Math.random() * 160;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.48, now + 0.28);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } else {
      // Rapid jungle trill
      const f = 2900 + Math.random() * 700;
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f + 350, t + 0.04);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.02, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.052);
      }
    }
  }

  _playCricketPulse(intensity) {
    if (!this.ctx || !this.enabled || intensity < 0.05) return;
    const now = this.ctx.currentTime;
    const freq = Math.random() > 0.45 ? 4350 : 5150;
    const pulses = 3 + Math.floor(Math.random() * 2);

    for (let i = 0; i < pulses; i++) {
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 90, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.014 * intensity, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.036);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.04);
    }
  }

  _playOwlHoot(intensity) {
    if (!this.ctx || !this.enabled || intensity < 0.25) return;
    const now = this.ctx.currentTime;
    const notes = [410, 355];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.38;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.3);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.025 * intensity, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  update(dt, { nightFactor = 0, inJeep = false, jeepSpeedRatio = 0, jeepThrottle = 0 }) {
    if (!this.initialized || !this.ctx) return;

    this.nightFactor = nightFactor;
    const now = this.ctx.currentTime;

    // Gentle wind ambience
    if (this.windGain) {
      const targetWind = 0.15 - nightFactor * 0.04;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.25);
    }

    // Jeep engine hum
    if (this.engineGain && this.engineOsc1 && this.engineOsc2 && this.engineFilter) {
      const targetVol = inJeep ? 0.13 + Math.min(1, jeepSpeedRatio) * 0.08 + Math.abs(jeepThrottle) * 0.03 : 0.0;
      const baseHz = 44 + Math.min(1.2, jeepSpeedRatio) * 58 + Math.abs(jeepThrottle) * 14;
      const filterHz = 165 + Math.min(1.2, jeepSpeedRatio) * 290 + Math.abs(jeepThrottle) * 90;

      this.engineGain.gain.setTargetAtTime(targetVol, now, inJeep ? 0.08 : 0.18);
      this.engineOsc1.frequency.setTargetAtTime(baseHz, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(baseHz * 1.98, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(filterHz, now, 0.08);
    }

    // Daytime birds
    if (nightFactor < 0.72) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this._playBirdChirp();
        this.birdTimer = 2.0 + Math.random() * 3.8 + nightFactor * 3.0;
      }
    }

    // Nighttime crickets & owls
    if (nightFactor > 0.25) {
      this.cricketPulseTimer -= dt;
      if (this.cricketPulseTimer <= 0) {
        this._playCricketPulse(nightFactor);
        this.cricketPulseTimer = 0.35 + Math.random() * 0.45;
      }

      this.owlTimer -= dt;
      if (this.owlTimer <= 0) {
        this._playOwlHoot(nightFactor);
        this.owlTimer = 7.0 + Math.random() * 9.0;
      }
    }
  }
}
