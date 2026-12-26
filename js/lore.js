// Sri Lankan Wildlife Conservation Lore Toast System (🌿 වනජීවී දැනුම)
// Non-blocking translucent glassmorphism card sliding in at top-left for 5.5s,
// triggered once per milestone with a subtle soft nature chime.

const LORE_FACTS = {
  wewa: {
    si: 'ශ්‍රී ලංකාවේ පුරාණ වැව් පද්ධතිය නියඟ කාලයේදී වන සතුන් දහස් ගණනකගේ ජීවිත රකින ප්‍රධාන ජල මූලාශ්‍රයයි.',
    en: 'Sri Lanka’s ancient wewa tank network is the primary lifeline sustaining thousands of wild animals through dry-zone droughts.',
  },
  elephant: {
    si: 'ශ්‍රී ලංකාව ලොව වැඩිම ආසියානු අලි ඝනත්වයක් සිටින රටයි. අලි-මිනිස් ගැටුම අවම කිරීමට නිවැරදි ආරක්ෂක ක්‍රම භාවිතය අත්‍යවශ්‍යයි.',
    en: 'Sri Lanka has the highest density of Asian elephants on Earth. Humane deterrents are vital to reducing human-elephant conflict.',
  },
  deer_snare: {
    si: 'නීතිවිරෝධී කම්බි මඳු නිසා වසරකට ලංකාවේ දුර්ලභ දිවියන් සහ මුවන් විශාල ප්‍රමාණයක් අකාලයේ මිය යනවා.',
    en: 'Illegal wire snares tragically claim large numbers of Sri Lanka’s rare leopards and spotted deer every year.',
  },
  electric_fence: {
    si: 'අනවසරයෙන් අධි බලැති විදුලි වැටවල් ඇදීම ශ්‍රී ලංකාවේ වන අලි මරණවලට ප්‍රධානම හේතුවක් වී තිබෙනවා.',
    en: 'Unauthorized high-voltage electric fences are one of the leading causes of wild elephant deaths across Sri Lanka.',
  },
  kavantissa: {
    si: 'ශ්‍රී ලංකාවේ සිටින පිරිමි අලින්ගෙන් දළ පිහිටන්නේ සියයට 7කටත් වඩා අඩු ප්‍රමාණයකටයි. සෑම දළ ඇතෙකුම අපේ ජාතික උරුමයක්!',
    en: 'Fewer than 7% of male elephants in Sri Lanka carry tusks. Every majestic tusker is an irreplaceable national treasure!',
  },
};

export class WildlifeLoreSystem {
  constructor(audio) {
    this.audio = audio;
    this.lang = 'si';
    this.shownIds = new Set();
    this.queue = [];
    this.isShowing = false;
    this.timer = null;

    this.elCard = document.getElementById('lore-toast');
    this.elTitle = document.getElementById('lore-toast-title');
    this.elBody = document.getElementById('lore-toast-body');
  }

  setLanguage(lang) {
    this.lang = lang === 'en' ? 'en' : 'si';
    if (this.elTitle) {
      this.elTitle.textContent = this.lang === 'si' ? '🌿 වනජීවී දැනුම' : '🌿 Wildlife Conservation Lore';
    }
  }

  reset() {
    this.shownIds.clear();
    this.queue = [];
    if (this.timer) clearTimeout(this.timer);
    this.isShowing = false;
    this.elCard?.classList.add('hidden');
  }

  trigger(id) {
    if (!LORE_FACTS[id] || this.shownIds.has(id)) return;
    this.shownIds.add(id);
    this.queue.push(id);
    if (!this.isShowing) this._showNext();
  }

  _showNext() {
    if (this.queue.length === 0) {
      this.isShowing = false;
      this.elCard?.classList.add('hidden');
      return;
    }

    this.isShowing = true;
    const id = this.queue.shift();
    const fact = LORE_FACTS[id];

    if (this.elTitle) {
      this.elTitle.textContent = this.lang === 'si' ? '🌿 වනජීවී දැනුම' : '🌿 Wildlife Conservation Lore';
    }
    if (this.elBody) {
      this.elBody.textContent = this.lang === 'en' ? fact.en : fact.si;
    }

    if (this.elCard) {
      this.elCard.classList.remove('hidden', 'slide-in');
      void this.elCard.offsetWidth;
      this.elCard.classList.add('slide-in');
    }

    this._playSoftNatureChime();

    this.timer = setTimeout(() => {
      this.elCard?.classList.add('hidden');
      setTimeout(() => this._showNext(), 350);
    }, 5500);
  }

  _playSoftNatureChime() {
    const ctx = this.audio?.ctx;
    const dest = this.audio?.masterGain;
    if (!ctx || !dest || !this.audio.enabled) return;
    const now = ctx.currentTime;
    [587.33, 880.0].forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(0.055, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.36);
      osc.connect(g);
      g.connect(dest);
      osc.start(t);
      osc.stop(t + 0.38);
    });
  }
}
