// Director's Cut v2.0 — Adaptive Dynamic Game BGM + 4x4 Jeep Retro Cassette / FM Radio Player
// Layer A: Rich procedural Sri Lankan atmospheric soundtrack (EXPLORE, ACTION, EMOTIONAL, VICTORY)
//          using warm bamboo-flute pentatonic melodies, soft tabla/hand-drum percussion & cinematic
//          string pads (zero harsh 8-bit beeps!), with automatic 22% ducking during Sinhala voice!
//          Also supports optional custom MP3 drop-ins at ./assets/audio/music/bgm_<mood>.mp3.
// Layer B: Creative 4x4 Jeep Retro Cassette Player with 3 built-in tapes, local MP3 upload
//          (URL.createObjectURL), and online audio / radio stream URL playback!

const CASSETTE_TAPES = [
  { id: 'jungle_theme', nameSi: 'Tape 1: වනාන්තර සංගීතය', nameEn: 'Tape 1: Jungle Theme', bpm: 92 },
  { id: 'patrol_groove', nameSi: 'Tape 2: ජීප් රයිඩ් බීට්', nameEn: 'Tape 2: Patrol Groove', bpm: 112 },
  { id: 'night_chill', nameSi: 'Tape 3: රාත්‍රී සන්සුන් නාද', nameEn: 'Tape 3: Night Chill', bpm: 76 },
];

// Pentatonic & warm cinematic scale frequencies (Hz)
const SCALES = {
  // D major pentatonic (Sri Lankan folk warmth)
  EXPLORE: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25],
  // D minor rhythmic tension
  ACTION: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33],
  // D natural minor heartfelt strings
  EMOTIONAL: [293.66, 329.63, 349.23, 440.0, 466.16, 523.25, 587.33],
  // Uplifting golden sunrise major progression
  VICTORY: [293.66, 369.99, 440.0, 493.88, 587.33, 739.99, 880.0],
};

export class MusicEngine {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.enabled = true;
    this.volume = 0.55;
    this.ducked = false;
    this.mood = 'EXPLORE'; // 'EXPLORE' | 'ACTION' | 'EMOTIONAL' | 'VICTORY'
    this.lang = 'si';

    // Layer A: procedural scheduler & optional custom MP3 hook
    this.musicGain = null;
    this.padGain = null;
    this.stepIndex = 0;
    this.beatAccum = 0;
    this.padTimer = 0;
    this.customMp3El = null;
    this.customMp3Checked = new Set();

    // Layer B: Retro Jeep Cassette Player state
    this.cassettePlaying = false;
    this.cassetteMode = 'tape'; // 'tape' | 'local' | 'url'
    this.tapeIndex = 0;
    this.cassetteStep = 0;
    this.cassetteAccum = 0;
    this.externalAudioEl = null;
    this.externalObjectUrl = null;
    this.externalTitle = '';
    this.deckOpen = false;

    this._cacheUI();
    this._bindUI();
  }

  _cacheUI() {
    this.elDeck = document.getElementById('cassette-deck');
    this.elTrackTitle = document.getElementById('cassette-track-title');
    this.elPlayBtn = document.getElementById('btn-cassette-play');
    this.elPrevBtn = document.getElementById('btn-cassette-prev');
    this.elNextBtn = document.getElementById('btn-cassette-next');
    this.elFileInput = document.getElementById('cassette-file-input');
    this.elUrlInput = document.getElementById('cassette-url-input');
    this.elUrlPlayBtn = document.getElementById('btn-cassette-url-play');
    this.elVolSlider = document.getElementById('cassette-volume');
    this.elToggleSwitch = document.getElementById('cassette-power');
    this.elReels = document.querySelectorAll('.cassette-reel');
    this.elTouchRadio = document.getElementById('touch-radio');
  }

  _bindUI() {
    document.getElementById('btn-cassette-close')?.addEventListener('click', () => this.toggleDeck(false));
    this.elTouchRadio?.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.toggleDeck();
    });

    this.elPlayBtn?.addEventListener('click', () => this.toggleCassettePlay());
    this.elPrevBtn?.addEventListener('click', () => this.prevTape());
    this.elNextBtn?.addEventListener('click', () => this.nextTape());

    this.elFileInput?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (file) this.playLocalFile(file);
    });

    this.elUrlPlayBtn?.addEventListener('click', () => {
      const url = this.elUrlInput?.value?.trim();
      if (url) this.playStreamUrl(url);
    });
    this.elUrlInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const url = this.elUrlInput.value.trim();
        if (url) this.playStreamUrl(url);
      }
    });

    this.elVolSlider?.addEventListener('input', (e) => {
      this.setVolume(parseFloat(e.target.value));
    });

    this.elToggleSwitch?.addEventListener('change', (e) => {
      this.setEnabled(e.target.checked);
    });

    this._syncDeckUI();
  }

  init() {
    if (this.musicGain || !this.audioEngine?.ctx) return;
    const ctx = this.audioEngine.ctx;
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = this._getEffectiveGain();
    this.musicGain.connect(this.audioEngine.masterGain || ctx.destination);
  }

  setLanguage(lang) {
    this.lang = lang === 'en' ? 'en' : 'si';
    this._syncDeckUI();
  }

  toggleDeck(forceState = null) {
    this.deckOpen = forceState === null ? !this.deckOpen : Boolean(forceState);
    this.elDeck?.classList.toggle('hidden', !this.deckOpen);
    this._syncDeckUI();
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    if (this.elToggleSwitch) this.elToggleSwitch.checked = this.enabled;
    if (!this.enabled) {
      if (this.externalAudioEl) this.externalAudioEl.pause();
      if (this.customMp3El) this.customMp3El.pause();
    } else if (this.cassettePlaying && this.cassetteMode !== 'tape' && this.externalAudioEl) {
      this.externalAudioEl.play().catch(() => {});
    }
    this._applyGain(0.18);
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.elVolSlider) this.elVolSlider.value = String(this.volume);
    this._applyGain(0.1);
  }

  // Smoothly auto-ducks BGM & Cassette player to 22% whenever Sinhala dialogue/walkie-talkie plays!
  setDucking(ducked) {
    this.ducked = Boolean(ducked);
    this._applyGain(this.ducked ? 0.14 : 0.45);
  }

  _getEffectiveGain() {
    if (!this.enabled || !this.audioEngine?.enabled) return 0.0;
    const duckMult = this.ducked ? 0.22 : 1.0;
    return this.volume * duckMult * 0.44;
  }

  _applyGain(rampSec = 0.2) {
    const ctx = this.audioEngine?.ctx;
    const g = this._getEffectiveGain();
    if (this.musicGain && ctx) {
      this.musicGain.gain.setTargetAtTime(g, ctx.currentTime, Math.max(0.03, rampSec));
    }
    const mediaVol = this.enabled ? this.volume * (this.ducked ? 0.22 : 1.0) : 0;
    if (this.externalAudioEl) this.externalAudioEl.volume = Math.max(0, Math.min(1, mediaVol));
    if (this.customMp3El) this.customMp3El.volume = Math.max(0, Math.min(1, mediaVol * 0.72));
  }

  setMood(newMood) {
    if (!SCALES[newMood] || this.mood === newMood) return;
    this.mood = newMood;
    this.stepIndex = 0;
    this.padTimer = 0;
    this._tryOptionalCustomMoodMp3(newMood);
  }

  // Optional custom MP3 drop-in hook: checks ./assets/audio/music/bgm_<mood>.mp3 cleanly
  async _tryOptionalCustomMoodMp3(mood) {
    const key = mood.toLowerCase();
    const url = `./assets/audio/music/bgm_${key}.mp3`;
    if (this.customMp3Checked.has(key)) return;
    this.customMp3Checked.add(key);

    // Only attempt optional custom BGM if user/developer drops a manifest or file later
    try {
      const manifestRes = await fetch('./assets/audio/music/manifest.json', { cache: 'no-store' });
      if (!manifestRes.ok) return;
      const manifest = await manifestRes.json();
      if (!manifest?.[key]) return;
      const el = new Audio(url);
      el.loop = true;
      el.volume = this.volume * (this.ducked ? 0.22 : 1.0) * 0.72;
      if (this.customMp3El) this.customMp3El.pause();
      this.customMp3El = el;
      if (this.enabled && !this.cassettePlaying) el.play().catch(() => {});
    } catch {
      // Smoothly defaults to built-in procedural adaptive soundtrack without noisy 404s!
    }
  }

  // --- Layer B: Jeep Retro Cassette Player Controls ---

  toggleCassettePlay() {
    this.audioEngine?.init();
    this.init();
    this.cassettePlaying = !this.cassettePlaying;

    if (this.cassettePlaying) {
      if (this.customMp3El) this.customMp3El.pause();
      if (this.cassetteMode !== 'tape' && this.externalAudioEl) {
        this.externalAudioEl.play().catch(() => {});
      }
    } else {
      if (this.externalAudioEl) this.externalAudioEl.pause();
    }
    this._applyGain(0.15);
    this._syncDeckUI();
  }

  prevTape() {
    this._stopExternalMedia();
    this.cassetteMode = 'tape';
    this.tapeIndex = (this.tapeIndex - 1 + CASSETTE_TAPES.length) % CASSETTE_TAPES.length;
    this.cassettePlaying = true;
    this.cassetteStep = 0;
    this._syncDeckUI();
  }

  nextTape() {
    this._stopExternalMedia();
    this.cassetteMode = 'tape';
    this.tapeIndex = (this.tapeIndex + 1) % CASSETTE_TAPES.length;
    this.cassettePlaying = true;
    this.cassetteStep = 0;
    this._syncDeckUI();
  }

  playLocalFile(file) {
    this.audioEngine?.init();
    this.init();
    this._stopExternalMedia();

    const objUrl = URL.createObjectURL(file);
    this.externalObjectUrl = objUrl;
    this.externalTitle = `📂 ${file.name.replace(/\.[^.]+$/, '').slice(0, 26)}`;
    this._startExternalAudio(objUrl, 'local');
  }

  playStreamUrl(url) {
    this.audioEngine?.init();
    this.init();
    this._stopExternalMedia();

    this.externalTitle = `🔗 ${url.replace(/^https?:\/\//, '').slice(0, 26)}`;
    this._startExternalAudio(url, 'url');
  }

  _startExternalAudio(src, mode) {
    const el = new Audio(src);
    el.loop = mode === 'local';
    el.crossOrigin = 'anonymous';
    el.volume = this.enabled ? this.volume * (this.ducked ? 0.22 : 1.0) : 0;
    this.externalAudioEl = el;
    this.cassetteMode = mode;
    this.cassettePlaying = true;
    if (this.customMp3El) this.customMp3El.pause();

    el.play().catch(() => {
      this.externalTitle = this.lang === 'si' ? '⚠️ ඕඩියෝ ලින්ක් දෝෂයකි' : '⚠️ Stream playback error';
      this.cassettePlaying = false;
      this._syncDeckUI();
    });
    this._syncDeckUI();
  }

  _stopExternalMedia() {
    if (this.externalAudioEl) {
      this.externalAudioEl.pause();
      this.externalAudioEl.src = '';
      this.externalAudioEl = null;
    }
    if (this.externalObjectUrl) {
      URL.revokeObjectURL(this.externalObjectUrl);
      this.externalObjectUrl = null;
    }
  }

  _syncDeckUI() {
    if (this.elPlayBtn) this.elPlayBtn.textContent = this.cassettePlaying ? '⏸️' : '▶️';
    if (this.elTrackTitle) {
      if (this.cassetteMode === 'tape') {
        const t = CASSETTE_TAPES[this.tapeIndex];
        this.elTrackTitle.textContent = this.lang === 'si' ? t.nameSi : t.nameEn;
      } else {
        this.elTrackTitle.textContent = this.externalTitle || 'Custom Audio';
      }
    }
    this.elReels?.forEach((r) => r.classList.toggle('spinning', this.cassettePlaying && this.enabled));
  }

  // --- Rich Pleasant Procedural Web Audio Instruments (Zero Harsh 8-bit Beeps!) ---

  // Warm Sri Lankan bamboo-flute-like voice (sine + gentle breathy triangle + soft vibrato)
  _playFluteNote(freq, dur, vol = 0.14) {
    const ctx = this.audioEngine?.ctx;
    if (!ctx || !this.musicGain || !this.enabled) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Subtle expressive pitch vibrato
    const vib = ctx.createOscillator();
    const vibGain = ctx.createGain();
    vib.frequency.value = 5.2;
    vibGain.gain.value = freq * 0.008;
    vib.connect(vibGain);
    vibGain.connect(osc.frequency);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    const otGain = ctx.createGain();
    otGain.gain.value = 0.08;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1850;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + Math.min(0.16, dur * 0.28));
    env.gain.setValueAtTime(vol * 0.82, now + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(lp);
    overtone.connect(otGain);
    otGain.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);

    osc.start(now);
    overtone.start(now);
    vib.start(now);
    osc.stop(now + dur + 0.05);
    overtone.stop(now + dur + 0.05);
    vib.stop(now + dur + 0.05);
  }

  // Warm cinematic string / atmospheric pad chord
  _playPadChord(freqs, dur, vol = 0.09) {
    const ctx = this.audioEngine?.ctx;
    if (!ctx || !this.musicGain || !this.enabled) return;
    const now = ctx.currentTime;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);
    lp.frequency.linearRampToValueAtTime(1100, now + dur * 0.5);
    lp.frequency.linearRampToValueAtTime(540, now + dur);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + dur * 0.32);
    env.gain.setValueAtTime(vol * 0.85, now + dur * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    lp.connect(env);
    env.connect(this.musicGain);

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.value = (idx % 2 === 0 ? 1 : -1) * 5;
      osc.connect(lp);
      osc.start(now);
      osc.stop(now + dur + 0.08);
    });
  }

  // Soft Sri Lankan tabla / hand-drum percussion
  _playTablaHit(pitch = 130, vol = 0.16, muted = false) {
    const ctx = this.audioEngine?.ctx;
    if (!ctx || !this.musicGain || !this.enabled) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(pitch * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(pitch, now + 0.075);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, now + (muted ? 0.09 : 0.24));

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  // Warm soft Rhodes / acoustic bass pluck
  _playWarmBass(freq, dur = 0.45, vol = 0.16) {
    const ctx = this.audioEngine?.ctx;
    if (!ctx || !this.musicGain || !this.enabled) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 340;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(lp);
    lp.connect(env);
    env.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  _stepAdaptiveBGM() {
    const s = this.stepIndex++;
    const scale = SCALES[this.mood] || SCALES.EXPLORE;

    if (this.mood === 'EXPLORE') {
      // Warm jungle pad every 8 beats
      if (s % 8 === 0) {
        const chords = [
          [146.83, 220.0, 293.66], // D5 warm
          [164.81, 246.94, 329.63], // Em
          [196.0, 246.94, 293.66], // G
          [146.83, 185.0, 220.0], // D
        ];
        this._playPadChord(chords[Math.floor(s / 8) % chords.length], 4.2, 0.085);
      }
      // Soft tabla pulse
      if (s % 4 === 0) this._playTablaHit(98, 0.12, false);
      if (s % 4 === 2) this._playTablaHit(168, 0.075, true);
      // Sparse lyrical bamboo-flute motif
      const melodyPattern = [0, -1, 2, 3, -1, 4, 2, -1, 5, -1, 4, 3, 2, -1, 0, -1];
      const noteIdx = melodyPattern[s % melodyPattern.length];
      if (noteIdx >= 0) {
        this._playFluteNote(scale[noteIdx], 0.95, 0.11);
      }
    } else if (this.mood === 'ACTION') {
      // Driving rhythmic chase percussion + tense bass
      if (s % 8 === 0) {
        const roots = [146.83, 130.81, 116.54, 130.81];
        const r = roots[Math.floor(s / 8) % roots.length];
        this._playPadChord([r, r * 1.5, r * 2], 2.2, 0.09);
      }
      if (s % 2 === 0) this._playTablaHit(86, 0.2, false);
      else this._playTablaHit(192, 0.11, true);
      if (s % 4 === 0 || s % 4 === 3) {
        this._playWarmBass(s % 8 < 4 ? 73.42 : 65.41, 0.28, 0.2);
      }
      const tension = [0, -1, 3, -1, 2, 3, 5, -1];
      const n = tension[s % tension.length];
      if (n >= 0) this._playFluteNote(scale[n], 0.36, 0.1);
    } else if (this.mood === 'EMOTIONAL') {
      // Deep heartfelt cinematic strings when tending to wounded Kavantissa in rain
      if (s % 8 === 0) {
        const chords = [
          [146.83, 174.61, 220.0, 293.66], // Dm
          [116.54, 174.61, 233.08, 293.66], // Bb
          [130.81, 196.0, 261.63, 329.63], // C
          [110.0, 164.81, 220.0, 261.63], // Am
        ];
        this._playPadChord(chords[Math.floor(s / 8) % chords.length], 5.4, 0.125);
      }
      const sadFlute = [3, -1, -1, 2, 0, -1, -1, -1, 4, -1, 3, -1, 2, -1, 0, -1];
      const n = sadFlute[s % sadFlute.length];
      if (n >= 0) this._playFluteNote(scale[n], 1.55, 0.12);
    } else if (this.mood === 'VICTORY') {
      // Uplifting golden sunrise orchestral swell!
      if (s % 8 === 0) {
        const chords = [
          [146.83, 220.0, 293.66, 369.99], // D major
          [196.0, 246.94, 293.66, 392.0], // G major
          [220.0, 277.18, 329.63, 440.0], // A major
          [146.83, 220.0, 293.66, 440.0], // D major resolve
        ];
        this._playPadChord(chords[Math.floor(s / 8) % chords.length], 4.6, 0.13);
      }
      if (s % 4 === 0) this._playTablaHit(110, 0.13, false);
      const triumph = [0, 2, 3, 4, -1, 5, 4, 3, 4, -1, 6, -1, 5, 4, 2, 0];
      const n = triumph[s % triumph.length];
      if (n >= 0) this._playFluteNote(scale[n], 0.85, 0.135);
    }
  }

  _stepCassetteTape() {
    const s = this.cassetteStep++;
    const tape = CASSETTE_TAPES[this.tapeIndex];

    if (tape.id === 'jungle_theme') {
      // Tape 1: Warm Sri Lankan folk rhythm & flute
      const scale = SCALES.EXPLORE;
      if (s % 8 === 0) this._playPadChord([146.83, 220.0, 293.66], 3.2, 0.08);
      if (s % 4 === 0) this._playTablaHit(96, 0.17, false);
      if (s % 4 === 2) this._playTablaHit(175, 0.12, true);
      if (s % 4 === 3) this._playTablaHit(145, 0.09, true);
      const pat = [0, 2, 3, 4, 3, 2, 0, -1, 4, 5, 4, 3, 2, 3, 0, -1];
      if (pat[s % 16] >= 0) this._playFluteNote(scale[pat[s % 16]], 0.52, 0.13);
    } else if (tape.id === 'patrol_groove') {
      // Tape 2: Upbeat 4x4 Jeep Patrol Groove
      const bass = [110, -1, 110, 130.81, 146.83, -1, 130.81, 98];
      if (bass[s % 8] > 0) this._playWarmBass(bass[s % 8], 0.34, 0.22);
      if (s % 2 === 0) this._playTablaHit(82, 0.19, false);
      if (s % 4 === 2) this._playTablaHit(210, 0.12, true);
      if (s % 8 === 0) this._playPadChord([220, 261.63, 329.63], 2.2, 0.095);
      const lead = [3, -1, 4, 5, -1, 4, 2, 0];
      if (lead[s % 8] >= 0) this._playFluteNote(SCALES.EXPLORE[lead[s % 8]], 0.36, 0.11);
    } else {
      // Tape 3: Night Chill atmospheric pads & gentle chimes
      if (s % 8 === 0) {
        const ch = s % 16 === 0 ? [130.81, 196.0, 246.94, 329.63] : [110.0, 164.81, 220.0, 293.66];
        this._playPadChord(ch, 5.0, 0.11);
      }
      const chill = [0, -1, 3, -1, 5, -1, 4, -1];
      if (chill[s % 8] >= 0) this._playFluteNote(SCALES.EXPLORE[chill[s % 8]], 1.35, 0.095);
    }
  }

  update(dt, { started = false } = {}) {
    if (!started || !this.enabled || !this.audioEngine?.initialized || !this.audioEngine?.enabled) return;
    this.init();

    // If Jeep Cassette Player is active, play cassette tape (or external MP3/stream handles itself!)
    if (this.cassettePlaying) {
      if (this.cassetteMode === 'tape') {
        const tape = CASSETTE_TAPES[this.tapeIndex];
        const stepDur = 60 / tape.bpm / 2; // eighth-note pulse
        this.cassetteAccum += dt;
        if (this.cassetteAccum >= stepDur) {
          this.cassetteAccum -= stepDur;
          this._stepCassetteTape();
        }
      }
      return;
    }

    // Otherwise run Adaptive Dynamic Game BGM (unless custom MP3 is playing)
    if (this.customMp3El && !this.customMp3El.paused) return;

    const stepDur =
      this.mood === 'ACTION' ? 0.27 :
      this.mood === 'EMOTIONAL' ? 0.68 :
      this.mood === 'VICTORY' ? 0.48 : 0.56;

    this.beatAccum += dt;
    if (this.beatAccum >= stepDur) {
      this.beatAccum -= stepDur;
      this._stepAdaptiveBGM();
    }
  }
}
