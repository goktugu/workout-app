// Workout PWA — Kişisel Antrenman & GLP-1 Takibi
// Doğrudan GitHub reposu (goktugu/workout) ile senkronize çalışır.

const STORAGE_KEYS = {
  CONFIG: 'wt_gh_config_v1',
  CATALOG: 'wt_catalog_v1',
  WORKOUTS: 'wt_workouts_v1',
  MEASUREMENTS: 'wt_measurements_v1',
  ACTIVE: 'wt_active_session_v1',
  PENDING: 'wt_pending_sync_v1',
};

const DEFAULT_CONFIG = {
  owner: 'goktugu',
  repo: 'workout',
  branch: 'main',
  token: '',
  restSec: 90,
};

const state = {
  tab: 'workout',
  config: loadJSON(STORAGE_KEYS.CONFIG, DEFAULT_CONFIG),
  catalog: loadJSON(STORAGE_KEYS.CATALOG, null),
  workouts: loadJSON(STORAGE_KEYS.WORKOUTS, []),
  measurements: loadJSON(STORAGE_KEYS.MEASUREMENTS, null),
  active: loadJSON(STORAGE_KEYS.ACTIVE, null),
  pending: loadJSON(STORAGE_KEYS.PENDING, { workouts: false, measurements: false, sessions: [] }),
  syncStatus: 'local', // local | synced | pending | syncing | error
  expandedHistoryId: null,
  muscleFilter: 'Tümü',
  restRemaining: 0,
  restInterval: null,
  sessionInterval: null,
};

// ---------------- Utilities ----------------

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('localStorage error:', err);
  }
}

function escapeHTML(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function todayStr() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function est1RM(w, r) {
  const weight = Number(w) || 0;
  const reps = Number(r) || 0;
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

function calcWorkoutVolume(workout) {
  let vol = 0;
  for (const ex of workout.exercises || []) {
    for (const s of ex.sets || []) {
      if (s.done !== false && !s.warmup) {
        vol += (Number(s.weight) || 0) * (Number(s.reps) || 0);
      }
    }
  }
  return Math.round(vol);
}

function calcWorkingSets(workout) {
  let count = 0;
  for (const ex of workout.exercises || []) {
    for (const s of ex.sets || []) {
      if (s.done !== false && !s.warmup) count++;
    }
  }
  return count;
}

function formatDuration(sec) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function showToast(msg, ms = 2600) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), ms);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// ---------------- GitHub REST API ----------------

function hasGitHubConfig() {
  return Boolean(state.config.owner && state.config.repo && state.config.token);
}

async function ghRequest(path, options = {}) {
  const url = `https://api.github.com/repos/${state.config.owner}/${state.config.repo}/contents/${path}${
    options.method && options.method !== 'GET' ? '' : `?ref=${encodeURIComponent(state.config.branch || 'main')}&t=${Date.now()}`
  }`;
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${state.config.token.trim()}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub ${res.status}: ${errText.slice(0, 140)}`);
  }
  return res.json();
}

async function ghReadJSON(path) {
  const data = await ghRequest(path);
  return {
    sha: data.sha,
    content: JSON.parse(base64ToUtf8(data.content)),
  };
}

async function ghWriteJSON(path, obj, message) {
  let sha;
  try {
    const existing = await ghRequest(path);
    sha = existing.sha;
  } catch (err) {
    if (!String(err.message).includes('404')) throw err;
  }
  const body = {
    message,
    content: utf8ToBase64(JSON.stringify(obj, null, 2) + '\n'),
    branch: state.config.branch || 'main',
    ...(sha ? { sha } : {}),
  };
  return ghRequest(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

function updateSyncBadge(status, label) {
  state.syncStatus = status;
  const pill = document.getElementById('syncBadge');
  const txt = document.getElementById('syncText');
  pill.className = `sync-pill ${status}`;
  txt.textContent = label;
}

function refreshSyncIndicator() {
  const hasPending = state.pending.workouts || state.pending.measurements || (state.pending.sessions?.length > 0);
  if (!hasGitHubConfig()) {
    updateSyncBadge('local', 'Yerel');
  } else if (hasPending) {
    updateSyncBadge('pending', 'Bekleyen');
  } else {
    updateSyncBadge('synced', 'Senkron');
  }
}

async function pullFromGitHub(silent = false) {
  if (!hasGitHubConfig()) {
    if (!silent) showToast('Önce Senkron sekmesinden GitHub token gir.');
    return false;
  }
  updateSyncBadge('syncing', 'Çekiliyor…');
  try {
    const [catRes, woRes, measRes] = await Promise.all([
      ghReadJSON('data/catalog.json'),
      ghReadJSON('data/workouts.json'),
      ghReadJSON('data/measurements.json'),
    ]);

    state.catalog = catRes.content;
    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);

    // Yerelde henüz gönderilmemiş seansları koruyarak birleştir
    const remoteWorkouts = woRes.content.workouts || [];
    const byId = new Map(remoteWorkouts.map((w) => [w.id, w]));
    for (const localW of state.workouts || []) {
      if (!byId.has(localW.id)) byId.set(localW.id, localW);
    }
    state.workouts = Array.from(byId.values()).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);

    state.measurements = measRes.content;
    saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);

    refreshSyncIndicator();
    renderAll();
    if (!silent) showToast('GitHub verileri güncellendi ✓');
    return true;
  } catch (err) {
    console.error(err);
    updateSyncBadge('error', 'Hata');
    if (!silent) showToast(`Çekme hatası: ${err.message}`, 4000);
    return false;
  }
}

async function pushPendingToGitHub(silent = false) {
  if (!hasGitHubConfig()) {
    refreshSyncIndicator();
    return false;
  }
  const hasPending = state.pending.workouts || state.pending.measurements || (state.pending.sessions?.length > 0);
  if (!hasPending) {
    refreshSyncIndicator();
    if (!silent) showToast('Gönderilecek yeni kayıt yok.');
    return true;
  }

  updateSyncBadge('syncing', 'Kaydediliyor…');
  try {
    // 1. Yeni bireysel seans dosyalarını arşivle
    const remainingSessions = [];
    for (const sess of state.pending.sessions || []) {
      try {
        await ghWriteJSON(
          `data/sessions/${sess.id}.json`,
          sess,
          `workout: ${sess.date} ${sess.name}`
        );
      } catch (e) {
        remainingSessions.push(sess);
        throw e;
      }
    }
    state.pending.sessions = remainingSessions;

    // 2. Ana workouts.json güncelle
    if (state.pending.workouts) {
      await ghWriteJSON(
        'data/workouts.json',
        { workouts: state.workouts },
        `workout: update workouts.json (${todayStr()})`
      );
      state.pending.workouts = false;
    }

    // 3. measurements.json güncelle
    if (state.pending.measurements && state.measurements) {
      await ghWriteJSON(
        'data/measurements.json',
        state.measurements,
        `measurements: update (${todayStr()})`
      );
      state.pending.measurements = false;
    }

    saveJSON(STORAGE_KEYS.PENDING, state.pending);
    refreshSyncIndicator();
    if (!silent) showToast('GitHub reposuna kaydedildi ✓');
    return true;
  } catch (err) {
    console.error(err);
    saveJSON(STORAGE_KEYS.PENDING, state.pending);
    updateSyncBadge('error', 'Sync Hatası');
    if (!silent) showToast(`GitHub kayıt hatası: ${err.message}`, 4200);
    return false;
  }
}

// ---------------- Data Bootstrap ----------------

async function loadBundledFallback() {
  try {
    const res = await fetch('./seed.json');
    if (!res.ok) return;
    const seed = await res.json();
    if (!state.catalog && seed.catalog) {
      state.catalog = seed.catalog;
      saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
    }
    if ((!state.workouts || state.workouts.length === 0) && seed.workouts) {
      state.workouts = [...seed.workouts].sort((a, b) => (b.id || '').localeCompare(a.id || ''));
      saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
    } else if (state.workouts?.length > 1) {
      state.workouts.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    }
    if (!state.measurements && seed.measurements) {
      state.measurements = seed.measurements;
      saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
    }
  } catch (err) {
    console.warn('seed.json yüklenemedi:', err);
  }
}

function getExerciseInfo(name) {
  return (state.catalog?.exercises || []).find((e) => e.name === name) || {
    name,
    muscle: 'Diğer',
    equipment: 'Machine',
    step: 2.5,
  };
}

function getLastPerformance(exerciseName) {
  for (const w of state.workouts || []) {
    const found = (w.exercises || []).find((e) => e.name === exerciseName);
    if (found && found.sets?.length) {
      const working = found.sets.filter((s) => !s.warmup && s.done !== false);
      const sets = working.length ? working : found.sets;
      const top = sets.reduce((best, cur) =>
        est1RM(cur.weight, cur.reps) > est1RM(best.weight, best.reps) ? cur : best
      , sets[0]);
      return { date: w.date, sets, top };
    }
  }
  return null;
}

// ---------------- Rest Timer ----------------

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.value = 0.12;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close();
    }, 180);
  } catch {}
  if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
}

function startRestTimer(seconds) {
  clearInterval(state.restInterval);
  state.restRemaining = seconds ?? (Number(state.config.restSec) || 90);
  renderRestBanner();
  state.restInterval = setInterval(() => {
    state.restRemaining--;
    if (state.restRemaining <= 0) {
      clearInterval(state.restInterval);
      state.restInterval = null;
      state.restRemaining = 0;
      playBeep();
      showToast('Dinlenme bitti — sıradaki sete hazır!');
    }
    renderRestBanner();
  }, 1000);
}

function stopRestTimer() {
  clearInterval(state.restInterval);
  state.restInterval = null;
  state.restRemaining = 0;
  renderRestBanner();
}

function renderRestBanner() {
  const el = document.getElementById('restBanner');
  if (state.restRemaining > 0) {
    el.classList.remove('hidden');
    document.getElementById('restClock').textContent = formatDuration(state.restRemaining);
  } else {
    el.classList.add('hidden');
  }
}

// ---------------- Active Workout Logic ----------------

function startWorkoutFromTemplate(templateId) {
  const tpl = (state.catalog?.templates || []).find((t) => t.id === templateId);
  const exercises = (tpl?.exercises || []).map((te) => {
    const last = getLastPerformance(te.name);
    const sets = [];
    if (te.warmup) {
      const warmW = Math.max(10, Math.round(((te.targetWeight || 40) * 0.55) / 2.5) * 2.5);
      sets.push({ weight: warmW, reps: 12, warmup: true, done: false });
    }
    const defaultReps = parseInt(String(te.targetReps || '10'), 10) || 10;
    for (let i = 0; i < (te.sets || 3); i++) {
      const prevSet = last?.sets?.[i];
      sets.push({
        weight: te.targetWeight ?? prevSet?.weight ?? '',
        reps: prevSet?.reps ?? defaultReps,
        warmup: false,
        done: false,
      });
    }
    return { name: te.name, targetReps: te.targetReps || '10-12', sets };
  });

  state.active = {
    startedAt: Date.now(),
    date: todayStr(),
    startTime: nowTimeStr(),
    name: tpl ? tpl.name : 'Serbest Antrenman',
    templateId: tpl ? tpl.id : 'custom',
    notes: '',
    cardioEnabled: false,
    cardio: { type: 'Eğimli Yürüyüş', durationMin: 10, inclinePct: 7.5, speedKmh: 4.5, distanceKm: '', calories: '' },
    exercises,
  };
  saveJSON(STORAGE_KEYS.ACTIVE, state.active);
  ensureSessionTimer();
  renderWorkoutTab();
}

function ensureSessionTimer() {
  clearInterval(state.sessionInterval);
  if (!state.active) return;
  state.sessionInterval = setInterval(() => {
    const clock = document.getElementById('liveDuration');
    if (clock && state.active) {
      clock.textContent = formatDuration((Date.now() - state.active.startedAt) / 1000);
    }
  }, 1000);
}

function persistActive() {
  saveJSON(STORAGE_KEYS.ACTIVE, state.active);
}

async function finishActiveWorkout() {
  if (!state.active) return;
  const completedExercises = state.active.exercises
    .map((ex) => ({
      name: ex.name,
      sets: ex.sets
        .filter((s) => s.done && Number(s.reps) > 0)
        .map((s) => ({
          weight: Number(s.weight) || 0,
          reps: Number(s.reps) || 0,
          warmup: Boolean(s.warmup),
          done: true,
        })),
    }))
    .filter((ex) => ex.sets.length > 0);

  if (completedExercises.length === 0) {
    showToast('En az 1 tamamlanmış set işaretle (✓).');
    return;
  }

  const durationMin = Math.max(1, Math.round((Date.now() - state.active.startedAt) / 60000));
  const id = `${state.active.date}_${state.active.startTime.replace(':', '')}`;
  const cardio = state.active.cardioEnabled
    ? {
        type: state.active.cardio.type || 'Eğimli Yürüyüş',
        durationMin: Number(state.active.cardio.durationMin) || 0,
        inclinePct: Number(state.active.cardio.inclinePct) || 0,
        speedKmh: Number(state.active.cardio.speedKmh) || 0,
        distanceKm: Number(state.active.cardio.distanceKm) || 0,
        calories: Number(state.active.cardio.calories) || 0,
      }
    : null;

  const newWorkout = {
    id,
    date: state.active.date,
    startTime: state.active.startTime,
    durationMin,
    name: state.active.name.trim() || 'Antrenman',
    templateId: state.active.templateId,
    notes: state.active.notes.trim(),
    cardio,
    exercises: completedExercises,
  };

  state.workouts = [newWorkout, ...(state.workouts || []).filter((w) => w.id !== id)];
  saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);

  state.pending.workouts = true;
  state.pending.sessions = [...(state.pending.sessions || []), newWorkout];
  saveJSON(STORAGE_KEYS.PENDING, state.pending);

  state.active = null;
  localStorage.removeItem(STORAGE_KEYS.ACTIVE);
  clearInterval(state.sessionInterval);
  stopRestTimer();

  state.expandedHistoryId = newWorkout.id;
  switchTab('history');
  refreshSyncIndicator();

  if (hasGitHubConfig()) {
    await pushPendingToGitHub(false);
  } else {
    showToast('Antrenman yerel kaydedildi. GitHub senkronu için Senkron sekmesine geç.');
  }
}

function cancelActiveWorkout() {
  if (!confirm('Aktif antrenmanı kaydetmeden iptal etmek istiyor musun?')) return;
  state.active = null;
  localStorage.removeItem(STORAGE_KEYS.ACTIVE);
  clearInterval(state.sessionInterval);
  stopRestTimer();
  renderWorkoutTab();
}

function addExerciseToActive(exerciseName) {
  if (!state.active) return;
  const info = getExerciseInfo(exerciseName);
  const last = getLastPerformance(exerciseName);
  const baseW = last?.top?.weight ?? info.targetW1 ?? '';
  const baseR = last?.top?.reps ?? 10;
  state.active.exercises.push({
    name: exerciseName,
    targetReps: '10-12',
    sets: [
      { weight: baseW, reps: baseR, warmup: false, done: false },
      { weight: baseW, reps: baseR, warmup: false, done: false },
      { weight: baseW, reps: baseR, warmup: false, done: false },
    ],
  });
  persistActive();
  closeModal('exerciseModal');
  renderWorkoutTab();
  showToast(`${exerciseName} eklendi`);
}

// ---------------- Rendering: Tab 1 (Workout) ----------------

function renderWorkoutTab() {
  const el = document.getElementById('tab-workout');
  if (!state.active) {
    const templates = state.catalog?.templates || [];
    const lastWorkout = state.workouts?.[0];
    el.innerHTML = `
      ${lastWorkout ? `
        <div class="card">
          <div class="row-between">
            <div>
              <div class="small muted">Son Antrenman</div>
              <div style="font-weight:700; margin-top:2px;">${escapeHTML(lastWorkout.name)}</div>
              <div class="muted small">${escapeHTML(lastWorkout.date)} · ${lastWorkout.durationMin} dk · ${calcWorkingSets(lastWorkout)} set · ${calcWorkoutVolume(lastWorkout).toLocaleString('tr-TR')} kg</div>
            </div>
            <span class="tag tag-green">Tamam</span>
          </div>
        </div>
      ` : ''}

      ${templates.length === 0 ? `
        <div class="card card-highlight">
          <div style="font-weight:700; font-size:16px; margin-bottom:6px;">İlk Kurulum (Tek Seferlik)</div>
          <p class="muted" style="margin:0 0 12px;">
            Kişisel verilerin gizlilik için özel <code>goktugu/workout</code> reponda tutuluyor.
            Program şablonlarını, geçmiş seanslarını ve hareket havuzunu çekmek için tek seferlik GitHub token'ını bağla.
          </p>
          <button class="btn btn-primary btn-block" id="btnGoSync" type="button">Senkron & Token Kurulumuna Git →</button>
        </div>
      ` : `
        <div class="section-heading">Program Şablonları (Squat / Vücut Ağırlığı Yok)</div>
        ${templates.map((t, idx) => `
          <div class="card template-card ${idx === 0 ? 'card-highlight' : ''}" data-start-template="${escapeHTML(t.id)}">
            <div class="row-between">
              <span class="tag ${idx === 0 ? 'tag-green' : t.tag === 'Opsiyonel' ? 'tag-amber' : 'tag-blue'}">${escapeHTML(t.tag || 'Plan')}</span>
              <span class="muted small">${t.exercises.length} hareket</span>
            </div>
            <div class="template-title">${escapeHTML(t.name)}</div>
            <div class="muted small">${escapeHTML(t.subtitle || '')}</div>
            <div class="template-ex-preview">
              ${t.exercises.map((e) => `${escapeHTML(e.name)} (${e.sets}×${e.targetReps})`).join(' · ')}
            </div>
          </div>
        `).join('')}
      `}

      <button class="btn btn-block" id="btnStartEmpty" type="button">+ Boş Antrenman Başlat</button>
    `;

    el.querySelector('#btnGoSync')?.addEventListener('click', () => switchTab('settings'));
    el.querySelectorAll('[data-start-template]').forEach((card) => {
      card.addEventListener('click', () => startWorkoutFromTemplate(card.dataset.startTemplate));
    });
    el.querySelector('#btnStartEmpty')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
    return;
  }

  // Active workout view
  const elapsed = (Date.now() - state.active.startedAt) / 1000;
  const doneSets = calcWorkingSets(state.active);
  const doneVol = calcWorkoutVolume(state.active);

  el.innerHTML = `
    <div class="active-bar">
      <div class="stat-box">
        <div id="liveDuration" class="stat-val">${formatDuration(elapsed)}</div>
        <div class="stat-lbl">Süre</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${doneSets}</div>
        <div class="stat-lbl">Çalışma Seti</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${doneVol.toLocaleString('tr-TR')}</div>
        <div class="stat-lbl">Hacim (kg)</div>
      </div>
    </div>

    <div class="card">
      <div class="field" style="margin-bottom:8px;">
        <label for="activeNameInput">Antrenman Adı</label>
        <input id="activeNameInput" class="input" value="${escapeHTML(state.active.name)}" />
      </div>
      <div class="row-between">
        <button id="btnFinishTop" class="btn btn-primary" style="flex:1;" type="button">✓ Bitir & GitHub'a Kaydet</button>
        <button id="btnCancelActive" class="btn btn-danger btn-sm" type="button">İptal</button>
      </div>
    </div>

    ${state.active.exercises.map((ex, exIdx) => {
      const info = getExerciseInfo(ex.name);
      const last = getLastPerformance(ex.name);
      const peakStr = info.peakPR ? `PR: ${info.peakPR.weight}×${info.peakPR.reps}` : '';
      const lastStr = last?.top ? `Son: ${last.top.weight}×${last.top.reps}` : (info.targetW1 ? `Hedef: ${info.targetW1} kg` : '');

      let workNum = 0;
      const rowsHtml = ex.sets.map((s, setIdx) => {
        if (!s.warmup) workNum++;
        const prevSet = !s.warmup ? last?.sets?.[workNum - 1] : null;
        const prevTxt = s.warmup ? 'Isınma' : (prevSet ? `${prevSet.weight}×${prevSet.reps}` : (info.targetW1 ? `${info.targetW1}×${ex.targetReps}` : '—'));
        return `
          <div class="set-row ${s.done ? 'done' : ''}">
            <button class="set-badge ${s.warmup ? 'warmup' : ''}" type="button" data-toggle-warmup="${exIdx}:${setIdx}" title="Isınma / Çalışma geçişi">
              ${s.warmup ? 'W' : workNum}
            </button>
            <div class="prev-cell">${escapeHTML(prevTxt)}</div>
            <input class="num-input" type="number" inputmode="decimal" step="0.5" placeholder="kg" value="${s.weight ?? ''}" data-set-field="${exIdx}:${setIdx}:weight" />
            <input class="num-input" type="number" inputmode="numeric" step="1" placeholder="tek" value="${s.reps ?? ''}" data-set-field="${exIdx}:${setIdx}:reps" />
            <button class="check-btn ${s.done ? 'checked' : ''}" type="button" data-toggle-done="${exIdx}:${setIdx}" aria-label="Seti tamamla">✓</button>
          </div>
        `;
      }).join('');

      return `
        <div class="card">
          <div class="ex-card-header">
            <div>
              <div class="ex-name">${escapeHTML(ex.name)}</div>
              <div class="ex-meta">
                <span class="tag">${escapeHTML(info.muscle)}</span>
                ${lastStr ? `<span class="tag tag-blue">${escapeHTML(lastStr)}</span>` : ''}
                ${peakStr ? `<span class="tag tag-amber">${escapeHTML(peakStr)}</span>` : ''}
              </div>
            </div>
            <button class="icon-btn" type="button" data-remove-ex="${exIdx}" title="Hareketi kaldır">✕</button>
          </div>

          <div class="set-grid-head">
            <span>Set</span>
            <span>Önceki</span>
            <span>KG</span>
            <span>Tekrar</span>
            <span>✓</span>
          </div>
          ${rowsHtml}

          <div class="ex-footer">
            <button class="btn btn-sm" style="flex:1;" type="button" data-add-set="${exIdx}">+ Set Ekle</button>
            <button class="btn btn-sm btn-ghost" type="button" data-del-set="${exIdx}">- Son Set</button>
          </div>
        </div>
      `;
    }).join('')}

    <button id="btnOpenExPicker" class="btn btn-blue btn-block" style="margin-bottom:12px;" type="button">+ Hareket Ekle</button>

    <div class="card">
      <div class="row-between" style="margin-bottom:${state.active.cardioEnabled ? '10px' : '0'};">
        <div>
          <div style="font-weight:700;">Antrenman Sonu Kardiyo</div>
          <div class="muted small">Eğimli yürüyüş vb. eklemek istersen aç</div>
        </div>
        <button id="btnToggleCardio" class="btn btn-sm ${state.active.cardioEnabled ? 'btn-primary' : ''}" type="button">
          ${state.active.cardioEnabled ? 'Açık' : 'Ekle'}
        </button>
      </div>
      ${state.active.cardioEnabled ? `
        <div class="grid-3">
          <div class="field" style="margin:0;">
            <label>Süre (dk)</label>
            <input class="input" type="number" inputmode="numeric" id="cDur" value="${state.active.cardio.durationMin ?? ''}" />
          </div>
          <div class="field" style="margin:0;">
            <label>Eğim (%)</label>
            <input class="input" type="number" inputmode="decimal" step="0.5" id="cInc" value="${state.active.cardio.inclinePct ?? ''}" />
          </div>
          <div class="field" style="margin:0;">
            <label>Hız (km/s)</label>
            <input class="input" type="number" inputmode="decimal" step="0.1" id="cSpd" value="${state.active.cardio.speedKmh ?? ''}" />
          </div>
        </div>
        <div class="grid-2" style="margin-top:8px;">
          <div class="field" style="margin:0;">
            <label>Mesafe (km)</label>
            <input class="input" type="number" inputmode="decimal" step="0.01" id="cDist" value="${state.active.cardio.distanceKm ?? ''}" />
          </div>
          <div class="field" style="margin:0;">
            <label>Kalori (kcal)</label>
            <input class="input" type="number" inputmode="numeric" id="cKcal" value="${state.active.cardio.calories ?? ''}" />
          </div>
        </div>
      ` : ''}
    </div>

    <div class="card">
      <div class="field" style="margin-bottom:10px;">
        <label for="activeNotes">Seans Notu (hissiyat, RPE, yorgunluk)</label>
        <textarea id="activeNotes" class="input" rows="2" placeholder="Ör. RPE 7, sırt çok iyi hissettirdi...">${escapeHTML(state.active.notes || '')}</textarea>
      </div>
      <button id="btnFinishBottom" class="btn btn-primary btn-block" type="button">✓ Antrenmanı Bitir & Kaydet</button>
    </div>
  `;

  // Wire active events
  el.querySelector('#activeNameInput')?.addEventListener('input', (e) => {
    state.active.name = e.target.value;
    persistActive();
  });
  el.querySelector('#activeNotes')?.addEventListener('input', (e) => {
    state.active.notes = e.target.value;
    persistActive();
  });
  el.querySelector('#btnFinishTop')?.addEventListener('click', finishActiveWorkout);
  el.querySelector('#btnFinishBottom')?.addEventListener('click', finishActiveWorkout);
  el.querySelector('#btnCancelActive')?.addEventListener('click', cancelActiveWorkout);
  el.querySelector('#btnOpenExPicker')?.addEventListener('click', openExerciseModal);
  el.querySelector('#btnToggleCardio')?.addEventListener('click', () => {
    state.active.cardioEnabled = !state.active.cardioEnabled;
    persistActive();
    renderWorkoutTab();
  });

  ['cDur:durationMin', 'cInc:inclinePct', 'cSpd:speedKmh', 'cDist:distanceKm', 'cKcal:calories'].forEach((pair) => {
    const [id, key] = pair.split(':');
    el.querySelector(`#${id}`)?.addEventListener('input', (e) => {
      state.active.cardio[key] = e.target.value;
      persistActive();
    });
  });

  el.querySelectorAll('[data-set-field]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      const [ei, si, field] = inp.dataset.setField.split(':');
      state.active.exercises[ei].sets[si][field] = e.target.value;
      persistActive();
    });
  });

  el.querySelectorAll('[data-toggle-warmup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [ei, si] = btn.dataset.toggleWarmup.split(':').map(Number);
      const s = state.active.exercises[ei].sets[si];
      s.warmup = !s.warmup;
      persistActive();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-toggle-done]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [ei, si] = btn.dataset.toggleDone.split(':').map(Number);
      const s = state.active.exercises[ei].sets[si];
      s.done = !s.done;
      persistActive();
      if (s.done) startRestTimer();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-add-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.addSet);
      const sets = state.active.exercises[ei].sets;
      const prev = sets[sets.length - 1] || { weight: '', reps: 10 };
      sets.push({ weight: prev.weight, reps: prev.reps, warmup: false, done: false });
      persistActive();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-del-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.delSet);
      if (state.active.exercises[ei].sets.length > 1) {
        state.active.exercises[ei].sets.pop();
        persistActive();
        renderWorkoutTab();
      }
    });
  });

  el.querySelectorAll('[data-remove-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.removeEx);
      state.active.exercises.splice(ei, 1);
      persistActive();
      renderWorkoutTab();
    });
  });
}

// ---------------- Rendering: Tab 2 (History) ----------------

function workoutToText(w) {
  const lines = [
    `${w.name} (${w.date} · ${w.startTime || ''} · ${w.durationMin} dk)`,
    `Toplam: ${calcWorkingSets(w)} set · ${calcWorkoutVolume(w)} kg`,
    '',
  ];
  for (const ex of w.exercises || []) {
    lines.push(ex.name);
    ex.sets.forEach((s, idx) => {
      const tag = s.warmup ? 'Isınma' : `Set ${idx + 1}`;
      lines.push(`  ${tag}: ${s.weight} kg × ${s.reps} (1RM ${est1RM(s.weight, s.reps)})`);
    });
  }
  if (w.cardio) {
    lines.push('', `Kardiyo: ${w.cardio.type} ${w.cardio.durationMin} dk · %${w.cardio.inclinePct} · ${w.cardio.speedKmh} km/sa`);
  }
  if (w.notes) lines.push('', `Not: ${w.notes}`);
  return lines.join('\n');
}

function renderHistoryTab() {
  const el = document.getElementById('tab-history');
  const list = state.workouts || [];

  // Son 7 gün özeti
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 7);
  const recent = list.filter((w) => new Date(w.date) >= cutoff);
  const totalSets = recent.reduce((sum, w) => sum + calcWorkingSets(w), 0);
  const totalVol = recent.reduce((sum, w) => sum + calcWorkoutVolume(w), 0);
  let legSets = 0;
  for (const w of recent) {
    for (const ex of w.exercises || []) {
      if (getExerciseInfo(ex.name).muscle === 'Bacak') {
        legSets += (ex.sets || []).filter((s) => !s.warmup).length;
      }
    }
  }
  const legPct = totalSets > 0 ? Math.round((legSets / totalSets) * 100) : 0;

  el.innerHTML = `
    <div class="active-bar">
      <div class="stat-box">
        <div class="stat-val">${recent.length}/3</div>
        <div class="stat-lbl">Son 7 Gün</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${totalSets}</div>
        <div class="stat-lbl">Set (%${legPct} Bacak)</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${(totalVol / 1000).toFixed(1)}t</div>
        <div class="stat-lbl">Hacim</div>
      </div>
    </div>

    <div class="section-heading">Kayıtlı Seanslar (${list.length})</div>
    ${list.length === 0 ? '<div class="card muted">Henüz kayıtlı seans yok.</div>' : ''}
    ${list.map((w) => {
      const open = state.expandedHistoryId === w.id;
      const sets = calcWorkingSets(w);
      const vol = calcWorkoutVolume(w);
      return `
        <div class="card">
          <div class="row-between" data-toggle-history="${escapeHTML(w.id)}" style="cursor:pointer;">
            <div>
              <div style="font-weight:700;">${escapeHTML(w.name)}</div>
              <div class="muted small">${escapeHTML(w.date)} · ${w.durationMin} dk · ${sets} set · ${vol.toLocaleString('tr-TR')} kg</div>
            </div>
            <span class="tag ${open ? 'tag-green' : ''}">${open ? 'Gizle' : 'Detay'}</span>
          </div>
          ${open ? `
            <div class="history-card-sets">
              ${(w.exercises || []).map((ex) => {
                const summary = (ex.sets || []).map((s) => `${s.warmup ? 'W:' : ''}${s.weight}×${s.reps}`).join(', ');
                return `
                  <div class="history-ex-row">
                    <span style="font-weight:600;">${escapeHTML(ex.name)}</span>
                    <span class="history-ex-sets">${escapeHTML(summary)}</span>
                  </div>
                `;
              }).join('')}
              ${w.cardio ? `<div class="muted small">🏃 ${escapeHTML(w.cardio.type)}: ${w.cardio.durationMin} dk · Eğim %${w.cardio.inclinePct} · ${w.cardio.speedKmh} km/sa</div>` : ''}
              ${w.notes ? `<div class="muted small">📝 ${escapeHTML(w.notes)}</div>` : ''}
              <div style="margin-top:6px;">
                <button class="btn btn-sm btn-ghost" type="button" data-copy-workout="${escapeHTML(w.id)}">Metin Kopyala</button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }).join('')}
  `;

  el.querySelectorAll('[data-toggle-history]').forEach((row) => {
    row.addEventListener('click', () => {
      const id = row.dataset.toggleHistory;
      state.expandedHistoryId = state.expandedHistoryId === id ? null : id;
      renderHistoryTab();
    });
  });

  el.querySelectorAll('[data-copy-workout]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const w = list.find((x) => x.id === btn.dataset.copyWorkout);
      if (!w) return;
      try {
        await navigator.clipboard.writeText(workoutToText(w));
        showToast('Seans özeti kopyalandı ✓');
      } catch {
        showToast('Kopyalanamadı.');
      }
    });
  });
}

// ---------------- Rendering: Tab 3 (Body & GLP-1) ----------------

function renderBodyTab() {
  const el = document.getElementById('tab-body');
  const data = state.measurements || {
    profile: { targetWeightKg: 98, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 },
    entries: [],
  };
  const entries = data.entries || [];
  const today = todayStr();
  const todayEntry = entries.find((e) => e.date === today) || {};
  const latestWeight = entries.find((e) => e.weightKg != null);
  const diffToTarget = latestWeight ? (latestWeight.weightKg - data.profile.targetWeightKg).toFixed(1) : '—';

  const curProtein = Number(todayEntry.proteinG) || 0;
  const curWater = Number(todayEntry.waterL) || 0;
  const proteinPct = Math.min(100, Math.round((curProtein / (data.profile.proteinGoalG || 175)) * 100));
  const waterPct = Math.min(100, Math.round((curWater / (data.profile.waterGoalL || 3)) * 100));

  el.innerHTML = `
    <div class="active-bar">
      <div class="stat-box">
        <div class="stat-val">${latestWeight ? latestWeight.weightKg : '—'} kg</div>
        <div class="stat-lbl">Son Kilo</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${data.profile.targetWeightKg} kg</div>
        <div class="stat-lbl">Hedef</div>
      </div>
      <div class="stat-box">
        <div class="stat-val">${diffToTarget !== '—' ? (Number(diffToTarget) > 0 ? `-${diffToTarget}` : `+${Math.abs(diffToTarget)}`) : '—'}</div>
        <div class="stat-lbl">Hedefe Kalan</div>
      </div>
    </div>

    <div class="card">
      <div style="font-weight:700; margin-bottom:10px;">Bugünkü GLP-1 & Ölçüm Kaydı (${today})</div>

      <div class="grid-2">
        <div class="field">
          <label for="mWeight">Sabah Aç Kilo (kg)</label>
          <input id="mWeight" class="input" type="number" inputmode="decimal" step="0.1" placeholder="Ör. 103.4" value="${todayEntry.weightKg ?? ''}" />
        </div>
        <div class="field">
          <label for="mWaist">Bel Çevresi (cm)</label>
          <input id="mWaist" class="input" type="number" inputmode="decimal" step="0.5" placeholder="Opsiyonel" value="${todayEntry.waistCm ?? ''}" />
        </div>
      </div>

      <div class="grid-3">
        <div class="field">
          <label for="mProtein">Protein (g)</label>
          <input id="mProtein" class="input" type="number" inputmode="numeric" placeholder="160-185" value="${todayEntry.proteinG ?? ''}" />
        </div>
        <div class="field">
          <label for="mWater">Su (L)</label>
          <input id="mWater" class="input" type="number" inputmode="decimal" step="0.25" placeholder="3.0+" value="${todayEntry.waterL ?? ''}" />
        </div>
        <div class="field">
          <label for="mSteps">Adım</label>
          <input id="mSteps" class="input" type="number" inputmode="numeric" placeholder="8000" value="${todayEntry.steps ?? ''}" />
        </div>
      </div>

      <div class="row-between" style="margin-bottom:12px;">
        <button id="btnAddWater" class="btn btn-sm btn-blue" type="button">+0.5 L Su</button>
        <button id="btnAddProtein" class="btn btn-sm btn-blue" type="button">+30 g Protein</button>
      </div>

      <div class="small muted">Protein Hedefi: ${curProtein} / ${data.profile.proteinGoalG} g (%${proteinPct})</div>
      <div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill" style="width:${proteinPct}%"></div></div>

      <div class="small muted">Su Hedefi: ${curWater.toFixed(1)} / ${data.profile.waterGoalL} L (%${waterPct})</div>
      <div class="progress-track" style="margin-bottom:12px;"><div class="progress-fill" style="width:${waterPct}%; background:var(--blue);"></div></div>

      <div class="field">
        <label for="mNote">Not (iğne günü, elektrolit, uyku vb.)</label>
        <input id="mNote" class="input" placeholder="Ör. İğne günü, enerji iyi" value="${escapeHTML(todayEntry.note || '')}" />
      </div>

      <button id="btnSaveMeasurement" class="btn btn-primary btn-block" type="button">Kaydet & GitHub'a Gönder</button>
    </div>

    <div class="section-heading">Kayıt Geçmişi</div>
    ${entries.map((e) => `
      <div class="card">
        <div class="row-between">
          <strong>${escapeHTML(e.date)}</strong>
          <span class="tag ${e.estimated ? 'tag-amber' : 'tag-green'}">
            ${e.weightKg != null ? `${e.estimated ? '~' : ''}${e.weightKg} kg` : 'Tartım yok'}
          </span>
        </div>
        <div class="muted small" style="margin-top:4px;">
          ${[
            e.waistCm ? `Bel: ${e.waistCm} cm` : null,
            e.proteinG ? `Protein: ${e.proteinG} g` : null,
            e.waterL ? `Su: ${e.waterL} L` : null,
            e.steps ? `Adım: ${Number(e.steps).toLocaleString('tr-TR')}` : null,
          ].filter(Boolean).join(' · ') || 'Ölçüm detayı yok'}
        </div>
        ${e.note ? `<div class="muted small" style="margin-top:3px;">📝 ${escapeHTML(e.note)}</div>` : ''}
      </div>
    `).join('')}
  `;

  el.querySelector('#btnAddWater')?.addEventListener('click', () => {
    const inp = el.querySelector('#mWater');
    inp.value = ((Number(inp.value) || 0) + 0.5).toFixed(2);
  });

  el.querySelector('#btnAddProtein')?.addEventListener('click', () => {
    const inp = el.querySelector('#mProtein');
    inp.value = (Number(inp.value) || 0) + 30;
  });

  el.querySelector('#btnSaveMeasurement')?.addEventListener('click', async () => {
    const entry = {
      date: today,
      weightKg: el.querySelector('#mWeight').value ? Number(el.querySelector('#mWeight').value) : null,
      estimated: false,
      waistCm: el.querySelector('#mWaist').value ? Number(el.querySelector('#mWaist').value) : null,
      proteinG: el.querySelector('#mProtein').value ? Number(el.querySelector('#mProtein').value) : null,
      waterL: el.querySelector('#mWater').value ? Number(el.querySelector('#mWater').value) : null,
      steps: el.querySelector('#mSteps').value ? Number(el.querySelector('#mSteps').value) : null,
      note: el.querySelector('#mNote').value.trim(),
    };
    if (!state.measurements) state.measurements = data;
    state.measurements.entries = [entry, ...entries.filter((x) => x.date !== today)]
      .sort((a, b) => b.date.localeCompare(a.date));
    saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);

    state.pending.measurements = true;
    saveJSON(STORAGE_KEYS.PENDING, state.pending);
    refreshSyncIndicator();
    renderBodyTab();

    if (hasGitHubConfig()) {
      await pushPendingToGitHub(false);
    } else {
      showToast('Ölçüm yerel kaydedildi ✓');
    }
  });
}

// ---------------- Rendering: Tab 4 (Settings & Sync) ----------------

function renderSettingsTab() {
  const el = document.getElementById('tab-settings');
  const pendingCount = (state.pending.sessions?.length || 0) + (state.pending.measurements ? 1 : 0);

  el.innerHTML = `
    <div class="card">
      <div class="row-between" style="margin-bottom:8px;">
        <strong>GitHub Otomatik Senkronizasyon</strong>
        <span class="tag ${hasGitHubConfig() ? 'tag-green' : 'tag-amber'}">${hasGitHubConfig() ? 'Bağlı' : 'Kurulum Bekliyor'}</span>
      </div>
      <p class="muted small" style="margin-top:0;">
        Token sadece bu cihazın tarayıcısında (<code>localStorage</code>) saklanır. Yalnızca <code>goktugu/workout</code> reposu için <strong>Contents: Read and write</strong> yetkili Fine-Grained Token oluşturman yeterlidir.
      </p>

      <div class="grid-2">
        <div class="field">
          <label for="cfgOwner">GitHub Kullanıcı</label>
          <input id="cfgOwner" class="input" value="${escapeHTML(state.config.owner)}" />
        </div>
        <div class="field">
          <label for="cfgRepo">Repo Adı</label>
          <input id="cfgRepo" class="input" value="${escapeHTML(state.config.repo)}" />
        </div>
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="cfgBranch">Branch</label>
          <input id="cfgBranch" class="input" value="${escapeHTML(state.config.branch || 'main')}" />
        </div>
        <div class="field">
          <label for="cfgRest">Varsayılan Dinlenme (sn)</label>
          <input id="cfgRest" class="input" type="number" inputmode="numeric" value="${state.config.restSec || 90}" />
        </div>
      </div>

      <div class="field">
        <label for="cfgToken">GitHub Fine-Grained Token (PAT)</label>
        <input id="cfgToken" class="input" type="password" placeholder="github_pat_..." value="${escapeHTML(state.config.token || '')}" autocomplete="off" />
      </div>

      <button id="btnSaveConfig" class="btn btn-primary btn-block" type="button">Ayarları Kaydet & Bağlantıyı Test Et</button>
    </div>

    <div class="card">
      <div style="font-weight:700; margin-bottom:10px;">Veri İşlemleri</div>
      <div class="grid-2" style="margin-bottom:10px;">
        <button id="btnPull" class="btn btn-blue" type="button">↓ GitHub'dan Çek</button>
        <button id="btnPush" class="btn" type="button">↑ Gönder ${pendingCount ? `(${pendingCount})` : ''}</button>
      </div>
      <button id="btnExportJSON" class="btn btn-ghost btn-block" type="button">Tüm Veriyi JSON Olarak İndir</button>
    </div>
  `;

  el.querySelector('#btnSaveConfig')?.addEventListener('click', async () => {
    state.config = {
      owner: el.querySelector('#cfgOwner').value.trim() || 'goktugu',
      repo: el.querySelector('#cfgRepo').value.trim() || 'workout',
      branch: el.querySelector('#cfgBranch').value.trim() || 'main',
      token: el.querySelector('#cfgToken').value.trim(),
      restSec: Number(el.querySelector('#cfgRest').value) || 90,
    };
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    refreshSyncIndicator();
    if (hasGitHubConfig()) {
      const ok = await pullFromGitHub(false);
      if (ok) renderSettingsTab();
    } else {
      showToast('Ayarlar yerel olarak kaydedildi.');
    }
  });

  el.querySelector('#btnPull')?.addEventListener('click', () => pullFromGitHub(false));
  el.querySelector('#btnPush')?.addEventListener('click', () => pushPendingToGitHub(false));
  el.querySelector('#btnExportJSON')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ workouts: state.workouts, measurements: state.measurements }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `workout_backup_${todayStr()}.json`;
    a.click();
  });
}

// ---------------- Exercise Modal ----------------

function openExerciseModal() {
  document.getElementById('exerciseSearch').value = '';
  state.muscleFilter = 'Tümü';
  renderExerciseModalList();
  document.getElementById('exerciseModal').classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function renderExerciseModalList() {
  const exercises = state.catalog?.exercises || [];
  const muscles = ['Tümü', 'Göğüs', 'Sırt', 'Omuz', 'Bacak', 'Biceps', 'Triceps'];
  const q = document.getElementById('exerciseSearch').value.trim().toLowerCase();

  const filtersEl = document.getElementById('muscleFilters');
  filtersEl.innerHTML = muscles.map((m) => `
    <button class="chip ${state.muscleFilter === m ? 'active' : ''}" type="button" data-muscle="${m}">${m}</button>
  `).join('');

  filtersEl.querySelectorAll('[data-muscle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.muscleFilter = btn.dataset.muscle;
      renderExerciseModalList();
    });
  });

  const filtered = exercises.filter((e) => {
    if (state.muscleFilter !== 'Tümü' && e.muscle !== state.muscleFilter) return false;
    if (q && !e.name.toLowerCase().includes(q) && !e.muscle.toLowerCase().includes(q)) return false;
    return true;
  });

  const listEl = document.getElementById('exerciseList');
  listEl.innerHTML = filtered.map((e) => `
    <button class="ex-pick-item" type="button" data-pick-ex="${escapeHTML(e.name)}">
      <div>
        <div style="font-weight:700;">${escapeHTML(e.name)}</div>
        <div class="muted small">${escapeHTML(e.muscle)} · ${escapeHTML(e.equipment)}${e.peakPR ? ` · PR ${e.peakPR.weight}×${e.peakPR.reps}` : ''}</div>
      </div>
      <span class="tag tag-green">+ Ekle</span>
    </button>
  `).join('') || '<div class="muted" style="padding:12px;">Eşleşen hareket bulunamadı.</div>';

  listEl.querySelectorAll('[data-pick-ex]').forEach((btn) => {
    btn.addEventListener('click', () => addExerciseToActive(btn.dataset.pickEx));
  });
}

// ---------------- Navigation & Boot ----------------

const TAB_TITLES = {
  workout: 'Antrenman',
  history: 'Geçmiş',
  body: 'Ölçüm & GLP-1',
  settings: 'Senkron & Ayarlar',
};

function switchTab(tab) {
  state.tab = tab;
  document.getElementById('headerTitle').textContent = TAB_TITLES[tab] || 'Workout';
  document.querySelectorAll('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === `tab-${tab}`));
  document.querySelectorAll('.nav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  renderAll();
}

function renderAll() {
  renderWorkoutTab();
  renderHistoryTab();
  renderBodyTab();
  renderSettingsTab();
}

async function init() {
  // Bottom nav
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Sync pill shortcut
  document.getElementById('syncBadge').addEventListener('click', () => {
    if (!hasGitHubConfig()) {
      switchTab('settings');
    } else if (state.pending.workouts || state.pending.measurements || state.pending.sessions?.length) {
      pushPendingToGitHub(false);
    } else {
      pullFromGitHub(false);
    }
  });

  // Rest timer buttons
  document.getElementById('restMinus').addEventListener('click', () => {
    state.restRemaining = Math.max(5, state.restRemaining - 15);
    renderRestBanner();
  });
  document.getElementById('restPlus').addEventListener('click', () => {
    state.restRemaining += 15;
    renderRestBanner();
  });
  document.getElementById('restSkip').addEventListener('click', stopRestTimer);

  // Modal close & search
  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => closeModal(el.dataset.closeModal));
  });
  document.getElementById('exerciseSearch').addEventListener('input', renderExerciseModalList);

  // Register Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  // Load initial data
  await loadBundledFallback();
  if (state.active) ensureSessionTimer();
  refreshSyncIndicator();
  renderAll();

  // Arka planda GitHub'dan en güncel veriyi çek
  if (hasGitHubConfig()) {
    pullFromGitHub(true);
  }
}

init();
