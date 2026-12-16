// KADANS · HADSİZ UI Module (v35)
// Unapologetic Swiss-Brutalist Athletic Poster + F1 Pit-Wall Telemetry.

const TR_MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const MAJOR_GROUPS = [
  { label: 'Göğüs', zones: ['chest'] },
  { label: 'Sırt', zones: ['lats', 'mid_back', 'traps'] },
  { label: 'Omuz', zones: ['front_delts', 'side_delts', 'rear_delts'] },
  { label: 'Bacak', zones: ['quads', 'hamstrings', 'glutes'] },
  { label: 'Biceps', zones: ['biceps'] },
  { label: 'Triceps', zones: ['triceps'] },
];

function computeReadinessScore(ctx) {
  const workouts = ctx.state.workouts || [];
  if (!workouts.length) return { score: 100, stamp: '%100 TAM GÜÇ', cls: 'is-green' };
  const rec = ctx.computeMuscleRecoveryHours(workouts);
  const map = rec.hoursMap || {};
  const vals = MAJOR_GROUPS.map((g) => {
    let minH = Infinity;
    for (const z of g.zones) {
      if (typeof map[z] === 'number' && Number.isFinite(map[z])) minH = Math.min(minH, map[z]);
    }
    return minH === Infinity ? 100 : Math.min(100, Math.round((minH / 60) * 100));
  });
  const score = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
  if (score >= 82) return { score, stamp: `%${score} TAM GÜÇ`, cls: 'is-green' };
  if (score >= 62) return { score, stamp: `%${score} HAZIR`, cls: 'is-accent' };
  return { score, stamp: `%${score} TOPLANIYOR`, cls: 'is-amber' };
}

function estimateTemplateTonnage(tpl, ctx) {
  let total = 0;
  for (const te of tpl?.exercises || []) {
    const sets = Number(te.sets || 3);
    const last = ctx.getLastPerformance(te.name);
    const info = ctx.getExerciseInfo(te.name);
    const w = Number(last?.top?.weight ?? te.targetWeight ?? info.targetW1 ?? 0);
    const r = Number(last?.top?.reps ?? 10);
    if (w > 0 && r > 0) total += sets * w * r;
  }
  return Math.round(total);
}

function computePRLeaders(ctx, limit = 5) {
  const best = new Map();
  for (const w of ctx.state.workouts || []) {
    for (const ex of w.exercises || []) {
      for (const s of ex.sets || []) {
        if (s.warmup || s.done === false) continue;
        const rm = ctx.est1RM(s.weight, s.reps);
        if (rm <= 0) continue;
        const cur = best.get(ex.name);
        if (!cur || rm > cur.rm) {
          best.set(ex.name, { name: ex.name, rm: Math.round(rm), weight: Number(s.weight), reps: Number(s.reps) });
        }
      }
    }
  }
  return Array.from(best.values()).sort((a, b) => b.rm - a.rm).slice(0, limit);
}

function computeStrengthLeaps(ctx) {
  const byEx = new Map();
  for (const w of ctx.state.workouts || []) {
    for (const ex of w.exercises || []) {
      const work = (ex.sets || []).filter((s) => !s.warmup && s.done !== false && Number(s.weight) > 0 && Number(s.reps) > 0);
      if (!work.length) continue;
      let top = work[0];
      let topRm = ctx.est1RM(top.weight, top.reps);
      for (const s of work) {
        const rm = ctx.est1RM(s.weight, s.reps);
        if (rm > topRm) { topRm = rm; top = s; }
      }
      if (!byEx.has(ex.name)) byEx.set(ex.name, []);
      byEx.get(ex.name).push({ date: w.date, weight: Number(top.weight), reps: Number(top.reps), rm: topRm });
    }
  }
  const leaps = [];
  for (const [name, list] of byEx.entries()) {
    if (list.length < 2) continue;
    const d = Math.round((list[0].rm - list[1].rm) * 10) / 10;
    if (d > 0) leaps.push({ name, latest: list[0], delta: d });
  }
  leaps.sort((a, b) => (b.latest.date || '').localeCompare(a.latest.date || '') || b.delta - a.delta);
  return leaps.slice(0, 3);
}

function computeWeeklyShock(ctx) {
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const curMonIso = ctx.getMondayIso(todayIso);
  const [cy, cm, cd] = curMonIso.split('-').map(Number);
  const curMon = new Date(cy, cm - 1, cd);
  const weeks = [];
  for (let i = 7; i >= 0; i--) {
    const d = new Date(curMon);
    d.setDate(curMon.getDate() - i * 7);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    weeks.push({ monIso: iso, label: `${d.getDate()}/${d.getMonth() + 1}`, vol: 0, latest: i === 0 });
  }
  const map = new Map(weeks.map((w) => [w.monIso, w]));
  for (const w of ctx.state.workouts || []) {
    if (!w.date) continue;
    const b = map.get(ctx.getMondayIso(w.date));
    if (b) b.vol += ctx.calcVolume(w);
  }
  const maxV = Math.max(1000, ...weeks.map((w) => w.vol));
  for (const w of weeks) {
    w.px = w.vol > 0 ? Math.max(10, Math.round((w.vol / maxV) * 62)) : 4;
    w.short = w.vol >= 1000 ? `${(w.vol / 1000).toFixed(1)}t` : (w.vol > 0 ? `${w.vol}` : '—');
  }
  return weeks;
}

function buildTickerHTML(ctx) {
  const all = ctx.state.workouts || [];
  const totalVol = all.reduce((s, w) => s + ctx.calcVolume(w), 0);
  const tons = (totalVol / 1000).toFixed(totalVol >= 100000 ? 0 : 1);
  const streak = ctx.computeWeeklyStreak(all, 3);
  const top = computePRLeaders(ctx, 1)[0];
  const nextTpl = (ctx.state.catalog?.templates || [])[0];
  const targetW = ctx.state.measurements?.profile?.targetWeightKg;

  const items = [
    `TOPLAM ${tons} TON`,
    `${all.length} SEANS`,
    streak >= 1 ? `SERİ ${streak} HAFTA` : null,
    top ? `EN GÜÇLÜ: ${top.name.replace(/\s*\([^)]*\)/g, '').toUpperCase()} ${top.rm} KG 1RM` : null,
    nextTpl ? `SIRADAKİ: ${nextTpl.name.toUpperCase()}` : null,
    targetW ? `HEDEF ${targetW} KG` : null,
  ].filter(Boolean);

  const line = items.join('  ///  ');
  return `
    <div class="hz-ticker" aria-hidden="true">
      <div class="hz-ticker-track">
        <span>${ctx.esc(line)}</span>
        <span>///</span>
        <span>${ctx.esc(line)}</span>
        <span>///</span>
      </div>
    </div>
  `;
}

// ---------------- HADSİZ HEADER ----------------

export function renderHadsizHeader(ctx) {
  const { state, esc, SVG_SYNC, hasGitHubConfig, switchTab, showToast, pushPendingToGitHub, pullFromGitHub, finishActiveWorkout, persistActive, cycleUiMode } = ctx;
  const left = document.getElementById('headerLeft');
  const right = document.getElementById('headerRight');
  if (!left || !right) return;

  const centerBtn = document.getElementById('btnQuickStartEmpty');
  if (centerBtn) {
    centerBtn.classList.toggle('is-live', Boolean(state.active));
    centerBtn.setAttribute('aria-label', state.active ? 'Aktif antrenmana dön' : 'Boş antrenman başlat');
  }

  if (state.tab === 'workout' && state.active) {
    left.innerHTML = `<input id="headerWorkoutName" class="header-inline-input" style="font-family:var(--hz-cond); font-size:24px; font-weight:800; text-transform:uppercase; letter-spacing:0.02em;" value="${esc(state.active.name)}" aria-label="Antrenman adı" />`;
    right.innerHTML = `<button id="headerFinishBtn" class="header-finish-btn" type="button">BİTİR ▸</button>`;
    document.getElementById('headerWorkoutName')?.addEventListener('input', (e) => {
      state.active.name = e.target.value;
      persistActive();
    });
    document.getElementById('headerFinishBtn')?.addEventListener('click', finishActiveWorkout);
    return;
  }

  const titles = {
    workout: 'KADANS',
    history: 'VERİ MERKEZİ',
    body: 'HEDEF KİLİDİ',
    settings: 'SİSTEM',
  };

  left.innerHTML = `
    <div class="hz-brand-lock">
      <h1 id="headerTitle" class="hz-wordmark">${esc(titles[state.tab] || 'KADANS')}</h1>
      <span class="hz-ver-tag">HADSİZ</span>
    </div>
  `;

  right.innerHTML = `
    <button id="btnQuickUiSwitch" class="ui-quick-pill" type="button" title="Arayüz değiştir" aria-label="Arayüz değiştir">
      <span class="ui-quick-dot" aria-hidden="true"></span>
      <span>Hadsiz</span>
    </button>
    <button id="syncBtn" class="icon-status-btn ${state.syncStatus}" type="button" aria-label="Senkronize et">
      <span id="syncDot" class="status-dot"></span>
      ${SVG_SYNC}
    </button>
  `;

  document.getElementById('btnQuickUiSwitch')?.addEventListener('click', () => cycleUiMode());

  document.getElementById('syncBtn')?.addEventListener('click', () => {
    if (!hasGitHubConfig()) {
      switchTab('settings');
      showToast('Veriler bu cihazda saklanıyor · Yedek için Ayarlar');
    } else if (state.pending.workouts || state.pending.measurements || state.pending.catalog || state.pending.sessions?.length) {
      pushPendingToGitHub(false);
    } else {
      pullFromGitHub(false);
    }
  });
}

// ---------------- TAB 1: GÖREV (HOME + PIT-WALL COCKPIT) ----------------

export function renderHadsizWorkoutTab(ctx) {
  const el = document.getElementById('tab-workout');
  if (!el) return;
  if (!ctx.state.active) {
    renderHadsizHome(el, ctx);
  } else {
    renderHadsizPitWall(el, ctx);
  }
}

function renderHadsizHome(el, ctx) {
  const {
    state, esc, ICONS, todayStr, calcVolume, calcSets,
    getCurrentWeekDays, getTemplateAnatomy, getTemplateLastDoneLabel, getLastPerformance, getExerciseInfo,
    renderMiniMusclePreviewSVG, getActiveHomeTip, isTipFav, toggleTipFav, pickRandomTip,
    startWorkoutFromTemplate, openCalendarModal, openRoutineModal, openTipsModal, openExerciseProgressModal,
    saveTodayMeasurement, switchTab, triggerHaptic, playTapPop, renderWorkoutTab,
  } = ctx;

  const templates = state.catalog?.templates || [];
  const featured = templates[0] || null;
  const others = templates.slice(1);
  const heroMeta = featured ? getTemplateAnatomy(featured) : null;
  const estTonnage = featured ? estimateTemplateTonnage(featured, ctx) : 0;
  const readiness = computeReadinessScore(ctx);

  // Weekly metrics
  const weekDays = getCurrentWeekDays();
  const weekIsos = new Set(weekDays.map((d) => d.iso));
  const weekWorkouts = (state.workouts || []).filter((w) => weekIsos.has(w.date));
  const weekVol = weekWorkouts.reduce((s, w) => s + calcVolume(w), 0);
  const weekSets = weekWorkouts.reduce((s, w) => s + calcSets(w), 0);
  const weekCardio = weekWorkouts.reduce((s, w) => s + (Number(w.cardio?.durationMin) || 0), 0);
  const weekCount = weekDays.filter((d) => d.trained).length;

  // Daily fuel
  const mData = state.measurements || { profile: { proteinGoalG: 175, waterGoalL: 3.0 }, entries: [] };
  const today = todayStr();
  const todayEntry = (mData.entries || []).find((e) => e.date === today) || {};
  const curProtein = Number(todayEntry.proteinG) || 0;
  const curWater = Number(todayEntry.waterL) || 0;
  const proteinGoal = Number(mData.profile?.proteinGoalG) || 175;
  const waterGoal = Number(mData.profile?.waterGoalL) || 3.0;
  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));
  const waterPct = Math.min(100, Math.round((curWater / waterGoal) * 100));

  const leaps = computeStrengthLeaps(ctx);
  const tip = state.config.showTips !== false ? getActiveHomeTip() : null;
  const tipFav = tip ? isTipFav(tip.id) : false;

  const exPreview = (featured?.exercises || []).slice(0, 4).map((te) => {
    const last = getLastPerformance(te.name);
    const info = getExerciseInfo(te.name);
    const w = last?.top?.weight ?? te.targetWeight ?? info.targetW1 ?? null;
    return { name: te.name.replace(/\s*\([^)]*\)/g, ''), weight: w };
  });

  el.innerHTML = `
    ${buildTickerHTML(ctx)}

    <div class="hz-stack">
      <!-- 01 // MISSION HERO POSTER -->
      ${featured ? `
        <div class="hz-slab hz-mission">
          <div class="hz-watermark">01</div>
          <div class="hz-bar-head">
            <span class="hz-index-lbl"><strong>01</strong>SIRADAKİ GÖREV</span>
            <span class="hz-stamp ${readiness.cls}">${esc(readiness.stamp)}</span>
          </div>

          <div class="hz-mission-grid">
            <div style="min-width:0; flex:1;">
              <h2 class="hz-mission-title">${esc(featured.name)}</h2>
              <div class="hz-mission-specs">
                <span>${heroMeta.estMin} DK</span>
                <span>/</span>
                <span>${featured.exercises.length} HRK</span>
                <span>/</span>
                <span>${heroMeta.totalSets} SET</span>
              </div>
              ${estTonnage > 0 ? `
                <div class="hz-tonnage-est">
                  <span>HEDEF HACİM</span>
                  <strong>~${estTonnage.toLocaleString('tr-TR')} KG</strong>
                </div>
              ` : ''}
            </div>
            <div class="hz-mission-anatomy">
              ${renderMiniMusclePreviewSVG(heroMeta.primary, heroMeta.secondary)}
            </div>
          </div>

          ${exPreview.length ? `
            <div class="hz-ex-matrix">
              ${exPreview.map((p) => `
                <div class="hz-ex-cell">
                  <span>${esc(p.name)}</span>
                  <strong>${p.weight ? `${p.weight} KG` : '—'}</strong>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <button class="hz-big-cta" type="button" data-start-template="${esc(featured.id)}">
            <span>SEANSI BAŞLAT</span>
            <span>▸▸</span>
          </button>
        </div>
      ` : `
        <div class="hz-slab hz-mission">
          <div class="hz-bar-head"><span class="hz-index-lbl"><strong>01</strong>KURULUM</span></div>
          <h2 class="hz-mission-title">GITHUB BAĞLA</h2>
          <button class="hz-big-cta" id="btnGoSync" type="button"><span>AYARLARA GİT</span><span>▸▸</span></button>
        </div>
      `}

      <!-- 02 // WEEKLY BIG-NUMBER SPLIT + 7-DAY MATRIX -->
      <div>
        <div class="hz-split-kpi">
          <div class="hz-kpi-cell">
            <span class="hz-kpi-lbl">02 // BU HAFTA TONAJ</span>
            <span class="hz-kpi-num">${weekVol >= 1000 ? `${(weekVol / 1000).toFixed(1)}t` : `${weekVol}`}</span>
            <span class="hz-kpi-sub">${weekCount} / 3 SEANS TAMAM</span>
          </div>
          <div class="hz-kpi-cell">
            <span class="hz-kpi-lbl">ÇALIŞMA SETİ</span>
            <span class="hz-kpi-num">${weekSets}</span>
            <span class="hz-kpi-sub">${weekCardio > 0 ? `+${weekCardio} DK KARDİYO` : 'HEDEF: 3+ SEANS'}</span>
          </div>
        </div>
        <button class="hz-week-strip" id="btnOpenCalendar" type="button" aria-label="Takvimi aç">
          ${weekDays.map((d) => `
            <div class="hz-day-box ${d.trained ? 'is-trained' : ''} ${d.isToday ? 'is-today' : ''}">
              <span>${esc(d.label.slice(0, 2).toUpperCase())}</span>
              <span>${d.trained ? '■' : '·'}</span>
            </div>
          `).join('')}
        </button>
      </div>

      <!-- 03 // DAILY FUEL PROTOCOL BARS -->
      <div class="hz-fuel-stack">
        <div class="hz-fuel-bar-row">
          <div class="hz-fuel-left">
            <div class="hz-fuel-meta">
              <span class="hz-fuel-name">03 // PROTEİN · %${proteinPct}</span>
              <span class="hz-fuel-reading">${curProtein}G<span>/ ${esc(proteinGoal)}G</span></span>
            </div>
            <div class="hz-meter-track"><div class="hz-meter-fill" style="width:${proteinPct}%;"></div></div>
          </div>
          <button class="hz-fuel-trigger" id="btnHzProtein" type="button">+30G</button>
        </div>

        <div class="hz-fuel-bar-row">
          <div class="hz-fuel-left">
            <div class="hz-fuel-meta">
              <span class="hz-fuel-name">SU & ELEKTROLİT · %${waterPct}</span>
              <span class="hz-fuel-reading">${curWater.toFixed(1)}L<span>/ ${esc(waterGoal)}L</span></span>
            </div>
            <div class="hz-meter-track"><div class="hz-meter-fill is-water" style="width:${waterPct}%;"></div></div>
          </div>
          <button class="hz-fuel-trigger" id="btnHzWater" type="button">+0.5L</button>
        </div>
      </div>

      <!-- 04 // RECORD RADAR (RECENT STRENGTH LEAPS) -->
      ${leaps.length ? `
        <div class="hz-slab">
          <div class="hz-watermark">PR</div>
          <div class="hz-bar-head">
            <span class="hz-index-lbl"><strong>04</strong>REKOR RADARI</span>
            <span class="hz-stamp is-green">+1RM SIÇRAMA</span>
          </div>
          ${leaps.map((g, idx) => `
            <button class="hz-rank-row" type="button" data-open-progress="${esc(g.name)}">
              <span class="hz-rank-num">0${idx + 1}</span>
              <div style="min-width:0; flex:1;">
                <div class="hz-rank-name">${esc(g.name)}</div>
                <div class="hz-rank-sub">${g.latest.weight} KG × ${g.latest.reps} · 1RM ${Math.round(g.latest.rm)} KG</div>
              </div>
              <span class="hz-rank-delta">+${g.delta}</span>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <!-- 05 // ROUTINE ARSENAL SLABS -->
      <div>
        <div class="hz-bar-head" style="margin-bottom:8px; padding-bottom:6px;">
          <span class="hz-index-lbl"><strong>05</strong>RUTİN ARSENALİ</span>
          <button id="btnOpenRoutineManager" class="hz-stamp" type="button" style="background:transparent; cursor:pointer;">DÜZENLE</button>
        </div>
        <div class="hz-arsenal">
          ${others.map((t, i) => {
            const lastLbl = getTemplateLastDoneLabel(t);
            return `
              <button class="hz-arsenal-row" type="button" data-start-template="${esc(t.id)}">
                <div style="min-width:0; flex:1;">
                  <div class="hz-arsenal-title">0${i + 2} · ${esc(t.name)}</div>
                  <div class="hz-arsenal-meta">${t.exercises.length} HAREKET${lastLbl ? ` // ${esc(lastLbl.toUpperCase())}` : ''}</div>
                </div>
                <span class="hz-arsenal-go">BAŞLAT ▸</span>
              </button>
            `;
          }).join('')}
          <button class="hz-arsenal-row" id="btnStartEmpty" type="button">
            <div>
              <div class="hz-arsenal-title">++ SERBEST SEANS</div>
              <div class="hz-arsenal-meta">BOŞ BAŞLA · HAREKETLERİ ANINDA EKLE</div>
            </div>
            <span class="hz-arsenal-go">AÇ ▸</span>
          </button>
        </div>
      </div>

      <!-- 06 // COACH MANIFESTO -->
      ${tip ? `
        <div class="hz-slab hz-quote">
          <div class="hz-bar-head">
            <span class="hz-index-lbl"><strong>06</strong>${esc((tip.cat || 'MANİFESTO').toUpperCase())}</span>
            <div style="display:flex; gap:6px;">
              <button class="hz-stamp ${tipFav ? 'is-amber' : ''}" id="btnFavHomeTip" type="button" style="background:${tipFav ? '' : 'transparent'}; cursor:pointer;">${tipFav ? '★' : '☆'}</button>
              <button class="hz-stamp" id="btnNextHomeTip" type="button" style="background:transparent; cursor:pointer;">SONRAKİ ↻</button>
            </div>
          </div>
          <div id="btnOpenTipsModal" style="cursor:pointer;">
            <div class="hz-quote-title">${esc(tip.title)}</div>
            <p class="hz-quote-text">${esc(tip.text)}</p>
          </div>
        </div>
      ` : ''}
    </div>
  `;

  el.querySelector('#btnGoSync')?.addEventListener('click', () => switchTab('settings'));
  el.querySelector('#btnOpenCalendar')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    openCalendarModal();
  });
  el.querySelector('#btnHzProtein')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ proteinG: curProtein + 30 });
  });
  el.querySelector('#btnHzWater')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ waterL: Math.round((curWater + 0.5) * 100) / 100 });
  });
  el.querySelectorAll('[data-open-progress]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openExerciseProgressModal(btn.dataset.openProgress, 'progress');
    });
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

// ---------------- ACTIVE WORKOUT: PIT-WALL COCKPIT ----------------

function renderPitExerciseCard(ex, exIdx, ctx, { showPitPads = false, showStageNav = false } = {}) {
  const {
    state, esc, ICONS, SVG_CHECK, SVG_X, SVG_CHEV,
    getExerciseInfo, getLastPerformance, getProgressiveOverloadCoach, getExerciseSetupNote, getLivePeakPR,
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
    const topW = workDone.reduce((m, s) => Math.max(m, Number(s.weight) || 0), 0);
    const dotCls = allDone ? '' : (workDone.length > 0 ? 'is-partial' : 'is-pending');
    const setLabel = allDone
      ? `${workDone.length} SET${topW ? ` · ${topW} KG` : ''}`
      : `${workDone.length}/${workTotal} SET${topW ? ` · ${topW} KG` : ''}`;
    return `
      <button class="ex-collapsed ${ssCls}" type="button" data-toggle-collapse="${exIdx}">
        <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
          <span class="ex-done-dot ${dotCls}">${allDone ? SVG_CHECK : ''}</span>
          ${inSuperset ? '<span class="ss-mini-badge">SS</span>' : ''}
          <span style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(ex.name)}</span>
          ${hasPR ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
        </div>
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
  const isEditingNote = state.editingNoteEx === ex.name;

  const metaBits = [];
  if (last?.top) metaBits.push(`SON ${last.top.weight}×${last.top.reps}`);
  else if (info.targetW1) metaBits.push(`HEDEF ${info.targetW1} KG`);
  const livePR = getLivePeakPR(ex.name, info);
  if (livePR) metaBits.push(`PR ${livePR.weight}×${livePR.reps}`);

  const firstUndoneIdx = ex.sets.findIndex((x) => !x.done);
  const targetIdx = firstUndoneIdx >= 0 ? firstUndoneIdx : ex.sets.length - 1;
  const nudgeStep = info.equipment === 'Dumbbell' ? 1 : 2.5;
  let targetLbl = 'SON';
  if (targetIdx >= 0) {
    if (ex.sets[targetIdx]?.warmup) targetLbl = 'ISINMA';
    else {
      let wIdx = 0;
      for (let k = 0; k <= targetIdx; k++) if (!ex.sets[k]?.warmup) wIdx++;
      targetLbl = `SET ${wIdx}`;
    }
  }

  let workNum = 0;
  const rows = ex.sets.map((s, setIdx) => {
    if (!s.warmup) workNum++;
    const prevSet = !s.warmup ? last?.sets?.[workNum - 1] : null;
    const prevTxt = s.warmup ? 'Isınma' : (prevSet ? `${prevSet.weight}×${prevSet.reps}` : '—');
    const isNext = setIdx === firstUndoneIdx;
    return `
      <div class="set-swipe-wrap" data-swipe-set="${exIdx}:${setIdx}">
        <button class="set-swipe-del" type="button" data-del-set-row="${exIdx}:${setIdx}" aria-label="Seti sil">Sil</button>
        <div class="set-row ${s.done ? 'done' : ''} ${isNext ? 'is-next' : ''}">
          <button class="set-idx ${s.warmup ? 'warmup' : ''}" type="button" data-toggle-warmup="${exIdx}:${setIdx}">${s.warmup ? 'W' : workNum}</button>
          <button class="prev-btn" type="button" data-copy-prev="${exIdx}:${setIdx}:${esc(prevSet ? prevSet.weight : '')}:${esc(prevSet ? prevSet.reps : '')}">
            ${esc(prevTxt)}${s.done && s.pr ? '<span class="pr-pill">PR</span>' : ''}
          </button>
          <input class="set-input" type="text" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(s.weight ?? '')}" data-set-field="${exIdx}:${setIdx}:weight" />
          <input class="set-input" type="text" inputmode="numeric" autocomplete="off" placeholder="0" value="${esc(s.reps ?? '')}" data-set-field="${exIdx}:${setIdx}:reps" />
          <button class="set-check ${s.done ? 'checked' : ''}" type="button" data-toggle-done="${exIdx}:${setIdx}" aria-label="Seti onayla">${SVG_CHECK}</button>
          <button class="set-del-btn" type="button" data-del-set-row="${exIdx}:${setIdx}" aria-label="Seti kaldır" title="Seti kaldır">${SVG_X}</button>
        </div>
      </div>
    `;
  }).join('');

  return `
    <div class="ex-block ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}" style="margin-bottom:0;">
      <div class="ex-block-head">
        <div style="min-width:0; flex:1;">
          <button class="ex-name-btn" type="button" data-open-progress="${esc(ex.name)}">
            <span class="ex-name">${esc(ex.name)}</span>
            <span class="ex-info-badge" aria-hidden="true">i</span>
          </button>
          ${metaBits.length ? `<div class="ex-history-line mono">${esc(metaBits.join(' // '))}</div>` : ''}
        </div>
        <div class="ex-head-actions">
          ${!showStageNav ? `<button class="icon-quiet-btn" type="button" data-toggle-collapse="${exIdx}" title="Daralt">${ICONS.arrowUp}</button>` : ''}
          <button class="icon-quiet-btn" type="button" data-swap-ex="${exIdx}" title="Değiştir">${ICONS.swap}</button>
          <button class="icon-quiet-btn ${setupNote || isEditingNote ? 'is-note-active' : ''}" type="button" data-edit-ex-note="${exIdx}" title="Makine notu">${ICONS.sliders}</button>
          ${(nextEx || inSuperset) ? `<button class="icon-quiet-btn ${inSuperset ? 'is-ss-active' : ''}" type="button" data-toggle-superset="${exIdx}" title="Süper set">${ICONS.link}</button>` : ''}
          <button class="icon-quiet-btn" type="button" data-remove-ex="${exIdx}" aria-label="Kaldır">${SVG_X}</button>
        </div>
      </div>

      ${isEditingNote ? `
        <div class="ex-note-editor">
          <input id="exSetupNoteInput" class="ex-note-input" type="text" maxlength="90" placeholder="Örn: Koltuk 4 · Ped 3" value="${esc(setupNote)}" autocomplete="off" />
          <button class="btn btn-tinted btn-sm" type="button" data-save-ex-note="${esc(ex.name)}">Kaydet</button>
        </div>
      ` : (setupNote ? `
        <button class="ex-setup-note" type="button" data-edit-ex-note="${exIdx}">${ICONS.sliders}<span>${esc(setupNote)}</span></button>
      ` : '')}

      ${coach ? `
        <button class="ex-coach-btn ${coach.mode === 'up' ? 'is-up' : ''}" type="button" data-apply-coach="${exIdx}:${coach.suggestedWeight}">
          <span class="coach-arrow">${coach.mode === 'up' ? '↗' : '→'}</span>
          <span>KOÇ: ${esc(coach.text)}</span>
        </button>
      ` : ''}

      ${showPitPads && targetIdx >= 0 ? `
        <div style="margin-bottom:4px; font-family:var(--font-mono); font-size:10px; font-weight:700; color:var(--text-3); letter-spacing:0.08em;">PİT-WALL HIZLI AYAR // ${targetLbl}</div>
        <div class="hz-nudge-strip">
          <button class="hz-nudge-pad" type="button" data-hz-weight="${exIdx}:${targetIdx}:${-nudgeStep}">−${nudgeStep} KG</button>
          <button class="hz-nudge-pad" type="button" data-hz-weight="${exIdx}:${targetIdx}:${nudgeStep}">+${nudgeStep} KG</button>
          <button class="hz-nudge-pad" type="button" data-hz-weight="${exIdx}:${targetIdx}:${nudgeStep * 2}">+${nudgeStep * 2} KG</button>
          <button class="hz-nudge-pad is-rep" type="button" data-hz-rep="${exIdx}:${targetIdx}:1">+1 TEKRAR</button>
        </div>
      ` : ''}

      <div class="set-head">
        <span>SET</span>
        <span>ÖNCEKİ</span>
        <span>KG</span>
        <span>TEKRAR</span>
        <span></span>
        <span></span>
      </div>
      ${rows}

      <div class="ex-add-row">
        <button class="btn btn-tinted btn-sm" style="flex:1;" type="button" data-add-set="${exIdx}">+ SET EKLE</button>
        <button class="btn btn-tinted btn-sm" type="button" data-add-warmup="${exIdx}">+ ISINMA</button>
        ${(!showStageNav && allDone) ? `<button class="btn btn-sm btn-close-ex" type="button" data-toggle-collapse="${exIdx}">✓ KAPAT</button>` : ''}
      </div>

      ${showStageNav ? `
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; padding-top:10px; border-top:1px solid var(--hz-line);">
          <button class="hz-nudge-pad" type="button" data-hz-step="-1" ${exIdx <= 0 ? 'disabled style="opacity:0.35;"' : ''}>← ÖNCEKİ</button>
          <button class="hz-nudge-pad ${allDone ? 'is-rep' : ''}" type="button" data-hz-step="1" ${exIdx >= exercises.length - 1 ? 'disabled style="opacity:0.35;"' : ''}>SONRAKİ →</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderHadsizPitWall(el, ctx) {
  const {
    state, esc, SVG_CHEV, fmtDuration, calcSets, calcVolume, formatCardioSummary,
    bindActiveWorkoutEvents, openExerciseModal, triggerHaptic, playTapPop, persistActive, renderWorkoutTab, toNum,
  } = ctx;

  const exercises = state.active.exercises || [];
  const elapsed = (Date.now() - state.active.startedAt) / 1000;
  const doneSets = calcSets(state.active);
  const totalWorkSets = exercises.reduce((s, ex) => s + (ex.sets || []).filter((x) => !x.warmup).length, 0);
  const pct = totalWorkSets > 0 ? Math.min(100, Math.round((doneSets / totalWorkSets) * 100)) : 0;
  const doneVol = calcVolume(state.active);
  const cardioFmt = formatCardioSummary(state.active.cardio);
  const viewMode = state.atelierActiveView || 'focus';

  let focusIdx = 0;
  if (state.atelierFocusExName) {
    const f = exercises.findIndex((e) => e.name === state.atelierFocusExName);
    if (f >= 0) focusIdx = f;
  }
  if (focusIdx >= exercises.length) focusIdx = Math.max(0, exercises.length - 1);
  if (exercises[focusIdx]) state.atelierFocusExName = exercises[focusIdx].name;

  el.innerHTML = `
    <div class="hz-stack" style="padding-top:10px;">
      <!-- PIT-WALL LIVE HUD -->
      <div class="hz-pit-hud">
        <div class="hz-pit-grid">
          <div class="hz-pit-cell">
            <div class="hz-kpi-lbl">SÜRE // SET ${doneSets}/${totalWorkSets}</div>
            <div id="liveDuration" class="hz-pit-val">${fmtDuration(elapsed)}</div>
          </div>
          <div class="hz-pit-cell">
            <div class="hz-kpi-lbl">CANLI TONAJ · %${pct}</div>
            <div id="liveVolume" class="hz-pit-val">${doneVol.toLocaleString('tr-TR')} kg</div>
          </div>
          <div class="hz-pit-mode">
            <button class="hz-pit-tab ${viewMode === 'focus' ? 'active' : ''}" type="button" data-hz-view="focus">ODAK</button>
            <button class="hz-pit-tab ${viewMode === 'list' ? 'active' : ''}" type="button" data-hz-view="list">LİSTE</button>
          </div>
        </div>
        <div class="hz-pit-bar"><div class="hz-pit-bar-fill" style="width:${pct}%;"></div></div>
      </div>

      <!-- NUMBERED MISSION RAIL -->
      <div class="hz-rail">
        ${exercises.map((ex, i) => {
          const done = ex.sets.length > 0 && ex.sets.every((s) => s.done);
          const shortName = ex.name.replace(/\s*\([^)]*\)/g, '');
          return `
            <button class="hz-rail-chip ${viewMode === 'focus' && i === focusIdx ? 'is-focus' : ''} ${done ? 'is-done' : ''}" type="button" data-hz-focus="${i}">
              <span>${done ? '✓' : `0${i + 1}`}</span>
              <span style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(shortName)}</span>
            </button>
          `;
        }).join('')}
        <button class="hz-rail-chip is-add" id="btnRailAddEx" type="button">+ EKLE</button>
      </div>

      ${exercises.length === 0 ? `
        <div class="hz-slab" style="text-align:center; padding:26px 16px;">
          <div class="hz-quote-title">SERBEST SEANS AÇIK</div>
          <button id="btnOpenExPicker" class="hz-big-cta" style="margin-top:12px;" type="button"><span>+ HAREKET EKLE</span><span>▸</span></button>
        </div>
      ` : (viewMode === 'focus'
        ? renderPitExerciseCard(exercises[focusIdx], focusIdx, ctx, { showPitPads: true, showStageNav: true })
        : `<div class="hz-stack">${exercises.map((ex, i) => renderPitExerciseCard(ex, i, ctx, { showPitPads: false, showStageNav: false })).join('')}</div>`
      )}

      ${exercises.length > 0 && viewMode === 'list' ? `
        <button id="btnOpenExPicker" class="hz-big-cta" type="button"><span>+ HAREKET EKLE</span><span>▸</span></button>
      ` : ''}

      <div class="inset-list" style="margin-bottom:0;">
        <button class="inset-row" id="btnToggleCardio" type="button">
          <span class="row-title">Kardiyo</span>
          <span class="row-right ${cardioFmt ? 'positive' : ''}">${esc(cardioFmt || 'Ekle')} ${SVG_CHEV}</span>
        </button>
        ${state.activeCardioOpen ? `
          <div class="inset-expand">
            <div class="grid-3">
              <div class="field" style="margin:0;"><label>Süre (dk)</label><input class="field-input mono" type="text" inputmode="numeric" placeholder="15" id="cDur" value="${esc(state.active.cardio.durationMin ?? '')}" /></div>
              <div class="field" style="margin:0;"><label>Mesafe (km)</label><input class="field-input mono" type="text" inputmode="decimal" placeholder="1.10" id="cDist" value="${esc(state.active.cardio.distanceKm ?? '')}" /></div>
              <div class="field" style="margin:0;"><label>Tırmanış (m)</label><input class="field-input mono" type="text" inputmode="numeric" placeholder="85" id="cElev" value="${esc(state.active.cardio.elevationM ?? '')}" /></div>
            </div>
          </div>
        ` : ''}
        <button class="inset-row" id="btnToggleNote" type="button">
          <span class="row-title">Seans Notu</span>
          <span class="row-right ${state.active.notes?.trim() ? 'accent' : ''}">${state.active.notes?.trim() ? 'Düzenle' : 'Ekle'} ${SVG_CHEV}</span>
        </button>
        ${state.activeNoteOpen ? `
          <div class="inset-expand" style="border-bottom:none;">
            <textarea id="activeNotes" class="field-input" rows="2" placeholder="Kısa not...">${esc(state.active.notes || '')}</textarea>
          </div>
        ` : ''}
      </div>

      <button id="btnCancelActive" class="btn btn-danger-ghost btn-block" type="button">ANTRENMANI İPTAL ET</button>
    </div>
  `;

  el.querySelectorAll('[data-hz-view]').forEach((b) => {
    b.addEventListener('click', () => {
      state.atelierActiveView = b.dataset.hzView;
      triggerHaptic('light');
      playTapPop();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-hz-focus]').forEach((b) => {
    b.addEventListener('click', () => {
      const idx = Number(b.dataset.hzFocus);
      if (!exercises[idx]) return;
      state.atelierActiveView = 'focus';
      state.atelierFocusExName = exercises[idx].name;
      exercises[idx].collapsed = false;
      triggerHaptic('light');
      playTapPop();
      renderWorkoutTab();
    });
  });

  el.querySelector('#btnRailAddEx')?.addEventListener('click', () => {
    triggerHaptic('light');
    openExerciseModal(null);
  });

  el.querySelectorAll('[data-hz-step]').forEach((b) => {
    b.addEventListener('click', () => {
      const nextIdx = Math.max(0, Math.min(exercises.length - 1, focusIdx + Number(b.dataset.hzStep)));
      if (exercises[nextIdx]) {
        state.atelierFocusExName = exercises[nextIdx].name;
        exercises[nextIdx].collapsed = false;
        triggerHaptic('light');
        playTapPop();
        renderWorkoutTab();
      }
    });
  });

  el.querySelectorAll('[data-hz-weight]').forEach((b) => {
    b.addEventListener('click', () => {
      const [ei, si, delta] = b.dataset.hzWeight.split(':').map(Number);
      const s = state.active?.exercises?.[ei]?.sets?.[si];
      if (!s) return;
      s.weight = Math.max(0, Math.round((toNum(s.weight) + delta) * 10) / 10);
      triggerHaptic('light');
      playTapPop();
      persistActive();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-hz-rep]').forEach((b) => {
    b.addEventListener('click', () => {
      const [ei, si, delta] = b.dataset.hzRep.split(':').map(Number);
      const s = state.active?.exercises?.[ei]?.sets?.[si];
      if (!s) return;
      s.reps = Math.max(1, Math.round(toNum(s.reps) + delta));
      triggerHaptic('light');
      playTapPop();
      persistActive();
      renderWorkoutTab();
    });
  });

  bindActiveWorkoutEvents(el);
}

// ---------------- TAB 2: VERİ MERKEZİ (HISTORY) ----------------

export function renderHadsizHistoryTab(ctx) {
  const {
    state, esc, ICONS, calcSets, calcVolume, buildMonthlyBars,
    computeMuscleZoneBreakdown, computeMuscleRecoveryHours, getUnderworkedMuscles,
    renderMuscleRecoverySVG, renderRecoveryInspector, renderMuscleHeatmapSVG, renderHeatmapInspector,
    renderActivityCalendar, bindMuscleMapClicks, getSessionMuscleDots,
    openSessionModal, openCalendarModal, openExerciseProgressModal, triggerHaptic, playTapPop, renderHistoryTab,
  } = ctx;

  const el = document.getElementById('tab-history');
  if (!el) return;

  const all = state.workouts || [];
  const totalVol = all.reduce((s, w) => s + calcVolume(w), 0);
  const totalTons = (totalVol / 1000).toFixed(1);
  const totalSets = all.reduce((s, w) => s + calcSets(w), 0);
  const totalCardio = all.reduce((s, w) => s + (Number(w.cardio?.durationMin) || 0), 0);
  const carsLifted = Math.max(1, Math.round(totalVol / 1500));
  const elephantsLifted = Math.max(1, Math.round(totalVol / 6000));

  const shock = computeWeeklyShock(ctx);
  const curW = shock[shock.length - 1]?.vol || 0;
  const prevW = shock[shock.length - 2]?.vol || 0;
  const deltaPct = prevW > 0 ? Math.round(((curW - prevW) / prevW) * 100) : null;

  const leaders = computePRLeaders(ctx, 5);
  const maxRm = leaders[0]?.rm || 100;

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const recent7d = all.filter((w) => (w.date || '') >= cutoffStr);
  const weekBreakdown = computeMuscleZoneBreakdown(recent7d);
  const recovery = computeMuscleRecoveryHours(all);
  const underworked = getUnderworkedMuscles(weekBreakdown.counts);
  const bars = buildMonthlyBars(all);

  const renderRows = () => {
    const q = state.historyQuery.trim().toLowerCase();
    const filtered = q
      ? all.filter((w) =>
          (w.name || '').toLowerCase().includes(q) ||
          (w.date || '').includes(q) ||
          (w.exercises || []).some((e) => e.name.toLowerCase().includes(q))
        )
      : all;
    const visible = filtered.slice(0, state.historyLimit);
    if (!visible.length) return '<div class="hz-slab caption" style="text-align:center;">KAYIT BULUNAMADI.</div>';
    return `
      <div class="hz-stack" style="gap:8px;">
        ${visible.map((w) => {
          const p = (w.date || '').split('-');
          const day = p.length === 3 ? Number(p[2]) : '—';
          const mon = p.length === 3 ? (TR_MONTHS_SHORT[Number(p[1]) - 1] || '') : '';
          const cardioMin = Number(w.cardio?.durationMin) || 0;
          const dotsHtml = getSessionMuscleDots ? getSessionMuscleDots(w) : '';
          return `
            <button class="hz-log-row" type="button" data-open-session="${esc(w.id)}">
              <div class="hz-log-date">
                <div class="hz-log-day">${day}</div>
                <div class="hz-log-mon">${esc(mon)}</div>
              </div>
              <div style="min-width:0;">
                <div style="display:flex; align-items:center; gap:6px;">
                  <span style="font-family:var(--hz-cond); font-size:20px; font-weight:800; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(w.name)}</span>
                  ${w.prs > 0 ? '<span class="hz-stamp is-green" style="padding:1px 5px;">PR</span>' : ''}
                </div>
                <div style="font-family:var(--font-mono); font-size:10.5px; color:var(--text-2); display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin-top:2px;">
                  <span>${Number(w.durationMin) || 0} DK · ${calcSets(w)} SET</span>
                  ${cardioMin ? `<span class="hz-stamp is-green" style="padding:1px 5px; font-size:9px;">+${cardioMin}DK KARDİYO</span>` : ''}
                </div>
              </div>
              <div style="text-align:right; flex-shrink:0;">
                <div style="font-family:var(--hz-cond); font-size:21px; font-weight:800; line-height:1;">${calcVolume(w).toLocaleString('tr-TR')}</div>
                <div style="margin-top:3px; display:flex; justify-content:flex-end;">${dotsHtml}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
      ${filtered.length > visible.length ? `<button id="btnMoreHistory" class="btn btn-secondary btn-block" style="margin-top:10px;" type="button">DAHA FAZLA (${filtered.length - visible.length})</button>` : ''}
    `;
  };

  el.innerHTML = `
    <div class="hz-stack" style="padding-top:12px;">
      <!-- 01 // CAREER TONNAGE POSTER -->
      <div class="hz-slab hz-tonnage-poster">
        <div class="hz-watermark">KG</div>
        <div class="hz-bar-head" style="margin-bottom:6px;">
          <span class="hz-index-lbl"><strong>01</strong>KARİYER TONAJI</span>
          <span class="hz-stamp is-accent">ÖMÜR BOYU</span>
        </div>
        <div class="hz-mega-num">${totalTons}<span>TON</span></div>
        <div class="hz-mass-compare">≈ ${carsLifted.toLocaleString('tr-TR')} binek araç veya ${elephantsLifted.toLocaleString('tr-TR')} Afrika fili kaldırıldı</div>
        <div class="hz-tri-stats">
          <div class="hz-tri-cell">
            <div class="hz-tri-val">${all.length}</div>
            <div class="hz-tri-lbl">SEANS</div>
          </div>
          <div class="hz-tri-cell">
            <div class="hz-tri-val">${totalSets.toLocaleString('tr-TR')}</div>
            <div class="hz-tri-lbl">ÇALIŞMA SETİ</div>
          </div>
          <div class="hz-tri-cell">
            <div class="hz-tri-val">${totalCardio}</div>
            <div class="hz-tri-lbl">DK KARDİYO</div>
          </div>
        </div>
      </div>

      <!-- 02 // 8-WEEK SHOCKWAVE -->
      ${all.length ? `
        <div class="hz-slab">
          <div class="hz-bar-head" style="margin-bottom:4px;">
            <span class="hz-index-lbl"><strong>02</strong>8 HAFTALIK ŞOK DALGASI</span>
            ${deltaPct != null ? `<span class="hz-stamp ${deltaPct >= 0 ? 'is-green' : 'is-amber'}">${deltaPct >= 0 ? '+' : ''}${deltaPct}%</span>` : ''}
          </div>
          <div class="hz-shock-bars">
            ${shock.map((wk) => `
              <div class="hz-shock-col ${wk.latest ? 'is-latest' : ''}">
                <span style="font-family:var(--font-mono); font-size:9px; color:var(--text-3);">${esc(wk.short)}</span>
                <div class="hz-shock-stem" style="height:${wk.px}px;"></div>
                <span style="font-family:var(--font-mono); font-size:9px; color:${wk.latest ? 'var(--text)' : 'var(--text-3)'};">${esc(wk.label)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 03 // ANATOMY RADAR & CALENDAR -->
      ${bars.length ? `
        <div class="hz-slab">
          <div class="row-between" style="gap:8px; margin-bottom:10px;">
            <span class="hz-index-lbl"><strong>03</strong>ANATOMİ & TAKVİM</span>
            <div class="chart-mode-bar cols-3">
              <button class="chart-mode-btn ${state.historyChartMode === 'muscles' ? 'active' : ''}" type="button" data-hist-mode="muscles">Kaslar</button>
              <button class="chart-mode-btn ${state.historyChartMode === 'calendar' ? 'active' : ''}" type="button" data-hist-mode="calendar">Takvim</button>
              <button class="chart-mode-btn ${state.historyChartMode === 'monthly' ? 'active' : ''}" type="button" data-hist-mode="monthly">Aylık</button>
            </div>
          </div>
          ${state.historyChartMode === 'muscles' ? `
            <div class="muscle-sub-bar">
              <button class="muscle-sub-btn ${state.historyMuscleMode === 'recovery' ? 'active' : ''}" type="button" data-muscle-sub="recovery">Toparlanma</button>
              <button class="muscle-sub-btn ${state.historyMuscleMode === 'volume' ? 'active' : ''}" type="button" data-muscle-sub="volume">Hacim (7g)</button>
            </div>
            <div id="historyMuscleWrap" style="margin-top:6px;">
              ${state.historyMuscleMode === 'recovery' ? `
                ${renderMuscleRecoverySVG(recovery.hoursMap, { selectedZone: state.historySelectedMuscle, hint: !state.historySelectedMuscle })}
                ${renderRecoveryInspector(state.historySelectedMuscle, recovery)}
              ` : `
                ${renderMuscleHeatmapSVG(weekBreakdown.counts, { selectedZone: state.historySelectedMuscle, hint: !state.historySelectedMuscle })}
                ${renderHeatmapInspector(state.historySelectedMuscle, weekBreakdown, 'Son 7 günde çalışılmadı')}
                ${underworked.length && !state.historySelectedMuscle ? `
                  <div class="balance-radar-bar">${ICONS.target}<span>Bu hafta az çalışılan: <strong>${underworked.map((u) => esc(u.label)).join(', ')}</strong></span></div>
                ` : ''}
              `}
            </div>
          ` : state.historyChartMode === 'calendar' ? renderActivityCalendar(all) : `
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
      ` : ''}

      <!-- 04 // ZİRVE LİSTESİ (TOP 5 1RM) -->
      ${leaders.length ? `
        <div class="hz-slab">
          <div class="hz-bar-head">
            <span class="hz-index-lbl"><strong>04</strong>ZİRVE LİSTESİ</span>
            <span class="hz-stamp">TOP 5 · 1RM</span>
          </div>
          ${leaders.map((item, idx) => `
            <button class="hz-rank-row" style="display:block; padding:9px 0;" type="button" data-open-progress="${esc(item.name)}">
              <div style="display:flex; align-items:baseline; justify-content:space-between; gap:8px;">
                <span style="font-weight:700; font-size:13px;"><span style="font-family:var(--hz-cond); font-size:18px; color:var(--text-3); margin-right:6px;">0${idx + 1}</span>${esc(item.name)}</span>
                <span style="font-family:var(--hz-cond); font-size:21px; font-weight:800;">${item.rm} KG <span style="font-family:var(--font-mono); font-size:10px; color:var(--text-3);">${item.weight}×${item.reps}</span></span>
              </div>
              <div class="hz-pr-bar-track"><div class="hz-pr-bar-fill" style="width:${Math.max(18, Math.round((item.rm / maxRm) * 100))}%;"></div></div>
            </button>
          `).join('')}
        </div>
      ` : ''}

      <!-- 05 // ARCHIVE -->
      <div class="hz-bar-head" style="margin-bottom:0; padding-bottom:6px;">
        <span class="hz-index-lbl"><strong>05</strong>SEANS KAYITLARI</span>
      </div>
      <div class="field" style="margin:0;">
        <input id="historySearch" type="search" class="field-input" placeholder="Hareket veya tarih ara..." value="${esc(state.historyQuery)}" autocomplete="off" />
      </div>
      <div id="historyListWrap">${renderRows()}</div>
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
      wrap.innerHTML = renderRows();
      bindRows();
    });
  };
  bindRows();

  el.querySelectorAll('[data-open-progress]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openExerciseProgressModal(btn.dataset.openProgress, 'progress');
    });
  });

  el.querySelectorAll('.cal-cell[data-cal-date]').forEach((cell) => {
    cell.addEventListener('click', () => {
      const iso = cell.dataset.calDate;
      const matches = all.filter((w) => w.date === iso);
      if (!matches.length) return;
      triggerHaptic('light');
      playTapPop();
      if (matches.length === 1) openSessionModal(matches[0].id);
      else openCalendarModal(iso);
    });
  });

  el.querySelectorAll('[data-hist-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.historyChartMode = btn.dataset.histMode;
      triggerHaptic('light');
      renderHistoryTab();
    });
  });

  el.querySelectorAll('[data-muscle-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.historyMuscleMode = btn.dataset.muscleSub;
      state.historySelectedMuscle = null;
      triggerHaptic('light');
      renderHistoryTab();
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
      wrap.innerHTML = renderRows();
      bindRows();
    }
  });
}

// ---------------- TAB 3: HEDEF KİLİDİ (BODY) ----------------

export function renderHadsizBodyTab(ctx) {
  const {
    state, esc, todayStr, fmtShortDate, buildWeightSparkline,
    saveTodayMeasurement, openBodyModal, triggerHaptic, playTapPop,
  } = ctx;

  const el = document.getElementById('tab-body');
  if (!el) return;

  const data = state.measurements || {
    profile: { targetWeightKg: 98, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 },
    entries: [],
  };
  const entries = data.entries || [];
  const today = todayStr();
  const todayEntry = entries.find((e) => e.date === today) || {};
  const weightEntries = entries.filter((e) => e.weightKg != null);
  const curW = weightEntries[0] ? Number(weightEntries[0].weightKg) : null;
  const startW = weightEntries[weightEntries.length - 1] ? Number(weightEntries[weightEntries.length - 1].weightKg) : curW;
  const target = Number.isFinite(Number(data.profile?.targetWeightKg)) && Number(data.profile?.targetWeightKg) > 0
    ? Number(data.profile.targetWeightKg)
    : null;
  const diff = curW != null && target != null ? (curW - target).toFixed(1) : null;

  let pct = 0;
  if (curW != null && target != null && startW != null && startW !== target) {
    pct = Math.max(4, Math.min(100, Math.round(((startW - curW) / (startW - target)) * 100)));
  } else if (curW != null && target != null && curW <= target) {
    pct = 100;
  }

  const curProtein = Number(todayEntry.proteinG) || 0;
  const curWater = Number(todayEntry.waterL) || 0;
  const curSteps = Number(todayEntry.steps) || 0;
  const proteinGoal = Number(data.profile?.proteinGoalG) || 175;
  const waterGoal = Number(data.profile?.waterGoalL) || 3.0;
  const stepsGoal = Number(data.profile?.stepsGoal) || 8500;

  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));
  const waterPct = Math.min(100, Math.round((curWater / waterGoal) * 100));
  const stepsPct = Math.min(100, Math.round((curSteps / stepsGoal) * 100));

  el.innerHTML = `
    <div class="hz-stack" style="padding-top:12px;">
      <!-- 01 // TARGET LOCK WEIGHT POSTER -->
      <div class="hz-slab hz-tonnage-poster">
        <div class="hz-bar-head">
          <span class="hz-index-lbl"><strong>01</strong>KİLO PROTOKOLÜ</span>
          <button id="btnEditBodyGoals" class="hz-stamp is-accent" type="button" style="cursor:pointer;">${target ? `HEDEF ${esc(target)} KG` : 'HEDEF SEÇ'}</button>
        </div>
        <div class="hz-weight-row">
          <div class="hz-mega-num" style="margin:0;">${curW != null ? curW.toFixed(1) : '—'}<span>KG</span></div>
          ${diff != null ? `
            <div class="hz-weight-target">
              <small>${Number(diff) > 0 ? 'KALAN' : 'DURUM'}</small>
              ${Number(diff) > 0 ? `−${diff} KG` : 'HEDEFTE'}
            </div>
          ` : ''}
        </div>
        ${target != null && curW != null ? `
          <div style="margin:8px 0 10px;">
            <div style="display:flex; justify-content:space-between; font-family:var(--font-mono); font-size:10px; color:var(--text-3); margin-bottom:4px;">
              <span>BAŞLANGIÇ ${startW != null ? startW.toFixed(1) : '—'} KG</span>
              <span>HEDEF ${target.toFixed(1)} KG</span>
            </div>
            <div class="hz-meter-track"><div class="hz-meter-fill" style="width:${pct}%;"></div></div>
          </div>
        ` : ''}
        ${buildWeightSparkline(entries, target)}
      </div>

      <!-- 02 // STACKED TACTICAL FUEL BARS -->
      <div class="hz-fuel-stack">
        <div class="hz-fuel-bar-row">
          <div class="hz-fuel-left">
            <div class="hz-fuel-meta">
              <span class="hz-fuel-name">02 // PROTEİN · %${proteinPct}</span>
              <span class="hz-fuel-reading">${curProtein}G<span>/ ${esc(proteinGoal)}G</span></span>
            </div>
            <div class="hz-meter-track"><div class="hz-meter-fill" style="width:${proteinPct}%;"></div></div>
          </div>
          <button class="hz-fuel-trigger" id="btnQuickProtein" type="button">+30G</button>
        </div>

        <div class="hz-fuel-bar-row">
          <div class="hz-fuel-left">
            <div class="hz-fuel-meta">
              <span class="hz-fuel-name">SU & ELEKTROLİT · %${waterPct}</span>
              <span class="hz-fuel-reading">${curWater.toFixed(1)}L<span>/ ${esc(waterGoal)}L</span></span>
            </div>
            <div class="hz-meter-track"><div class="hz-meter-fill is-water" style="width:${waterPct}%;"></div></div>
          </div>
          <button class="hz-fuel-trigger" id="btnQuickWater" type="button">+0.5L</button>
        </div>

        <div class="hz-fuel-bar-row">
          <div class="hz-fuel-left">
            <div class="hz-fuel-meta">
              <span class="hz-fuel-name">GÜNLÜK ADIM · %${stepsPct}</span>
              <span class="hz-fuel-reading">${curSteps.toLocaleString('tr-TR')}<span>/ ${stepsGoal.toLocaleString('tr-TR')}</span></span>
            </div>
            <div class="hz-meter-track"><div class="hz-meter-fill is-steps" style="width:${stepsPct}%;"></div></div>
          </div>
          <button class="hz-fuel-trigger" id="btnQuickSteps" type="button">+1.5K</button>
        </div>
      </div>

      <button id="btnOpenBodyModal" class="hz-big-cta" type="button">
        <span>SABAH TARTIMI & BEL GİR</span>
        <span>▸▸</span>
      </button>

      <div class="hz-bar-head" style="margin-bottom:0; padding-bottom:6px;">
        <span class="hz-index-lbl"><strong>03</strong>ÖLÇÜM KAYITLARI</span>
      </div>
      <div class="inset-list" style="margin-bottom:0;">
        ${entries.length === 0 ? '<div class="inset-row static caption">Henüz kayıt yok.</div>' : entries.slice(0, 15).map((e) => `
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
            <span class="row-right mono" style="color:var(--text);">${e.weightKg != null ? `${e.estimated ? '~' : ''}${esc(e.weightKg)} kg` : '—'}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  el.querySelector('#btnQuickProtein')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ proteinG: curProtein + 30 });
  });
  el.querySelector('#btnQuickWater')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ waterL: Math.round((curWater + 0.5) * 100) / 100 });
  });
  el.querySelector('#btnQuickSteps')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ steps: curSteps + 1500 });
  });
  el.querySelector('#btnOpenBodyModal')?.addEventListener('click', () => openBodyModal(false));
  el.querySelector('#btnEditBodyGoals')?.addEventListener('click', () => openBodyModal(true));
}
