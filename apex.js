// KADANS · APEX HUD UI Module (v49)
// Independent 3rd tactical/biomechanical telemetry UI layer sharing 100% of KADANS state, sync, push, audio, and modals.

import { MUSCLE_TR } from './muscles.js?v=49';

const TR_MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const MAJOR_MUSCLE_GROUPS = [
  { key: 'chest', label: 'Göğüs', primaryZone: 'chest', zones: ['chest'] },
  { key: 'back', label: 'Sırt', primaryZone: 'lats', zones: ['lats', 'mid_back', 'traps'] },
  { key: 'shoulders', label: 'Omuz', primaryZone: 'front_delts', zones: ['front_delts', 'side_delts', 'rear_delts'] },
  { key: 'legs', label: 'Bacak', primaryZone: 'quads', zones: ['quads', 'hamstrings', 'glutes'] },
  { key: 'biceps', label: 'Biceps', primaryZone: 'biceps', zones: ['biceps'] },
  { key: 'triceps', label: 'Triceps', primaryZone: 'triceps', zones: ['triceps'] },
];

// ---------------- Analytics Helpers ----------------

function computeApexReadiness(ctx) {
  const { state, computeMuscleRecoveryHours } = ctx;
  const workouts = state.workouts || [];
  if (!workouts.length) {
    return {
      score: 100,
      statusBadge: 'SİSTEM: HAZIR',
      badgeCls: 'is-cyan',
      groups: MAJOR_MUSCLE_GROUPS.map((g) => ({ ...g, minZone: g.primaryZone, pct: 100, state: 'ready', stateLbl: 'HAZIR' })),
    };
  }
  const recovery = computeMuscleRecoveryHours(workouts);
  const hoursMap = recovery.hoursMap || {};
  const groups = MAJOR_MUSCLE_GROUPS.map((g) => {
    let minH = Infinity;
    let minZone = g.primaryZone;
    for (const z of g.zones) {
      const h = hoursMap[z];
      if (typeof h === 'number' && Number.isFinite(h) && h < minH) {
        minH = h;
        minZone = z;
      }
    }
    const pct = minH === Infinity ? 100 : Math.min(100, Math.round((minH / 48) * 100));
    const st = minH <= 24 ? 'rest' : (minH <= 48 ? 'mid' : 'ready');
    const stateLbl = st === 'rest' ? 'DİNLENİYOR' : (st === 'mid' ? 'TOPARLANIYOR' : 'HAZIR');
    return { ...g, minZone, hours: minH, pct, state: st, stateLbl };
  });

  const avgScore = Math.round(groups.reduce((s, g) => s + g.pct, 0) / groups.length);
  const statusBadge = avgScore >= 82 ? 'SİSTEM: OPTİMAL' : (avgScore >= 65 ? 'DURUM: DENGELİ' : 'YÜKSEK YORGUNLUK');
  const badgeCls = avgScore >= 82 ? 'is-cyan' : (avgScore >= 65 ? 'is-amber' : 'is-red');
  return { score: avgScore, statusBadge, badgeCls, groups };
}

function computeWeeklyTonnageSeries(ctx, weekCount = 6) {
  const { state, calcVolume, calcSets, getMondayIso } = ctx;
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const curMonIso = getMondayIso(todayIso);
  const [cy, cm, cd] = curMonIso.split('-').map(Number);
  const curMon = new Date(cy, cm - 1, cd);

  const weeks = [];
  for (let i = weekCount - 1; i >= 0; i--) {
    const d = new Date(curMon);
    d.setDate(curMon.getDate() - i * 7);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    weeks.push({
      monIso: iso,
      code: `W0${weekCount - i}`,
      label: `${d.getDate()}/${d.getMonth() + 1}`,
      volume: 0,
      sets: 0,
      sessions: 0,
      latest: i === 0,
    });
  }
  const byMon = new Map(weeks.map((w) => [w.monIso, w]));
  for (const w of state.workouts || []) {
    if (!w.date) continue;
    const b = byMon.get(getMondayIso(w.date));
    if (b) {
      b.volume += calcVolume(w);
      b.sets += calcSets(w);
      b.sessions += 1;
    }
  }
  const maxVol = Math.max(2000, ...weeks.map((w) => w.volume));
  const maxSets = Math.max(15, ...weeks.map((w) => w.sets));
  const nonZero = weeks.filter((w) => w.volume > 0);
  const avgVol = nonZero.length ? Math.round(nonZero.reduce((s, w) => s + w.volume, 0) / nonZero.length) : 0;

  for (const w of weeks) {
    w.volPx = w.volume > 0 ? Math.max(8, Math.round((w.volume / maxVol) * 68)) : 4;
    w.setPx = w.sets > 0 ? Math.max(8, Math.round((w.sets / maxSets) * 68)) : 4;
  }
  const avgBottomPct = maxVol > 0 ? Math.min(88, Math.max(12, Math.round((avgVol / maxVol) * 68) + 22)) : 45;
  return { weeks, maxVol, avgVol, avgBottomPct };
}

function buildMiniAreaSparklineSVG(values) {
  const safe = values.length ? values : [0, 0, 0, 0, 0, 0];
  const max = Math.max(1, ...safe);
  const w = 150;
  const h = 44;
  const padX = 5;
  const padY = 6;
  const step = safe.length > 1 ? (w - padX * 2) / (safe.length - 1) : 0;
  const pts = safe.map((v, i) => {
    const x = padX + i * step;
    const y = h - padY - (v / max) * (h - padY * 2);
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  const lineD = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1][0]} ${h} L${pts[0][0]} ${h} Z`;
  const last = pts[pts.length - 1];
  return `
    <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="apSparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--ap-cyan)" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="var(--ap-cyan)" stop-opacity="0.02"/>
        </linearGradient>
      </defs>
      <path d="${areaD}" fill="url(#apSparkFill)" />
      <path d="${lineD}" fill="none" stroke="var(--ap-cyan)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
      <circle cx="${last[0]}" cy="${last[1]}" r="3" fill="var(--ap-red)" stroke="var(--ap-panel)" stroke-width="1.2" />
    </svg>
  `;
}

function computeStrengthBenchmarks(ctx) {
  const { state, est1RM, todayStr, toNum = (v) => Number(String(v ?? '').replace(',', '.')) || 0, normalizeSetType } = ctx;
  const byEx = new Map();
  for (const w of state.workouts || []) {
    const sessionBestByEx = new Map();
    for (const ex of w.exercises || []) {
      if (!ex?.name) continue;
      const working = (ex.sets || []).filter((s) => {
        const isWarmup = normalizeSetType ? normalizeSetType(s) === 'warmup' : Boolean(s.warmup);
        return !isWarmup && s.done !== false && toNum(s.weight) > 0 && toNum(s.reps) > 0;
      });
      if (!working.length) continue;
      let bestRm = sessionBestByEx.get(ex.name) || 0;
      for (const s of working) {
        const rm = est1RM(toNum(s.weight), toNum(s.reps));
        if (rm > bestRm) bestRm = rm;
      }
      if (bestRm > 0) sessionBestByEx.set(ex.name, bestRm);
    }
    for (const [exName, bestRm] of sessionBestByEx.entries()) {
      if (!byEx.has(exName)) byEx.set(exName, []);
      byEx.get(exName).push({ date: w.date || '', rm: Math.round(bestRm * 10) / 10 });
    }
  }

  const today = todayStr();
  const [ty, tm, td] = today.split('-').map(Number);
  const todayMs = new Date(ty, tm - 1, td).getTime();

  const items = [];
  for (const [name, rawHist] of byEx.entries()) {
    const histDesc = [...rawHist].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const latest = histDesc[0];
    const peak = histDesc.reduce((m, x) => (x.rm > m.rm ? x : m), latest);
    const prev = histDesc[1] || null;
    const delta = prev ? Math.round((latest.rm - prev.rm) * 10) / 10 : 0;
    const series = histDesc.slice(0, 6).reverse().map((x) => x.rm);
    let recency = '—';
    let isHot = false;
    if (latest.date && latest.date.length === 10) {
      const [y, m, d] = latest.date.split('-').map(Number);
      const diffD = Math.max(0, Math.round((todayMs - new Date(y, m - 1, d).getTime()) / 86400000));
      if (diffD === 0) {
        recency = 'BUGÜN ⚡';
        isHot = true;
      } else if (diffD === 1) {
        recency = 'DÜN';
        isHot = true;
      } else {
        recency = `${diffD}G ÖNCE`;
      }
    }
    items.push({
      name,
      shortName: name.replace(/\s*\([^)]*\)/g, ''),
      rm: Math.round(peak.rm),
      latestRm: Math.round(latest.rm),
      delta,
      series,
      count: histDesc.length,
      recency,
      isHot,
    });
  }

  // Prioritize exercises with high load + recent history
  items.sort((a, b) => (b.rm * (b.count >= 2 ? 1.15 : 1)) - (a.rm * (a.count >= 2 ? 1.15 : 1)));
  return items.slice(0, 5);
}

function buildBenchSparkSVG(series, isHot) {
  const vals = series.length >= 2 ? series : [series[0] || 1, series[0] || 1];
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = Math.max(1, max - min);
  const w = 58;
  const h = 22;
  const pts = vals.map((v, i) => {
    const x = 3 + (i / (vals.length - 1)) * (w - 6);
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const last = pts[pts.length - 1].split(',');
  const color = isHot ? 'var(--ap-red)' : 'var(--ap-cyan)';
  return `
    <svg class="ap-bench-spark" viewBox="0 0 ${w} ${h}" aria-hidden="true">
      <polyline points="${pts.join(' ')}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="${last[0]}" cy="${last[1]}" r="2.3" fill="${color}" />
    </svg>
  `;
}

function getRoutinePreviewPills(tpl, ctx) {
  const { getLastPerformance, getExerciseInfo } = ctx;
  return (tpl?.exercises || []).slice(0, 4).map((te) => {
    const shortName = te.name.replace(/\s*\([^)]*\)/g, '');
    const last = getLastPerformance(te.name);
    const info = getExerciseInfo(te.name);
    const w = te.targetWeight ?? last?.sets?.find?.((s) => !s.warmup)?.weight ?? last?.top?.weight ?? info.targetW1 ?? null;
    return { name: shortName, weight: w };
  });
}

function renderSegmentedWaterBarHTML(curWater, waterGoal) {
  const ratio = Math.max(0, Math.min(1, curWater / Math.max(0.5, waterGoal)));
  const filledCount = Math.round(ratio * 10);
  return `
    <div class="ap-water-segs" role="progressbar" aria-valuenow="${Math.round(ratio * 100)}" aria-valuemin="0" aria-valuemax="100" aria-label="Günlük su hedefi">
      ${Array.from({ length: 10 }, (_, i) => `<span class="ap-water-seg ${i < filledCount ? 'is-on' : ''}"></span>`).join('')}
    </div>
  `;
}

// ---------------- APEX TOP HUD HEADER ----------------

export function renderApexHeader(ctx) {
  const {
    state, esc, formatHeaderDate, SVG_SYNC, fmtDuration, calcVolume,
    hasGitHubConfig, hasAnyPending, switchTab, showToast,
    pushPendingToGitHub, pullFromGitHub, finishActiveWorkout, persistActive, cycleUiMode,
  } = ctx;

  const left = document.getElementById('headerLeft');
  const right = document.getElementById('headerRight');
  if (!left || !right) return;

  const centerBtn = document.getElementById('btnQuickStartEmpty');
  if (centerBtn) {
    centerBtn.classList.toggle('is-live', Boolean(state.active));
    centerBtn.setAttribute('aria-label', state.active ? 'Aktif antrenmana dön' : 'Serbest antrenman başlat');
    centerBtn.title = state.active ? 'Aktif antrenmana dön' : 'Serbest antrenman başlat';
  }

  if (state.tab === 'workout' && state.active) {
    const elapsed = (Date.now() - state.active.startedAt) / 1000;
    const doneVol = calcVolume(state.active);
    left.innerHTML = `
      <div class="ap-active-head-wrap">
        <span class="ap-active-head-tag">[ AKTİF SEANS ]</span>
        <input id="headerWorkoutName" class="header-inline-input" value="${esc(state.active.name)}" aria-label="Antrenman adı" title="Antrenman adını düzenle" />
      </div>
    `;
    right.innerHTML = `
      <div class="ap-active-head-right">
        <div class="ap-head-clock-box">
          <span id="liveDuration" class="ap-head-clock">${fmtDuration(elapsed)}</span>
          <span class="ap-head-vol">VOL: <span id="liveVolume">${doneVol.toLocaleString('tr-TR')} kg</span></span>
        </div>
        <button id="headerFinishBtn" class="header-finish-btn" type="button">BİTİR</button>
      </div>
    `;
    document.getElementById('headerWorkoutName')?.addEventListener('input', (e) => {
      state.active.name = e.target.value;
      persistActive();
    });
    document.getElementById('headerFinishBtn')?.addEventListener('click', finishActiveWorkout);
    return;
  }

  const tabMeta = {
    workout: { eyebrow: formatHeaderDate(), title: 'KADANS', suffix: 'APEX', isBrand: true },
    history: { eyebrow: '[ TELEMETRY // ANALYTICS ]', title: 'TELEMETRİ' },
    body: { eyebrow: '[ BIOMETRICS // GLP-1 ]', title: 'BİYOMETRİ' },
    settings: { eyebrow: '[ SYSTEM // CONFIG ]', title: 'SİSTEM' },
  }[state.tab] || { eyebrow: formatHeaderDate(), title: 'KADANS', suffix: 'APEX', isBrand: true };

  left.innerHTML = `
    <div class="ap-top-brand">
      <span class="ap-top-eyebrow">${esc(tabMeta.eyebrow)}</span>
      <h1 id="headerTitle" class="ap-top-title">
        <span>${esc(tabMeta.title)}</span>
        ${tabMeta.isBrand ? `<span class="ap-slash">//</span><span>${esc(tabMeta.suffix)}</span>` : ''}
      </h1>
    </div>
  `;

  right.innerHTML = `
    <button id="btnQuickUiSwitch" class="ui-quick-pill" type="button" title="Arayüz değiştir" aria-label="Apex HUD arayüz, değiştirmek için dokun">
      <span class="ui-quick-dot" aria-hidden="true"></span>
      <span>APEX</span>
    </button>
    <button id="syncBtn" class="icon-status-btn ${state.syncStatus}" type="button" aria-label="Senkronize et">
      <span id="syncDot" class="status-dot" aria-hidden="true"></span>
      ${SVG_SYNC}
    </button>
  `;

  document.getElementById('btnQuickUiSwitch')?.addEventListener('click', () => {
    cycleUiMode();
  });

  document.getElementById('syncBtn')?.addEventListener('click', () => {
    if (!hasGitHubConfig()) {
      switchTab('settings');
      showToast('Ayarlardan GitHub bağlantısını kur');
      return;
    }
    if (hasAnyPending()) pushPendingToGitHub(false);
    else pullFromGitHub(false);
  });
}

// ---------------- TAB 1: APEX DASHBOARD & ACTIVE HUD ----------------

export function renderApexWorkoutTab(ctx) {
  const el = document.getElementById('tab-workout');
  if (!el) return;
  if (!ctx.state.active) {
    renderApexHome(el, ctx);
  } else {
    renderApexActiveCockpit(el, ctx);
  }
}

function renderApexHome(el, ctx) {
  const {
    state, esc, ICONS,
    getCurrentWeekDays, computeWeeklyStreak, getActiveHomeTip, isTipFav, toggleTipFav, pickRandomTip,
    getTemplateAnatomy, getTemplateLastDoneLabel, getTemplateMuscleDots, renderMiniMusclePreviewSVG,
    startWorkoutFromTemplate, openCalendarModal, openTipsModal, openRoutineModal,
    switchTab, saveTodayMeasurement, todayStr, triggerHaptic, playTapPop, renderWorkoutTab,
  } = ctx;

  const templates = state.catalog?.templates || [];
  const allWorkouts = state.workouts || [];
  const weekDays = getCurrentWeekDays();
  const weekCount = weekDays.filter((d) => d.trained).length;
  const weeklyStreak = computeWeeklyStreak(allWorkouts, 3);
  const tip = state.config.showTips !== false ? getActiveHomeTip() : null;
  const tipFav = tip ? isTipFav(tip.id) : false;

  const readiness = computeApexReadiness(ctx);
  const levelNum = Math.max(1, Math.floor(allWorkouts.length / 20) + 1);
  const levelCode = String(levelNum).padStart(2, '0');

  // Dual arc gauge math (r=27, circumference ≈ 169.6)
  const gCirc = 2 * Math.PI * 27;
  const readyArc = gCirc * (readiness.score / 100);
  const fatigueArc = Math.max(0, gCirc - readyArc - 6);

  // Weekly tonnage mini sparkline
  const tonSeries = computeWeeklyTonnageSeries(ctx, 6);
  const curWk = tonSeries.weeks[tonSeries.weeks.length - 1] || { volume: 0 };
  const prevWk = tonSeries.weeks[tonSeries.weeks.length - 2] || { volume: 0 };
  const tonDelta = prevWk.volume > 0 ? Math.round(((curWk.volume - prevWk.volume) / prevWk.volume) * 100) : null;

  // GLP-1 Daily Fuel
  const defProf = ctx.DEFAULT_MEASUREMENT_PROFILE || { targetWeightKg: null, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 };
  const mData = state.measurements || { profile: { ...defProf }, entries: [] };
  const today = todayStr();
  const todayEntry = (mData.entries || []).find((e) => e.date === today) || {};
  const curProtein = Number(todayEntry.proteinG) || 0;
  const curWater = Number(todayEntry.waterL) || 0;
  const proteinGoal = Number(mData.profile?.proteinGoalG) || defProf.proteinGoalG;
  const waterGoal = Number(mData.profile?.waterGoalL) || defProf.waterGoalL;
  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));

  const featured = templates[0] || null;
  const others = templates.slice(1);
  const heroMeta = featured ? getTemplateAnatomy(featured) : null;
  const previewPills = featured ? getRoutinePreviewPills(featured, ctx) : [];
  const extraCount = featured ? Math.max(0, (featured.exercises || []).length - previewPills.length) : 0;
  const isLightTheme = state.config.theme === 'daylight' || state.config.theme === 'manifesto';

  const heroFocusLabels = heroMeta
    ? [...heroMeta.primary, ...heroMeta.secondary]
        .slice(0, 3)
        .map((z) => (MUSCLE_TR[z] || z).toLocaleUpperCase('tr-TR'))
        .join(' // ')
    : '';

  // Pick 3 most informative muscle statuses (fatigued first, then ready)
  const topStatuses = [...readiness.groups]
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 3);

  el.innerHTML = `
    <div class="ap-stack">
      <!-- 1. Operator Telemetry Header Strip -->
      <button class="ap-operator-strip" id="btnApexOpenCalendar" type="button" aria-label="Antrenman takvimini aç">
        <span class="ap-op-left">
          <span class="ap-op-avatar" aria-hidden="true">
            <span class="ap-op-mark">K</span>
            <span class="ap-op-lvl">LV.${levelCode}</span>
          </span>
          <span class="ap-op-meta">
            <span class="ap-op-sub" style="display:block;">OPERATÖR // ${allWorkouts.length} SEANS</span>
            <span class="ap-op-name" style="display:block;">BU HAFTA ${weekCount} / 3</span>
          </span>
        </span>
        <span class="ap-op-right">
          ${weeklyStreak >= 1 ? `<span class="ap-op-streak">${ICONS.flame}<span>${weeklyStreak} HF SERİ</span></span>` : ''}
          <span class="ap-bracket ${readiness.badgeCls}">${esc(readiness.statusBadge)}</span>
        </span>
      </button>

      <!-- 2. 01 // Today's Protocol Hero Card -->
      ${featured ? `
        <div class="ap-card is-hud is-accent">
          <span class="ap-hatch-bar" aria-hidden="true"></span>
          <div class="ap-kicker">
            <span class="ap-kicker-num">01 //</span>
            <span>${esc((featured.tag || 'SIRADAKİ PROTOKOL').toLocaleUpperCase('tr-TR'))}</span>
          </div>
          <div class="ap-hero-top">
            <div class="ap-hero-main">
              <h2 class="ap-hero-title">${esc(featured.name)}</h2>
              <div class="ap-hero-specs">
                <span class="ap-bracket">[ ~${heroMeta.estMin} DK ]</span>
                <span class="ap-bracket">[ ${(featured.exercises || []).length} HAREKET ]</span>
                <span class="ap-bracket is-cyan">[ ${heroMeta.totalSets} SET ]</span>
              </div>
              ${heroFocusLabels ? `
                <div class="ap-hero-focus-lbl">KAS ODAĞI</div>
                <div class="ap-hero-focus-val">${esc(heroFocusLabels)}</div>
              ` : ''}
            </div>
            <div class="ap-hero-anatomy" aria-hidden="true">
              ${renderMiniMusclePreviewSVG(heroMeta.primary, heroMeta.secondary, { bare: true, darkSurface: !isLightTheme })}
            </div>
          </div>

          ${previewPills.length ? `
            <div class="ap-hero-weights">
              ${previewPills.map((p) => `
                <span class="ap-w-chip">
                  <span>${esc(p.name)}</span>
                  ${p.weight ? `<strong>${esc(p.weight)} kg</strong>` : ''}
                </span>
              `).join('')}
              ${extraCount > 0 ? `<span class="ap-w-chip">+${extraCount}</span>` : ''}
            </div>
          ` : ''}

          <button class="ap-cta-btn" type="button" data-start-template="${esc(featured.id)}">
            <span>SEANSI BAŞLAT</span>
            <span class="ap-cta-arrows" aria-hidden="true">▶▶</span>
          </button>
        </div>
      ` : `
        <div class="ap-card is-hud is-accent">
          <span class="ap-hatch-bar" aria-hidden="true"></span>
          <div class="ap-kicker"><span class="ap-kicker-num">01 //</span><span>KURULUM</span></div>
          <h2 class="ap-hero-title">İLK PROTOKOLÜNÜ OLUŞTUR</h2>
          <p class="caption" style="margin:0 0 12px;">KADANS tamamen çevrimdışı çalışır. İlk rutinini kurabilir veya serbest başlayabilirsin.</p>
          <button class="ap-cta-btn" id="btnCreateFirstRoutine" type="button">
            <span>İLK RUTİNİ OLUŞTUR</span>
            <span class="ap-cta-arrows">+</span>
          </button>
          <div class="ap-quick-fuel-actions" style="margin-top:8px;">
            <button class="ap-tac-btn" id="btnStartEmptyHero" type="button"><span>SERBEST SEANS</span><span>→</span></button>
            <button class="ap-tac-btn is-cyan" id="btnGoSync" type="button"><span>GITHUB BAĞLA</span><span>→</span></button>
          </div>
        </div>
      `}

      <!-- 3. Dual Telemetry Grid: Biomechanic Load + Weekly Tonnage -->
      <div class="ap-dual-grid">
        <button class="ap-card is-hud ap-tile-btn" id="btnGoTelemetry" type="button" aria-label="Biyomekanik yük detayını aç">
          <span class="ap-tile-title">BİYOMEKANİK YÜK</span>
          <span class="ap-gauge-row">
            <span class="ap-gauge-wrap" aria-hidden="true">
              <svg viewBox="0 0 68 68">
                <circle cx="34" cy="34" r="27" fill="none" stroke="var(--ap-panel-2)" stroke-width="6" />
                <circle cx="34" cy="34" r="27" fill="none" stroke="var(--ap-cyan)" stroke-width="6"
                  stroke-dasharray="${readyArc.toFixed(1)} ${gCirc.toFixed(1)}"
                  transform="rotate(-90 34 34)" stroke-linecap="butt" />
                ${fatigueArc > 4 ? `
                  <circle cx="34" cy="34" r="27" fill="none" stroke="var(--ap-red)" stroke-width="6"
                    stroke-dasharray="${fatigueArc.toFixed(1)} ${gCirc.toFixed(1)}"
                    stroke-dashoffset="${(-(readyArc + 3)).toFixed(1)}"
                    transform="rotate(-90 34 34)" stroke-linecap="butt" />
                ` : ''}
              </svg>
              <span class="ap-gauge-center">
                <span class="ap-gauge-pct">%${readiness.score}</span>
                <span class="ap-gauge-lbl">HAZIRLIK</span>
              </span>
            </span>
            <span class="ap-status-list">
              ${topStatuses.map((g) => `
                <span class="ap-status-item">
                  <span class="ap-status-k">${esc(g.label.toLocaleUpperCase('tr-TR'))}:</span>
                  <span class="ap-status-v is-${g.state}">${esc(g.stateLbl)}</span>
                </span>
              `).join('')}
            </span>
          </span>
        </button>

        <button class="ap-card is-hud ap-tile-btn" id="btnGoTonnage" type="button" aria-label="Haftalık tonaj detayını aç">
          <span class="ap-tile-title">HAFTALIK TONAJ</span>
          <span style="display:block;">
            <span class="ap-ton-big" style="display:block;">${curWk.volume.toLocaleString('tr-TR')} kg</span>
            ${tonDelta != null ? `<span class="ap-ton-delta ${tonDelta < 0 ? 'is-down' : ''}">[${tonDelta >= 0 ? '▲ +' : '▼ '}${tonDelta}%]</span>` : '<span class="ap-ton-delta">[AKTİF HAFTA]</span>'}
          </span>
          <span class="ap-spark-box">
            ${buildMiniAreaSparklineSVG(tonSeries.weeks.map((w) => w.volume))}
          </span>
          <span class="ap-tile-foot">6 HAFTALIK TREND</span>
        </button>
      </div>

      <!-- 4. Weekly 7-Day Cadence Strip -->
      <div class="ap-card" style="padding:10px 12px;">
        <div class="ap-card-head" style="margin-bottom:4px;">
          <span class="ap-kicker"><span class="ap-kicker-num">//</span><span>7 GÜNLÜK KADANS</span></span>
          <span class="ap-bracket ${weekCount >= 3 ? 'is-cyan' : ''}">[ ${weekCount} / 3 HEDEF ]</span>
        </div>
        <div class="ap-cadence-strip">
          ${weekDays.map((d) => `
            <div class="ap-cad-cell ${d.trained ? 'is-trained' : ''} ${d.isToday ? 'is-today' : ''}">
              <span class="ap-cad-box"></span>
              <span class="ap-cad-lbl">${esc(d.label)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 5. GLP-1 Macro & Segmented Cyan Hydration Module -->
      <div class="ap-card is-hud">
        <span class="ap-hatch-bar" aria-hidden="true"></span>
        <div class="ap-card-head">
          <span class="ap-kicker">${ICONS.flame}<span>MAKRO & HİDRASYON</span></span>
          <span class="ap-bracket">[ HEDEF ${esc(proteinGoal)}G ]</span>
        </div>
        <div class="ap-macro-bar-wrap">
          <div class="ap-macro-track">
            <div class="ap-macro-fill" style="width:${proteinPct}%;"></div>
          </div>
          <div class="ap-macro-nums">
            <span><strong>${curProtein}g</strong> PROTEİN / ${esc(proteinGoal)}g</span>
            <span style="color:${proteinPct >= 100 ? 'var(--ap-cyan)' : 'var(--ap-red)'}; font-weight:800;">%${proteinPct}</span>
          </div>
        </div>
        <div class="ap-water-row">
          <span class="ap-water-val">${curWater.toFixed(1)}L <span>/ ${esc(waterGoal)}L</span></span>
          ${renderSegmentedWaterBarHTML(curWater, waterGoal)}
        </div>
        <div class="ap-quick-fuel-actions">
          <button class="ap-tac-btn is-red" id="btnHomeQuickProtein" type="button"><span>PROTEİN</span><span>+30G</span></button>
          <button class="ap-tac-btn is-cyan" id="btnHomeQuickWater" type="button"><span>SU</span><span>+0.5L</span></button>
        </div>
      </div>

      <!-- 6. 02 // Protocol Rotation Deck (Screenshot 1) -->
      ${(others.length > 0 || featured) ? `
        <div class="ap-section-bar">
          <span class="ap-section-title"><span class="ap-section-tri">▼</span><span>PROTOKOL ROTASYONU</span></span>
          <button id="btnOpenRoutineManager" class="ap-link-btn" type="button">[ DÜZENLE ]</button>
        </div>
        <div class="ap-proto-list">
          ${others.map((t, idx) => {
            const lastLbl = getTemplateLastDoneLabel(t);
            const dotsHtml = getTemplateMuscleDots ? getTemplateMuscleDots(t) : '';
            const numCode = String(idx + 2).padStart(2, '0');
            return `
              <button class="ap-proto-card" type="button" data-start-template="${esc(t.id)}">
                <span class="ap-proto-main">
                  <span class="ap-proto-title">
                    <span class="ap-proto-num">${numCode} //</span>
                    <span>${esc(t.name)}</span>
                  </span>
                  <span class="ap-proto-meta" style="display:block;">${(t.exercises || []).length} hareket${lastLbl ? ` · ${esc(lastLbl)}` : ''}</span>
                </span>
                <span class="ap-proto-right">
                  <span class="ap-bracket">${esc((t.tag || 'PLAN').toLocaleUpperCase('tr-TR'))}</span>
                  <span class="at-dot-strip">${dotsHtml}</span>
                </span>
              </button>
            `;
          }).join('')}
          <button class="ap-proto-card is-free" id="btnStartEmpty" type="button">
            <span class="ap-proto-main">
              <span class="ap-proto-title">
                <span class="ap-proto-num" style="color:var(--ap-cyan);">+ //</span>
                <span>SERBEST PROTOKOL</span>
              </span>
              <span class="ap-proto-meta" style="display:block;">Boş şablonla anında başla</span>
            </span>
            <span class="ap-bracket is-cyan">[ BAŞLAT ]</span>
          </button>
        </div>
      ` : ''}

      <!-- 7. Coach Intel Card -->
      ${tip ? `
        <div class="ap-card">
          <div class="ap-card-head" style="margin-bottom:6px;">
            <span class="ap-kicker">${ICONS.spark}<span>INTEL // ${esc((tip.cat || 'PÜF NOKTASI').toLocaleUpperCase('tr-TR'))}</span></span>
            <div class="at-insight-actions">
              <button class="at-mini-ico-btn ${tipFav ? 'is-fav' : ''}" id="btnFavHomeTip" type="button" aria-pressed="${tipFav}" aria-label="${tipFav ? 'Favoriden çıkar' : 'Favoriye ekle'}">${tipFav ? ICONS.starFilled : ICONS.star}</button>
              <button class="at-mini-ico-btn" id="btnNextHomeTip" type="button" aria-label="Sonraki püf noktası">${ICONS.refresh}</button>
            </div>
          </div>
          <button id="btnOpenTipsModal" class="at-insight-trigger" type="button">
            <span class="at-insight-title" style="display:block;">${esc(tip.title)}</span>
            <span class="at-insight-text" style="display:block;">${esc(tip.text)}</span>
          </button>
        </div>
      ` : ''}
    </div>
  `;

  el.querySelector('#btnApexOpenCalendar')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    openCalendarModal();
  });
  el.querySelector('#btnGoTelemetry')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    state.historyChartMode = 'muscles';
    state.historyMuscleMode = 'recovery';
    switchTab('history');
  });
  el.querySelector('#btnGoTonnage')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    switchTab('history');
  });
  el.querySelector('#btnCreateFirstRoutine')?.addEventListener('click', () => openRoutineModal('__new__'));
  el.querySelector('#btnStartEmptyHero')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
  el.querySelector('#btnGoSync')?.addEventListener('click', () => switchTab('settings'));
  el.querySelector('#btnHomeQuickProtein')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ proteinG: curProtein + 30 }, null, { toastLabel: '+30 g protein eklendi' });
  });
  el.querySelector('#btnHomeQuickWater')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ waterL: Math.round((curWater + 0.5) * 100) / 100 }, null, { toastLabel: '+0.5 L su eklendi' });
  });
  el.querySelector('#btnOpenRoutineManager')?.addEventListener('click', () => {
    triggerHaptic('light');
    openRoutineModal();
  });
  el.querySelectorAll('[data-start-template]').forEach((btn) => {
    btn.addEventListener('click', () => startWorkoutFromTemplate(btn.dataset.startTemplate));
  });
  el.querySelector('#btnStartEmpty')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
  el.querySelector('#btnOpenTipsModal')?.addEventListener('click', () => {
    triggerHaptic('light');
    openTipsModal(null, tip?.id ?? null);
  });
  el.querySelector('#btnFavHomeTip')?.addEventListener('click', () => {
    if (!tip) return;
    triggerHaptic('light');
    playTapPop();
    toggleTipFav(tip.id);
    renderWorkoutTab();
  });
  el.querySelector('#btnNextHomeTip')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    const next = pickRandomTip({ excludeId: state.activeTipId });
    if (next) state.activeTipId = next.id;
    renderWorkoutTab();
  });
}

// ---------------- ACTIVE WORKOUT: APEX HUD COCKPIT (Screenshot 3 + 2A) ----------------

function renderApexExerciseCardHTML(ex, exIdx, ctx, { showNudgeBar = false, showStageNav = false } = {}) {
  const {
    state, esc, ICONS, SVG_CHECK, SVG_X, SVG_CHEV, toNum, est1RM,
    getExerciseInfo, getLastPerformance, getProgressiveOverloadCoach,
    getExerciseSetupNote, getLivePeakPR, renderMiniMusclePreviewSVG,
    getSetBadgeDisplay, getExercisePeakRecovery, renderExerciseRpeBarHTML,
  } = ctx;

  const exercises = state.active.exercises || [];
  const workTotal = ex.sets.filter((s) => !s.warmup).length;
  const workDone = ex.sets.filter((s) => s.done && !s.warmup);
  const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
  const hasPR = ex.sets.some((s) => s.done && s.pr);
  const prevEx = exIdx > 0 ? exercises[exIdx - 1] : null;
  const nextEx = exIdx < exercises.length - 1 ? exercises[exIdx + 1] : null;
  const ssId = ex.supersetId || null;
  const ssLinkedPrev = Boolean(ssId && prevEx?.supersetId === ssId);
  const ssLinkedNext = Boolean(ssId && nextEx?.supersetId === ssId);
  const inSuperset = ssLinkedPrev || ssLinkedNext;
  const ssCls = `${inSuperset ? 'is-superset' : ''}${ssLinkedNext ? ' ss-top' : ''}${ssLinkedPrev ? ' ss-bottom' : ''}`;

  if (!showStageNav && ex.collapsed) {
    const topW = workDone.reduce((m, s) => Math.max(m, toNum(s.weight)), 0);
    const dotCls = allDone ? '' : (workDone.length > 0 ? 'is-partial' : 'is-pending');
    const setLabel = allDone
      ? `${workDone.length} SET${topW ? ` · ${topW} KG` : ''}`
      : `${workDone.length}/${workTotal} SET${topW ? ` · ${topW} KG` : ''}`;
    return `
      <button class="ex-collapsed ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}" type="button" data-toggle-collapse="${exIdx}">
        <span style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
          <span class="ex-done-dot ${dotCls}">${allDone ? SVG_CHECK : ''}</span>
          ${inSuperset ? '<span class="ss-mini-badge">SS</span>' : ''}
          <span style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(ex.name)}</span>
          ${hasPR ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
        </span>
        <span class="row-right mono" style="font-size:12px;">${setLabel} ${SVG_CHEV}</span>
      </button>
    `;
  }

  const info = getExerciseInfo(ex.name);
  const last = getLastPerformance(ex.name);
  const activeTpl = (state.catalog?.templates || []).find((t) => t.id === state.active?.templateId);
  const tplEx = (activeTpl?.exercises || []).find((te) => te.name === ex.name);
  const coach = getProgressiveOverloadCoach(ex.name, ex.targetReps, ex.targetWeight ?? tplEx?.targetWeight);
  const setupNote = getExerciseSetupNote(ex.name);
  const noteKey = ex._uid || `${exIdx}:${ex.name}`;
  const isEditingNote = state.editingNoteEx === noteKey;
  const livePR = getLivePeakPR(ex.name, info);
  const peakRec = getExercisePeakRecovery ? getExercisePeakRecovery(ex, info, last) : null;
  const isLightTheme = state.config.theme === 'daylight' || state.config.theme === 'manifesto';

  // Compute live est 1RM from completed sets of current session or last/PR
  let bestSessionRm = 0;
  for (const s of ex.sets) {
    if (s.warmup || !s.done) continue;
    const w = toNum(s.weight);
    const r = toNum(s.reps);
    if (w > 0 && r > 0) bestSessionRm = Math.max(bestSessionRm, est1RM(w, r));
  }
  const refRm = bestSessionRm > 0
    ? Math.round(bestSessionRm)
    : (last?.top ? Math.round(est1RM(last.top.weight, last.top.reps)) : (livePR ? Math.round(est1RM(livePR.weight, livePR.reps)) : 0));

  const primaryLabels = (info.primary || []).map((z) => (MUSCLE_TR[z] || z).toLocaleUpperCase('tr-TR')).join(', ');
  const secondaryLabels = (info.secondary || []).map((z) => (MUSCLE_TR[z] || z).toLocaleUpperCase('tr-TR')).join(', ');

  const firstUndoneIdx = ex.sets.findIndex((x) => !x.done);
  const targetNudgeIdx = firstUndoneIdx >= 0 ? firstUndoneIdx : ex.sets.length - 1;
  const nudgeStep = info.equipment === 'Dumbbell' ? 1 : 2.5;

  const hasWarmup = ex.sets.some((s) => s.warmup);
  const hasAnyDone = ex.sets.some((s) => !s.warmup && s.done);
  const exNumStr = `${String(exIdx + 1).padStart(2, '0')}/${String(exercises.length).padStart(2, '0')}`;
  const EQUIP_TR = { Machine: 'MAKİNE', Cable: 'KABLO', Dumbbell: 'DAMBIL', Barbell: 'BAR', 'EZ-Bar': 'EZ-BAR', 'Plate Loaded': 'PLAKA', Band: 'BANT' };
  const equipLbl = EQUIP_TR[info.equipment] || (info.equipment ? info.equipment.toLocaleUpperCase('tr-TR') : 'LOAD');

  let workNum = 0;
  const rows = ex.sets.map((s, setIdx) => {
    const isWarm = Boolean(s.warmup || s.setType === 'warmup');
    const isDrop = !isWarm && s.setType === 'drop';
    if (!isWarm && !isDrop) workNum++;
    const badge = getSetBadgeDisplay
      ? getSetBadgeDisplay(s, workNum, true)
      : { type: isWarm ? 'warmup' : 'normal', cls: isWarm ? 'warmup' : '', code: isWarm ? 'W' : String(workNum).padStart(2, '0'), label: isWarm ? 'ısınma seti' : `Set ${workNum}` };
    const prevSet = (!isWarm && badge.type !== 'drop') ? last?.sets?.[workNum - 1] : null;
    const prevTxt = isWarm ? 'ISINMA' : (badge.type === 'drop' ? 'DROP' : (prevSet ? `${prevSet.weight}×${prevSet.reps}` : '—'));
    const isNext = setIdx === firstUndoneIdx;
    const isJustChecked = Boolean(s.done && state.justCheckedSetKey === `${ex._uid || exIdx}:${setIdx}`);
    return `
      <div class="set-swipe-wrap" data-swipe-set="${exIdx}:${setIdx}">
        <button class="set-swipe-del" type="button" tabindex="-1" aria-hidden="true" data-del-set-row="${exIdx}:${setIdx}">Sil</button>
        <div class="set-row ${s.done ? 'done' : ''} ${isNext ? 'is-next' : ''}">
          <button class="set-idx ${badge.cls}" type="button" data-toggle-warmup="${exIdx}:${setIdx}" aria-label="${esc(badge.label)}" title="Dokunarak set tipini değiştir (Normal · W Isınma · D Drop · F Tükeniş)">${badge.code}</button>
          <button class="prev-btn" type="button" data-copy-prev="${exIdx}:${setIdx}:${esc(prevSet ? prevSet.weight : '')}:${esc(prevSet ? prevSet.reps : '')}" aria-label="Set ${workNum || 'W'} önceki değer: ${esc(prevTxt)}">
            ${esc(prevTxt)}${s.done && s.pr ? `<span class="pr-pill${isJustChecked ? ' is-new' : ''}">PR</span>` : ''}
          </button>
          <input class="set-input" type="text" inputmode="decimal" autocomplete="off" placeholder="0" aria-label="${esc(badge.label)} ağırlık (kg)" value="${esc(s.weight ?? '')}" data-set-field="${exIdx}:${setIdx}:weight" />
          <input class="set-input" type="text" inputmode="numeric" autocomplete="off" placeholder="0" aria-label="${esc(badge.label)} tekrar" value="${esc(s.reps ?? '')}" data-set-field="${exIdx}:${setIdx}:reps" />
          <button class="set-check ${s.done ? 'checked' : ''} ${isJustChecked ? 'just-checked' : ''}" type="button" data-toggle-done="${exIdx}:${setIdx}" aria-pressed="${Boolean(s.done)}" aria-label="Set ${s.done ? 'tamamlandı, geri al' : 'tamamla'}">${SVG_CHECK}</button>
          <button class="set-del-btn" type="button" data-del-set-row="${exIdx}:${setIdx}" aria-label="Seti kaldır" title="Seti kaldır">${SVG_X}</button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="ap-card is-hud ap-ex-card ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}">
      <span class="ap-hatch-bar" aria-hidden="true"></span>
      ${inSuperset ? `<div class="ss-banner-row"><span class="ss-mini-badge">SÜPER SET</span><span class="caption">${ssLinkedNext ? 'Sonraki hareketle bağlı' : 'Önceki hareketle bağlı'}</span></div>` : ''}

      <div class="ap-ex-top-meta">
        <span class="ap-bracket ap-ex-badge">[ ${exNumStr} · ${esc(equipLbl)}${peakRec ? ` · %${peakRec.roundedPct} ZİRVE` : ''} ]</span>
        <div class="ex-head-actions">
          ${!showStageNav ? `<button class="icon-quiet-btn" type="button" data-toggle-collapse="${exIdx}" title="Kartı daralt" aria-label="Kartı daralt">${ICONS.arrowUp}</button>` : ''}
          <button class="icon-quiet-btn" type="button" data-swap-ex="${exIdx}" title="Alternatif hareketle değiştir" aria-label="Alternatif hareketle değiştir">${ICONS.swap}</button>
          <button class="icon-quiet-btn ${setupNote || isEditingNote ? 'is-note-active' : ''}" type="button" data-edit-ex-note="${exIdx}" aria-expanded="${Boolean(isEditingNote)}" title="Makine ayar notu" aria-label="Makine ayar notu">${ICONS.sliders}</button>
          ${(nextEx || inSuperset) ? `
            <button class="icon-quiet-btn ${inSuperset ? 'is-ss-active' : ''}" type="button" data-toggle-superset="${exIdx}" aria-pressed="${Boolean(inSuperset)}" title="${inSuperset ? 'Süper seti ayır' : 'Alttaki hareketle süper set yap'}" aria-label="${inSuperset ? 'Süper seti ayır' : 'Alttaki hareketle süper set yap'}">${ICONS.link}</button>
          ` : ''}
          <button class="icon-quiet-btn" type="button" data-remove-ex="${exIdx}" aria-label="Hareketi kaldır">${SVG_X}</button>
        </div>
      </div>

      <button class="ap-ex-title-btn" type="button" data-open-progress="${esc(ex.name)}">
        <span class="ap-ex-title">${esc(ex.name)}</span>
      </button>
      <div class="ap-ex-muscle-sub">
        ANA: <strong>${esc(primaryLabels || 'GENEL')}</strong>${secondaryLabels ? ` // YARDIMCI: ${esc(secondaryLabels)}` : ''}
      </div>

      <!-- 2A: Compact Technical Anatomical Viewport + 4 Telemetry Chips -->
      <div class="ap-anatomy-deck">
        <button class="ap-anatomy-viewport" type="button" data-open-progress="${esc(ex.name)}" aria-label="${esc(ex.name)} anatomik kas haritası ve istatistikler">
          ${renderMiniMusclePreviewSVG(info.primary || [], info.secondary || [], { bare: true, darkSurface: !isLightTheme })}
        </button>
        <div class="ap-telemetry-chips">
          <div class="ap-t-chip">
            <span class="ap-t-chip-k">EN İYİ PR</span>
            <span class="ap-t-chip-v is-red">${livePR ? `${esc(livePR.weight)}×${esc(livePR.reps)}` : '—'}</span>
          </div>
          <div class="ap-t-chip">
            <span class="ap-t-chip-k">1RM · ZİRVE</span>
            <span class="ap-t-chip-v is-cyan">${refRm > 0 ? `${refRm} kg${peakRec ? ` (%${peakRec.roundedPct})` : ''}` : '—'}</span>
          </div>
          <div class="ap-t-chip">
            <span class="ap-t-chip-k">SON SEANS</span>
            <span class="ap-t-chip-v">${last?.top ? `${esc(last.top.weight)}×${esc(last.top.reps)}` : 'İLK'}</span>
          </div>
          <div class="ap-t-chip">
            <span class="ap-t-chip-k">HEDEF</span>
            <span class="ap-t-chip-v">${coach ? `${esc(coach.suggestedWeight)} kg` : (info.targetW1 ? `${esc(info.targetW1)} kg` : `${workDone.length}/${workTotal} SET`)}</span>
          </div>
        </div>
      </div>

      ${isEditingNote ? `
        <div class="ex-note-editor">
          <input class="ex-note-input" data-ex-note-input="${esc(ex.name)}" type="text" maxlength="90" placeholder="Örn: Koltuk 4 · Ped 3 · Tutuş orta" value="${esc(setupNote)}" autocomplete="off" />
          <button class="btn btn-tinted btn-sm" type="button" data-save-ex-note="${esc(ex.name)}">Kaydet</button>
        </div>
      ` : (setupNote ? `
        <button class="ex-setup-note" type="button" data-edit-ex-note="${exIdx}" title="Makine ayar notunu düzenle">
          ${ICONS.sliders}
          <span>${esc(setupNote)}</span>
        </button>
      ` : '')}

      ${coach ? `
        <button class="ex-coach-btn ${coach.mode === 'up' ? 'is-up' : ''}" type="button" data-apply-coach="${exIdx}:${coach.suggestedWeight}" title="Önerilen ağırlığı uygula">
          <span class="coach-arrow">${coach.mode === 'up' ? '↗' : '→'}</span>
          <span>KOÇ: ${esc(coach.text)}</span>
        </button>
      ` : ''}

      ${showNudgeBar && targetNudgeIdx >= 0 ? (() => {
        const targetSet = ex.sets[targetNudgeIdx];
        let targetLbl = 'SON';
        if (targetSet?.warmup) {
          targetLbl = 'ISINMA';
        } else {
          let wIdx = 0;
          for (let k = 0; k <= targetNudgeIdx; k++) {
            if (!ex.sets[k]?.warmup) wIdx++;
          }
          targetLbl = `SET ${String(wIdx).padStart(2, '0')}`;
        }
        return `
          <div class="ap-nudge-bar">
            <span class="ap-nudge-lbl">HIZLI LOAD · ${targetLbl}</span>
            <div class="ap-nudge-btns">
              <button class="ap-nudge-btn" type="button" data-nudge-weight="${exIdx}:${targetNudgeIdx}:${-nudgeStep}">−${nudgeStep}</button>
              <button class="ap-nudge-btn" type="button" data-nudge-weight="${exIdx}:${targetNudgeIdx}:${nudgeStep}">+${nudgeStep}</button>
              <button class="ap-nudge-btn" type="button" data-nudge-weight="${exIdx}:${targetNudgeIdx}:${nudgeStep * 2}">+${nudgeStep * 2}</button>
            </div>
          </div>
        `;
      })() : ''}

      <div class="set-head">
        <span>SET</span>
        <span>ÖNCEKİ</span>
        <span>LOAD</span>
        <span>REPS</span>
        <span></span>
        <span></span>
      </div>
      ${rows}

      ${renderExerciseRpeBarHTML ? renderExerciseRpeBarHTML(ex, exIdx) : ''}

      <div class="ex-add-row">
        <button class="btn btn-tinted btn-sm" style="flex:1;" type="button" data-add-set="${exIdx}">+ SET</button>
        <button class="btn btn-tinted btn-sm" type="button" data-add-drop="${exIdx}" title="Ağırlığı ~%20 düşürerek Drop Set (D) ekle">+ DROP</button>
        <button class="btn btn-tinted btn-sm" type="button" data-add-warmup="${exIdx}" ${hasWarmup || hasAnyDone ? 'disabled' : ''} title="${hasWarmup ? 'Isınma seti zaten var' : 'Isınma seti ekle'}">+ ISINMA</button>
        ${(!showStageNav && allDone) ? `<button class="btn btn-sm btn-close-ex" type="button" data-toggle-collapse="${exIdx}">✓ KAPAT</button>` : ''}
      </div>

      ${showStageNav ? `
        <div class="ap-stage-actions">
          ${firstUndoneIdx >= 0 ? `
            <button class="ap-cta-btn" type="button" data-apex-log-active="${exIdx}:${firstUndoneIdx}">
              <span>SETİ KAYDET &amp; DİNLEN</span>
              <span class="ap-cta-arrows" aria-hidden="true">▶</span>
            </button>
          ` : ''}
          <div class="ap-focus-nav">
            <button class="ap-stage-nav-btn" type="button" data-focus-step="-1" ${exIdx <= 0 ? 'disabled' : ''}>← ÖNCEKİ</button>
            <button class="ap-stage-nav-btn ${allDone ? 'is-primary' : ''}" type="button" data-focus-step="1" ${exIdx >= exercises.length - 1 ? 'disabled' : ''}>SONRAKİ →</button>
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

function renderApexActiveCockpit(el, ctx) {
  const {
    state, esc, SVG_CHEV, calcSets, calcVolume, formatCardioSummary,
    bindActiveWorkoutEvents, openExerciseModal, triggerHaptic, playTapPop, persistActive, renderWorkoutTab, toNum,
    detectSetPR, renderActiveCardioExpandHTML,
  } = ctx;

  const exercises = state.active.exercises || [];
  const doneSets = calcSets(state.active);
  const doneVol = calcVolume(state.active);
  const liveVolEl = document.getElementById('liveVolume');
  if (liveVolEl) liveVolEl.textContent = `${doneVol.toLocaleString('tr-TR')} kg`;
  const totalWorkSets = exercises.reduce((sum, ex) => sum + (ex.sets || []).filter((s) => !s.warmup).length, 0);
  const progressPct = totalWorkSets > 0 ? Math.min(100, Math.round((doneSets / totalWorkSets) * 100)) : 0;
  const cardioFmt = formatCardioSummary(state.active.cardio);
  const cardioSummary = state.activeCardioOpen ? (cardioFmt ? `${cardioFmt} · Kapat` : 'Kapat') : (cardioFmt || 'Ekle');
  const noteSummary = state.activeNoteOpen ? 'Kapat' : (state.active.notes?.trim() ? 'Düzenle' : 'Ekle');

  const viewMode = state.atelierActiveView || 'focus';

  let focusIdx = 0;
  if (state.atelierFocusExUid) {
    const foundUid = exercises.findIndex((e) => e._uid && e._uid === state.atelierFocusExUid);
    if (foundUid >= 0) focusIdx = foundUid;
  } else if (state.atelierFocusExName) {
    const found = exercises.findIndex((e) => e.name === state.atelierFocusExName);
    if (found >= 0) focusIdx = found;
  }
  if (focusIdx >= exercises.length) focusIdx = Math.max(0, exercises.length - 1);
  if (exercises[focusIdx]) {
    state.atelierFocusExName = exercises[focusIdx].name;
    state.atelierFocusExUid = exercises[focusIdx]._uid || null;
  }

  const prevRail = el.querySelector('.ap-ex-rail');
  const prevRailScroll = prevRail ? prevRail.scrollLeft : null;

  const ensureChipVisibleInRail = (rail, chip, smooth = false) => {
    if (!rail || !chip) return;
    const pad = 12;
    const railRect = rail.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    if (!railRect.width || !chipRect.width) return;
    const relLeft = chipRect.left - railRect.left;
    const relRight = chipRect.right - railRect.left;
    let targetLeft = null;
    if (relLeft < pad) {
      targetLeft = Math.max(0, rail.scrollLeft + relLeft - pad);
    } else if (relRight > railRect.width - pad) {
      targetLeft = rail.scrollLeft + (relRight - railRect.width) + pad;
    }
    if (targetLeft !== null) {
      const useSmooth = smooth && state.config.motion !== false;
      rail.scrollTo({ left: targetLeft, behavior: useSmooth ? 'smooth' : 'instant' });
    }
  };

  el.innerHTML = `
    <div class="ap-stack">
      <!-- Live Session Progress Strip -->
      <div class="ap-card ap-live-bar-card">
        <div class="ap-live-top">
          <div class="ap-live-stats">
            <div class="ap-lm">
              <span class="ap-lm-k">SETLER</span>
              <span class="ap-lm-v">${doneSets}<span style="color:var(--text-3); font-size:11px;">/${totalWorkSets}</span></span>
            </div>
            <div class="ap-lm">
              <span class="ap-lm-k">İLERLEME</span>
              <span class="ap-lm-v is-cyan">%${progressPct}</span>
            </div>
            <div class="ap-lm">
              <span class="ap-lm-k">HAREKET</span>
              <span class="ap-lm-v">${exercises.length}</span>
            </div>
          </div>
          <div class="ap-view-seg" role="group" aria-label="Görünüm modu">
            <button class="ap-view-btn ${viewMode === 'focus' ? 'active' : ''}" type="button" aria-pressed="${viewMode === 'focus'}" data-active-view="focus">ODAK</button>
            <button class="ap-view-btn ${viewMode === 'list' ? 'active' : ''}" type="button" aria-pressed="${viewMode === 'list'}" data-active-view="list">TÜMÜ</button>
          </div>
        </div>
        <div class="ap-laser-track"><div class="ap-laser-fill" style="width:${progressPct}%;"></div></div>
      </div>

      <!-- Horizontal Exercise Stepper Rail -->
      <div class="ap-ex-rail">
        ${exercises.map((ex, i) => {
          const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
          const shortName = ex.name.replace(/\s*\([^)]*\)/g, '');
          return `
            <button class="ap-ex-chip ${viewMode === 'focus' && i === focusIdx ? 'is-focus' : ''} ${allDone ? 'is-done' : ''}" type="button" data-focus-ex="${i}">
              <span class="ap-ex-chip-num">${allDone ? '✓' : String(i + 1).padStart(2, '0')}</span>
              <span>${esc(shortName)}</span>
            </button>
          `;
        }).join('')}
        <button class="ap-ex-chip is-add" id="btnRailAddEx" type="button">+ HAREKET</button>
      </div>

      <!-- Exercise Stage -->
      <div class="ap-ex-stage">
        ${exercises.length === 0 ? `
          <div class="ap-card is-hud" style="text-align:center; padding:24px 16px;">
            <div class="ap-hero-title" style="font-size:22px; margin-bottom:6px;">SERBEST SEANS HAZIR</div>
            <p class="caption" style="margin:0 0 14px;">Başlamak için ilk hareketini ekle.</p>
            <button id="btnOpenExPicker" class="ap-cta-btn" type="button"><span>+ HAREKET EKLE</span><span>▶</span></button>
          </div>
        ` : (viewMode === 'focus'
          ? renderApexExerciseCardHTML(exercises[focusIdx], focusIdx, ctx, { showNudgeBar: true, showStageNav: true })
          : `<div class="ap-stack">${exercises.map((ex, i) => renderApexExerciseCardHTML(ex, i, ctx, { showNudgeBar: false, showStageNav: false })).join('')}</div>`
        )}
      </div>

      ${exercises.length > 0 && viewMode === 'list' ? `
        <button id="btnOpenExPicker" class="btn btn-primary btn-block" type="button">+ HAREKET EKLE</button>
      ` : ''}

      <!-- Cardio & Note Expandable Panel -->
      <div class="inset-list" style="margin-bottom:0;">
        <button class="inset-row" id="btnToggleCardio" type="button" aria-expanded="${Boolean(state.activeCardioOpen)}">
          <span class="row-title">Kardiyo</span>
          <span class="row-right ${cardioFmt ? 'positive' : ''}">${esc(cardioSummary)} ${SVG_CHEV}</span>
        </button>
        ${state.activeCardioOpen ? (renderActiveCardioExpandHTML ? renderActiveCardioExpandHTML(state.active.cardio) : '') : ''}
        <button class="inset-row" id="btnToggleNote" type="button" aria-expanded="${Boolean(state.activeNoteOpen)}">
          <span class="row-title">Seans Notu</span>
          <span class="row-right ${state.active.notes?.trim() ? 'accent' : ''}">${esc(noteSummary)} ${SVG_CHEV}</span>
        </button>
        ${state.activeNoteOpen ? `
          <div class="inset-expand" style="border-bottom:none;">
            <textarea id="activeNotes" class="field-input" rows="2" placeholder="Kısa not..." aria-label="Seans notu">${esc(state.active.notes || '')}</textarea>
          </div>
        ` : ''}
      </div>

      <button id="btnCancelActive" class="btn btn-danger-ghost btn-block" type="button">ANTRENMANI İPTAL ET</button>
    </div>
  `;

  const railEl = el.querySelector('.ap-ex-rail');
  const stageEl = el.querySelector('.ap-ex-stage');
  if (railEl) {
    if (prevRailScroll !== null) railEl.scrollLeft = prevRailScroll;
    if (viewMode === 'focus') {
      const focusedChip = railEl.querySelector(`.ap-ex-chip[data-focus-ex="${focusIdx}"]`);
      if (focusedChip) ensureChipVisibleInRail(railEl, focusedChip, false);
    }
  }

  const bindStageControls = (stageRoot) => {
    if (!stageRoot) return;
    stageRoot.querySelectorAll('[data-apex-log-active]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.apexLogActive;
        const targetCheck = stageRoot.querySelector(`[data-toggle-done="${CSS.escape(key)}"]`);
        if (targetCheck) targetCheck.click();
      });
    });

    stageRoot.querySelectorAll('[data-focus-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const delta = Number(btn.dataset.focusStep);
        const nextIdx = Math.max(0, Math.min(exercises.length - 1, focusIdx + delta));
        if (nextIdx === focusIdx || !exercises[nextIdx]) return;
        triggerHaptic('light');
        playTapPop();
        switchFocusedExercise(nextIdx);
      });
    });

    stageRoot.querySelectorAll('[data-nudge-weight]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.nudgeWeight;
        const [ei, si, delta] = key.split(':').map(Number);
        const ex = state.active?.exercises?.[ei];
        const s = ex?.sets?.[si];
        if (!s) return;
        const cur = toNum(s.weight);
        const next = Math.min(500, Math.max(0, Math.round((cur + delta) * 10) / 10));
        s.weight = next;
        s.pr = (s.done && !s.warmup) ? detectSetPR(ex.name, toNum(s.weight), toNum(s.reps), s) : '';
        triggerHaptic('light');
        playTapPop();
        persistActive();
        renderWorkoutTab();
        const restored = document.querySelector(`#tab-workout [data-nudge-weight="${CSS.escape(key)}"]`);
        restored?.focus?.({ preventScroll: true });
      });
    });
  };

  // Surgical in-place switch inside Focus mode (zero flicker, preserves rail scroll)
  const switchFocusedExercise = (nextIdx) => {
    const nextEx = exercises[nextIdx];
    if (!nextEx || !stageEl) return;
    focusIdx = nextIdx;
    state.atelierFocusExName = nextEx.name;
    state.atelierFocusExUid = nextEx._uid || null;
    state.editingNoteEx = null;
    nextEx.collapsed = false;
    if (railEl) {
      railEl.querySelectorAll('[data-focus-ex]').forEach((chip) => {
        const isTarget = Number(chip.dataset.focusEx) === focusIdx;
        chip.classList.toggle('is-focus', isTarget);
        if (isTarget) ensureChipVisibleInRail(railEl, chip, true);
      });
    }
    stageEl.innerHTML = renderApexExerciseCardHTML(nextEx, focusIdx, ctx, { showNudgeBar: true, showStageNav: true });
    bindStageControls(stageEl);
    bindActiveWorkoutEvents(stageEl);
  };

  el.querySelectorAll('[data-active-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextView = btn.dataset.activeView;
      if (nextView === viewMode) return;
      state.atelierActiveView = nextView;
      triggerHaptic('light');
      playTapPop();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-focus-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.focusEx);
      const ex = exercises[idx];
      if (!ex) return;
      if (viewMode === 'focus') {
        if (idx === focusIdx) return;
        triggerHaptic('light');
        playTapPop();
        switchFocusedExercise(idx);
        return;
      }
      state.atelierActiveView = 'focus';
      state.atelierFocusExName = ex.name;
      state.atelierFocusExUid = ex._uid || null;
      ex.collapsed = false;
      triggerHaptic('light');
      playTapPop();
      renderWorkoutTab();
    });
  });

  el.querySelector('#btnRailAddEx')?.addEventListener('click', () => {
    triggerHaptic('light');
    openExerciseModal(null);
  });

  bindStageControls(stageEl);
  bindActiveWorkoutEvents(el);
}

// ---------------- TAB 2: TELEMETRY & LIFT ANALYTICS (Screenshot 2) ----------------

export function renderApexHistoryTab(ctx) {
  const {
    state, esc, ICONS,
    calcSets, calcVolume, buildMonthlyBars, computeMuscleZoneBreakdown, computeMuscleRecoveryHours,
    getUnderworkedMuscles, renderMuscleRecoverySVG, renderRecoveryInspector, renderMuscleHeatmapSVG,
    renderHeatmapInspector, renderActivityCalendar, bindMuscleMapClicks,
    openSessionModal, openCalendarModal, openExerciseProgressModal, switchTab, triggerHaptic, playTapPop, renderHistoryTab,
  } = ctx;

  const el = document.getElementById('tab-history');
  if (!el) return;

  const all = state.workouts || [];
  const totalVolKg = all.reduce((sum, w) => sum + calcVolume(w), 0);
  const totalTons = (totalVolKg / 1000).toFixed(totalVolKg >= 100000 ? 0 : 1);
  const totalCardioMin = all.reduce((sum, w) => sum + (Number(w.cardio?.durationMin) || 0), 0);

  const d30 = new Date();
  d30.setDate(d30.getDate() - 29);
  const d30Iso = `${d30.getFullYear()}-${String(d30.getMonth() + 1).padStart(2, '0')}-${String(d30.getDate()).padStart(2, '0')}`;
  const last30Count = all.filter((w) => (w.date || '') >= d30Iso).length;

  const tonSeries = computeWeeklyTonnageSeries(ctx, 6);
  const curWk = tonSeries.weeks[tonSeries.weeks.length - 1] || { volume: 0 };
  const prevWk = tonSeries.weeks[tonSeries.weeks.length - 2] || { volume: 0 };
  const volDeltaPct = prevWk.volume > 0 ? Math.round(((curWk.volume - prevWk.volume) / prevWk.volume) * 100) : null;

  const readiness = computeApexReadiness(ctx);
  const benchmarks = computeStrengthBenchmarks(ctx);

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const recent7d = all.filter((w) => (w.date || '') >= cutoffStr);
  const weekBreakdown = computeMuscleZoneBreakdown(recent7d);
  const recovery = computeMuscleRecoveryHours(all);
  const underworked = getUnderworkedMuscles(weekBreakdown.counts);
  const bars = buildMonthlyBars(all);

  // Map unified subtab state cleanly onto existing historyChartMode + historyMuscleMode
  const activeSub = state.historyChartMode === 'calendar'
    ? 'calendar'
    : (state.historyChartMode === 'monthly'
      ? 'monthly'
      : (state.historyMuscleMode === 'volume' ? 'volume' : 'recovery'));

  const renderArchiveRows = () => {
    const q = state.historyQuery.trim().toLocaleLowerCase('tr-TR');
    const filtered = q
      ? all.filter((w) =>
          (w.name || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (w.date || '').includes(q) ||
          (w.exercises || []).some((e) => (e?.name || '').toLocaleLowerCase('tr-TR').includes(q))
        )
      : all;
    const visible = filtered.slice(0, state.historyLimit);
    if (!visible.length) {
      if (all.length === 0) {
        return `
          <div class="ap-card" style="text-align:center; padding:22px 16px;">
            <div class="ap-hero-title" style="font-size:20px; margin-bottom:6px;">HENÜZ SEANS KAYDI YOK</div>
            <p class="caption" style="margin:0 0 14px;">İlk seansını tamamladığında telemetri verilerin burada oluşur.</p>
            <button id="btnApexHistoryStart" class="btn btn-primary btn-sm" type="button">İLK SEANSI BAŞLAT</button>
          </div>
        `;
      }
      return '<div class="ap-card caption" style="text-align:center;">Aramayla eşleşen kayıt bulunamadı.</div>';
    }
    return `
      <div class="ap-session-list">
        ${visible.map((w) => {
          const parts = (w.date || '').split('-');
          const dayNum = parts.length === 3 ? String(Number(parts[2])).padStart(2, '0') : '—';
          const monLbl = parts.length === 3 ? (TR_MONTHS_SHORT[Number(parts[1]) - 1] || '') : '';
          const cardioMin = Number(w.cardio?.durationMin) || 0;
          return `
            <button class="ap-session-row ${w.prs > 0 ? 'has-pr' : ''}" type="button" data-open-session="${esc(w.id)}">
              <span class="ap-sess-date">
                <span class="ap-sess-day">${dayNum}</span>
                <span class="ap-sess-mon">${esc(monLbl)}</span>
              </span>
              <span class="ap-sess-mid">
                <span class="ap-sess-title" style="display:block;">${esc(w.name)}${w.prs > 0 ? ' <span class="pr-pill">PR</span>' : ''}</span>
                <span class="ap-sess-meta" style="display:block;">${Number(w.durationMin) || 0} DK · ${calcSets(w)} SET${cardioMin ? ` · +${cardioMin}DK KARDİYO` : ''}</span>
              </span>
              <span class="ap-sess-vol">${calcVolume(w).toLocaleString('tr-TR')} kg</span>
            </button>
          `;
        }).join('')}
      </div>
      ${filtered.length > visible.length ? `
        <button id="btnMoreHistory" class="btn btn-secondary btn-block" style="margin-top:10px;" type="button">DAHA FAZLA (${filtered.length - visible.length})</button>
      ` : ''}
    `;
  };

  el.innerHTML = `
    <div class="ap-stack">
      <!-- 1. Bracketed Sub-Tabs + Biomechanical Muscle Heatmap -->
      ${all.length > 0 ? `
        <div class="ap-subtabs" role="tablist" aria-label="Telemetri görünümü">
          <button class="ap-subtab ${activeSub === 'recovery' ? 'active' : ''}" type="button" role="tab" aria-selected="${activeSub === 'recovery'}" data-ap-sub="recovery">[ ISI ]</button>
          <button class="ap-subtab ${activeSub === 'volume' ? 'active' : ''}" type="button" role="tab" aria-selected="${activeSub === 'volume'}" data-ap-sub="volume">[ HACİM ]</button>
          <button class="ap-subtab ${activeSub === 'calendar' ? 'active' : ''}" type="button" role="tab" aria-selected="${activeSub === 'calendar'}" data-ap-sub="calendar">[ TAKVİM ]</button>
          <button class="ap-subtab ${activeSub === 'monthly' ? 'active' : ''}" type="button" role="tab" aria-selected="${activeSub === 'monthly'}" data-ap-sub="monthly">[ AYLIK ]</button>
        </div>

        <div class="ap-card is-hud">
          <span class="ap-hatch-bar" aria-hidden="true"></span>
          <div class="ap-card-head">
            <span class="ap-kicker">${ICONS.target}<span>${
              activeSub === 'recovery' ? 'BİYOMEKANİK TOPARLANMA HARİTASI'
              : activeSub === 'volume' ? '7 GÜNLÜK KAS HACMİ'
              : activeSub === 'calendar' ? 'AKTİVİTE TAKVİMİ'
              : 'AYLIK SEANS SIKLIĞI'
            }</span></span>
            <span class="ap-bracket is-cyan">[ %${readiness.score} ]</span>
          </div>

          ${activeSub === 'recovery' ? `
            <div class="ap-heatmap-grid-bg" id="historyMuscleWrap">
              ${renderMuscleRecoverySVG(recovery.hoursMap, { selectedZone: state.historySelectedMuscle, hint: !state.historySelectedMuscle })}
              ${renderRecoveryInspector(state.historySelectedMuscle, recovery)}
            </div>
            <div class="ap-callout-grid">
              ${readiness.groups.map((g) => `
                <button class="ap-callout-pill is-${g.state}" type="button" data-ap-pick-muscle="${esc(g.minZone || g.primaryZone)}">
                  <span class="ap-callout-name">${esc(g.label)}</span>
                  <span class="ap-callout-pct">%${g.pct}</span>
                </button>
              `).join('')}
            </div>
          ` : activeSub === 'volume' ? `
            <div class="ap-heatmap-grid-bg" id="historyMuscleWrap">
              ${renderMuscleHeatmapSVG(weekBreakdown.counts, { selectedZone: state.historySelectedMuscle, hint: !state.historySelectedMuscle })}
              ${renderHeatmapInspector(state.historySelectedMuscle, weekBreakdown, 'Son 7 günde çalışılmadı')}
              ${underworked.length && !state.historySelectedMuscle ? `
                <div class="balance-radar-bar">
                  ${ICONS.target}
                  <span>Bu hafta az çalışılan: <strong>${underworked.map((u) => esc(u.label)).join(', ')}</strong></span>
                </div>
              ` : ''}
              ${(!state.historySelectedMuscle && ctx.renderWeeklyMuscleTargetsHTML) ? ctx.renderWeeklyMuscleTargetsHTML(recent7d) : ''}
            </div>
          ` : activeSub === 'calendar' ? `
            ${renderActivityCalendar(all)}
          ` : `
            <div class="bar-chart">
              ${bars.map((b) => `
                <div class="bar-col ${b.latest ? 'latest' : ''}">
                  <span class="bar-val">${Number(b.count) || 0}</span>
                  <div class="bar-stem" style="height:${Number(b.px) || 6}px;"></div>
                  <span class="bar-lbl">${esc(b.label)}</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>

        <!-- 2. Volume Tonnage / Weekly Accumulation (Dual Crimson & Cyan Bars) -->
        <div class="ap-card is-hud">
          <div class="ap-card-head" style="margin-bottom:6px;">
            <span class="ap-kicker">${ICONS.bolt}<span>TONAJ // HAFTALIK BİRİKİM</span></span>
            ${volDeltaPct != null ? `<span class="ap-bracket ${volDeltaPct >= 0 ? 'is-green' : 'is-amber'}">[ ${volDeltaPct >= 0 ? '▲ +' : '▼ '}${volDeltaPct}% ]</span>` : ''}
          </div>
          <div style="font-family:var(--ap-font-mono); font-size:12px; color:var(--text-2); margin-bottom:8px;">
            BU HAFTA: <strong style="color:var(--text); font-size:15px;">${curWk.volume.toLocaleString('tr-TR')} kg</strong>
            <span style="color:var(--text-3);"> · ORT ${tonSeries.avgVol.toLocaleString('tr-TR')} kg</span>
          </div>
          <div class="ap-ton-chart-wrap">
            <div class="ap-ton-avg-line" style="bottom:${tonSeries.avgBottomPct}px;"></div>
            <div class="ap-ton-bars">
              ${tonSeries.weeks.map((wk) => `
                <div class="ap-ton-col ${wk.latest ? 'is-latest' : ''}">
                  <div class="ap-ton-pair">
                    <span class="ap-bar-red" style="height:${wk.setPx}px;" title="${wk.sets} set"></span>
                    <span class="ap-bar-cyan" style="height:${wk.volPx}px;" title="${wk.volume.toLocaleString('tr-TR')} kg"></span>
                  </div>
                  <span class="ap-ton-col-lbl">${esc(wk.code)}</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="ap-ton-zone-foot">
            <span><span style="color:var(--ap-red);">■</span> SET · <span style="color:var(--ap-cyan);">■</span> TONAJ</span>
            <span>6 HAFTALIK DÖNGÜ</span>
          </div>
        </div>

        <!-- 3. Strength Benchmarks [ 1RM TRENDS ] -->
        ${benchmarks.length ? `
          <div class="ap-card is-hud">
            <div class="ap-card-head">
              <span class="ap-kicker">${ICONS.star}<span>GÜÇ BENCHMARKLARI</span></span>
              <span class="ap-bracket">[ 1RM TRENDS ]</span>
            </div>
            <div class="ap-bench-list">
              ${benchmarks.map((b) => `
                <button class="ap-bench-row" type="button" data-open-progress="${esc(b.name)}">
                  <span class="ap-bench-name">${esc(b.shortName)}${b.rm > b.latestRm ? ` <span class="caption mono" style="font-size:10px; opacity:0.75;">(PR ${b.rm})</span>` : ''}</span>
                  <span class="ap-bench-rm">${b.latestRm} kg${b.delta > 0 ? `<span class="ap-bench-delta">▲+${b.delta}</span>` : (b.delta < 0 ? `<span class="ap-bench-delta" style="color:var(--text-3);">▼${b.delta}</span>` : '')}</span>
                  ${buildBenchSparkSVG(b.series, b.isHot)}
                  <span class="ap-bench-date ${b.isHot ? 'is-hot' : ''}">${esc(b.recency)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
      ` : ''}

      <!-- 4. Career 4-Metric Telemetry Grid -->
      <div class="ap-career-grid">
        <div class="ap-career-tile">
          <div class="ap-career-k">TOPLAM SEANS</div>
          <div class="ap-career-v">${all.length}</div>
        </div>
        <div class="ap-career-tile">
          <div class="ap-career-k">TOPLAM TONAJ</div>
          <div class="ap-career-v">${totalTons}t</div>
        </div>
        <div class="ap-career-tile">
          <div class="ap-career-k">SON 30 GÜN</div>
          <div class="ap-career-v">${last30Count}</div>
        </div>
        <div class="ap-career-tile">
          <div class="ap-career-k">KARDİYO</div>
          <div class="ap-career-v">${totalCardioMin} dk</div>
        </div>
      </div>

      <!-- 5. Session Archive -->
      <div class="ap-section-bar">
        <span class="ap-section-title"><span class="ap-section-tri">▼</span><span>SEANS ARŞİVİ</span></span>
      </div>
      <div class="field" style="margin:0;">
        <input id="historySearch" type="search" class="field-input" placeholder="[ ARA: HAREKET VEYA TARİH... ]" aria-label="Geçmişte hareket veya tarih ara" value="${esc(state.historyQuery)}" autocomplete="off" />
      </div>
      <div id="historyListWrap">${renderArchiveRows()}</div>
    </div>
  `;

  const bindRows = () => {
    const wrap = el.querySelector('#historyListWrap');
    if (!wrap) return;
    wrap.querySelectorAll('[data-open-session]').forEach((row) => {
      row.addEventListener('click', () => openSessionModal(row.dataset.openSession));
    });
    wrap.querySelector('#btnMoreHistory')?.addEventListener('click', () => {
      state.historyLimit += 25;
      wrap.innerHTML = renderArchiveRows();
      bindRows();
    });
    wrap.querySelector('#btnApexHistoryStart')?.addEventListener('click', () => {
      triggerHaptic('light');
      switchTab('workout');
    });
  };
  bindRows();

  el.querySelectorAll('[data-ap-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sub = btn.dataset.apSub;
      if (sub === 'recovery') {
        state.historyChartMode = 'muscles';
        state.historyMuscleMode = 'recovery';
      } else if (sub === 'volume') {
        state.historyChartMode = 'muscles';
        state.historyMuscleMode = 'volume';
      } else {
        state.historyChartMode = sub;
      }
      state.historySelectedMuscle = null;
      triggerHaptic('light');
      playTapPop();
      renderHistoryTab();
    });
  });

  el.querySelectorAll('[data-ap-pick-muscle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const z = btn.dataset.apPickMuscle;
      state.historySelectedMuscle = state.historySelectedMuscle === z ? null : z;
      triggerHaptic('light');
      renderHistoryTab();
    });
  });

  el.querySelectorAll('.ap-bench-list [data-open-progress]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openExerciseProgressModal(btn.dataset.openProgress, 'stats');
    });
  });

  el.querySelectorAll('.cal-cell[data-cal-date]').forEach((cell) => {
    const openCalDay = () => {
      const iso = cell.dataset.calDate;
      const matches = all.filter((w) => w.date === iso);
      if (!matches.length) return;
      triggerHaptic('light');
      playTapPop();
      if (matches.length === 1) openSessionModal(matches[0].id);
      else openCalendarModal(iso);
    };
    cell.addEventListener('click', openCalDay);
    cell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCalDay();
      }
    });
  });

  const histMapWrap = el.querySelector('#historyMuscleWrap');
  if (histMapWrap) {
    bindMuscleMapClicks(histMapWrap, (z) => {
      state.historySelectedMuscle = state.historySelectedMuscle === z ? null : z;
      renderHistoryTab();
    });
    histMapWrap.querySelector('[data-close-inspector]')?.addEventListener('click', () => {
      state.historySelectedMuscle = null;
      renderHistoryTab();
    });
    histMapWrap.querySelectorAll('[data-open-progress]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerHaptic('light');
        openExerciseProgressModal(btn.dataset.openProgress, 'form');
      });
    });
  }

  el.querySelector('#historySearch')?.addEventListener('input', (e) => {
    state.historyQuery = e.target.value;
    state.historyLimit = 20;
    const wrap = el.querySelector('#historyListWrap');
    if (wrap) {
      wrap.innerHTML = renderArchiveRows();
      bindRows();
    }
  });
}

// ---------------- TAB 3: BIOMETRICS & GLP-1 HUD ----------------

export function renderApexBodyTab(ctx) {
  const {
    state, esc, ICONS, todayStr, fmtShortDate, buildWeightSparkline,
    saveTodayMeasurement, openBodyModal, triggerHaptic, playTapPop,
  } = ctx;

  const el = document.getElementById('tab-body');
  if (!el) return;

  const num = ctx.toNum || ((v) => Number(String(v ?? '').replace(',', '.')) || 0);
  const defProf = ctx.DEFAULT_MEASUREMENT_PROFILE || { targetWeightKg: null, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 };
  const data = state.measurements || { profile: { ...defProf }, entries: [] };
  const entries = [...(data.entries || [])].sort((a, b) => (b?.date || '').localeCompare(a?.date || ''));
  const today = todayStr();
  const todayEntry = entries.find((e) => e.date === today) || {};
  const weightEntries = entries.filter((e) => num(e?.weightKg) > 0);
  const latestWeight = weightEntries[0] || null;
  const startWeight = weightEntries[weightEntries.length - 1] || null;
  const latestWaist = entries.find((e) => num(e?.waistCm) > 0);

  const target = num(data.profile?.targetWeightKg) > 0
    ? num(data.profile.targetWeightKg)
    : null;
  const curW = latestWeight ? num(latestWeight.weightKg) : null;
  const startW = startWeight ? num(startWeight.weightKg) : curW;
  const diff = curW != null && target != null ? (curW - target).toFixed(1) : null;

  let journeyPct = 0;
  if (curW != null && target != null && startW != null && startW !== target) {
    journeyPct = Math.max(4, Math.min(100, Math.round(((startW - curW) / (startW - target)) * 100)));
  } else if (curW != null && target != null && curW <= target) {
    journeyPct = 100;
  }

  const curProtein = Number(todayEntry.proteinG) || 0;
  const curWater = Number(todayEntry.waterL) || 0;
  const curSteps = Number(todayEntry.steps) || 0;
  const proteinGoal = Number(data.profile?.proteinGoalG) || defProf.proteinGoalG;
  const waterGoal = Number(data.profile?.waterGoalL) || defProf.waterGoalL;
  const stepsGoal = Number(data.profile?.stepsGoal) || defProf.stepsGoal;

  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));
  const stepsPct = Math.min(100, Math.round((curSteps / stepsGoal) * 100));

  el.innerHTML = `
    <div class="ap-stack">
      <!-- 1. Body Mass Telemetry Hero -->
      <div class="ap-card is-hud is-accent">
        <span class="ap-hatch-bar" aria-hidden="true"></span>
        <div class="ap-card-head">
          <span class="ap-kicker">${ICONS.scale}<span>VÜCUT KÜTLESİ // MASS</span></span>
          <button id="btnEditBodyGoals" class="ap-bracket is-cyan" type="button" style="cursor:pointer;">${target ? `[ HEDEF ${esc(target)} KG ]` : '[ HEDEF BELİRLE ]'}</button>
        </div>
        <div style="display:flex; align-items:baseline; justify-content:space-between; gap:10px; margin-bottom:8px;">
          <div>
            <span class="ap-weight-num">${curW != null ? curW.toFixed(1) : '—'}</span>
            <span class="ap-weight-unit">KG</span>
          </div>
          ${diff != null ? `<span class="ap-bracket ${Number(diff) <= 0 ? 'is-cyan' : 'is-red'}">${Number(diff) > 0 ? `${diff} KG KALDI` : 'HEDEFTE'}</span>` : ''}
        </div>

        ${target != null && curW != null ? `
          <div class="ap-macro-bar-wrap" style="margin-bottom:8px;">
            <div class="ap-macro-track"><div class="ap-macro-fill" style="width:${journeyPct}%;"></div></div>
            <div class="ap-macro-nums">
              <span>BAŞLANGIÇ ${startW != null ? `${startW.toFixed(1)} kg` : '—'}</span>
              <span>HEDEF ${target.toFixed(1)} kg</span>
            </div>
          </div>
        ` : ''}

        ${buildWeightSparkline(entries, target)}
      </div>

      <!-- 2. 2-Column Biometric Summary Cards -->
      <div class="ap-career-grid">
        <div class="ap-career-tile">
          <div class="ap-career-k">BEL ÇEVRESİ</div>
          <div class="ap-career-v">${latestWaist ? `${esc(latestWaist.waistCm)} cm` : '—'}</div>
        </div>
        <div class="ap-career-tile">
          <div class="ap-career-k">GÜNLÜK ADIM</div>
          <div class="ap-career-v">${curSteps.toLocaleString('tr-TR')}</div>
        </div>
      </div>

      <!-- 3. GLP-1 Fuel & Hydration Tactical Console -->
      <div class="ap-card is-hud">
        <div class="ap-card-head">
          <span class="ap-kicker">${ICONS.flame}<span>GLP-1 YAKIT &amp; HİDRASYON</span></span>
          <span class="ap-bracket is-cyan">[ BUGÜN ]</span>
        </div>
        <div class="ap-macro-bar-wrap">
          <div class="ap-macro-track"><div class="ap-macro-fill" style="width:${proteinPct}%;"></div></div>
          <div class="ap-macro-nums">
            <span><strong>${curProtein}g</strong> PROTEİN / ${esc(proteinGoal)}g</span>
            <span>%${proteinPct}</span>
          </div>
        </div>
        <div class="ap-water-row">
          <span class="ap-water-val">${curWater.toFixed(1)}L <span>/ ${esc(waterGoal)}L</span></span>
          ${renderSegmentedWaterBarHTML(curWater, waterGoal)}
        </div>
        <div class="ap-macro-bar-wrap" style="margin-bottom:10px;">
          <div class="ap-macro-track"><div class="ap-macro-fill" style="width:${stepsPct}%; background:var(--ap-amber);"></div></div>
          <div class="ap-macro-nums">
            <span><strong>${curSteps.toLocaleString('tr-TR')}</strong> ADIM / ${stepsGoal.toLocaleString('tr-TR')}</span>
            <span>%${stepsPct}</span>
          </div>
        </div>
        <div style="display:grid; grid-template-columns:repeat(3,1fr); gap:6px;">
          <button class="ap-tac-btn is-red" id="btnQuickProtein" type="button"><span>PRO</span><span>+30G</span></button>
          <button class="ap-tac-btn is-cyan" id="btnQuickWater" type="button"><span>SU</span><span>+0.5L</span></button>
          <button class="ap-tac-btn" id="btnQuickSteps" type="button"><span>ADIM</span><span>+1.5K</span></button>
        </div>
      </div>

      <button id="btnOpenBodyModal" class="ap-cta-btn" type="button">
        <span>SABAH TARTIMI &amp; BEL ÖLÇÜMÜ GİR</span>
        <span class="ap-cta-arrows">+</span>
      </button>

      <!-- 4. Measurement Log -->
      <div class="ap-section-bar">
        <span class="ap-section-title"><span class="ap-section-tri">▼</span><span>ÖLÇÜM KAYITLARI</span></span>
      </div>
      <div class="inset-list" style="margin-bottom:0;">
        ${entries.length === 0 ? '<div class="inset-row static caption">Henüz ölçüm kaydı yok — yukarıdaki butonla ilk sabah tartımını girebilirsin.</div>' : entries.slice(0, 15).map((e) => `
          <div class="inset-row static">
            <div>
              <div class="row-title">${esc(fmtShortDate(e.date))}</div>
              <div class="row-sub">${[
                e.waistCm ? `Bel ${esc(e.waistCm)} cm` : null,
                e.proteinG ? `${esc(e.proteinG)}g protein` : null,
                e.waterL ? `${esc(e.waterL)}L su` : null,
                e.steps ? `${Number(e.steps).toLocaleString('tr-TR')} adım` : null,
              ].filter(Boolean).join(' · ') || '—'}</div>
            </div>
            <span class="row-right mono" style="color:var(--ap-cyan); font-weight:800;">${e.weightKg != null ? `${e.estimated ? '~' : ''}${esc(e.weightKg)} kg` : '—'}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  el.querySelector('#btnQuickWater')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ waterL: Math.round((curWater + 0.5) * 100) / 100 }, null, { toastLabel: '+0.5 L su eklendi' });
  });
  el.querySelector('#btnQuickProtein')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ proteinG: curProtein + 30 }, null, { toastLabel: '+30 g protein eklendi' });
  });
  el.querySelector('#btnQuickSteps')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ steps: curSteps + 1500 }, null, { toastLabel: '+1.500 adım eklendi' });
  });
  el.querySelector('#btnOpenBodyModal')?.addEventListener('click', () => openBodyModal(false));
  el.querySelector('#btnEditBodyGoals')?.addEventListener('click', () => openBodyModal(true));
}
