// Procedural Web Audio API Spatial Jungle & Tactical Weapon Sound Engine
// Synthesizes dry-zone birds, deep-jungle cicada chorus, distant peacock calls,
// night crickets/owls, directional 2-stroke chainsaw buzzing, 4x4 diesel engine & horn,
// 9mm pistol shots, Ali-Wedi launcher + aerial thunder-flash boom, elephant trumpet & SFX.

export class JungleAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.enabled = true;
    this.initialized = false;

    this.nightFactor = 0;
    this.deepJungleFactor = 0;
    this.windGain = null;
    this.cicadaGain = null;
    this.rainGain = null;

    // Engine nodes
    this.engineGain = null;
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;

    // Horn nodes
    this.hornGain = null;
    this.hornActive = false;

    // Spatial Chainsaw nodes (louder as you near illegal logging clearing)
    this.chainsawGain = null;
    this.chainsawOsc = null;
    this.chainsawLfo = null;

    // Timers
    this.birdTimer = 1.3;
    this.peacockTimer = 6.5;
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
    this.masterGain.gain.value = this.enabled ? 0.68 : 0.0;
    this.masterGain.connect(this.ctx.destination);

    this.noiseBuffer = this._createNoiseBuffer(2.5);

    this._setupWindBed();
    this._setupRainBed();
    this._setupCicadaBed();
    this._setupChainsawSynth();
    this._setupEngineSynth();
    this._setupHornSynth();

    this.initialized = true;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.enabled ? 0.68 : 0.0,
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
    filter.frequency.value = 540;
    filter.Q.value = 0.85;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 190;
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

  // Storm rain shower bed for Mission 4 & Mission 5 rescue
  _setupRainBed() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 950;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5200;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    src.start();
  }

  // Deep jungle daytime cicada shimmer bed
  _setupCicadaBed() {
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = 4650;

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 5200;
    bp.Q.value = 4.2;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 18;
    lfoGain.gain.value = 320;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfo.start();

    this.cicadaGain = this.ctx.createGain();
    this.cicadaGain.gain.value = 0.0;

    osc.connect(bp);
    bp.connect(this.cicadaGain);
    this.cicadaGain.connect(this.masterGain);
    osc.start();
  }

  // Directional illegal logging 2-stroke chainsaw buzz
  _setupChainsawSynth() {
    this.chainsawOsc = this.ctx.createOscillator();
    this.chainsawOsc.type = 'sawtooth';
    this.chainsawOsc.frequency.value = 112;

    const subOsc = this.ctx.createOscillator();
    subOsc.type = 'square';
    subOsc.frequency.value = 56;

    // Revving modulation simulating cutting through timber trunks
    this.chainsawLfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    this.chainsawLfo.frequency.value = 0.42;
    lfoGain.gain.value = 42;
    this.chainsawLfo.connect(lfoGain);
    lfoGain.connect(this.chainsawOsc.frequency);
    this.chainsawLfo.start();

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 680;
    bp.Q.value = 1.3;

    this.chainsawGain = this.ctx.createGain();
    this.chainsawGain.gain.value = 0.0;

    this.chainsawOsc.connect(bp);
    subOsc.connect(bp);
    bp.connect(this.chainsawGain);
    this.chainsawGain.connect(this.masterGain);

    this.chainsawOsc.start();
    subOsc.start();
  }

  _setupEngineSynth() {
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 170;
    this.engineFilter.Q.value = 2.2;

    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;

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

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 370;

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.value = 466;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this.hornGain);
    this.hornGain.connect(this.masterGain);

    osc1.start();
    osc2.start();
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

  // Punchy 9mm DWC Service Pistol shot
  playPistolShot() {
    if (!this.initialized || !this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Sharp crack burst
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1450;
    hp.Q.value = 0.65;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.58, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    src.connect(hp);
    hp.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, Math.random() * 0.5, 0.18);

    // Low-end muzzle punch
    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
    oGain.gain.setValueAtTime(0.45, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  // Heavy Ali-Wedi flare launcher thump + delayed echoing thunder-flash boom!
  playAliWediLaunch() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.18);
    g.gain.setValueAtTime(0.46, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playAliWediBoom() {
    if (!this.initialized || !this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // Massive jungle thunder-flash crack + echo tail
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(240, now + 0.85);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.85, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(now, 0.1, 0.96);

    const boom = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(110, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    bGain.gain.setValueAtTime(0.68, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    boom.connect(bGain);
    bGain.connect(this.masterGain);
    boom.start(now);
    boom.stop(now + 0.5);
  }

  playReload() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [0, 0.18, 0.34].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(idx === 2 ? 980 : 620 + idx * 140, now + offset);
      osc.frequency.exponentialRampToValueAtTime(280, now + offset + 0.04);
      g.gain.setValueAtTime(0.11, now + offset);
      g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.055);
    });
  }

  // Dramatic Sri Lankan wild elephant trumpet!
  playElephantTrumpet() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';

    osc.frequency.setValueAtTime(290, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.24);
    osc.frequency.linearRampToValueAtTime(510, now + 0.58);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.95);

    osc2.frequency.setValueAtTime(580, now);
    osc2.frequency.exponentialRampToValueAtTime(1260, now + 0.24);
    osc2.frequency.exponentialRampToValueAtTime(420, now + 0.95);

    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920;
    bp.Q.value = 1.6;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.12);
    g.gain.setValueAtTime(0.28, now + 0.55);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

    osc.connect(bp);
    osc2.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.0);
    osc2.stop(now + 1.0);
  }

  // Soft low distressed elephant rumble when Kavantissa is wounded
  playElephantRumble() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(66, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 1.15);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 170;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.25);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  // Distant echoing poacher rifle blast in the stormy night (Mission 4 alert)
  playDistantGunshot() {
    if (!this.initialized || !this.ctx || !this.enabled || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + 1.1);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.45, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now, 0.2, 1.25);
  }

  playArrestClick() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [0, 0.09, 0.17].forEach((t, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1400 + i * 240, now + t);
      g.gain.setValueAtTime(0.14, now + t);
      g.gain.exponentialRampToValueAtTime(0.001, now + t + 0.045);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now + t);
      osc.stop(now + t + 0.05);
    });
  }

  // Crisp tactile hit confirmation thud when landing a Service Pistol hit on a fleeing logger
  playHitmarker() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(135, now + 0.07);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.085);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playRewardChime() {
    if (!this.initialized || !this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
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

  _playBirdChirp(boost = 1.0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const style = Math.floor(Math.random() * 3);
    if (style === 0) {
      const base = 2100 + Math.random() * 900;
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.14;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, t);
        osc.frequency.exponentialRampToValueAtTime(base * (i === 0 ? 1.32 : 0.86), t + 0.1);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.032 * boost, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.12);
      }
    } else if (style === 1) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const f = 920 + Math.random() * 160;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 1.48, now + 0.28);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028 * boost, now + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.36);
    } else {
      const f = 2900 + Math.random() * 700;
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        osc.frequency.linearRampToValueAtTime(f + 350, t + 0.04);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.02 * boost, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(t);
        osc.stop(t + 0.052);
      }
    }
  }

  // Iconic distant Sri Lankan peacock call ("may-aaaow")
  _playPeacockCall(intensity) {
    if (!this.ctx || !this.enabled || intensity < 0.15) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1120, now);
    osc.frequency.linearRampToValueAtTime(1320, now + 0.18);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.72);

    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 3.2;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032 * intensity, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);

    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.8);
  }

  _playCricketPulse(intensity) {
    if (!this.ctx || !this.enabled || intensity < 0.05) return;
    const now = this.ctx.currentTime;
    const freq = Math.random() > 0.45 ? 4350 : 5150;
    for (let i = 0; i < 3; i++) {
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + (Math.random() - 0.5) * 90, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.015 * intensity, t + 0.008);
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
    [410, 355].forEach((f, idx) => {
      const t = now + idx * 0.38;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.92, t + 0.3);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.026 * intensity, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  update(dt, {
    nightFactor = 0,
    deepJungleFactor = 0,
    stormFactor = 0,
    chainsawIntensity = 0,
    inJeep = false,
    jeepSpeedRatio = 0,
    jeepThrottle = 0,
  }) {
    if (!this.initialized || !this.ctx) return;

    this.nightFactor = nightFactor;
    this.deepJungleFactor = deepJungleFactor;
    const now = this.ctx.currentTime;

    // Wind & rustling leaves (richer inside deep jungle & storm)
    if (this.windGain) {
      const targetWind = 0.14 + deepJungleFactor * 0.09 + stormFactor * 0.1 - nightFactor * 0.03;
      this.windGain.gain.setTargetAtTime(targetWind, now, 0.25);
    }

    // Tropical storm rain shower bed
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(stormFactor * 0.22, now, 0.45);
    }

    // Deep-jungle daytime cicada shimmer chorus
    if (this.cicadaGain) {
      const cicadaVol = Math.max(0, deepJungleFactor * (1 - nightFactor * 0.65) * 0.024);
      this.cicadaGain.gain.setTargetAtTime(cicadaVol, now, 0.35);
    }

    // Directional spatial chainsaw buzz from illegal logging clearing
    if (this.chainsawGain) {
      const sawVol = Math.max(0, Math.min(1, chainsawIntensity)) * 0.18;
      this.chainsawGain.gain.setTargetAtTime(sawVol, now, 0.18);
    }

    // 4x4 Diesel Jeep Engine Hum
    if (this.engineGain && this.engineOsc1 && this.engineOsc2 && this.engineFilter) {
      const targetVol = inJeep
        ? 0.13 + Math.min(1, jeepSpeedRatio) * 0.08 + Math.abs(jeepThrottle) * 0.03
        : 0.0;
      const baseHz = 44 + Math.min(1.2, jeepSpeedRatio) * 58 + Math.abs(jeepThrottle) * 14;
      const filterHz = 165 + Math.min(1.2, jeepSpeedRatio) * 290 + Math.abs(jeepThrottle) * 90;

      this.engineGain.gain.setTargetAtTime(targetVol, now, inJeep ? 0.08 : 0.18);
      this.engineOsc1.frequency.setTargetAtTime(baseHz, now, 0.06);
      this.engineOsc2.frequency.setTargetAtTime(baseHz * 1.98, now, 0.06);
      this.engineFilter.frequency.setTargetAtTime(filterHz, now, 0.08);
    }

    // Daytime birds & distant Sri Lankan peacock calls
    if (nightFactor < 0.72) {
      this.birdTimer -= dt;
      if (this.birdTimer <= 0) {
        this._playBirdChirp(1.0 + deepJungleFactor * 0.65);
        this.birdTimer = (1.6 + Math.random() * 3.0) * (1 - deepJungleFactor * 0.38) + nightFactor * 2.5;
      }

      this.peacockTimer -= dt;
      if (this.peacockTimer <= 0) {
        this._playPeacockCall(0.35 + deepJungleFactor * 0.65);
        this.peacockTimer = 9.0 + Math.random() * 10.0;
      }
    }

    // Night crickets & owls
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
