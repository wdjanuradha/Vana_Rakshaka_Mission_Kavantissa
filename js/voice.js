// Walkie-Talkie Radio Comms & Bilingual Voice System
// Features procedural Web Audio radio squelch / Roger beeps, optional custom MP3 voice
// override check (assets/audio/voice_<id>_<lang>.mp3), SpeechSynthesis fallback (en / si-LK),
// and sleek bottom-center animated radio subtitle UI.

export class RadioVoiceSystem {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.lang = 'en';
    this.muted = false;
    this.queue = [];
    this.isPlaying = false;
    this.activeTimer = null;
    this.currentAudioEl = null;
    this.currentPayload = null;
    this.availableVoices = [];

    this._cacheElements();
    this._loadVoices();
  }

  _cacheElements() {
    this.elBox = document.getElementById('radio-comms');
    this.elIcon = document.getElementById('radio-speaker-icon');
    this.elName = document.getElementById('radio-speaker-name');
    this.elWave = document.getElementById('radio-waveform');
    this.elMain = document.getElementById('radio-text-main');
    this.elSub = document.getElementById('radio-text-sub');
  }

  _loadVoices() {
    if (!('speechSynthesis' in window)) return;
    const refresh = () => {
      this.availableVoices = window.speechSynthesis.getVoices() || [];
    };
    refresh();
    window.speechSynthesis.onvoiceschanged = refresh;
  }

  setLanguage(lang) {
    this.lang = lang;
    // Live-update subtitle card if currently displaying a transmission
    if (this.currentPayload && !this.elBox.classList.contains('hidden')) {
      this._renderText(this.currentPayload);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      if (this.currentAudioEl) {
        this.currentAudioEl.pause();
        this.currentAudioEl = null;
      }
    }
  }

  clearQueue() {
    this.queue = [];
    if (this.activeTimer) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (this.currentAudioEl) {
      this.currentAudioEl.pause();
      this.currentAudioEl = null;
    }
    this.isPlaying = false;
    this.currentPayload = null;
    this.elBox.classList.add('hidden');
  }

  // Enqueue a walkie-talkie transmission: { id, speaker: 'hq'|'officer', en, si, durationMs }
  transmit(payload, { interrupt = false } = {}) {
    if (interrupt) this.clearQueue();
    this.queue.push(payload);
    if (!this.isPlaying) {
      this._playNext();
    }
  }

  _renderText(payload) {
    const isHQ = payload.speaker === 'hq';
    this.elIcon.textContent = isHQ ? '📻' : '🪖';
    this.elName.textContent = isHQ
      ? this.lang === 'si'
        ? 'මූලස්ථාන පාලන මැදිරිය (HQ)'
        : 'HQ Control · Beat Command'
      : this.lang === 'si'
      ? 'වනජීවී නිලධාරී'
      : 'DWC Field Officer';

    this.elMain.textContent = this.lang === 'si' ? payload.si : payload.en;
    this.elSub.textContent = this.lang === 'si' ? payload.en : payload.si;
  }

  async _playNext() {
    if (this.queue.length === 0) {
      this.isPlaying = false;
      this.currentPayload = null;
      this.elBox.classList.add('hidden');
      return;
    }

    this.isPlaying = true;
    const payload = this.queue.shift();
    this.currentPayload = payload;

    this._renderText(payload);
    this.elBox.classList.remove('hidden', 'entering');
    void this.elBox.offsetWidth;
    this.elBox.classList.add('entering');
    this.elWave.style.visibility = 'visible';

    // Opening radio squelch beep
    if (!this.muted) {
      this._playRadioSquelch(false);
    }

    const minDuration = payload.durationMs || 4600;
    let finished = false;
    const finishLine = () => {
      if (finished) return;
      finished = true;
      if (this.activeTimer) {
        clearTimeout(this.activeTimer);
        this.activeTimer = null;
      }
      if (!this.muted) {
        this._playRadioSquelch(true);
      }
      this.activeTimer = setTimeout(() => {
        this._playNext();
      }, 420);
    };

    // Fallback safety timer so subtitles always progress smoothly even without voice support
    this.activeTimer = setTimeout(finishLine, minDuration + 1800);

    if (this.muted) {
      this.activeTimer = setTimeout(finishLine, minDuration);
      return;
    }

    // 1. Check if a custom recorded voice MP3 exists (e.g. assets/audio/voice_step1_si.mp3)
    const mp3Path = payload.id ? `assets/audio/voice_${payload.id}_${this.lang}.mp3` : null;
    if (mp3Path) {
      const playedMp3 = await this._tryPlayCustomMP3(mp3Path, finishLine);
      if (playedMp3) return;
    }

    // 2. Fallback seamlessly to Web SpeechSynthesis API
    this._speakViaSynthesis(payload, finishLine, minDuration);
  }

  async _tryPlayCustomMP3(url, onEnded) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) return false;
      const audio = new Audio(url);
      this.currentAudioEl = audio;
      audio.volume = 0.92;
      audio.onended = () => {
        this.currentAudioEl = null;
        onEnded();
      };
      audio.onerror = () => {
        this.currentAudioEl = null;
      };
      await audio.play();
      return true;
    } catch {
      return false;
    }
  }

  _speakViaSynthesis(payload, onEnded, minDuration) {
    if (!('speechSynthesis' in window)) {
      clearTimeout(this.activeTimer);
      this.activeTimer = setTimeout(onEnded, minDuration);
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const text = this.lang === 'si' ? payload.si : payload.en;
      const utter = new SpeechSynthesisUtterance(text);

      if (this.lang === 'si') {
        const siVoice = this.availableVoices.find(
          (v) => v.lang.toLowerCase().startsWith('si') || v.name.toLowerCase().includes('sinhala')
        );
        if (siVoice) {
          utter.voice = siVoice;
          utter.lang = siVoice.lang;
        } else {
          // If OS lacks a Sinhala TTS pack, gracefully speak the English line while showing Sinhala primary subtitles
          utter.text = payload.en;
          utter.lang = 'en-US';
        }
      } else {
        const enVoice =
          this.availableVoices.find((v) => v.lang === 'en-GB' || v.lang === 'en-US') ||
          this.availableVoices.find((v) => v.lang.toLowerCase().startsWith('en'));
        if (enVoice) utter.voice = enVoice;
        utter.lang = 'en-US';
      }

      utter.rate = payload.speaker === 'hq' ? 1.02 : 0.98;
      utter.pitch = payload.speaker === 'hq' ? 1.06 : 0.92;
      utter.volume = 0.9;

      utter.onend = () => {
        setTimeout(onEnded, 350);
      };
      utter.onerror = () => {
        clearTimeout(this.activeTimer);
        this.activeTimer = setTimeout(onEnded, minDuration);
      };

      window.speechSynthesis.speak(utter);
    } catch {
      clearTimeout(this.activeTimer);
      this.activeTimer = setTimeout(onEnded, minDuration);
    }
  }

  // Procedural Web Audio walkie-talkie static burst + Roger beep
  _playRadioSquelch(isEnd = false) {
    const ctx = this.audioEngine?.ctx;
    const dest = this.audioEngine?.masterGain;
    if (!ctx || !dest || !this.audioEngine.enabled) return;

    const now = ctx.currentTime;

    // Brief bandpass-filtered radio static hiss
    if (this.audioEngine.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.audioEngine.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1850;
      bp.Q.value = 2.4;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(now, Math.random() * 1.0, 0.12);
    }

    // Crisp VHF walkie-talkie Roger beep
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    if (!isEnd) {
      osc.frequency.setValueAtTime(1280, now + 0.03);
      osc.frequency.setValueAtTime(1640, now + 0.08);
    } else {
      osc.frequency.setValueAtTime(1480, now + 0.02);
      osc.frequency.setValueAtTime(1120, now + 0.075);
    }
    g.gain.setValueAtTime(0.0001, now + 0.02);
    g.gain.linearRampToValueAtTime(0.09, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(dest);
    osc.start(now + 0.02);
    osc.stop(now + 0.15);
  }
}
