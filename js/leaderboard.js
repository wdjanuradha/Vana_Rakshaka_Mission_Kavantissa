// Zero-Signup Live Cloud JSON Top-20 Leaderboard (jsonblob.com)
// Automatically initialized & wired — stores, deduplicates, sorts, and replaces
// ONLY the Top 20 highest scores online, with seamless ./data/leaderboard.json + localStorage fallback.

export const CLOUD_JSON_URL = "https://textdb.dev/api/data/vana-rakshaka-kavantissa-top20-2026";

const STORAGE_NAME_KEY = 'vr_player_name_v1';
const STORAGE_SCORES_KEY = 'vr_local_scores_v1';
const MAX_TOP = 20;
const MAX_VALID_SCORE = 10000;

export function getRankInfo(score, lang = 'si') {
  if (score >= 2000) {
    return {
      si: 'වනරක්ෂක වීරයා',
      en: 'Vana Rakshaka Hero',
      badgeSi: '🏆 වනරක්ෂක වීරයා',
      badgeEn: '🏆 Vana Rakshaka Hero',
      label: lang === 'en' ? '🏆 Vana Rakshaka Hero' : '🏆 වනරක්ෂක වීරයා',
    };
  }
  if (score >= 1300) {
    return {
      si: 'ජ්‍යෙෂ්ඨ වනරක්ෂක',
      en: 'Senior Wildlife Ranger',
      badgeSi: '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක',
      badgeEn: '🎖️ Senior Wildlife Ranger',
      label: lang === 'en' ? '🎖️ Senior Wildlife Ranger' : '🎖️ ජ්‍යෙෂ්ඨ වනරක්ෂක',
    };
  }
  return {
    si: 'වනජීවී මිතුරා',
    en: 'Wildlife Guardian',
    badgeSi: '🌿 වනජීවී මිතුරා',
    badgeEn: '🌿 Wildlife Guardian',
    label: lang === 'en' ? '🌿 Wildlife Guardian' : '🌿 වනජීවී මිතුරා',
  };
}

export function sanitizePlayerName(raw) {
  const clean = String(raw || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>"'`\r\n\t]/g, '')
    .trim()
    .slice(0, 24);
  return clean || 'වනරක්ෂකයා';
}

export function getSavedPlayerName() {
  try {
    return sanitizePlayerName(localStorage.getItem(STORAGE_NAME_KEY) || '');
  } catch {
    return 'වනරක්ෂකයා';
  }
}

export function savePlayerName(name) {
  const clean = String(name || '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>"'`\r\n\t]/g, '')
    .trim()
    .slice(0, 24);
  try {
    if (clean) localStorage.setItem(STORAGE_NAME_KEY, clean);
    else localStorage.removeItem(STORAGE_NAME_KEY);
  } catch {
    // Ignore storage restrictions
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
    const merged = mergeDedupeSortTop20(getLocalScores(), entry);
    localStorage.setItem(STORAGE_SCORES_KEY, JSON.stringify(merged));
  } catch {
    // Ignore storage quota errors
  }
}

// Strict Top-20 merger:
// - Deduplicates by exact normalized player name (keeps highest score, or lowest timeSec on tie)
// - Sorts descending by score, tie-break ascending by timeSec
// - Slices strictly to MAX_TOP (20)
export function mergeDedupeSortTop20(existingList = [], newEntry = null) {
  const byName = new Map();

  const ingest = (item) => {
    if (!item || typeof item !== 'object') return;
    const score = Math.round(Number(item.score) || 0);
    if (score <= 0 || score > MAX_VALID_SCORE) return;
    const name = sanitizePlayerName(item.name);
    const timeSec = Math.max(1, Math.round(Number(item.timeSec) || 999));
    const rank = String(item.rank || getRankInfo(score, 'si').si).slice(0, 40);
    const date = String(item.date || new Date().toISOString().slice(0, 10)).slice(0, 10);

    const key = name.toLowerCase();
    const prev = byName.get(key);
    if (
      !prev ||
      score > prev.score ||
      (score === prev.score && timeSec < prev.timeSec)
    ) {
      byName.set(key, { name, score, rank, timeSec, date });
    }
  };

  for (const item of existingList) ingest(item);
  if (newEntry) ingest(newEntry);

  const sorted = Array.from(byName.values()).sort(
    (a, b) => b.score - a.score || a.timeSec - b.timeSec
  );
  return sorted.slice(0, MAX_TOP);
}

async function fetchLocalSeed() {
  try {
    const res = await fetch('./data/leaderboard.json?v=2.0', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data && Array.isArray(data.top)) return data.top;
    }
  } catch {
    // Ignore offline local fetch failures
  }
  return [];
}

async function parseCloudJsonResponse(res) {
  const txt = await res.text();
  if (!txt) return null;
  let parsed = JSON.parse(txt);
  if (typeof parsed === 'string') parsed = JSON.parse(parsed);
  return parsed;
}

export async function fetchLeaderboard() {
  const url = (CLOUD_JSON_URL || '').trim();
  if (url) {
    try {
      const cacheBust = `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`;
      const res = await fetch(cacheBust, {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await parseCloudJsonResponse(res);
        if (data && Array.isArray(data.top)) {
          return {
            online: true,
            top: mergeDedupeSortTop20(data.top),
          };
        }
      }
    } catch {
      // Smooth offline fallback below
    }
  }

  const seed = await fetchLocalSeed();
  return {
    online: false,
    top: mergeDedupeSortTop20([...seed, ...getLocalScores()]),
  };
}

export async function submitScore({ name, score, rank, timeSec }) {
  const safeScore = Math.round(Number(score) || 0);
  if (safeScore <= 0 || safeScore > MAX_VALID_SCORE) {
    return { submittedOnline: false, rejected: true, top: [] };
  }

  const cleanName = savePlayerName(name);
  const safeTime = Math.max(1, Math.round(Number(timeSec) || 1));
  const entry = {
    name: cleanName,
    score: safeScore,
    rank: rank || getRankInfo(safeScore, 'si').si,
    timeSec: safeTime,
    date: new Date().toISOString().slice(0, 10),
  };

  // Always save locally immediately so player sees their score right away
  saveLocalScore(entry);

  const url = (CLOUD_JSON_URL || '').trim();
  if (!url) {
    const fallback = await fetchLeaderboard();
    return { submittedOnline: false, entry, top: fallback.top };
  }

  try {
    // 1. GET latest live JSON first so other online players' recent scores are preserved
    let latestTop = [];
    const getRes = await fetch(`${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    if (getRes.ok) {
      const data = await parseCloudJsonResponse(getRes);
      if (data && Array.isArray(data.top)) latestTop = data.top;
    }

    // 2. Merge, deduplicate by player name, sort descending, strictly slice Top 20
    const nextTop20 = mergeDedupeSortTop20(latestTop, entry);

    // 3. Check if the new score qualified for the Top 20
    const qualified = nextTop20.some(
      (row) => row.name.toLowerCase() === entry.name.toLowerCase() && row.score === entry.score
    );

    if (qualified) {
      // 4. Replace cloud JSON body strictly with the Top 20 highest scores
      const payloadStr = JSON.stringify({
        updatedAt: new Date().toISOString(),
        top: nextTop20,
      });

      const isTextDb = url.includes('textdb.dev');
      const writeRes = await fetch(url, {
        method: isTextDb ? 'POST' : 'PUT',
        headers: isTextDb
          ? { 'Content-Type': 'text/plain' }
          : { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: payloadStr,
      });

      return {
        submittedOnline: writeRes.ok,
        qualified: true,
        entry,
        top: nextTop20,
      };
    }

    return { submittedOnline: true, qualified: false, entry, top: nextTop20 };
  } catch {
    const fallback = await fetchLeaderboard();
    return { submittedOnline: false, entry, top: fallback.top };
  }
}
