// KADANS v29 — Full-Screen 1080x1920 (9:16) Editorial Session Card Generator (Canvas + SVG)

const CARD_PALETTES = {
  classic: {
    bgTop: '#060a14', bgBot: '#030407',
    card: 'rgba(17, 20, 29, 0.86)', cardAlt: 'rgba(24, 29, 43, 0.92)',
    border: 'rgba(255, 255, 255, 0.11)', divider: 'rgba(255, 255, 255, 0.08)',
    text: '#f5f6fa', sub: '#8f96aa', accent: '#0a84ff', accentSoft: 'rgba(10, 132, 255, 0.16)',
    glow: 'rgba(10, 132, 255, 0.24)', dot: 'rgba(255, 255, 255, 0.045)',
    barBg: 'rgba(255, 255, 255, 0.08)', light: false, sharp: false,
  },
  obsidiyen: {
    bgTop: '#070a03', bgBot: '#000000',
    card: 'rgba(13, 16, 11, 0.88)', cardAlt: 'rgba(19, 24, 15, 0.94)',
    border: 'rgba(200, 255, 46, 0.22)', divider: 'rgba(200, 255, 46, 0.11)',
    text: '#f7faf0', sub: '#929d82', accent: '#c8ff2e', accentSoft: 'rgba(200, 255, 46, 0.15)',
    glow: 'rgba(200, 255, 46, 0.20)', dot: 'rgba(200, 255, 46, 0.055)',
    barBg: 'rgba(200, 255, 46, 0.10)', light: false, sharp: false,
  },
  monolit: {
    bgTop: '#14100b', bgBot: '#080706',
    card: 'rgba(24, 20, 15, 0.88)', cardAlt: 'rgba(32, 27, 20, 0.94)',
    border: 'rgba(216, 180, 115, 0.22)', divider: 'rgba(216, 180, 115, 0.12)',
    text: '#f8f4ec', sub: '#a89c8a', accent: '#e0bc7a', accentSoft: 'rgba(224, 188, 122, 0.16)',
    glow: 'rgba(216, 180, 115, 0.20)', dot: 'rgba(216, 180, 115, 0.05)',
    barBg: 'rgba(216, 180, 115, 0.10)', light: false, sharp: false,
  },
  braun: {
    bgTop: '#18191d', bgBot: '#0e0e10',
    card: 'rgba(28, 29, 34, 0.92)', cardAlt: 'rgba(35, 36, 42, 0.96)',
    border: 'rgba(255, 255, 255, 0.12)', divider: 'rgba(255, 255, 255, 0.08)',
    text: '#f4f4f1', sub: '#9a9ca4', accent: '#ff4d00', accentSoft: 'rgba(255, 77, 0, 0.17)',
    glow: 'rgba(255, 77, 0, 0.22)', dot: 'rgba(255, 255, 255, 0.045)',
    barBg: 'rgba(255, 255, 255, 0.09)', light: false, sharp: false,
  },
  daylight: {
    bgTop: '#f7f8fc', bgBot: '#e9ecf4',
    card: 'rgba(255, 255, 255, 0.94)', cardAlt: 'rgba(244, 246, 251, 0.96)',
    border: 'rgba(15, 17, 22, 0.11)', divider: 'rgba(15, 17, 22, 0.08)',
    text: '#0e1117', sub: '#5d6374', accent: '#0057ff', accentSoft: 'rgba(0, 87, 255, 0.11)',
    glow: 'rgba(0, 87, 255, 0.13)', dot: 'rgba(15, 17, 22, 0.055)',
    barBg: 'rgba(15, 17, 22, 0.08)', light: true, sharp: false,
  },
  kinetic: {
    bgTop: '#14060b', bgBot: '#050507',
    card: 'rgba(21, 18, 25, 0.88)', cardAlt: 'rgba(29, 22, 32, 0.94)',
    border: 'rgba(255, 55, 95, 0.24)', divider: 'rgba(255, 55, 95, 0.12)',
    text: '#ffffff', sub: '#9e9aaa', accent: '#ff375f', accentSoft: 'rgba(255, 55, 95, 0.17)',
    glow: 'rgba(255, 55, 95, 0.24)', dot: 'rgba(255, 55, 95, 0.055)',
    barBg: 'rgba(255, 55, 95, 0.11)', light: false, sharp: false,
  },
  manifesto: {
    bgTop: '#eeeae0', bgBot: '#e6e2d7',
    card: '#e2dfd5', cardAlt: '#dad6ca',
    border: '#0a0a0c', divider: 'rgba(10, 10, 12, 0.22)',
    text: '#0a0a0c', sub: '#474640', accent: '#ff2600', accentSoft: 'rgba(255, 38, 0, 0.12)',
    glow: 'rgba(255, 38, 0, 0.08)', dot: 'rgba(10, 10, 12, 0.06)',
    barBg: 'rgba(10, 10, 12, 0.12)', light: true, sharp: true,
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

function drawReticleCorners(ctx, x, y, w, h, len, color, lw = 2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len); ctx.lineTo(x, y); ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, y + len);
  // Bottom-left
  ctx.moveTo(x, y + h - len); ctx.lineTo(x, y + h); ctx.lineTo(x + len, y + h);
  // Bottom-right
  ctx.moveTo(x + w - len, y + h); ctx.lineTo(x + w, y + h); ctx.lineTo(x + w, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawCardioIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy + 6);
  ctx.lineTo(cx - 10, cy + 6);
  ctx.lineTo(cx - 3, cy - 14);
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
  const R = pal.sharp ? 0 : 22;
  const PAD = 64;
  const CW = W - PAD * 2;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // 1. Rich Vertical Background Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, pal.bgTop);
  bgGrad.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // 2. Editorial Ambient Spotlights (non-Manifesto)
  if (!pal.sharp) {
    const spot1 = ctx.createRadialGradient(W * 0.5, 670, 30, W * 0.5, 670, 560);
    spot1.addColorStop(0, pal.glow);
    spot1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot1;
    ctx.fillRect(0, 120, W, 1120);

    const spot2 = ctx.createRadialGradient(W * 0.88, 120, 10, W * 0.88, 120, 420);
    spot2.addColorStop(0, pal.accentSoft);
    spot2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot2;
    ctx.fillRect(W * 0.3, 0, W * 0.7, 600);
  }

  // 3. Subtle Architectural Dot-Grid Texture
  ctx.fillStyle = pal.dot;
  for (let gx = 48; gx < W; gx += 48) {
    for (let gy = 48; gy < H; gy += 48) {
      ctx.fillRect(gx, gy, 2, 2);
    }
  }

  // Top Accent Bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, 0, W, 10);

  // Outer frame for Manifesto
  if (pal.sharp) {
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, W - 56, H - 56);
  }

  // 4. Masthead: Vertical Accent Pillar + KADANS + Date Pill
  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, 64, 10, 48, pal.sharp ? 0 : 4);
  ctx.fill();

  ctx.fillStyle = pal.text;
  ctx.font = '800 42px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('KADANS', PAD + 26, 104);

  const dateStr = [opts.dateLabel || workout.date || '', workout.startTime || ''].filter(Boolean).join(' · ');
  ctx.font = '700 22px "JetBrains Mono", ui-monospace, monospace';
  const dateW = ctx.measureText(dateStr).width;
  const pillW = dateW + 34;
  const pillX = W - PAD - pillW;
  ctx.fillStyle = pal.card;
  roundRect(ctx, pillX, 66, pillW, 44, pal.sharp ? 0 : 12);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();
  ctx.fillStyle = pal.sub;
  ctx.fillText(dateStr, pillX + 17, 96);

  // Masthead Divider
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, 142);
  ctx.lineTo(W - PAD, 142);
  ctx.stroke();

  // 5. Hero Workout Title + PR Badge
  const titleText = workout.name || 'Antrenman';
  const titleSize = titleText.length > 22 ? 50 : 62;
  ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;

  let maxTitleW = CW;
  if (workout.prs > 0) {
    const prLabel = `★ ${workout.prs} PR`;
    ctx.save();
    ctx.font = '800 22px "JetBrains Mono", ui-monospace, monospace';
    const prW = ctx.measureText(prLabel).width + 32;
    const prX = W - PAD - prW;
    ctx.fillStyle = pal.accentSoft;
    roundRect(ctx, prX, 178, prW, 46, pal.sharp ? 0 : 12);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = pal.accent;
    ctx.fillText(prLabel, prX + 16, 209);
    ctx.restore();
    maxTitleW = CW - prW - 20;
  }

  ctx.fillStyle = pal.text;
  ctx.font = `800 ${titleSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
  ctx.fillText(trimText(ctx, titleText, maxTitleW), PAD, 224);

  // 6. Asymmetric Editorial KPI Telemetry Strip
  const kpiY = 260;
  const kpiH = 166;
  ctx.fillStyle = pal.card;
  roundRect(ctx, PAD, kpiY, CW, kpiH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();

  // Accent left edge on KPI strip
  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, kpiY, 7, kpiH, pal.sharp ? 0 : 4);
  ctx.fill();

  const splitX = PAD + Math.round(CW * 0.52);
  // Left Hero Tonnage
  ctx.fillStyle = pal.sub;
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TOPLAM TONAJ', PAD + 34, kpiY + 46);

  const volNum = Number(opts.vol || 0).toLocaleString('tr-TR');
  ctx.fillStyle = pal.accent;
  ctx.font = '800 64px "JetBrains Mono", ui-monospace, monospace';
  const volText = `${volNum}`;
  ctx.fillText(trimText(ctx, volText, splitX - PAD - 120), PAD + 34, kpiY + 126);
  const volW = Math.min(ctx.measureText(volText).width, splitX - PAD - 120);
  ctx.fillStyle = pal.sub;
  ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('kg', PAD + 34 + volW + 12, kpiY + 122);

  // Vertical Divider
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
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
    { lbl: 'ÇALIŞMA SETİ', val: `${setsCount}` },
    { lbl: 'HAREKET', val: `${allExercises.length}` },
    cardioMin > 0
      ? { lbl: 'KARDİYO', val: `${cardioMin} dk`, accent: true }
      : { lbl: 'ORT. SET', val: `${avgSetKg} kg` },
  ];
  const rColW = (W - PAD - splitX - 36) / 2;
  miniStats.forEach((st, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const sx = splitX + 28 + col * rColW;
    const sy = kpiY + 42 + row * 70;
    ctx.fillStyle = pal.sub;
    ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(st.lbl, sx, sy);
    ctx.fillStyle = st.accent ? pal.accent : pal.text;
    ctx.font = '800 30px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(trimText(ctx, st.val, rColW - 12), sx, sy + 34);
  });

  // 7. Illuminated Anatomy Spotlight Card
  const mapY = 452;
  const mapH = 472;
  ctx.fillStyle = pal.card;
  roundRect(ctx, PAD, mapY, CW, mapH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();

  drawReticleCorners(ctx, PAD + 16, mapY + 16, CW - 32, mapH - 32, 16, pal.accent, 2);

  // Subtle floor aura inside anatomy card
  if (!pal.sharp) {
    const innerGlow = ctx.createRadialGradient(W / 2, mapY + 210, 20, W / 2, mapY + 210, 320);
    innerGlow.addColorStop(0, pal.accentSoft);
    innerGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = innerGlow;
    roundRect(ctx, PAD + 2, mapY + 2, CW - 4, mapH - 4, R);
    ctx.fill();
  }

  ctx.fillStyle = pal.sub;
  ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ÇALIŞAN KAS HARİTASI', PAD + 34, mapY + 44);

  if (opts.svgPair?.front && opts.svgPair?.back) {
    const [imgF, imgB] = await Promise.all([
      loadSvgImage(opts.svgPair.front),
      loadSvgImage(opts.svgPair.back),
    ]);
    const drawH = 342;
    const drawW = Math.round(drawH * (644 / 1340));
    const centerGap = 154;
    const startX = Math.round((W - (drawW * 2 + centerGap)) / 2);
    const startY = mapY + 44;

    if (imgF) ctx.drawImage(imgF, startX, startY, drawW, drawH);
    if (imgB) ctx.drawImage(imgB, startX + drawW + centerGap, startY, drawW, drawH);

    ctx.fillStyle = pal.sub;
    ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ÖN', startX + drawW / 2, startY + drawH + 18);
    ctx.fillText('ARKA', startX + drawW + centerGap + drawW / 2, startY + drawH + 18);
    ctx.textAlign = 'left';
  }

  // Worked Muscle Chips along bottom of Anatomy Panel
  const workedMuscles = (opts.workedMuscles || []).slice(0, 5);
  if (workedMuscles.length) {
    ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
    const chipGap = 12;
    const chips = workedMuscles.map((m) => {
      const lbl = String(m).toUpperCase();
      return { lbl, w: ctx.measureText(lbl).width + 28 };
    });
    const totalChipW = chips.reduce((s, c) => s + c.w, 0) + chipGap * (chips.length - 1);
    let cx = Math.max(PAD + 28, Math.round((W - totalChipW) / 2));
    const cy = mapY + mapH - 50;
    for (const chip of chips) {
      if (cx + chip.w > W - PAD - 20) break;
      ctx.fillStyle = pal.accentSoft;
      roundRect(ctx, cx, cy, chip.w, 32, pal.sharp ? 0 : 999);
      ctx.fill();
      ctx.fillStyle = pal.accent;
      ctx.fillText(chip.lbl, cx + 14, cy + 22);
      cx += chip.w + chipGap;
    }
  }

  // 8. ALL Exercises Ledger (Dynamic Height, Zero Truncation)
  const hasCardio = Boolean(cardioText);
  const cardioH = hasCardio ? 132 : 0;
  const cardioGap = hasCardio ? 24 : 0;
  const footerTop = 1844;
  const listY = 950;
  const listH = footerTop - 26 - cardioH - cardioGap - listY;

  ctx.fillStyle = pal.card;
  roundRect(ctx, PAD, listY, CW, listH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();

  ctx.fillStyle = pal.sub;
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('TÜM HAREKETLER', PAD + 32, listY + 42);

  const countTag = `${allExercises.length} HAREKET`;
  const countW = ctx.measureText(countTag).width;
  ctx.fillText(countTag, W - PAD - 32 - countW, listY + 42);

  // Precompute per-exercise metrics & relative volume share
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
    const statText = bestW > 0 ? `${sets.length}× · ${bestW} kg × ${bestR}` : `${sets.length}× · ${bestR} tk`;
    return { name: ex.name || 'Hareket', setsCount: sets.length, vol: exVol, statText };
  });
  const maxExVol = Math.max(1, ...exRows.map((r) => r.vol));

  const bodyTop = listY + 64;
  const bodyH = listH - 80;
  const N = exRows.length;

  if (N === 0) {
    ctx.fillStyle = pal.sub;
    ctx.font = '600 24px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText('Kayıtlı hareket yok', PAD + 32, bodyTop + 50);
  } else if (N <= 10) {
    // Full-width single-column ledger with volume bars — fits up to 10 exercises cleanly!
    const rowH = Math.min(106, Math.floor(bodyH / N));
    const compact = rowH < 72;
    const nameSize = compact ? 21 : 25;
    const statSize = compact ? 20 : 23;

    exRows.forEach((row, idx) => {
      const ry = bodyTop + idx * rowH;
      const textY = ry + (compact ? Math.round(rowH * 0.56) : Math.round(rowH * 0.44));

      if (idx > 0) {
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(PAD + 32, ry);
        ctx.lineTo(W - PAD - 32, ry);
        ctx.stroke();
      }

      // Row number index (01, 02...)
      const numStr = String(idx + 1).padStart(2, '0');
      ctx.fillStyle = pal.sub;
      ctx.font = `700 ${compact ? 17 : 19}px "JetBrains Mono", ui-monospace, monospace`;
      ctx.fillText(numStr, PAD + 32, textY);

      // Right stat text
      ctx.fillStyle = pal.accent;
      ctx.font = `700 ${statSize}px "JetBrains Mono", ui-monospace, monospace`;
      const statW = ctx.measureText(row.statText).width;
      ctx.fillText(row.statText, W - PAD - 32 - statW, textY);

      // Exercise name
      const nameX = PAD + 74;
      const maxNameW = W - PAD - 32 - statW - nameX - 20;
      ctx.fillStyle = pal.text;
      ctx.font = `700 ${nameSize}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.fillText(trimText(ctx, row.name, maxNameW), nameX, textY);

      // Subtle proportional volume bar & kg total below name (when spacious)
      if (!compact) {
        const barY = textY + 18;
        const barW = CW - 106;
        const fillW = Math.max(14, Math.round(barW * (row.vol / maxExVol)));
        ctx.fillStyle = pal.barBg;
        roundRect(ctx, nameX, barY, barW - 110, 6, pal.sharp ? 0 : 999);
        ctx.fill();
        ctx.fillStyle = pal.accent;
        roundRect(ctx, nameX, barY, Math.min(fillW, barW - 110), 6, pal.sharp ? 0 : 999);
        ctx.fill();

        if (row.vol > 0) {
          const volStr = `${Math.round(row.vol).toLocaleString('tr-TR')} kg`;
          ctx.fillStyle = pal.sub;
          ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
          const vw = ctx.measureText(volStr).width;
          ctx.fillText(volStr, W - PAD - 32 - vw, barY + 7);
        }
      }
    });
  } else {
    // 11+ exercises: clean 2-column grid so EVERY single exercise appears!
    const rowsPerCol = Math.ceil(N / 2);
    const colGap = 28;
    const colW = Math.floor((CW - 64 - colGap) / 2);
    const rowH = Math.min(72, Math.floor(bodyH / rowsPerCol));

    exRows.forEach((row, idx) => {
      const col = idx < rowsPerCol ? 0 : 1;
      const rIdx = col === 0 ? idx : idx - rowsPerCol;
      const rx = PAD + 32 + col * (colW + colGap);
      const ry = bodyTop + rIdx * rowH;
      const ty = ry + Math.round(rowH * 0.56);

      if (rIdx > 0) {
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx + colW, ry);
        ctx.stroke();
      }

      ctx.fillStyle = pal.accent;
      ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
      const sw = ctx.measureText(row.statText).width;
      ctx.fillText(row.statText, rx + colW - sw, ty);

      ctx.fillStyle = pal.text;
      ctx.font = '700 18px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(trimText(ctx, `${idx + 1}. ${row.name}`, colW - sw - 12), rx, ty);
    });
  }

  // 9. Dedicated Cardio Telemetry Strip (when logged)
  if (hasCardio) {
    const cardioY = listY + listH + cardioGap;
    ctx.fillStyle = pal.cardAlt;
    roundRect(ctx, PAD, cardioY, CW, cardioH, R);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = pal.sharp ? 2.5 : 1.8;
    ctx.stroke();

    // Thick accent left stripe
    ctx.fillStyle = pal.accent;
    roundRect(ctx, PAD, cardioY, 8, cardioH, pal.sharp ? 0 : 4);
    ctx.fill();

    // Cardio Icon Circle
    const iconCx = PAD + 58;
    const iconCy = cardioY + cardioH / 2;
    ctx.fillStyle = pal.accentSoft;
    roundRect(ctx, iconCx - 30, iconCy - 30, 60, 60, pal.sharp ? 0 : 16);
    ctx.fill();
    drawCardioIcon(ctx, iconCx, iconCy, pal.accent);

    // Cardio Title + Formatted Values
    const cType = String(workout.cardio?.type || 'Eğimli Yürüyüş').toUpperCase();
    ctx.fillStyle = pal.sub;
    ctx.font = '700 17px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`KARDİYO · ${cType}`, PAD + 112, cardioY + 46);

    ctx.fillStyle = pal.text;
    ctx.font = '800 32px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(trimText(ctx, cardioText, CW - 140), PAD + 112, cardioY + 96);
  }

  // 10. Editorial Footer
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, footerTop);
  ctx.lineTo(W - PAD, footerTop);
  ctx.stroke();

  ctx.fillStyle = pal.accent;
  roundRect(ctx, PAD, footerTop + 22, 6, 22, pal.sharp ? 0 : 3);
  ctx.fill();

  ctx.fillStyle = pal.sub;
  ctx.font = '700 19px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(`KADANS · ${(opts.themeName || 'Klasik').toUpperCase()}`, PAD + 18, footerTop + 40);

  const rightSig = '9:16 SEANS KARTI';
  const rSigW = ctx.measureText(rightSig).width;
  ctx.fillText(rightSig, W - PAD - rSigW, footerTop + 40);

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
