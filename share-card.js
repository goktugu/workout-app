// KADANS v49 — Athletic Editorial Cover 1080x1920 (9:16) Session Poster Generator
import {
  toNum,
  normalizeSetType,
  isBilateralDumbbellExercise,
  computeCardioMetrics,
} from './analytics.js?v=49';

const CARD_PALETTES = {
  classic: {
    bgTop: '#070d1c', bgMid: '#050811', bgBot: '#020408',
    surface: 'rgba(18, 25, 42, 0.88)', surfaceStrong: '#131b2e',
    tile: 'rgba(22, 30, 50, 0.92)', border: 'rgba(255, 255, 255, 0.12)',
    hairline: 'rgba(255, 255, 255, 0.10)',
    text: '#ffffff', sub: '#b4c0da', muted: '#7d8aa8',
    accent: '#2e9dff', accent2: '#00e5ff', accentText: '#031326',
    accentSoft: 'rgba(46, 157, 255, 0.18)', accentBorder: 'rgba(46, 157, 255, 0.45)',
    glow: 'rgba(46, 157, 255, 0.28)', glow2: 'rgba(0, 229, 255, 0.14)',
    ghost: 'rgba(255, 255, 255, 0.032)', barBg: 'rgba(255, 255, 255, 0.11)',
    cardioGrad0: 'rgba(46, 157, 255, 0.24)', cardioGrad1: 'rgba(14, 21, 38, 0.95)',
    light: false, sharp: false,
  },
  obsidiyen: {
    bgTop: '#0b1005', bgMid: '#050703', bgBot: '#000000',
    surface: 'rgba(17, 22, 13, 0.90)', surfaceStrong: '#12180e',
    tile: 'rgba(21, 28, 15, 0.94)', border: 'rgba(200, 255, 46, 0.22)',
    hairline: 'rgba(200, 255, 46, 0.14)',
    text: '#ffffff', sub: '#c2d1ab', muted: '#859670',
    accent: '#c8ff2e', accent2: '#7dff6b', accentText: '#081000',
    accentSoft: 'rgba(200, 255, 46, 0.17)', accentBorder: 'rgba(200, 255, 46, 0.48)',
    glow: 'rgba(200, 255, 46, 0.26)', glow2: 'rgba(125, 255, 107, 0.12)',
    ghost: 'rgba(200, 255, 46, 0.045)', barBg: 'rgba(200, 255, 46, 0.14)',
    cardioGrad0: 'rgba(200, 255, 46, 0.22)', cardioGrad1: 'rgba(14, 19, 10, 0.96)',
    light: false, sharp: false,
  },
  monolit: {
    bgTop: '#1a140d', bgMid: '#100c08', bgBot: '#070504',
    surface: 'rgba(29, 23, 17, 0.90)', surfaceStrong: '#201912',
    tile: 'rgba(35, 28, 21, 0.94)', border: 'rgba(232, 196, 132, 0.24)',
    hairline: 'rgba(232, 196, 132, 0.14)',
    text: '#fcf8f2', sub: '#d4c6b2', muted: '#998974',
    accent: '#ecc784', accent2: '#ffe4b0', accentText: '#1a1207',
    accentSoft: 'rgba(236, 199, 132, 0.18)', accentBorder: 'rgba(236, 199, 132, 0.46)',
    glow: 'rgba(236, 199, 132, 0.24)', glow2: 'rgba(255, 228, 176, 0.10)',
    ghost: 'rgba(236, 199, 132, 0.04)', barBg: 'rgba(236, 199, 132, 0.14)',
    cardioGrad0: 'rgba(236, 199, 132, 0.22)', cardioGrad1: 'rgba(26, 20, 14, 0.96)',
    light: false, sharp: false,
  },
  braun: {
    bgTop: '#1c1d22', bgMid: '#131418', bgBot: '#0b0c0e',
    surface: 'rgba(31, 33, 40, 0.92)', surfaceStrong: '#22242b',
    tile: 'rgba(36, 38, 46, 0.95)', border: 'rgba(255, 255, 255, 0.13)',
    hairline: 'rgba(255, 255, 255, 0.10)',
    text: '#ffffff', sub: '#c4c7d0', muted: '#8c909c',
    accent: '#ff5500', accent2: '#ff8a3d', accentText: '#ffffff',
    accentSoft: 'rgba(255, 85, 0, 0.19)', accentBorder: 'rgba(255, 85, 0, 0.50)',
    glow: 'rgba(255, 85, 0, 0.25)', glow2: 'rgba(255, 138, 61, 0.12)',
    ghost: 'rgba(255, 255, 255, 0.032)', barBg: 'rgba(255, 255, 255, 0.12)',
    cardioGrad0: 'rgba(255, 85, 0, 0.25)', cardioGrad1: 'rgba(27, 29, 35, 0.96)',
    light: false, sharp: false,
  },
  daylight: {
    bgTop: '#f8faff', bgMid: '#eef2fa', bgBot: '#e3e9f5',
    surface: 'rgba(255, 255, 255, 0.95)', surfaceStrong: '#ffffff',
    tile: '#ffffff', border: 'rgba(15, 23, 42, 0.11)',
    hairline: 'rgba(15, 23, 42, 0.09)',
    text: '#0c101a', sub: '#3e4860', muted: '#6b758c',
    accent: '#0055ff', accent2: '#009dff', accentText: '#ffffff',
    accentSoft: 'rgba(0, 85, 255, 0.10)', accentBorder: 'rgba(0, 85, 255, 0.32)',
    glow: 'rgba(0, 85, 255, 0.14)', glow2: 'rgba(0, 157, 255, 0.08)',
    ghost: 'rgba(12, 16, 26, 0.035)', barBg: 'rgba(15, 23, 42, 0.10)',
    cardioGrad0: 'rgba(0, 85, 255, 0.12)', cardioGrad1: '#ffffff',
    light: true, sharp: false,
  },
  kinetic: {
    bgTop: '#1d0710', bgMid: '#0d060b', bgBot: '#050408',
    surface: 'rgba(28, 19, 29, 0.90)', surfaceStrong: '#1e1420',
    tile: 'rgba(34, 22, 36, 0.94)', border: 'rgba(255, 59, 102, 0.26)',
    hairline: 'rgba(255, 59, 102, 0.15)',
    text: '#ffffff', sub: '#d2c5d8', muted: '#95879e',
    accent: '#ff3b66', accent2: '#ff7a59', accentText: '#ffffff',
    accentSoft: 'rgba(255, 59, 102, 0.20)', accentBorder: 'rgba(255, 59, 102, 0.50)',
    glow: 'rgba(255, 59, 102, 0.28)', glow2: 'rgba(255, 122, 89, 0.14)',
    ghost: 'rgba(255, 59, 102, 0.045)', barBg: 'rgba(255, 59, 102, 0.16)',
    cardioGrad0: 'rgba(255, 59, 102, 0.26)', cardioGrad1: 'rgba(24, 15, 25, 0.96)',
    light: false, sharp: false,
  },
  manifesto: {
    bgTop: '#f1ede3', bgMid: '#ebe6db', bgBot: '#e3ded2',
    surface: '#e8e3d8', surfaceStrong: '#dfdad0',
    tile: '#f4f0e7', border: '#0a0a0c',
    hairline: 'rgba(10, 10, 12, 0.28)',
    text: '#0a0a0c', sub: '#2b2a25', muted: '#57554d',
    accent: '#f02400', accent2: '#0a0a0c', accentText: '#ffffff',
    accentSoft: 'rgba(240, 36, 0, 0.12)', accentBorder: '#f02400',
    glow: 'rgba(240, 36, 0, 0.06)', glow2: 'rgba(10, 10, 12, 0.04)',
    ghost: 'rgba(10, 10, 12, 0.045)', barBg: 'rgba(10, 10, 12, 0.14)',
    cardioGrad0: 'rgba(240, 36, 0, 0.12)', cardioGrad1: '#f4f0e7',
    light: true, sharp: true,
  },
};

function roundRect(ctx, x, y, w, h, r) {
  const rad = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function loadSvgImage(svgMarkup) {
  return new Promise((resolve) => {
    try {
      const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        resolve(img);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
}

function trimText(ctx, text, maxWidth) {
  const str = String(text || '');
  if (maxWidth <= 0) return '';
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

function cardEst1RM(w, r) {
  const weight = toNum(w);
  const reps = Math.min(30, toNum(r));
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

function wrapLines(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return ['Antrenman'];
  const lines = [];
  let cur = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${cur} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      cur = candidate;
    } else {
      lines.push(trimText(ctx, cur, maxWidth));
      cur = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        lines.push(trimText(ctx, rest, maxWidth));
        return lines;
      }
    }
  }
  lines.push(trimText(ctx, cur, maxWidth));
  return lines.slice(0, maxLines);
}

function drawKadansMark(ctx, x, y, size, fgColor, accentColor) {
  const s = size / 512;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = fgColor;
  roundRect(ctx, 108, 88, 66, 336, 14);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(208, 248); ctx.lineTo(342, 88); ctx.lineTo(416, 88); ctx.lineTo(280, 248); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(208, 266); ctx.lineTo(282, 266); ctx.lineTo(416, 424); ctx.lineTo(338, 424); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = accentColor;
  roundRect(ctx, 208, 234, 78, 44, 9);
  ctx.fill();
  ctx.restore();
}

function drawPulseIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 20, cy + 5);
  ctx.lineTo(cx - 9, cy + 5);
  ctx.lineTo(cx - 2, cy - 13);
  ctx.lineTo(cx + 6, cy + 14);
  ctx.lineTo(cx + 12, cy - 2);
  ctx.lineTo(cx + 20, cy - 2);
  ctx.stroke();
  ctx.restore();
}

export function extractCardioMetrics(c) {
  if (!c) return [];
  const items = [];
  const cm = computeCardioMetrics(c);
  const dur = cm.durationMin;
  const dist = cm.distanceKm;
  const elev = cm.elevationM;
  const inc = toNum(c.inclinePct) || (cm.effectiveInclinePct > 0 ? cm.effectiveInclinePct : 0);
  const spd = toNum(c.speedKmh) || (cm.avgSpeedKmh > 0 ? cm.avgSpeedKmh : 0);
  const cal = Math.round(toNum(c.calories));
  if (dur > 0) items.push({ val: `${dur} dk`, lbl: 'SÜRE' });
  if (dist > 0) items.push({ val: `${dist} km`, lbl: 'MESAFE' });
  if (elev > 0) items.push({ val: `${elev} m`, lbl: 'TIRMANIŞ' });
  if (inc > 0) items.push({ val: `%${inc}`, lbl: 'EĞİM' });
  if (spd > 0 && items.length < 5) items.push({ val: `${spd} km/sa`, lbl: 'HIZ' });
  if (cal > 0 && items.length < 4) items.push({ val: `${cal} kcal`, lbl: 'KALORİ' });
  return items.slice(0, 5);
}

export function computeShareCardExercises(workout, { totalVol = 0, getInfo = null, pairDumbbell = true } = {}) {
  const allExercises = Array.isArray(workout?.exercises) ? workout.exercises : [];
  const rows = [];
  for (const ex of allExercises) {
    const workSets = (ex?.sets || []).filter(
      (s) => normalizeSetType(s) !== 'warmup' && s?.done !== false && toNum(s?.reps) > 0
    );
    if (!workSets.length) continue;
    const info = typeof getInfo === 'function' ? getInfo(ex.name) : null;
    const mult = pairDumbbell && isBilateralDumbbellExercise(ex.name, info) ? 2 : 1;
    const exVol = Math.round(
      workSets.reduce((sum, s) => sum + toNum(s.weight) * toNum(s.reps) * mult, 0)
    );
    const best = workSets.reduce(
      (b, c) => (cardEst1RM(c.weight, c.reps) > cardEst1RM(b.weight, b.reps) ? c : b),
      workSets[0]
    );
    const bestW = toNum(best.weight);
    const bestR = toNum(best.reps);
    const peakBadge = bestW > 0 ? `${bestW} kg × ${bestR}` : `${bestR} tekrar`;
    const sharePct = totalVol > 0 ? Math.max(1, Math.round((exVol / totalVol) * 100)) : 0;
    rows.push({
      name: ex.name || 'Hareket',
      setsCount: workSets.length,
      vol: exVol,
      peakBadge,
      sharePct,
    });
  }
  return rows;
}

export async function generateSessionCardBlob(workout, opts = {}) {
  try {
    if (typeof document !== 'undefined') {
      const fontLink = document.getElementById('googleFontsLink');
      if (fontLink && fontLink.media === 'print') {
        fontLink.media = 'all';
      }
      if (document.fonts) {
        const fontLoads = [];
        if (typeof document.fonts.load === 'function') {
          fontLoads.push(
            document.fonts.load('800 78px "Plus Jakarta Sans"', 'KADANSŞĞİÖÜÇşığöüç').catch(() => null),
            document.fonts.load('700 32px "Plus Jakarta Sans"', 'AntrenmanŞĞİÖÜÇşığöüç').catch(() => null),
            document.fonts.load('800 88px "JetBrains Mono"', '0123456789KG.%').catch(() => null)
          );
        }
        if (document.fonts.ready) fontLoads.push(document.fonts.ready.catch(() => null));
        if (fontLoads.length) {
          await Promise.race([Promise.all(fontLoads), new Promise((r) => setTimeout(r, 1400))]);
        }
      }
    }
  } catch {}

  const themeId = opts.themeId || 'classic';
  const pal = CARD_PALETTES[themeId] || CARD_PALETTES.classic;
  const W = 1080;
  const H = 1920;
  const R = pal.sharp ? 0 : 22;
  const PAD = 50;
  const CW = W - PAD * 2;
  const SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", monospace';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Cinematic Multi-Stop Background
  const bgGrad = ctx.createLinearGradient(0, 0, W * 0.25, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(0.45, pal.bgMid);
  bgGrad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Sculptural Ambient Lighting (behind anatomy & hero)
  if (!pal.sharp) {
    const heroAura = ctx.createRadialGradient(W * 0.80, 315, 25, W * 0.80, 315, 420);
    heroAura.addColorStop(0, pal.glow);
    heroAura.addColorStop(0.55, pal.glow2);
    heroAura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = heroAura;
    ctx.fillRect(240, 0, W - 240, 780);

    // Subtle kinetic diagonal accent ribbon at top-right
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(W - 360, 0);
    ctx.lineTo(W, 0);
    ctx.lineTo(W, 520);
    ctx.lineTo(W - 150, 520);
    ctx.closePath();
    const diagGrad = ctx.createLinearGradient(W - 360, 0, W, 520);
    diagGrad.addColorStop(0, 'rgba(255,255,255,0)');
    diagGrad.addColorStop(1, pal.ghost);
    ctx.fillStyle = diagGrad;
    ctx.fill();
    ctx.restore();
  }

  // Ghost Athletic Watermark Typography behind upper hero
  ctx.save();
  ctx.fillStyle = pal.ghost;
  ctx.font = `800 220px ${SANS}`;
  ctx.fillText('KADANS', -14, 240);
  ctx.restore();

  // Top Accent Edge
  const topGrad = ctx.createLinearGradient(0, 0, W, 0);
  topGrad.addColorStop(0, pal.accent);
  topGrad.addColorStop(1, pal.accent2);
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, W, 11);

  if (pal.sharp) {
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
  }

  // 2. Top Masthead Bar
  drawKadansMark(ctx, PAD - 4, 48, 46, pal.text, pal.accent);
  ctx.fillStyle = pal.text;
  ctx.font = `800 32px ${SANS}`;
  ctx.fillText('KADANS', PAD + 48, 82);

  const dateStr = [opts.dateLabel || workout.date || '', workout.startTime || ''].filter(Boolean).join('  ·  ');
  ctx.font = `700 23px ${MONO}`;
  const dateW = ctx.measureText(dateStr).width;
  const pillW = dateW + 34;
  const pillX = W - PAD - pillW;
  ctx.fillStyle = pal.surface;
  roundRect(ctx, pillX, 50, pillW, 44, pal.sharp ? 0 : 999);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();
  ctx.fillStyle = pal.text;
  ctx.fillText(dateStr, pillX + 17, 80);

  // 3. SPLIT HERO COVER — Typography Left + Integrated Illuminated Anatomy Right
  const hasAnatomy = Boolean(opts.svgPair?.front && opts.svgPair?.back);
  const heroLeftW = hasAnatomy ? 610 : CW;

  // Kicker / PR Badge
  let curY = 148;
  if (workout.prs > 0) {
    const prText = `★  ${workout.prs} YENİ REKOR`;
    ctx.font = `800 21px ${MONO}`;
    const prW = ctx.measureText(prText).width + 30;
    ctx.fillStyle = pal.accent;
    roundRect(ctx, PAD, curY - 28, prW, 38, pal.sharp ? 0 : 999);
    ctx.fill();
    ctx.fillStyle = pal.accentText;
    ctx.fillText(prText, PAD + 15, curY - 2);
  } else {
    ctx.fillStyle = pal.accent;
    roundRect(ctx, PAD, curY - 17, 10, 10, pal.sharp ? 0 : 999);
    ctx.fill();
    ctx.fillStyle = pal.sub;
    ctx.font = `700 21px ${MONO}`;
    ctx.fillText('ANTRENMAN ÖZETİ', PAD + 22, curY - 5);
  }

  // Monumental Title (wraps cleanly up to 2 lines)
  const rawTitle = workout.name || 'Antrenman';
  const titleFontSize = rawTitle.length > 20 ? 64 : 78;
  ctx.fillStyle = pal.text;
  ctx.font = `800 ${titleFontSize}px ${SANS}`;
  const titleLines = wrapLines(ctx, rawTitle, heroLeftW, 2);
  curY += 66;
  const lineStep = Math.round(titleFontSize * 1.08);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, PAD, curY + idx * lineStep);
  });

  // Hero Tonnage Callout directly below Title
  const tonY = titleLines.length > 1 ? 372 : 308;
  const tonH = 128;
  // Thick gradient accent pillar
  const pillarGrad = ctx.createLinearGradient(0, tonY, 0, tonY + tonH);
  pillarGrad.addColorStop(0, pal.accent);
  pillarGrad.addColorStop(1, pal.accent2);
  ctx.fillStyle = pillarGrad;
  roundRect(ctx, PAD, tonY, 9, tonH, pal.sharp ? 0 : 5);
  ctx.fill();

  ctx.fillStyle = pal.sub;
  ctx.font = `700 21px ${MONO}`;
  ctx.fillText('TOPLAM TONAJ', PAD + 28, tonY + 26);

  const volNum = Number(opts.vol || 0).toLocaleString('tr-TR');
  const volFont = volNum.length > 7 ? 74 : 88;
  ctx.fillStyle = pal.text;
  ctx.font = `800 ${volFont}px ${MONO}`;
  const volStr = trimText(ctx, volNum, heroLeftW - 115);
  ctx.fillText(volStr, PAD + 28, tonY + 114);
  const volStrW = ctx.measureText(volStr).width;

  ctx.fillStyle = pal.accent;
  ctx.font = `800 34px ${MONO}`;
  ctx.fillText('KG', PAD + 28 + volStrW + 14, tonY + 110);

  // Integrated Right Hero Anatomy Visual (zero wasted standalone box!)
  if (hasAnatomy) {
    const [imgF, imgB] = await Promise.all([
      loadSvgImage(opts.svgPair.front),
      loadSvgImage(opts.svgPair.back),
    ]);
    const anatX = PAD + heroLeftW + 18;
    const anatW = W - PAD - anatX;
    const drawH = 294;
    const drawW = Math.round(drawH * (644 / 1340)); // ~141px
    const bodyGap = 24;
    const bodiesW = drawW * 2 + bodyGap;
    const startX = Math.round(anatX + (anatW - bodiesW) / 2);
    const startY = 128;

    // Crisp subtle pedestal ring under silhouettes
    if (!pal.sharp) {
      const pedGrad = ctx.createRadialGradient(
        anatX + anatW / 2, startY + drawH - 10, 10,
        anatX + anatW / 2, startY + drawH - 10, 165
      );
      pedGrad.addColorStop(0, pal.accentSoft);
      pedGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pedGrad;
      ctx.fillRect(anatX - 20, startY + drawH - 80, anatW + 40, 140);
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (imgF) ctx.drawImage(imgF, startX, startY, drawW, drawH);
    if (imgB) ctx.drawImage(imgB, startX + drawW + bodyGap, startY, drawW, drawH);

    // Compact Front / Back labels
    ctx.fillStyle = pal.muted;
    ctx.font = `700 17px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('ÖN', startX + drawW / 2, startY + drawH + 20);
    ctx.fillText('ARKA', startX + drawW + bodyGap + drawW / 2, startY + drawH + 20);
    ctx.textAlign = 'left';

    // Compact worked muscle tags right below silhouette (fits strictly inside [anatX, W - PAD])
    const topMuscles = (opts.workedMuscles || []).slice(0, 3);
    if (topMuscles.length) {
      ctx.font = `700 18px ${MONO}`;
      const mLine = topMuscles.map((m) => String(m).toLocaleUpperCase('tr-TR')).join(' · ');
      const trimmedM = trimText(ctx, mLine, anatW - 26);
      const mW = Math.min(anatW, ctx.measureText(trimmedM).width + 26);
      const mx = Math.round(anatX + (anatW - mW) / 2);
      const my = startY + drawH + 36;
      ctx.fillStyle = pal.accentSoft;
      roundRect(ctx, mx, my, mW, 34, pal.sharp ? 0 : 999);
      ctx.fill();
      ctx.strokeStyle = pal.accentBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pal.light ? pal.text : pal.accent;
      ctx.fillText(trimmedM, mx + 13, my + 23);
    }
  }

  // 4. 4-Tile Telemetry Ribbon (Clean, High-Contrast, Equal Rhythm)
  const allExercises = workout.exercises || [];
  const cardioMetrics = extractCardioMetrics(workout.cardio);
  const hasCardio = cardioMetrics.length > 0;
  const cardioMin = toNum(workout.cardio?.durationMin);
  const setsCount = Number(opts.setsCount || 0);
  const totalVol = Number(opts.vol || 0);
  const avgSetKg = setsCount > 0 ? Math.round(totalVol / setsCount) : 0;
  const exRows = computeShareCardExercises(workout, {
    totalVol,
    getInfo: opts.getInfo,
    pairDumbbell: opts.pairDumbbell !== false,
  });

  const ribbonY = 532;
  const ribbonH = 112;
  const tileGap = 14;
  const tileW = (CW - tileGap * 3) / 4;
  const kpis = [
    { lbl: 'SÜRE', val: `${workout.durationMin || 0} dk`, accent: false },
    { lbl: 'ÇALIŞMA SETİ', val: `${setsCount}`, accent: false },
    { lbl: 'HAREKET', val: `${exRows.length}`, accent: false },
    hasCardio
      ? { lbl: 'KARDİYO', val: cardioMin > 0 ? `${cardioMin} dk` : cardioMetrics[0].val, accent: true }
      : { lbl: 'ORT. SET', val: `${avgSetKg} kg`, accent: false },
  ];

  kpis.forEach((k, i) => {
    const tx = PAD + i * (tileW + tileGap);
    ctx.fillStyle = k.accent ? pal.accentSoft : pal.tile;
    roundRect(ctx, tx, ribbonY, tileW, ribbonH, pal.sharp ? 0 : 18);
    ctx.fill();
    ctx.strokeStyle = k.accent ? pal.accentBorder : pal.border;
    ctx.lineWidth = pal.sharp ? 2 : 1.5;
    ctx.stroke();

    ctx.fillStyle = k.accent ? (pal.light ? pal.accent : pal.sub) : pal.sub;
    ctx.font = `700 17px ${MONO}`;
    ctx.fillText(k.lbl, tx + 20, ribbonY + 36);

    ctx.fillStyle = k.accent ? pal.accent : pal.text;
    ctx.font = `800 40px ${MONO}`;
    ctx.fillText(trimText(ctx, k.val, tileW - 34), tx + 20, ribbonY + 88);
  });

  // 5. OPEN EDITORIAL EXERCISE FLOW (Floating Sculpted Cards — Zero Spreadsheet Box!)
  const footerTop = 1848;
  const cardioH = hasCardio ? 156 : 0;
  const cardioGap = hasCardio ? 24 : 0;
  const sectionHeaderY = 696;
  const listTop = sectionHeaderY + 26;
  const listBottom = footerTop - 24 - cardioH - cardioGap;
  const availH = listBottom - listTop;

  // Crisp Section Header
  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, sectionHeaderY - 15, 10, 10, pal.sharp ? 0 : 3);
  ctx.fill();
  ctx.fillStyle = pal.sub;
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText('ANTRENMAN AKIŞI', PAD + 22, sectionHeaderY - 3);

  const rightHeader = `${exRows.length} HAREKET  ·  ${setsCount} SET`;
  const rhW = ctx.measureText(rightHeader).width;
  ctx.fillStyle = pal.muted;
  ctx.fillText(rightHeader, W - PAD - rhW, sectionHeaderY - 3);

  // Subtle divider line
  ctx.strokeStyle = pal.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, sectionHeaderY + 11);
  ctx.lineTo(W - PAD, sectionHeaderY + 11);
  ctx.stroke();

  const maxExVol = Math.max(1, ...exRows.map((r) => r.vol));
  const N = exRows.length;

  if (N === 0) {
    ctx.fillStyle = pal.sub;
    ctx.font = `700 30px ${SANS}`;
    ctx.fillText('Kayıtlı hareket yok', PAD, listTop + 60);
  } else if (N <= 8) {
    // Floating sculpted athletic cards — ultra-legible, generous, dramatic!
    const gap = N <= 6 ? 16 : 11;
    const cardH = Math.min(156, Math.floor((availH - gap * (N - 1)) / N));
    const compact = cardH < 114;
    const totalStackH = cardH * N + gap * (N - 1);
    const startY = listTop + Math.max(0, Math.round((availH - totalStackH) * 0.25));

    const nameSize = compact ? 28 : 33;
    const badgeSize = compact ? 23 : 26;
    const metaSize = compact ? 21 : 24;

    exRows.forEach((row, idx) => {
      const cy = startY + idx * (cardH + gap);

      // Sculpted Floating Card
      ctx.fillStyle = pal.tile;
      roundRect(ctx, PAD, cy, CW, cardH, pal.sharp ? 0 : 20);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = pal.sharp ? 2 : 1.5;
      ctx.stroke();

      // Left proportional accent stripe (heavier lifts glow fuller)
      const stripeRatio = Math.max(0.32, row.vol / maxExVol);
      const stripeH = Math.round((cardH - 28) * stripeRatio);
      const stripeY = cy + Math.round((cardH - stripeH) / 2);
      ctx.fillStyle = pal.accent;
      roundRect(ctx, PAD + 14, stripeY, 6, stripeH, pal.sharp ? 0 : 4);
      ctx.fill();

      const innerLeft = PAD + 36;
      const innerRight = W - PAD - 24;

      // Top Line: Rank Pill + Full Exercise Name + Peak Set Accent Pill
      const topY = cy + (compact ? Math.round(cardH * 0.41) : Math.round(cardH * 0.39));

      // Peak Set Pill (Right-aligned)
      ctx.font = `800 ${badgeSize}px ${MONO}`;
      const pText = row.peakBadge;
      const pTextW = ctx.measureText(pText).width;
      const pPadX = compact ? 16 : 20;
      const pH = compact ? 38 : 44;
      const pW = pTextW + pPadX * 2;
      const pX = innerRight - pW;
      const pY = topY - Math.round(pH * 0.70);

      ctx.fillStyle = pal.accentSoft;
      roundRect(ctx, pX, pY, pW, pH, pal.sharp ? 0 : 12);
      ctx.fill();
      ctx.strokeStyle = pal.accentBorder;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pal.light ? pal.accent : '#ffffff';
      ctx.fillText(pText, pX + pPadX, pY + Math.round(pH * 0.69));

      // Rank Number
      const numStr = String(idx + 1).padStart(2, '0');
      ctx.fillStyle = pal.accent;
      ctx.font = `800 ${compact ? 21 : 23}px ${MONO}`;
      ctx.fillText(numStr, innerLeft, topY);

      // Full Exercise Name (auto-fit font gently before trimming)
      const nameX = innerLeft + 46;
      const maxNameW = pX - nameX - 20;
      let fitSize = nameSize;
      ctx.font = `800 ${fitSize}px ${SANS}`;
      while (fitSize > 25 && ctx.measureText(row.name).width > maxNameW) {
        fitSize -= 1;
        ctx.font = `800 ${fitSize}px ${SANS}`;
      }
      ctx.fillStyle = pal.text;
      ctx.fillText(trimText(ctx, row.name, maxNameW), nameX, topY);

      // Bottom Line: Sets · Tonnage + Momentum Volume Bar + Share %
      const botY = cy + (compact ? Math.round(cardH * 0.79) : Math.round(cardH * 0.76));
      const metaText = row.vol > 0
        ? `${row.setsCount} set  ·  ${Math.round(row.vol).toLocaleString('tr-TR')} kg`
        : `${row.setsCount} set`;
      ctx.fillStyle = pal.sub;
      ctx.font = `700 ${metaSize}px ${MONO}`;
      ctx.fillText(metaText, nameX, botY);
      const metaW = ctx.measureText(metaText).width;

      if (row.vol > 0) {
        const pctStr = `%${row.sharePct}`;
        ctx.font = `700 ${compact ? 19 : 21}px ${MONO}`;
        const pctW = ctx.measureText(pctStr).width;
        ctx.fillStyle = pal.muted;
        ctx.fillText(pctStr, innerRight - pctW, botY);

        const barX = nameX + metaW + 24;
        const barMaxW = innerRight - pctW - 18 - barX;
        if (barMaxW >= 80) {
          const barH = compact ? 8 : 10;
          const barY = botY - Math.round(barH * 1.15);
          const fillW = Math.max(16, Math.round(barMaxW * (row.vol / maxExVol)));
          ctx.fillStyle = pal.barBg;
          roundRect(ctx, barX, barY, barMaxW, barH, pal.sharp ? 0 : 999);
          ctx.fill();

          const barGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
          barGrad.addColorStop(0, pal.accent);
          barGrad.addColorStop(1, pal.accent2);
          ctx.fillStyle = barGrad;
          roundRect(ctx, barX, barY, fillW, barH, pal.sharp ? 0 : 999);
          ctx.fill();
        }
      }
    });
  } else {
    // 9+ exercises: sleek compact 2-column athletic tiles (capped at 18 tiles to prevent text crush)
    const MAX_TILES = 18;
    const overflowCount = N > MAX_TILES ? N - (MAX_TILES - 1) : 0;
    const displayRows = overflowCount > 0
      ? [
          ...exRows.slice(0, MAX_TILES - 1),
          { name: `+${overflowCount} diğer hareket`, setsCount: 0, peakBadge: '', isOverflow: true },
        ]
      : exRows;
    const dispN = displayRows.length;
    const cols = dispN >= 11 ? 2 : 1;
    const rowsPerCol = Math.ceil(dispN / cols);
    const colGap = 16;
    const rowGap = 10;
    const colW = cols === 2 ? Math.floor((CW - colGap) / 2) : CW;
    const tileH = Math.max(54, Math.min(84, Math.floor((availH - rowGap * (rowsPerCol - 1)) / rowsPerCol)));

    displayRows.forEach((row, idx) => {
      const col = cols === 2 && idx >= rowsPerCol ? 1 : 0;
      const rIdx = col === 0 ? idx : idx - rowsPerCol;
      const rx = PAD + col * (colW + colGap);
      const ry = listTop + rIdx * (tileH + rowGap);
      const ty = ry + Math.round(tileH * 0.61);

      ctx.fillStyle = pal.tile;
      roundRect(ctx, rx, ry, colW, tileH, pal.sharp ? 0 : 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      if (row.isOverflow) {
        ctx.fillStyle = pal.sub;
        ctx.font = `700 ${cols === 2 ? 20 : 24}px ${SANS}`;
        ctx.fillText(row.name, rx + 18, ty);
        return;
      }

      ctx.fillStyle = pal.accent;
      ctx.font = `800 ${cols === 2 ? 19 : 23}px ${MONO}`;
      const statTxt = `${row.setsCount}× · ${row.peakBadge}`;
      const sw = ctx.measureText(statTxt).width;
      ctx.fillText(statTxt, rx + colW - 18 - sw, ty);

      ctx.fillStyle = pal.text;
      ctx.font = `800 ${cols === 2 ? 21 : 26}px ${SANS}`;
      ctx.fillText(trimText(ctx, `${idx + 1}. ${row.name}`, colW - sw - 46), rx + 18, ty);
    });
  }

  // 6. BOLD CARDIO FINISHER BANNER (When Logged)
  if (hasCardio) {
    const cY = footerTop - 24 - cardioH;
    const cGrad = ctx.createLinearGradient(PAD, cY, W - PAD, cY + cardioH);
    cGrad.addColorStop(0, pal.cardioGrad0);
    cGrad.addColorStop(1, pal.cardioGrad1);
    ctx.fillStyle = cGrad;
    roundRect(ctx, PAD, cY, CW, cardioH, R);
    ctx.fill();
    ctx.strokeStyle = pal.accentBorder;
    ctx.lineWidth = pal.sharp ? 2.5 : 2;
    ctx.stroke();

    // Header Line inside Cardio Banner
    const cType = String(workout.cardio?.type || 'Eğimli Yürüyüş').toLocaleUpperCase('tr-TR');
    drawPulseIcon(ctx, PAD + 44, cY + 38, pal.accent);
    ctx.fillStyle = pal.sub;
    ctx.font = `700 20px ${MONO}`;
    ctx.fillText(trimText(ctx, `KARDİYO FİNİŞ  ·  ${cType}`, CW - 106), PAD + 78, cY + 45);

    // Big Separated Metric Columns
    const mCount = cardioMetrics.length;
    const colW = (CW - 56) / mCount;
    const metricValPx = mCount >= 5 ? 32 : 40;
    cardioMetrics.forEach((m, i) => {
      const mx = PAD + 28 + i * colW;
      if (i > 0) {
        ctx.strokeStyle = pal.hairline;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(mx - 12, cY + 68);
        ctx.lineTo(mx - 12, cY + cardioH - 22);
        ctx.stroke();
      }
      ctx.fillStyle = pal.text;
      ctx.font = `800 ${metricValPx}px ${MONO}`;
      ctx.fillText(trimText(ctx, m.val, colW - 22), mx, cY + 110);

      ctx.fillStyle = pal.muted;
      ctx.font = `700 16px ${MONO}`;
      ctx.fillText(m.lbl, mx, cY + 136);
    });
  }

  // 7. Signature Poster Footer
  ctx.strokeStyle = pal.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, footerTop);
  ctx.lineTo(W - PAD, footerTop);
  ctx.stroke();

  drawKadansMark(ctx, PAD - 2, footerTop + 14, 30, pal.sub, pal.accent);
  ctx.fillStyle = pal.sub;
  ctx.font = `700 20px ${MONO}`;
  ctx.fillText(`KADANS  ·  ${(opts.themeName || 'Klasik').toLocaleUpperCase('tr-TR')}`, PAD + 34, footerTop + 37);

  const rightSig = workout.date ? workout.date.split('-').reverse().join('.') : 'PERFORMANS KARTI';
  const rSigW = ctx.measureText(rightSig).width;
  ctx.fillStyle = pal.muted;
  ctx.fillText(rightSig, W - PAD - rSigW, footerTop + 37);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG oluşturulamadı');

  const filename = `kadans_${workout.date || 'seans'}_9x16.png`;
  return { blob, filename };
}

export async function saveOrShareCardBlob(blob, filename, title = 'KADANS — Seans Kartı', forceDownload = false) {
  if (!blob) throw new Error('PNG bulunamadı');
  const file = new File([blob], filename, { type: 'image/png' });

  if (!forceDownload && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title,
        files: [file],
      });
      return { ok: true, method: 'share' };
    } catch (err) {
      if (err?.name === 'AbortError') return { ok: false, cancelled: true };
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return { ok: true, method: 'download' };
}

export async function exportSessionCardPNG(workout, opts = {}) {
  const { blob, filename } = await generateSessionCardBlob(workout, opts);
  return saveOrShareCardBlob(blob, filename, `KADANS — ${workout.name || 'Antrenman'}`);
}
