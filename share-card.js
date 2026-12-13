// KADANS v19 — Theme-Aware 1080x1350 Seans Kartı PNG Generator (Canvas + SVG)

const CARD_PALETTES = {
  classic:   { bg: '#050609', card: '#121319', border: 'rgba(255,255,255,0.10)', text: '#f5f5f7', sub: '#9898a6', accent: '#0a84ff', sharp: false },
  obsidiyen: { bg: '#000000', card: '#0d0f14', border: 'rgba(200,255,46,0.22)',  text: '#f5f7f0', sub: '#97a08a', accent: '#c8ff2e', sharp: false },
  monolit:   { bg: '#0a0908', card: '#161310', border: 'rgba(216,180,115,0.22)', text: '#f6f2ea', sub: '#a99e8e', accent: '#d8b473', sharp: false },
  braun:     { bg: '#111113', card: '#1b1c20', border: 'rgba(255,255,255,0.12)', text: '#f2f2f0', sub: '#9a9ca2', accent: '#ff4d00', sharp: false },
  daylight:  { bg: '#f2f3f7', card: '#ffffff', border: 'rgba(15,17,22,0.12)',    text: '#0f1116', sub: '#626776', accent: '#0057ff', sharp: false },
  kinetic:   { bg: '#050507', card: '#13141b', border: 'rgba(255,55,95,0.22)',   text: '#ffffff', sub: '#9a9aa8', accent: '#ff375f', sharp: false },
  manifesto: { bg: '#ece9e0', card: '#e2dfd5', border: '#0a0a0c',               text: '#0a0a0c', sub: '#4b4a45', accent: '#ff2600', sharp: true },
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

function drawKadansMark(ctx, x, y, size, fg, accent) {
  const s = size / 512;
  ctx.save();
  ctx.translate(x, y);
  // Pillar
  ctx.fillStyle = fg;
  roundRect(ctx, 128 * s, 114 * s, 54 * s, 284 * s, 8 * s);
  ctx.fill();
  // Upper arm
  ctx.beginPath();
  ctx.moveTo(214 * s, 250 * s);
  ctx.lineTo(326 * s, 114 * s);
  ctx.lineTo(388 * s, 114 * s);
  ctx.lineTo(274 * s, 250 * s);
  ctx.closePath();
  ctx.fill();
  // Lower leg
  ctx.beginPath();
  ctx.moveTo(214 * s, 264 * s);
  ctx.lineTo(276 * s, 264 * s);
  ctx.lineTo(388 * s, 398 * s);
  ctx.lineTo(322 * s, 398 * s);
  ctx.closePath();
  ctx.fill();
  // Cadence signal bar
  ctx.fillStyle = accent;
  roundRect(ctx, 214 * s, 238 * s, 60 * s, 36 * s, 6 * s);
  ctx.fill();
  ctx.restore();
}

function trimText(ctx, text, maxWidth) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(out + '…').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '…';
}

export async function exportSessionCardPNG(workout, opts = {}) {
  const themeId = opts.themeId || 'classic';
  const pal = CARD_PALETTES[themeId] || CARD_PALETTES.classic;
  const W = 1080;
  const H = 1350;
  const R = pal.sharp ? 0 : 24;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top accent bar
  ctx.fillStyle = pal.accent;
  ctx.fillRect(0, 0, W, 10);

  // Outer architectural frame for Manifesto
  if (pal.sharp) {
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);
  }

  // Header: Brand Mark + KADANS + Date
  drawKadansMark(ctx, 64, 58, 72, pal.text, pal.accent);
  ctx.fillStyle = pal.text;
  ctx.font = '800 36px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('KADANS', 148, 108);

  ctx.fillStyle = pal.sub;
  ctx.font = '600 26px "JetBrains Mono", ui-monospace, monospace';
  const dateStr = opts.dateLabel || workout.date || '';
  const dateW = ctx.measureText(dateStr).width;
  ctx.fillText(dateStr, W - 72 - dateW, 104);

  // Divider
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(72, 152);
  ctx.lineTo(W - 72, 152);
  ctx.stroke();

  // Workout Title
  ctx.fillStyle = pal.text;
  ctx.font = '800 54px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(trimText(ctx, workout.name || 'Antrenman', W - 144), 72, 232);

  // 3 KPI Tiles (Duration, Volume, Sets)
  const kpis = [
    { lbl: 'SÜRE', val: `${workout.durationMin || 0} dk` },
    { lbl: 'HACİM', val: `${Number(opts.vol || 0).toLocaleString('tr-TR')} kg` },
    { lbl: 'ÇALIŞMA SETİ', val: `${opts.setsCount || 0}${workout.prs > 0 ? ` · ${workout.prs} PR` : ''}` },
  ];
  const tileGap = 20;
  const tileW = (W - 144 - tileGap * 2) / 3;
  const tileY = 268;
  const tileH = 128;

  kpis.forEach((k, i) => {
    const tx = 72 + i * (tileW + tileGap);
    ctx.fillStyle = pal.card;
    roundRect(ctx, tx, tileY, tileW, tileH, R);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = pal.sharp ? 2 : 1.5;
    ctx.stroke();

    ctx.fillStyle = pal.sub;
    ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(k.lbl, tx + 24, tileY + 42);

    ctx.fillStyle = i === 1 ? pal.accent : pal.text;
    ctx.font = '800 36px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(trimText(ctx, k.val, tileW - 44), tx + 24, tileY + 96);
  });

  // Center Body Heatmap Card
  const mapY = 424;
  const mapH = 446;
  ctx.fillStyle = pal.card;
  roundRect(ctx, 72, mapY, W - 144, mapH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();

  if (opts.svgPair?.front && opts.svgPair?.back) {
    const [imgF, imgB] = await Promise.all([
      loadSvgImage(opts.svgPair.front),
      loadSvgImage(opts.svgPair.back),
    ]);
    const drawH = 382;
    const drawW = Math.round(drawH * (644 / 1340));
    const centerGap = 110;
    const startX = Math.round((W - (drawW * 2 + centerGap)) / 2);
    const startY = mapY + 22;
    if (imgF) ctx.drawImage(imgF, startX, startY, drawW, drawH);
    if (imgB) ctx.drawImage(imgB, startX + drawW + centerGap, startY, drawW, drawH);

    ctx.fillStyle = pal.sub;
    ctx.font = '700 20px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ÖN', startX + drawW / 2, mapY + mapH - 18);
    ctx.fillText('ARKA', startX + drawW + centerGap + drawW / 2, mapY + mapH - 18);
    ctx.textAlign = 'left';
  }

  // Bottom Exercises List Card
  const listY = 898;
  const listH = 356;
  ctx.fillStyle = pal.card;
  roundRect(ctx, 72, listY, W - 144, listH, R);
  ctx.fill();
  ctx.strokeStyle = pal.border;
  ctx.lineWidth = pal.sharp ? 2 : 1.5;
  ctx.stroke();

  ctx.fillStyle = pal.sub;
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText('ÖNE ÇIKAN HAREKETLER', 104, listY + 42);

  const exercises = (workout.exercises || []).slice(0, 5);
  exercises.forEach((ex, idx) => {
    const ry = listY + 94 + idx * 52;
    const workSets = (ex.sets || []).filter((s) => !s.warmup && s.done !== false);
    const sets = workSets.length ? workSets : (ex.sets || []);
    const best = sets.reduce((b, c) => ((Number(c.weight) || 0) * (1 + (Number(c.reps) || 0) / 30) > (Number(b.weight) || 0) * (1 + (Number(b.reps) || 0) / 30) ? c : b), sets[0] || { weight: 0, reps: 0 });
    const rightTxt = `${sets.length}× · ${best.weight} kg × ${best.reps}`;

    if (idx > 0) {
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(104, ry - 32);
      ctx.lineTo(W - 104, ry - 32);
      ctx.stroke();
    }

    ctx.fillStyle = pal.text;
    ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(trimText(ctx, ex.name, 560), 104, ry);

    ctx.fillStyle = pal.accent;
    ctx.font = '700 23px "JetBrains Mono", ui-monospace, monospace';
    const rw = ctx.measureText(rightTxt).width;
    ctx.fillText(rightTxt, W - 104 - rw, ry);
  });

  // Footer
  ctx.fillStyle = pal.sub;
  ctx.font = '600 20px "JetBrains Mono", ui-monospace, monospace';
  const footerLeft = `KADANS · ${(opts.themeName || 'Klasik').toUpperCase()}`;
  ctx.fillText(footerLeft, 72, H - 46);
  const footerRight = `${(workout.exercises || []).length} HAREKET`;
  const frW = ctx.measureText(footerRight).width;
  ctx.fillText(footerRight, W - 72 - frW, H - 46);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG oluşturulamadı');

  const filename = `kadans_${workout.date || 'seans'}.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: `KADANS — ${workout.name}`,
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
