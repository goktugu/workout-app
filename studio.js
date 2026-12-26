// KADANS · ATELIER UI Module (v34)
// Brand-new modular interface layer sharing 100% of KADANS state, sync, push, audio, and modals.

const TR_MONTHS_SHORT = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

const MAJOR_MUSCLE_GROUPS = [
  { key: 'chest', label: 'Göğüs', zones: ['chest'] },
  { key: 'back', label: 'Sırt', zones: ['lats', 'mid_back', 'traps'] },
  { key: 'shoulders', label: 'Omuz', zones: ['front_delts', 'side_delts', 'rear_delts'] },
  { key: 'legs', label: 'Bacak', zones: ['quads', 'hamstrings', 'glutes'] },
  { key: 'biceps', label: 'Biceps', zones: ['biceps'] },
  { key: 'triceps', label: 'Triceps', zones: ['triceps'] },
];

// ---------------- Shared Dual-UI Switcher (Works in BOTH Classic & Atelier) ----------------

export function renderUiModeSwitcherHTML(currentUi = 'atelier') {
  const mode = currentUi === 'classic' || currentUi === 'apex' ? currentUi : 'atelier';
  const isAtelier = mode === 'atelier';
  const isClassic = mode === 'classic';
  const isApex = mode === 'apex';
  return `
    <div class="ui-switch-section">
      <div class="ui-switch-head">
        <span class="ui-switch-title">Arayüz Tasarımı</span>
        <span class="ui-switch-badge">3 Tasarım · Anında</span>
      </div>
      <div class="ui-switch-grid cols-3">
        <button class="ui-mode-card ${isAtelier ? 'active' : ''}" type="button" aria-pressed="${isAtelier}" data-pick-ui="atelier">
          <span class="ui-mode-preview" aria-hidden="true">
            <span class="ui-prev-row">
              <span class="ui-prev-pill accent" style="width:36%;"></span>
              <span class="ui-prev-pill" style="width:22%; margin-left:auto;"></span>
            </span>
            <span class="ui-prev-card">
              <span class="ui-prev-pill" style="width:52%;"></span>
              <span class="ui-prev-pill accent" style="width:24%; height:10px;"></span>
            </span>
            <span class="ui-prev-dock">
              <span class="ui-prev-dock-dot accent"></span>
              <span class="ui-prev-dock-dot"></span>
              <span class="ui-prev-dock-dot"></span>
              <span class="ui-prev-dock-dot"></span>
            </span>
          </span>
          <span class="ui-mode-meta">
            <span class="ui-mode-name-row">
              <span class="ui-mode-name">Atelier</span>
              ${isAtelier ? '<span class="ui-mode-check">✓</span>' : ''}
            </span>
            <span class="ui-mode-sub">Odak kokpiti &amp; kapsül dock</span>
          </span>
        </button>

        <button class="ui-mode-card ${isClassic ? 'active' : ''}" type="button" aria-pressed="${isClassic}" data-pick-ui="classic">
          <span class="ui-mode-preview" aria-hidden="true">
            <span class="ui-prev-row">
              <span class="ui-prev-pill" style="width:48%;"></span>
            </span>
            <span class="ui-prev-card" style="height:24px;">
              <span class="ui-prev-pill" style="width:65%;"></span>
            </span>
            <span class="ui-prev-classic-bar">
              <span class="ui-prev-dock-dot accent"></span>
              <span class="ui-prev-dock-dot"></span>
              <span class="ui-prev-dock-dot"></span>
              <span class="ui-prev-dock-dot"></span>
            </span>
          </span>
          <span class="ui-mode-meta">
            <span class="ui-mode-name-row">
              <span class="ui-mode-name">Klasik</span>
              ${isClassic ? '<span class="ui-mode-check">✓</span>' : ''}
            </span>
            <span class="ui-mode-sub">v1 · Kompakt KADANS</span>
          </span>
        </button>

        <button class="ui-mode-card ${isApex ? 'active' : ''}" type="button" aria-pressed="${isApex}" data-pick-ui="apex">
          <span class="ui-mode-preview ui-prev-apex" aria-hidden="true">
            <span class="ui-prev-apex-head">
              <span class="ui-prev-apex-bar"></span>
              <span class="ui-prev-apex-dot"></span>
            </span>
            <span class="ui-prev-apex-box">
              <span class="ui-prev-pill" style="width:48%; background:rgba(255,255,255,0.6);"></span>
              <span class="ui-prev-pill" style="width:26%; height:7px; background:#ff2247; border-radius:1px;"></span>
            </span>
            <span class="ui-prev-apex-segs">
              <span class="ui-prev-apex-seg"></span>
              <span class="ui-prev-apex-seg"></span>
              <span class="ui-prev-apex-seg"></span>
              <span class="ui-prev-apex-seg"></span>
              <span class="ui-prev-apex-seg dim"></span>
            </span>
          </span>
          <span class="ui-mode-meta">
            <span class="ui-mode-name-row">
              <span class="ui-mode-name">Apex</span>
              ${isApex ? '<span class="ui-mode-check">✓</span>' : ''}
            </span>
            <span class="ui-mode-sub">Taktik HUD &amp; telemetri</span>
          </span>
        </button>
      </div>
    </div>
  `;
}

export function bindUiModeSwitcher(root, onSelect) {
  if (!root) return;
  root.querySelectorAll('[data-pick-ui]').forEach((btn) => {
    btn.addEventListener('click', () => onSelect(btn.dataset.pickUi));
  });
}

// ---------------- Atelier Analytics Helpers ----------------

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

function computeReadinessSummary(ctx) {
  const { state, computeMuscleRecoveryHours } = ctx;
  const workouts = state.workouts || [];
  if (!workouts.length) {
    return {
      score: 100,
      headline: 'İlk seansa tamamen hazırsın',
      sub: 'Tüm kas grupları taze · Ritim başlatmak için harika bir gün',
      freshLabels: ['Göğüs', 'Sırt', 'Bacak'],
    };
  }

  const recovery = computeMuscleRecoveryHours(workouts);
  const hoursMap = recovery.hoursMap || {};
  const groupScores = MAJOR_MUSCLE_GROUPS.map((g) => {
    let minH = Infinity;
    for (const z of g.zones) {
      const h = hoursMap[z];
      if (typeof h === 'number' && Number.isFinite(h)) {
        minH = Math.min(minH, h);
      }
    }
    const pct = minH === Infinity ? 100 : Math.min(100, Math.round((minH / 48) * 100));
    return { ...g, hours: minH, pct };
  });

  const avgScore = Math.round(groupScores.reduce((s, g) => s + g.pct, 0) / groupScores.length);
  const fresh = groupScores.filter((g) => g.pct >= 88).map((g) => g.label);
  const recovering = groupScores.filter((g) => g.pct < 65).map((g) => g.label);

  let headline = 'Yüksek hazırlık · Basmaya hazır';
  if (avgScore < 65) headline = 'Aktif toparlanma önerilir';
  else if (avgScore < 82) headline = 'Dengeli toparlanma · Taze bölge seç';

  const parts = [];
  if (fresh.length) parts.push(`Taze: ${fresh.slice(0, 3).join(', ')}`);
  if (recovering.length) parts.push(`Dinleniyor: ${recovering.slice(0, 2).join(', ')}`);
  const sub = parts.join(' · ') || 'Tüm ana bölgeler toparlanmış';

  return { score: avgScore, headline, sub, freshLabels: fresh };
}

function computeRecentStrengthGains(ctx) {
  const { state, est1RM, toNum = (v) => Number(String(v ?? '').replace(',', '.')) || 0, normalizeSetType } = ctx;
  const workouts = state.workouts || [];
  const historyByEx = new Map();

  for (const w of workouts) {
    const sessionBestByEx = new Map();
    for (const ex of w.exercises || []) {
      if (!ex?.name) continue;
      const working = (ex.sets || []).filter((s) => {
        const isWarmup = normalizeSetType ? normalizeSetType(s) === 'warmup' : Boolean(s.warmup);
        return !isWarmup && s.done !== false && toNum(s.weight) > 0 && toNum(s.reps) > 0;
      });
      if (!working.length) continue;
      let cur = sessionBestByEx.get(ex.name) || null;
      for (const s of working) {
        const wVal = toNum(s.weight);
        const rVal = toNum(s.reps);
        const rm = est1RM(wVal, rVal);
        if (!cur || rm > cur.rm) {
          cur = { date: w.date || '', weight: wVal, reps: rVal, rm };
        }
      }
      if (cur) sessionBestByEx.set(ex.name, cur);
    }
    for (const [exName, cur] of sessionBestByEx.entries()) {
      if (!historyByEx.has(exName)) historyByEx.set(exName, []);
      historyByEx.get(exName).push(cur);
    }
  }

  const gains = [];
  for (const [name, rawList] of historyByEx.entries()) {
    const list = [...rawList].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    if (list.length < 2) continue;
    const latest = list[0];
    const prev = list[1];
    const deltaRm = Math.round((latest.rm - prev.rm) * 10) / 10;
    const deltaW = Math.round((latest.weight - prev.weight) * 10) / 10;
    if (deltaRm > 0) {
      gains.push({
        name,
        latest,
        prev,
        deltaRm,
        deltaW,
      });
    }
  }

  gains.sort((a, b) => (b.latest.date || '').localeCompare(a.latest.date || '') || b.deltaRm - a.deltaRm);
  return gains.slice(0, 3);
}

function computePRLeaderboard(ctx) {
  const { state, est1RM, toNum = (v) => Number(String(v ?? '').replace(',', '.')) || 0, normalizeSetType } = ctx;
  const bestByEx = new Map();
  for (const w of state.workouts || []) {
    for (const ex of w.exercises || []) {
      if (!ex?.name) continue;
      for (const s of ex.sets || []) {
        const isWarmup = normalizeSetType ? normalizeSetType(s) === 'warmup' : Boolean(s.warmup);
        if (isWarmup || s.done === false) continue;
        const wVal = toNum(s.weight);
        const rVal = toNum(s.reps);
        const rawRm = est1RM(wVal, rVal);
        if (rawRm <= 0) continue;
        const cur = bestByEx.get(ex.name);
        if (!cur || rawRm > cur.rawRm) {
          bestByEx.set(ex.name, {
            name: ex.name,
            rawRm,
            rm: Math.round(rawRm),
            weight: wVal,
            reps: rVal,
            date: w.date,
          });
        }
      }
    }
  }
  return Array.from(bestByEx.values())
    .sort((a, b) => b.rawRm - a.rawRm)
    .slice(0, 5);
}

function computeWeeklyVolumeTrend(ctx) {
  const { state, calcVolume, getMondayIso } = ctx;
  const now = new Date();
  const weeks = [];
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const curMonIso = getMondayIso(todayIso);
  const [cy, cm, cd] = curMonIso.split('-').map(Number);
  const curMon = new Date(cy, cm - 1, cd);

  for (let i = 7; i >= 0; i--) {
    const d = new Date(curMon);
    d.setDate(curMon.getDate() - i * 7);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const lbl = `${d.getDate()}/${d.getMonth() + 1}`;
    weeks.push({ monIso: iso, label: lbl, volume: 0, count: 0, latest: i === 0 });
  }

  const byMon = new Map(weeks.map((w) => [w.monIso, w]));
  for (const w of state.workouts || []) {
    if (!w.date) continue;
    const mon = getMondayIso(w.date);
    const bucket = byMon.get(mon);
    if (bucket) {
      bucket.volume += calcVolume(w);
      bucket.count += 1;
    }
  }

  const maxVol = Math.max(1000, ...weeks.map((w) => w.volume));
  for (const w of weeks) {
    w.px = w.volume > 0 ? Math.max(10, Math.round((w.volume / maxVol) * 62)) : 4;
    w.shortVol = w.volume >= 1000 ? `${(w.volume / 1000).toFixed(1)}t` : (w.volume > 0 ? `${w.volume}` : '—');
  }
  return weeks;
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

// ---------------- Atelier Top Header ----------------

export function renderAtelierHeader(ctx) {
  const { state, esc, formatHeaderDate, SVG_SYNC, hasGitHubConfig, hasAnyPending, switchTab, showToast, pushPendingToGitHub, pullFromGitHub, finishActiveWorkout, persistActive, cycleUiMode } = ctx;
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
    left.innerHTML = `<input id="headerWorkoutName" class="header-inline-input" value="${esc(state.active.name)}" aria-label="Antrenman adı" title="Antrenman adını düzenle" />`;
    right.innerHTML = `<button id="headerFinishBtn" class="header-finish-btn" type="button">Bitir</button>`;
    document.getElementById('headerWorkoutName')?.addEventListener('input', (e) => {
      state.active.name = e.target.value;
      persistActive();
    });
    document.getElementById('headerFinishBtn')?.addEventListener('click', finishActiveWorkout);
    return;
  }

  const tabMeta = {
    workout: { eyebrow: formatHeaderDate(), title: 'KADANS', isBrand: true },
    history: { eyebrow: 'PERFORMANS & ARŞİV', title: 'Geçmiş' },
    body: { eyebrow: 'BESLENME & KİLO', title: 'Ölçüm' },
    settings: { eyebrow: 'SİSTEM & TEMA', title: 'Ayarlar' },
  }[state.tab] || { eyebrow: formatHeaderDate(), title: 'KADANS', isBrand: true };

  left.innerHTML = `
    <div class="at-top-brand">
      <span class="at-top-eyebrow">${esc(tabMeta.eyebrow)}</span>
      <h1 id="headerTitle" class="at-top-title">
        ${tabMeta.isBrand ? '<span class="at-top-mark" aria-hidden="true">K</span>' : ''}
        <span>${esc(tabMeta.title)}</span>
      </h1>
    </div>
  `;

  right.innerHTML = `
    <button id="btnQuickUiSwitch" class="ui-quick-pill" type="button" title="Arayüz değiştir" aria-label="Atelier arayüz, değiştirmek için dokun">
      <span class="ui-quick-dot" aria-hidden="true"></span>
      <span>Atelier</span>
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
      showToast('Veriler bu cihazda saklanıyor · Yedek için Ayarlar');
    } else if (hasAnyPending()) {
      pushPendingToGitHub(false);
    } else {
      pullFromGitHub(false);
    }
  });
}

// ---------------- TAB 1: WORKOUT (IDLE HOME + ACTIVE FOCUS COCKPIT) ----------------

export function renderAtelierWorkoutTab(ctx) {
  const el = document.getElementById('tab-workout');
  if (!el) return;
  if (!ctx.state.active) {
    renderAtelierHome(el, ctx);
  } else {
    renderAtelierActiveCockpit(el, ctx);
  }
}

function renderAtelierHome(el, ctx) {
  const {
    state, esc, ICONS, SVG_CHEV, MUSCLE_COLORS,
    getCurrentWeekDays, computeWeeklyStreak, getActiveHomeTip, isTipFav, toggleTipFav, pickRandomTip,
    getTemplateAnatomy, getTemplateLastDoneLabel, getTemplateMuscleDots, renderMiniMusclePreviewSVG,
    startWorkoutFromTemplate, openCalendarModal, openTipsModal, openRoutineModal, openExerciseProgressModal,
    switchTab, saveTodayMeasurement, todayStr, triggerHaptic, playTapPop, renderWorkoutTab,
  } = ctx;

  const templates = state.catalog?.templates || [];
  const weekDays = getCurrentWeekDays();
  const weekCount = weekDays.filter((d) => d.trained).length;
  const weeklyStreak = computeWeeklyStreak(state.workouts || [], 3);
  const tip = state.config.showTips !== false ? getActiveHomeTip() : null;
  const tipFav = tip ? isTipFav(tip.id) : false;

  const readiness = computeReadinessSummary(ctx);
  const rCirc = 2 * Math.PI * 22;
  const rOffset = rCirc * (1 - readiness.score / 100);

  // Daily fuel state
  const defProf = ctx.DEFAULT_MEASUREMENT_PROFILE || { targetWeightKg: null, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 };
  const mData = state.measurements || { profile: { ...defProf }, entries: [] };
  const today = todayStr();
  const todayEntry = (mData.entries || []).find((e) => e.date === today) || {};
  const curProtein = Number(todayEntry.proteinG) || 0;
  const curWater = Number(todayEntry.waterL) || 0;
  const proteinGoal = Number(mData.profile?.proteinGoalG) || defProf.proteinGoalG;
  const waterGoal = Number(mData.profile?.waterGoalL) || defProf.waterGoalL;
  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));
  const waterPct = Math.min(100, Math.round((curWater / waterGoal) * 100));

  // Recent strength leaps
  const gains = computeRecentStrengthGains(ctx);

  const featured = templates[0] || null;
  const others = templates.slice(1);
  const heroMeta = featured ? getTemplateAnatomy(featured) : null;
  const previewPills = featured ? getRoutinePreviewPills(featured, ctx) : [];
  const extraExerciseCount = featured ? Math.max(0, (featured.exercises || []).length - previewPills.length) : 0;
  const isLightTheme = state.config.theme === 'daylight' || state.config.theme === 'manifesto';

  el.innerHTML = `
    <div class="at-stack">
      <!-- 1. Readiness & Recovery Pulse Card -->
      <div class="at-card at-readiness">
        <div class="at-readiness-ring" role="img" aria-label="Hazırlık skoru yüzde ${readiness.score}">
          <svg viewBox="0 0 54 54" aria-hidden="true">
            <circle class="at-ring-track" cx="27" cy="27" r="22"></circle>
            <circle class="at-ring-prog" cx="27" cy="27" r="22" stroke-dasharray="${rCirc.toFixed(1)}" stroke-dashoffset="${rOffset.toFixed(1)}"></circle>
          </svg>
          <span class="at-readiness-pct" aria-hidden="true">%${readiness.score}</span>
        </div>
        <div class="at-readiness-body">
          <div class="at-readiness-title">${esc(getTimeGreeting())} · ${esc(readiness.headline)}</div>
          <div class="at-readiness-sub">${esc(readiness.sub)}</div>
        </div>
      </div>

      <!-- 2. Next-Session Spotlight Card -->
      ${featured ? `
        <div class="at-card at-spotlight">
          <div class="at-spot-top">
            <div class="at-spot-main">
              <div class="at-spot-tag">${ICONS.target}<span>${esc(featured.tag || 'Sıradaki')}</span></div>
              <h2 class="at-spot-title">${esc(featured.name)}</h2>
              <div class="at-spot-stats">
                <span>${heroMeta.estMin} dk</span>
                <span aria-hidden="true">·</span>
                <span>${(featured.exercises || []).length} hareket</span>
                <span aria-hidden="true">·</span>
                <span>${heroMeta.totalSets} set</span>
              </div>
            </div>
            <div class="at-spot-anatomy" aria-hidden="true">
              ${renderMiniMusclePreviewSVG(heroMeta.primary, heroMeta.secondary, { bare: true, darkSurface: !isLightTheme })}
            </div>
          </div>

          ${previewPills.length ? `
            <div class="at-spot-weights">
              ${previewPills.map((p) => `
                <span class="at-weight-pill">
                  <span>${esc(p.name)}</span>
                  ${p.weight ? `<strong>${esc(p.weight)} kg</strong>` : ''}
                </span>
              `).join('')}
              ${extraExerciseCount > 0 ? `<span class="at-weight-pill is-more">+${extraExerciseCount} hareket</span>` : ''}
            </div>
          ` : ''}

          <button class="at-launch-btn" type="button" data-start-template="${esc(featured.id)}">
            <span>Antrenmana Başla</span>
            <span class="at-launch-arrow">${ICONS.play}</span>
          </button>
        </div>
      ` : `
        <div class="at-card at-spotlight">
          <div class="at-spot-tag">BAŞLANGIÇ</div>
          <h2 class="at-spot-title">İlk Rutinini Oluştur</h2>
          <p class="at-readiness-sub" style="margin:0 0 14px;">KADANS tamamen çevrimdışı çalışır. İlk rutinini hemen kurabilir, serbest başlayabilir veya GitHub'a bağlanabilirsin.</p>
          <button class="at-launch-btn" id="btnCreateFirstRoutine" type="button">
            <span>İlk Rutinini Oluştur</span>
            <span class="at-launch-arrow">${ICONS.plus}</span>
          </button>
          <div class="grid-2" style="margin-top:10px;">
            <button class="btn btn-secondary btn-sm" id="btnStartEmptyHero" type="button">Serbest Antrenman</button>
            <button class="btn btn-tinted btn-sm" id="btnGoSync" type="button">GitHub Bağla</button>
          </div>
        </div>
      `}

      <!-- 3. 7-Day Cadence Bar Card -->
      <button class="at-card at-cadence-btn" id="btnOpenCalendar" type="button" aria-label="Antrenman takvimini aç">
        <span class="at-card-head" style="margin-bottom:4px;">
          <span class="at-kicker">${ICONS.calendar}<span>Haftalık Ritim</span></span>
          <span style="display:inline-flex; align-items:center; gap:6px;">
            ${weeklyStreak >= 1 ? `<span class="at-chip is-amber">${ICONS.flame}<span>${weeklyStreak} hafta seri</span></span>` : ''}
            <span class="at-chip ${weekCount >= 3 ? 'is-green' : ''}">${weekCount} / 3</span>
          </span>
        </span>
        <span class="at-cadence-bars">
          ${weekDays.map((d) => {
            const pct = d.trained ? 100 : 10;
            return `
              <span class="at-cad-col ${d.trained ? 'is-trained' : ''} ${d.isToday ? 'is-today' : ''}">
                <span class="at-cad-track">
                  <span class="at-cad-fill" style="height:${pct}%;"></span>
                </span>
                <span class="at-cad-lbl">${esc(d.label)}</span>
              </span>
            `;
          }).join('')}
        </span>
      </button>

      <!-- 4. Live Daily Fuel Strip (Protein & Water Right on Home) -->
      <div class="at-fuel-row">
        <div class="at-fuel-tile">
          <div class="at-fuel-top">
            <span class="at-kicker">${ICONS.flame}<span>Protein</span></span>
            <span class="at-chip ${proteinPct >= 100 ? 'is-green' : ''}">${proteinPct}%</span>
          </div>
          <div>
            <div class="at-fuel-val">${curProtein}g</div>
            <div class="at-fuel-goal">Hedef ${esc(proteinGoal)} g</div>
          </div>
          <div class="at-fuel-bar"><div class="at-fuel-fill protein" style="width:${proteinPct}%;"></div></div>
          <button class="at-fuel-btn" id="btnHomeQuickProtein" type="button">+30 g ekle</button>
        </div>

        <div class="at-fuel-tile">
          <div class="at-fuel-top">
            <span class="at-kicker">${ICONS.water}<span>Su</span></span>
            <span class="at-chip ${waterPct >= 100 ? 'is-blue' : ''}">${waterPct}%</span>
          </div>
          <div>
            <div class="at-fuel-val">${curWater.toFixed(1)}L</div>
            <div class="at-fuel-goal">Hedef ${esc(waterGoal)} L</div>
          </div>
          <div class="at-fuel-bar"><div class="at-fuel-fill water" style="width:${waterPct}%;"></div></div>
          <button class="at-fuel-btn" id="btnHomeQuickWater" type="button">+0.5 L ekle</button>
        </div>
      </div>

      <!-- 5. Recent Strength Momentum / Gains Card -->
      ${gains.length ? `
        <div class="at-card">
          <div class="at-card-head">
            <span class="at-kicker">${ICONS.bolt}<span>Güç Sıçramaları</span></span>
            <span class="at-chip is-green">Tahmini 1RM</span>
          </div>
          <div class="at-gain-list">
            ${gains.map((g) => `
              <button class="at-gain-row" type="button" data-open-progress="${esc(g.name)}">
                <span style="min-width:0; flex:1; display:block;">
                  <span class="at-gain-name" style="display:block;">${esc(g.name)}</span>
                  <span class="at-gain-sub" style="display:block;">${esc(g.latest.weight)} kg × ${esc(g.latest.reps)} · 1RM ${esc(Math.round(g.latest.rm))} kg</span>
                </span>
                <span class="at-gain-delta">+${esc(g.deltaRm)} kg</span>
              </button>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 6. Horizontal Swipeable Routine Deck -->
      ${(others.length > 0 || featured) ? `
        <div class="at-section-bar">
          <span class="at-section-title">${others.length > 0 ? 'Diğer Rutinler' : 'Hızlı Başlat'}</span>
          <button id="btnOpenRoutineManager" class="at-link-btn" type="button">${ICONS.edit}<span>Düzenle</span></button>
        </div>
        <div class="at-deck-scroll">
          ${others.map((t) => {
            const lastLbl = getTemplateLastDoneLabel(t);
            const dotsHtml = getTemplateMuscleDots ? getTemplateMuscleDots(t) : '';
            return `
              <button class="at-deck-card" type="button" data-start-template="${esc(t.id)}">
                <span class="at-card-head" style="margin-bottom:0; width:100%;">
                  <span class="at-chip">${esc(t.tag || 'Plan')}</span>
                  <span class="at-dot-strip">${dotsHtml}</span>
                </span>
                <span style="display:block; width:100%;">
                  <span class="at-deck-name" style="display:block;">${esc(t.name)}</span>
                  <span class="at-deck-meta" style="display:block;">${(t.exercises || []).length} hareket${lastLbl ? ` · ${esc(lastLbl)}` : ''}</span>
                </span>
              </button>
            `;
          }).join('')}
          <button class="at-deck-card is-empty" id="btnStartEmpty" type="button">
            ${ICONS.plus}
            <span style="font-size:13px; font-weight:700;">Serbest Antrenman</span>
          </button>
        </div>
      ` : ''}

      <!-- 7. Editorial Coach Insight Card -->
      ${tip ? `
        <div class="at-card at-insight-card">
          <div class="at-card-head" style="margin-bottom:8px;">
            <span class="at-kicker">${ICONS.spark}<span>${esc(tip.cat || 'Püf Noktası')}</span></span>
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

  el.querySelector('#btnCreateFirstRoutine')?.addEventListener('click', () => openRoutineModal('__new__'));
  el.querySelector('#btnStartEmptyHero')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
  el.querySelector('#btnGoSync')?.addEventListener('click', () => switchTab('settings'));
  el.querySelector('#btnOpenCalendar')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    openCalendarModal();
  });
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
  el.querySelectorAll('[data-open-progress]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openExerciseProgressModal(btn.dataset.openProgress, 'stats');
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

// ---------------- ACTIVE WORKOUT: ATELIER FOCUS COCKPIT ----------------

function renderExerciseCardHTML(ex, exIdx, ctx, { showNudgeBar = false, showStageNav = false } = {}) {
  const {
    state, esc, ICONS, SVG_CHECK, SVG_X, SVG_CHEV, toNum,
    getExerciseInfo, getLastPerformance, getProgressiveOverloadCoach, getExerciseSetupNote, getLivePeakPR,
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
      ? `${workDone.length} set${topW ? ` · ${topW} kg` : ''}`
      : `${workDone.length}/${workTotal} set${topW ? ` · ${topW} kg` : ''}`;
    return `
      <button class="ex-collapsed ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}" type="button" data-toggle-collapse="${exIdx}">
        <span style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
          <span class="ex-done-dot ${dotCls}">${allDone ? SVG_CHECK : ''}</span>
          ${inSuperset ? '<span class="ss-mini-badge">SS</span>' : ''}
          <span style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(ex.name)}</span>
          ${hasPR ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
        </span>
        <span class="row-right mono" style="font-size:12.5px;">${setLabel} ${SVG_CHEV}</span>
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

  const metaBits = [];
  if (last?.top) metaBits.push(`Son ${last.top.weight}×${last.top.reps}`);
  else if (info.targetW1) metaBits.push(`Hedef ${info.targetW1} kg`);
  const livePR = getLivePeakPR(ex.name, info);
  if (livePR) metaBits.push(`PR ${livePR.weight}×${livePR.reps}`);
  const peakRec = getExercisePeakRecovery ? getExercisePeakRecovery(ex, info, last) : null;
  if (peakRec) metaBits.push(peakRec.label);

  const firstUndoneIdx = ex.sets.findIndex((x) => !x.done);
  const targetNudgeIdx = firstUndoneIdx >= 0 ? firstUndoneIdx : ex.sets.length - 1;
  const nudgeStep = info.equipment === 'Dumbbell' ? 1 : 2.5;

  const hasWarmup = ex.sets.some((s) => s.warmup);
  const hasAnyDone = ex.sets.some((s) => !s.warmup && s.done);
  let workNum = 0;
  const rows = ex.sets.map((s, setIdx) => {
    const isWarm = Boolean(s.warmup || s.setType === 'warmup');
    const isDrop = !isWarm && s.setType === 'drop';
    if (!isWarm && !isDrop) workNum++;
    const badge = getSetBadgeDisplay
      ? getSetBadgeDisplay(s, workNum, false)
      : { type: isWarm ? 'warmup' : 'normal', cls: isWarm ? 'warmup' : '', code: isWarm ? 'W' : String(workNum), label: isWarm ? 'ısınma seti' : `Set ${workNum}` };
    const prevSet = (!isWarm && badge.type !== 'drop') ? last?.sets?.[workNum - 1] : null;
    const prevTxt = isWarm ? 'Isınma' : (badge.type === 'drop' ? 'Drop' : (prevSet ? `${prevSet.weight}×${prevSet.reps}` : '—'));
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
    <div class="ex-block ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}" style="margin-bottom:0;">
      ${inSuperset ? `<div class="ss-banner-row"><span class="ss-mini-badge">SÜPER SET</span><span class="caption">${ssLinkedNext ? 'Sonraki hareketle bağlı' : 'Önceki hareketle bağlı'}</span></div>` : ''}
      <div class="ex-block-head">
        <div class="ex-head-main">
          <button class="ex-name-btn" type="button" data-open-progress="${esc(ex.name)}">
            <span class="ex-name">${esc(ex.name)}</span>
            <span class="ex-info-badge" aria-hidden="true">i</span>
          </button>
          ${metaBits.length ? `<div class="ex-history-line mono">${esc(metaBits.join(' · '))}</div>` : ''}
        </div>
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
          <span>Koç: ${esc(coach.text)}</span>
        </button>
      ` : ''}

      ${showNudgeBar && targetNudgeIdx >= 0 ? (() => {
        const targetSet = ex.sets[targetNudgeIdx];
        let targetLbl = 'Son';
        if (targetSet?.warmup) {
          targetLbl = 'Isınma';
        } else {
          let wIdx = 0;
          for (let k = 0; k <= targetNudgeIdx; k++) {
            if (!ex.sets[k]?.warmup) wIdx++;
          }
          targetLbl = `Set ${wIdx}`;
        }
        return `
        <div class="at-nudge-bar">
          <span class="at-nudge-lbl">Hızlı KG · ${targetLbl}</span>
          <div class="at-nudge-btns">
            <button class="at-nudge-btn" type="button" data-nudge-weight="${exIdx}:${targetNudgeIdx}:${-nudgeStep}">−${nudgeStep}</button>
            <button class="at-nudge-btn" type="button" data-nudge-weight="${exIdx}:${targetNudgeIdx}:${nudgeStep}">+${nudgeStep}</button>
            <button class="at-nudge-btn" type="button" data-nudge-weight="${exIdx}:${targetNudgeIdx}:${nudgeStep * 2}">+${nudgeStep * 2}</button>
          </div>
        </div>
      `;
      })() : ''}

      <div class="set-head">
        <span>Set</span>
        <span>Önceki</span>
        <span>KG</span>
        <span>Tekrar</span>
        <span></span>
        <span></span>
      </div>
      ${rows}

      ${renderExerciseRpeBarHTML ? renderExerciseRpeBarHTML(ex, exIdx) : ''}

      <div class="ex-add-row">
        <button class="btn btn-tinted btn-sm" style="flex:1;" type="button" data-add-set="${exIdx}">+ Set</button>
        <button class="btn btn-tinted btn-sm" type="button" data-add-drop="${exIdx}" title="Ağırlığı ~%20 düşürerek Drop Set (D) ekle">+ Drop</button>
        <button class="btn btn-tinted btn-sm" type="button" data-add-warmup="${exIdx}" ${hasWarmup || hasAnyDone ? 'disabled' : ''} title="${hasWarmup ? 'Isınma seti zaten var' : 'Isınma seti ekle'}">+ Isınma</button>
        ${(!showStageNav && allDone) ? `<button class="btn btn-sm btn-close-ex" type="button" data-toggle-collapse="${exIdx}">✓ Kapat</button>` : ''}
      </div>

      ${showStageNav ? `
        <div class="at-focus-nav">
          <button class="at-stage-nav-btn" type="button" data-focus-step="-1" ${exIdx <= 0 ? 'disabled' : ''}>← Önceki</button>
          <button class="at-stage-nav-btn ${allDone ? 'is-primary' : ''}" type="button" data-focus-step="1" ${exIdx >= exercises.length - 1 ? 'disabled' : ''}>Sonraki →</button>
        </div>
      ` : ''}
    </div>
  `;
}

function renderAtelierActiveCockpit(el, ctx) {
  const {
    state, esc, SVG_CHEV, fmtDuration, calcSets, calcVolume, formatCardioSummary,
    bindActiveWorkoutEvents, openExerciseModal, triggerHaptic, playTapPop, persistActive, renderWorkoutTab, toNum,
    detectSetPR, renderActiveCardioExpandHTML,
  } = ctx;

  const exercises = state.active.exercises || [];
  const elapsed = (Date.now() - state.active.startedAt) / 1000;
  const doneSets = calcSets(state.active);
  const totalWorkSets = exercises.reduce((sum, ex) => sum + (ex.sets || []).filter((s) => !s.warmup).length, 0);
  const progressPct = totalWorkSets > 0 ? Math.min(100, Math.round((doneSets / totalWorkSets) * 100)) : 0;
  const doneVol = calcVolume(state.active);
  const cardioFmt = formatCardioSummary(state.active.cardio);
  const cardioSummary = state.activeCardioOpen ? (cardioFmt ? `${cardioFmt} · Kapat` : 'Kapat') : (cardioFmt || 'Ekle');
  const noteSummary = state.activeNoteOpen ? 'Kapat' : (state.active.notes?.trim() ? 'Düzenle' : 'Ekle');

  const viewMode = state.atelierActiveView || 'focus';

  // Resolve focused exercise cleanly by _uid (handles duplicate exercise names!) then fallback to name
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

  // Capture existing rail horizontal scroll so re-renders never snap the rail back to 0
  const prevRail = el.querySelector('.at-ex-rail');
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
    <div class="at-stack">
      <!-- Live Telemetry HUD + View Mode Switch -->
      <div class="at-live-hud">
        <div class="at-live-top">
          <div class="at-live-metrics">
            <div class="at-lm">
              <span class="at-lm-lbl">Süre</span>
              <span id="liveDuration" class="at-lm-val">${fmtDuration(elapsed)}</span>
            </div>
            <div class="at-lm">
              <span class="at-lm-lbl">Hacim</span>
              <span id="liveVolume" class="at-lm-val">${doneVol.toLocaleString('tr-TR')} kg</span>
            </div>
            <div class="at-lm">
              <span class="at-lm-lbl">Set</span>
              <span class="at-lm-val">${doneSets}<span style="color:var(--text-3); font-size:12px;">/${totalWorkSets}</span></span>
            </div>
          </div>
          <div class="at-view-seg" role="group" aria-label="Görünüm modu">
            <button class="at-view-btn ${viewMode === 'focus' ? 'active' : ''}" type="button" aria-pressed="${viewMode === 'focus'}" data-active-view="focus">Odak</button>
            <button class="at-view-btn ${viewMode === 'list' ? 'active' : ''}" type="button" aria-pressed="${viewMode === 'list'}" data-active-view="list">Tümü</button>
          </div>
        </div>
        <div class="at-live-bar"><div class="at-live-bar-fill" style="width:${progressPct}%;"></div></div>
      </div>

      <!-- Horizontal Exercise Stepper Rail -->
      <div class="at-ex-rail">
        ${exercises.map((ex, i) => {
          const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
          const shortName = ex.name.replace(/\s*\([^)]*\)/g, '');
          return `
            <button class="at-ex-chip ${viewMode === 'focus' && i === focusIdx ? 'is-focus' : ''} ${allDone ? 'is-done' : ''}" type="button" data-focus-ex="${i}">
              <span class="at-ex-chip-num">${allDone ? '✓' : (i + 1)}</span>
              <span class="at-ex-chip-name">${esc(shortName)}</span>
            </button>
          `;
        }).join('')}
        <button class="at-ex-chip is-add" id="btnRailAddEx" type="button">+ Hareket</button>
      </div>

      <!-- Exercise Area (Focus Stage OR All Cards) -->
      <div class="at-ex-stage">
        ${exercises.length === 0 ? `
          <div class="at-card" style="text-align:center; padding:26px 16px;">
            <div class="at-insight-title" style="margin-bottom:6px;">Serbest Antrenman Hazır</div>
            <p class="at-insight-text" style="margin-bottom:14px;">Başlamak için ilk hareketini ekle.</p>
            <button id="btnOpenExPicker" class="btn btn-primary btn-block" type="button">+ Hareket Ekle</button>
          </div>
        ` : (viewMode === 'focus'
          ? renderExerciseCardHTML(exercises[focusIdx], focusIdx, ctx, { showNudgeBar: true, showStageNav: true })
          : `<div class="at-stack">${exercises.map((ex, i) => renderExerciseCardHTML(ex, i, ctx, { showNudgeBar: false, showStageNav: false })).join('')}</div>`
        )}
      </div>

      ${exercises.length > 0 && viewMode === 'list' ? `
        <button id="btnOpenExPicker" class="btn btn-primary btn-block" type="button">+ Hareket Ekle</button>
      ` : ''}

      <!-- Cardio & Note Expandable Card -->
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

      <button id="btnCancelActive" class="btn btn-danger-ghost btn-block" type="button">Antrenmanı İptal Et</button>
    </div>
  `;

  const railEl = el.querySelector('.at-ex-rail');
  const stageEl = el.querySelector('.at-ex-stage');
  if (railEl) {
    if (prevRailScroll !== null) railEl.scrollLeft = prevRailScroll;
    if (viewMode === 'focus') {
      const focusedChip = railEl.querySelector(`.at-ex-chip[data-focus-ex="${focusIdx}"]`);
      if (focusedChip) ensureChipVisibleInRail(railEl, focusedChip, false);
    }
  }

  const bindStageControls = (stageRoot) => {
    if (!stageRoot) return;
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

  // Surgical in-place switch inside Focus mode: keeps HUD, exercise rail, Cardio/Note & Cancel untouched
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
    stageEl.innerHTML = renderExerciseCardHTML(nextEx, focusIdx, ctx, { showNudgeBar: true, showStageNav: true });
    bindStageControls(stageEl);
    bindActiveWorkoutEvents(stageEl);
  };

  // Bind Atelier cockpit-specific events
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

  // Reuse 100% of battle-tested active workout handlers (set done, PR, rest timer, swipe-delete + Undo, swap, notes, etc.)
  bindActiveWorkoutEvents(el);
}

// ---------------- TAB 2: ANALYTICS STUDIO ----------------

export function renderAtelierHistoryTab(ctx) {
  const {
    state, esc, ICONS, MUSCLE_COLORS,
    calcSets, calcVolume, buildMonthlyBars, computeMuscleZoneBreakdown, computeMuscleRecoveryHours,
    getUnderworkedMuscles, renderMuscleRecoverySVG, renderRecoveryInspector, renderMuscleHeatmapSVG,
    renderHeatmapInspector, renderActivityCalendar, bindMuscleMapClicks, getSessionMuscleDots,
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

  const weeklyTrend = computeWeeklyVolumeTrend(ctx);
  const curWeekVol = weeklyTrend[weeklyTrend.length - 1]?.volume || 0;
  const prevWeekVol = weeklyTrend[weeklyTrend.length - 2]?.volume || 0;
  const volDeltaPct = prevWeekVol > 0 ? Math.round(((curWeekVol - prevWeekVol) / prevWeekVol) * 100) : null;

  const prLeaders = computePRLeaderboard(ctx);
  const topLeaderRm = prLeaders[0]?.rm || 100;

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const recent7d = all.filter((w) => (w.date || '') >= cutoffStr);
  const weekBreakdown = computeMuscleZoneBreakdown(recent7d);
  const recovery = computeMuscleRecoveryHours(all);
  const underworked = getUnderworkedMuscles(weekBreakdown.counts);
  const bars = buildMonthlyBars(all);

  const renderTimelineRows = () => {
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
          <div class="at-card" style="text-align:center; padding:22px 16px;">
            <div class="at-insight-title" style="margin-bottom:6px;">Henüz antrenman kaydı yok</div>
            <p class="at-insight-text" style="margin-bottom:14px;">İlk antrenmanını tamamladığında hacim trendi, kas haritası ve PR liderlerin burada oluşur.</p>
            <button id="btnAtelierHistoryStart" class="btn btn-primary btn-sm" type="button">İlk Antrenmanı Başlat</button>
          </div>
        `;
      }
      return '<div class="at-card caption" style="text-align:center;">Aramayla eşleşen kayıt bulunamadı.</div>';
    }
    return `
      <div class="at-timeline">
        ${visible.map((w) => {
          const parts = (w.date || '').split('-');
          const dayNum = parts.length === 3 ? Number(parts[2]) : '—';
          const monLbl = parts.length === 3 ? (TR_MONTHS_SHORT[Number(parts[1]) - 1] || '') : '';
          const dotsHtml = getSessionMuscleDots ? getSessionMuscleDots(w) : '';
          const cardioMin = Number(w.cardio?.durationMin) || 0;
          return `
            <button class="at-session-card" type="button" data-open-session="${esc(w.id)}">
              <span class="at-date-badge">
                <span class="at-date-day">${dayNum}</span>
                <span class="at-date-mon">${esc(monLbl)}</span>
              </span>
              <span class="at-sess-body">
                <span class="at-sess-title-row">
                  <span class="at-sess-name">${esc(w.name)}</span>
                  ${w.prs > 0 ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
                </span>
                <span class="at-sess-meta">
                  <span>${Number(w.durationMin) || 0} dk</span>
                  <span>·</span>
                  <span>${calcSets(w)} set</span>
                  ${cardioMin ? `<span class="at-cardio-tag">+${cardioMin}dk kardiyo</span>` : ''}
                </span>
              </span>
              <span class="at-sess-right">
                <span class="at-sess-vol">${calcVolume(w).toLocaleString('tr-TR')} kg</span>
                <span class="at-dot-strip">${dotsHtml}</span>
              </span>
            </button>
          `;
        }).join('')}
      </div>
      ${filtered.length > visible.length ? `
        <button id="btnMoreHistory" class="btn btn-secondary btn-block" style="margin-top:10px;" type="button">Daha Fazla (${filtered.length - visible.length})</button>
      ` : ''}
    `;
  };

  el.innerHTML = `
    <div class="at-stack">
      <!-- 1. 4-Metric Career Telemetry Grid (NEW) -->
      <div class="at-stat-grid">
        <div class="at-stat-tile">
          <div class="at-stat-num">${all.length}</div>
          <div class="at-stat-lbl">Toplam Seans</div>
        </div>
        <div class="at-stat-tile">
          <div class="at-stat-num">${totalTons}t</div>
          <div class="at-stat-lbl">Kaldırılan Tonaj</div>
        </div>
        <div class="at-stat-tile">
          <div class="at-stat-num">${last30Count}</div>
          <div class="at-stat-lbl">Son 30 Gün</div>
        </div>
        <div class="at-stat-tile">
          <div class="at-stat-num">${totalCardioMin} dk</div>
          <div class="at-stat-lbl">Kardiyo Toplam</div>
        </div>
      </div>

      <!-- 2. 8-Week Volume Trend Card (NEW) -->
      ${all.length > 0 ? `
        <div class="at-card">
          <div class="at-card-head" style="margin-bottom:4px;">
            <span class="at-kicker">${ICONS.bolt}<span>8 Haftalık Tonaj Trendi</span></span>
            ${volDeltaPct != null ? `<span class="at-chip ${volDeltaPct >= 0 ? 'is-green' : 'is-amber'}">${volDeltaPct >= 0 ? '+' : ''}${volDeltaPct}%</span>` : ''}
          </div>
          <div class="at-vol-bars">
            ${weeklyTrend.map((wk) => `
              <div class="at-vol-col ${wk.latest ? 'is-latest' : ''}">
                <span class="at-vol-val">${esc(wk.shortVol)}</span>
                <div class="at-vol-stem" style="height:${wk.px}px;"></div>
                <span class="at-vol-lbl">${esc(wk.label)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 3. Interactive Muscle & Calendar Studio -->
      ${bars.length > 0 ? `
        <div class="at-card">
          <div class="row-between at-studio-head" style="gap:8px; margin-bottom:10px;">
            <span class="at-kicker">${ICONS.target}<span>Anatomi</span></span>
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
                  <div class="balance-radar-bar">
                    ${ICONS.target}
                    <span>Bu hafta az çalışılan: <strong>${underworked.map((u) => esc(u.label)).join(', ')}</strong></span>
                  </div>
                ` : ''}
                ${(!state.historySelectedMuscle && ctx.renderWeeklyMuscleTargetsHTML) ? ctx.renderWeeklyMuscleTargetsHTML(recent7d) : ''}
              `}
            </div>
          ` : state.historyChartMode === 'calendar' ? `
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
      ` : ''}

      <!-- 4. PR Hall of Fame / 1RM Leaders (NEW) -->
      ${prLeaders.length ? `
        <div class="at-card">
          <div class="at-card-head">
            <span class="at-kicker">${ICONS.star}<span>En Güçlü 5 Hareket</span></span>
            <span class="at-chip">1RM Liderleri</span>
          </div>
          <div class="at-pr-list">
            ${prLeaders.map((item) => {
              const wPct = Math.max(18, Math.round((item.rm / topLeaderRm) * 100));
              return `
                <button class="at-pr-item" type="button" data-open-progress="${esc(item.name)}">
                  <span class="at-pr-top" style="display:flex;">
                    <span class="at-pr-name">${esc(item.name)}</span>
                    <span class="at-pr-val">${esc(item.rm)} kg<span>${esc(item.weight)}×${esc(item.reps)}</span></span>
                  </span>
                  <span class="at-pr-track" style="display:block;"><span class="at-pr-fill" style="display:block; width:${wPct}%;"></span></span>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      ` : ''}

      <!-- 5. Search & Rich Session Timeline -->
      <div class="at-section-bar">
        <span class="at-section-title">Seans Arşivi</span>
      </div>
      <div class="field" style="margin:0;">
        <input id="historySearch" type="search" class="field-input" placeholder="Hareket veya tarih ara..." aria-label="Geçmişte hareket veya tarih ara" value="${esc(state.historyQuery)}" autocomplete="off" />
      </div>
      <div id="historyListWrap">${renderTimelineRows()}</div>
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
      wrap.innerHTML = renderTimelineRows();
      bindRows();
    });
    wrap.querySelector('#btnAtelierHistoryStart')?.addEventListener('click', () => {
      triggerHaptic('light');
      switchTab('workout');
    });
  };
  bindRows();

  el.querySelectorAll('.at-pr-list [data-open-progress]').forEach((btn) => {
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
      wrap.innerHTML = renderTimelineRows();
      bindRows();
    }
  });
}

// ---------------- TAB 3: BODY & GLP-1 STUDIO ----------------

export function renderAtelierBodyTab(ctx) {
  const {
    state, esc, ICONS, todayStr, fmtShortDate, buildWeightSparkline,
    saveTodayMeasurement, openBodyModal, triggerHaptic, playTapPop,
  } = ctx;

  const el = document.getElementById('tab-body');
  if (!el) return;

  const num = ctx.toNum || ((v) => Number(String(v ?? '').replace(',', '.')) || 0);
  const defProf = ctx.DEFAULT_MEASUREMENT_PROFILE || { targetWeightKg: null, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 };
  const data = state.measurements || {
    profile: { ...defProf },
    entries: [],
  };
  const entries = [...(data.entries || [])].sort((a, b) => (b?.date || '').localeCompare(a?.date || ''));
  const today = todayStr();
  const todayEntry = entries.find((e) => e.date === today) || {};
  const weightEntries = entries.filter((e) => num(e?.weightKg) > 0);
  const latestWeight = weightEntries[0] || null;
  const startWeight = weightEntries[weightEntries.length - 1] || null;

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
  const waterPct = Math.min(100, Math.round((curWater / waterGoal) * 100));
  const stepsPct = Math.min(100, Math.round((curSteps / stepsGoal) * 100));

  el.innerHTML = `
    <div class="at-stack">
      <!-- 1. Weight Journey Hero -->
      <div class="at-card at-weight-hero">
        <div class="at-card-head" style="margin-bottom:10px;">
          <span class="at-kicker">${ICONS.scale}<span>Kilo Yolculuğu</span></span>
          <button id="btnEditBodyGoals" class="at-chip is-blue" type="button" style="cursor:pointer;">${target ? `Hedef ${esc(target)} kg` : 'Hedef Belirle'}</button>
        </div>
        <div style="display:flex; align-items:baseline; justify-content:space-between; gap:10px;">
          <div>
            <span class="at-weight-big">${curW != null ? curW.toFixed(1) : '—'}</span>
            <span class="at-weight-unit">kg</span>
          </div>
          ${diff != null ? `<span class="at-chip ${Number(diff) <= 0 ? 'is-green' : ''}">${Number(diff) > 0 ? `${diff} kg kaldı` : 'Hedefte'}</span>` : ''}
        </div>

        ${target != null && curW != null ? `
          <div class="at-goal-track-wrap">
            <div class="at-goal-labels">
              <span>Başlangıç ${startW != null ? `${startW.toFixed(1)} kg` : '—'}</span>
              <span>Hedef ${target.toFixed(1)} kg</span>
            </div>
            <div class="at-goal-track"><div class="at-goal-fill" style="width:${journeyPct}%;"></div></div>
          </div>
        ` : ''}

        ${buildWeightSparkline(entries, target)}
      </div>

      <!-- 2. Daily Fuel Trio (Protein, Water, Steps) -->
      <div class="at-fuel-trio">
        <div class="at-trio-card">
          <span class="at-trio-lbl">Protein</span>
          <div>
            <div class="at-trio-num">${curProtein}g</div>
            <div class="at-trio-sub">/ ${esc(proteinGoal)} g</div>
          </div>
          <div class="at-fuel-bar"><div class="at-fuel-fill protein" style="width:${proteinPct}%;"></div></div>
          <button class="at-fuel-btn" id="btnQuickProtein" type="button">+30 g</button>
        </div>

        <div class="at-trio-card">
          <span class="at-trio-lbl">Su</span>
          <div>
            <div class="at-trio-num">${curWater.toFixed(1)}L</div>
            <div class="at-trio-sub">/ ${esc(waterGoal)} L</div>
          </div>
          <div class="at-fuel-bar"><div class="at-fuel-fill water" style="width:${waterPct}%;"></div></div>
          <button class="at-fuel-btn" id="btnQuickWater" type="button">+0.5 L</button>
        </div>

        <div class="at-trio-card">
          <span class="at-trio-lbl">Adım</span>
          <div>
            <div class="at-trio-num">${curSteps >= 1000 ? `${(curSteps / 1000).toFixed(1)}k` : curSteps}</div>
            <div class="at-trio-sub">/ ${(stepsGoal / 1000).toFixed(1)}k</div>
          </div>
          <div class="at-fuel-bar"><div class="at-fuel-fill steps" style="width:${stepsPct}%;"></div></div>
          <button class="at-fuel-btn" id="btnQuickSteps" type="button">+1.5k</button>
        </div>
      </div>

      <button id="btnOpenBodyModal" class="at-launch-btn" type="button">
        <span>Sabah Tartımı & Bel Ölçümü Gir</span>
        <span class="at-launch-arrow">${ICONS.plus}</span>
      </button>

      <!-- 3. Measurement History -->
      <div class="at-section-bar">
        <span class="at-section-title">Ölçüm Geçmişi</span>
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
            <span class="row-right mono" style="color:var(--text);">${e.weightKg != null ? `${e.estimated ? '~' : ''}${esc(e.weightKg)} kg` : '—'}</span>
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
