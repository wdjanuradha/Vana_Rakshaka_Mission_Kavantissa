// Viral Downloadable WhatsApp Status / Story / TikTok Honor Certificate Generator
// Renders a crisp 1080 x 1920 (9:16 portrait) Sinhala + English Honor Certificate offscreen!

import { getRankInfo } from './leaderboard.js';

function formatTime(sec) {
  const s = Math.max(1, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function drawTuskerSilhouette(ctx, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Glowing golden sunrise halo behind Kavantissa
  const sunGrad = ctx.createRadialGradient(0, -15, 20, 0, -15, 225);
  sunGrad.addColorStop(0, 'rgba(255, 224, 130, 0.92)');
  sunGrad.addColorStop(0.45, 'rgba(235, 162, 62, 0.48)');
  sunGrad.addColorStop(1, 'rgba(235, 162, 62, 0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(0, -15, 225, 0, Math.PI * 2);
  ctx.fill();

  // Majestic Tusker Silhouette (facing right in noble profile)
  ctx.fillStyle = '#0d2216';
  ctx.beginPath();
  // Back & rump
  ctx.moveTo(-145, 20);
  ctx.quadraticCurveTo(-130, -85, -35, -92);
  ctx.quadraticCurveTo(25, -96, 60, -118); // Tall Sri Lankan elephant forehead dome
  ctx.quadraticCurveTo(108, -115, 118, -58);
  // Trunk sweeping gracefully upward in salute
  ctx.quadraticCurveTo(132, 18, 168, 22);
  ctx.quadraticCurveTo(192, 18, 198, -16);
  ctx.quadraticCurveTo(186, -24, 178, -6);
  ctx.quadraticCurveTo(164, 4, 146, -4);
  ctx.quadraticCurveTo(118, -16, 98, 26);
  // Chest & front legs
  ctx.lineTo(86, 128);
  ctx.lineTo(44, 128);
  ctx.lineTo(40, 48);
  ctx.lineTo(14, 48);
  ctx.lineTo(12, 128);
  ctx.lineTo(-28, 128);
  // Belly & hind legs
  ctx.lineTo(-34, 44);
  ctx.quadraticCurveTo(-68, 48, -92, 42);
  ctx.lineTo(-96, 128);
  ctx.lineTo(-136, 128);
  ctx.lineTo(-142, 48);
  ctx.quadraticCurveTo(-154, 42, -145, 20);
  ctx.closePath();
  ctx.fill();

  // Flared noble ear highlight
  ctx.strokeStyle = 'rgba(244, 198, 92, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(28, -52, 44, Math.PI * 0.72, Math.PI * 1.48);
  ctx.stroke();

  // Iconic Creamy-Ivory Curved Tusks of Kavantissa!
  ctx.fillStyle = '#fff5d8';
  ctx.beginPath();
  ctx.moveTo(106, -24);
  ctx.quadraticCurveTo(168, -8, 212, -52);
  ctx.quadraticCurveTo(166, 12, 98, -6);
  ctx.closePath();
  ctx.fill();

  // Second tusk slightly offset for depth
  ctx.fillStyle = '#e8d7ae';
  ctx.beginPath();
  ctx.moveTo(114, -30);
  ctx.quadraticCurveTo(168, -20, 204, -58);
  ctx.quadraticCurveTo(164, -4, 108, -16);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFoliageBottom(ctx, w, h) {
  ctx.save();
  ctx.fillStyle = '#05120a';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h - 180);
  for (let x = 0; x <= w; x += 45) {
    const peak = 90 + Math.sin(x * 0.017) * 52 + Math.cos(x * 0.043) * 28;
    ctx.lineTo(x, h - peak);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawOfficialSeal(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer notched gold ring
  ctx.strokeStyle = '#f2c65c';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, r - 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  const sealGrad = ctx.createRadialGradient(0, -10, 6, 0, 0, r - 15);
  sealGrad.addColorStop(0, 'rgba(244, 200, 96, 0.34)');
  sealGrad.addColorStop(1, 'rgba(18, 56, 33, 0.85)');
  ctx.fillStyle = sealGrad;
  ctx.beginPath();
  ctx.arc(0, 0, r - 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8d77a';
  ctx.textAlign = 'center';
  ctx.font = 'bold 26px "Outfit", sans-serif';
  ctx.fillText('DWC HONOR', 0, -20);
  ctx.font = 'bold 34px "Noto Sans Sinhala", sans-serif';
  ctx.fillText('★ වනරක්ෂක ★', 0, 18);
  ctx.font = 'bold 20px "Outfit", sans-serif';
  ctx.fillStyle = '#d4ebd8';
  ctx.fillText('SRI LANKA', 0, 48);

  ctx.restore();
}

export function generateCertificateCanvas({
  playerName = 'වනරක්ෂකයා',
  score = 0,
  rescuedCount = 2,
  arrestedCount = 3,
  timeSec = 180,
}) {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Rich Emerald & Golden-Hour Sunset Background Gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0.0, '#071b11');
  bg.addColorStop(0.28, '#103521');
  bg.addColorStop(0.52, '#2b4728');
  bg.addColorStop(0.74, '#132e1e');
  bg.addColorStop(1.0, '#06150d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle warm golden sunset glow behind upper emblem
  const glow = ctx.createRadialGradient(W * 0.5, 580, 40, W * 0.5, 580, 560);
  glow.addColorStop(0, 'rgba(244, 186, 76, 0.28)');
  glow.addColorStop(1, 'rgba(244, 186, 76, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // Foliage silhouette along bottom
  drawFoliageBottom(ctx, W, H);

  // 2. Ornamental Sri Lankan Gold Double Border Frame
  ctx.strokeStyle = '#e8b954';
  ctx.lineWidth = 10;
  ctx.strokeRect(42, 42, W - 84, H - 84);

  ctx.strokeStyle = 'rgba(242, 206, 118, 0.48)';
  ctx.lineWidth = 3;
  ctx.strokeRect(64, 64, W - 128, H - 128);

  // Gold corner filigree diamonds
  for (const [cx, cy] of [
    [64, 64],
    [W - 64, 64],
    [64, H - 64],
    [W - 64, H - 64],
  ]) {
    ctx.fillStyle = '#f2c65c';
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Header Typography
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4c860';
  ctx.font = '700 32px "Outfit", sans-serif';
  ctx.fillText('SRI LANKA WILDLIFE TRIBUTE MISSION', W / 2, 142);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 62px "Noto Sans Sinhala", sans-serif';
  ctx.fillText('වනරක්ෂක ගෞරව සහතිකය', W / 2, 232);

  ctx.fillStyle = '#b9dec0';
  ctx.font = '700 30px "Outfit", sans-serif';
  ctx.fillText('VANA RAKSHAKA HONOR CERTIFICATE', W / 2, 286);

  // Ornamental Divider
  ctx.strokeStyle = 'rgba(242, 198, 92, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, 326);
  ctx.lineTo(W - 220, 326);
  ctx.stroke();

  // 4. Glowing Sunrise Silhouette of Kavantissa the Majestic Tusker
  drawTuskerSilhouette(ctx, W / 2 - 20, 560, 1.32);

  // 5. Player Name & Earned Rank Badge
  ctx.fillStyle = '#cde6d2';
  ctx.font = '600 32px "Noto Sans Sinhala", sans-serif';
  ctx.fillText('මෙම ගෞරව සම්මානය පිරිනමනු ලබන්නේ', W / 2, 818);

  const displayName = playerName.startsWith('නිලධාරී') || playerName.startsWith('නිලධාරිනී')
    ? playerName
    : `නිලධාරී ${playerName}`;

  ctx.fillStyle = '#ffdf7e';
  ctx.font = '800 68px "Noto Sans Sinhala", "Outfit", serif';
  ctx.fillText(displayName, W / 2, 912);

  const rankObj = getRankInfo(score, 'si');
  // Rank Pill
  const pillW = 620;
  const pillH = 78;
  ctx.fillStyle = 'rgba(240, 192, 90, 0.18)';
  ctx.strokeStyle = '#f0c05a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(W / 2 - pillW / 2, 954, pillW, pillH, 39);
  else ctx.rect(W / 2 - pillW / 2, 954, pillW, pillH);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 38px "Noto Sans Sinhala", sans-serif';
  ctx.fillText(rankObj.badgeSi || rankObj.si, W / 2, 1006);

  // 6. 2x2 Stats Grid Cards
  const stats = [
    { label: 'මුළු ලකුණු (Score)', val: String(score) },
    { label: 'බේරාගත් සතුන් (Rescued)', val: `${rescuedCount}` },
    { label: 'අත්අඩංගුවට ගත් ජාවාරම්කරුවන්', val: `${arrestedCount} / 3` },
    { label: 'ගතවූ කාලය (Time)', val: formatTime(timeSec) },
  ];

  const cardW = 430;
  const cardH = 148;
  const startX = 96;
  const startY = 1086;
  const gapX = 28;
  const gapY = 26;

  stats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gapX);
    const y = startY + row * (cardH + gapY);

    ctx.fillStyle = 'rgba(7, 24, 15, 0.72)';
    ctx.strokeStyle = 'rgba(176, 224, 186, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, cardW, cardH, 22);
    else ctx.rect(x, y, cardW, cardH);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#b9d6be';
    ctx.font = '600 24px "Noto Sans Sinhala", sans-serif';
    ctx.fillText(st.label, x + cardW / 2, y + 52);

    ctx.fillStyle = '#ffdc78';
    ctx.font = '800 52px "Outfit", sans-serif';
    ctx.fillText(st.val, x + cardW / 2, y + 118);
  });

  // 7. Official Gold DWC Honor Emblem Seal
  drawOfficialSeal(ctx, W - 210, 1485, 118);

  // 8. Heartfelt Tribute Quote
  ctx.textAlign = 'left';
  ctx.fillStyle = '#eef8ef';
  ctx.font = '700 32px "Noto Sans Sinhala", sans-serif';
  ctx.fillText('“තවත් කාවන්තිස්ස කෙනෙක් අපට', 100, 1468);
  ctx.fillText('අහිමි නොවෙන්න වනජීවීන් රැකගමු.”', 100, 1518);

  ctx.fillStyle = '#9ec9a6';
  ctx.font = '600 24px "Outfit", sans-serif';
  ctx.fillText('— Legacy of Kavantissa · Sri Lanka Wildlife Tribute', 100, 1568);

  // 9. Viral Footer CTA + Dynamic GitHub Pages Live URL
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f5c95d';
  ctx.font = '800 38px "Noto Sans Sinhala", sans-serif';
  ctx.fillText('🌿 ඔයත් දැන්ම ප්ලේ කරන්න! 🌿', W / 2, 1712);

  const liveUrl = `${window.location.origin}${window.location.pathname}`.replace(/\/index\.html$/, '/');
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 25px "Outfit", monospace';
  ctx.fillText(liveUrl, W / 2, 1768);

  return canvas;
}

export function downloadCertificatePNG(stats) {
  const canvas = generateCertificateCanvas(stats);
  const link = document.createElement('a');
  link.download = 'VanaRakshaka_Certificate.png';
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export async function shareCertificate(stats) {
  const canvas = generateCertificateCanvas(stats);
  const liveUrl = `${window.location.origin}${window.location.pathname}`.replace(/\/index\.html$/, '/');
  const rankObj = getRankInfo(stats.score, 'si');
  const shareText = `🌿 වනරක්ෂක: කාවන්තිස්ස උපහාර මෙහෙයුම මම සම්පූර්ණ කළා!\n🏆 තනතුර: ${rankObj.si}\n⭐ ලකුණු: ${stats.score}\n“තවත් කාවන්තිස්ස කෙනෙක් අපට අහිමි නොවෙන්න වනජීවීන් රැකගමු.”\nඔයත් ෆෝන් එකෙන්ම දැන්ම ප්ලේ කරන්න: ${liveUrl}`;

  try {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob && navigator.share) {
      const file = new File([blob], 'VanaRakshaka_Certificate.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'වනරක්ෂක ගෞරව සහතිකය | Vana Rakshaka',
          text: shareText,
        });
        return 'shared_file';
      }
      // Mobile browser supports text share without files -> download PNG + open share sheet!
      downloadCertificatePNG(stats);
      await navigator.share({
        title: 'වනරක්ෂක ගෞරව සහතිකය | Vana Rakshaka',
        text: shareText,
        url: liveUrl,
      });
      return 'shared_text';
    }
  } catch {
    // User cancelled or share failed -> graceful fallback below
  }

  // Desktop / fallback: download PNG + copy invite message to clipboard or open WhatsApp Web link
  downloadCertificatePNG(stats);
  try {
    await navigator.clipboard?.writeText(shareText);
  } catch {
    // Ignore clipboard restrictions
  }
  return 'downloaded';
}
