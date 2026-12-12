// Workout PWA v2 — Modern mobil antrenman & ölçüm takibi

const STORAGE_KEYS = {
  CONFIG: 'wt_gh_config_v1',
  CATALOG: 'wt_catalog_v1',
  WORKOUTS: 'wt_workouts_v1',
  MEASUREMENTS: 'wt_measurements_v1',
  ACTIVE: 'wt_active_session_v1',
  PENDING: 'wt_pending_sync_v1',
  TIMER: 'wt_rest_timer_v2',
};

const DEFAULT_CONFIG = {
  owner: 'goktugu',
  repo: 'workout',
  branch: 'main',
  token: '',
  restSec: 90,
  wakeLock: true,
  sound: true,
  notify: false,
};

const TR_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const TR_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const state = {
  tab: 'workout',
  config: { ...DEFAULT_CONFIG, ...loadJSON(STORAGE_KEYS.CONFIG, {}) },
  catalog: loadJSON(STORAGE_KEYS.CATALOG, null),
  workouts: loadJSON(STORAGE_KEYS.WORKOUTS, []),
  measurements: loadJSON(STORAGE_KEYS.MEASUREMENTS, null),
  active: loadJSON(STORAGE_KEYS.ACTIVE, null),
  pending: loadJSON(STORAGE_KEYS.PENDING, { workouts: false, measurements: false, sessions: [] }),
  timer: loadJSON(STORAGE_KEYS.TIMER, { endAt: 0, totalSec: 90 }),
  syncStatus: 'local',
  historyQuery: '',
  historyLimit: 20,
  muscleFilter: 'Tümü',
  bodyFormOpen: false,
  ghFormOpen: false,
  activeCardioOpen: false,
  activeNoteOpen: false,
  restInterval: null,
  sessionInterval: null,
  wakeLockSentinel: null,
  audioCtx: null,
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

function esc(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function fmtShortDate(iso = '') {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const m = TR_MONTHS[Number(parts[1]) - 1] || parts[1];
  return `${Number(parts[2])} ${m} ${parts[0].slice(2)}`;
}

function est1RM(w, r) {
  const weight = Number(w) || 0;
  const reps = Number(r) || 0;
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

function calcVolume(workout) {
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

function calcSets(workout) {
  let count = 0;
  for (const ex of workout.exercises || []) {
    for (const s of ex.sets || []) {
      if (s.done !== false && !s.warmup) count++;
    }
  }
  return count;
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function showToast(msg, ms = 2500) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), ms);
}

function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// ---------------- GitHub API ----------------

function hasGitHubConfig() {
  return Boolean(state.config.owner && state.config.repo && state.config.token);
}

async function ghRequest(path, options = {}) {
  const isGet = !options.method || options.method === 'GET';
  const url = `https://api.github.com/repos/${state.config.owner}/${state.config.repo}/contents/${path}${
    isGet ? `?ref=${encodeURIComponent(state.config.branch || 'main')}&t=${Date.now()}` : ''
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
    throw new Error(`GitHub ${res.status}: ${errText.slice(0, 120)}`);
  }
  return res.json();
}

async function ghReadJSON(path) {
  const data = await ghRequest(path);
  return { sha: data.sha, content: JSON.parse(base64ToUtf8(data.content)) };
}

async function ghWriteJSON(path, obj, message) {
  let sha;
  try {
    const existing = await ghRequest(path);
    sha = existing.sha;
  } catch (err) {
    if (!String(err.message).includes('404')) throw err;
  }
  return ghRequest(path, {
    method: 'PUT',
    body: JSON.stringify({
      message,
      content: utf8ToBase64(JSON.stringify(obj, null, 2) + '\n'),
      branch: state.config.branch || 'main',
      ...(sha ? { sha } : {}),
    }),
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
  if (!hasGitHubConfig()) updateSyncBadge('local', 'Yerel');
  else if (hasPending) updateSyncBadge('pending', 'Bekleyen');
  else updateSyncBadge('synced', 'Senkron');
}

async function pullFromGitHub(silent = false) {
  if (!hasGitHubConfig()) {
    if (!silent) showToast('Önce Ayarlar sekmesinden GitHub bağla.');
    return false;
  }
  updateSyncBadge('syncing', 'Senkron…');
  try {
    const [catRes, woRes, measRes] = await Promise.all([
      ghReadJSON('data/catalog.json'),
      ghReadJSON('data/workouts.json'),
      ghReadJSON('data/measurements.json'),
    ]);

    state.catalog = catRes.content;
    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);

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
    if (!silent) showToast('Veriler güncellendi ✓');
    return true;
  } catch (err) {
    console.error(err);
    updateSyncBadge('error', 'Hata');
    if (!silent) showToast(`Bağlantı hatası: ${err.message}`, 4000);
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
    if (!silent) showToast('Her şey güncel.');
    return true;
  }

  updateSyncBadge('syncing', 'Kaydediliyor…');
  try {
    const remainingSessions = [];
    for (const sess of state.pending.sessions || []) {
      try {
        await ghWriteJSON(`data/sessions/${sess.id}.json`, sess, `workout: ${sess.date} ${sess.name}`);
      } catch (e) {
        remainingSessions.push(sess);
        throw e;
      }
    }
    state.pending.sessions = remainingSessions;

    if (state.pending.workouts) {
      await ghWriteJSON('data/workouts.json', { workouts: state.workouts }, `workout: update workouts.json (${todayStr()})`);
      state.pending.workouts = false;
    }
    if (state.pending.measurements && state.measurements) {
      await ghWriteJSON('data/measurements.json', state.measurements, `measurements: update (${todayStr()})`);
      state.pending.measurements = false;
    }

    saveJSON(STORAGE_KEYS.PENDING, state.pending);
    refreshSyncIndicator();
    if (!silent) showToast('Kaydedildi ✓');
    return true;
  } catch (err) {
    console.error(err);
    saveJSON(STORAGE_KEYS.PENDING, state.pending);
    updateSyncBadge('error', 'Hata');
    if (!silent) showToast(`Kayıt hatası: ${err.message}`, 4000);
    return false;
  }
}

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
  } catch {}
}

// ---------------- Data Helpers ----------------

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

function getCurrentWeekDays() {
  const now = new Date();
  const dayIdx = (now.getDay() + 6) % 7; // Mon=0 .. Sun=6
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() - dayIdx);

  const trainedDates = new Set((state.workouts || []).map((w) => w.date));
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({
      label: TR_DAYS[i],
      iso,
      isToday: i === dayIdx,
      trained: trainedDates.has(iso),
    });
  }
  return days;
}

// ---------------- Rest Timer (Timestamp + WakeLock + Audio + Notify) ----------------

function unlockAudio() {
  if (!state.config.sound) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!state.audioCtx) state.audioCtx = new AudioCtx();
    if (state.audioCtx.state === 'suspended') state.audioCtx.resume();
  } catch {}
}

function playChime() {
  if (state.config.sound) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = state.audioCtx || new AudioCtx();
        state.audioCtx = ctx;
        if (ctx.state === 'suspended') ctx.resume();
        [880, 1174.66].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = freq;
          const t0 = ctx.currentTime + idx * 0.16;
          gain.gain.setValueAtTime(0.001, t0);
          gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.24);
        });
      }
    } catch {}
  }
  if (navigator.vibrate) navigator.vibrate([150, 70, 150]);
}

async function fireTimerNotification() {
  if (!state.config.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg?.showNotification) {
      await reg.showNotification('Dinlenme Bitti', {
        body: 'Sıradaki sete hazırsın!',
        icon: './icon.svg',
        tag: 'rest-timer',
        renotify: true,
      });
    } else {
      new Notification('Dinlenme Bitti', { body: 'Sıradaki sete hazırsın!' });
    }
  } catch {}
}

async function acquireWakeLock() {
  if (!state.config.wakeLock || !('wakeLock' in navigator)) return;
  try {
    if (!state.wakeLockSentinel) {
      state.wakeLockSentinel = await navigator.wakeLock.request('screen');
      state.wakeLockSentinel.addEventListener('release', () => {
        state.wakeLockSentinel = null;
        document.getElementById('wakeTag')?.classList.add('hidden');
      });
      document.getElementById('wakeTag')?.classList.remove('hidden');
    }
  } catch {}
}

async function releaseWakeLock() {
  try {
    if (state.wakeLockSentinel) {
      await state.wakeLockSentinel.release();
      state.wakeLockSentinel = null;
    }
  } catch {}
  document.getElementById('wakeTag')?.classList.add('hidden');
}

function getRestRemainingMs() {
  if (!state.timer.endAt) return 0;
  return state.timer.endAt - Date.now();
}

function tickRestTimer() {
  if (!state.timer.endAt) {
    renderRestBanner();
    return;
  }
  const remMs = getRestRemainingMs();
  if (remMs <= 0) {
    state.timer.endAt = 0;
    saveJSON(STORAGE_KEYS.TIMER, state.timer);
    clearInterval(state.restInterval);
    state.restInterval = null;
    releaseWakeLock();
    renderRestBanner();
    playChime();
    fireTimerNotification();
    showToast('Dinlenme bitti — sıradaki set!');
    return;
  }
  renderRestBanner();
}

function startRestTimer(seconds) {
  unlockAudio();
  const sec = seconds ?? (Number(state.config.restSec) || 90);
  state.timer = { endAt: Date.now() + sec * 1000, totalSec: sec };
  saveJSON(STORAGE_KEYS.TIMER, state.timer);
  clearInterval(state.restInterval);
  acquireWakeLock();
  renderRestBanner();
  state.restInterval = setInterval(tickRestTimer, 250);
}

function adjustRestTimer(deltaSec) {
  if (!state.timer.endAt) return;
  const newEnd = Math.max(Date.now() + 5000, state.timer.endAt + deltaSec * 1000);
  state.timer.endAt = newEnd;
  state.timer.totalSec = Math.max(state.timer.totalSec, Math.ceil((newEnd - Date.now()) / 1000));
  saveJSON(STORAGE_KEYS.TIMER, state.timer);
  renderRestBanner();
}

function stopRestTimer() {
  state.timer.endAt = 0;
  saveJSON(STORAGE_KEYS.TIMER, state.timer);
  clearInterval(state.restInterval);
  state.restInterval = null;
  releaseWakeLock();
  renderRestBanner();
}

function renderRestBanner() {
  const banner = document.getElementById('restBanner');
  const remMs = getRestRemainingMs();
  if (remMs > 0) {
    banner.classList.remove('hidden');
    document.getElementById('restClock').textContent = fmtDuration(remMs / 1000);
    const pct = Math.max(0, Math.min(100, (remMs / ((state.timer.totalSec || 90) * 1000)) * 100));
    document.getElementById('restProgress').style.width = `${pct}%`;
  } else {
    banner.classList.add('hidden');
  }
}

// ---------------- Active Workout Logic ----------------

function startWorkoutFromTemplate(templateId) {
  unlockAudio();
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
  state.activeCardioOpen = false;
  state.activeNoteOpen = false;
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
      clock.textContent = fmtDuration((Date.now() - state.active.startedAt) / 1000);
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
    showToast('En az 1 seti ✓ ile onayla.');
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

  switchTab('history');
  refreshSyncIndicator();

  if (hasGitHubConfig()) {
    await pushPendingToGitHub(false);
  } else {
    showToast('Antrenman yerel kaydedildi ✓');
  }
}

function cancelActiveWorkout() {
  if (!confirm('Antrenmanı kaydetmeden iptal etmek istiyor musun?')) return;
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

// ---------------- TAB 1: ANTRENMAN ----------------

function renderWorkoutTab() {
  const el = document.getElementById('tab-workout');
  if (!state.active) {
    const templates = state.catalog?.templates || [];
    const weekDays = getCurrentWeekDays();
    const weekCount = weekDays.filter((d) => d.trained).length;

    if (templates.length === 0) {
      el.innerHTML = `
        <div class="hero-card">
          <div style="font-size:19px; font-weight:800; margin-bottom:6px;">Hoş Geldin</div>
          <div class="muted small" style="margin-bottom:14px;">Programını ve geçmişini yüklemek için GitHub bağlantısını tamamla.</div>
          <button class="btn btn-primary btn-block" id="btnGoSync" type="button">Ayarlar → Bağla</button>
        </div>
        <button class="btn btn-soft btn-block" id="btnStartEmpty" type="button">+ Serbest Antrenman</button>
      `;
      el.querySelector('#btnGoSync')?.addEventListener('click', () => switchTab('settings'));
      el.querySelector('#btnStartEmpty')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
      return;
    }

    const featured = templates[0];
    const others = templates.slice(1);

    el.innerHTML = `
      <div class="card" style="padding:14px 16px;">
        <div class="row-between">
          <span style="font-weight:700; font-size:14px;">Bu Hafta</span>
          <span class="badge ${weekCount >= 3 ? 'badge-green' : 'badge-blue'}">${weekCount} / 3 gün</span>
        </div>
        <div class="week-strip">
          ${weekDays.map((d) => `
            <div class="day-pill ${d.trained ? 'trained' : ''} ${d.isToday ? 'today' : ''}">
              <span class="day-name">${d.label}</span>
              <span class="day-dot"></span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="hero-card">
        <div class="row-between" style="margin-bottom:10px;">
          <span class="badge badge-green">${esc(featured.tag || 'Sıradaki')}</span>
          <span class="muted small">${featured.exercises.length} hareket</span>
        </div>
        <div style="font-size:21px; font-weight:800; letter-spacing:-0.02em;">${esc(featured.name)}</div>
        <div class="muted small" style="margin:3px 0 16px;">${esc(featured.subtitle || '')}</div>
        <button class="btn btn-primary btn-block" data-start-template="${esc(featured.id)}" type="button">Başla</button>
      </div>

      <div class="section-label">Programlar</div>
      <div class="routine-grid">
        ${others.map((t) => `
          <button class="routine-tile" type="button" data-start-template="${esc(t.id)}">
            <span class="badge ${t.tag === 'Opsiyonel' ? 'badge-amber' : 'badge-blue'}">${esc(t.tag || 'Plan')}</span>
            <div>
              <div class="tile-title">${esc(t.name)}</div>
              <div class="tile-sub">${t.exercises.length} hareket</div>
            </div>
          </button>
        `).join('')}
      </div>

      <button class="btn btn-soft btn-block" id="btnStartEmpty" type="button">+ Serbest Antrenman</button>
    `;

    el.querySelectorAll('[data-start-template]').forEach((btn) => {
      btn.addEventListener('click', () => startWorkoutFromTemplate(btn.dataset.startTemplate));
    });
    el.querySelector('#btnStartEmpty')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
    return;
  }

  // Active workout screen
  const elapsed = (Date.now() - state.active.startedAt) / 1000;
  const doneSets = calcSets(state.active);
  const doneVol = calcVolume(state.active);

  el.innerHTML = `
    <div class="kpi-row">
      <div class="kpi-box">
        <div id="liveDuration" class="kpi-val">${fmtDuration(elapsed)}</div>
        <div class="kpi-lbl">Süre</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">${doneSets}</div>
        <div class="kpi-lbl">Set</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">${doneVol.toLocaleString('tr-TR')}</div>
        <div class="kpi-lbl">kg</div>
      </div>
    </div>

    <div class="active-top-actions">
      <input id="activeNameInput" class="title-input" value="${esc(state.active.name)}" aria-label="Antrenman adı" />
      <button id="btnFinishTop" class="btn btn-primary btn-sm" style="padding:0 18px;" type="button">Bitir</button>
      <button id="btnCancelActive" class="btn btn-danger btn-sm" type="button" aria-label="İptal">✕</button>
    </div>

    ${state.active.exercises.map((ex, exIdx) => {
      const info = getExerciseInfo(ex.name);
      const last = getLastPerformance(ex.name);
      const lastStr = last?.top ? `Son ${last.top.weight}×${last.top.reps}` : (info.targetW1 ? `Hedef ${info.targetW1} kg` : '');
      const prStr = info.peakPR ? `PR ${info.peakPR.weight}×${info.peakPR.reps}` : '';

      let workNum = 0;
      const rows = ex.sets.map((s, setIdx) => {
        if (!s.warmup) workNum++;
        const prevSet = !s.warmup ? last?.sets?.[workNum - 1] : null;
        const prevTxt = s.warmup ? 'Isınma' : (prevSet ? `${prevSet.weight}×${prevSet.reps}` : '—');
        return `
          <div class="set-row ${s.done ? 'done' : ''}">
            <button class="set-num ${s.warmup ? 'warmup' : ''}" type="button" data-toggle-warmup="${exIdx}:${setIdx}">${s.warmup ? 'W' : workNum}</button>
            <div class="prev-txt">${esc(prevTxt)}</div>
            <input class="num-in" type="number" inputmode="decimal" step="0.5" placeholder="kg" value="${s.weight ?? ''}" data-set-field="${exIdx}:${setIdx}:weight" />
            <input class="num-in" type="number" inputmode="numeric" step="1" placeholder="tek" value="${s.reps ?? ''}" data-set-field="${exIdx}:${setIdx}:reps" />
            <button class="check-btn ${s.done ? 'checked' : ''}" type="button" data-toggle-done="${exIdx}:${setIdx}" aria-label="Seti onayla">✓</button>
          </div>
        `;
      }).join('');

      return `
        <div class="ex-card">
          <div class="ex-head">
            <div>
              <div class="ex-title">${esc(ex.name)}</div>
              <div class="ex-sub-pills">
                ${lastStr ? `<span class="badge badge-blue">${esc(lastStr)}</span>` : ''}
                ${prStr ? `<span class="badge badge-amber">${esc(prStr)}</span>` : ''}
              </div>
            </div>
            <button class="circle-btn" type="button" data-remove-ex="${exIdx}" aria-label="Kaldır">✕</button>
          </div>

          <div class="set-head">
            <span>Set</span>
            <span>Önceki</span>
            <span>KG</span>
            <span>Tekrar</span>
            <span>✓</span>
          </div>
          ${rows}

          <div class="ex-foot">
            <button class="btn btn-soft btn-sm" style="flex:1;" type="button" data-add-set="${exIdx}">+ Set</button>
            <button class="btn btn-soft btn-sm" type="button" data-del-set="${exIdx}">−</button>
          </div>
        </div>
      `;
    }).join('')}

    <button id="btnOpenExPicker" class="btn btn-blue btn-block" style="margin-bottom:12px;" type="button">+ Hareket Ekle</button>

    <div class="list-group">
      <button class="list-row" id="btnToggleCardio" type="button">
        <span style="font-weight:600;">Kardiyo</span>
        <span class="badge ${state.active.cardioEnabled ? 'badge-green' : ''}">${state.active.cardioEnabled ? `${state.active.cardio.durationMin || 0} dk` : 'Ekle'}</span>
      </button>
      ${state.activeCardioOpen ? `
        <div style="padding:12px 16px; border-bottom:1px solid var(--border);">
          <div class="grid-3">
            <div class="field" style="margin:0;"><label>Süre (dk)</label><input class="input" type="number" inputmode="numeric" id="cDur" value="${state.active.cardio.durationMin ?? ''}" /></div>
            <div class="field" style="margin:0;"><label>Eğim %</label><input class="input" type="number" inputmode="decimal" step="0.5" id="cInc" value="${state.active.cardio.inclinePct ?? ''}" /></div>
            <div class="field" style="margin:0;"><label>Hız</label><input class="input" type="number" inputmode="decimal" step="0.1" id="cSpd" value="${state.active.cardio.speedKmh ?? ''}" /></div>
          </div>
        </div>
      ` : ''}
      <button class="list-row" id="btnToggleNote" type="button">
        <span style="font-weight:600;">Seans Notu</span>
        <span class="muted small">${state.active.notes ? 'Eklendi' : 'Ekle'}</span>
      </button>
      ${state.activeNoteOpen ? `
        <div style="padding:12px 16px;">
          <textarea id="activeNotes" class="input" rows="2" placeholder="Kısa not...">${esc(state.active.notes || '')}</textarea>
        </div>
      ` : ''}
    </div>

    <button id="btnFinishBottom" class="btn btn-primary btn-block" type="button">Antrenmanı Bitir</button>
  `;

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
    state.activeCardioOpen = !state.activeCardioOpen;
    state.active.cardioEnabled = state.activeCardioOpen || Boolean(state.active.cardio.durationMin);
    persistActive();
    renderWorkoutTab();
  });
  el.querySelector('#btnToggleNote')?.addEventListener('click', () => {
    state.activeNoteOpen = !state.activeNoteOpen;
    renderWorkoutTab();
  });

  ['cDur:durationMin', 'cInc:inclinePct', 'cSpd:speedKmh'].forEach((pair) => {
    const [id, key] = pair.split(':');
    el.querySelector(`#${id}`)?.addEventListener('input', (e) => {
      state.active.cardio[key] = e.target.value;
      state.active.cardioEnabled = true;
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
      state.active.exercises[ei].sets[si].warmup = !state.active.exercises[ei].sets[si].warmup;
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
      state.active.exercises.splice(Number(btn.dataset.removeEx), 1);
      persistActive();
      renderWorkoutTab();
    });
  });
}

// ---------------- TAB 2: GEÇMİŞ ----------------

function buildMonthlyBars(workouts) {
  const counts = new Map();
  for (const w of workouts) {
    const ym = (w.date || '').slice(0, 7);
    if (!ym) continue;
    counts.set(ym, (counts.get(ym) || 0) + 1);
  }
  const sorted = Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0])).slice(-8);
  const max = Math.max(1, ...sorted.map((x) => x[1]));
  return sorted.map(([ym, count]) => ({
    label: TR_MONTHS[Number(ym.slice(5, 7)) - 1] || ym.slice(5, 7),
    count,
    pct: Math.max(8, Math.round((count / max) * 100)),
  }));
}

function workoutToText(w) {
  const lines = [`${w.name} (${w.date} · ${w.durationMin} dk)`, `Toplam: ${calcSets(w)} set · ${calcVolume(w)} kg`, ''];
  for (const ex of w.exercises || []) {
    lines.push(ex.name);
    ex.sets.forEach((s, idx) => {
      lines.push(`  ${s.warmup ? 'W' : idx + 1}: ${s.weight} kg × ${s.reps} (1RM ${est1RM(s.weight, s.reps)})`);
    });
  }
  if (w.cardio) lines.push('', `Kardiyo: ${w.cardio.durationMin} dk · %${w.cardio.inclinePct} · ${w.cardio.speedKmh} km/s`);
  if (w.notes) lines.push('', `Not: ${w.notes}`);
  return lines.join('\n');
}

function openSessionModal(workoutId) {
  const w = (state.workouts || []).find((x) => x.id === workoutId);
  if (!w) return;
  document.getElementById('sessionModalTitle').textContent = w.name;
  document.getElementById('sessionModalSub').textContent = `${fmtShortDate(w.date)} · ${w.durationMin} dk · ${calcSets(w)} set · ${calcVolume(w).toLocaleString('tr-TR')} kg`;

  const body = document.getElementById('sessionModalBody');
  body.innerHTML = `
    ${(w.exercises || []).map((ex) => {
      const setsStr = (ex.sets || []).map((s) => `${s.warmup ? 'W ' : ''}${s.weight}×${s.reps}`).join('  ·  ');
      const top = (ex.sets || []).reduce((b, c) => (est1RM(c.weight, c.reps) > est1RM(b.weight, b.reps) ? c : b), ex.sets[0]);
      const rm = top ? est1RM(top.weight, top.reps) : 0;
      return `
        <div class="card" style="margin-bottom:0; padding:12px 14px;">
          <div class="row-between" style="margin-bottom:4px;">
            <strong style="font-size:14px;">${esc(ex.name)}</strong>
            ${rm ? `<span class="badge">1RM ${rm}</span>` : ''}
          </div>
          <div class="muted small" style="font-variant-numeric:tabular-nums;">${esc(setsStr)}</div>
        </div>
      `;
    }).join('')}
    ${w.cardio ? `<div class="card" style="margin-bottom:0; padding:12px 14px;"><span class="badge badge-blue">Kardiyo</span> <span class="small muted" style="margin-left:6px;">${w.cardio.durationMin} dk · %${w.cardio.inclinePct} · ${w.cardio.speedKmh} km/s</span></div>` : ''}
    ${w.notes ? `<div class="muted small" style="padding:4px 2px;">Not: ${esc(w.notes)}</div>` : ''}
    <button class="btn btn-soft btn-block" id="btnCopySession" type="button" style="margin-top:4px;">Özeti Kopyala</button>
  `;

  body.querySelector('#btnCopySession')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(workoutToText(w));
      showToast('Kopyalandı ✓');
    } catch {
      showToast('Kopyalanamadı');
    }
  });

  document.getElementById('sessionModal').classList.remove('hidden');
}

function renderHistoryTab() {
  const el = document.getElementById('tab-history');
  const all = state.workouts || [];
  const totalSets = all.reduce((sum, w) => sum + calcSets(w), 0);
  const thisMonth = todayStr().slice(0, 7);
  const monthCount = all.filter((w) => (w.date || '').startsWith(thisMonth)).length;
  const bars = buildMonthlyBars(all);

  const q = state.historyQuery.trim().toLowerCase();
  const filtered = q
    ? all.filter((w) =>
        (w.name || '').toLowerCase().includes(q) ||
        (w.date || '').includes(q) ||
        (w.exercises || []).some((e) => e.name.toLowerCase().includes(q))
      )
    : all;

  const visible = filtered.slice(0, state.historyLimit);

  el.innerHTML = `
    <div class="kpi-row">
      <div class="kpi-box">
        <div class="kpi-val">${all.length}</div>
        <div class="kpi-lbl">Toplam Seans</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">${totalSets.toLocaleString('tr-TR')}</div>
        <div class="kpi-lbl">Toplam Set</div>
      </div>
      <div class="kpi-box">
        <div class="kpi-val">${monthCount}</div>
        <div class="kpi-lbl">Bu Ay</div>
      </div>
    </div>

    ${bars.length > 1 ? `
      <div class="chart-card">
        <div class="row-between">
          <span style="font-weight:700; font-size:14px;">Aylık Sıklık</span>
          <span class="muted small">Son ${bars.length} aktif ay</span>
        </div>
        <div class="bar-chart">
          ${bars.map((b) => `
            <div class="bar-col">
              <span class="bar-count">${b.count}</span>
              <div class="bar-fill" style="height:${Math.round(b.pct * 0.56)}px;"></div>
              <span class="bar-lbl">${b.label}</span>
            </div>
          `).join('')}
        </div>
      </div>
    ` : ''}

    <div class="field" style="margin-bottom:10px;">
      <input id="historySearch" type="search" class="input" placeholder="Hareket veya tarih ara (ör. Leg Press)..." value="${esc(state.historyQuery)}" autocomplete="off" />
    </div>

    <div class="list-group">
      ${visible.length === 0 ? '<div class="list-row muted">Eşleşen kayıt yok.</div>' : visible.map((w) => `
        <button class="list-row" type="button" data-open-session="${esc(w.id)}">
          <div style="min-width:0;">
            <div style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(w.name)}</div>
            <div class="muted small">${fmtShortDate(w.date)} · ${w.durationMin} dk · ${calcSets(w)} set</div>
          </div>
          <div style="display:flex; align-items:center; gap:10px; flex-shrink:0;">
            <span class="small muted" style="font-variant-numeric:tabular-nums;">${calcVolume(w).toLocaleString('tr-TR')} kg</span>
            <span class="chevron">›</span>
          </div>
        </button>
      `).join('')}
    </div>

    ${filtered.length > visible.length ? `
      <button id="btnMoreHistory" class="btn btn-soft btn-block" type="button">Daha Fazla Göster (${filtered.length - visible.length})</button>
    ` : ''}
  `;

  el.querySelector('#historySearch')?.addEventListener('input', (e) => {
    state.historyQuery = e.target.value;
    state.historyLimit = 20;
    const pos = e.target.selectionStart;
    renderHistoryTab();
    const inp = document.getElementById('historySearch');
    if (inp) {
      inp.focus();
      inp.setSelectionRange(pos, pos);
    }
  });

  el.querySelectorAll('[data-open-session]').forEach((row) => {
    row.addEventListener('click', () => openSessionModal(row.dataset.openSession));
  });

  el.querySelector('#btnMoreHistory')?.addEventListener('click', () => {
    state.historyLimit += 25;
    renderHistoryTab();
  });
}

// ---------------- TAB 3: ÖLÇÜM (Clean, No GLP-1) ----------------

function buildWeightSparkline(entries) {
  const pts = entries.filter((e) => e.weightKg != null).slice(0, 12).reverse();
  if (pts.length < 2) return '';
  const vals = pts.map((p) => Number(p.weightKg));
  const min = Math.min(...vals) - 0.5;
  const max = Math.max(...vals) + 0.5;
  const range = Math.max(0.5, max - min);
  const w = 280;
  const h = 48;
  const coords = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * (w - 12) + 6;
    const y = h - 6 - ((v - min) / range) * (h - 12);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:48px; margin-top:10px; display:block;">
      <polyline fill="none" stroke="#30d158" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" points="${coords.join(' ')}" />
    </svg>
  `;
}

async function saveTodayMeasurement(partial) {
  const today = todayStr();
  const data = state.measurements || {
    profile: { targetWeightKg: 98, proteinGoalG: 175, waterGoalL: 3.0, stepsGoal: 8500 },
    entries: [],
  };
  const existing = (data.entries || []).find((e) => e.date === today) || {
    date: today,
    weightKg: null,
    estimated: false,
    waistCm: null,
    proteinG: null,
    waterL: null,
    steps: null,
    note: '',
  };
  const merged = { ...existing, ...partial, date: today };
  data.entries = [merged, ...(data.entries || []).filter((e) => e.date !== today)]
    .sort((a, b) => b.date.localeCompare(a.date));

  state.measurements = data;
  saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
  state.pending.measurements = true;
  saveJSON(STORAGE_KEYS.PENDING, state.pending);
  refreshSyncIndicator();
  renderBodyTab();

  if (hasGitHubConfig()) {
    await pushPendingToGitHub(true);
    showToast('Kaydedildi ✓');
  } else {
    showToast('Yerel kaydedildi ✓');
  }
}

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
  const target = data.profile?.targetWeightKg || 98;
  const curW = latestWeight ? Number(latestWeight.weightKg) : null;
  const diff = curW != null ? (curW - target).toFixed(1) : null;

  const curWater = Number(todayEntry.waterL) || 0;
  const curProtein = Number(todayEntry.proteinG) || 0;
  const waterGoal = data.profile?.waterGoalL || 3.0;
  const proteinGoal = data.profile?.proteinGoalG || 175;
  const waterPct = Math.min(100, Math.round((curWater / waterGoal) * 100));
  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));

  el.innerHTML = `
    <div class="hero-card">
      <div class="row-between">
        <span class="muted small">Güncel Kilo</span>
        <span class="badge badge-green">Hedef ${target} kg</span>
      </div>
      <div class="weight-hero" style="margin-top:6px;">
        <span class="weight-big">${curW != null ? curW.toFixed(1) : '—'}</span>
        <span class="muted" style="font-size:16px; font-weight:700;">kg</span>
        ${diff != null ? `<span class="muted small" style="margin-left:auto;">${Number(diff) > 0 ? `${diff} kg kaldı` : 'Hedefe ulaşıldı'}</span>` : ''}
      </div>
      ${buildWeightSparkline(entries)}
    </div>

    <div class="quick-metric-grid">
      <div class="metric-card">
        <div class="row-between">
          <span class="muted small">Su</span>
          <span class="small" style="color:var(--blue); font-weight:700;">${curWater.toFixed(1)} / ${waterGoal} L</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${waterPct}%; background:var(--blue);"></div></div>
        <button id="btnQuickWater" class="btn btn-blue btn-sm btn-block" style="margin-top:12px;" type="button">+0.5 L</button>
      </div>
      <div class="metric-card">
        <div class="row-between">
          <span class="muted small">Protein</span>
          <span class="small" style="color:var(--accent); font-weight:700;">${curProtein} / ${proteinGoal} g</span>
        </div>
        <div class="progress-track"><div class="progress-fill" style="width:${proteinPct}%;"></div></div>
        <button id="btnQuickProtein" class="btn btn-soft btn-sm btn-block" style="margin-top:12px; color:var(--accent);" type="button">+30 g</button>
      </div>
    </div>

    <button id="btnToggleBodyForm" class="btn btn-primary btn-block" style="margin-bottom:12px;" type="button">
      ${state.bodyFormOpen ? 'Formu Gizle' : '+ Tartım & Ölçüm Gir'}
    </button>

    ${state.bodyFormOpen ? `
      <div class="card">
        <div class="grid-2">
          <div class="field"><label>Kilo (kg)</label><input id="mWeight" class="input" type="number" inputmode="decimal" step="0.1" placeholder="103.5" value="${todayEntry.weightKg ?? ''}" /></div>
          <div class="field"><label>Bel (cm)</label><input id="mWaist" class="input" type="number" inputmode="decimal" step="0.5" placeholder="Opsiyonel" value="${todayEntry.waistCm ?? ''}" /></div>
        </div>
        <div class="grid-3">
          <div class="field"><label>Protein (g)</label><input id="mProtein" class="input" type="number" inputmode="numeric" value="${todayEntry.proteinG ?? ''}" /></div>
          <div class="field"><label>Su (L)</label><input id="mWater" class="input" type="number" inputmode="decimal" step="0.25" value="${todayEntry.waterL ?? ''}" /></div>
          <div class="field"><label>Adım</label><input id="mSteps" class="input" type="number" inputmode="numeric" value="${todayEntry.steps ?? ''}" /></div>
        </div>
        <div class="field"><label>Not</label><input id="mNote" class="input" placeholder="Opsiyonel not..." value="${esc(todayEntry.note || '')}" /></div>
        <button id="btnSaveMeasurement" class="btn btn-primary btn-block" type="button">Kaydet</button>
      </div>
    ` : ''}

    <div class="section-label">Kayıtlar</div>
    <div class="list-group">
      ${entries.length === 0 ? '<div class="list-row muted">Henüz ölçüm yok.</div>' : entries.slice(0, 15).map((e) => `
        <div class="list-row" style="cursor:default;">
          <div>
            <div style="font-weight:700;">${fmtShortDate(e.date)}</div>
            <div class="muted small">${[
              e.waistCm ? `Bel ${e.waistCm} cm` : null,
              e.proteinG ? `${e.proteinG}g pro` : null,
              e.waterL ? `${e.waterL}L su` : null,
              e.steps ? `${Number(e.steps).toLocaleString('tr-TR')} adım` : null,
            ].filter(Boolean).join(' · ') || '—'}</div>
          </div>
          <span class="badge ${e.estimated ? 'badge-amber' : 'badge-green'}">
            ${e.weightKg != null ? `${e.estimated ? '~' : ''}${e.weightKg} kg` : '—'}
          </span>
        </div>
      `).join('')}
    </div>
  `;

  el.querySelector('#btnQuickWater')?.addEventListener('click', () => {
    saveTodayMeasurement({ waterL: Math.round((curWater + 0.5) * 100) / 100 });
  });
  el.querySelector('#btnQuickProtein')?.addEventListener('click', () => {
    saveTodayMeasurement({ proteinG: curProtein + 30 });
  });
  el.querySelector('#btnToggleBodyForm')?.addEventListener('click', () => {
    state.bodyFormOpen = !state.bodyFormOpen;
    renderBodyTab();
  });
  el.querySelector('#btnSaveMeasurement')?.addEventListener('click', async () => {
    state.bodyFormOpen = false;
    await saveTodayMeasurement({
      weightKg: el.querySelector('#mWeight').value ? Number(el.querySelector('#mWeight').value) : null,
      estimated: false,
      waistCm: el.querySelector('#mWaist').value ? Number(el.querySelector('#mWaist').value) : null,
      proteinG: el.querySelector('#mProtein').value ? Number(el.querySelector('#mProtein').value) : null,
      waterL: el.querySelector('#mWater').value ? Number(el.querySelector('#mWater').value) : null,
      steps: el.querySelector('#mSteps').value ? Number(el.querySelector('#mSteps').value) : null,
      note: el.querySelector('#mNote').value.trim(),
    });
  });
}

// ---------------- TAB 4: AYARLAR & SENKRON ----------------

function renderSettingsTab() {
  const el = document.getElementById('tab-settings');
  const connected = hasGitHubConfig();
  const showForm = !connected || state.ghFormOpen;
  const pendingCount = (state.pending.sessions?.length || 0) + (state.pending.measurements ? 1 : 0);
  const restChoices = [60, 90, 120, 150];

  el.innerHTML = `
    <div class="section-label">Dinlenme Kronometresi</div>
    <div class="card">
      <div class="segmented" style="margin-bottom:14px;">
        ${restChoices.map((s) => `
          <button class="seg-btn ${Number(state.config.restSec) === s ? 'active' : ''}" type="button" data-rest-sec="${s}">${s}s</button>
        `).join('')}
      </div>

      <div class="row-between" style="padding:8px 0; border-top:1px solid var(--border);">
        <div>
          <div style="font-weight:600; font-size:14px;">Dinlenmede Ekranı Açık Tut</div>
          <div class="muted small">Süre bitene kadar kilitlenmeyi önler</div>
        </div>
        <label class="switch"><input type="checkbox" id="swWake" ${state.config.wakeLock ? 'checked' : ''} /><span class="slider"></span></label>
      </div>

      <div class="row-between" style="padding:8px 0; border-top:1px solid var(--border);">
        <div>
          <div style="font-weight:600; font-size:14px;">Ses & Titreşim</div>
          <div class="muted small">Süre dolduğunda bip sesi çalar</div>
        </div>
        <label class="switch"><input type="checkbox" id="swSound" ${state.config.sound ? 'checked' : ''} /><span class="slider"></span></label>
      </div>

      <div class="row-between" style="padding:8px 0 0; border-top:1px solid var(--border);">
        <div>
          <div style="font-weight:600; font-size:14px;">Tarayıcı Bildirimi</div>
          <div class="muted small">Desteklenen cihazlarda uyarı gösterir</div>
        </div>
        <label class="switch"><input type="checkbox" id="swNotify" ${state.config.notify ? 'checked' : ''} /><span class="slider"></span></label>
      </div>
    </div>

    <div class="section-label">GitHub Senkron</div>
    <div class="card">
      <div class="row-between">
        <div>
          <div style="font-weight:700;">${esc(state.config.owner)}/${esc(state.config.repo)}</div>
          <div class="muted small">${connected ? 'Otomatik senkron aktif' : 'Bağlantı bekleniyor'}</div>
        </div>
        ${connected ? `<button id="btnToggleGhForm" class="btn btn-soft btn-sm" type="button">${showForm ? 'Gizle' : 'Düzenle'}</button>` : '<span class="badge badge-amber">Kurulum</span>'}
      </div>

      ${showForm ? `
        <div style="margin-top:14px; padding-top:14px; border-top:1px solid var(--border);">
          <div class="grid-2">
            <div class="field"><label>Kullanıcı</label><input id="cfgOwner" class="input" value="${esc(state.config.owner)}" /></div>
            <div class="field"><label>Repo</label><input id="cfgRepo" class="input" value="${esc(state.config.repo)}" /></div>
          </div>
          <div class="field"><label>Branch</label><input id="cfgBranch" class="input" value="${esc(state.config.branch || 'main')}" /></div>
          <div class="field"><label>Fine-Grained Token (PAT)</label><input id="cfgToken" class="input" type="password" placeholder="github_pat_..." value="${esc(state.config.token || '')}" autocomplete="off" /></div>
          <button id="btnSaveConfig" class="btn btn-primary btn-block" type="button">Kaydet & Bağlan</button>
        </div>
      ` : ''}
    </div>

    <div class="list-group">
      <button id="btnPull" class="list-row" type="button">
        <span style="font-weight:600;">GitHub'dan Yenile</span>
        <span class="chevron">↓</span>
      </button>
      <button id="btnPush" class="list-row" type="button">
        <span style="font-weight:600;">Bekleyenleri Gönder</span>
        <span class="badge ${pendingCount ? 'badge-amber' : ''}">${pendingCount}</span>
      </button>
      <button id="btnExportJSON" class="list-row" type="button">
        <span style="font-weight:600;">JSON Yedek İndir</span>
        <span class="chevron">›</span>
      </button>
    </div>
  `;

  el.querySelectorAll('[data-rest-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.config.restSec = Number(btn.dataset.restSec);
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
      renderSettingsTab();
      showToast(`Dinlenme: ${state.config.restSec} sn`);
    });
  });

  el.querySelector('#swWake')?.addEventListener('change', (e) => {
    state.config.wakeLock = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
  });

  el.querySelector('#swSound')?.addEventListener('change', (e) => {
    state.config.sound = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
  });

  el.querySelector('#swNotify')?.addEventListener('change', async (e) => {
    if (e.target.checked && 'Notification' in window) {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        e.target.checked = false;
        state.config.notify = false;
        saveJSON(STORAGE_KEYS.CONFIG, state.config);
        showToast('Bildirim izni verilmedi.');
        return;
      }
    }
    state.config.notify = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
  });

  el.querySelector('#btnToggleGhForm')?.addEventListener('click', () => {
    state.ghFormOpen = !state.ghFormOpen;
    renderSettingsTab();
  });

  el.querySelector('#btnSaveConfig')?.addEventListener('click', async () => {
    state.config.owner = el.querySelector('#cfgOwner').value.trim() || 'goktugu';
    state.config.repo = el.querySelector('#cfgRepo').value.trim() || 'workout';
    state.config.branch = el.querySelector('#cfgBranch').value.trim() || 'main';
    state.config.token = el.querySelector('#cfgToken').value.trim();
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    refreshSyncIndicator();
    if (hasGitHubConfig()) {
      const ok = await pullFromGitHub(false);
      if (ok) {
        state.ghFormOpen = false;
        renderSettingsTab();
      }
    } else {
      showToast('Ayarlar kaydedildi.');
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

// ---------------- Modals ----------------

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
    <button class="ex-pick" type="button" data-pick-ex="${esc(e.name)}">
      <div>
        <div style="font-weight:700; font-size:14.5px;">${esc(e.name)}</div>
        <div class="muted small">${esc(e.muscle)}${e.peakPR ? ` · PR ${e.peakPR.weight}×${e.peakPR.reps}` : ''}</div>
      </div>
      <span class="badge badge-green">+</span>
    </button>
  `).join('') || '<div class="muted small" style="padding:12px;">Hareket bulunamadı.</div>';

  listEl.querySelectorAll('[data-pick-ex]').forEach((btn) => {
    btn.addEventListener('click', () => addExerciseToActive(btn.dataset.pickEx));
  });
}

// ---------------- Navigation & Boot ----------------

const TAB_TITLES = {
  workout: 'Antrenman',
  history: 'Geçmiş',
  body: 'Ölçüm',
  settings: 'Ayarlar',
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
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.getElementById('syncBadge').addEventListener('click', () => {
    if (!hasGitHubConfig()) switchTab('settings');
    else if (state.pending.workouts || state.pending.measurements || state.pending.sessions?.length) pushPendingToGitHub(false);
    else pullFromGitHub(false);
  });

  document.getElementById('restMinus').addEventListener('click', () => adjustRestTimer(-15));
  document.getElementById('restPlus').addEventListener('click', () => adjustRestTimer(15));
  document.getElementById('restSkip').addEventListener('click', stopRestTimer);

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => closeModal(el.dataset.closeModal));
  });
  document.getElementById('exerciseSearch').addEventListener('input', renderExerciseModalList);

  // Kilit ekranından / arka plandan dönünce kronometreyi anında senkronize et
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      if (state.timer.endAt) {
        tickRestTimer();
        if (getRestRemainingMs() > 0) acquireWakeLock();
      }
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  await loadBundledFallback();
  if (state.active) ensureSessionTimer();
  if (state.timer.endAt) {
    tickRestTimer();
    if (getRestRemainingMs() > 0) {
      state.restInterval = setInterval(tickRestTimer, 250);
    }
  }

  refreshSyncIndicator();
  renderAll();

  if (hasGitHubConfig()) {
    pullFromGitHub(true);
  }
}

init();
