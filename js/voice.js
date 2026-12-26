// 3-Layer Natural Spoken Sinhala Voice & Walkie-Talkie Comms Engine
// Default Language = Spoken Sinhala (si).
// Priority 1: Real MP3 clips at assets/audio/si/<id>.mp3 (routed through 1300Hz Q=1.8
//             bandpass Web Audio DSP for HQ/Officer radio voices; clean for Logger/Police).
// Priority 2: Native Sinhala SpeechSynthesis strictly matching voice.lang starting with 'si'.
// Priority 3: Authentic walkie-talkie squelch + subtle modulated radio transmission tone
//             with live animated green waveform & Sinhala subtitles (NEVER English in si mode).

export const DIALOGUE_LINES = {
  step1_start: {
    id: 'step1_start',
    speaker: 'hq',
    si: 'හලෝ ඒකකය, කන්ට්‍රෝල් එකෙන් කතා කරන්නේ. කැලේ ඇතුළෙන් හොරෙන් ගස් කපන සද්දයක් වාර්තා වෙලා තියෙනවා. මුලින්ම බීට්ටු කාර්යාලයෙන් පිස්ටලයයි අලි වෙඩි තුවක්කුවයි අරගෙන ලෑස්ති වෙන්න. ඕවර්!',
    en: 'Hello unit, Control calling. Illegal tree-felling noises have been reported inside the forest. First grab your Service Pistol and Ali-Wedi Gun from the Beat Office armory rack. Over!',
    durationMs: 7400,
  },
  step2_weapons: {
    id: 'step2_weapons',
    speaker: 'officer',
    si: 'හරි සර්, ආයුධ ටික ගත්තා. මම දැන් ජීප් එකට නැගලා වැව් පාරෙන් ඝන කැලෑව පැත්තට යනවා. ඕවර්!',
    en: 'Copy sir, weapons secured. Boarding the 4x4 Jeep now and heading via the Wewa road toward the dense jungle. Over!',
    durationMs: 5600,
  },
  step3_trailhead: {
    id: 'step3_trailhead',
    speaker: 'officer',
    si: 'මෙතනින් එහාට ජීප් එක දාන්න බෑ, කැලේ හොඳටම ඝනයි. මම ජීප් එක මෙතන නවත්තලා පයින් ඇතුළට යනවා. අලි වෙඩි තුවක්කුව ලෑස්ති කරගත්තා.',
    en: 'Cannot take the Jeep any further, the jungle is way too dense. Parking here and heading in on foot—Ali-Wedi deterrent gun ready.',
    durationMs: 6600,
  },
  event_elephant: {
    id: 'event_elephant',
    speaker: 'officer',
    si: 'අම්මෝ! ඉස්සරහා පාරේ තනි අලියෙක් ඉන්නවා! කලබල වෙන්න එපා... පිස්ටලය නෙවෙයි, අලි වෙඩි තුවක්කුව අරන් අහසට වෙඩිල්ලක් තියලා මෙයාව පරිස්සමින් පන්නමු.',
    en: 'Whoa! There is a lone wild elephant on the trail ahead! Stay calm—do not use the pistol, switch to the Ali-Wedi Gun and fire a flare into the sky to safely drive it back.',
    durationMs: 7200,
  },
  event_wildlife_warn: {
    id: 'event_wildlife_warn',
    speaker: 'hq',
    si: 'එපා නිලධාරියා! සතුන්ට පිස්ටලයෙන් වෙඩි තියන්න තහනම්! සත්තු පන්නන්න අලි වෙඩි තුවක්කුව විතරක් පාවිච්චි කරන්න!',
    en: 'Stop Officer! Firing the service pistol at wild animals is strictly forbidden! Only use the Ali-Wedi deterrent gun to drive wildlife away!',
    durationMs: 6000,
  },
  event_deer: {
    id: 'event_deer',
    speaker: 'officer',
    si: 'පව් අසරණ මුවෙක් හොර මඳුවකට අහුවෙලා! ඉන්න පැටියෝ, බය වෙන්න එපා... මම මේ උගුල ගලවලා බෙහෙත් ටිකක් දාන්නම්.',
    en: 'Poor spotted deer is caught in an illegal wire snare! Easy little one, do not be scared—let me cut this snare and treat your wound.',
    durationMs: 6200,
  },
  step4_loggers_spotted: {
    id: 'step4_loggers_spotted',
    speaker: 'officer',
    si: 'කන්ට්‍රෝල්! හොරෙන් ගස් කපන සෙට් එකම මට අහුවුණා! තුන්දෙනෙක් ඉන්නවා. අන්න මාව දැකලා පැනලා දුවනවා! ඒයි නවතිනවා! දුවන්න එපා!',
    en: 'Control! I found the whole illegal logging crew—three suspects! They spotted me and are bolting! Hey, halt! Do not run!',
    durationMs: 6600,
  },
  event_logger_shout: {
    id: 'event_logger_shout',
    speaker: 'logger',
    si: 'අඩෝ වනජීවී එකෙන් පැන්නා! ඉක්මනට දුවපන් මචං!',
    en: 'Hey! Wildlife officers ambushed us! Run fast bro!',
    durationMs: 3600,
  },
  step4_all_arrested: {
    id: 'step4_all_arrested',
    speaker: 'officer',
    si: 'කන්ට්‍රෝල්, තුන්දෙනාම අත්අඩංගුවට ගත්තා! මම දැන් මේ කට්ටියව ජීප් එකට දාගෙන පොලිස් මුරපොළට අරන් එනවා. ඕවර්!',
    en: 'Control, all three suspects are under arrest! Loading them into the 4x4 Jeep and transporting them to the Police Checkpost now. Over!',
    durationMs: 6200,
  },
  step5_police_drive: {
    id: 'step5_police_drive',
    speaker: 'hq',
    si: 'නියමයි! පරිස්සමින් ජීප් එක අරන් ඇවිත් මුරපොළේ ඉන්න පොලිස් නිලධාරියාට මේ අයව භාර දෙන්න.',
    en: 'Outstanding work! Drive the Jeep safely back to the sanctuary checkpost and hand the suspects over to the Police Officer on duty.',
    durationMs: 5600,
  },
  step5_handover_done: {
    id: 'step5_handover_done',
    speaker: 'police',
    si: 'බොහොම ස්තූතියි වනජීවී මහත්තයා! මේ ජාවාරම්කාරයෝ ටික අපි භාරගත්තා. නීතිය හරියටම ක්‍රියාත්මක කරන්නම්. සුබ ගමන්!',
    en: 'Thank you very much, Wildlife Officer! We have taken custody of these smugglers and will enforce the law strictly. Safe patrol!',
    durationMs: 6400,
  },
  step6_kavantissa_alert: {
    id: 'step6_kavantissa_alert',
    speaker: 'hq',
    si: 'හදිසි පණිවිඩයක් ඇල්ෆා-වන්! පුරාණ නටබුන් ළඟ හොර විදුලි වැටකට අහුවෙලා කාවන්තිස්ස දළ ඇතා තුවාල වෙලා ඉන්නවා! ඉක්මනට ගිහින් විදුලි වැට විසන්ධි කරලා ඇතාට ප්‍රතිකාර කරන්න!',
    en: 'Urgent alert Alpha-One! Majestic tusker Kavantissa is injured and trapped by an illegal electric fence near the Ancient Ruins! Rush there, shut off the fence power, and save him!',
    durationMs: 7400,
  },
  step6_kavantissa_saved: {
    id: 'step6_kavantissa_saved',
    speaker: 'officer',
    si: 'කන්ට්‍රෝල්, අපි කාවන්තිස්ස ඇතා බේරගත්තා! තවත් කාවන්තිස්ස කෙනෙක් අපට අහිමි නොවෙන්න වනජීවීන් රැකගමු! ඕවර්!',
    en: 'Control, we saved Kavantissa! May we never lose another Kavantissa—let us protect our wildlife forever! Over!',
    durationMs: 6200,
  },
};

export class RadioVoiceSystem {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.lang = 'si'; // Spoken Sinhala default!
    this.muted = false;
    this.queue = [];
    this.isPlaying = false;
    this.activeTimer = null;
    this.toneTimers = [];
    this.currentAudioEl = null;
    this.currentPayload = null;
    this.availableVoices = [];

    this._cacheElements();
    this._loadVoices();
  }

  _cacheElements() {
    this.elBox = document.getElementById('radio-comms');
    this.elCard = document.getElementById('radio-card');
    this.elIcon = document.getElementById('radio-speaker-icon');
    this.elName = document.getElementById('radio-speaker-name');
    this.elChTag = document.getElementById('radio-ch-tag');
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
    this.lang = lang === 'en' ? 'en' : 'si';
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
      this._clearToneTimers();
    }
  }

  _clearToneTimers() {
    for (const t of this.toneTimers) clearTimeout(t);
    this.toneTimers = [];
  }

  clearQueue() {
    this.queue = [];
    if (this.activeTimer) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    this._clearToneTimers();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (this.currentAudioEl) {
      this.currentAudioEl.pause();
      this.currentAudioEl = null;
    }
    this.isPlaying = false;
    this.currentPayload = null;
    this.elBox.classList.add('hidden');
  }

  // Convenience method using DIALOGUE_LINES ID
  say(lineId, opts = {}) {
    const payload = DIALOGUE_LINES[lineId];
    if (payload) this.transmit(payload, opts);
  }

  transmit(payload, { interrupt = false } = {}) {
    if (interrupt) this.clearQueue();
    this.queue.push(payload);
    if (!this.isPlaying) {
      this._playNext();
    }
  }

  _isRadioSpeaker(speaker) {
    return speaker === 'hq' || speaker === 'officer';
  }

  _renderText(payload) {
    const sp = payload.speaker;
    this.elCard.classList.remove('speaker-logger', 'speaker-police');

    if (sp === 'hq') {
      this.elIcon.textContent = '📻';
      this.elName.textContent = this.lang === 'si' ? 'කන්ට්‍රෝල් (HQ)' : 'HQ Control';
      this.elChTag.textContent = 'CH-04';
      this.elChTag.classList.remove('hidden');
    } else if (sp === 'officer') {
      this.elIcon.textContent = '🪖';
      this.elName.textContent = this.lang === 'si' ? 'වනජීවී නිලධාරී' : 'Wildlife Officer';
      this.elChTag.textContent = 'CH-04';
      this.elChTag.classList.remove('hidden');
    } else if (sp === 'logger') {
      this.elIcon.textContent = '🪓';
      this.elName.textContent = this.lang === 'si' ? 'ජාවාරම්කරු' : 'Illegal Logger';
      this.elChTag.classList.add('hidden');
      this.elCard.classList.add('speaker-logger');
    } else {
      this.elIcon.textContent = '🚔';
      this.elName.textContent = this.lang === 'si' ? 'පොලිස් නිලධාරී' : 'Police Officer';
      this.elChTag.classList.add('hidden');
      this.elCard.classList.add('speaker-police');
    }

    // In Sinhala mode show crisp spoken Sinhala only (no English subtitle clutter unless EN mode is selected!)
    if (this.lang === 'si') {
      this.elMain.textContent = payload.si;
      this.elSub.textContent = '';
      this.elSub.classList.add('hidden');
    } else {
      this.elMain.textContent = payload.en;
      this.elSub.textContent = payload.si;
      this.elSub.classList.remove('hidden');
    }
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
    const isRadio = this._isRadioSpeaker(payload.speaker);

    this._renderText(payload);
    this.elBox.classList.remove('hidden', 'entering');
    void this.elBox.offsetWidth;
    this.elBox.classList.add('entering');
    this.elWave.style.visibility = 'visible';

    if (!this.muted && isRadio) {
      this._playRadioSquelch(false);
    }

    const duration = payload.durationMs || 5500;
    let finished = false;
    const finishLine = () => {
      if (finished) return;
      finished = true;
      this._clearToneTimers();
      if (this.activeTimer) {
        clearTimeout(this.activeTimer);
        this.activeTimer = null;
      }
      if (!this.muted && isRadio) {
        this._playRadioSquelch(true);
      }
      this.activeTimer = setTimeout(() => this._playNext(), 380);
    };

    this.activeTimer = setTimeout(finishLine, duration + 2200);

    if (this.muted) {
      clearTimeout(this.activeTimer);
      this.activeTimer = setTimeout(finishLine, duration);
      return;
    }

    // LAYER 1: Try real MP3 clip at assets/audio/<lang>/<id>.mp3 with Web Audio Radio DSP
    if (payload.id) {
      const mp3Url = `assets/audio/${this.lang}/${payload.id}.mp3`;
      const played = await this._tryPlayMP3WithDSP(mp3Url, isRadio, finishLine);
      if (played) return;
    }

    // LAYER 2: Native SpeechSynthesis strictly matching active language (NEVER English in si mode!)
    const spoke = this._tryNativeTTS(payload, finishLine);
    if (spoke) return;

    // LAYER 3: Authentic Radio Comms Modulation Fallback (strictly NO English speech in Sinhala mode!)
    this._playModulatedCommsFallback(isRadio, duration);
    clearTimeout(this.activeTimer);
    this.activeTimer = setTimeout(finishLine, duration);
  }

  async _tryPlayMP3WithDSP(url, applyRadioBandpass, onEnded) {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (!res.ok) return false;

      const audioEl = new Audio(url);
      audioEl.crossOrigin = 'anonymous';
      this.currentAudioEl = audioEl;

      const ctx = this.audioEngine?.ctx;
      const dest = this.audioEngine?.masterGain;
      if (ctx && dest && applyRadioBandpass) {
        try {
          const src = ctx.createMediaElementSource(audioEl);
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1300;
          bp.Q.value = 1.8;

          const boost = ctx.createGain();
          boost.gain.value = 1.65;

          src.connect(bp);
          bp.connect(boost);
          boost.connect(dest);
        } catch {
          // Fallback to direct element playback if browser restricts media source routing
          audioEl.volume = 0.92;
        }
      } else {
        audioEl.volume = 0.95;
      }

      audioEl.onended = () => {
        this.currentAudioEl = null;
        onEnded();
      };
      audioEl.onerror = () => {
        this.currentAudioEl = null;
      };
      await audioEl.play();
      return true;
    } catch {
      return false;
    }
  }

  _tryNativeTTS(payload, onEnded) {
    if (!('speechSynthesis' in window)) return false;

    const voices = window.speechSynthesis.getVoices() || this.availableVoices;
    let chosenVoice = null;

    if (this.lang === 'si') {
      // STRICTLY Sinhala voice only — NEVER fallback to an English voice!
      chosenVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('si'));
      if (!chosenVoice) return false;
    } else {
      chosenVoice =
        voices.find((v) => v.lang === 'en-GB' || v.lang === 'en-US') ||
        voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('en'));
      if (!chosenVoice) return false;
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(this.lang === 'si' ? payload.si : payload.en);
      utter.voice = chosenVoice;
      utter.lang = chosenVoice.lang;
      utter.rate = 1.0;
      utter.pitch = payload.speaker === 'hq' ? 0.98 : 0.95;
      utter.volume = 0.94;

      utter.onend = () => setTimeout(onEnded, 320);
      utter.onerror = () => onEnded();
      window.speechSynthesis.speak(utter);
      return true;
    } catch {
      return false;
    }
  }

  // Layer 3: Subtle authentic walkie-talkie modulated carrier cadence while Sinhala subtitles animate
  _playModulatedCommsFallback(isRadio, durationMs) {
    const ctx = this.audioEngine?.ctx;
    const dest = this.audioEngine?.masterGain;
    if (!ctx || !dest || !this.audioEngine.enabled) return;

    this._clearToneTimers();
    const pulses = Math.min(8, Math.max(3, Math.floor(durationMs / 850)));
    for (let i = 0; i < pulses; i++) {
      const delay = 180 + i * 620 + Math.random() * 140;
      const tid = setTimeout(() => {
        if (this.muted || !this.audioEngine.enabled) return;
        const now = ctx.currentTime;
        // Subtle soft radio carrier syllable texture
        if (isRadio && this.audioEngine.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.audioEngine.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1150 + Math.random() * 420;
          bp.Q.value = 3.2;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0005, now);
          g.gain.linearRampToValueAtTime(0.028, now + 0.04);
          g.gain.exponentialRampToValueAtTime(0.0005, now + 0.22);
          src.connect(bp);
          bp.connect(g);
          g.connect(dest);
          src.start(now, Math.random() * 1.4, 0.24);
        }
      }, delay);
      this.toneTimers.push(tid);
    }
  }

  // Crisp Web Audio walkie-talkie squelch + Roger beep
  _playRadioSquelch(isEnd = false) {
    const ctx = this.audioEngine?.ctx;
    const dest = this.audioEngine?.masterGain;
    if (!ctx || !dest || !this.audioEngine.enabled) return;

    const now = ctx.currentTime;
    if (this.audioEngine.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.audioEngine.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 2.0;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(now, Math.random() * 1.0, 0.13);
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    if (!isEnd) {
      osc.frequency.setValueAtTime(1260, now + 0.025);
      osc.frequency.setValueAtTime(1620, now + 0.075);
    } else {
      osc.frequency.setValueAtTime(1480, now + 0.02);
      osc.frequency.setValueAtTime(1080, now + 0.075);
    }
    g.gain.setValueAtTime(0.0001, now + 0.02);
    g.gain.linearRampToValueAtTime(0.085, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(dest);
    osc.start(now + 0.02);
    osc.stop(now + 0.15);
  }
}
