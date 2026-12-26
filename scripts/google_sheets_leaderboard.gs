/**
 * ============================================================================
 * VANA RAKSHAKA: LEGACY OF KAVANTISSA — FREE GOOGLE SHEETS LEADERBOARD BACKEND
 * වනරක්ෂක: කාවන්තිස්ස උපහාර මෙහෙයුම — සජීවී ලකුණු පුවරුව (Google Apps Script)
 * ============================================================================
 *
 * DEPLOYMENT INSTRUCTIONS (English):
 * 1. Create a new Google Sheet and rename the first sheet tab to: Leaderboard
 * 2. Add headers in Row 1: Timestamp | Name | Score | Rank | TimeSec
 * 3. Click Extensions -> Apps Script, delete any starter code, and paste this entire file.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 * 5. Set "Execute as": Me, and "Who has access": Anyone.
 * 6. Click Deploy, authorize permissions, and copy the Web App URL.
 * 7. Paste that URL into js/leaderboard.js -> export const LEADERBOARD_API_URL = "YOUR_URL_HERE";
 *
 * ස්ථාපනය කරන ආකාරය (සිංහල):
 * 1. අලුත් Google Sheet එකක් හදලා පළමු Tab එකේ නම "Leaderboard" ලෙස වෙනස් කරන්න.
 * 2. පළමු පේළියේ (Row 1) ශීර්ෂ ලෙස Timestamp | Name | Score | Rank | TimeSec යොදන්න.
 * 3. Extensions -> Apps Script වෙත ගොස් මෙම කේතය සම්පූර්ණයෙන්ම Paste කර Save කරන්න.
 * 4. Deploy -> New deployment -> Web app තෝරා "Who has access: Anyone" දී Deploy කරන්න.
 * 5. ලැබෙන Web App URL එක js/leaderboard.js හි LEADERBOARD_API_URL වෙත Paste කරන්න!
 */

var SHEET_NAME = 'Leaderboard';
var MAX_VALID_SCORE = 10000;
var TOP_LIMIT = 20;

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(['Timestamp', 'Name', 'Score', 'Rank', 'TimeSec']);
  }
  return sheet;
}

function sanitizeName_(raw) {
  var s = String(raw || 'වනරක්ෂකයා')
    .replace(/[\r\n\t<>="]/g, ' ')
    .trim();
  if (!s) s = 'වනරක්ෂකයා';
  return s.substring(0, 24);
}

function buildTopList_(sheet) {
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  var values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
  var entries = [];

  for (var i = 0; i < values.length; i++) {
    var row = values[i];
    var score = Number(row[2]) || 0;
    if (score < 0 || score > MAX_VALID_SCORE) continue;

    var ts = row[0];
    var dateStr = ts instanceof Date
      ? Utilities.formatDate(ts, Session.getScriptTimeZone(), 'yyyy-MM-dd')
      : String(ts || '').substring(0, 10);

    entries.push({
      name: sanitizeName_(row[1]),
      score: Math.round(score),
      rank: String(row[3] || '🌿 වනජීවී මිතුරා').substring(0, 40),
      timeSec: Math.max(1, Math.round(Number(row[4]) || 0)),
      date: dateStr,
    });
  }

  entries.sort(function (a, b) {
    if (b.score !== a.score) return b.score - a.score;
    return a.timeSec - b.timeSec;
  });

  return entries.slice(0, TOP_LIMIT);
}

function jsonOutput_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    var sheet = getOrCreateSheet_();
    return jsonOutput_({ ok: true, top: buildTopList_(sheet) });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err), top: [] });
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonOutput_({ ok: false, error: 'Missing payload' });
    }
    var payload = JSON.parse(e.postData.contents);
    var name = sanitizeName_(payload.name);
    var score = Math.round(Number(payload.score) || 0);
    var rank = String(payload.rank || '🌿 වනජීවී මිතුරා').substring(0, 40);
    var timeSec = Math.max(1, Math.min(86400, Math.round(Number(payload.timeSec) || 0)));

    // Anti-cheat guard: reject impossible hacked scores
    if (score < 0 || score > MAX_VALID_SCORE) {
      return jsonOutput_({ ok: false, error: 'Score rejected by validation guard' });
    }

    var sheet = getOrCreateSheet_();
    sheet.appendRow([new Date(), name, score, rank, timeSec]);

    return jsonOutput_({ ok: true, top: buildTopList_(sheet) });
  } catch (err) {
    return jsonOutput_({ ok: false, error: String(err) });
  }
}
