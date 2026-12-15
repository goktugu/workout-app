// KADANS v32 — High-Readability 1080x1920 (9:16) Editorial Session Card Generator

const CARD_PALETTES = {
  classic: {
    bgTop: '#070b15', bgBot: '#03050a',
    card: '#111622', cardAlt: '#171e2f', rowAlt: 'rgba(255, 255, 255, 0.032)',
    border: 'rgba(255, 255, 255, 0.16)', divider: 'rgba(255, 255, 255, 0.12)',
    text: '#ffffff', sub: '#bec7dc', accent: '#2b99ff', accentSoft: 'rgba(43, 153, 255, 0.20)',
    glow: 'rgba(10, 132, 255, 0.16)', barBg: 'rgba(255, 255, 255, 0.14)', light: false, sharp: false,
  },
  obsidiyen: {
    bgTop: '#070a04', bgBot: '#000000',
    card: '#10140d', cardAlt: '#171d12', rowAlt: 'rgba(200, 255, 46, 0.04)',
    border: 'rgba(200, 255, 46, 0.30)', divider: 'rgba(200, 255, 46, 0.15)',
    text: '#ffffff', sub: '#c5d2b2', accent: '#c8ff2e', accentSoft: 'rgba(200, 255, 46, 0.18)',
    glow: 'rgba(200, 255, 46, 0.14)', barBg: 'rgba(200, 255, 46, 0.16)', light: false, sharp: false,
  },
  monolit: {
    bgTop: '#14100b', bgBot: '#090706',
    card: '#1b1611', cardAlt: '#241d16', rowAlt: 'rgba(224, 188, 122, 0.04)',
    border: 'rgba(224, 188, 122, 0.28)', divider: 'rgba(224, 188, 122, 0.15)',
    text: '#fbf7f0', sub: '#d1c5b3', accent: '#ecc987', accentSoft: 'rgba(236, 201, 135, 0.19)',
    glow: 'rgba(216, 180, 115, 0.14)', barBg: 'rgba(236, 201, 135, 0.16)', light: false, sharp: false,
  },
  braun: {
    bgTop: '#17181c', bgBot: '#0d0d10',
    card: '#1f2026', cardAlt: '#282a31', rowAlt: 'rgba(255, 255, 255, 0.03)',
    border: 'rgba(255, 255, 255, 0.17)', divider: 'rgba(255, 255, 255, 0.12)',
    text: '#ffffff', sub: '#c5c7d0', accent: '#ff5d1a', accentSoft: 'rgba(255, 93, 26, 0.20)',
    glow: 'rgba(255, 77, 0, 0.15)', barBg: 'rgba(255, 255, 255, 0.14)', light: false, sharp: false,
  },
  daylight: {
    bgTop: '#f5f7fb', bgBot: '#e8ecf5',
    card: '#ffffff', cardAlt: '#f2f5fc', rowAlt: 'rgba(15, 17, 22, 0.028)',
    border: 'rgba(15, 17, 22, 0.15)', divider: 'rgba(15, 17, 22, 0.11)',
    text: '#0b0e14', sub: '#3f4759', accent: '#0052eb', accentSoft: 'rgba(0, 82, 235, 0.12)',
    glow: 'rgba(0, 87, 255, 0.08)', barBg: 'rgba(15, 17, 22, 0.12)', light: true, sharp: false,
  },
  kinetic: {
    bgTop: '#15070c', bgBot: '#060609',
    card: '#18141e', cardAlt: '#211926', rowAlt: 'rgba(255, 55, 95, 0.04)',
    border: 'rgba(255, 55, 95, 0.30)', divider: 'rgba(255, 55, 95, 0.16)',
    text: '#ffffff', sub: '#ccc6d8', accent: '#ff476e', accentSoft: 'rgba(255, 71, 110, 0.20)',
    glow: 'rgba(255, 55, 95, 0.16)', barBg: 'rgba(255, 71, 110, 0.18)', light: false, sharp: false,
  },
  manifesto: {
    bgTop: '#f0ece2', bgBot: '#e6e2d7',
    card: '#e7e3d9', cardAlt: '#dcd7cb', rowAlt: 'rgba(10, 10, 12, 0.04)',
    border: '#0a0a0c', divider: 'rgba(10, 10, 12, 0.28)',
    text: '#0a0a0c', sub: '#2c2b26', accent: '#e62200', accentSoft: 'rgba(230, 34, 0, 0.13)',
    glow: 'rgba(255, 38, 0, 0.06)', barBg: 'rgba(10, 10, 12, 0.16)', light: true, sharp: true,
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
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 3 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

function formatCardCardio(c) {
  if (!c) return '';
  const parts = [];
  const dur = Number(c.durationMin) || 0;
  const dist = Number(c.distanceKm) || 0;
  const elev = Number(c.elevationM) || 0;
  const inc = Number(c.inclinePct) || 0;
  const spd = Number(c.speedKmh) || 0;
  if (dur > 0) parts.push(`${dur} dk`);
  if (dist > 0) parts.push(`${dist} km`);
  if (elev > 0) parts.push(`${elev} m tırmanış`);
  if (!dist && !elev) {
    if (inc > 0) parts.push(`%${inc} eğim`);
    if (spd > 0) parts.push(`${spd} km/sa`);
  }
  return parts.join('  ·  ');
}

function drawCardioIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy + 6);
  ctx.lineTo(cx - 10, cy + 6);
  ctx.lineTo(cx - 3, cy - 15);
  ctx.lineTo(cx + 6, cy + 16);
  ctx.lineTo(cx + 13, cy - 2);
  ctx.lineTo(cx + 22, cy - 2);
  ctx.stroke();
  ctx.restore();
}

export async function generateSessionCardBlob(workout, opts = {}) {
  const themeId = opts.themeId || 'classic';
  const pal = CARD_PALETTES[themeId] || CARD_PALETTES.classic;
  const W = 1080;
  const H = 1920;
  const R = pal.sharp ? 0 : 24;
  const PAD = 46;
  const CW = W - PAD * 2;
  const SANS = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", monospace';

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Clean Vertical Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle top spotlight (no noisy texture behind cards)
  if (!pal.sharp) {
    const spot = ctx.createRadialGradient(W * 0.5, 280, 40, W * 0.5, 280, 620);
    spot.addColorStop(0, pal.glow);
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, W, 920);
  }

  // Top Accent Bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, 0, W, 12);

  // Outer frame for Manifesto
  if (pal.sharp) {
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, W - 48, H - 48);
  }

  // 2. Masthead: Brand + High-Contrast Date Pill
  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, 56, 12, 52, pal.sharp ? 0 : 5);
  ctx.fill();

  ctx.fillStyle = pal.text;
  ctx.font = `800 46px ${SANS}`;
  ctx.fillText('KADANS', PAD + 28, 100);

  const dateStr = [opts.dateLabel || workout.date || '', workout.startTime || ''].filter(Boolean).join(' · ');
  ctx.font = `700 26px ${MONO}`;
  const dateW = ctx.measureText(dateStr).width;
  const pillW = dateW + 40;
  const pillX = W - PAD - pillW;
  ctx.fillStyle = pal.card;
  roundRect(ctx, pillX, 56, pillW, 52, pal.sharp ? 0 : 14);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2.5 : 2;
  ctx.stroke();
  ctx.fillStyle = pal.text;
  ctx.fillText(dateStr, pillX + 20, 91);

  // 3. Hero Workout Title + Optional PR Badge
  const titleText = workout.name || 'Antrenman';
  const titleSize = titleText.length > 22 ? 54 : 68;
  let maxTitleW = CW;
  if (workout.prs > 0) {
    const prLabel = `★ ${workout.prs} PR`;
    ctx.save();
    ctx.font = `800 26px ${MONO}`;
    const prW = ctx.measureText(prLabel).width + 36;
    const prX = W - PAD - prW;
    ctx.fillStyle = pal.accentSoft;
    roundRect(ctx, prX, 146, prW, 52, pal.sharp ? 0 : 14);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillText(prLabel, prX + 18, 182);
    ctx.restore();
    maxTitleW = CW - prW - 22;
  }

  ctx.fillStyle = pal.text;
  ctx.font = `800 ${titleSize}px ${SANS}`;
  ctx.fillText(trimText(ctx, titleText, maxTitleW), PAD, 198);

  // 4. High-Contrast KPI Telemetry Strip
  const kpiY = 234;
  const kpiH = 196;
  ctx.fillStyle = pal.card;
  roundRect(ctx, PAD, kpiY, CW, kpiH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2.5 : 2;
  ctx.stroke();

  // Thick accent left stripe
  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, kpiY, 9, kpiH, pal.sharp ? 0 : 5);
  ctx.fill();

  const splitX = PAD + Math.round(CW * 0.50);
  // Left Hero Tonnage
  ctx.fillStyle = pal.sub;
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText('TOPLAM TONAJ', PAD + 34, kpiY + 48);

  const volNum = Number(opts.vol || 0).toLocaleString('tr-TR');
  ctx.fillStyle = pal.accent;
  ctx.font = `800 76px ${MONO}`;
  const maxVolW = splitX - PAD - 128;
  const volText = trimText(ctx, `${volNum}`, maxVolW);
  ctx.fillText(volText, PAD + 34, kpiY + 144);
  const volW = ctx.measureText(volText).width;
  ctx.fillStyle = pal.text;
  ctx.font = `700 32px ${MONO}`;
  ctx.fillText('kg', PAD + 34 + volW + 14, kpiY + 140);

  // Vertical Divider
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(splitX, kpiY + 24);
  ctx.lineTo(splitX, kpiY + kpiH - 24);
  ctx.stroke();

  // Right 2x2 Telemetry Grid
  const allExercises = workout.exercises || [];
  const cardioText = opts.cardioText || formatCardCardio(workout.cardio);
  const cardioMin = Number(workout.cardio?.durationMin) || 0;
  const setsCount = Number(opts.setsCount || 0);
  const avgSetKg = setsCount > 0 ? Math.round((Number(opts.vol || 0)) / setsCount) : 0;

  const miniStats = [
    { lbl: 'SÜRE', val: `${workout.durationMin || 0} dk` },
    { lbl: 'SET', val: `${setsCount}` },
    { lbl: 'HAREKET', val: `${allExercises.length}` },
    cardioMin > 0
      ? { lbl: 'KARDİYO', val: `${cardioMin} dk`, accent: true }
      : { lbl: 'ORT. SET', val: `${avgSetKg} kg` },
  ];
  const rColW = (W - PAD - splitX - 30) / 2;
  miniStats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = splitX + 26 + col * rColW;
    const sy = kpiY + 46 + row * 84;
    ctx.fillStyle = pal.sub;
    ctx.font = `700 19px ${MONO}`;
    ctx.fillText(st.lbl, sx, sy);
    ctx.fillStyle = st.accent ? pal.accent : pal.text;
    ctx.font = `800 38px ${MONO}`;
    ctx.fillText(trimText(ctx, st.val, rColW - 10), sx, sy + 42);
  });

  // 5. Sleek Anatomy Spotlight Card
  const mapY = 454;
  const mapH = 358;
  ctx.fillStyle = pal.card;
  roundRect(ctx, PAD, mapY, CW, mapH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2.5 : 2;
  ctx.stroke();

  ctx.fillStyle = pal.sub;
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText('ÇALIŞAN KASLAR', PAD + 30, mapY + 42);

  if (opts.svgPair?.front && opts.svgPair?.back) {
    const [imgF, imgB] = await Promise.all([
      loadSvgImage(opts.svgPair.front),
      loadSvgImage(opts.svgPair.back),
    ]);
    const drawH = 228;
    const drawW = Math.round(drawH * (644 / 1340));
    const centerGap = 156;
    const startX = Math.round((W - (drawW * 2 + centerGap)) / 2);
    const startY = mapY + 42;

    if (imgF) ctx.drawImage(imgF, startX, startY, drawW, drawH);
    if (imgB) ctx.drawImage(imgB, startX + drawW + centerGap, startY, drawW, drawH);

    ctx.fillStyle = pal.sub;
    ctx.font = `700 20px ${MONO}`;
    ctx.textAlign = 'center';
    ctx.fillText('ÖN', startX + drawW / 2, startY + drawH + 22);
    ctx.fillText('ARKA', startX + drawW + centerGap + drawW / 2, startY + drawH + 22);
    ctx.textAlign = 'left';
  }

  // Worked Muscle Chips along bottom of Anatomy Panel
  const workedMuscles = (opts.workedMuscles || []).slice(0, 5);
  if (workedMuscles.length) {
    ctx.font = `700 22px ${MONO}`;
    const chipGap = 12;
    const chips = workedMuscles.map((m) => {
      const lbl = String(m).toUpperCase();
      return { lbl, w: ctx.measureText(lbl).width + 32 };
    });
    const totalChipW = chips.reduce((s, c) => s + c.w, 0) + chipGap * (chips.length - 1);
    let cx = Math.max(PAD + 24, Math.round((W - totalChipW) / 2));
    const cy = mapY + mapH - 54;
    for (const chip of chips) {
      if (cx + chip.w > W - PAD - 16) break;
      ctx.fillStyle = pal.accentSoft;
      roundRect(ctx, cx, cy, chip.w, 38, pal.sharp ? 0 : 999);
      ctx.fill();
      ctx.strokeStyle = pal.accent;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = pal.light ? pal.text : '#ffffff';
      ctx.fillText(chip.lbl, cx + 16, cy + 26);
      cx += chip.w + chipGap;
    }
  }

  // 6. High-Readability Exercises Ledger (Zero Truncation, Large 2-Line Typography)
  const hasCardio = Boolean(cardioText);
  const cardioH = hasCardio ? 148 : 0;
  const cardioGap = hasCardio ? 22 : 0;
  const footerTop = 1848;
  const listY = 836;
  const listH = footerTop - 22 - cardioH - cardioGap - listY;

  ctx.fillStyle = pal.card;
  roundRect(ctx, PAD, listY, CW, listH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2.5 : 2;
  ctx.stroke();

  ctx.fillStyle = pal.sub;
  ctx.font = `700 23px ${MONO}`;
  ctx.fillText('HAREKETLER', PAD + 30, listY + 46);

  const countTag = `${allExercises.length} HAREKET`;
  const countW = ctx.measureText(countTag).width;
  ctx.fillText(countTag, W - PAD - 30 - countW, listY + 46);

  // Header underline
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD + 28, listY + 64);
  ctx.lineTo(W - PAD - 28, listY + 64);
  ctx.stroke();

  // Precompute per-exercise metrics
  const exRows = allExercises.map((ex) => {
    const workSets = (ex.sets || []).filter((s) => !s.warmup && s.done !== false);
    const sets = workSets.length ? workSets : (ex.sets || []);
    const exVol = sets.reduce((sum, s) => sum + (Number(s.weight) || 0) * (Number(s.reps) || 0), 0);
    const best = sets.reduce(
      (b, c) =>
        (Number(c.weight) || 0) * (1 + (Number(c.reps) || 0) / 30) >
        (Number(b.weight) || 0) * (1 + (Number(b.reps) || 0) / 30)
          ? c
          : b,
      sets[0] || { weight: 0, reps: 0 }
    );
    const bestW = Number(best.weight) || 0;
    const bestR = Number(best.reps) || 0;
    const detailStat = bestW > 0
      ? `${sets.length} set  ·  En iyi ${bestW} kg × ${bestR}`
      : `${sets.length} set  ·  ${bestR} tekrar`;
    const shortStat = bestW > 0 ? `${sets.length}× · ${bestW} kg × ${bestR}` : `${sets.length}× · ${bestR} tk`;
    return { name: ex.name || 'Hareket', setsCount: sets.length, vol: exVol, detailStat, shortStat };
  });
  const maxExVol = Math.max(1, ...exRows.map((r) => r.vol));

  const bodyTop = listY + 74;
  const bodyH = listH - 86;
  const N = exRows.length;

  if (N === 0) {
    ctx.fillStyle = pal.sub;
    ctx.font = `700 30px ${SANS}`;
    ctx.fillText('Kayıtlı hareket yok', PAD + 30, bodyTop + 60);
  } else if (N <= 8) {
    // Generous 2-line editorial rows — huge crisp typography, full exercise names!
    const rowH = Math.min(144, Math.floor(bodyH / N));
    const tight = rowH < 104;
    const nameSize = tight ? 29 : 34;
    const statSize = tight ? 25 : 29;
    const volSize = tight ? 22 : 24;
    const idxSize = tight ? 22 : 25;

    exRows.forEach((row, idx) => {
      const ry = bodyTop + idx * rowH;

      // Subtle alternating row band for effortless horizontal scanning
      if (idx % 2 === 1) {
        ctx.fillStyle = pal.rowAlt;
        roundRect(ctx, PAD + 14, ry + 2, CW - 28, rowH - 4, pal.sharp ? 0 : 14);
        ctx.fill();
      } else if (idx > 0) {
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(PAD + 28, ry);
        ctx.lineTo(W - PAD - 28, ry);
        ctx.stroke();
      }

      const line1Y = ry + (tight ? Math.round(rowH * 0.40) : Math.round(rowH * 0.37));
      const line2Y = ry + (tight ? Math.round(rowH * 0.78) : Math.round(rowH * 0.74));

      // Row number badge (01, 02...)
      const numStr = String(idx + 1).padStart(2, '0');
      ctx.fillStyle = pal.sub;
      ctx.font = `700 ${idxSize}px ${MONO}`;
      ctx.fillText(numStr, PAD + 30, line1Y);

      // Right-aligned exercise tonnage on Line 1
      let volW = 0;
      if (row.vol > 0) {
        const volStr = `${Math.round(row.vol).toLocaleString('tr-TR')} kg`;
        ctx.fillStyle = pal.sub;
        ctx.font = `700 ${volSize}px ${MONO}`;
        volW = ctx.measureText(volStr).width;
        ctx.fillText(volStr, W - PAD - 30 - volW, line1Y);
      }

      // Full Exercise Name on Line 1
      const nameX = PAD + 82;
      const maxNameW = W - PAD - 30 - (volW ? volW + 22 : 0) - nameX;
      ctx.fillStyle = pal.text;
      ctx.font = `800 ${nameSize}px ${SANS}`;
      ctx.fillText(trimText(ctx, row.name, maxNameW), nameX, line1Y);

      // Line 2 Left: Big High-Contrast Set & Weight Stat
      ctx.fillStyle = pal.accent;
      ctx.font = `800 ${statSize}px ${MONO}`;
      const statStr = trimText(ctx, row.detailStat, CW - 260);
      ctx.fillText(statStr, nameX, line2Y);
      const statW = ctx.measureText(statStr).width;

      // Line 2 Right: Clean Proportional Volume Bar (only if plenty of horizontal space)
      const barStartX = nameX + statW + 26;
      const barMaxW = W - PAD - 30 - barStartX;
      if (barMaxW >= 90 && row.vol > 0) {
        const barH = 10;
        const barY = line2Y - 14;
        const fillW = Math.max(18, Math.round(barMaxW * (row.vol / maxExVol)));
        ctx.fillStyle = pal.barBg;
        roundRect(ctx, barStartX, barY, barMaxW, barH, pal.sharp ? 0 : 999);
        ctx.fill();
        ctx.fillStyle = pal.accent;
        roundRect(ctx, barStartX, barY, fillW, barH, pal.sharp ? 0 : 999);
        ctx.fill();
      }
    });
  } else if (N <= 11) {
    // Clean single-column crisp rows for 9-11 exercises
    const rowH = Math.floor(bodyH / N);
    const nameSize = 27;
    const statSize = 24;

    exRows.forEach((row, idx) => {
      const ry = bodyTop + idx * rowH;
      const ty = ry + Math.round(rowH * 0.62);

      if (idx % 2 === 1) {
        ctx.fillStyle = pal.rowAlt;
        roundRect(ctx, PAD + 14, ry + 1, CW - 28, rowH - 2, pal.sharp ? 0 : 10);
        ctx.fill();
      }

      ctx.fillStyle = pal.sub;
      ctx.font = `700 20px ${MONO}`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), PAD + 28, ty);

      ctx.fillStyle = pal.accent;
      ctx.font = `800 ${statSize}px ${MONO}`;
      const sw = ctx.measureText(row.shortStat).width;
      ctx.fillText(row.shortStat, W - PAD - 28 - sw, ty);

      const nameX = PAD + 74;
      ctx.fillStyle = pal.text;
      ctx.font = `800 ${nameSize}px ${SANS}`;
      ctx.fillText(trimText(ctx, row.name, W - PAD - 28 - sw - nameX - 18), nameX, ty);
    });
  } else {
    // 12+ exercises: crisp 2-column grid
    const rowsPerCol = Math.ceil(N / 2);
    const colGap = 24;
    const colW = Math.floor((CW - 56 - colGap) / 2);
    const rowH = Math.min(82, Math.floor(bodyH / rowsPerCol));

    exRows.forEach((row, idx) => {
      const col = idx < rowsPerCol ? 0 : 1;
      const rIdx = col === 0 ? idx : idx - rowsPerCol;
      const rx = PAD + 28 + col * (colW + colGap);
      const ry = bodyTop + rIdx * rowH;
      const ty = ry + Math.round(rowH * 0.60);

      if (rIdx > 0) {
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + colW, ry);
        ctx.stroke();
      }

      ctx.fillStyle = pal.accent;
      ctx.font = `800 19px ${MONO}`;
      const sw = ctx.measureText(row.shortStat).width;
      ctx.fillText(row.shortStat, rx + colW - sw, ty);

      ctx.fillStyle = pal.text;
      ctx.font = `700 21px ${SANS}`;
      ctx.fillText(trimText(ctx, `${idx + 1}. ${row.name}`, colW - sw - 12), rx, ty);
    });
  }

  // 7. Dedicated High-Contrast Cardio Strip
  if (hasCardio) {
    const cardioY = listY + listH + cardioGap;
    ctx.fillStyle = pal.cardAlt;
    roundRect(ctx, PAD, cardioY, CW, cardioH, R);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = pal.sharp ? 3 : 2.2;
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    roundRect(ctx, PAD, cardioY, 10, cardioH, pal.sharp ? 0 : 5);
    ctx.fill();

    const iconCx = PAD + 62;
    const iconCy = cardioY + cardioH / 2;
    ctx.fillStyle = pal.accentSoft;
    roundRect(ctx, iconCx - 34, iconCy - 34, 68, 68, pal.sharp ? 0 : 18);
    ctx.fill();
    drawCardioIcon(ctx, iconCx, iconCy, pal.accent);

    const cType = String(workout.cardio?.type || 'Eğimli Yürüyüş').toUpperCase();
    ctx.fillStyle = pal.sub;
    ctx.font = `700 21px ${MONO}`;
    ctx.fillText(`KARDİYO · ${cType}`, PAD + 118, cardioY + 50);

    ctx.fillStyle = pal.text;
    ctx.font = `800 36px ${MONO}`;
    ctx.fillText(trimText(ctx, cardioText, CW - 144), PAD + 118, cardioY + 108);
  }

  // 8. Clean High-Contrast Footer
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, footerTop);
  ctx.lineTo(W - PAD, footerTop);
  ctx.stroke();

  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, footerTop + 20, 8, 26, pal.sharp ? 0 : 4);
  ctx.fill();

  ctx.fillStyle = pal.sub;
  ctx.font = `700 22px ${MONO}`;
  ctx.fillText(`KADANS · ${(opts.themeName || 'Klasik').toUpperCase()}`, PAD + 22, footerTop + 42);

  const rightSig = '9:16 SEANS KARTI';
  const rSigW = ctx.measureText(rightSig).width;
  ctx.fillText(rightSig, W - PAD - rSigW, footerTop + 42);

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
