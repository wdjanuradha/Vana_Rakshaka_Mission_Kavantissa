// Zero-Backend Google Sheets Online Leaderboard + Smart Sri Lankan Hybrid Fallback
// Paste your deployed Google Apps Script Web App URL below once ready!

export const LEADERBOARD_API_URL = "";

const STORAGE_NAME_KEY = 'vr_player_name_v1';
const STORAGE_SCORES_KEY = 'vr_local_scores_v1';

// Realistic Sri Lankan DWC Benchmark Ranger Scores (used when offline or API URL is empty)
const BENCHMARK_RANGERS = [
  { name: 'නිලධාරී කමල්', score: 2650, rank: '🏆 වනරක්ෂක වීරයා', timeSec: 215, date: '2026-12-20' },
  { name: 'වනරක්ෂක නුවන්', score: 2420, rank: '🏆 වනරක්ෂක වීරයා', timeSec: 248, date: '2026-12-21' },
  { name: 'නිලධාරිනී සඳුනි', score: 2280, rank: '🏆 වනරක්ෂක වීරයා', timeSec: 262, date: '2026-12-22' },
  { name: 'වනරක්ෂක චමින්ද', score: 2050, rank: '🏆 වනරක්ෂක වීරයා', timeSec: 295, date: '2026-12-22' },
  { name: 'නිලධාරී රුවන්', score: 1840, rank: '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක', timeSec: 310, date: '2026-12-23' },
  { name: 'නිලධාරිනී තිළිණි', score: 1620, rank: '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක', timeSec: 340, date: '2026-12-24' },
  { name: 'වනරක්ෂක දිල්ෂාන්', score: 1410, rank: '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක', timeSec: 375, date: '2026-12-24' },
  { name: 'නිලධාරී ප්‍රසාද්', score: 1180, rank: '🌿 වනජීවී මිතුරා', timeSec: 412, date: '2026-12-25' },
];

export function getRankInfo(score, lang = 'si') {
  if (score >= 2000) {
    return {
      si: '🏆 වනරක්ෂක වීරයා',
      en: '🏆 Vana Rakshaka Hero',
      label: lang === 'en' ? '🏆 Vana Rakshaka Hero' : '🏆 වනරක්ෂක වීරයා',
    };
  }
  if (score >= 1300) {
    return {
      si: '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක',
      en: '🎖️ Senior Wildlife Ranger',
      label: lang === 'en' ? '🎖️ Senior Wildlife Ranger' : '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක',
    };
  }
  return {
    si: '🌿 වනජීවී මිතුරා',
    en: '🌿 Wildlife Guardian',
    label: lang === 'en' ? '🌿 Wildlife Guardian' : '🌿 වනජීවී මිතුරා',
  };
}

export function getSavedPlayerName() {
  try {
    const raw = (localStorage.getItem(STORAGE_NAME_KEY) || '').trim();
    return raw.slice(0, 24) || 'වනරක්ෂකයා';
  } catch {
    return 'වනරක්ෂකයා';
  }
}

export function savePlayerName(name) {
  const clean = String(name || '')
    .replace(/[<>"'`]/g, '')
    .trim()
    .slice(0, 24);
  try {
    if (clean) localStorage.setItem(STORAGE_NAME_KEY, clean);
    else localStorage.removeItem(STORAGE_NAME_KEY);
  } catch {
    // Ignore storage quota errors
  }
  return clean || 'වනරක්ෂකයා';
}

function getLocalScores() {
  try {
    const raw = localStorage.getItem(STORAGE_SCORES_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function saveLocalScore(entry) {
  try {
    const list = getLocalScores();
    list.push(entry);
    list.sort((a, b) => (b.score || 0) - (a.score || 0));
    localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(list.slice(0, 25)));
  } catch {
    // Ignore storage quota errors
  }
}

function buildHybridTop20() {
  const combined = [...BENCHMARK_RANGERS, ...getLocalScores()];
  combined.sort((a, b) => (b.score || 0) - (a.score || 0) || (a.timeSec || 9999) - (b.timeSec || 9999));
  return combined.slice(0, 20);
}

export async function fetchLeaderboard() {
  const url = (LEADERBOARD_API_URL || '').trim();
  if (url) {
    try {
      const res = await fetch(url, { method: 'GET', cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.top)) {
          return {
            online: true,
            top: data.top.slice(0, 20),
          };
        }
      }
    } catch {
      // Fall back smoothly to local hybrid board if offline
    }
  }

  return {
    online: false,
    top: buildHybridTop20(),
  };
}

export async function submitScore({ name, score, rank, timeSec }) {
  const cleanName = savePlayerName(name);
  const safeScore = Math.max(0, Math.min(10000, Math.round(Number(score) || 0)));
  const safeTime = Math.max(1, Math.round(Number(timeSec) || 0));
  const entry = {
    name: cleanName,
    score: safeScore,
    rank: rank || getRankInfo(safeScore, 'si').si,
    timeSec: safeTime,
    date: new Date().toISOString().slice(0, 10),
  };

  // Always save locally immediately so player sees their run right away
  saveLocalScore(entry);

  const url = (LEADERBOARD_API_URL || '').trim();
  if (!url) {
    return { submittedOnline: false, entry };
  }

  try {
    // CORS-safe POST (text/plain avoids preflight OPTIONS failure on Google Apps Script)
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(entry),
    });
    return { submittedOnline: res.ok, entry };
  } catch {
    return { submittedOnline: false, entry };
  }
}
