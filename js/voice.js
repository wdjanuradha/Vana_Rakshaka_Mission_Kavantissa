// Director's Cut v2.0 — Bulletproof Real Spoken Sinhala Voice & Walkie-Talkie DSP Engine
// Plays real pre-generated Sri Lankan Sinhala MP3 clips from ./assets/audio/si/<id>.mp3
// via Web Audio API decodeAudioData() with realistic Walkie-Talkie DSP chain
// (Highpass 450Hz -> Bandpass 1400Hz -> WaveShaper warmth + crisp squelch/Roger beep)
// for radio calls, clean presence EQ for face-to-face cutscenes/shouts, automatic
// HTML5 <audio> fallback, BGM auto-ducking hook, and bilingual Sinhala + English subtitles.

export const ASSET_VER = '2.0';

export const DIALOGUE_LINES = {
  m1_briefing: {
    id: 'm1_briefing',
    speaker: 'senior',
    isRadio: false,
    si: 'මල්ලි, අද උදේ ඉඳන් උතුරු කැලෑ මායිමෙන් අමුතු සද්ද ඇහෙනවා කියලා ආරංචියක් ආවා. මුලින්ම ආයුධ ටික අරන් ජීප් එකෙන් වැව් පාරෙන් ගිහින් වටපිටාව බලලා එන්න. පරිස්සමින්!',
    en: 'Brother, we got word of strange noises from the northern jungle edge since morning. Grab your gear, take the jeep down the wewa track, and check it out. Stay safe!',
    durationMs: 9200,
  },
  m1_weapons: {
    id: 'm1_weapons',
    speaker: 'officer',
    isRadio: true,
    si: 'හරි සර්, පිස්ටලයයි අලි වෙඩි තුවක්කුවයි ගත්තා. මම දැන්ම පිටත් වෙනවා!',
    en: 'Copy Sir, got the pistol and flare gun. Heading out right now!',
    durationMs: 4800,
  },
  m1_elephant: {
    id: 'm1_elephant',
    speaker: 'officer',
    isRadio: false,
    si: 'අම්මෝ! ඉස්සරහා පාරේ තනි අලියෙක් ඉන්නවා! කලබල වෙන්න එපා... අලි වෙඩි තුවක්කුව අරන් අහසට වෙඩිල්ලක් තියලා මෙයාව පරිස්සමින් පන්නමු.',
    en: 'Whoa! Lone wild elephant blocking the trail! Don’t panic — switch to the Ali-Wedi gun and fire a warning flare safely.',
    durationMs: 8200,
  },
  m1_warn_pistol: {
    id: 'm1_warn_pistol',
    speaker: 'hq',
    isRadio: true,
    si: 'එපා නිලධාරියා! සතුන්ට පිස්ටලයෙන් වෙඩි තියන්න තහනම්! අලි වෙඩි තුවක්කුව විතරක් පාවිච්චි කරන්න!',
    en: 'Stop Officer! Never shoot wildlife with the pistol! Use only the Ali-Wedi flare gun!',
    durationMs: 6200,
  },
  m2_farmer_1: {
    id: 'm2_farmer_1',
    speaker: 'farmer',
    isRadio: false,
    si: 'ආ මහත්තයා, හොඳ වෙලාවට ආවේ! ඊයේ රෑ ඉඳන් මේ මහ කැලේ ඇතුළෙන් කියත් සද්දයි, බඳින තුවක්කු සද්දයි ඇහෙනවා. හොර දඩයක්කාරයෝ සෙට් එකක් බැහැලා වගේ!',
    en: 'Oh Officer, thank goodness you’re here! Since last night I’ve heard chainsaws and gunshot blasts deep in the jungle. Looks like poachers moved in!',
    durationMs: 9200,
  },
  m2_farmer_2: {
    id: 'm2_farmer_2',
    speaker: 'officer',
    isRadio: false,
    si: 'බොහොම ස්තූතියි මාමේ තොරතුරට. මාමා පරිස්සමින් පැලට වෙලා ඉන්න, මම කැලේ ඇතුළට ගිහින් බලන්නම්.',
    en: 'Thank you Uncle for the tip. Stay safe in your watchhut, I’ll head deep into the forest and check.',
    durationMs: 6200,
  },
  m2_deer: {
    id: 'm2_deer',
    speaker: 'officer',
    isRadio: false,
    si: 'පව් අසරණ මුවෙක් හොර කම්බි මඳුවකට අහුවෙලා! බය වෙන්න එපා පැටියෝ, මම මේ උගුල කපලා බෙහෙත් ටිකක් දාන්නම්.',
    en: 'Poor spotted deer caught in an illegal wire snare! Don’t be scared, I’ll cut you free and patch you up.',
    durationMs: 7400,
  },
  m3_loggers_hq: {
    id: 'm3_loggers_hq',
    speaker: 'hq',
    isRadio: true,
    si: 'හලෝ ඒකකය, කන්ට්‍රෝල් එකෙන්! කැලේ මැදින් ගස් කපන සද්දේ හොඳටම ඇහෙනවා. වහාම ඒ පැත්තට ගිහින් ජාවාරම්කාරයෝ ටික කොටු කරගන්න. ඕවර්!',
    en: 'Hello Unit, HQ Control here! Loud chainsaw activity reported deeper in. Move in and intercept the illegal loggers. Over!',
    durationMs: 8400,
  },
  m3_spotted: {
    id: 'm3_spotted',
    speaker: 'officer',
    isRadio: true,
    si: 'කන්ට්‍රෝල්! හොරෙන් ගස් කපන තුන්දෙනාම මට අහුවුණා! ඒයි ඔතනම නවතිනවා! දුවන්න එපා!',
    en: 'Control! I’ve caught all three illegal loggers red-handed! Hey, freeze right there! Don’t run!',
    durationMs: 6500,
  },
  m3_logger_shout: {
    id: 'm3_logger_shout',
    speaker: 'logger',
    isRadio: false,
    si: 'අඩෝ වනජීවී එකෙන් පැන්නා! ඉක්මනට දුවපන් මචං, අහුවෙන්න එපා!',
    en: 'Hey, Wildlife officers ambushed us! Run fast bro, don’t get caught!',
    durationMs: 4400,
  },
  m3_arrested: {
    id: 'm3_arrested',
    speaker: 'officer',
    isRadio: true,
    si: 'කන්ට්‍රෝල්, ජාවාරම්කාරයෝ තුන්දෙනාම අත්අඩංගුවට ගත්තා! මම ජීප් එකෙන් මේ අයව පොලිස් මුරපොළට අරන් එනවා. ඕවර්!',
    en: 'Control, all three loggers are in custody! Transporting them to the Police Checkpost in the jeep. Over!',
    durationMs: 7200,
  },
  m3_police: {
    id: 'm3_police',
    speaker: 'police',
    isRadio: false,
    si: 'බොහොම ස්තූතියි වනජීවී මහත්තයා! මේ සැකකරුවෝ ටික අපි භාරගත්තා. නීතියෙන් උපරිම දඬුවම් දෙන්නම්!',
    en: 'Thank you very much Wildlife Officer! We’ve taken the suspects into custody. We’ll make sure justice is served!',
    durationMs: 6800,
  },
  m4_poachers_hq: {
    id: 'm4_poachers_hq',
    speaker: 'hq',
    isRadio: true,
    si: 'හදිසි ඇමතුමක්! රෑ වැස්සත් එක්ක උතුරු වනාන්තරයෙන් වෙඩි හඬක් වාර්තා වුණා! හොර දඩයක්කාරයෝ ඇතෙක්ට වෙඩි තියලා වගේ! වහාම දඩයක්කාර කඳවුර වටලන්න! ඕවර්!',
    en: 'Emergency Alert! Gunfire reported in the northern forest during the storm! Poachers may have shot a tusker! Raid their camp immediately! Over!',
    durationMs: 9600,
  },
  m4_camp_found: {
    id: 'm4_camp_found',
    speaker: 'officer',
    isRadio: true,
    si: 'අන්න දඩයක්කාර කඳවුර! ගිනි මැලයක් ගහගෙන තුවක්කු තියාගෙන ඉන්නවා. මුන් දෙන්නව පැනලා යන්න නොදී අල්ලගන්න ඕනේ!',
    en: 'There’s the poacher camp! Campfire and rifles spotted. Can’t let these two escape!',
    durationMs: 7600,
  },
  m4_poacher_shout: {
    id: 'm4_poacher_shout',
    speaker: 'poacher',
    isRadio: false,
    si: 'කවුද යකෝ ටෝච් ගහන්නේ? වනජීවී එකෙන් ඇවිත්, පැනපන්!',
    en: 'Who’s shining that torch? Wildlife officers are here, scatter!',
    durationMs: 4200,
  },
  m4_camp_cleared: {
    id: 'm4_camp_cleared',
    speaker: 'officer',
    isRadio: true,
    si: 'කන්ට්‍රෝල්, දඩයක්කාරයෝ දෙන්නම අත්අඩංගුවට අරන් තුවක්කු භාරයට ගත්තා! හැබැයි කැලේ පැත්තට ලේ පාරක් තියෙනවා... අපේ ඇතාට වෙඩි වැදිලා වගේ!',
    en: 'Control, both poachers neutralized and weapons secured! Wait—there’s a blood trail leading toward the wewa... I think they shot our tusker!',
    durationMs: 9000,
  },
  m5_kavantissa_hq: {
    id: 'm5_kavantissa_hq',
    speaker: 'hq',
    isRadio: true,
    si: 'දෙයියනේ! ඒ අපේ කාවන්තිස්ස ඇතා වෙන්න ඕනේ! ඉක්මනට ලේ සලකුණු ඔස්සේ ගිහින් කාවන්තිස්සව හොයාගන්න! පශු වෛද්‍ය කණ්ඩායම ලෑස්ති කරලා තියෙන්නේ!',
    en: 'Oh no! That must be Kavantissa! Follow the trail fast and find him! The Wildlife Vet Team is standing by!',
    durationMs: 8800,
  },
  m5_found_kavantissa: {
    id: 'm5_found_kavantissa',
    speaker: 'officer',
    isRadio: true,
    si: 'කන්ට්‍රෝල්! මම කාවන්තිස්සව හොයාගත්තා! දඩයක්කාරයන්ගේ වෙඩි පහරින් කකුලට හොඳටම තුවාල වෙලා අමාරුවෙන් වැටිලා ඉන්නවා! ඉක්මනට පශු වෛද්‍ය ටීම් එකයි බෙහෙත් පෙට්ටියයි එවන්න! ඕවර්!',
    en: 'Control! I found Kavantissa! He’s badly wounded in the leg from a poacher’s gunshot and barely holding on! Send the Vet Team immediately! Over!',
    durationMs: 10500,
  },
  m5_vet_arrive: {
    id: 'm5_vet_arrive',
    speaker: 'vet',
    isRadio: false,
    si: 'හලෝ නිලධාරියා, අපි පශු වෛද්‍ය කණ්ඩායමත් එක්ක ආවා! කලබල වෙන්න එපා, අපි ලයිට් දාලා දැන්ම එකතු වෙලා වෙඩි උණ්ඩය අයින් කරලා ප්‍රතිකාර කරමු!',
    en: 'Hello Officer, the Vet Rescue Team is here! Stay calm, we’ll set up floodlights and treat his gunshot wound together right now!',
    durationMs: 8800,
  },
  m5_treat_done: {
    id: 'm5_treat_done',
    speaker: 'vet',
    isRadio: false,
    si: 'ප්‍රතිකාරය සාර්ථකයි! තුවාලය හොඳටම බැන්දේජ් කළා, ප්‍රතිජීවක එන්නතත් දුන්නා. බලන්න එයාට දැන් සනීපයි වගේ!',
    en: 'Treatment successful! Wound cleaned, bandaged, and antibiotics administered. Look, he’s regaining strength!',
    durationMs: 7600,
  },
  m5_sunrise_victory: {
    id: 'm5_sunrise_victory',
    speaker: 'officer',
    isRadio: false,
    si: 'අන්න ඉර පායනවා... කාවන්තිස්ස ආයෙත් නැගිටලා ආඩම්බරයෙන් වැව පැත්තට යනවා! අපි කාවන්තිස්සව බේරගත්තා! හැමෝටම ස්තූතියි!',
    en: 'The sun is rising... Kavantissa is back on his feet walking proudly toward the wewa! We saved Kavantissa! Thank you everyone!',
    durationMs: 8400,
  },
  m5_radio_check: {
    id: 'm5_radio_check',
    speaker: 'hq',
    isRadio: true,
    si: 'රේඩියෝ සම්බන්ධතාවය පැහැදිලියි! මෙහෙයුම සාර්ථකව කරගෙන යන්න. ඕවර්!',
    en: 'Radio connection loud and clear! Proceed with your mission. Over!',
    durationMs: 5200,
  },
};

const SPEAKER_META = {
  hq: { icon: '📻', si: 'කන්ට්‍රෝල් (HQ)', en: 'HQ Control', cls: '', rate: 1.03 },
  senior: { icon: '🎖️', si: 'ජ්‍යෙෂ්ඨ නිලධාරී', en: 'Senior Officer', cls: 'speaker-senior', rate: 0.94 },
  officer: { icon: '🪖', si: 'වනජීවී නිලධාරී', en: 'Wildlife Officer', cls: '', rate: 1.0 },
  farmer: { icon: '🌾', si: 'ගැමි ගොවි මාමා', en: 'Village Farmer', cls: 'speaker-farmer', rate: 0.93 },
  logger: { icon: '🪓', si: 'ජාවාරම්කරු', en: 'Illegal Logger', cls: 'speaker-logger', rate: 1.07 },
  poacher: { icon: '⚠️', si: 'දඩයක්කරු', en: 'Armed Poacher', cls: 'speaker-logger', rate: 1.06 },
  police: { icon: '🚔', si: 'පොලිස් නිලධාරී', en: 'Police Officer', cls: 'speaker-police', rate: 0.96 },
  vet: { icon: '🩺', si: 'පශු වෛද්‍යවරිය', en: 'Wildlife Vet', cls: 'speaker-vet', rate: 1.02 },
};

function makeWarmSaturationCurve(amount = 14) {
  const n = 256;
  const curve = new Float32Array(n);
  const k = amount;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

export class RadioVoiceSystem {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.lang = 'si';
    this.muted = false;
    this.queue = [];
    this.isPlaying = false;
    this.activeTimer = null;
    this.currentBufferSource = null;
    this.currentHissSource = null;
    this.currentAudioEl = null;
    this.currentPayload = null;
    this.cutsceneMode = false;
    this.onVoiceActivity = null; // Callback(isSpeaking: boolean) for BGM auto-ducking

    this.bufferCache = new Map();
    this.saturationCurve = makeWarmSaturationCurve(12);
    this._playToken = 0;

    this._cacheElements();
  }

  _cacheElements() {
    this.elBox = document.getElementById('radio-comms');
    this.elCard = document.getElementById('radio-card');
    this.elIcon = document.getElementById('radio-speaker-icon');
    this.elName = document.getElementById('radio-speaker-name');
    this.elWave = document.getElementById('radio-waveform');
    this.elMain = document.getElementById('radio-text-main');
    this.elSub = document.getElementById('radio-text-sub');
  }

  setLanguage(lang) {
    this.lang = lang === 'en' ? 'en' : 'si';
    if (this.currentPayload && this.elBox && !this.elBox.classList.contains('hidden')) {
      this._renderText(this.currentPayload);
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.muted) {
      this._stopActiveAudio();
    }
  }

  setCutsceneMode(active) {
    this.cutsceneMode = Boolean(active);
    if (this.cutsceneMode && this.elBox) {
      this.elBox.classList.add('hidden');
    }
  }

  _stopActiveAudio() {
    if (this.currentBufferSource) {
      try {
        this.currentBufferSource.onended = null;
        this.currentBufferSource.stop();
        this.currentBufferSource.disconnect();
      } catch {
        // Already stopped
      }
      this.currentBufferSource = null;
    }
    if (this.currentHissSource) {
      try {
        this.currentHissSource.stop();
        this.currentHissSource.disconnect();
      } catch {
        // Already stopped
      }
      this.currentHissSource = null;
    }
    if (this.currentAudioEl) {
      try {
        this.currentAudioEl.onended = null;
        this.currentAudioEl.onerror = null;
        this.currentAudioEl.pause();
        this.currentAudioEl.currentTime = 0;
      } catch {
        // Ignore
      }
      this.currentAudioEl = null;
    }
  }

  clearQueue() {
    this._playToken++;
    this.queue = [];
    if (this.activeTimer) {
      clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    this._stopActiveAudio();
    this.isPlaying = false;
    this.currentPayload = null;
    this.elBox?.classList.add('hidden');
    this.onVoiceActivity?.(false);
  }

  getSpeakerMeta(speaker) {
    return SPEAKER_META[speaker] || SPEAKER_META.hq;
  }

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

  // Play a single Sinhala line directly for CutsceneManager (resolves when audio finishes or skipped)
  playForCutscene(lineId) {
    const payload = DIALOGUE_LINES[lineId];
    if (!payload) return Promise.resolve();

    this.clearQueue();
    const myToken = ++this._playToken;
    this.currentPayload = payload;
    this.isPlaying = true;
    this.onVoiceActivity?.(true);

    return new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        if (this.activeTimer) {
          clearTimeout(this.activeTimer);
          this.activeTimer = null;
        }
        this._stopActiveAudio();
        if (this._playToken === myToken) {
          if (!this.muted && payload.isRadio) this._playRadioSquelch(true);
          this.isPlaying = false;
          this.currentPayload = null;
          this.onVoiceActivity?.(false);
        }
        resolve();
      };

      // Safety fallback timeout so cutscene never hangs
      this.activeTimer = setTimeout(finish, (payload.durationMs || 7000) + 4500);

      if (this.muted) {
        clearTimeout(this.activeTimer);
        this.activeTimer = setTimeout(finish, Math.min(4800, payload.durationMs || 4500));
        return;
      }

      if (payload.isRadio) this._playRadioSquelch(false);

      this._playClip(payload, myToken, (realDurationSec) => {
        if (done || this._playToken !== myToken) return;
        if (realDurationSec && realDurationSec > 0.5) {
          clearTimeout(this.activeTimer);
          this.activeTimer = setTimeout(finish, Math.ceil(realDurationSec * 1000) + 1200);
        }
      }, finish).then((started) => {
        if (!started && !done && this._playToken === myToken) {
          clearTimeout(this.activeTimer);
          this.activeTimer = setTimeout(finish, payload.durationMs || 5000);
        }
      });
    });
  }

  _renderText(payload) {
    const meta = this.getSpeakerMeta(payload.speaker);
    this.elCard.classList.remove('speaker-logger', 'speaker-police', 'speaker-farmer', 'speaker-vet', 'speaker-senior');
    if (meta.cls) this.elCard.classList.add(meta.cls);

    this.elIcon.textContent = meta.icon;
    this.elName.textContent = this.lang === 'si' ? meta.si : meta.en;

    // Always display BOTH Sinhala + clean English subtitles!
    if (this.lang === 'si') {
      this.elMain.textContent = payload.si;
      this.elSub.textContent = payload.en;
    } else {
      this.elMain.textContent = payload.en;
      this.elSub.textContent = payload.si;
    }
    this.elSub.classList.remove('hidden');
  }

  async _playNext() {
    if (this.queue.length === 0) {
      this.isPlaying = false;
      this.currentPayload = null;
      this.elBox?.classList.add('hidden');
      this.onVoiceActivity?.(false);
      return;
    }

    const myToken = ++this._playToken;
    this.isPlaying = true;
    const payload = this.queue.shift();
    this.currentPayload = payload;
    const isRadio = Boolean(payload.isRadio);

    this.onVoiceActivity?.(true);

    if (!this.cutsceneMode && this.elBox) {
      this._renderText(payload);
      this.elBox.classList.remove('hidden', 'entering');
      void this.elBox.offsetWidth;
      this.elBox.classList.add('entering');
      if (this.elWave) this.elWave.style.visibility = 'visible';
    }

    if (!this.muted && isRadio) {
      this._playRadioSquelch(false);
    }

    const fallbackDuration = payload.durationMs || 6000;
    let finished = false;
    const finishLine = () => {
      if (finished || this._playToken !== myToken) return;
      finished = true;
      this._stopActiveAudio();
      if (this.activeTimer) {
        clearTimeout(this.activeTimer);
        this.activeTimer = null;
      }
      if (!this.muted && isRadio) {
        this._playRadioSquelch(true);
      }
      this.activeTimer = setTimeout(() => {
        if (this._playToken === myToken) this._playNext();
      }, 360);
    };

    this.activeTimer = setTimeout(finishLine, fallbackDuration + 4000);

    if (this.muted) {
      clearTimeout(this.activeTimer);
      this.activeTimer = setTimeout(finishLine, Math.min(5000, fallbackDuration));
      return;
    }

    const started = await this._playClip(
      payload,
      myToken,
      (realDurationSec) => {
        if (finished || this._playToken !== myToken) return;
        if (realDurationSec && realDurationSec > 0.5) {
          clearTimeout(this.activeTimer);
          this.activeTimer = setTimeout(finishLine, Math.ceil(realDurationSec * 1000) + 1200);
        }
      },
      finishLine
    );

    if (!started && !finished && this._playToken === myToken) {
      clearTimeout(this.activeTimer);
      this.activeTimer = setTimeout(finishLine, fallbackDuration);
    }
  }

  async _fetchAndDecode(url, ctx) {
    if (this.bufferCache.has(url)) return this.bufferCache.get(url);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const arrayBuf = await res.arrayBuffer();
    const audioBuf = await ctx.decodeAudioData(arrayBuf);
    this.bufferCache.set(url, audioBuf);
    return audioBuf;
  }

  async _playClip(payload, token, onDuration, onEnded) {
    if (!payload.id) return false;
    // STRICTLY relative path with cache-busting so GitHub Pages subdirectories & mobile browsers load v2.0 cleanly!
    const url = `./assets/audio/si/${payload.id}.mp3?v=${ASSET_VER}`;

    // Ensure AudioContext is unlocked & running
    this.audioEngine?.init();
    const ctx = this.audioEngine?.ctx;
    if (ctx && ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Will try HTMLAudio fallback below
      }
    }

    // Layer 1: Web Audio API fetch() + decodeAudioData() with authentic Walkie-Talkie DSP!
    if (ctx && ctx.state === 'running') {
      try {
        const audioBuf = await this._fetchAndDecode(url, ctx);
        if (this._playToken !== token) return true;

        this._stopActiveAudio();
        const src = ctx.createBufferSource();
        src.buffer = audioBuf;
        const meta = this.getSpeakerMeta(payload.speaker);
        const rate = meta.rate || 1.0;
        src.playbackRate.value = rate;
        this.currentBufferSource = src;

        const dest = this.audioEngine?.masterGain || ctx.destination;

        if (payload.isRadio) {
          // Authentic Walkie-Talkie DSP Chain: Highpass 450Hz -> Bandpass 1400Hz -> WaveShaper warmth -> Gain
          const hp = ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 450;
          hp.Q.value = 0.8;

          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1400;
          bp.Q.value = 1.35;

          const shaper = ctx.createWaveShaper();
          shaper.curve = this.saturationCurve;
          shaper.oversample = '2x';

          const boost = ctx.createGain();
          boost.gain.value = 2.05;

          src.connect(hp);
          hp.connect(bp);
          bp.connect(shaper);
          shaper.connect(boost);
          boost.connect(dest);

          // Very subtle continuous walkie-talkie carrier static bed underneath voice
          if (this.audioEngine?.noiseBuffer) {
            const hiss = ctx.createBufferSource();
            hiss.buffer = this.audioEngine.noiseBuffer;
            hiss.loop = true;
            const hbp = ctx.createBiquadFilter();
            hbp.type = 'bandpass';
            hbp.frequency.value = 1550;
            hbp.Q.value = 2.2;
            const hg = ctx.createGain();
            hg.gain.value = 0.022;
            hiss.connect(hbp);
            hbp.connect(hg);
            hg.connect(dest);
            hiss.start(ctx.currentTime + 0.06);
            this.currentHissSource = hiss;
          }
        } else {
          // Clean face-to-face cutscene / shout audio with gentle vocal clarity boost
          const presence = ctx.createBiquadFilter();
          presence.type = 'peaking';
          presence.frequency.value = 2600;
          presence.gain.value = 2.2;
          presence.Q.value = 1.0;

          const voiceGain = ctx.createGain();
          voiceGain.gain.value = 1.28;

          src.connect(presence);
          presence.connect(voiceGain);
          voiceGain.connect(dest);
        }

        onDuration?.(audioBuf.duration);
        src.onended = () => {
          if (this._playToken === token) onEnded?.();
        };

        // Slight 80ms offset after start-squelch for crisp radio cadence
        const startOffset = payload.isRadio ? 0.08 : 0.0;
        src.start(ctx.currentTime + startOffset);
        return true;
      } catch (err) {
        console.warn('[Voice] WebAudio decode failed, falling back to HTML5 Audio:', err?.message || err);
      }
    }

    // Layer 2: Automatic plain HTML5 Audio fallback so Sinhala voice is NEVER silent on any mobile browser!
    try {
      if (this._playToken !== token) return true;
      this._stopActiveAudio();
      const audioEl = new Audio(url);
      audioEl.preload = 'auto';
      audioEl.volume = 0.96;
      this.currentAudioEl = audioEl;

      audioEl.onloadedmetadata = () => {
        if (isFinite(audioEl.duration) && audioEl.duration > 0.4) {
          onDuration?.(audioEl.duration);
        }
      };
      audioEl.onended = () => {
        if (this._playToken === token) onEnded?.();
      };
      audioEl.onerror = () => {
        if (this._playToken === token) onEnded?.();
      };

      await audioEl.play();
      return true;
    } catch (err) {
      console.warn('[Voice] HTML5 Audio fallback blocked or failed:', err?.message || err);
      return false;
    }
  }

  // Crisp Walkie-Talkie Squelch + Roger Beep before & after radio transmissions
  _playRadioSquelch(isEnd = false) {
    const ctx = this.audioEngine?.ctx;
    const dest = this.audioEngine?.masterGain;
    if (!ctx || !dest || !this.audioEngine.enabled || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    if (this.audioEngine.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.audioEngine.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1520;
      bp.Q.value = 2.0;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.11, now + 0.015);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      src.connect(bp);
      bp.connect(nGain);
      nGain.connect(dest);
      src.start(now, Math.random() * 1.0, 0.12);
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    if (!isEnd) {
      osc.frequency.setValueAtTime(1280, now + 0.02);
      osc.frequency.setValueAtTime(1660, now + 0.065);
    } else {
      osc.frequency.setValueAtTime(1520, now + 0.02);
      osc.frequency.setValueAtTime(1060, now + 0.065);
    }
    g.gain.setValueAtTime(0.0001, now + 0.02);
    g.gain.linearRampToValueAtTime(0.085, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    osc.connect(g);
    g.connect(dest);
    osc.start(now + 0.02);
    osc.stop(now + 0.14);
  }
}
