// KADANS PWA v49 — Full-Stack Audit Hardening, IDB/SW Sync Integrity, 21-Theme AA Contrast & 3-UI Parity
import { MUSCLE_TR, renderMuscleMapSVG, renderMuscleHeatmapSVG, renderMuscleRecoverySVG, renderRawHeatmapSVGs, renderMusclePickerSVG, renderMiniMusclePreviewSVG } from './muscles.js?v=49';
import { EXERCISE_META } from './exercise-meta.js?v=49';
import { BUILTIN_TIPS, TIP_CATEGORIES } from './tips.js?v=49';
import { generateSessionCardBlob, saveOrShareCardBlob } from './share-card.js?v=49';
import {
  toNum,
  parseOptNum,
  est1RM,
  SET_TYPE_META,
  RPE_CHOICES,
  normalizeSetType,
  cycleSetType,
  applySetTypeToSet,
  formatRpeBadge,
  inferEquipment,
  isExerciseBlockedByRules as isBlockedByRulesCore,
  isBilateralDumbbellExercise,
  getVolumeMultiplier,
  calcVolume as calcVolumeCore,
  calcSets,
  isCompoundExercise,
  computeSmartRestSec,
  computePeakRecovery,
  computeRelativeStrengthSeries,
  getCoreWorkingSets,
  evaluateProgressiveOverload,
  computeSessionTargetRecommendations,
  computeWeeklyMuscleTargets,
  computeCardioMetrics,
  computeMovingAverageWeight,
  buildPlateBreakdown,
  workoutsToCSV,
} from './analytics.js?v=49';
import {
  unionLocalWins,
  mergeWorkoutsWithRemote,
  mergeMeasurementsWithRemote,
  applyTemplateRotationById,
  mergeCatalogWithRemote,
} from './sync.js?v=49';
import {
  idbSet,
  hydrateWorkoutsFromIDB,
  estimateStorageStats,
} from './storage-idb.js?v=49';
import {
  extractCardioFromTreadmillPhoto,
  generateSessionCoachAnalysis,
} from './ai.js?v=49';
import {
  renderUiModeSwitcherHTML,
  bindUiModeSwitcher,
  renderAtelierHeader,
  renderAtelierWorkoutTab,
  renderAtelierHistoryTab,
  renderAtelierBodyTab,
} from './studio.js?v=49';
import {
  renderApexHeader,
  renderApexWorkoutTab,
  renderApexHistoryTab,
  renderApexBodyTab,
} from './apex.js?v=49';

const PUSH_WORKER_URL = 'https://kadans-push.goktugunal.workers.dev';
const FREE_EX_IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises';

const DEFAULT_MEASUREMENT_PROFILE = {
  targetWeightKg: null,
  proteinGoalG: 175,
  waterGoalL: 3.0,
  stepsGoal: 8500,
};

let exUidCounter = 0;
function makeExerciseUid() {
  return `ex_${Date.now().toString(36)}_${(++exUidCounter).toString(36)}`;
}

const THEMES = [
  { id: 'classic',   name: 'Klasik',    sub: 'OLED · mavi',          themeColor: '#000000', bg: '#050609', card: '#14151b', accent: '#0a84ff', bar: '#f5f5f7', burst: ['#0a84ff', '#30d158', '#f5f5f7'] },
  { id: 'obsidiyen', name: 'Obsidiyen', sub: 'Saf siyah · volt',      themeColor: '#000000', bg: '#000000', card: '#0e1015', accent: '#c8ff2e', bar: '#e8ff9c', burst: ['#c8ff2e', '#ffffff', '#9ce600'] },
  { id: 'monolit',   name: 'Monolit',   sub: 'Kömür · şampanya',      themeColor: '#0a0908', bg: '#0a0908', card: '#181511', accent: '#d8b473', bar: '#f6f2ea', burst: ['#d8b473', '#f6f2ea', '#b88a44'] },
  { id: 'braun',     name: 'Braun',     sub: 'Donanım · turuncu',     themeColor: '#111113', bg: '#111113', card: '#1c1d21', accent: '#ff4d00', bar: '#f2f2f0', burst: ['#ff4d00', '#ff9c70', '#f2f2f0'] },
  { id: 'daylight',  name: 'Daylight',  sub: 'Açık · kontrast Hero',  themeColor: '#f2f3f7', bg: '#f2f3f7', card: '#ffffff', accent: '#0057ff', bar: '#0f1116', burst: ['#0057ff', '#0ea64b', '#0f1116'] },
  { id: 'kinetic',   name: 'Kinetic',   sub: 'Atletik · kırmızı',     themeColor: '#050507', bg: '#050507', card: '#14151c', accent: '#ff375f', bar: '#ffffff', burst: ['#ff375f', '#ff7a59', '#ffffff'] },
  { id: 'manifesto', name: 'MANİFESTO', sub: 'Brutalist · kağıt',     themeColor: '#ece9e0', bg: '#ece9e0', card: '#e2dfd5', accent: '#ff2600', bar: '#0a0a0c', burst: ['#ff2600', '#0a0a0c', '#ff6b4a'] },
];

const KADANS_LOGO_SVG = `<svg class="brand-mark" width="21" height="21" viewBox="0 0 512 512" aria-hidden="true"><rect x="108" y="88" width="66" height="336" rx="10" fill="currentColor"/><polygon points="208,248 342,88 416,88 280,248" fill="currentColor"/><polygon points="208,266 282,266 416,424 338,424" fill="currentColor"/><rect x="208" y="234" width="74" height="44" rx="7" fill="var(--blue)"/></svg>`;

const ICONS = {
  play: '<svg class="ui-ico" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
  clock: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
  layers: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 12 12 17 22 12"/><polyline points="2 17 12 22 22 17"/></svg>',
  bolt: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  push: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="8 7 17 7 17 16"/></svg>',
  pull: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="17" y1="7" x2="7" y2="17"/><polyline points="16 17 7 17 7 8"/></svg>',
  balance: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/></svg>',
  calendar: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><line x1="16" y1="3" x2="16" y2="7"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
  target: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>',
  plus: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  water: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.7l5.7 6.8a7.4 7.4 0 1 1-11.4 0L12 2.7z"/></svg>',
  flame: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.5c2.2 3.1 6 5.8 6 10.2a6 6 0 1 1-12 0c0-2.1.8-4 2.2-5.4.1 1.7 1.2 2.9 2.3 2.9-.5-2.6.2-5.2 1.5-7.7z"/></svg>',
  scale: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 10a4 4 0 0 1 8 0"/><line x1="12" y1="10" x2="14.2" y2="7.8"/></svg>',
  spark: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/></svg>',
  refresh: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
  star: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  starFilled: '<svg class="ui-ico" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
  link: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  swap: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="17 2 21 6 17 10"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 22 3 18 7 14"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>',
  sliders: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="8" x2="20" y2="8"/><line x1="4" y1="16" x2="20" y2="16"/><circle cx="9" cy="8" r="2" fill="var(--surface)"/><circle cx="15" cy="16" r="2" fill="var(--surface)"/></svg>',
  share: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>',
  edit: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
  arrowUp: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg>',
  arrowDown: '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>',
};

function getRoutineIcon(tpl) {
  const n = (tpl?.name || '').toLocaleLowerCase('tr-TR');
  if (n.includes('itiş') || n.includes('göğüs') || n.includes('push')) return ICONS.push;
  if (n.includes('çekiş') || n.includes('sırt') || n.includes('pull')) return ICONS.pull;
  if (n.includes('pump') || n.includes('detay')) return ICONS.bolt;
  return ICONS.balance;
}

const MUSCLE_COLORS = Object.assign(Object.create(null), {
  'Göğüs': '#0a84ff',
  'Sırt': '#30d158',
  'Omuz': '#bf5af2',
  'Bacak': '#ff9f0a',
  'Biceps': '#64d2ff',
  'Triceps': '#ff6482',
  'Karın': '#ffd60a',
});

const STORAGE_KEYS = {
  CONFIG: 'wt_gh_config_v1',
  CATALOG: 'wt_catalog_v1',
  WORKOUTS: 'wt_workouts_v1',
  MEASUREMENTS: 'wt_measurements_v1',
  ACTIVE: 'wt_active_session_v1',
  PENDING: 'wt_pending_sync_v1',
  TIMER: 'wt_rest_timer_v2',
  TIPS_FAVS: 'wt_tips_favs_v1',
  TIPS_CUSTOM: 'wt_tips_custom_v1',
  TIPS_SEEN: 'wt_tips_seen_v1',
  EX_NOTES: 'wt_ex_notes_v1',
};

const DEFAULT_CONFIG = {
  owner: '',
  repo: '',
  branch: 'main',
  token: '',
  restSec: 120,
  autoRest: true,
  pairDumbbellVolume: true,
  wakeLock: true,
  sound: true,
  soundMode: 'ambient',
  haptic: true,
  notify: false,
  keepPushForeground: false,
  pushApiKey: '',
  geminiApiKey: '',
  ntfyTopic: '',
  theme: 'classic',
  ui: 'atelier',
  motion: true,
  showTips: true,
};

const UI_MODES = ['atelier', 'classic', 'apex'];
const UI_LABELS = { atelier: 'Atelier', classic: 'Klasik', apex: 'Apex' };

const TR_MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const TR_MONTHS_FULL = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const TR_DAYS = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

const SVG_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
const SVG_CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
const SVG_CHEV_LEFT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>';
const SVG_CHEV_RIGHT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
const SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
const SVG_SYNC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>';
const SVG_CAMERA = '<svg class="ui-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>';

function getDefaultMotionPref() {
  try {
    return !window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  } catch {
    return true;
  }
}

function sanitizeActive(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.exercises)) return null;
  const exercises = raw.exercises
    .filter((ex) => ex && typeof ex === 'object' && typeof ex.name === 'string' && ex.name.trim())
    .map((ex) => {
      const rpeNum = Number(ex.rpe);
      return {
        ...ex,
        _uid: ex._uid || makeExerciseUid(),
        name: ex.name.trim(),
        targetReps: ex.targetReps || '10-12',
        collapsed: Boolean(ex.collapsed),
        rpe: Number.isFinite(rpeNum) && rpeNum >= 5 && rpeNum <= 10 ? rpeNum : null,
        sets: Array.isArray(ex.sets) && ex.sets.length
          ? ex.sets.map((s) => {
              const st = normalizeSetType(s);
              return {
                weight: s?.weight ?? '',
                reps: s?.reps ?? '',
                warmup: st === 'warmup',
                ...(st === 'drop' || st === 'failure' ? { setType: st } : {}),
                done: Boolean(s?.done),
                ...(s?.pr ? { pr: String(s.pr) } : {}),
              };
            })
          : [{ weight: '', reps: 10, warmup: false, done: false }],
      };
    });
  const c = raw.cardio && typeof raw.cardio === 'object' ? raw.cardio : {};
  return {
    startedAt: Number.isFinite(Number(raw.startedAt)) ? Number(raw.startedAt) : Date.now(),
    date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : todayStr(),
    startTime: typeof raw.startTime === 'string' && /^\d{2}:\d{2}$/.test(raw.startTime) ? raw.startTime : '12:00',
    name: typeof raw.name === 'string' ? raw.name : 'Antrenman',
    templateId: raw.templateId || 'custom',
    notes: typeof raw.notes === 'string' ? raw.notes : '',
    cardioEnabled: Boolean(raw.cardioEnabled),
    cardio: {
      type: typeof c.type === 'string' ? c.type : 'Eğimli Yürüyüş',
      durationMin: c.durationMin ?? '',
      distanceKm: c.distanceKm ?? '',
      elevationM: c.elevationM ?? '',
      ...(Number.isFinite(Number(c.inclinePct)) && Number(c.inclinePct) > 0 ? { inclinePct: Number(c.inclinePct) } : {}),
      ...(Number.isFinite(Number(c.speedKmh)) && Number(c.speedKmh) > 0 ? { speedKmh: Number(c.speedKmh) } : {}),
      ...(Number.isFinite(Number(c.calories)) && Number(c.calories) > 0 ? { calories: Number(c.calories) } : {}),
      timerRunningAt: Number.isFinite(Number(c.timerRunningAt)) && Number(c.timerRunningAt) > 0 ? Number(c.timerRunningAt) : 0,
      timerAccSec: Number.isFinite(Number(c.timerAccSec)) && Number(c.timerAccSec) > 0 ? Number(c.timerAccSec) : 0,
    },
    exercises,
  };
}

function sanitizePending(raw) {
  const p = raw && typeof raw === 'object' ? raw : {};
  const strArr = (arr) => (Array.isArray(arr) ? arr.filter((x) => typeof x === 'string' && x.trim()) : []);
  return {
    workouts: Boolean(p.workouts),
    measurements: Boolean(p.measurements),
    catalog: Boolean(p.catalog),
    sessions: Array.isArray(p.sessions)
      ? p.sessions.filter((s) => s && typeof s === 'object' && !Array.isArray(s) && typeof s.id === 'string' && s.id.trim())
      : [],
    dirtyWorkoutIds: strArr(p.dirtyWorkoutIds),
    deletedWorkoutIds: strArr(p.deletedWorkoutIds),
    fullReplaceWorkouts: Boolean(p.fullReplaceWorkouts),
    dirtyMeasurementDates: strArr(p.dirtyMeasurementDates),
    deletedMeasurementDates: strArr(p.deletedMeasurementDates),
    dirtyMeasurementProfile: Boolean(p.dirtyMeasurementProfile),
    fullReplaceMeasurements: Boolean(p.fullReplaceMeasurements),
    catalogNextTemplateId: typeof p.catalogNextTemplateId === 'string' && p.catalogNextTemplateId.trim() ? p.catalogNextTemplateId : null,
    catalogDirtyTemplates: Boolean(p.catalogDirtyTemplates),
    catalogDirtyExercises: strArr(p.catalogDirtyExercises),
    catalogDirtyNotes: strArr(p.catalogDirtyNotes),
    fullReplaceCatalog: Boolean(p.fullReplaceCatalog),
  };
}

function sanitizeTimer(raw) {
  const t = raw && typeof raw === 'object' ? raw : {};
  return {
    endAt: Number.isFinite(Number(t.endAt)) ? Number(t.endAt) : 0,
    totalSec: Number.isFinite(Number(t.totalSec)) && Number(t.totalSec) > 0 ? Number(t.totalSec) : 120,
    exerciseName: typeof t.exerciseName === 'string' ? t.exerciseName : '',
    restLabel: typeof t.restLabel === 'string' && t.restLabel ? t.restLabel : 'DİNLENME',
    fgPushCancelled: Boolean(t.fgPushCancelled),
    remotePushScheduled: Boolean(t.remotePushScheduled),
  };
}

const storedConfigRaw = loadJSON(STORAGE_KEYS.CONFIG, {});
const safeStoredConfig = storedConfigRaw && typeof storedConfigRaw === 'object' ? storedConfigRaw : {};
const mergedConfig = { ...DEFAULT_CONFIG, ...safeStoredConfig };
if (safeStoredConfig.motion === undefined) {
  mergedConfig.motion = getDefaultMotionPref();
}
if (!safeStoredConfig.restDefaultMigratedV41) {
  const prevRest = safeStoredConfig.restSec;
  if (prevRest === undefined || prevRest === null || Number(prevRest) === 90) {
    mergedConfig.restSec = 120;
  }
  mergedConfig.restDefaultMigratedV41 = true;
  try {
    localStorage.setItem(STORAGE_KEYS.CONFIG, JSON.stringify(mergedConfig));
  } catch {}
}

const storedWorkoutsRaw = loadJSON(STORAGE_KEYS.WORKOUTS, []);
const state = {
  tab: 'workout',
  config: mergedConfig,
  catalog: loadJSON(STORAGE_KEYS.CATALOG, null),
  workouts: Array.isArray(storedWorkoutsRaw) ? storedWorkoutsRaw : [],
  measurements: loadJSON(STORAGE_KEYS.MEASUREMENTS, null),
  active: sanitizeActive(loadJSON(STORAGE_KEYS.ACTIVE, null)),
  pending: sanitizePending(loadJSON(STORAGE_KEYS.PENDING, {})),
  timer: sanitizeTimer(loadJSON(STORAGE_KEYS.TIMER, null)),
  syncStatus: 'local',
  historyQuery: '',
  historyLimit: 20,
  historyChartMode: 'calendar',
  historyMuscleMode: 'volume',
  historySelectedMuscle: null,
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  calSelectedDate: null,
  tipsFavs: loadJSON(STORAGE_KEYS.TIPS_FAVS, []),
  tipsCustom: loadJSON(STORAGE_KEYS.TIPS_CUSTOM, []),
  tipsSeen: loadJSON(STORAGE_KEYS.TIPS_SEEN, []),
  exNotes: loadJSON(STORAGE_KEYS.EX_NOTES, {}),
  activeTipId: null,
  tipsFocusId: null,
  restTip: null,
  restTipOpen: false,
  restDoneUntil: 0,
  restDoneTimer: null,
  sessionEditOpen: false,
  sessionFullDraft: null,
  sessionCoachLoading: false,
  sessionCoachCache: {},
  cardioOcrBusy: false,
  tipsFilter: 'Tümü',
  tipsFormOpen: false,
  routineDraft: null,
  routineSearch: '',
  swapExIdx: null,
  editingNoteEx: null,
  muscleFilter: 'Tümü',
  pickerShowMap: false,
  pickerMuscleZone: null,
  ghFormOpen: false,
  ntfyFormOpen: false,
  aiFormOpen: false,
  webPushSub: null,
  webPushBusy: false,
  webPushDiag: '',
  activeCardioOpen: false,
  activeNoteOpen: false,
  atelierActiveView: 'focus',
  atelierFocusExName: null,
  atelierFocusExUid: null,
  lastPRShimmEx: -1,
  justCheckedSetKey: null,
  justCheckedSetTimer: null,
  restInterval: null,
  sessionInterval: null,
  motionInterval: null,
  lastCountdownSec: 0,
  wakeLockSentinel: null,
  audioCtx: null,
  chimeUnlocked: false,
};

function getActiveThemeMeta() {
  return THEMES.find((t) => t.id === state.config.theme) || THEMES[0];
}

function getActiveUiMode() {
  if (state.config.ui === 'classic' || state.config.ui === 'apex') return state.config.ui;
  return 'atelier';
}

function isAtelierUI() {
  return getActiveUiMode() === 'atelier';
}

function isApexUI() {
  return getActiveUiMode() === 'apex';
}

function isFocusCockpitUI() {
  return isAtelierUI() || isApexUI();
}

function applyAppearance() {
  const themeMeta = getActiveThemeMeta();
  state.config.theme = themeMeta.id;
  state.config.ui = getActiveUiMode();
  document.body.dataset.theme = themeMeta.id;
  document.body.dataset.ui = state.config.ui;
  document.body.dataset.motion = state.config.motion !== false ? 'on' : 'off';
  const metaColor = document.querySelector('meta[name="theme-color"]');
  if (metaColor) {
    const apexDarkColor = state.config.ui === 'apex' && (themeMeta.id === 'classic' || themeMeta.id === 'kinetic')
      ? '#080a0e'
      : themeMeta.themeColor;
    metaColor.setAttribute('content', apexDarkColor);
  }
  const statusBarMeta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (statusBarMeta) {
    const isLight = themeMeta.id === 'daylight' || themeMeta.id === 'manifesto';
    statusBarMeta.setAttribute('content', isLight ? 'default' : 'black-translucent');
  }
}

function setUiMode(nextUi) {
  const clean = nextUi === 'classic' || nextUi === 'apex' ? nextUi : 'atelier';
  if (state.config.ui === clean) return;
  state.config.ui = clean;
  saveJSON(STORAGE_KEYS.CONFIG, state.config);
  applyAppearance();
  triggerHaptic('light');
  playTapPop();
  renderAll();
  triggerPanelEntrance(document.getElementById(`tab-${state.tab}`));
  const themesModal = document.getElementById('themesModal');
  if (themesModal && !themesModal.classList.contains('hidden')) {
    renderThemesModalBody();
  }
  showToast(`Arayüz: ${UI_LABELS[clean] || clean}`);
}

function cycleUiMode() {
  const cur = getActiveUiMode();
  const idx = UI_MODES.indexOf(cur);
  const next = UI_MODES[(idx + 1) % UI_MODES.length];
  setUiMode(next);
}

function getStudioCtx() {
  return {
    state,
    DEFAULT_MEASUREMENT_PROFILE,
    esc,
    ICONS,
    MUSCLE_COLORS,
    SVG_CHECK,
    SVG_CHEV,
    SVG_X,
    SVG_SYNC,
    todayStr,
    fmtShortDate,
    fmtDuration,
    formatHeaderDate,
    formatCardioSummary,
    est1RM,
    calcVolume,
    calcSets,
    toNum,
    normalizeSetType,
    getSetBadgeDisplay,
    getExercisePeakRecovery,
    renderExerciseRpeBarHTML,
    renderActiveCardioExpandHTML,
    renderWeeklyMuscleTargetsHTML,
    hasGitHubConfig,
    hasAnyPending,
    pushPendingToGitHub,
    pullFromGitHub,
    switchTab,
    showToast,
    triggerHaptic,
    playTapPop,
    cycleUiMode,
    detectSetPR,
    getCurrentWeekDays,
    getMondayIso,
    computeWeeklyStreak,
    computeMuscleRecoveryHours,
    computeMuscleZoneBreakdown,
    computeWeeklyMuscleTargets,
    getUnderworkedMuscles,
    buildMonthlyBars,
    buildWeightSparkline,
    getActiveHomeTip,
    isTipFav,
    toggleTipFav,
    pickRandomTip,
    getTemplateAnatomy,
    getTemplateLastDoneLabel,
    getTemplateMuscleDots,
    getSessionMuscleDots,
    getExerciseInfo,
    getLastPerformance,
    getProgressiveOverloadCoach,
    getExerciseSetupNote,
    getLivePeakPR,
    renderMiniMusclePreviewSVG,
    renderMuscleRecoverySVG,
    renderRecoveryInspector,
    renderMuscleHeatmapSVG,
    renderHeatmapInspector,
    renderActivityCalendar,
    bindMuscleMapClicks,
    startWorkoutFromTemplate,
    finishActiveWorkout,
    persistActive,
    saveTodayMeasurement,
    openCalendarModal,
    openTipsModal,
    openRoutineModal,
    openExerciseModal,
    openExerciseProgressModal,
    openSessionModal,
    openBodyModal,
    renderWorkoutTab,
    renderHistoryTab,
    bindActiveWorkoutEvents,
  };
}

applyAppearance();

// ---------------- Utilities ----------------

function getScrollBehavior() {
  return state.config.motion === false || !getDefaultMotionPref() ? 'instant' : 'smooth';
}

let quotaWarnedOnce = false;

function loadJSON(key, fallback) {
  let raw = null;
  try {
    raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.error(`localStorage parse error (${key}):`, err);
    if (raw) {
      try {
        localStorage.setItem(`${key}_corrupt_${Date.now()}`, raw);
      } catch {}
    }
    return fallback;
  }
}

const IDB_MIRROR_KEYS = new Set([
  STORAGE_KEYS.WORKOUTS,
  STORAGE_KEYS.CATALOG,
  STORAGE_KEYS.MEASUREMENTS,
]);

function saveJSON(key, value) {
  if (IDB_MIRROR_KEYS.has(key)) {
    idbSet(key, value).catch(() => {});
  }
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.error('localStorage error:', err);
    const isQuota = err?.name === 'QuotaExceededError' || err?.code === 22;
    if (isQuota && key === STORAGE_KEYS.WORKOUTS && Array.isArray(value) && value.length > 80) {
      // Keep recent 80 sessions in synchronous localStorage while full archive lives safely in IndexedDB & GitHub
      try {
        localStorage.setItem(key, JSON.stringify(value.slice(0, 80)));
        return true;
      } catch {}
    }
    if (!quotaWarnedOnce && isQuota) {
      quotaWarnedOnce = true;
      setTimeout(() => {
        if (typeof showToast === 'function') {
          showToast('Yerel önbellek sınırı — tam arşiv IndexedDB üzerinde korunuyor', 5500);
        }
      }, 50);
    }
    return false;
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

function calcVolume(workout) {
  return calcVolumeCore(workout, {
    getInfo: getExerciseInfo,
    pairDumbbell: state.config.pairDumbbellVolume !== false,
  });
}

function fmtDuration(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function showToast(msg, ms = 2400, action = null) {
  const el = document.getElementById('toast');
  if (!el) return;
  clearTimeout(el._t);
  const hasAction = Boolean(action && typeof action.onClick === 'function');
  const duration = hasAction ? Math.max(6000, ms) : ms;
  el._remaining = duration;
  const startTimer = () => {
    clearTimeout(el._t);
    el._startedAt = Date.now();
    el._t = setTimeout(() => el.classList.add('hidden'), Math.max(1200, el._remaining));
  };
  const pauseTimer = () => {
    if (!el._t) return;
    clearTimeout(el._t);
    el._t = null;
    const elapsed = Date.now() - (el._startedAt || Date.now());
    el._remaining = Math.max(1500, (el._remaining || duration) - elapsed);
  };
  if (!el._pauseBound) {
    el.addEventListener('mouseenter', pauseTimer);
    el.addEventListener('mouseleave', () => { if (!el.classList.contains('hidden')) startTimer(); });
    el.addEventListener('focusin', pauseTimer);
    el.addEventListener('focusout', () => { if (!el.classList.contains('hidden')) startTimer(); });
    el._pauseBound = true;
  }
  if (hasAction) {
    el.innerHTML = `<span class="toast-msg">${esc(msg)}</span><button class="toast-action" type="button">${esc(action.label || 'Geri Al')}</button>`;
    el.classList.add('has-action');
    el.querySelector('.toast-action')?.addEventListener('click', () => {
      clearTimeout(el._t);
      el.classList.add('hidden');
      action.onClick();
    });
  } else {
    el.textContent = msg;
    el.classList.remove('has-action');
  }
  el.classList.remove('hidden');
  startTimer();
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

const GH_SEGMENT_RE = /^[\w.-]+$/;
const SESSION_ID_RE = /^[\w-]+$/;
const pendingDirtyRev = { workouts: 0, measurements: 0, catalog: 0 };
let syncInFlight = false;
let pushQueued = false;
let pullQueued = false;
let debouncedPushTimer = null;
let syncRetryTimer = null;
let syncFailStreak = 0;
let lastPullAt = 0;
let authErrorToastShown = false;
let silentErrorToastShown = false;

const SYNC_STATUS_META = {
  synced: { label: 'Bulut senkronu güncel — yenilemek için dokun', glyph: '✓' },
  pending: { label: 'Gönderilmeyi bekleyen yerel değişiklikler var — senkronize et', glyph: '•' },
  syncing: { label: 'Bulutla senkronize ediliyor', glyph: '' },
  offline: { label: 'Çevrimdışı mod — tüm kayıtlar bu cihazda güvende', glyph: '–' },
  error: { label: 'Senkron hatası — tekrar denemek için dokun', glyph: '!' },
  local: { label: 'Yerel mod (GitHub bağlı değil)', glyph: '' },
};

function hasAnyPending() {
  return Boolean(
    state.pending.workouts ||
    state.pending.measurements ||
    state.pending.catalog ||
    (state.pending.sessions?.length > 0) ||
    (state.pending.deletedWorkoutIds?.length > 0)
  );
}

function markPending(kind, workoutId = null) {
  if (kind === 'workouts' || kind === 'measurements' || kind === 'catalog') {
    state.pending[kind] = true;
    pendingDirtyRev[kind]++;
  }
  if (workoutId) {
    const id = String(workoutId);
    const ids = new Set(Array.isArray(state.pending.dirtyWorkoutIds) ? state.pending.dirtyWorkoutIds : []);
    ids.add(id);
    state.pending.dirtyWorkoutIds = Array.from(ids);
    if (Array.isArray(state.pending.deletedWorkoutIds)) {
      state.pending.deletedWorkoutIds = state.pending.deletedWorkoutIds.filter((x) => x !== id);
    }
  }
  saveJSON(STORAGE_KEYS.PENDING, state.pending);
}

function markWorkoutDeleted(workoutId) {
  if (!workoutId) return;
  const id = String(workoutId);
  state.pending.workouts = true;
  pendingDirtyRev.workouts++;
  const del = new Set(Array.isArray(state.pending.deletedWorkoutIds) ? state.pending.deletedWorkoutIds : []);
  del.add(id);
  state.pending.deletedWorkoutIds = Array.from(del);
  state.pending.dirtyWorkoutIds = (state.pending.dirtyWorkoutIds || []).filter((x) => x !== id);
  state.pending.sessions = (state.pending.sessions || []).filter((s) => s?.id !== id);
  saveJSON(STORAGE_KEYS.PENDING, state.pending);
}

function markPendingMeasurement(dateIso = null, { deleted = false, profile = false, fullReplace = false } = {}) {
  state.pending.measurements = true;
  pendingDirtyRev.measurements++;
  if (fullReplace) {
    state.pending.fullReplaceMeasurements = true;
  }
  if (profile) {
    state.pending.dirtyMeasurementProfile = true;
  }
  if (dateIso) {
    const dirty = new Set(state.pending.dirtyMeasurementDates || []);
    const del = new Set(state.pending.deletedMeasurementDates || []);
    if (deleted) {
      del.add(dateIso);
      dirty.delete(dateIso);
    } else {
      dirty.add(dateIso);
      del.delete(dateIso);
    }
    state.pending.dirtyMeasurementDates = Array.from(dirty);
    state.pending.deletedMeasurementDates = Array.from(del);
  }
  saveJSON(STORAGE_KEYS.PENDING, state.pending);
}

function markPendingCatalog({
  nextTemplateId = null,
  templates = false,
  exerciseName = null,
  exerciseNames = [],
  noteKey = null,
  fullReplace = false,
} = {}) {
  state.pending.catalog = true;
  pendingDirtyRev.catalog++;
  if (fullReplace) state.pending.fullReplaceCatalog = true;
  if (templates) state.pending.catalogDirtyTemplates = true;
  if (nextTemplateId) state.pending.catalogNextTemplateId = String(nextTemplateId);
  const namesToAdd = [
    ...(exerciseName ? [String(exerciseName)] : []),
    ...(Array.isArray(exerciseNames) ? exerciseNames.filter(Boolean).map(String) : []),
  ];
  if (namesToAdd.length) {
    const exSet = new Set(state.pending.catalogDirtyExercises || []);
    for (const n of namesToAdd) exSet.add(n);
    state.pending.catalogDirtyExercises = Array.from(exSet);
  }
  if (noteKey) {
    const noteSet = new Set(state.pending.catalogDirtyNotes || []);
    noteSet.add(String(noteKey));
    state.pending.catalogDirtyNotes = Array.from(noteSet);
  }
  saveJSON(STORAGE_KEYS.PENDING, state.pending);
}

function enqueuePendingSession(sess) {
  if (!sess?.id) return;
  const nonce = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const copy = { ...sess, _syncNonce: nonce };
  state.pending.sessions = [...(state.pending.sessions || []).filter((s) => s.id !== sess.id), copy];
  markPending('workouts', sess.id);
}

function scheduleDebouncedPush(delayMs = 2800) {
  if (!hasGitHubConfig()) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    refreshSyncIndicator();
    return;
  }
  clearTimeout(debouncedPushTimer);
  debouncedPushTimer = setTimeout(() => {
    debouncedPushTimer = null;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      refreshSyncIndicator();
      return;
    }
    pushPendingToGitHub(true);
  }, delayMs);
}

function ghBaseHeaders(options = {}) {
  return {
    Authorization: `Bearer ${state.config.token.trim()}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };
}

const GH_FETCH_TIMEOUT_MS = 20000;

async function fetchWithTimeout(url, options = {}, timeoutMs = GH_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      const timeoutErr = new Error('GitHub isteği zaman aşımına uğradı');
      timeoutErr.code = 'TIMEOUT';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function ghRequest(path, options = {}) {
  const owner = String(state.config.owner || '').trim();
  const repo = String(state.config.repo || '').trim();
  if (!GH_SEGMENT_RE.test(owner) || !GH_SEGMENT_RE.test(repo)) {
    throw new Error('Geçersiz GitHub kullanıcı veya repo adı');
  }
  const encodedPath = String(path || '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  const isGet = !options.method || options.method === 'GET';
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${encodedPath}${
    isGet ? `?ref=${encodeURIComponent(state.config.branch || 'main')}&t=${Date.now()}` : ''
  }`;
  const res = await fetchWithTimeout(url, {
    ...options,
    headers: ghBaseHeaders(options),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`GitHub ${res.status}: ${errText.slice(0, 120)}`);
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

async function ghReadBlobBase64(sha) {
  const owner = String(state.config.owner || '').trim();
  const repo = String(state.config.repo || '').trim();
  const url = `https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/git/blobs/${encodeURIComponent(sha)}`;
  const res = await fetchWithTimeout(url, { headers: ghBaseHeaders() });
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    const err = new Error(`GitHub Blob ${res.status}: ${errText.slice(0, 120)}`);
    err.status = res.status;
    throw err;
  }
  const blob = await res.json();
  return blob.content || '';
}

async function ghDeleteFile(path, message, maxAttempts = 2) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let sha;
    try {
      const existing = await ghRequest(path);
      sha = existing?.sha;
    } catch (err) {
      if (err?.status === 404) return false;
      throw err;
    }
    if (!sha) return false;
    try {
      await ghRequest(path, {
        method: 'DELETE',
        body: JSON.stringify({
          message,
          sha,
          branch: state.config.branch || 'main',
        }),
      });
      return true;
    } catch (err) {
      if (err?.status === 404) return false;
      if ((err?.status === 409 || err?.status === 422) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 300 * attempt));
        continue;
      }
      throw err;
    }
  }
  return false;
}

async function ghReadJSON(path) {
  const data = await ghRequest(path);
  let b64 = data.content || '';
  // GitHub Contents API truncates content (>1 MB) with encoding: "none"
  if ((!b64 || data.encoding === 'none') && data.sha) {
    b64 = await ghReadBlobBase64(data.sha);
  }
  try {
    return { sha: data.sha, content: JSON.parse(base64ToUtf8(b64)) };
  } catch (parseErr) {
    const err = new Error(`Bozuk uzak JSON (${path})`);
    err.code = 'JSON_PARSE';
    err.sha = data.sha;
    throw err;
  }
}

async function ghWriteJSON(path, objOrMergeFn, message, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    let sha;
    let remoteContent = null;
    try {
      const existing = await ghReadJSON(path);
      sha = existing.sha;
      remoteContent = existing.content;
    } catch (err) {
      if (err?.status === 404) {
        sha = undefined;
        remoteContent = null;
      } else if (err?.code === 'JSON_PARSE' && err.sha) {
        // Recover from hand-edited malformed remote JSON by keeping sha and overwriting cleanly
        sha = err.sha;
        remoteContent = null;
      } else {
        throw err;
      }
    }

    const payload = typeof objOrMergeFn === 'function'
      ? objOrMergeFn(remoteContent)
      : objOrMergeFn;

    try {
      return await ghRequest(path, {
        method: 'PUT',
        body: JSON.stringify({
          message,
          content: utf8ToBase64(JSON.stringify(payload, null, 2) + '\n'),
          branch: state.config.branch || 'main',
          ...(sha ? { sha } : {}),
        }),
      });
    } catch (err) {
      if ((err?.status === 409 || err?.status === 422) && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 300 * attempt));
        continue;
      }
      throw err;
    }
  }
}

// Sync merge functions imported from ./sync.js?v=46

function setSyncStatus(status) {
  state.syncStatus = status;
  const pendingOffline = status === 'offline' && hasAnyPending();
  const meta = SYNC_STATUS_META[status] || SYNC_STATUS_META.local;
  const label = pendingOffline
    ? 'Çevrimdışı mod — bekleyen kayıtlar internet gelince gönderilecek'
    : meta.label;
  const btn = document.getElementById('syncBtn');
  if (btn) {
    btn.className = `icon-status-btn ${status}${pendingOffline ? ' has-pending' : ''}`;
    btn.dataset.syncStatus = status;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
  }
  const dot = document.getElementById('syncDot');
  if (dot) {
    dot.textContent = pendingOffline ? '•' : meta.glyph;
    dot.setAttribute('aria-hidden', 'true');
  }
}

function refreshSyncIndicator() {
  if (!hasGitHubConfig()) setSyncStatus('local');
  else if (typeof navigator !== 'undefined' && navigator.onLine === false) setSyncStatus('offline');
  else if (hasAnyPending()) setSyncStatus('pending');
  else setSyncStatus('synced');
}

function notifySyncError(err, silent) {
  const status = err?.status;
  if (status === 401 || status === 403) {
    if (!silent || !authErrorToastShown) {
      authErrorToastShown = true;
      showToast('GitHub token geçersiz veya yetkisiz — Ayarlardan kontrol et', 6500);
    }
    return;
  }
  if (!silent) {
    showToast(`Senkron hatası: ${err?.message || 'Bilinmeyen hata'}`, 4200);
  } else if (!silentErrorToastShown) {
    silentErrorToastShown = true;
    showToast('Bulut senkronu başarısız — yerel kayıt güvende', 5500, {
      label: 'Tekrar Dene',
      onClick: () => pushPendingToGitHub(false),
    });
  }
}

function scheduleSyncBackoffRetry() {
  clearTimeout(syncRetryTimer);
  if (!hasGitHubConfig() || !hasAnyPending() || !navigator.onLine) return;
  syncFailStreak = Math.min(syncFailStreak + 1, 5);
  const delayMs = Math.min(300000, 15000 * Math.pow(2, syncFailStreak - 1));
  syncRetryTimer = setTimeout(() => {
    syncRetryTimer = null;
    if (document.visibilityState === 'visible' && navigator.onLine && hasAnyPending()) {
      pushPendingToGitHub(true);
    }
  }, delayMs);
}

async function pullFromGitHub(silent = false) {
  if (!hasGitHubConfig()) {
    if (!silent) showToast('Önce Ayarlar sekmesinden GitHub bağla.');
    return false;
  }
  if (navigator.onLine === false) {
    refreshSyncIndicator();
    if (!silent) {
      showToast(
        hasAnyPending()
          ? 'Çevrimdışısın — bekleyen kayıtların internet gelince gönderilecek'
          : 'Çevrimdışısın — tüm verilerin bu cihazda kullanılabilir'
      );
    }
    return false;
  }
  if (syncInFlight) {
    pullQueued = true;
    if (!silent) showToast('Senkronizasyon devam ediyor, ardından yenilenecek...');
    return false;
  }
  syncInFlight = true;
  setSyncStatus('syncing');
  try {
    const [catSettled, woSettled, measSettled] = await Promise.allSettled([
      ghReadJSON('data/catalog.json'),
      ghReadJSON('data/workouts.json'),
      ghReadJSON('data/measurements.json'),
    ]);

    const failures = [catSettled, woSettled, measSettled].filter((r) => r.status === 'rejected');
    if (failures.length === 3) {
      throw failures[0].reason;
    }

    if (catSettled.status === 'fulfilled') {
      const remoteCat = catSettled.value?.content;
      if (remoteCat && typeof remoteCat === 'object' && !Array.isArray(remoteCat)) {
        state.catalog = state.pending.catalog
          ? mergeCatalogWithRemote(state.catalog, remoteCat, state.pending)
          : remoteCat;
        saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
        if (state.catalog?.exerciseNotes && typeof state.catalog.exerciseNotes === 'object') {
          state.exNotes = { ...state.catalog.exerciseNotes };
          saveJSON(STORAGE_KEYS.EX_NOTES, state.exNotes);
        }
      }
    }

    if (woSettled.status === 'fulfilled') {
      const remoteObj = woSettled.value?.content;
      const remoteWorkouts = Array.isArray(remoteObj?.workouts) ? remoteObj.workouts : null;
      if (remoteWorkouts !== null) {
        const dirtyIds = new Set(Array.isArray(state.pending.dirtyWorkoutIds) ? state.pending.dirtyWorkoutIds : []);
        const deletedIds = new Set(Array.isArray(state.pending.deletedWorkoutIds) ? state.pending.deletedWorkoutIds : []);
        for (const ps of state.pending.sessions || []) {
          if (ps?.id && !deletedIds.has(ps.id)) dirtyIds.add(ps.id);
        }
        if (state.pending.fullReplaceWorkouts) {
          // Keep pending local full-replace intact until pushed
          state.workouts = [...(state.workouts || [])].sort((a, b) => (b.id || '').localeCompare(a.id || ''));
        } else if (state.pending.workouts && dirtyIds.size === 0 && deletedIds.size === 0) {
          state.workouts = unionLocalWins(state.workouts, remoteWorkouts);
        } else {
          state.workouts = mergeWorkoutsWithRemote(state.workouts, remoteWorkouts, dirtyIds, deletedIds);
        }
        saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
      }
    }

    if (measSettled.status === 'fulfilled') {
      const remoteMeas = measSettled.value?.content;
      if (remoteMeas && typeof remoteMeas === 'object' && !Array.isArray(remoteMeas) && Array.isArray(remoteMeas.entries)) {
        state.measurements = state.pending.measurements
          ? mergeMeasurementsWithRemote(state.measurements, remoteMeas, state.pending)
          : remoteMeas;
        saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
      }
    }

    lastPullAt = Date.now();
    authErrorToastShown = false;
    silentErrorToastShown = false;
    syncFailStreak = 0;
    refreshSyncIndicator();
    renderAll();
    if (!silent) showToast(failures.length ? 'Kısmen güncellendi' : 'Veriler güncellendi');
    return true;
  } catch (err) {
    console.error(err);
    setSyncStatus('error');
    notifySyncError(err, silent);
    return false;
  } finally {
    syncInFlight = false;
    if (pushQueued) {
      pushQueued = false;
      setTimeout(() => pushPendingToGitHub(true), 250);
    } else if (pullQueued) {
      pullQueued = false;
      setTimeout(() => pullFromGitHub(true), 250);
    }
  }
}

async function pushPendingToGitHub(silent = false) {
  if (!hasGitHubConfig()) {
    refreshSyncIndicator();
    return false;
  }
  if (navigator.onLine === false) {
    refreshSyncIndicator();
    if (!silent) {
      showToast(
        hasAnyPending()
          ? 'Çevrimdışısın — kayıtların cihazda güvende, internet gelince gönderilecek'
          : 'Çevrimdışısın — tüm verilerin bu cihazda kullanılabilir'
      );
    }
    return false;
  }
  if (!hasAnyPending()) {
    refreshSyncIndicator();
    if (!silent) showToast('Tüm veriler güncel');
    return true;
  }
  if (syncInFlight) {
    pushQueued = true;
    return true;
  }

  syncInFlight = true;
  setSyncStatus('syncing');
  const errors = [];
  try {
    const deletedSetAtStart = new Set(Array.isArray(state.pending.deletedWorkoutIds) ? state.pending.deletedWorkoutIds : []);
    const queue = [...(state.pending.sessions || [])];
    const doneNonces = new Set();
    const doneLegacyIds = new Set();
    for (const sess of queue) {
      const rawId = String(sess?.id || '').trim();
      const safeId = SESSION_ID_RE.test(rawId) ? rawId : rawId.replace(/[^\w-]+/g, '_');
      if (!safeId || deletedSetAtStart.has(rawId)) {
        if (sess?._syncNonce) doneNonces.add(sess._syncNonce);
        else if (sess?.id) doneLegacyIds.add(sess.id);
        continue;
      }
      const { _syncNonce, ...cleanSess } = sess;
      try {
        await ghWriteJSON(`data/sessions/${safeId}.json`, cleanSess, `workout: ${cleanSess.date} ${cleanSess.name}`);
        if (_syncNonce) doneNonces.add(_syncNonce);
        else doneLegacyIds.add(sess.id);
      } catch (err) {
        console.error(`Session push failed (${safeId}):`, err);
        errors.push(err);
        if (err?.status === 401 || err?.status === 403) break;
      }
    }
    if (doneNonces.size > 0 || doneLegacyIds.size > 0) {
      state.pending.sessions = (state.pending.sessions || []).filter((s) =>
        s._syncNonce ? !doneNonces.has(s._syncNonce) : !doneLegacyIds.has(s.id)
      );
      saveJSON(STORAGE_KEYS.PENDING, state.pending);
    }

    let authFailed = errors.some((e) => e?.status === 401 || e?.status === 403);

    if (!authFailed && (state.pending.workouts || state.pending.deletedWorkoutIds?.length > 0)) {
      const startRev = pendingDirtyRev.workouts;
      const dirtyIdsSnapshot = new Set(Array.isArray(state.pending.dirtyWorkoutIds) ? state.pending.dirtyWorkoutIds : []);
      const deletedIdsSnapshot = new Set(Array.isArray(state.pending.deletedWorkoutIds) ? state.pending.deletedWorkoutIds : []);
      const fullReplaceSnapshot = Boolean(state.pending.fullReplaceWorkouts);
      let mergedResult = null;
      let deleteErrors = 0;

      // Remove deleted individual session files on GitHub so build scripts won't resurrect them
      for (const delId of deletedIdsSnapshot) {
        if (dirtyIdsSnapshot.has(delId)) continue;
        const rawId = String(delId || '').trim();
        const safeId = SESSION_ID_RE.test(rawId) ? rawId : rawId.replace(/[^\w-]+/g, '_');
        if (!safeId) continue;
        try {
          await ghDeleteFile(`data/sessions/${safeId}.json`, `workout: delete session ${safeId}`);
        } catch (err) {
          console.error(`Session delete failed (${safeId}):`, err);
          errors.push(err);
          deleteErrors++;
          if (err?.status === 401 || err?.status === 403) {
            authFailed = true;
            break;
          }
        }
      }

      if (!authFailed) {
        try {
          await ghWriteJSON(
            'data/workouts.json',
            (remote) => {
              const hasValidRemoteArr = Array.isArray(remote?.workouts);
              const remoteArr = hasValidRemoteArr ? remote.workouts : null;
              if (fullReplaceSnapshot) {
                mergedResult = [...(state.workouts || [])].sort((a, b) => (b.id || '').localeCompare(a.id || ''));
              } else if (!hasValidRemoteArr) {
                // Remote missing/corrupt: preserve local history minus tombstones
                mergedResult = (state.workouts || [])
                  .filter((w) => w?.id && !deletedIdsSnapshot.has(w.id))
                  .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
              } else if (dirtyIdsSnapshot.size > 0 || deletedIdsSnapshot.size > 0) {
                mergedResult = mergeWorkoutsWithRemote(state.workouts, remoteArr, dirtyIdsSnapshot, deletedIdsSnapshot);
              } else {
                mergedResult = unionLocalWins(state.workouts, remoteArr);
              }
              const liveIds = new Set(mergedResult.map((w) => w?.id).filter(Boolean));
              const remoteDeleted = Array.isArray(remote?.deletedIds) ? remote.deletedIds : [];
              const mergedDeleted = Array.from(new Set([
                ...(fullReplaceSnapshot ? [] : remoteDeleted),
                ...deletedIdsSnapshot,
              ])).filter((id) => typeof id === 'string' && id && !liveIds.has(id)).slice(-200);
              return mergedDeleted.length
                ? { workouts: mergedResult, deletedIds: mergedDeleted }
                : { workouts: mergedResult };
            },
            `workout: update workouts.json (${todayStr()})`
          );
          if (mergedResult) {
            if (pendingDirtyRev.workouts === startRev) {
              state.workouts = mergedResult;
              saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
              if (deleteErrors === 0) {
                state.pending.workouts = false;
                state.pending.dirtyWorkoutIds = [];
                state.pending.deletedWorkoutIds = [];
                state.pending.fullReplaceWorkouts = false;
                saveJSON(STORAGE_KEYS.PENDING, state.pending);
              }
            } else {
              pushQueued = true;
            }
          }
        } catch (err) {
          console.error('Workouts push failed:', err);
          errors.push(err);
          if (err?.status === 401 || err?.status === 403) authFailed = true;
        }
      }
    }

    if (!authFailed && state.pending.measurements && state.measurements) {
      const startRev = pendingDirtyRev.measurements;
      const snap = {
        measurements: true,
        dirtyMeasurementDates: [...(state.pending.dirtyMeasurementDates || [])],
        deletedMeasurementDates: [...(state.pending.deletedMeasurementDates || [])],
        dirtyMeasurementProfile: Boolean(state.pending.dirtyMeasurementProfile),
        fullReplaceMeasurements: Boolean(state.pending.fullReplaceMeasurements),
      };
      let mergedMeas = null;
      try {
        await ghWriteJSON(
          'data/measurements.json',
          (remote) => {
            mergedMeas = mergeMeasurementsWithRemote(state.measurements, remote, snap);
            return mergedMeas;
          },
          `measurements: update (${todayStr()})`
        );
        if (mergedMeas) {
          if (pendingDirtyRev.measurements === startRev) {
            state.measurements = mergedMeas;
            saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
            state.pending.measurements = false;
            state.pending.dirtyMeasurementDates = [];
            state.pending.deletedMeasurementDates = [];
            state.pending.dirtyMeasurementProfile = false;
            state.pending.fullReplaceMeasurements = false;
            saveJSON(STORAGE_KEYS.PENDING, state.pending);
          } else {
            pushQueued = true;
          }
        }
      } catch (err) {
        console.error('Measurements push failed:', err);
        errors.push(err);
        if (err?.status === 401 || err?.status === 403) authFailed = true;
      }
    }

    if (!authFailed && state.pending.catalog && state.catalog) {
      const startRev = pendingDirtyRev.catalog;
      const snap = {
        catalog: true,
        catalogNextTemplateId: state.pending.catalogNextTemplateId,
        catalogDirtyTemplates: Boolean(state.pending.catalogDirtyTemplates),
        catalogDirtyExercises: [...(state.pending.catalogDirtyExercises || [])],
        catalogDirtyNotes: [...(state.pending.catalogDirtyNotes || [])],
        fullReplaceCatalog: Boolean(state.pending.fullReplaceCatalog),
      };
      let mergedCat = null;
      try {
        await ghWriteJSON(
          'data/catalog.json',
          (remote) => {
            mergedCat = mergeCatalogWithRemote(state.catalog, remote, snap);
            return mergedCat;
          },
          `routines: update catalog.json (${todayStr()})`
        );
        if (mergedCat) {
          if (pendingDirtyRev.catalog === startRev) {
            state.catalog = mergedCat;
            saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
            if (mergedCat.exerciseNotes && typeof mergedCat.exerciseNotes === 'object') {
              state.exNotes = { ...mergedCat.exerciseNotes };
              saveJSON(STORAGE_KEYS.EX_NOTES, state.exNotes);
            }
            state.pending.catalog = false;
            state.pending.catalogNextTemplateId = null;
            state.pending.catalogDirtyTemplates = false;
            state.pending.catalogDirtyExercises = [];
            state.pending.catalogDirtyNotes = [];
            state.pending.fullReplaceCatalog = false;
            saveJSON(STORAGE_KEYS.PENDING, state.pending);
          } else {
            pushQueued = true;
          }
        }
      } catch (err) {
        console.error('Catalog push failed:', err);
        errors.push(err);
        if (err?.status === 401 || err?.status === 403) authFailed = true;
      }
    }

    if (errors.length > 0) {
      saveJSON(STORAGE_KEYS.PENDING, state.pending);
      setSyncStatus('error');
      notifySyncError(errors[0], silent);
      if (!authFailed) scheduleSyncBackoffRetry();
      return false;
    }

    syncFailStreak = 0;
    authErrorToastShown = false;
    silentErrorToastShown = false;
    clearTimeout(syncRetryTimer);
    refreshSyncIndicator();
    if (!silent) showToast('Kaydedildi');
    return true;
  } catch (err) {
    console.error(err);
    saveJSON(STORAGE_KEYS.PENDING, state.pending);
    setSyncStatus('error');
    notifySyncError(err, silent);
    if (err?.status !== 401 && err?.status !== 403) scheduleSyncBackoffRetry();
    return false;
  } finally {
    syncInFlight = false;
    if (pushQueued) {
      pushQueued = false;
      setTimeout(() => pushPendingToGitHub(true), 250);
    } else if (pullQueued) {
      pullQueued = false;
      setTimeout(() => pullFromGitHub(true), 250);
    }
  }
}

const PRIMARY_ZONE_TO_MUSCLE = {
  chest: 'Göğüs',
  lats: 'Sırt', mid_back: 'Sırt', traps: 'Sırt',
  front_delts: 'Omuz', side_delts: 'Omuz', rear_delts: 'Omuz',
  quads: 'Bacak', hamstrings: 'Bacak', glutes: 'Bacak', calves: 'Bacak', adductors: 'Bacak',
  biceps: 'Biceps', forearms: 'Biceps',
  triceps: 'Triceps',
  abs: 'Karın',
};

function isExerciseBlockedByRules(ex, enforce = null) {
  const activeRule = enforce !== null ? Boolean(enforce) : Boolean(state.catalog?.rules?.noSquatOrBodyweight ?? true);
  return isBlockedByRulesCore(ex, activeRule);
}

function buildUniversalExerciseList() {
  return Object.entries(EXERCISE_META).map(([name, meta]) => {
    const p0 = meta?.primary?.[0] || '';
    const muscle = meta?.muscle || PRIMARY_ZONE_TO_MUSCLE[p0] || 'Göğüs';
    return {
      name,
      muscle,
      equipment: meta?.equipment || inferEquipment(name),
      imgId: meta?.imgId || '',
      primary: meta?.primary || [],
      secondary: meta?.secondary || [],
      cues: meta?.cues || [],
    };
  });
}

function getAvailableExercises() {
  const catalogList = (state.catalog?.exercises || []).filter((e) => !isExerciseBlockedByRules(e));
  const seen = new Set(catalogList.map((e) => String(e.name || '').toLowerCase()));
  const extras = buildUniversalExerciseList().filter(
    (e) => !seen.has(e.name.toLowerCase()) && !isExerciseBlockedByRules(e)
  );
  return [...catalogList, ...extras];
}

function createCustomExercise(rawName, muscle = 'Göğüs') {
  const name = String(rawName || '').trim().slice(0, 120);
  if (!name) return null;
  const eq = inferEquipment(name);
  if (isExerciseBlockedByRules({ name, equipment: eq })) {
    showToast('Program kuralı gereği squat / vücut ağırlığı hareketi eklenemez', 3400);
    return null;
  }
  const existing = getAvailableExercises().find((e) => e.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing.name;

  const validMuscles = ['Göğüs', 'Sırt', 'Omuz', 'Bacak', 'Biceps', 'Triceps', 'Karın'];
  const cleanMuscle = validMuscles.includes(muscle) ? muscle : 'Göğüs';
  const zones = inferMuscleZones(name, cleanMuscle);
  const newEx = {
    name,
    muscle: cleanMuscle,
    equipment: eq,
    custom: true,
    imgId: '',
    primary: zones.primary,
    secondary: zones.secondary,
    cues: [],
  };
  if (!state.catalog) state.catalog = buildStarterCatalog();
  state.catalog.exercises = [newEx, ...(state.catalog.exercises || [])];
  saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
  markPendingCatalog({ exerciseName: newEx.name });
  refreshSyncIndicator();
  if (hasGitHubConfig()) scheduleDebouncedPush();
  return newEx.name;
}

function buildStarterCatalog() {
  const exercises = buildUniversalExerciseList().filter((e) => !isExerciseBlockedByRules(e, true));

  const templates = [
    {
      id: 'starter-chest-biceps',
      name: 'Göğüs & Biceps',
      subtitle: 'Üst/Orta Göğüs · Fly · Biceps',
      tag: 'Sıradaki',
      exercises: [
        { name: 'Chest Press (Machine)', sets: 3, targetReps: '10-12', warmup: true },
        { name: 'Incline Bench Press (Dumbbell)', sets: 3, targetReps: '10-12', warmup: false },
        { name: 'Cable Fly (Chest)', sets: 3, targetReps: '12', warmup: false },
        { name: 'Pec Deck (Machine)', sets: 3, targetReps: '12', warmup: false },
        { name: 'Bicep Curl (Machine)', sets: 3, targetReps: '10-12', warmup: false },
        { name: 'Hammer Curl (Dumbbell)', sets: 3, targetReps: '10-12', warmup: false },
      ],
    },
    {
      id: 'starter-back-triceps',
      name: 'Sırt & Arka Kol',
      subtitle: 'Dikey/Yatay Sırt · Trapez · Triceps',
      tag: 'Ana Plan',
      exercises: [
        { name: 'Lat Pulldown (Cable)', sets: 3, targetReps: '10-12', warmup: true },
        { name: 'Low Row', sets: 3, targetReps: '10-12', warmup: false },
        { name: 'Straight Arm Pulldown (Back)', sets: 3, targetReps: '12', warmup: false },
        { name: 'Shrug (Dumbbell)', sets: 3, targetReps: '12-15', warmup: false },
        { name: 'Triceps Pushdown (Cable - Straight Bar)', sets: 3, targetReps: '10-12', warmup: false },
        { name: 'Triceps Extension (Machine)', sets: 3, targetReps: '10-12', warmup: false },
      ],
    },
    {
      id: 'starter-legs-shoulders',
      name: 'Bacak & Omuz',
      subtitle: 'Ön/Arka Bacak · Tüm Omuz',
      tag: 'Ana Plan',
      exercises: [
        { name: 'Leg Press', sets: 3, targetReps: '10-12', warmup: true },
        { name: 'Seated Leg Curl (Machine)', sets: 3, targetReps: '10-12', warmup: false },
        { name: 'Leg Extension (Machine)', sets: 3, targetReps: '10-12', warmup: false },
        { name: 'Shoulder Press (Machine)', sets: 3, targetReps: '10-12', warmup: true },
        { name: 'Lateral Raise (Dumbbell)', sets: 3, targetReps: '12', warmup: false },
        { name: 'Face Pull (Cable)', sets: 3, targetReps: '12-15', warmup: false },
      ],
    },
  ];

  return {
    updatedAt: todayStr(),
    rules: { noSquatOrBodyweight: true, defaultRestSec: 120 },
    templates,
    exercises,
  };
}

function ensureStarterData() {
  if (!state.catalog || !Array.isArray(state.catalog.exercises) || state.catalog.exercises.length === 0) {
    state.catalog = buildStarterCatalog();
    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
  }
  if (!state.measurements) {
    state.measurements = {
      profile: { ...DEFAULT_MEASUREMENT_PROFILE },
      entries: [],
    };
    saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
  }
}

async function loadBundledFallback() {
  if (state.workouts?.length > 1) {
    state.workouts.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
  }
  const params = new URLSearchParams(location.search);
  const isLocal = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!isLocal || params.has('guest') || !params.has('seed')) return;
  if (state.catalog && state.workouts?.length > 0 && state.measurements) return;
  try {
    let res = await fetch('./seed.json');
    if (!res.ok) res = await fetch('../seed.json');
    if (!res.ok) return;
    const seed = await res.json();
    if (!state.catalog && seed.catalog) {
      state.catalog = seed.catalog;
      saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
    }
    if ((!state.workouts || state.workouts.length === 0) && seed.workouts) {
      state.workouts = [...seed.workouts].sort((a, b) => (b.id || '').localeCompare(a.id || ''));
      saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
    }
    if (!state.measurements && seed.measurements) {
      state.measurements = seed.measurements;
      saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
    }
  } catch {}
}

// ---------------- Helpers ----------------

function inferMuscleZones(name = '', muscle = '') {
  const n = name.toLowerCase();
  const m = muscle.toLowerCase();
  if (/calf/.test(n)) return { primary: ['calves'], secondary: [] };
  if (/leg curl|hamstring/.test(n)) return { primary: ['hamstrings'], secondary: ['glutes', 'calves'] };
  if (/leg extension/.test(n)) return { primary: ['quads'], secondary: [] };
  if (/adductor|hip adduction/.test(n)) return { primary: ['adductors'], secondary: ['quads'] };
  if (/abductor|glute/.test(n)) return { primary: ['glutes'], secondary: ['hamstrings'] };
  if (/leg press|hack|lunge|bacak/.test(n) || m === 'bacak') return { primary: ['quads', 'glutes'], secondary: ['hamstrings'] };
  if (/face pull|reverse fly|rear delt|pull apart/.test(n)) return { primary: ['rear_delts', 'mid_back'], secondary: ['traps'] };
  if (/lateral raise/.test(n)) return { primary: ['side_delts'], secondary: ['front_delts', 'traps'] };
  if (/shrug|trap/.test(n)) return { primary: ['traps'], secondary: ['forearms'] };
  if (/shoulder press|overhead|front raise|omuz/.test(n) || m === 'omuz') return { primary: ['front_delts', 'side_delts'], secondary: ['triceps', 'traps'] };
  if (/pullover|lat pulldown|vertical traction|straight arm/.test(n)) return { primary: ['lats'], secondary: ['mid_back', 'biceps', 'rear_delts'] };
  if (/row|sırt|back/.test(n) || m === 'sırt') return { primary: ['mid_back', 'lats'], secondary: ['rear_delts', 'biceps'] };
  if (/fly|pec deck|crossover/.test(n)) return { primary: ['chest'], secondary: ['front_delts'] };
  if (/chest|bench|press|göğüs/.test(n) || m === 'göğüs') return { primary: ['chest'], secondary: ['front_delts', 'triceps'] };
  if (/tricep|pushdown|kickback|skull/.test(n) || m === 'triceps') return { primary: ['triceps'], secondary: [] };
  if (/curl|bicep|hammer|preacher/.test(n) || m === 'biceps') return { primary: ['biceps'], secondary: ['forearms'] };
  if (/crunch|ab |plank|karın/.test(n) || m === 'karın') return { primary: ['abs'], secondary: [] };
  return { primary: ['chest'], secondary: [] };
}

function getExerciseInfo(name) {
  const meta = EXERCISE_META[name] || {};
  const fallbackMuscle = meta.muscle || PRIMARY_ZONE_TO_MUSCLE[meta.primary?.[0]] || 'Diğer';
  const base = (state.catalog?.exercises || []).find((e) => e.name === name) || {
    name,
    muscle: fallbackMuscle,
    equipment: meta.equipment || inferEquipment(name),
    step: 2.5,
  };
  const inferred = inferMuscleZones(base.name || name, base.muscle);
  return {
    ...base,
    muscle: base.muscle && base.muscle !== 'Diğer' ? base.muscle : fallbackMuscle,
    equipment: base.equipment || meta.equipment || inferEquipment(name),
    imgId: base.imgId || meta.imgId || '',
    primary: base.primary?.length ? base.primary : (meta.primary?.length ? meta.primary : inferred.primary),
    secondary: base.secondary?.length ? base.secondary : (meta.secondary?.length ? meta.secondary : inferred.secondary),
    cues: base.cues?.length ? base.cues : (meta.cues || []),
  };
}

function getLastPerformance(exerciseName) {
  for (const w of state.workouts || []) {
    const matches = (w.exercises || []).filter((e) => e.name === exerciseName && e.sets?.length);
    if (matches.length) {
      const allSets = matches.flatMap((e) => e.sets);
      const working = allSets.filter((s) => normalizeSetType(s) !== 'warmup' && s.done !== false && toNum(s.reps) > 0);
      if (!working.length) continue;
      const core = getCoreWorkingSets(working);
      const topSource = core.length ? core : working;
      const top = topSource.reduce((best, cur) =>
        est1RM(cur.weight, cur.reps) > est1RM(best.weight, best.reps) ? cur : best
      , topSource[0]);
      const rpeBlock = matches.find((e) => e.rpe != null);
      return { date: w.date, sets: topSource, top, rpe: rpeBlock?.rpe || null };
    }
  }
  return null;
}

function getCurrentWeekDays() {
  const now = new Date();
  const dayIdx = (now.getDay() + 6) % 7;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() - dayIdx);

  const trainedDates = new Set((state.workouts || []).map((w) => w.date));
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push({ label: TR_DAYS[i], iso, isToday: i === dayIdx, trained: trainedDates.has(iso) });
  }
  return days;
}

// ---------------- KADANS v19 Engines: Streak, 50 Tips, Coach, Recovery, Plates & Share ----------------

function getMondayIso(isoStr) {
  const [y, m, d] = (isoStr || '').split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(y, m - 1, d);
  const offset = (dt.getDay() + 6) % 7;
  dt.setDate(dt.getDate() - offset);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function computeWeeklyStreak(workouts, weeklyGoal = 3) {
  const daysByWeek = new Map();
  for (const w of workouts || []) {
    const mon = getMondayIso(w.date);
    if (!mon || !w.date) continue;
    if (!daysByWeek.has(mon)) daysByWeek.set(mon, new Set());
    daysByWeek.get(mon).add(w.date);
  }
  const now = new Date();
  const dayIdx = (now.getDay() + 6) % 7;
  const curMon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayIdx);
  const toIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  let streak = 0;
  const thisMonIso = toIso(curMon);
  const thisWeekHit = (daysByWeek.get(thisMonIso)?.size || 0) >= weeklyGoal;
  if (thisWeekHit) streak = 1;

  for (let wk = 1; wk <= 52; wk++) {
    const prevMon = new Date(curMon);
    prevMon.setDate(curMon.getDate() - wk * 7);
    const cnt = daysByWeek.get(toIso(prevMon))?.size || 0;
    if (cnt >= weeklyGoal) streak++;
    else break;
  }
  return streak;
}

function getAllTips() {
  const custom = (state.tipsCustom || []).map((t) => ({ ...t, custom: true }));
  return [...custom, ...BUILTIN_TIPS];
}

function isTipFav(tipId) {
  return (state.tipsFavs || []).includes(String(tipId));
}

function toggleTipFav(tipId) {
  const key = String(tipId);
  const set = new Set(state.tipsFavs || []);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  state.tipsFavs = Array.from(set);
  saveJSON(STORAGE_KEYS.TIPS_FAVS, state.tipsFavs);
}

function pickRandomTip({ excludeId = null, preferZones = null } = {}) {
  const all = getAllTips();
  if (!all.length) return null;
  let pool = all;
  if (preferZones?.length) {
    const matched = all.filter((t) => (t.zones || []).some((z) => preferZones.includes(z)));
    if (matched.length) pool = matched;
  }
  const recent = new Set((state.tipsSeen || []).slice(-15).map(String));
  let candidates = pool.filter((t) => String(t.id) !== String(excludeId) && !recent.has(String(t.id)));
  if (!candidates.length) {
    candidates = pool.filter((t) => String(t.id) !== String(excludeId));
  }
  if (!candidates.length) candidates = pool;
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  if (chosen) {
    state.tipsSeen = [...(state.tipsSeen || []).filter((x) => String(x) !== String(chosen.id)), String(chosen.id)].slice(-20);
    saveJSON(STORAGE_KEYS.TIPS_SEEN, state.tipsSeen);
  }
  return chosen;
}

function getActiveHomeTip() {
  const all = getAllTips();
  if (!all.length) return null;
  if (state.activeTipId != null) {
    const found = all.find((t) => String(t.id) === String(state.activeTipId));
    if (found) return found;
  }
  const picked = pickRandomTip();
  if (picked) state.activeTipId = picked.id;
  return picked;
}

function getProgressiveOverloadCoach(exerciseName, targetRepsStr = '10-12', targetWeight = null) {
  const lastPerf = getLastPerformance(exerciseName);
  if (!lastPerf) return null;
  const info = getExerciseInfo(exerciseName);
  return evaluateProgressiveOverload({
    exerciseName,
    lastPerf,
    info,
    targetRepsStr,
    targetWeight,
  });
}

function computeMuscleRecoveryHours(workouts) {
  const hoursMap = {};
  const lastInfoMap = {};
  const nowMs = Date.now();

  for (const w of workouts || []) {
    if (!w.date) continue;
    const [y, m, d] = w.date.split('-').map(Number);
    if (!y || !m || !d) continue;
    const [hh, mm] = (w.startTime || '12:00').split(':').map(Number);
    const ts = new Date(y, m - 1, d, Number.isFinite(hh) ? hh : 12, Number.isFinite(mm) ? mm : 0).getTime();
    const diffH = Math.max(0.5, (nowMs - ts) / 3600000);

    for (const ex of w.exercises || []) {
      const workSets = (ex.sets || []).filter((s) => !s.warmup && s.done !== false).length;
      if (workSets <= 0) continue;
      const info = getExerciseInfo(ex.name);
      for (const z of info.primary || []) {
        if (hoursMap[z] == null || diffH < hoursMap[z]) {
          hoursMap[z] = diffH;
          lastInfoMap[z] = { date: w.date, exercise: ex.name, sets: workSets, role: 'birincil' };
        }
      }
      for (const z of info.secondary || []) {
        const effH = diffH + 12; // ikincil kaslar daha hızlı toparlanır
        if (hoursMap[z] == null || effH < hoursMap[z]) {
          hoursMap[z] = effH;
          lastInfoMap[z] = { date: w.date, exercise: ex.name, sets: workSets, role: 'ikincil' };
        }
      }
    }
  }
  return { hoursMap, lastInfoMap };
}

function getUnderworkedMuscles(weekCounts) {
  const keyGroups = [
    { key: 'side_delts', label: 'Yan Omuz' },
    { key: 'rear_delts', label: 'Arka Omuz' },
    { key: 'hamstrings', label: 'Arka Bacak' },
    { key: 'lats', label: 'Kanat (Lat)' },
    { key: 'mid_back', label: 'Orta Sırt' },
    { key: 'quads', label: 'Ön Bacak' },
    { key: 'chest', label: 'Göğüs' },
    { key: 'calves', label: 'Kalf' },
  ];
  return keyGroups
    .map((g) => ({ ...g, sets: Number(weekCounts?.[g.key] || 0) }))
    .filter((g) => g.sets < 3)
    .sort((a, b) => a.sets - b.sets)
    .slice(0, 3);
}

function renderRecoveryInspector(zone, recovery) {
  if (!zone) return '';
  const label = MUSCLE_TR[zone] || zone;
  const hours = recovery.hoursMap?.[zone];
  const meta = recovery.lastInfoMap?.[zone];
  let statusTxt = 'Tamamen Hazır';
  let pillCls = 'hot';
  let detailTxt = 'Son günlerde çalışılmadı — yüksek verimle yüklenebilirsin.';

  if (typeof hours === 'number') {
    const hRound = Math.max(1, Math.round(hours));
    const timeLbl = hRound >= 48 ? `${Math.round(hRound / 24)} gün önce` : `${hRound} saat önce`;
    if (hours <= 24) {
      statusTxt = 'Dinleniyor';
      pillCls = 'rest';
      detailTxt = `Son çalışma: ${meta?.exercise || 'Antrenman'} (${timeLbl}). En az 24–48 saat dinlenme önerilir.`;
    } else if (hours <= 48) {
      statusTxt = 'Toparlanıyor';
      pillCls = 'mid';
      detailTxt = `Son çalışma: ${meta?.exercise || 'Antrenman'} (${timeLbl}). Hafif/ikincil çalışma uygun, tam yük yarın ideal.`;
    } else {
      statusTxt = 'Hazır';
      pillCls = 'hot';
      detailTxt = `Son çalışma: ${meta?.exercise || 'Antrenman'} (${timeLbl}). Kas tamamen toparlandı.`;
    }
  }

  return `
    <div class="muscle-inspector">
      <div class="muscle-inspector-top">
        <div class="muscle-inspector-title">
          <span>${esc(label)}</span>
          <span class="muscle-role-pill ${pillCls}">${statusTxt}</span>
        </div>
        <button class="muscle-inspector-close" type="button" data-close-inspector aria-label="Kapat">${SVG_X}</button>
      </div>
      <div class="caption" style="color:var(--text-2); line-height:1.45;">${esc(detailTxt)}</div>
    </div>
  `;
}

// buildPlateBreakdown imported from ./analytics.js?v=46

let sharePreviewState = {
  workout: null,
  themeId: null,
  blob: null,
  filename: '',
  objectUrl: '',
  renderToken: 0,
};

function clearSharePreviewUrl(invalidate = false) {
  if (invalidate) {
    sharePreviewState.renderToken++;
    sharePreviewState.blob = null;
  }
  if (sharePreviewState.objectUrl) {
    URL.revokeObjectURL(sharePreviewState.objectUrl);
    sharePreviewState.objectUrl = '';
  }
}

async function renderSharePreviewCard(themeId) {
  const workout = sharePreviewState.workout;
  if (!workout) return;
  const themeMeta = THEMES.find((t) => t.id === themeId) || getActiveThemeMeta();
  sharePreviewState.themeId = themeMeta.id;
  const token = ++sharePreviewState.renderToken;

  const body = document.getElementById('sharePreviewBody');
  if (!body) return;

  const breakdown = computeMuscleZoneBreakdown([workout]);
  const workedMuscles = Object.entries(breakdown.counts || {})
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([z]) => MUSCLE_TR[z] || z);
  const svgPair = renderRawHeatmapSVGs(breakdown.counts, themeMeta.id);

  const { blob, filename } = await generateSessionCardBlob(workout, {
    themeId: themeMeta.id,
    themeName: themeMeta.name,
    vol: calcVolume(workout),
    setsCount: calcSets(workout),
    getInfo: getExerciseInfo,
    pairDumbbell: state.config.pairDumbbellVolume !== false,
    dateLabel: fmtShortDate(workout.date).toLocaleUpperCase('tr-TR'),
    cardioText: formatCardioSummary(workout.cardio),
    workedMuscles,
    svgPair,
  });

  const modalEl = document.getElementById('sharePreviewModal');
  if (token !== sharePreviewState.renderToken || !modalEl || modalEl.classList.contains('hidden')) return;

  clearSharePreviewUrl(false);
  sharePreviewState.blob = blob;
  sharePreviewState.filename = filename;
  sharePreviewState.objectUrl = URL.createObjectURL(blob);

  const img = body.querySelector('#sharePreviewImg');
  const stage = body.querySelector('#sharePreviewStage');
  if (img) {
    img.src = sharePreviewState.objectUrl;
    img.alt = `${workout.name || 'Antrenman'} 9:16 Seans Kartı`;
  } else if (stage) {
    stage.innerHTML = `<img id="sharePreviewImg" class="share-preview-img" src="${sharePreviewState.objectUrl}" alt="${esc(workout.name || 'Antrenman')} 9:16 Seans Kartı" />`;
  }

  body.querySelectorAll('[data-preview-theme]').forEach((b) => {
    b.classList.toggle('active', b.dataset.previewTheme === themeMeta.id);
  });
  const saveBtn = body.querySelector('#btnSharePreviewSave');
  const dlBtn = body.querySelector('#btnSharePreviewDownload');
  if (saveBtn) saveBtn.disabled = false;
  if (dlBtn) dlBtn.disabled = false;
}

async function handleExportSessionCard(workout, btnEl = null) {
  if (!workout) return;
  if (btnEl) btnEl.disabled = true;
  try {
    const activeTheme = getActiveThemeMeta();
    sharePreviewState.workout = workout;
    sharePreviewState.themeId = activeTheme.id;
    sharePreviewState.blob = null;

    const sub = document.getElementById('sharePreviewSub');
    if (sub) {
      const exLen = (workout.exercises || []).length;
      const hasC = Boolean(formatCardioSummary(workout.cardio));
      sub.textContent = `${exLen} hareket${hasC ? ' + kardiyo' : ''} · 1080×1920 tam ekran`;
    }

    const body = document.getElementById('sharePreviewBody');
    body.innerHTML = `
      <div id="sharePreviewStage" class="share-preview-stage">
        <div class="caption mono">9:16 kart hazırlanıyor…</div>
      </div>
      <div class="share-theme-strip" aria-label="Kart teması">
        ${THEMES.map((t) => `
          <button class="share-theme-pill ${t.id === activeTheme.id ? 'active' : ''}" type="button" data-preview-theme="${esc(t.id)}">
            <span class="share-theme-dot" style="background:${t.accent};"></span>
            <span>${esc(t.name)}</span>
          </button>
        `).join('')}
      </div>
      <div class="share-preview-actions">
        <button id="btnSharePreviewSave" class="btn btn-primary" type="button" disabled>${ICONS.share}<span>Paylaş / Kaydet</span></button>
        <button id="btnSharePreviewDownload" class="btn btn-secondary" type="button" disabled><span>PNG İndir</span></button>
      </div>
    `;

    body.querySelectorAll('[data-preview-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerHaptic('light');
        renderSharePreviewCard(btn.dataset.previewTheme);
      });
    });

    body.querySelector('#btnSharePreviewSave')?.addEventListener('click', async () => {
      if (!sharePreviewState.blob) return;
      try {
        const res = await saveOrShareCardBlob(
          sharePreviewState.blob,
          sharePreviewState.filename,
          `KADANS — ${workout.name || 'Antrenman'}`,
          false
        );
        if (res?.ok) {
          triggerHaptic('success');
          showToast(res.method === 'share' ? 'Seans kartı paylaşıldı' : 'Seans kartı PNG indirildi');
        }
      } catch {
        showToast('Paylaşım başarısız');
      }
    });

    body.querySelector('#btnSharePreviewDownload')?.addEventListener('click', async () => {
      if (!sharePreviewState.blob) return;
      try {
        const res = await saveOrShareCardBlob(
          sharePreviewState.blob,
          sharePreviewState.filename,
          `KADANS — ${workout.name || 'Antrenman'}`,
          true
        );
        if (res?.ok) {
          triggerHaptic('success');
          showToast('9:16 PNG indirildi');
        }
      } catch {
        showToast('İndirme başarısız');
      }
    });

    openModal('sharePreviewModal');
    await renderSharePreviewCard(activeTheme.id);
  } catch (err) {
    console.error(err);
    showToast('Kart oluşturulamadı');
  } finally {
    if (btnEl) btnEl.disabled = false;
  }
}

// ---------------- Haptics & Web Audio Sound Engine ----------------

function triggerHaptic(style = 'light') {
  if (!state.config.haptic) return;
  // iOS 17.4+ Native Taptic Engine via hidden <label for="iosHaptic"> (skip while typing so keyboard never dismisses)
  try {
    const tag = document.activeElement?.tagName;
    if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
      const lbl = document.getElementById('iosHapticLabel') || document.getElementById('iosHaptic');
      if (lbl) lbl.click();
    }
  } catch {}
  // Android / supported browsers
  try {
    if (navigator.vibrate) {
      if (style === 'success') navigator.vibrate([16, 45, 24]);
      else if (style === 'done') navigator.vibrate([120, 60, 120]);
      else navigator.vibrate(10);
    }
  } catch {}
}

function formatCardioSummary(c) {
  if (!c) return '';
  const cm = computeCardioMetrics(c);
  if (!cm.hasAny) return '';
  const parts = [];
  if (cm.durationMin > 0) parts.push(`${cm.durationMin} dk`);
  if (cm.distanceKm > 0) parts.push(`${cm.distanceKm} km`);
  if (cm.elevationM > 0) parts.push(`${cm.elevationM} m tırmanış`);
  if (cm.effectiveInclinePct > 0) parts.push(`%${cm.effectiveInclinePct} eğim`);
  else if (!cm.distanceKm && cm.avgSpeedKmh > 0) parts.push(`${cm.avgSpeedKmh} km/s`);
  return parts.join(' · ');
}

function getSetBadgeDisplay(s, workNum, padZero = false) {
  const type = normalizeSetType(s);
  const numStr = padZero ? String(workNum).padStart(2, '0') : String(workNum);
  if (type === 'warmup') {
    return {
      type,
      cls: 'warmup',
      code: 'W',
      label: 'Isınma seti — dokunarak Drop Set (D) yap',
    };
  }
  if (type === 'drop') {
    return {
      type,
      cls: 'is-drop',
      code: 'D',
      label: `Set ${workNum} (Drop Set) — dokunarak Tükeniş (F) yap`,
    };
  }
  if (type === 'failure') {
    return {
      type,
      cls: 'is-failure',
      code: 'F',
      label: `Set ${workNum} (Tükeniş) — dokunarak Normal set yap`,
    };
  }
  return {
    type: 'normal',
    cls: '',
    code: numStr,
    label: `Set ${workNum} — dokunarak set tipini değiştir (W / D / F)`,
  };
}

function getExercisePeakRecovery(exOrName, info = null, last = null) {
  const name = typeof exOrName === 'string' ? exOrName : exOrName?.name;
  if (!name) return null;
  const resolvedInfo = info || getExerciseInfo(name);
  const livePR = getLivePeakPR(name, resolvedInfo);
  if (!livePR) return null;

  let curRM = 0;
  if (exOrName && typeof exOrName === 'object' && Array.isArray(exOrName.sets)) {
    for (const s of exOrName.sets) {
      if (s.warmup || !s.done) continue;
      const w = toNum(s.weight);
      const r = toNum(s.reps);
      if (w > 0 && r > 0) curRM = Math.max(curRM, est1RM(w, r));
    }
  }
  if (curRM <= 0 && last?.top) {
    curRM = est1RM(last.top.weight, last.top.reps);
  }
  if (curRM <= 0) return null;
  return computePeakRecovery(curRM, livePR);
}

function renderExerciseRpeBarHTML(ex, exIdx) {
  const curRpe = Number(ex?.rpe) || 0;
  return `
    <div class="ex-rpe-bar" role="group" aria-label="Hareket zorluk hissiyatı (RPE)">
      <span class="ex-rpe-lbl">Hissiyat</span>
      <div class="ex-rpe-pills">
        ${RPE_CHOICES.map((ch) => {
          const active = curRpe > 0 && Math.abs(curRpe - ch.value) < 0.6;
          return `
            <button
              class="ex-rpe-pill is-${ch.key} ${active ? 'active' : ''}"
              type="button"
              aria-pressed="${active}"
              data-set-rpe="${exIdx}:${ch.value}"
              title="${esc(ch.sub)}"
            >${esc(ch.label)}<span>${ch.value === 9.5 ? '9+' : ch.value}</span></button>
          `;
        }).join('')}
      </div>
    </div>
  `;
}

function getCardioStopwatchSec(cardio) {
  if (!cardio || typeof cardio !== 'object') return 0;
  const acc = Number(cardio.timerAccSec) || 0;
  const runAt = Number(cardio.timerRunningAt) || 0;
  if (runAt > 0) {
    return Math.max(0, acc + (Date.now() - runAt) / 1000);
  }
  return Math.max(0, acc);
}

function renderCardioTelemetryBarHTML(cardio) {
  const cm = computeCardioMetrics(cardio);
  if (!cm.hasAny) return '';
  const bits = [];
  if (cm.effectiveInclinePct > 0) bits.push(`Efektif Eğim: <strong>%${cm.effectiveInclinePct}</strong>`);
  if (cm.avgSpeedKmh > 0) bits.push(`Ort. Hız: <strong>${cm.avgSpeedKmh} km/sa</strong>`);
  if (cardio?.calories > 0) bits.push(`<strong>${Math.round(toNum(cardio.calories))} kcal</strong>`);

  return `
    <div class="cardio-telemetry-line">
      ${bits.length ? `<span class="cardio-tele-bits">${bits.join(' · ')}</span>` : ''}
      ${cm.missingDuration ? `
        <button class="cardio-est-dur-btn" type="button" data-apply-est-cardio-dur="${cm.estimatedDurationMin}">
          Süre girilmedi · ~${cm.estimatedDurationMin} dk uygula
        </button>
      ` : ''}
    </div>
  `;
}

function renderActiveCardioExpandHTML(cardio) {
  const c = cardio || {};
  const isRunning = Number(c.timerRunningAt) > 0;
  const elapsedSec = getCardioStopwatchSec(c);
  const hasElapsed = elapsedSec >= 5;
  const busy = Boolean(state.cardioOcrBusy);
  return `
    <div class="inset-expand cardio-expand-box">
      <div class="cardio-tools-strip">
        <div class="cardio-stopwatch">
          <span class="cardio-sw-dot ${isRunning ? 'is-live' : ''}" aria-hidden="true"></span>
          <span id="cardioTimerClock" class="cardio-sw-clock mono">${fmtDuration(elapsedSec)}</span>
          <button id="btnCardioTimerToggle" class="btn btn-tinted btn-xs" type="button">${isRunning ? '⏸ Durdur' : (hasElapsed ? '▶ Devam' : '▶ Sayaç')}</button>
          ${hasElapsed ? `<button id="btnCardioTimerApply" class="btn btn-primary btn-xs" type="button" title="Sayacı dakika olarak Süre alanına aktar">Süreye Yaz</button>` : ''}
          ${hasElapsed && !isRunning ? `<button id="btnCardioTimerReset" class="cardio-sw-reset" type="button" aria-label="Kardiyo sayacını sıfırla" title="Sıfırla">${SVG_X}</button>` : ''}
        </div>
        <button id="btnScanCardioPhoto" class="btn btn-tinted btn-xs cardio-ocr-btn" type="button" ${busy ? 'disabled' : ''} title="Koşu bandı ekran fotoğrafından otomatik oku">
          ${SVG_CAMERA}<span>${busy ? 'Okunuyor…' : 'Ekranı Oku'}</span>
        </button>
        <input id="cardioPhotoInput" type="file" accept="image/*" class="hidden" />
      </div>
      <div class="grid-3">
        <div class="field" style="margin:0;"><label for="cDur">Süre (dk)</label><input class="field-input mono" type="text" inputmode="numeric" placeholder="15" id="cDur" value="${esc(c.durationMin ?? '')}" /></div>
        <div class="field" style="margin:0;"><label for="cDist">Mesafe (km)</label><input class="field-input mono" type="text" inputmode="decimal" placeholder="1.10" id="cDist" value="${esc(c.distanceKm ?? '')}" /></div>
        <div class="field" style="margin:0;"><label for="cElev">Tırmanış (m)</label><input class="field-input mono" type="text" inputmode="numeric" placeholder="85" id="cElev" value="${esc(c.elevationM ?? '')}" /></div>
      </div>
      <div id="cardioLiveTelemetry">${renderCardioTelemetryBarHTML(c)}</div>
    </div>
  `;
}

function renderWeeklyMuscleTargetsHTML(recent7dWorkouts) {
  const report = computeWeeklyMuscleTargets(recent7dWorkouts, state.catalog?.templates || [], getExerciseInfo);
  if (!report || !report.rows?.length) return '';
  const { rows, ppl } = report;
  return `
    <div class="weekly-target-band">
      <div class="wtb-head">
        <span class="wtb-title">Haftalık Kas Hedef Bandı (7g)</span>
        ${ppl.total > 0 ? `<span class="wtb-ppl mono">İtiş %${ppl.pushPct} · Çekiş %${ppl.pullPct} · Bacak %${ppl.legPct}</span>` : ''}
      </div>
      ${ppl.total > 0 ? `
        <div class="wtb-balance-bar" aria-label="İtiş Çekiş Bacak denge oranı">
          <span class="wtb-seg is-push" style="width:${Math.max(4, ppl.pushPct)}%;" title="İtiş: ${ppl.pushSets} set (%${ppl.pushPct})"></span>
          <span class="wtb-seg is-pull" style="width:${Math.max(4, ppl.pullPct)}%;" title="Çekiş: ${ppl.pullSets} set (%${ppl.pullPct})"></span>
          <span class="wtb-seg is-legs" style="width:${Math.max(4, ppl.legPct)}%;" title="Bacak: ${ppl.legSets} set (%${ppl.legPct})"></span>
        </div>
      ` : ''}
      <div class="wtb-grid">
        ${rows.map((r) => `
          <div class="wtb-item is-${r.status}">
            <div class="wtb-item-top">
              <span class="wtb-m-name">${esc(r.muscle)}</span>
              <span class="wtb-m-val mono">${r.sets}/${r.target}</span>
            </div>
            <div class="wtb-track"><div class="wtb-fill" style="width:${r.pct}%;"></div></div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

let silentUnlockBuf = null;
let cachedChimeWavUri = null;
let htmlChimeAudio = null;
let audioCtxNeedsReset = false;

function getSoundMode() {
  return state.config.soundMode === 'playback' ? 'playback' : 'ambient';
}

function applyAudioSessionMode() {
  try {
    const desired = getSoundMode();
    if (navigator.audioSession && navigator.audioSession.type !== desired) {
      navigator.audioSession.type = desired;
    }
  } catch {}
}

function configureAmbientAudioSession() {
  applyAudioSessionMode();
}

function getAudioCtx() {
  if (!state.config.sound) return null;
  try {
    applyAudioSessionMode();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (state.audioCtx && (state.audioCtx.state === 'closed' || audioCtxNeedsReset)) {
      const stale = state.audioCtx;
      state.audioCtx = null;
      silentUnlockBuf = null;
      audioCtxNeedsReset = false;
      try {
        if (stale.state !== 'closed') stale.close().catch(() => {});
      } catch {}
    }
    if (!state.audioCtx) {
      const ctx = new AudioCtx();
      ctx.onstatechange = () => {
        if (state.audioCtx !== ctx) return;
        if (ctx.state === 'closed') {
          state.audioCtx = null;
          silentUnlockBuf = null;
          audioCtxNeedsReset = false;
        } else if (ctx.state === 'interrupted') {
          audioCtxNeedsReset = true;
        } else if (ctx.state === 'running') {
          audioCtxNeedsReset = false;
        }
      };
      state.audioCtx = ctx;
    }
    if (state.audioCtx.state !== 'running') {
      state.audioCtx.resume().catch(() => {});
    }
    return state.audioCtx;
  } catch {
    return null;
  }
}

function buildChimeWavDataUri() {
  if (cachedChimeWavUri) return cachedChimeWavUri;
  const sampleRate = 22050;
  const durationSec = 0.95;
  const numSamples = Math.floor(sampleRate * durationSec);
  const dataSize = numSamples * 2;
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);
  const writeAscii = (offset, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeAscii(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(8, 'WAVE');
  writeAscii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(36, 'data');
  view.setUint32(40, dataSize, true);

  const notes = [
    { start: 0.0, dur: 0.42, f: 880.0, amp: 0.85 },
    { start: 0.16, dur: 0.44, f: 1108.73, amp: 0.9 },
    { start: 0.32, dur: 0.62, f: 1318.51, amp: 1.0 },
  ];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    for (const n of notes) {
      if (t < n.start || t > n.start + n.dur) continue;
      const lt = t - n.start;
      const attack = Math.min(1, lt / 0.01);
      const decay = Math.exp(-lt * 6.2);
      const env = attack * decay * n.amp;
      sample += env * (0.76 * Math.sin(2 * Math.PI * n.f * lt) + 0.24 * Math.sin(2 * Math.PI * n.f * 2 * lt));
    }
    const clamped = Math.max(-1, Math.min(1, sample * 0.72));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  cachedChimeWavUri = `data:audio/wav;base64,${btoa(bin)}`;
  return cachedChimeWavUri;
}

function getHtmlChimeAudio() {
  if (getSoundMode() !== 'playback') return null;
  if (!htmlChimeAudio) {
    htmlChimeAudio = new Audio();
    htmlChimeAudio.playsInline = true;
    htmlChimeAudio.preload = 'auto';
  }
  if (!htmlChimeAudio.src) {
    htmlChimeAudio.src = buildChimeWavDataUri();
  }
  return htmlChimeAudio;
}

function playHtmlChimeFallback() {
  if (!state.config.sound || getSoundMode() !== 'playback') return;
  try {
    const audio = getHtmlChimeAudio();
    if (!audio) return;
    audio.muted = false;
    audio.volume = 1;
    audio.currentTime = 0;
    const p = audio.play();
    if (p && typeof p.catch === 'function') p.catch(() => {});
  } catch {}
}

function unlockAudio() {
  if (!state.config.sound) return;
  applyAudioSessionMode();
  const ctx = getAudioCtx();
  if (ctx) {
    try {
      if (ctx.state !== 'running') {
        ctx.resume().catch(() => {});
      }
      if (!silentUnlockBuf) {
        silentUnlockBuf = ctx.createBuffer(1, 1, 22050);
      }
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.buffer = silentUnlockBuf;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0);
    } catch {}
  }
  // Only prime HTML <audio> in 'playback' mode so 'ambient' mode never pauses YouTube/Spotify
  if (getSoundMode() === 'playback' && !state.chimeUnlocked) {
    try {
      const audio = getHtmlChimeAudio();
      if (audio) {
        audio.muted = true;
        audio.volume = 0;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            audio.pause();
            audio.currentTime = 0;
            audio.muted = false;
            audio.volume = 1;
            state.chimeUnlocked = true;
          }).catch(() => {
            audio.muted = false;
            audio.volume = 1;
          });
        }
      }
    } catch {}
  }
}

function scheduleToneOnCtx(ctx, freqStart, freqEnd, duration, gainPeak = 0.16, delay = 0, type = 'sine') {
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t0 = ctx.currentTime + delay;
    const peak = Math.max(0.001, Math.min(0.85, gainPeak));
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd && freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, t0 + duration);
    }
    gain.gain.setValueAtTime(0.0008, t0);
    gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.025);
  } catch {}
}

function playTone(freqStart, freqEnd, duration, gainPeak = 0.16, delay = 0, type = 'sine') {
  const ctx = getAudioCtx();
  if (!ctx) return;
  if (ctx.state === 'running') {
    scheduleToneOnCtx(ctx, freqStart, freqEnd, duration, gainPeak, delay, type);
  } else {
    ctx.resume()
      .then(() => {
        if (ctx.state === 'running') {
          scheduleToneOnCtx(ctx, freqStart, freqEnd, duration, gainPeak, delay, type);
        }
      })
      .catch(() => {});
  }
}

function playTapPop() {
  playTone(460, 720, 0.07, 0.16, 0, 'sine');
}

function playCountdownTick(sec = 3) {
  if (sec === 1) {
    playTone(1046.5, 988, 0.13, 0.42, 0, 'triangle');
    playTone(2093, 1976, 0.08, 0.15, 0, 'sine');
  } else {
    playTone(880, 820, 0.10, 0.34, 0, 'triangle');
    playTone(1760, 1640, 0.06, 0.11, 0, 'sine');
  }
}

function playPRChime() {
  playTone(1046.5, 1046.5, 0.16, 0.36, 0.0, 'sine');
  playTone(1318.5, 1318.5, 0.18, 0.38, 0.1, 'sine');
  playTone(1568.0, 1568.0, 0.30, 0.44, 0.2, 'sine');
}

function playFinishFanfare() {
  playTone(523.25, 523.25, 0.16, 0.34, 0.0, 'sine');
  playTone(659.25, 659.25, 0.18, 0.36, 0.11, 'sine');
  playTone(783.99, 783.99, 0.34, 0.42, 0.22, 'sine');
}

function playChime() {
  if (state.config.sound) {
    // Bright gym bell (ambient Web Audio mixes over YouTube/Spotify; playback adds WAV <audio> fallback)
    playTone(880, 880, 0.26, 0.48, 0, 'sine');
    playTone(1760, 1760, 0.18, 0.14, 0, 'sine');
    playTone(1108.73, 1108.73, 0.28, 0.52, 0.16, 'sine');
    playTone(2217.46, 2217.46, 0.20, 0.15, 0.16, 'sine');
    playTone(1318.51, 1318.51, 0.46, 0.56, 0.32, 'sine');
    playTone(2637.02, 2637.02, 0.32, 0.16, 0.32, 'sine');
    if (getSoundMode() === 'playback') {
      playHtmlChimeFallback();
    }
  }
  triggerHaptic('done');
}

function triggerPRBurst() {
  if (state.config.motion === false || !getDefaultMotionPref()) return;
  const colors = getActiveThemeMeta().burst || ['#0a84ff', '#30d158', '#f5f5f7'];
  const host = document.createElement('div');
  host.className = 'pr-burst';
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * 2 * i) / 16 + (Math.random() * 0.25);
    const dist = 62 + Math.random() * 72;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist;
    const dot = document.createElement('span');
    dot.className = 'pr-spark';
    dot.style.setProperty('--dx', `${dx.toFixed(1)}px`);
    dot.style.setProperty('--dy', `${dy.toFixed(1)}px`);
    dot.style.background = colors[i % colors.length];
    host.appendChild(dot);
  }
  document.body.appendChild(host);
  setTimeout(() => host.remove(), 720);
}

let pushAuthWarnedOnce = false;
let restLastAnnouncedKey = '';

function announceRest(msg) {
  const el = document.getElementById('restAnnouncer');
  if (!el) return;
  el.textContent = '';
  requestAnimationFrame(() => {
    el.textContent = msg;
  });
}

async function acquireWakeLock() {
  if (!state.config.wakeLock || !('wakeLock' in navigator)) return;
  try {
    if (!state.wakeLockSentinel) {
      state.wakeLockSentinel = await navigator.wakeLock.request('screen');
      state.wakeLockSentinel.addEventListener('release', () => {
        state.wakeLockSentinel = null;
      });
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
}

let ntfyAdjustTimeout = null;
let ntfyOpGen = 0;
let webPushSeq = Date.now();
let pushFailWarnedOnce = false;
let webPushInFlightEndAt = 0;
const NTFY_REST_SEQ = 'workout-rest';

function nowClockHMS() {
  const d = new Date();
  return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join(':');
}

function getPushProviderLabel(endpoint = '') {
  const e = String(endpoint || '').toLowerCase();
  if (e.includes('web.push.apple.com')) return 'Apple Push';
  if (e.includes('fcm.googleapis.com') || e.includes('android.googleapis.com')) return 'FCM';
  if (e.includes('mozilla.com')) return 'Mozilla Push';
  if (e.includes('windows.com')) return 'Windows Push';
  return 'Web Push';
}

function isPushSubExpiredResponse(res, bodyData) {
  if (!res) return false;
  if (res.status === 410) return true;
  const up = Number(bodyData?.status);
  if (res.status === 502 && (up === 400 || up === 403 || up === 404 || up === 410)) return true;
  return false;
}

function nextWebPushSeq() {
  webPushSeq = Math.max(Date.now(), webPushSeq + 1);
  return webPushSeq;
}

function pushWorkerHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  const key = String(state.config.pushApiKey || '').trim();
  if (key) headers['X-Kadans-Key'] = key;
  return headers;
}

async function fetchWithPushTimeout(url, opts = {}, timeoutMs = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function pushWorkerFetch(path, payload, extraOpts = {}) {
  const bodyStr = JSON.stringify(payload);
  const url = `${PUSH_WORKER_URL}${path}`;
  return fetchWithPushTimeout(url, {
    method: 'POST',
    headers: pushWorkerHeaders(),
    body: bodyStr,
    ...extraOpts,
  });
}

function urlBase64ToUint8Array(base64String) {
  const pad = '='.repeat((4 - (base64String.length % 4)) % 4);
  const b64 = (base64String + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function isIOSDevice() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isStandalonePWA() {
  return window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
}

function supportsNativeWebPush() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

function isNativeWebPushActive() {
  return Boolean(state.config.nativePush && state.webPushSub?.endpoint && Notification.permission === 'granted');
}

function isNativeWebPushEnabled() {
  return Boolean(state.config.nativePush && supportsNativeWebPush() && Notification.permission === 'granted');
}

async function syncWebPushState() {
  if (!supportsNativeWebPush()) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    state.webPushSub = sub ? sub.toJSON() : null;
    if (state.webPushSub && Notification.permission === 'granted' && state.config.nativePush !== false) {
      state.config.nativePush = true;
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
    } else if (!state.webPushSub && state.config.nativePush && Notification.permission === 'granted') {
      if (navigator.onLine === false) {
        state.webPushDiag = 'Çevrimdışı — internet gelince yenilenecek';
      } else {
        const recovered = await resubscribeNativeWebPush();
        if (recovered?.endpoint) {
          state.webPushDiag = `Abonelik yenilendi · ${nowClockHMS()}`;
        } else {
          state.config.nativePush = false;
          saveJSON(STORAGE_KEYS.CONFIG, state.config);
          state.webPushDiag = 'Abonelik yenilenemedi — Yeniden Aç';
          showToast('KADANS bildirim aboneliği yenilenemedi — Ayarlardan yeniden aç', 4800);
        }
      }
    } else if (!state.webPushSub && state.config.nativePush && Notification.permission === 'denied') {
      state.config.nativePush = false;
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
      state.webPushDiag = 'İzin engelli';
    }
    renderSettingsTab();
  } catch {}
}

async function resubscribeNativeWebPush() {
  if (!supportsNativeWebPush() || Notification.permission !== 'granted' || navigator.onLine === false) return null;
  try {
    const keyRes = await fetchWithPushTimeout(`${PUSH_WORKER_URL}/vapid-public-key`, { cache: 'no-store' });
    const keyData = await keyRes.json();
    if (!keyRes.ok || !keyData?.publicKey) return null;
    const reg = await navigator.serviceWorker.ready;
    const oldSub = await reg.pushManager.getSubscription();
    if (oldSub) {
      try { await oldSub.unsubscribe(); } catch {}
    }
    const fresh = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
    });
    state.webPushSub = fresh.toJSON();
    return state.webPushSub;
  } catch {
    return null;
  }
}

async function enableNativeWebPush() {
  if (isIOSDevice() && !isStandalonePWA()) {
    showToast("iPhone'da önce Paylaş → Ana Ekrana Ekle ile açmalısın", 3800);
    return false;
  }
  if (!supportsNativeWebPush()) {
    showToast('Bu tarayıcı yerel web bildirimini desteklemiyor', 3200);
    return false;
  }
  state.webPushBusy = true;
  renderSettingsTab();
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') {
      state.webPushDiag = 'Bildirim izni verilmedi';
      showToast('Bildirim izni verilmedi — Ayarlar → KADANS → Bildirimler’i kontrol et', 3800);
      return false;
    }

    const keyRes = await fetchWithPushTimeout(`${PUSH_WORKER_URL}/vapid-public-key`, { cache: 'no-store' });
    const keyData = await keyRes.json();
    if (!keyRes.ok || !keyData?.publicKey) {
      throw new Error('VAPID anahtarı alınamadı');
    }

    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (sub) {
      try { await sub.unsubscribe(); } catch {}
    }
    sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
    });

    state.webPushSub = sub.toJSON();
    state.config.nativePush = true;
    state.webPushDiag = `Abonelik hazır · ${nowClockHMS()}`;
    pushAuthWarnedOnce = false;
    pushFailWarnedOnce = false;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    triggerHaptic('success');
    showToast('KADANS bildirimleri açıldı!', 2800);
    return true;
  } catch (err) {
    console.error('Web Push enable error:', err);
    state.webPushDiag = 'Kurulum hatası';
    showToast('Bildirim kurulumu başarısız oldu', 3200);
    return false;
  } finally {
    state.webPushBusy = false;
    renderSettingsTab();
  }
}

async function disableNativeWebPush() {
  state.webPushBusy = true;
  renderSettingsTab();
  try {
    await cancelNativeWebPush();
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) await sub.unsubscribe();
    }
    state.webPushSub = null;
    state.webPushDiag = '';
    state.config.nativePush = false;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    triggerHaptic('light');
    showToast('KADANS bildirimleri kapatıldı');
  } catch {
    showToast('Kapatılırken hata oluştu');
  } finally {
    state.webPushBusy = false;
    renderSettingsTab();
  }
}

async function ensureActivePushSub() {
  if (state.webPushSub?.endpoint) return state.webPushSub;
  if (!supportsNativeWebPush()) return null;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    state.webPushSub = sub ? sub.toJSON() : null;
    return state.webPushSub;
  } catch {
    return null;
  }
}

async function scheduleNativeWebPush(delaySec, exerciseName = '', retriedAfter410 = false) {
  if (!state.config.nativePush) return false;
  const seq = nextWebPushSeq();
  const sec = Math.round(delaySec);
  if (sec < 3) return false;
  const timerEndAt = state.timer?.endAt || 0;
  webPushInFlightEndAt = timerEndAt;
  try {
    const sub = state.webPushSub?.endpoint ? state.webPushSub : await ensureActivePushSub();
    if (!sub?.endpoint || seq !== webPushSeq) return false;
    const res = await pushWorkerFetch(
      '/schedule',
      {
        subscription: sub,
        delaySec: sec,
        seq,
        title: 'KADANS · Süre Doldu!',
        body: exerciseName ? `${exerciseName} — Sıradaki sete hazırsın.` : 'Dinlenme bitti, sıradaki sete hazırsın.',
        tag: 'kadans-rest',
      },
      { keepalive: true }
    );
    if (res.ok) {
      state.webPushDiag = `Planlandı (${sec}s · ${nowClockHMS()})`;
      pushFailWarnedOnce = false;
      return true;
    }
    const errData = await res.json().catch(() => null);
    if (isPushSubExpiredResponse(res, errData)) {
      if (!retriedAfter410) {
        const fresh = await resubscribeNativeWebPush();
        if (fresh?.endpoint) {
          const rem = Math.round(getRestRemainingMs() / 1000);
          if (rem >= 3) return scheduleNativeWebPush(rem, exerciseName, true);
          return true;
        }
      }
      state.webPushSub = null;
      state.config.nativePush = false;
      state.webPushDiag = `Abonelik süresi doldu (${errData?.status || res.status})`;
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
      renderSettingsTab();
      showToast('Bildirim aboneliğinin süresi doldu — Ayarlardan yeniden aç', 5500);
      return false;
    }
    if (res.status === 401 && !pushAuthWarnedOnce) {
      pushAuthWarnedOnce = true;
      state.webPushDiag = 'Worker anahtarı geçersiz (401)';
      showToast('Push Worker anahtarı geçersiz veya eksik — Ayarlardan kontrol et', 5500);
      return false;
    }
    state.webPushDiag = `Planlama hatası (${errData?.status || res.status})`;
    if (!pushFailWarnedOnce) {
      pushFailWarnedOnce = true;
      showToast('Kilit ekranı bildirimi planlanamadı — Ayarlardan test et', 4500);
    }
    return false;
  } catch {
    state.webPushDiag = `Bağlantı hatası · ${nowClockHMS()}`;
    if (!pushFailWarnedOnce) {
      pushFailWarnedOnce = true;
      showToast('Kilit ekranı bildirimi planlanamadı — Ayarlardan test et', 4500);
    }
    return false;
  } finally {
    if (webPushInFlightEndAt === timerEndAt) webPushInFlightEndAt = 0;
  }
}

async function cancelNativeWebPush() {
  if (state.timer) state.timer.remotePushScheduled = false;
  const seq = nextWebPushSeq();
  const sub = state.webPushSub?.endpoint ? state.webPushSub : (state.config.nativePush ? await ensureActivePushSub() : null);
  const endpoint = sub?.endpoint;
  if (!endpoint) return;
  try {
    await pushWorkerFetch('/cancel', { endpoint, seq }, { keepalive: true });
  } catch {}
}

async function testNativeWebPush(delaySec = 5) {
  const sub = state.webPushSub?.endpoint ? state.webPushSub : await ensureActivePushSub();
  if (!sub?.endpoint) {
    state.webPushDiag = 'Aktif abonelik yok';
    return { ok: false, status: 0, upstreamStatus: 0, resubscribed: false, error: 'Önce KADANS Bildirimlerini aç' };
  }
  try {
    const res = await pushWorkerFetch('/test', { subscription: sub, delaySec });
    const data = await res.json().catch(() => null);
    if (isPushSubExpiredResponse(res, data)) {
      const fresh = await resubscribeNativeWebPush();
      if (fresh?.endpoint) {
        const retry = await pushWorkerFetch('/test', { subscription: fresh, delaySec });
        const retryData = await retry.json().catch(() => null);
        if (retry.ok) {
          state.webPushDiag = `Abonelik yenilendi · Test OK (${nowClockHMS()})`;
          pushFailWarnedOnce = false;
          return { ok: true, status: retry.status, upstreamStatus: 0, resubscribed: true, error: '' };
        }
        const retryUp = Number(retryData?.status || 0);
        state.webPushDiag = retryUp ? `APNs ${retryUp} · ${nowClockHMS()}` : `HTTP ${retry.status} · ${nowClockHMS()}`;
        return { ok: false, status: retry.status, upstreamStatus: retryUp, resubscribed: true, error: retryData?.error || `HTTP ${retry.status}` };
      }
      state.webPushDiag = `Yenilenemedi (${data?.status || res.status})`;
      return { ok: false, status: res.status, upstreamStatus: Number(data?.status || 0), resubscribed: false, error: 'Bildirim aboneliği yenilenemedi — kapatıp tekrar aç' };
    }
    if (res.status === 401) {
      state.webPushDiag = 'Worker anahtarı geçersiz (401)';
      return { ok: false, status: 401, upstreamStatus: 0, resubscribed: false, error: 'Push Worker anahtarı geçersiz veya eksik' };
    }
    if (res.ok) {
      state.webPushDiag = delaySec > 0 ? `5s test planlandı (${nowClockHMS()})` : `Anında test gönderildi (${nowClockHMS()})`;
      pushFailWarnedOnce = false;
      return { ok: true, status: res.status, upstreamStatus: 0, resubscribed: false, error: '' };
    }
    const up = Number(data?.status || 0);
    state.webPushDiag = up ? `APNs ${up} · ${nowClockHMS()}` : `HTTP ${res.status} · ${nowClockHMS()}`;
    return { ok: false, status: res.status, upstreamStatus: up, resubscribed: false, error: data?.error || `HTTP ${res.status}` };
  } catch {
    state.webPushDiag = `Bağlantı hatası · ${nowClockHMS()}`;
    return { ok: false, status: 0, upstreamStatus: 0, resubscribed: false, error: 'Push sunucusuna bağlanılamadı' };
  }
}

function cleanNtfyTopic(raw = '') {
  return raw.trim().replace(/^https?:\/\/ntfy\.sh\//i, '').replace(/[^a-zA-Z0-9_-]/g, '');
}

async function cancelNtfyPush(seqId = NTFY_REST_SEQ) {
  if (seqId === NTFY_REST_SEQ && state.timer) state.timer.remotePushScheduled = false;
  const topic = cleanNtfyTopic(state.config.ntfyTopic);
  if (!topic || !seqId) return;
  try {
    await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}/${encodeURIComponent(seqId)}`, {
      method: 'DELETE',
    });
  } catch {}
}

async function scheduleNtfyPush(delaySec, exerciseName = '', customBody = null, seqId = NTFY_REST_SEQ) {
  const topic = cleanNtfyTopic(state.config.ntfyTopic);
  const sec = Math.round(delaySec);
  if (!topic || sec < 10) return false;
  const isRest = seqId === NTFY_REST_SEQ;
  const myGen = isRest ? ++ntfyOpGen : ntfyOpGen;
  // Önce aynı kimlikli bekleyen bildirimi temizle ki asla üst üste binmesin
  await cancelNtfyPush(seqId);
  if (isRest && (myGen !== ntfyOpGen || !state.timer.endAt)) return false;
  try {
    const iconUrl = new URL('./icon-192.png?v=49', location.href).href;
    const clickUrl = new URL('./', location.href).href;
    const res = await fetch('https://ntfy.sh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        topic,
        title: 'Dinlenme Bitti',
        message: customBody || (exerciseName ? `${exerciseName} — Sıradaki sete hazırsın.` : 'Sıradaki sete hazırsın.'),
        priority: 4,
        delay: `${sec}s`,
        sequence_id: seqId,
        attach: iconUrl,
        filename: 'workout.png',
        click: clickUrl,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function getRestRemainingMs() {
  return state.timer.endAt ? state.timer.endAt - Date.now() : 0;
}

function dismissRestDoneAlert() {
  if (!state.restDoneUntil) return;
  state.restDoneUntil = 0;
  clearTimeout(state.restDoneTimer);
  state.restDoneTimer = null;
  renderRestBanner();
}

function dispatchRestPushForCurrentTimer() {
  const timerEnd = state.timer?.endAt || 0;
  const remSec = Math.ceil(getRestRemainingMs() / 1000) + 1;
  if (!timerEnd || remSec < 4) return;
  scheduleNativeWebPush(remSec, state.timer.exerciseName).then((ok) => {
    if (ok && state.timer.endAt === timerEnd && !state.timer.fgPushCancelled) {
      state.timer.remotePushScheduled = true;
      saveJSON(STORAGE_KEYS.TIMER, state.timer);
    }
  });
}

function tickRestTimer() {
  if (!state.timer.endAt) {
    renderRestBanner();
    return;
  }
  const remMs = getRestRemainingMs();
  // App is open and visible right before 00:00 -> quietly cancel remote lock-screen push to avoid duplicate banner
  // Skip cancelling if user enabled "Ekran Açıkken de Bildirim" or turned off in-app sounds.
  const shouldCancelFgPush = !state.config.keepPushForeground && state.config.sound !== false;
  if (
    shouldCancelFgPush &&
    remMs > 0 &&
    remMs <= 2500 &&
    document.visibilityState === 'visible' &&
    !state.timer.fgPushCancelled
  ) {
    if (isNativeWebPushEnabled()) {
      state.timer.fgPushCancelled = true;
      cancelNativeWebPush();
    } else if (cleanNtfyTopic(state.config.ntfyTopic)) {
      state.timer.fgPushCancelled = true;
      ntfyOpGen++;
      cancelNtfyPush(NTFY_REST_SEQ);
    }
  }
  if (remMs <= 0) {
    const overdueMs = -remMs;
    const hadScheduledRemotePush = Boolean(state.timer.remotePushScheduled);
    state.timer.endAt = 0;
    state.timer.fgPushCancelled = false;
    state.timer.remotePushScheduled = false;
    saveJSON(STORAGE_KEYS.TIMER, state.timer);
    clearInterval(state.restInterval);
    state.restInterval = null;
    releaseWakeLock();
    // Skip replaying loud chime only if a remote lock-screen push was actually scheduled and phone unlocked >4.5s late
    const shouldPlayChime = overdueMs <= 4500 || !hadScheduledRemotePush;
    if (overdueMs <= 60000) {
      if (shouldPlayChime) {
        playChime();
      }
      announceRest('Dinlenme süresi doldu, sıradaki sete hazırsın.');
      state.restDoneUntil = Date.now() + 4500;
      clearTimeout(state.restDoneTimer);
      state.restDoneTimer = setTimeout(() => {
        state.restDoneUntil = 0;
        renderRestBanner();
      }, 4500);
      showToast('Dinlenme bitti — sıradaki sete geç!', 3200);
    }
    renderRestBanner();
    return;
  }
  renderRestBanner();
}

function startRestTimer(seconds, exerciseName = '', restLabel = 'DİNLENME') {
  unlockAudio();
  clearTimeout(ntfyAdjustTimeout);
  clearTimeout(state.restDoneTimer);
  state.restDoneUntil = 0;
  state.restTipOpen = false;
  restLastAnnouncedKey = '';

  const sec = seconds ?? (Number(state.config.restSec) || 120);
  const exZones = exerciseName ? getExerciseInfo(exerciseName).primary : null;
  state.restTip = pickRandomTip({ excludeId: state.restTip?.id, preferZones: exZones });
  state.timer = {
    endAt: Date.now() + sec * 1000,
    totalSec: sec,
    exerciseName: exerciseName || '',
    restLabel: restLabel || 'DİNLENME',
    fgPushCancelled: false,
    remotePushScheduled: false,
  };
  saveJSON(STORAGE_KEYS.TIMER, state.timer);
  clearInterval(state.restInterval);
  acquireWakeLock();
  announceRest(`Dinlenme başladı: ${sec} saniye.`);
  renderRestBanner();
  state.restInterval = setInterval(tickRestTimer, 250);

  if (isNativeWebPushEnabled()) {
    dispatchRestPushForCurrentTimer();
  } else if (cleanNtfyTopic(state.config.ntfyTopic)) {
    ntfyAdjustTimeout = setTimeout(() => {
      const remSec = Math.ceil(getRestRemainingMs() / 1000) + 1;
      const timerEnd = state.timer.endAt;
      if (remSec >= 10) {
        scheduleNtfyPush(remSec, state.timer.exerciseName, null, NTFY_REST_SEQ).then((ok) => {
          if (ok && state.timer.endAt === timerEnd && !state.timer.fgPushCancelled) {
            state.timer.remotePushScheduled = true;
            saveJSON(STORAGE_KEYS.TIMER, state.timer);
          }
        });
      }
    }, 250);
  }
}

function adjustRestTimer(deltaSec) {
  unlockAudio();
  if (!state.timer.endAt) return;
  const newEnd = Math.max(Date.now() + 5000, state.timer.endAt + deltaSec * 1000);
  state.timer.endAt = newEnd;
  state.timer.totalSec = Math.max(state.timer.totalSec, Math.ceil((newEnd - Date.now()) / 1000));
  state.timer.fgPushCancelled = false;
  state.timer.remotePushScheduled = false;
  saveJSON(STORAGE_KEYS.TIMER, state.timer);
  renderRestBanner();

  if (isNativeWebPushEnabled()) {
    clearTimeout(ntfyAdjustTimeout);
    ntfyAdjustTimeout = setTimeout(async () => {
      const remSec = Math.ceil(getRestRemainingMs() / 1000) + 1;
      const timerEnd = state.timer.endAt;
      if (remSec >= 4) {
        const ok = await scheduleNativeWebPush(remSec, state.timer.exerciseName);
        if (ok && state.timer.endAt === timerEnd && !state.timer.fgPushCancelled) {
          state.timer.remotePushScheduled = true;
          saveJSON(STORAGE_KEYS.TIMER, state.timer);
        }
      } else {
        await cancelNativeWebPush();
      }
    }, 450);
  } else if (cleanNtfyTopic(state.config.ntfyTopic)) {
    clearTimeout(ntfyAdjustTimeout);
    ntfyAdjustTimeout = setTimeout(async () => {
      const remSec = Math.ceil(getRestRemainingMs() / 1000) + 1;
      const timerEnd = state.timer.endAt;
      if (remSec >= 10) {
        const ok = await scheduleNtfyPush(remSec, state.timer.exerciseName, null, NTFY_REST_SEQ);
        if (ok && state.timer.endAt === timerEnd && !state.timer.fgPushCancelled) {
          state.timer.remotePushScheduled = true;
          saveJSON(STORAGE_KEYS.TIMER, state.timer);
        }
      } else {
        ntfyOpGen++;
        await cancelNtfyPush(NTFY_REST_SEQ);
      }
    }, 500);
  }
}

function stopRestTimer() {
  const hadTimer = Boolean(state.timer?.endAt);
  clearTimeout(ntfyAdjustTimeout);
  clearTimeout(state.restDoneTimer);
  state.restDoneUntil = 0;
  state.restTipOpen = false;
  restLastAnnouncedKey = '';
  ntfyOpGen++;
  state.timer = { endAt: 0, totalSec: Number(state.config.restSec) || 120, exerciseName: '', restLabel: 'DİNLENME', fgPushCancelled: false, remotePushScheduled: false };
  state.restTip = null;
  saveJSON(STORAGE_KEYS.TIMER, state.timer);
  if (hadTimer) {
    cancelNativeWebPush();
    cancelNtfyPush(NTFY_REST_SEQ);
  }
  clearInterval(state.restInterval);
  state.restInterval = null;
  releaseWakeLock();
  renderRestBanner();
}

function renderRestBanner() {
  const banner = document.getElementById('restBanner');
  const tipEl = document.getElementById('restTipLine');
  const tipToggle = document.getElementById('restTipToggle');
  const labelEl = document.getElementById('restLabel');
  const remMs = getRestRemainingMs();
  const inDoneAlert = remMs <= 0 && state.restDoneUntil > Date.now();

  if (remMs > 0) {
    banner.classList.remove('hidden', 'done-alert');
    const remSec = Math.ceil(remMs / 1000);
    const isUrgent = remSec <= 5;
    if (labelEl) labelEl.textContent = isUrgent ? 'HAZIRLAN' : (state.timer.restLabel || 'DİNLENME');
    document.getElementById('restClock').textContent = fmtDuration(remMs / 1000);
    const pct = Math.max(0, Math.min(100, (remMs / ((state.timer.totalSec || 120) * 1000)) * 100));
    document.getElementById('restProgress').style.width = `${pct}%`;

    const ring = document.getElementById('restRingCircle');
    if (ring) {
      const circ = 106.81;
      ring.style.strokeDashoffset = (circ * (1 - pct / 100)).toFixed(2);
    }

    if (tipToggle) {
      tipToggle.classList.toggle('is-open', Boolean(state.restTipOpen));
      tipToggle.setAttribute('aria-expanded', String(Boolean(state.restTipOpen)));
    }

    if (tipEl) {
      if (!state.restTip) {
        const exZones = state.timer.exerciseName ? getExerciseInfo(state.timer.exerciseName).primary : null;
        state.restTip = pickRandomTip({ preferZones: exZones });
      }
      if (state.restTip && state.restTipOpen) {
        const tipKey = String(state.restTip.id);
        if (tipEl.dataset.tipId !== tipKey) {
          tipEl.dataset.tipId = tipKey;
          tipEl.innerHTML = `<span class="rest-tip-tag">${ICONS.spark}<span>${esc(state.restTip.cat)}</span></span><span class="rest-tip-text"><strong>${esc(state.restTip.title)}:</strong> ${esc(state.restTip.text)}</span>`;
        }
        tipEl.classList.remove('hidden');
      } else {
        tipEl.classList.add('hidden');
      }
    }

    if (remSec === 10 && restLastAnnouncedKey !== '10s') {
      restLastAnnouncedKey = '10s';
      announceRest('Son 10 saniye.');
    }

    banner.classList.toggle('urgent', isUrgent);
    if (isUrgent && remSec !== state.lastCountdownSec) {
      state.lastCountdownSec = remSec;
      playCountdownTick(remSec);
      triggerHaptic('light');
    } else if (!isUrgent) {
      state.lastCountdownSec = 0;
    }
  } else if (inDoneAlert) {
    banner.classList.remove('hidden', 'urgent');
    banner.classList.add('done-alert');
    if (labelEl) labelEl.textContent = 'SÜRE DOLDU · HAZIRSIN';
    document.getElementById('restClock').textContent = '00:00';
    document.getElementById('restProgress').style.width = '100%';
    const ring = document.getElementById('restRingCircle');
    if (ring) ring.style.strokeDashoffset = '0';
    if (tipEl) tipEl.classList.add('hidden');
  } else {
    banner.classList.add('hidden');
    banner.classList.remove('urgent', 'done-alert');
    if (tipToggle) {
      tipToggle.classList.remove('is-open');
      tipToggle.setAttribute('aria-expanded', 'false');
    }
    if (tipEl) {
      tipEl.dataset.tipId = '';
      tipEl.classList.add('hidden');
    }
    state.lastCountdownSec = 0;
  }
  document.body.classList.toggle('has-rest-bar', !banner.classList.contains('hidden'));
}

// ---------------- Dynamic Top Header ----------------

const TAB_TITLES = {
  workout: 'Antrenman',
  history: 'Geçmiş',
  body: 'Ölçüm',
  settings: 'Ayarlar',
};

const TR_WEEKDAYS_FULL = ['PAZAR', 'PAZARTESİ', 'SALI', 'ÇARŞAMBA', 'PERŞEMBE', 'CUMA', 'CUMARTESİ'];

function formatHeaderDate() {
  const now = new Date();
  const dayName = TR_WEEKDAYS_FULL[now.getDay()] || '';
  const monthName = (TR_MONTHS[now.getMonth()] || '').toLocaleUpperCase('tr-TR');
  return `${dayName} · ${now.getDate()} ${monthName}`;
}

function renderHeader() {
  if (isApexUI()) {
    renderApexHeader(getStudioCtx());
    setSyncStatus(state.syncStatus);
    return;
  }
  if (isAtelierUI()) {
    renderAtelierHeader(getStudioCtx());
    setSyncStatus(state.syncStatus);
    return;
  }
  const left = document.getElementById('headerLeft');
  const right = document.getElementById('headerRight');

  const centerBtn = document.getElementById('btnQuickStartEmpty');
  if (centerBtn) {
    centerBtn.classList.toggle('is-live', Boolean(state.active));
    centerBtn.setAttribute('aria-label', state.active ? 'Aktif antrenmana dön' : 'Serbest antrenman başlat');
    centerBtn.title = state.active ? 'Aktif antrenmana dön' : 'Serbest antrenman başlat';
  }

  if (state.tab === 'workout' && state.active) {
    left.innerHTML = `<input id="headerWorkoutName" class="header-inline-input" value="${esc(state.active.name)}" aria-label="Antrenman adı" title="Antrenman adını düzenle" />`;
    right.innerHTML = `<button id="headerFinishBtn" class="header-finish-btn" type="button">Bitir</button>`;
    document.getElementById('headerWorkoutName').addEventListener('input', (e) => {
      state.active.name = e.target.value;
      persistActive();
    });
    document.getElementById('headerFinishBtn').addEventListener('click', finishActiveWorkout);
    return;
  }

  const isHome = state.tab === 'workout';
  if (isHome) {
    left.innerHTML = `
      <div class="brand-lockup">
        <div class="brand-row">
          <span class="brand-accent-bar" aria-hidden="true"></span>
          <h1 id="headerTitle" class="header-title brand-wordmark">KADANS</h1>
        </div>
        <span class="brand-date">${formatHeaderDate()}</span>
      </div>
    `;
  } else {
    left.innerHTML = `<h1 id="headerTitle" class="header-title">${TAB_TITLES[state.tab] || 'KADANS'}</h1>`;
  }

  right.innerHTML = `
    <button id="btnQuickUiSwitch" class="ui-quick-pill" type="button" title="Arayüz değiştir" aria-label="Klasik arayüz, değiştirmek için dokun">
      <span class="ui-quick-dot" aria-hidden="true"></span>
      <span>Klasik</span>
    </button>
    <button id="syncBtn" class="icon-status-btn ${state.syncStatus}" type="button" aria-label="Senkronize et">
      <span id="syncDot" class="status-dot" aria-hidden="true"></span>
      ${SVG_SYNC}
    </button>
  `;
  setSyncStatus(state.syncStatus);

  document.getElementById('btnQuickUiSwitch')?.addEventListener('click', () => {
    cycleUiMode();
  });

  document.getElementById('syncBtn').addEventListener('click', () => {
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

// ---------------- Active Workout Actions ----------------

function startWorkoutFromTemplate(templateId) {
  unlockAudio();
  const tpl = (state.catalog?.templates || []).find((t) => t.id === templateId);
  const exercises = (tpl?.exercises || []).map((te) => {
    const last = getLastPerformance(te.name);
    const sets = [];
    if (te.warmup) {
      const baseRef = te.targetWeight || last?.top?.weight || 40;
      const warmW = Math.max(10, Math.round((baseRef * 0.55) / 2.5) * 2.5);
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
    return {
      _uid: makeExerciseUid(),
      name: te.name,
      targetReps: te.targetReps || '10-12',
      ...(te.targetWeight != null ? { targetWeight: te.targetWeight } : {}),
      sets,
    };
  });

  state.atelierFocusExName = null;
  state.atelierFocusExUid = null;
  state.active = {
    startedAt: Date.now(),
    date: todayStr(),
    startTime: nowTimeStr(),
    name: tpl ? tpl.name : 'Serbest Antrenman',
    templateId: tpl ? tpl.id : 'custom',
    notes: '',
    cardioEnabled: false,
    cardio: { type: 'Eğimli Yürüyüş', durationMin: '', distanceKm: '', elevationM: '' },
    exercises,
  };
  state.activeCardioOpen = false;
  state.activeNoteOpen = false;
  saveJSON(STORAGE_KEYS.ACTIVE, state.active);
  ensureSessionTimer();
  if (state.tab !== 'workout') {
    switchTab('workout');
  } else {
    renderHeader();
    renderWorkoutTab();
  }
  window.scrollTo(0, 0);
}

function ensureSessionTimer() {
  clearInterval(state.sessionInterval);
  if (!state.active) return;
  state.sessionInterval = setInterval(() => {
    const clock = document.getElementById('liveDuration');
    if (clock && state.active) {
      clock.textContent = fmtDuration((Date.now() - state.active.startedAt) / 1000);
    }
    const cClock = document.getElementById('cardioTimerClock');
    if (cClock && state.active?.cardio?.timerRunningAt > 0) {
      cClock.textContent = fmtDuration(getCardioStopwatchSec(state.active.cardio));
    }
  }, 1000);
}

function persistActive() {
  saveJSON(STORAGE_KEYS.ACTIVE, state.active);
}

function getExerciseHistory(exerciseName) {
  const rows = [];
  for (const w of state.workouts || []) {
    const matches = (w.exercises || []).filter((e) => e.name === exerciseName && e.sets?.length);
    if (!matches.length) continue;
    const allSets = matches.flatMap((e) => e.sets);
    const working = allSets.filter((s) => normalizeSetType(s) !== 'warmup' && s.done !== false && toNum(s.reps) > 0);
    if (!working.length) continue;
    let bestRM = 0;
    let maxW = 0;
    let bestVol = 0;
    let bestSet = working[0];
    for (const s of working) {
      const wVal = toNum(s.weight);
      const rVal = toNum(s.reps);
      const rm = est1RM(wVal, rVal);
      const vol = wVal * rVal;
      if (rm > bestRM) {
        bestRM = rm;
        bestSet = s;
      }
      if (wVal > maxW) maxW = wVal;
      if (vol > bestVol) bestVol = vol;
    }
    const rpeBlock = matches.find((e) => e.rpe != null);
    rows.push({
      id: w.id,
      date: w.date,
      bestRM,
      maxW,
      bestVol,
      bestSet,
      rpe: rpeBlock?.rpe || null,
      sets: working,
    });
  }
  return rows; // newest first
}

function getExerciseRecords(exerciseName) {
  const hist = getExerciseHistory(exerciseName);
  let bestRM = 0;
  let maxW = 0;
  let bestVol = 0;
  let bestSet = null;
  for (const h of hist) {
    if (h.bestRM > bestRM) {
      bestRM = h.bestRM;
      bestSet = h.bestSet;
    }
    if (h.maxW > maxW) maxW = h.maxW;
    if (h.bestVol > bestVol) bestVol = h.bestVol;
  }
  return { count: hist.length, bestRM, maxW, bestVol, bestSet, hist };
}

function getLivePeakPR(exerciseName, info = null) {
  const rec = getExerciseRecords(exerciseName);
  const histBest = rec.bestSet;
  const catBest = info?.peakPR || null;
  if (!histBest) return catBest;
  if (!catBest) return histBest;
  return est1RM(histBest.weight, histBest.reps) >= est1RM(catBest.weight, catBest.reps) ? histBest : catBest;
}

function detectSetPR(exerciseName, weight, reps, excludeSetRef = null) {
  const wVal = toNum(weight);
  const rVal = toNum(reps);
  if (wVal <= 0 || rVal <= 0) return '';
  const rec = getExerciseRecords(exerciseName);
  if (rec.count === 0) return '';
  let bestRM = rec.bestRM;
  let bestVol = rec.bestVol;
  if (state.active?.exercises) {
    for (const ex of state.active.exercises) {
      if (ex.name !== exerciseName) continue;
      for (const s of ex.sets || []) {
        if (s === excludeSetRef || !s.done || s.warmup) continue;
        const sw = toNum(s.weight);
        const sr = Math.round(toNum(s.reps));
        if (sw <= 0 || sr <= 0) continue;
        const srm = est1RM(sw, sr);
        const svol = sw * sr;
        if (srm > bestRM) bestRM = srm;
        if (svol > bestVol) bestVol = svol;
      }
    }
  }
  const rm = est1RM(wVal, rVal);
  const vol = wVal * rVal;
  if (rm > bestRM + 0.05) return '1RM PR';
  if (vol > bestVol) return 'Hacim PR';
  return '';
}

function buildProgressChartSVG(points, unit) {
  if (points.length < 2) {
    return '<div class="caption" style="padding:18px 0; text-align:center;">Grafik için en az 2 seans gerekli.</div>';
  }
  const vals = points.map((p) => p.val);
  const rawMin = Math.min(...vals);
  const rawMax = Math.max(...vals);
  const isSmallRatio = rawMax <= 6;
  const minPad = isSmallRatio ? 0.05 : 2;
  const minRange = isSmallRatio ? 0.1 : 1;
  const pad = Math.max(minPad, (rawMax - rawMin) * 0.18);
  const min = Math.max(0, rawMin - pad);
  const max = rawMax + pad;
  const range = Math.max(minRange, max - min);

  const W = 320;
  const H = 128;
  const padL = 8;
  const padR = 8;
  const padT = 14;
  const padB = 18;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const coords = points.map((p, i) => [
    padL + (i / (points.length - 1)) * plotW,
    padT + plotH - ((p.val - min) / range) * plotH,
  ]);
  const linePts = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const areaPts = `${coords[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} ${linePts} ${coords[coords.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)}`;
  const [lx, ly] = coords[coords.length - 1];
  const firstDate = fmtShortDate(points[0].date);
  const lastDate = fmtShortDate(points[points.length - 1].date);

  return `
    <svg viewBox="0 0 ${W} ${H}" style="width:100%; height:132px; display:block; margin-top:8px;">
      <defs>
        <linearGradient id="progFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--blue)" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="var(--blue)" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--hairline-strong)" stroke-opacity="0.7" stroke-width="1"/>
      <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="var(--hairline)" stroke-width="1"/>
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--hairline-strong)" stroke-opacity="0.7" stroke-width="1"/>
      <polygon points="${areaPts}" fill="url(#progFill)" />
      <polyline fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" points="${linePts}" />
      ${coords.length <= 24 ? coords.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.2" fill="var(--text)" opacity="0.65" />`).join('') : ''}
      <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4" fill="var(--blue)" stroke="var(--surface)" stroke-width="1.5" />
    </svg>
    <div class="row-between caption mono" style="margin-top:2px; font-size:10.5px; color:var(--text-3); white-space:nowrap;">
      <span>${esc(firstDate)} · min ${rawMin}</span>
      <span>${esc(lastDate)} · maks ${rawMax}${unit}</span>
    </div>
  `;
}

function getZoneMatchKeys(zone) {
  if (zone === 'front_delts') return ['front_delts', 'side_delts'];
  if (zone === 'rear_delts') return ['rear_delts', 'side_delts'];
  return [zone];
}

function getExercisesForZone(zone, excludeName = '') {
  const keys = getZoneMatchKeys(zone);
  const all = getAvailableExercises();
  const primary = [];
  const secondary = [];
  for (const ex of all) {
    if (excludeName && ex.name === excludeName) continue;
    const info = getExerciseInfo(ex.name);
    if ((info.primary || []).some((z) => keys.includes(z))) primary.push(ex);
    else if ((info.secondary || []).some((z) => keys.includes(z))) secondary.push(ex);
  }
  return [...primary, ...secondary];
}

function computeMuscleZoneBreakdown(workoutsList) {
  const counts = {};
  const byZone = {};
  for (const w of workoutsList || []) {
    for (const ex of w.exercises || []) {
      const info = getExerciseInfo(ex.name);
      const wSets = (ex.sets || []).filter((s) => !s.warmup && s.done !== false).length;
      if (wSets <= 0) continue;
      for (const z of info.primary || []) {
        counts[z] = (counts[z] || 0) + wSets;
        if (!byZone[z]) byZone[z] = new Map();
        const prev = byZone[z].get(ex.name) || { sets: 0, role: 'primary' };
        prev.sets += wSets;
        prev.role = 'primary';
        byZone[z].set(ex.name, prev);
      }
      for (const z of info.secondary || []) {
        counts[z] = (counts[z] || 0) + wSets * 0.45;
        if (!byZone[z]) byZone[z] = new Map();
        const prev = byZone[z].get(ex.name) || { sets: 0, role: 'secondary' };
        prev.sets += wSets;
        byZone[z].set(ex.name, prev);
      }
    }
  }
  const details = {};
  for (const [z, m] of Object.entries(byZone)) {
    details[z] = Array.from(m.entries())
      .map(([name, d]) => ({ name, sets: d.sets, role: d.role }))
      .sort((a, b) => b.sets - a.sets);
  }
  return { counts, details };
}

function computeMuscleZoneCounts(workoutsList) {
  return computeMuscleZoneBreakdown(workoutsList).counts;
}

function renderHeatmapInspector(zone, breakdown, emptyLabel = 'Son 7 günde çalışılmadı') {
  if (!zone) return '';
  const keys = getZoneMatchKeys(zone);
  const label = MUSCLE_TR[zone] || zone;
  let total = breakdown.counts[zone] || 0;
  let rows = breakdown.details[zone] || [];
  if (total === 0 && keys.length > 1) {
    const alt = keys.find((k) => (breakdown.counts[k] || 0) > 0);
    if (alt) {
      total = breakdown.counts[alt] || 0;
      rows = breakdown.details[alt] || [];
    }
  }
  const maxVal = Math.max(1, ...Object.values(breakdown.counts || {}));
  const ratio = total / maxVal;
  let pillCls = '';
  let pillText = 'Dinlenmiş · 0 set';
  if (total > 0) {
    const rounded = Math.round(total);
    if (ratio >= 0.72) { pillCls = 'hot'; pillText = `Yüksek · ${rounded} set`; }
    else if (ratio >= 0.36) { pillCls = 'primary'; pillText = `Orta · ${rounded} set`; }
    else { pillCls = 'secondary'; pillText = `Hafif · ${rounded} set`; }
  }

  const suggestions = total <= 0 ? getExercisesForZone(zone).slice(0, 4) : [];

  return `
    <div class="muscle-inspector">
      <div class="muscle-inspector-top">
        <div class="muscle-inspector-title">
          <span>${esc(label)}</span>
          <span class="muscle-role-pill ${pillCls}">${pillText}</span>
        </div>
        <button class="muscle-inspector-close" type="button" data-close-inspector aria-label="Kapat">${SVG_X}</button>
      </div>
      ${rows.length ? rows.slice(0, 5).map((r) => `
        <div class="inspector-ex-row">
          <button type="button" class="ex-name-btn" data-open-progress="${esc(r.name)}" style="color:var(--text); font-size:12.5px; font-weight:600;">
            <span>${esc(r.name)}</span>
          </button>
          <span class="mono" style="font-size:11.5px; color:var(--text-3);">${r.sets} set${r.role === 'secondary' ? ' · ikincil' : ''}</span>
        </div>
      `).join('') : `
        <div class="caption" style="margin-bottom:4px;">${esc(emptyLabel)}. Bu kası çalıştıran hareketler:</div>
        <div class="inspector-pills">
          ${suggestions.map((ex) => `
            <button type="button" class="inspector-pill-btn" data-open-progress="${esc(ex.name)}">${esc(ex.name)}</button>
          `).join('') || '<span class="caption">Katalogda hareket yok.</span>'}
        </div>
      `}
    </div>
  `;
}

function renderAnatomyInspector(zone, exerciseName, info) {
  if (!zone) return '';
  const label = MUSCLE_TR[zone] || zone;
  const isP = (info.primary || []).includes(zone);
  const isS = !isP && (info.secondary || []).includes(zone);
  const pillCls = isP ? 'primary' : (isS ? 'secondary' : '');
  const pillText = isP ? 'Birincil Hedef' : (isS ? 'İkincil Destek' : 'Bu harekette pasif');
  const related = getExercisesForZone(zone, exerciseName).slice(0, 4);

  return `
    <div class="muscle-inspector">
      <div class="muscle-inspector-top">
        <div class="muscle-inspector-title">
          <span>${esc(label)}</span>
          <span class="muscle-role-pill ${pillCls}">${pillText}</span>
        </div>
        <button class="muscle-inspector-close" type="button" data-close-inspector aria-label="Kapat">${SVG_X}</button>
      </div>
      ${related.length ? `
        <div class="caption">Bu kası çalıştıran diğer hareketler:</div>
        <div class="inspector-pills">
          ${related.map((ex) => `
            <button type="button" class="inspector-pill-btn" data-open-progress="${esc(ex.name)}">${esc(ex.name)}</button>
          `).join('')}
        </div>
      ` : '<div class="caption">Bu kas için katalogda başka hareket yok.</div>'}
    </div>
  `;
}

function bindMuscleMapClicks(root, onSelect) {
  root.querySelectorAll('.muscle-zone[data-muscle]').forEach((g) => {
    const activate = (e) => {
      e.stopPropagation();
      triggerHaptic('light');
      playTapPop();
      onSelect(g.dataset.muscle);
    };
    g.addEventListener('click', activate);
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        activate(e);
      }
    });
  });
  root.querySelectorAll('[data-muscle-chip]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerHaptic('light');
      playTapPop();
      onSelect(btn.dataset.muscleChip);
    });
  });
}

function stopMotionLoop() {
  clearInterval(state.motionInterval);
  state.motionInterval = null;
}

function openExerciseProgressModal(exerciseName, activeTab = 'form', chartMode = '1rm', selectedZone = null) {
  stopMotionLoop();
  const normalizedTab = activeTab === 'progress' ? 'stats' : activeTab;
  const info = getExerciseInfo(exerciseName);
  const rec = getExerciseRecords(exerciseName);
  document.getElementById('progressModalTitle').textContent = exerciseName;
  document.getElementById('progressModalSub').textContent = `${info.muscle || 'Diğer'}${info.equipment ? ` · ${info.equipment}` : ''} · ${rec.count} seans`;

  const body = document.getElementById('progressModalBody');
  const tabBar = `
    <div class="segmented" style="grid-template-columns:1fr 1fr; margin-bottom:6px;">
      <button class="seg-btn ${normalizedTab === 'form' ? 'active' : ''}" type="button" data-prog-tab="form">Form & Kaslar</button>
      <button class="seg-btn ${normalizedTab === 'stats' ? 'active' : ''}" type="button" data-prog-tab="stats">Gelişim</button>
    </div>
  `;

  if (normalizedTab === 'form') {
    const safeImgId = /^[A-Za-z0-9_-]+$/.test(String(info.imgId || '')) ? String(info.imgId) : '';
    const img0 = safeImgId ? `${FREE_EX_IMG_BASE}/${safeImgId}/0.jpg` : '';
    const img1 = safeImgId ? `${FREE_EX_IMG_BASE}/${safeImgId}/1.jpg` : '';
    const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(exerciseName + ' proper form')}`;
    const cues = info.cues || [];

    body.innerHTML = `
      ${tabBar}
      ${img0 ? `
        <button class="motion-card" id="motionStage" type="button" title="Duraklat / Oynat" aria-label="Hareket animasyonunu duraklat veya oynat">
          <img class="motion-img active" id="motionFrame0" src="${esc(img0)}" alt="${esc(exerciseName)} başlangıç" loading="eager" />
          <img class="motion-img" id="motionFrame1" src="${esc(img1)}" alt="${esc(exerciseName)} tepe" loading="eager" />
          <div class="motion-vignette"></div>
          <div class="motion-hud">
            <span class="motion-phase" id="motionPhase">Başlangıç</span>
            <div class="motion-dots">
              <span class="motion-dot active" id="motionDot0"></span>
              <span class="motion-dot" id="motionDot1"></span>
            </div>
          </div>
        </button>
      ` : ''}

      <div class="chart-box" id="progressMuscleCard">
        <div class="row-between" style="margin-bottom:4px;">
          <span style="font-size:13px; font-weight:700;">Çalışan Kaslar</span>
          <a href="${esc(ytUrl)}" target="_blank" rel="noopener noreferrer" class="caption" style="color:var(--blue); text-decoration:none; font-weight:600;">Form Videosu ↗</a>
        </div>
        <div id="progressMuscleInner">
          ${renderMuscleMapSVG(info.primary || [], info.secondary || [], { selectedZone, hint: !selectedZone })}
          ${renderAnatomyInspector(selectedZone, exerciseName, info)}
        </div>
      </div>

      ${cues.length ? `
        <div class="chart-box">
          <div style="font-size:13px; font-weight:700; margin-bottom:10px;">Doğru Form İpuçları</div>
          <ul class="cue-list">
            ${cues.map((c, idx) => `
              <li class="cue-item"><span class="cue-num">${idx + 1}</span><span>${esc(c)}</span></li>
            `).join('')}
          </ul>
        </div>
      ` : ''}
    `;

    const wireAnatomyMap = (curZone) => {
      const box = body.querySelector('#progressMuscleInner');
      if (!box) return;
      bindMuscleMapClicks(box, (z) => {
        const nextZone = curZone === z ? null : z;
        box.innerHTML = `
          ${renderMuscleMapSVG(info.primary || [], info.secondary || [], { selectedZone: nextZone, hint: !nextZone })}
          ${renderAnatomyInspector(nextZone, exerciseName, info)}
        `;
        wireAnatomyMap(nextZone);
      });
      box.querySelector('[data-close-inspector]')?.addEventListener('click', () => {
        box.innerHTML = renderMuscleMapSVG(info.primary || [], info.secondary || [], { selectedZone: null, hint: true });
        wireAnatomyMap(null);
      });
      box.querySelectorAll('[data-open-progress]').forEach((btn) => {
        btn.addEventListener('click', () => {
          triggerHaptic('light');
          openExerciseProgressModal(btn.dataset.openProgress, 'form', chartMode, null);
        });
      });
    };
    wireAnatomyMap(selectedZone);

    // 2-frame smooth motion cross-fade
    if (img0) {
      let frame = 0;
      let paused = false;
      const f0 = body.querySelector('#motionFrame0');
      const f1 = body.querySelector('#motionFrame1');
      const d0 = body.querySelector('#motionDot0');
      const d1 = body.querySelector('#motionDot1');
      const phaseEl = body.querySelector('#motionPhase');
      const stage = body.querySelector('#motionStage');

      const updateFrame = () => {
        f0?.classList.toggle('active', frame === 0);
        f1?.classList.toggle('active', frame === 1);
        d0?.classList.toggle('active', frame === 0);
        d1?.classList.toggle('active', frame === 1);
        if (phaseEl) phaseEl.textContent = paused ? 'Duraklatıldı' : (frame === 0 ? 'Başlangıç' : 'Tepe / Sıkıştırma');
      };

      f0?.addEventListener('error', () => stage?.classList.add('hidden'));
      stage?.addEventListener('click', () => {
        paused = !paused;
        triggerHaptic('light');
        updateFrame();
      });

      const reduceMotion = state.config.motion === false || state.config.motion === 'off' || Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
      if (reduceMotion) {
        paused = true;
        updateFrame();
      } else {
        state.motionInterval = setInterval(() => {
          if (paused) return;
          frame = frame === 0 ? 1 : 0;
          updateFrame();
        }, 1400);
      }
    }
  } else {
    const chrono = [...rec.hist].reverse();
    const measEntries = state.measurements?.entries || [];
    const fallbackBw = toNum(measEntries.find((e) => e?.weightKg != null)?.weightKg) || toNum(state.measurements?.profile?.targetWeightKg) || null;
    const relSeries = computeRelativeStrengthSeries(chrono, measEntries, fallbackBw);

    const points = chartMode === 'relBW'
      ? relSeries.points
      : chrono.map((h) => ({
          date: h.date,
          val: chartMode === 'maxW' ? h.maxW : h.bestRM,
        }));
    const chartUnit = chartMode === 'relBW' ? '× BW' : ' kg';

    const latestHist = rec.hist[0] || null;
    const livePeak = getLivePeakPR(exerciseName, info);
    const peakRecov = latestHist ? computePeakRecovery(latestHist.bestRM, livePeak) : null;

    body.innerHTML = `
      ${tabBar}
      <div class="pr-strip">
        <div class="pr-tile">
          <div class="pr-tile-val">${rec.bestRM ? `${esc(rec.bestRM)} kg` : '—'}</div>
          <div class="pr-tile-lbl">En İyi 1RM</div>
        </div>
        <div class="pr-tile">
          <div class="pr-tile-val">${rec.maxW ? `${esc(rec.maxW)} kg` : '—'}</div>
          <div class="pr-tile-lbl">Maks Ağırlık</div>
        </div>
        <div class="pr-tile">
          <div class="pr-tile-val">${relSeries.latest ? `${relSeries.latest.val.toFixed(2)}×` : (rec.bestSet ? `${esc(rec.bestSet.weight)}×${esc(rec.bestSet.reps)}` : '—')}</div>
          <div class="pr-tile-lbl">${relSeries.latest ? 'Göreli Güç' : 'En İyi Set'}</div>
        </div>
      </div>

      ${peakRecov ? `
        <div class="peak-recov-box">
          <div class="row-between" style="font-size:12.5px; margin-bottom:5px;">
            <span style="font-weight:700;">Eski Zirveye Dönüş</span>
            <span class="mono" style="font-weight:700; color:${peakRecov.isPeakOrAbove ? 'var(--green-text)' : 'var(--blue)'};">%${peakRecov.pct} (${peakRecov.currentRM} / ${peakRecov.peakRM} kg)</span>
          </div>
          <div class="thin-track"><div class="thin-fill" style="width:${Math.min(100, Math.round(peakRecov.pct))}%; background:${peakRecov.isPeakOrAbove ? 'var(--green)' : 'var(--blue)'};"></div></div>
        </div>
      ` : ''}

      <div class="chart-box">
        <div class="row-between" style="gap:6px;">
          <span style="font-size:13px; font-weight:700;">Gelişim</span>
          <div class="chart-mode-bar cols-3">
            <button class="chart-mode-btn ${chartMode === '1rm' ? 'active' : ''}" type="button" data-chart-mode="1rm">1RM</button>
            <button class="chart-mode-btn ${chartMode === 'maxW' ? 'active' : ''}" type="button" data-chart-mode="maxW">Maks KG</button>
            <button class="chart-mode-btn ${chartMode === 'relBW' ? 'active' : ''}" type="button" data-chart-mode="relBW">Göreli</button>
          </div>
        </div>
        ${buildProgressChartSVG(points, chartUnit)}
      </div>

      ${(() => {
        const baseRM = rec.bestRM || (rec.maxW ? Math.round(rec.maxW * 1.25) : 60);
        const pcts = [
          { p: 50, lbl: '50% Isınma' },
          { p: 70, lbl: '70% 12+ tkr' },
          { p: 80, lbl: '80% 8 tkr' },
          { p: 85, lbl: '85% 6 tkr' },
          { p: 90, lbl: '90% 4 tkr' },
        ];
        const plateInit = rec.maxW || Math.round((baseRM * 0.8) / 2.5) * 2.5;
        const pb = buildPlateBreakdown(plateInit, 20);
        return `
          <div class="chart-box" id="plateCalcBox">
            <div class="row-between" style="margin-bottom:8px;">
              <span style="font-size:13px; font-weight:700;">%1RM & Plaka Hesaplayıcı</span>
              <span class="caption mono">Baz 1RM: ${esc(baseRM)} kg</span>
            </div>
            <div class="pct-grid">
              ${pcts.map((x) => {
                const kg = Math.max(2.5, Math.round((baseRM * (x.p / 100)) / 2.5) * 2.5);
                return `<button type="button" class="pct-pill" data-pick-plate-kg="${kg}"><strong>${kg} kg</strong><span>${x.lbl}</span></button>`;
              }).join('')}
            </div>
            <div class="plate-calc-row">
              <label for="plateInputKg" class="caption">Hedef KG (20 kg bar):</label>
              <input id="plateInputKg" class="field-input mono plate-input" type="number" inputmode="decimal" step="2.5" max="1000" value="${esc(plateInit)}" />
            </div>
            <div id="plateOutput" class="plate-output mono">${pb.perSide.length ? `Tek taraf: ${pb.perSide.join(' + ')} kg${pb.remainder ? ` (+${pb.remainder} kg)` : ''}` : esc(pb.note || '—')}</div>
          </div>
        `;
      })()}

      <div class="section-title" style="margin:6px 2px 2px;">Son Seanslar</div>
      ${rec.hist.length === 0 ? '<div class="caption" style="padding:8px 2px;">Bu hareket için henüz geçmiş kayıt yok.</div>' : rec.hist.slice(0, 15).map((h) => {
        const rpeTxt = formatRpeBadge(h.rpe);
        return `
        <div class="session-ex-card">
          <div class="session-ex-top">
            <span class="session-ex-name" style="font-size:13.5px;">${esc(fmtShortDate(h.date))}${rpeTxt ? ` <span class="rpe-inline-tag">${esc(rpeTxt)}</span>` : ''}</span>
            <span class="session-ex-rm">1RM ${esc(h.bestRM)}</span>
          </div>
          <div class="caption mono" style="color:var(--text-2);">${h.sets.map((s) => {
            const st = normalizeSetType(s);
            const tag = st === 'drop' ? ' [D]' : (st === 'failure' ? ' [F]' : '');
            return `${esc(s.weight)}×${esc(s.reps)}${tag}`;
          }).join('  ·  ')}</div>
        </div>
      `;
      }).join('')}
    `;

    const plateInput = body.querySelector('#plateInputKg');
    const plateOutput = body.querySelector('#plateOutput');
    const updatePlates = (val) => {
      const res = buildPlateBreakdown(val, 20);
      if (plateOutput) {
        plateOutput.textContent = res.perSide.length
          ? `Tek taraf: ${res.perSide.join(' + ')} kg${res.remainder ? ` (+${res.remainder} kg)` : ''}`
          : (res.note || '—');
      }
    };
    plateInput?.addEventListener('input', (e) => updatePlates(e.target.value));
    body.querySelectorAll('[data-pick-plate-kg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerHaptic('light');
        if (plateInput) plateInput.value = btn.dataset.pickPlateKg;
        updatePlates(btn.dataset.pickPlateKg);
      });
    });

    body.querySelectorAll('[data-chart-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerHaptic('light');
        openExerciseProgressModal(exerciseName, 'stats', btn.dataset.chartMode);
      });
    });
  }

  body.querySelectorAll('[data-prog-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openExerciseProgressModal(exerciseName, btn.dataset.progTab, chartMode);
    });
  });

  openModal('progressModal');
}

function syncCatalogExerciseStats(exerciseNames = []) {
  if (!state.catalog || !Array.isArray(state.catalog.exercises)) return;
  const targetNames = new Set(
    (Array.isArray(exerciseNames) ? exerciseNames : [])
      .map((n) => String(n || '').trim())
      .filter(Boolean)
  );
  if (!targetNames.size) return;

  const counts = new Map();
  const bestByEx = new Map();
  for (const n of targetNames) counts.set(n, 0);

  for (const w of state.workouts || []) {
    const wDate = String(w?.date || '');
    for (const ex of w?.exercises || []) {
      const name = ex?.name;
      if (!targetNames.has(name)) continue;
      for (const s of ex?.sets || []) {
        if (normalizeSetType(s) === 'warmup' || s?.done === false) continue;
        const reps = Math.round(toNum(s?.reps));
        const weight = toNum(s?.weight);
        if (reps <= 0) continue;
        counts.set(name, (counts.get(name) || 0) + 1);
        if (weight <= 0) continue;
        const oneRm = est1RM(weight, reps);
        const prev = bestByEx.get(name);
        if (!prev || oneRm > prev.est1RM || (oneRm === prev.est1RM && wDate > prev.date)) {
          bestByEx.set(name, {
            weight: Math.round(weight * 100) / 100,
            reps,
            est1RM: oneRm,
            date: wDate,
          });
        }
      }
    }
  }

  const changedNames = [];
  for (const ce of state.catalog.exercises) {
    if (!ce?.name || !targetNames.has(ce.name)) continue;
    const nextSets = counts.get(ce.name) || 0;
    const nextPeak = bestByEx.get(ce.name) || null;
    const prevPeak = ce.peakPR || null;
    const peakChanged =
      Boolean(nextPeak) !== Boolean(prevPeak) ||
      (nextPeak &&
        prevPeak &&
        (toNum(nextPeak.est1RM) !== toNum(prevPeak.est1RM) ||
          toNum(nextPeak.weight) !== toNum(prevPeak.weight) ||
          toNum(nextPeak.reps) !== toNum(prevPeak.reps) ||
          String(nextPeak.date || '') !== String(prevPeak.date || '')));
    if (ce.historySets !== nextSets || peakChanged) {
      ce.historySets = nextSets;
      ce.peakPR = nextPeak;
      changedNames.push(ce.name);
    }
  }

  if (changedNames.length > 0) {
    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
    markPendingCatalog({ exerciseNames: changedNames });
  }
}

function applyTargetCalibrationsToCatalog(selectedRecs = []) {
  if (!state.catalog || !Array.isArray(selectedRecs) || !selectedRecs.length) return 0;
  let tplUpdatedCount = 0;
  const dirtyExercises = [];
  const byName = new Map(selectedRecs.map((r) => [r.exerciseName, r.newWeight]));

  if (Array.isArray(state.catalog.templates)) {
    for (const tpl of state.catalog.templates) {
      if (tpl.tag === 'Opsiyonel') continue;
      for (const te of tpl.exercises || []) {
        if (byName.has(te.name)) {
          const nw = byName.get(te.name);
          if (toNum(te.targetWeight) !== nw) {
            te.targetWeight = nw;
            tplUpdatedCount++;
          }
        }
      }
    }
  }
  if (Array.isArray(state.catalog.exercises)) {
    for (const ce of state.catalog.exercises) {
      if (byName.has(ce.name)) {
        const nw = byName.get(ce.name);
        if (toNum(ce.targetW1) !== nw) {
          ce.targetW1 = nw;
          dirtyExercises.push(ce.name);
        }
      }
    }
  }
  const totalChanges = tplUpdatedCount + dirtyExercises.length;
  if (totalChanges > 0) {
    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
    markPendingCatalog({
      templates: tplUpdatedCount > 0,
      exerciseNames: dirtyExercises,
    });
    refreshSyncIndicator();
    if (hasGitHubConfig()) scheduleDebouncedPush(1500);
  }
  return tplUpdatedCount || dirtyExercises.length;
}

function openWorkoutSummaryModal(workout, prsHit = []) {
  playFinishFanfare();
  triggerHaptic('success');
  triggerPRBurst();

  const setsCount = calcSets(workout);
  const vol = calcVolume(workout);
  document.getElementById('summaryModalTitle').textContent = 'Antrenman Tamamlandı';
  document.getElementById('summaryModalSub').textContent = `${workout.name} · ${fmtShortDate(workout.date)}`;

  const breakdown = computeMuscleZoneBreakdown([workout]);
  const targetRecs = computeSessionTargetRecommendations(workout, state.catalog?.templates || [], getExerciseInfo);

  const muscleCounts = new Map();
  for (const ex of workout.exercises || []) {
    const m = getExerciseInfo(ex.name).muscle || 'Diğer';
    const wSets = (ex.sets || []).filter((s) => !s.warmup).length;
    if (wSets > 0) muscleCounts.set(m, (muscleCounts.get(m) || 0) + wSets);
  }
  const muscles = Array.from(muscleCounts.entries()).sort((a, b) => b[1] - a[1]);
  const maxMuscle = Math.max(1, ...muscles.map((x) => x[1]));

  const body = document.getElementById('summaryModalBody');
  body.innerHTML = `
    <div class="pr-strip">
      <div class="pr-tile">
        <div class="pr-tile-val">${Number(workout.durationMin) || 0} dk</div>
        <div class="pr-tile-lbl">Süre</div>
      </div>
      <div class="pr-tile">
        <div class="pr-tile-val">${vol.toLocaleString('tr-TR')}</div>
        <div class="pr-tile-lbl">Hacim (kg)</div>
      </div>
      <div class="pr-tile">
        <div class="pr-tile-val">${setsCount}</div>
        <div class="pr-tile-lbl">Çalışma Seti</div>
      </div>
    </div>

    ${prsHit.length ? `
      <div class="summary-pr-box">
        <div style="font-size:13px; font-weight:700; color:var(--amber); margin-bottom:6px;">${prsHit.length} Yeni Rekor (PR)</div>
        ${prsHit.map((p) => `
          <div class="row-between" style="padding:3px 0; font-size:13px;">
            <span style="font-weight:600;">${esc(p.exercise)}</span>
            <span class="mono" style="color:var(--amber); font-size:12px;">${esc(p.weight)}×${esc(p.reps)} · ${esc(p.type)}</span>
          </div>
        `).join('')}
      </div>
    ` : ''}

    ${targetRecs.length ? `
      <div class="summary-calib-box" id="summaryCalibBox">
        <div class="row-between" style="margin-bottom:8px;">
          <span style="font-size:13px; font-weight:700;">Önerilen Yeni Hedefler</span>
          <span class="caption mono" style="color:var(--green-text);">${targetRecs.length} hareket</span>
        </div>
        <div class="calib-list">
          ${targetRecs.map((r, idx) => `
            <label class="calib-item">
              <input type="checkbox" class="calib-chk" data-calib-idx="${idx}" checked />
              <span class="calib-main">
                <span class="calib-name">${esc(r.exerciseName)}</span>
                <span class="calib-reason">${esc(r.reason)}</span>
              </span>
              <span class="calib-weights mono">
                ${r.oldWeight > 0 ? `<span class="calib-old">${esc(r.oldWeight)}</span> → ` : ''}<strong>${esc(r.newWeight)} kg</strong>
              </span>
            </label>
          `).join('')}
        </div>
        <button id="btnApplySummaryCalib" class="btn btn-primary btn-sm btn-block" type="button" style="margin-top:8px;">Seçili Hedefleri Rutine Uygula</button>
      </div>
    ` : ''}

    <div class="summary-coach-box" id="summaryCoachBox">
      <div class="row-between" style="gap:8px;">
        <span style="font-size:13px; font-weight:700; display:flex; align-items:center; gap:6px;">${ICONS.spark}<span>Seans Koçu Analizi</span></span>
        <button id="btnRunSummaryCoach" class="btn btn-tinted btn-xs" type="button">Analiz Et</button>
      </div>
      <div id="summaryCoachOutput" class="summary-coach-output hidden"></div>
    </div>

    <div class="chart-box">
      <div style="font-size:13px; font-weight:700; margin-bottom:6px;">Çalışan Kas Haritası</div>
      <div id="summaryMuscleInner">${renderMuscleHeatmapSVG(breakdown.counts)}</div>
    </div>

    ${muscles.length ? `
      <div class="chart-box">
        <div style="font-size:13px; font-weight:700; margin-bottom:8px;">Bölge Dağılımı</div>
        ${muscles.map(([m, cnt]) => `
          <div class="muscle-bar-row">
            <div class="row-between" style="font-size:12.5px;">
              <span>${esc(m)}</span>
              <span class="mono caption">${cnt} set</span>
            </div>
            <div class="thin-track"><div class="thin-fill" style="width:${Math.round((cnt / maxMuscle) * 100)}%;"></div></div>
          </div>
        `).join('')}
      </div>
    ` : ''}

    <div class="grid-2" style="margin-top:4px;">
      <button id="btnSummaryPng" class="btn btn-tinted" type="button">${ICONS.share}<span>Seans Kartı</span></button>
      <button id="btnSummaryCopy" class="btn btn-tinted" type="button">Özeti Kopyala</button>
    </div>
    <button id="btnSummaryDone" class="btn btn-primary btn-block" type="button" style="margin-top:2px;">Tamam</button>
  `;

  body.querySelector('#btnApplySummaryCalib')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const picked = [];
    body.querySelectorAll('.calib-chk').forEach((chk) => {
      if (chk.checked) {
        const item = targetRecs[Number(chk.dataset.calibIdx)];
        if (item) picked.push(item);
      }
    });
    if (!picked.length) {
      showToast('En az 1 hedef seç');
      return;
    }
    const cnt = applyTargetCalibrationsToCatalog(picked);
    triggerHaptic('success');
    playTapPop();
    btn.disabled = true;
    btn.textContent = `✓ ${picked.length} Hedef Güncellendi`;
    renderWorkoutTab();
    showToast(cnt > 0 ? `${picked.length} hareket hedefi rutine işlendi` : 'Hedefler zaten güncel');
  });

  body.querySelector('#btnRunSummaryCoach')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const out = body.querySelector('#summaryCoachOutput');
    if (!out || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Analiz ediliyor…';
    triggerHaptic('light');
    try {
      const res = await generateSessionCoachAnalysis(
        workout,
        { getInfo: getExerciseInfo, getPeakPR: getLivePeakPR, recommendations: targetRecs },
        { workerUrl: PUSH_WORKER_URL, pushApiKey: state.config.pushApiKey, geminiApiKey: state.config.geminiApiKey }
      );
      state.sessionCoachCache[workout.id] = res;
      out.innerHTML = `
        <div class="coach-res-headline">${esc(res.headline || 'Seans Değerlendirmesi')}</div>
        <ul class="coach-res-list">
          ${(res.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}
        </ul>
      `;
      out.classList.remove('hidden');
      btn.textContent = res.source === 'offline-coach' ? 'Koç Özeti ✓' : 'AI Koç ✓';
    } catch {
      btn.disabled = false;
      btn.textContent = 'Tekrar Dene';
    }
  });

  const wireSummaryMap = (curZone) => {
    const box = body.querySelector('#summaryMuscleInner');
    if (!box) return;
    bindMuscleMapClicks(box, (z) => {
      const nextZone = curZone === z ? null : z;
      box.innerHTML = `
        ${renderMuscleHeatmapSVG(breakdown.counts, { selectedZone: nextZone, hint: !nextZone })}
        ${renderHeatmapInspector(nextZone, breakdown, 'Bu seansta çalışılmadı')}
      `;
      wireSummaryMap(nextZone);
    });
    box.querySelector('[data-close-inspector]')?.addEventListener('click', () => {
      box.innerHTML = renderMuscleHeatmapSVG(breakdown.counts, { selectedZone: null, hint: true });
      wireSummaryMap(null);
    });
    box.querySelectorAll('[data-open-progress]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerHaptic('light');
        closeModal('summaryModal');
        openExerciseProgressModal(btn.dataset.openProgress, 'form');
      });
    });
  };
  wireSummaryMap(null);

  body.querySelector('#btnSummaryPng')?.addEventListener('click', (e) => handleExportSessionCard(workout, e.currentTarget));
  body.querySelector('#btnSummaryCopy')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(workoutToText(workout));
      showToast('Kopyalandı');
    } catch {
      showToast('Kopyalanamadı');
    }
  });
  body.querySelector('#btnSummaryDone')?.addEventListener('click', () => closeModal('summaryModal'));

  openModal('summaryModal');
}

function getExerciseSetupNote(name) {
  if (!name) return '';
  return String(state.exNotes?.[name] ?? state.catalog?.exerciseNotes?.[name] ?? '').trim();
}

function saveExerciseSetupNote(name, rawNote) {
  if (!name) return;
  const note = String(rawNote || '').trim().slice(0, 90);
  const nextNotes = { ...(state.catalog?.exerciseNotes || {}), ...(state.exNotes || {}) };
  if (note) nextNotes[name] = note;
  else delete nextNotes[name];

  state.exNotes = nextNotes;
  saveJSON(STORAGE_KEYS.EX_NOTES, state.exNotes);

  if (state.catalog) {
    state.catalog.exerciseNotes = { ...nextNotes };
    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
    markPendingCatalog({ noteKey: name });
    refreshSyncIndicator();
    if (hasGitHubConfig()) scheduleDebouncedPush();
  }
}

function rotateNextRoutineIfMain(finishedTemplateId) {
  const templates = state.catalog?.templates;
  if (!finishedTemplateId || !Array.isArray(templates) || templates.length < 2) return null;
  const main = templates.filter((t) => t.tag !== 'Opsiyonel');
  const opt = templates.filter((t) => t.tag === 'Opsiyonel');
  const idx = main.findIndex((t) => t.id === finishedTemplateId);
  if (idx === -1 || main.length < 2) return null;

  const rotated = [...main.slice(idx + 1), ...main.slice(0, idx + 1)].map((t, i) => ({
    ...t,
    tag: i === 0 ? 'Sıradaki' : 'Ana Plan',
  }));
  state.catalog.templates = [...rotated, ...opt];
  saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
  markPendingCatalog({ nextTemplateId: rotated[0].id });
  return rotated[0];
}

async function commitFinishActiveWorkout({
  markUncheckedDone = false,
  overrideDurationMin = null,
  applyEstimatedCardioDur = false,
} = {}) {
  if (!state.active) return;

  if (markUncheckedDone) {
    for (const ex of state.active.exercises || []) {
      for (const s of ex.sets || []) {
        if (!s.done && toNum(s.reps) > 0 && (toNum(s.weight) > 0 || s.warmup)) {
          s.done = true;
          if (!ex.firstDoneAt) ex.firstDoneAt = Date.now();
        }
      }
    }
  }

  const prsByEx = new Map();
  const orderedSource = state.active.exercises
    .map((ex, idx) => ({ ex, idx }))
    .sort((a, b) => {
      const ta = Number(a.ex.firstDoneAt) || Number.MAX_SAFE_INTEGER;
      const tb = Number(b.ex.firstDoneAt) || Number.MAX_SAFE_INTEGER;
      if (ta !== tb) return ta - tb;
      return a.idx - b.idx;
    })
    .map((x) => x.ex);

  const completedExercises = orderedSource
    .map((ex) => {
      const rec = getExerciseRecords(ex.name);
      const doneSets = ex.sets
        .filter((s) => s.done && toNum(s.reps) > 0)
        .map((s) => {
          const wVal = Math.min(500, Math.max(0, toNum(s.weight)));
          const rVal = Math.min(100, Math.max(1, Math.round(toNum(s.reps))));
          const st = normalizeSetType(s);
          if (st !== 'warmup' && rec.count > 0 && wVal > 0 && rVal > 0) {
            const rm = est1RM(wVal, rVal);
            const vol = wVal * rVal;
            let prType = '';
            if (rm > rec.bestRM + 0.05) prType = '1RM PR';
            else if (vol > rec.bestVol) prType = 'Hacim PR';
            if (prType) {
              const prev = prsByEx.get(ex.name);
              const isBetter =
                !prev ||
                (prType === '1RM PR' && prev.type !== '1RM PR') ||
                (prType === '1RM PR' && rm > prev.rm) ||
                (prType === 'Hacim PR' && prev.type === 'Hacim PR' && vol > prev.vol);
              if (isBetter) {
                prsByEx.set(ex.name, { exercise: ex.name, weight: wVal, reps: rVal, type: prType, rm, vol });
              }
            }
          }
          return {
            weight: wVal,
            reps: rVal,
            warmup: st === 'warmup',
            ...(st === 'drop' || st === 'failure' ? { setType: st } : {}),
            done: true,
          };
        });
      const rpeNum = Number(ex.rpe);
      return {
        name: ex.name,
        ...(Number.isFinite(rpeNum) && rpeNum >= 5 && rpeNum <= 10 ? { rpe: rpeNum } : {}),
        sets: doneSets,
      };
    })
    .filter((ex) => ex.sets.length > 0);

  const prsHit = Array.from(prsByEx.values()).map(({ exercise, weight, reps, type }) => ({ exercise, weight, reps, type }));

  if (completedExercises.length === 0) {
    showToast('En az 1 seti tamamla');
    return;
  }

  const rawDuration = Math.max(1, Math.round((Date.now() - state.active.startedAt) / 60000));
  const durationMin = Number.isFinite(Number(overrideDurationMin)) && Number(overrideDurationMin) >= 1
    ? Math.min(600, Math.round(Number(overrideDurationMin)))
    : rawDuration;

  const baseId = `${state.active.date}_${state.active.startTime.replace(':', '')}`;
  const existingIds = new Set((state.workouts || []).map((w) => w.id));
  let id = baseId;
  let suffix = 2;
  while (existingIds.has(id)) {
    id = `${baseId}_${suffix++}`;
  }

  const rawCardio = state.active.cardio || {};
  const swMin = getCardioStopwatchSec(rawCardio) >= 45 ? Math.max(1, Math.round(getCardioStopwatchSec(rawCardio) / 60)) : 0;
  const cm = computeCardioMetrics(rawCardio);
  let cDur = cm.durationMin || swMin;
  if (cDur <= 0 && applyEstimatedCardioDur && cm.estimatedDurationMin > 0) {
    cDur = cm.estimatedDurationMin;
  }
  const cDist = cm.distanceKm;
  const cElev = cm.elevationM;
  const cInc = toNum(rawCardio.inclinePct) || (cm.effectiveInclinePct > 0 ? cm.effectiveInclinePct : 0);
  const cSpd = toNum(rawCardio.speedKmh) || (cDur > 0 && cDist > 0 ? Math.round((cDist / (cDur / 60)) * 10) / 10 : 0);
  const cCal = Math.round(toNum(rawCardio.calories));
  const hasCardio = cDur > 0 || cDist > 0 || cElev > 0 || cInc > 0;
  const cardio = hasCardio
    ? {
        type: rawCardio.type || 'Eğimli Yürüyüş',
        durationMin: cDur,
        distanceKm: cDist,
        elevationM: cElev,
        ...(cInc > 0 ? { inclinePct: cInc } : {}),
        ...(cSpd > 0 ? { speedKmh: cSpd } : {}),
        ...(cCal > 0 ? { calories: cCal } : {}),
      }
    : null;

  const newWorkout = {
    id,
    date: state.active.date,
    startTime: state.active.startTime,
    durationMin,
    updatedAt: Date.now(),
    name: state.active.name.trim() || 'Antrenman',
    templateId: state.active.templateId,
    prs: prsHit.length,
    notes: state.active.notes.trim(),
    cardio,
    exercises: completedExercises,
  };

  state.workouts = [newWorkout, ...(state.workouts || []).filter((w) => w.id !== id)]
    .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
  saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);

  enqueuePendingSession(newWorkout);
  syncCatalogExerciseStats(completedExercises.map((e) => e.name));

  const nextRoutine = rotateNextRoutineIfMain(newWorkout.templateId);

  state.active = null;
  state.swapExIdx = null;
  state.editingNoteEx = null;
  state.atelierFocusExName = null;
  state.atelierFocusExUid = null;
  localStorage.removeItem(STORAGE_KEYS.ACTIVE);
  clearInterval(state.sessionInterval);
  stopRestTimer();

  switchTab('history');
  window.scrollTo(0, 0);
  refreshSyncIndicator();
  openWorkoutSummaryModal(newWorkout, prsHit);
  if (nextRoutine) {
    showToast(`Sıradaki seans → ${nextRoutine.name}`, 3200);
  }

  if (hasGitHubConfig()) {
    await pushPendingToGitHub(true);
  }
}

async function finishActiveWorkout() {
  if (!state.active) return;

  let doneCount = 0;
  let filledUncheckedCount = 0;
  let zeroWeightWorkCount = 0;
  let totalVol = 0;
  const usePairDb = state.config.pairDumbbellVolume !== false;
  for (const ex of state.active.exercises || []) {
    const info = getExerciseInfo(ex.name);
    const isBw = String(info?.equipment || '').toLowerCase() === 'bodyweight';
    const mult = getVolumeMultiplier(ex.name, info, usePairDb);
    for (const s of ex.sets || []) {
      const r = toNum(s.reps);
      const w = toNum(s.weight);
      if (s.done && r > 0) {
        doneCount++;
        if (!s.warmup) {
          totalVol += w * r * mult;
          if (!isBw && w <= 0) zeroWeightWorkCount++;
        }
      } else if (!s.done && r > 0 && w > 0) {
        filledUncheckedCount++;
      }
    }
  }

  if (doneCount === 0 && filledUncheckedCount === 0) {
    showToast('En az 1 seti tamamla');
    return;
  }

  const rawDuration = Math.max(1, Math.round((Date.now() - state.active.startedAt) / 60000));
  const isLongDuration = rawDuration > 240;
  const swSec = getCardioStopwatchSec(state.active.cardio);
  const cm = computeCardioMetrics(state.active.cardio);
  const missingCardioDur = cm.missingDuration && swSec < 45;

  const lines = [];
  if (doneCount > 0) {
    lines.push(`${doneCount} tamamlanan set · ${Math.round(totalVol).toLocaleString('tr-TR')} kg hacim kaydedilecek.`);
  }
  if (filledUncheckedCount > 0) {
    lines.push(`${filledUncheckedCount} setin ağırlığı girilmiş ama işaretlenmemiş — işaretlemeden bitirirsen bu setler kaydedilmez.`);
  }
  if (zeroWeightWorkCount > 0) {
    lines.push(`Uyarı: ${zeroWeightWorkCount} çalışma seti 0 kg olarak işaretlenmiş.`);
  }
  if (missingCardioDur) {
    lines.push(`Kardiyo mesafesi/tırmanışı girilmiş fakat süre boş (tahmini ~${cm.estimatedDurationMin} dk).`);
  }
  if (isLongDuration) {
    lines.push(`Sayaç ${rawDuration} dk görünüyor (açık kalmış olabilir). Kaydedilecek süreyi aşağıdan düzeltebilirsin.`);
  }

  const actions = [];
  if (filledUncheckedCount > 0) {
    actions.push({
      label: `İşaretleyip Bitir (${doneCount + filledUncheckedCount} set)`,
      variant: 'primary',
      onClick: (val) => commitFinishActiveWorkout({
        markUncheckedDone: true,
        overrideDurationMin: isLongDuration ? val : null,
        applyEstimatedCardioDur: missingCardioDur,
      }),
    });
  }
  if (doneCount > 0 && missingCardioDur) {
    actions.push({
      label: `Kardiyo Süresiyle (~${cm.estimatedDurationMin} dk) Bitir`,
      variant: filledUncheckedCount > 0 ? 'tinted' : 'primary',
      onClick: (val) => commitFinishActiveWorkout({
        markUncheckedDone: false,
        overrideDurationMin: isLongDuration ? val : null,
        applyEstimatedCardioDur: true,
      }),
    });
  }
  if (doneCount > 0) {
    actions.push({
      label: filledUncheckedCount > 0
        ? `Sadece İşaretlileri Kaydet (${doneCount} set)`
        : (missingCardioDur ? 'Kardiyo Süresiz (0 dk) Kaydet' : 'Antrenmanı Bitir & Kaydet'),
      variant: (filledUncheckedCount > 0 || missingCardioDur) ? 'tinted' : 'primary',
      onClick: (val) => commitFinishActiveWorkout({
        markUncheckedDone: false,
        overrideDurationMin: isLongDuration ? val : null,
        applyEstimatedCardioDur: false,
      }),
    });
  }
  actions.push({ label: 'Antrenmana Dön', variant: 'ghost', onClick: () => {} });

  openActionDialog({
    title: 'Antrenmanı Bitir',
    subtitle: state.active.name || 'Antrenman',
    message: lines.join('\n\n'),
    input: isLongDuration
      ? { label: 'Süre (dakika)', value: '60', inputmode: 'numeric', placeholder: '60' }
      : null,
    actions,
  });
}

function cancelActiveWorkout() {
  openActionDialog({
    title: 'Antrenmanı İptal Et',
    subtitle: state.active?.name || '',
    message: 'Antrenmanı kaydetmeden iptal etmek istiyor musun? Girilen setler silinecek.',
    actions: [
      {
        label: 'Evet, İptal Et',
        variant: 'danger',
        onClick: () => {
          state.active = null;
          state.swapExIdx = null;
          state.editingNoteEx = null;
          state.atelierFocusExName = null;
          state.atelierFocusExUid = null;
          localStorage.removeItem(STORAGE_KEYS.ACTIVE);
          clearInterval(state.sessionInterval);
          stopRestTimer();
          renderHeader();
          renderWorkoutTab();
          window.scrollTo(0, 0);
        },
      },
      { label: 'Vazgeç', variant: 'ghost', onClick: () => {} },
    ],
  });
}

function addExerciseToActive(exerciseName) {
  if (!state.active) return;
  const info = getExerciseInfo(exerciseName);
  const last = getLastPerformance(exerciseName);
  const baseW = last?.top?.weight ?? info.targetW1 ?? '';
  const baseR = last?.top?.reps ?? 10;
  const uid = makeExerciseUid();
  state.active.exercises.unshift({
    _uid: uid,
    name: exerciseName,
    targetReps: '10-12',
    collapsed: false,
    sets: [
      { weight: baseW, reps: baseR, warmup: false, done: false },
      { weight: baseW, reps: baseR, warmup: false, done: false },
      { weight: baseW, reps: baseR, warmup: false, done: false },
    ],
  });
  state.atelierFocusExName = exerciseName;
  state.atelierFocusExUid = uid;
  persistActive();
  closeModal('exerciseModal');
  renderWorkoutTab();
  window.scrollTo({ top: 0, behavior: getScrollBehavior() });
}

function replaceExerciseInActive(exIdx, newExerciseName) {
  if (!state.active || !Number.isInteger(exIdx) || !state.active.exercises[exIdx]) return;
  const oldEx = state.active.exercises[exIdx];
  const applyReplace = () => {
    if (!state.active || !state.active.exercises[exIdx]) return;
    const workCount = Math.max(1, oldEx.sets.filter((s) => !s.warmup).length || 3);
    const info = getExerciseInfo(newExerciseName);
    const last = getLastPerformance(newExerciseName);
    const baseW = last?.top?.weight ?? info.targetW1 ?? '';
    const baseR = last?.top?.reps ?? 10;

    const sets = Array.from({ length: workCount }, (_, i) => {
      const prev = last?.sets?.[i];
      return {
        weight: prev?.weight ?? baseW,
        reps: prev?.reps ?? baseR,
        warmup: false,
        done: false,
      };
    });

    const uid = oldEx._uid || makeExerciseUid();
    state.active.exercises[exIdx] = {
      _uid: uid,
      name: newExerciseName,
      targetReps: oldEx.targetReps || '10-12',
      collapsed: false,
      ...(oldEx.supersetId ? { supersetId: oldEx.supersetId } : {}),
      sets,
    };
    if (state.atelierFocusExUid === uid || state.atelierFocusExName === oldEx.name) {
      state.atelierFocusExName = newExerciseName;
      state.atelierFocusExUid = uid;
    }
    if (state.atelierFocusExName === oldEx.name) state.atelierFocusExName = newExerciseName;
    if (state.editingNoteEx === oldEx.name) state.editingNoteEx = null;
    state.swapExIdx = null;
    persistActive();
    closeModal('exerciseModal');
    renderWorkoutTab();
    showToast(`Değiştirildi → ${newExerciseName}`);
  };

  if (oldEx.sets.some((s) => s.done)) {
    openActionDialog({
      title: 'Hareketi Değiştir',
      subtitle: `${oldEx.name} → ${newExerciseName}`,
      message: `${oldEx.name} için tamamlanan setler var. ${newExerciseName} ile değiştirmek istiyor musun?`,
      actions: [
        { label: 'Değiştir', variant: 'danger', onClick: applyReplace },
        { label: 'Vazgeç', variant: 'ghost', onClick: () => {} },
      ],
    });
    return;
  }
  applyReplace();
}

function promoteExerciseToTop(exIdx) {
  const list = state.active?.exercises;
  if (!Array.isArray(list) || !list[exIdx]) return false;
  const target = list[exIdx];
  const groupIndices = target.supersetId
    ? list.map((e, i) => (e.supersetId === target.supersetId ? i : -1)).filter((i) => i >= 0)
    : [exIdx];
  if (groupIndices[0] === 0) return false;
  const idxSet = new Set(groupIndices);
  const moving = list.filter((_, i) => idxSet.has(i));
  const rest = list.filter((_, i) => !idxSet.has(i));
  state.active.exercises = [...moving, ...rest];
  return true;
}

function demoteCompletedExercise(exIdx) {
  const list = state.active?.exercises;
  if (!Array.isArray(list) || !list[exIdx]) return false;
  const target = list[exIdx];
  const groupIndices = target.supersetId
    ? list.map((e, i) => (e.supersetId === target.supersetId ? i : -1)).filter((i) => i >= 0)
    : [exIdx];
  const groupDone = groupIndices.every((i) => list[i].sets.length > 0 && list[i].sets.every((s) => s.done));
  if (!groupDone) return false;
  const idxSet = new Set(groupIndices);
  const moving = list.filter((_, i) => idxSet.has(i));
  const rest = list.filter((_, i) => !idxSet.has(i));
  state.active.exercises = [...rest, ...moving];
  return true;
}

// ---------------- TAB 1: ANTRENMAN ----------------

function getTemplateAnatomy(tpl) {
  const pSet = new Set();
  const sSet = new Set();
  let totalSets = 0;
  for (const te of tpl?.exercises || []) {
    totalSets += Number(te.sets || 3);
    const info = getExerciseInfo(te.name);
    for (const z of info.primary || []) pSet.add(z);
    for (const z of info.secondary || []) sSet.add(z);
  }
  const primary = Array.from(pSet);
  const secondary = Array.from(sSet).filter((z) => !pSet.has(z));
  const estMin = Math.max(25, Math.round(totalSets * 2.6));
  return { primary, secondary, totalSets, estMin };
}

function getTemplateMuscleDots(tpl) {
  const seen = [];
  for (const te of tpl?.exercises || []) {
    const m = getExerciseInfo(te.name).muscle;
    if (m && MUSCLE_COLORS[m] && !seen.includes(m)) seen.push(m);
    if (seen.length >= 3) break;
  }
  return seen.map((m) => `<span class="m-dot" style="background:${MUSCLE_COLORS[m]};" title="${esc(m)}"></span>`).join('');
}

function getTemplateLastDoneLabel(tpl) {
  const tplNames = new Set((tpl?.exercises || []).map((e) => e.name));
  if (!tplNames.size) return '';
  const match = (state.workouts || []).find((w) => {
    const overlap = (w.exercises || []).filter((e) => tplNames.has(e.name)).length;
    return overlap >= Math.min(2, tplNames.size);
  });
  if (!match?.date) return '';
  const [y, m, d] = match.date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((todayMid - dt) / 86400000);
  if (diffDays <= 0) return 'Bugün yapıldı';
  if (diffDays === 1) return 'Dün yapıldı';
  if (diffDays < 30) return `${diffDays} gün önce`;
  return fmtShortDate(match.date);
}

function renderWorkoutTab() {
  const el = document.getElementById('tab-workout');
  el?.classList.remove('is-entering');
  if (isApexUI()) {
    renderApexWorkoutTab(getStudioCtx());
    return;
  }
  if (isAtelierUI()) {
    renderAtelierWorkoutTab(getStudioCtx());
    return;
  }
  if (!state.active) {
    const templates = state.catalog?.templates || [];
    const weekDays = getCurrentWeekDays();
    const weekCount = weekDays.filter((d) => d.trained).length;
    const weeklyStreak = computeWeeklyStreak(state.workouts || [], 3);
    const tip = state.config.showTips !== false ? getActiveHomeTip() : null;
    const tipFav = tip ? isTipFav(tip.id) : false;

    if (templates.length === 0) {
      el.innerHTML = `
        <div class="featured-card">
          <div class="hero-eyebrow-pill">Başlangıç</div>
          <div class="hero-title">İlk Rutinini Oluştur</div>
          <div class="hero-ex-line" style="margin-bottom:16px;">Uygulama tamamen çevrimdışı çalışır. Kendi rutinini kurabilir veya serbest antrenmanla hemen başlayabilirsin.</div>
          <button class="btn btn-primary btn-block" id="btnCreateFirstRoutine" type="button">${ICONS.plus}<span>İlk Rutinini Oluştur</span></button>
        </div>
        <div class="grid-2" style="margin-bottom:10px;">
          <button class="btn btn-secondary" id="btnStartEmpty" type="button">Serbest Antrenman</button>
          <button class="btn btn-tinted" id="btnGoSync" type="button">GitHub Bağla</button>
        </div>
      `;
      el.querySelector('#btnCreateFirstRoutine')?.addEventListener('click', () => openRoutineModal('__new__'));
      el.querySelector('#btnGoSync')?.addEventListener('click', () => switchTab('settings'));
      el.querySelector('#btnStartEmpty')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
      return;
    }

    const featured = templates[0];
    const others = templates.slice(1);
    const featuredNames = featured.exercises.map((e) => e.name.replace(/\s*\([^)]*\)/g, '')).join(' · ');
    const heroMeta = getTemplateAnatomy(featured);

    el.innerHTML = `
      <div class="featured-card">
        <div class="hero-top">
          <div style="min-width:0;">
            <span class="hero-eyebrow-pill">${ICONS.target}<span>${esc(featured.tag || 'Sıradaki')}</span></span>
            <div class="hero-title">${esc(featured.name)}</div>
            <div class="hero-meta-row">
              <span class="hero-meta-item">${ICONS.clock}<span>${heroMeta.estMin} dk</span></span>
              <span class="hero-meta-item">${ICONS.layers}<span>${featured.exercises.length} hareket</span></span>
              <span class="hero-meta-item">${ICONS.bolt}<span>${heroMeta.totalSets} set</span></span>
            </div>
            <div class="hero-ex-line" title="${esc(featuredNames)}">${esc(featuredNames)}</div>
          </div>
          ${renderMiniMusclePreviewSVG(heroMeta.primary, heroMeta.secondary)}
        </div>
        <button class="btn btn-primary btn-block" data-start-template="${esc(featured.id)}" type="button">${ICONS.play}<span>Antrenmana Başla</span></button>
      </div>

      <button class="surface week-card is-clickable" id="btnOpenCalendar" type="button" aria-label="Antrenman takvimini aç">
        <span class="row-between">
          <span class="card-head-ico">${ICONS.calendar}<span>Bu Hafta</span></span>
          <span class="week-card-right">
            ${weeklyStreak >= 1 ? `<span class="streak-pill">${ICONS.flame}<span>${weeklyStreak} hafta</span></span>` : ''}
            <span class="cal-stat-pill" style="${weekCount >= 3 ? '' : 'background:var(--surface-2); color:var(--text-2);'}">${weekCount} / 3 seans</span>
            ${SVG_CHEV}
          </span>
        </span>
        <span class="week-grid">
          ${weekDays.map((d) => `
            <span class="week-day ${d.trained ? 'trained' : ''} ${d.isToday ? 'today' : ''}">
              <span class="week-day-lbl">${d.label}</span>
              <span class="week-ring">${d.trained ? SVG_CHECK : ''}</span>
            </span>
          `).join('')}
        </span>
      </button>

      ${tip ? `
        <div class="tip-ticker" id="homeTipStrip">
          <span class="tip-ticker-ico" aria-hidden="true">${ICONS.spark}</span>
          <button class="tip-ticker-viewport" id="btnOpenTipsModal" type="button" aria-label="Tüm püf noktalarını gör">
            <span class="tip-ticker-track">
              <span class="tip-ticker-item"><strong>${esc(tip.title)}</strong> — ${esc(tip.text)}</span>
              <span class="tip-ticker-sep" aria-hidden="true">·</span>
              <span class="tip-ticker-item" aria-hidden="true"><strong>${esc(tip.title)}</strong> — ${esc(tip.text)}</span>
              <span class="tip-ticker-sep" aria-hidden="true">·</span>
            </span>
          </button>
          <button class="tip-ticker-next" id="btnNextHomeTip" type="button" aria-label="Sonraki püf noktası">${ICONS.refresh}</button>
        </div>
      ` : ''}

      <div class="section-row">
        <div class="section-title" style="margin:0;">Rutinler</div>
        <button id="btnOpenRoutineManager" class="section-action-btn" type="button">${ICONS.edit}<span>Düzenle</span></button>
      </div>
      <div class="routine-grid">
        ${others.map((t) => {
          const lastLbl = getTemplateLastDoneLabel(t);
          return `
            <button class="routine-card" type="button" data-start-template="${esc(t.id)}">
              <div class="routine-top-row">
                <span class="routine-kicker">${esc(t.tag || 'Plan')}</span>
                <span class="routine-ico">${getRoutineIcon(t)}</span>
              </div>
              <div>
                <div class="routine-name">${esc(t.name)}</div>
                <div class="routine-meta">${t.exercises.length} hareket${lastLbl ? ` · ${esc(lastLbl)}` : ''}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <button class="btn btn-secondary btn-block" id="btnStartEmpty" type="button">${ICONS.plus}<span>Serbest Antrenman</span></button>
    `;

    el.querySelector('#btnOpenCalendar')?.addEventListener('click', () => {
      triggerHaptic('light');
      playTapPop();
      openCalendarModal();
    });
    el.querySelector('#btnOpenTipsModal')?.addEventListener('click', () => {
      triggerHaptic('light');
      openTipsModal(null, tip?.id ?? null);
    });
    el.querySelector('#btnNextHomeTip')?.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerHaptic('light');
      playTapPop();
      const next = pickRandomTip({ excludeId: state.activeTipId });
      if (next) state.activeTipId = next.id;
      renderWorkoutTab();
    });
    el.querySelector('#btnOpenRoutineManager')?.addEventListener('click', () => {
      triggerHaptic('light');
      openRoutineModal();
    });
    el.querySelectorAll('[data-start-template]').forEach((btn) => {
      btn.addEventListener('click', () => startWorkoutFromTemplate(btn.dataset.startTemplate));
    });
    el.querySelector('#btnStartEmpty')?.addEventListener('click', () => startWorkoutFromTemplate('__empty__'));
    return;
  }

  // Active workout (v28 Auto-Pin Active + Accordion + 1-Tap Select + New Cardio Fields)
  const elapsed = (Date.now() - state.active.startedAt) / 1000;
  const doneSets = calcSets(state.active);
  const totalWorkSets = (state.active.exercises || []).reduce(
    (sum, ex) => sum + (ex.sets || []).filter((s) => !s.warmup).length,
    0
  );
  const progressPct = totalWorkSets > 0 ? Math.min(100, Math.round((doneSets / totalWorkSets) * 100)) : 0;
  const doneVol = calcVolume(state.active);
  const cardioFmt = formatCardioSummary(state.active.cardio);
  const cardioSummary = state.activeCardioOpen ? (cardioFmt ? `${cardioFmt} · Kapat` : 'Kapat') : (cardioFmt || 'Ekle');
  const noteSummary = state.activeNoteOpen ? 'Kapat' : (state.active.notes?.trim() ? 'Düzenle' : 'Ekle');

  el.innerHTML = `
    <div class="live-strip-sticky">
      <div class="live-strip-grid">
        <div class="live-metric">
          <span class="live-lbl">Süre</span>
          <span id="liveDuration" class="live-val">${fmtDuration(elapsed)}</span>
        </div>
        <div class="live-metric">
          <span class="live-lbl">Hacim</span>
          <span id="liveVolume" class="live-val">${doneVol.toLocaleString('tr-TR')} kg</span>
        </div>
        <div class="live-metric">
          <span class="live-lbl">Set</span>
          <span class="live-val">${doneSets}${totalWorkSets ? `<span style="color:var(--text-3); font-size:12px;">/${totalWorkSets}</span>` : ''}</span>
        </div>
      </div>
      <div class="live-progress-track"><div class="live-progress-fill" style="width:${progressPct}%;"></div></div>
    </div>

    ${state.active.exercises.map((ex, exIdx) => {
      const workTotal = ex.sets.filter((s) => !s.warmup).length;
      const workDone = ex.sets.filter((s) => s.done && !s.warmup);
      const allDone = ex.sets.length > 0 && ex.sets.every((s) => s.done);
      const hasPR = ex.sets.some((s) => s.done && s.pr);
      const prevEx = exIdx > 0 ? state.active.exercises[exIdx - 1] : null;
      const nextEx = exIdx < state.active.exercises.length - 1 ? state.active.exercises[exIdx + 1] : null;
      const ssId = ex.supersetId || null;
      const ssLinkedPrev = Boolean(ssId && prevEx?.supersetId === ssId);
      const ssLinkedNext = Boolean(ssId && nextEx?.supersetId === ssId);
      const inSuperset = ssLinkedPrev || ssLinkedNext;
      const ssCls = `${inSuperset ? 'is-superset' : ''}${ssLinkedNext ? ' ss-top' : ''}${ssLinkedPrev ? ' ss-bottom' : ''}`;

      if (ex.collapsed) {
        const topW = workDone.reduce((m, s) => Math.max(m, toNum(s.weight)), 0);
        const dotCls = allDone ? '' : (workDone.length > 0 ? 'is-partial' : 'is-pending');
        const setLabel = allDone
          ? `${workDone.length} set${topW ? ` · ${topW} kg` : ''}`
          : `${workDone.length}/${workTotal} set${topW ? ` · ${topW} kg` : ''}`;
        return `
          <button class="ex-collapsed ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}" type="button" data-toggle-collapse="${exIdx}">
            <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
              <span class="ex-done-dot ${dotCls}">${allDone ? SVG_CHECK : ''}</span>
              ${inSuperset ? '<span class="ss-mini-badge">SS</span>' : ''}
              <span style="font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(ex.name)}</span>
              ${hasPR ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
            </div>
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
      const peakRec = getExercisePeakRecovery(ex, info, last);
      if (peakRec) metaBits.push(peakRec.label);

      const hasWarmup = ex.sets.some((s) => s.warmup);
      const hasAnyDone = ex.sets.some((s) => !s.warmup && s.done);
      const firstUndoneIdx = ex.sets.findIndex((x) => !x.done);
      let workNum = 0;
      const rows = ex.sets.map((s, setIdx) => {
        const st = normalizeSetType(s);
        if (st !== 'warmup' && st !== 'drop') workNum++;
        const badge = getSetBadgeDisplay(s, workNum, false);
        const prevSet = (st !== 'warmup' && st !== 'drop') ? last?.sets?.[workNum - 1] : null;
        const prevTxt = st === 'warmup' ? 'Isınma' : (badge.type === 'drop' ? 'Drop' : (prevSet ? `${prevSet.weight}×${prevSet.reps}` : '—'));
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
        <div class="ex-block ${ssCls} ${state.lastPRShimmEx === exIdx ? 'pr-shimmer-host' : ''}">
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
              <button class="icon-quiet-btn" type="button" data-toggle-collapse="${exIdx}" title="Kartı daralt" aria-label="Kartı daralt">${ICONS.arrowUp}</button>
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

          <div class="set-head">
            <span>Set</span>
            <span>Önceki</span>
            <span>KG</span>
            <span>Tekrar</span>
            <span></span>
            <span></span>
          </div>
          ${rows}

          ${renderExerciseRpeBarHTML(ex, exIdx)}

          <div class="ex-add-row">
            <button class="btn btn-tinted btn-sm" style="flex:1;" type="button" data-add-set="${exIdx}">+ Set</button>
            <button class="btn btn-tinted btn-sm" type="button" data-add-drop="${exIdx}" title="Ağırlığı ~%20 düşürerek Drop Set (D) ekle">+ Drop</button>
            <button class="btn btn-tinted btn-sm" type="button" data-add-warmup="${exIdx}" ${hasWarmup || hasAnyDone ? 'disabled' : ''} title="Çalışma ağırlığının %50 ve %75'inden ısınma seti ekle">+ Isınma</button>
            ${allDone ? `<button class="btn btn-sm btn-close-ex" type="button" data-toggle-collapse="${exIdx}">✓ Kapat</button>` : ''}
          </div>
        </div>
      `;
    }).join('')}

    <button id="btnOpenExPicker" class="btn btn-primary btn-block" style="margin-bottom:14px;" type="button">+ Hareket Ekle</button>

    <div class="inset-list">
      <button class="inset-row" id="btnToggleCardio" type="button" aria-expanded="${Boolean(state.activeCardioOpen)}">
        <span class="row-title">Kardiyo</span>
        <span class="row-right ${cardioFmt ? 'positive' : ''}">${esc(cardioSummary)} ${SVG_CHEV}</span>
      </button>
      ${state.activeCardioOpen ? renderActiveCardioExpandHTML(state.active.cardio) : ''}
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
  `;

  bindActiveWorkoutEvents(el);
}

function bindActiveWorkoutEvents(el) {
  el.querySelector('#activeNotes')?.addEventListener('input', (e) => {
    state.active.notes = e.target.value;
    persistActive();
  });
  el.querySelector('#btnCancelActive')?.addEventListener('click', cancelActiveWorkout);
  el.querySelector('#btnOpenExPicker')?.addEventListener('click', () => openExerciseModal(null));
  el.querySelector('#btnToggleCardio')?.addEventListener('click', () => {
    state.activeCardioOpen = !state.activeCardioOpen;
    renderWorkoutTab();
  });
  el.querySelector('#btnToggleNote')?.addEventListener('click', () => {
    state.activeNoteOpen = !state.activeNoteOpen;
    renderWorkoutTab();
  });

  const refreshCardioTelemetry = () => {
    const box = el.querySelector('#cardioLiveTelemetry');
    if (!box || !state.active?.cardio) return;
    box.innerHTML = renderCardioTelemetryBarHTML(state.active.cardio);
    box.querySelector('[data-apply-est-cardio-dur]')?.addEventListener('click', (ev) => {
      const est = Number(ev.currentTarget.dataset.applyEstCardioDur) || 0;
      if (!est || !state.active?.cardio) return;
      state.active.cardio.durationMin = est;
      persistActive();
      triggerHaptic('light');
      playTapPop();
      renderWorkoutTab();
      showToast(`Kardiyo süresi ${est} dk olarak uygulandı`);
    });
  };

  ['cDur:durationMin', 'cDist:distanceKm', 'cElev:elevationM'].forEach((pair) => {
    const [id, key] = pair.split(':');
    el.querySelector(`#${id}`)?.addEventListener('input', (e) => {
      state.active.cardio[key] = e.target.value;
      persistActive();
      refreshCardioTelemetry();
    });
  });

  el.querySelector('[data-apply-est-cardio-dur]')?.addEventListener('click', (ev) => {
    const est = Number(ev.currentTarget.dataset.applyEstCardioDur) || 0;
    if (!est || !state.active?.cardio) return;
    state.active.cardio.durationMin = est;
    persistActive();
    triggerHaptic('light');
    playTapPop();
    renderWorkoutTab();
    showToast(`Kardiyo süresi ${est} dk olarak uygulandı`);
  });

  el.querySelector('#btnCardioTimerToggle')?.addEventListener('click', () => {
    const c = state.active?.cardio;
    if (!c) return;
    triggerHaptic('light');
    playTapPop();
    if (Number(c.timerRunningAt) > 0) {
      c.timerAccSec = Math.round(getCardioStopwatchSec(c));
      c.timerRunningAt = 0;
      if (!toNum(c.durationMin) && c.timerAccSec >= 45) {
        c.durationMin = Math.max(1, Math.round(c.timerAccSec / 60));
      }
    } else {
      c.timerRunningAt = Date.now();
      ensureSessionTimer();
    }
    persistActive();
    renderWorkoutTab();
  });

  el.querySelector('#btnCardioTimerApply')?.addEventListener('click', () => {
    const c = state.active?.cardio;
    if (!c) return;
    const totalSec = getCardioStopwatchSec(c);
    const mins = Math.max(1, Math.round(totalSec / 60));
    if (Number(c.timerRunningAt) > 0) {
      c.timerAccSec = Math.round(totalSec);
      c.timerRunningAt = 0;
    }
    c.durationMin = mins;
    triggerHaptic('light');
    playTapPop();
    persistActive();
    renderWorkoutTab();
    showToast(`Kardiyo süresi: ${mins} dk`);
  });

  el.querySelector('#btnCardioTimerReset')?.addEventListener('click', () => {
    const c = state.active?.cardio;
    if (!c) return;
    c.timerRunningAt = 0;
    c.timerAccSec = 0;
    triggerHaptic('light');
    persistActive();
    renderWorkoutTab();
  });

  const cardioPhotoInput = el.querySelector('#cardioPhotoInput');
  el.querySelector('#btnScanCardioPhoto')?.addEventListener('click', () => {
    triggerHaptic('light');
    cardioPhotoInput?.click();
  });
  cardioPhotoInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !state.active?.cardio) return;
    state.cardioOcrBusy = true;
    renderWorkoutTab();
    try {
      const res = await extractCardioFromTreadmillPhoto(file, {
        workerUrl: PUSH_WORKER_URL,
        pushApiKey: state.config.pushApiKey,
        geminiApiKey: state.config.geminiApiKey,
      });
      if (!state.active?.cardio) return;
      if (res.durationMin > 0) state.active.cardio.durationMin = res.durationMin;
      if (res.distanceKm > 0) state.active.cardio.distanceKm = res.distanceKm;
      if (res.elevationM > 0) state.active.cardio.elevationM = res.elevationM;
      if (res.inclinePct > 0) state.active.cardio.inclinePct = res.inclinePct;
      if (res.speedKmh > 0) state.active.cardio.speedKmh = res.speedKmh;
      if (res.calories > 0) state.active.cardio.calories = res.calories;
      persistActive();
      triggerHaptic('success');
      playTapPop();
      showToast('Koşu bandı ekranı okundu');
    } catch (err) {
      showToast(err?.message || 'Ekran okunamadı', 4600);
    } finally {
      state.cardioOcrBusy = false;
      renderWorkoutTab();
    }
  });

  el.querySelectorAll('[data-open-progress]').forEach((btn) => {
    btn.addEventListener('click', () => openExerciseProgressModal(btn.dataset.openProgress));
  });

  el.querySelectorAll('[data-swap-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openExerciseModal(Number(btn.dataset.swapEx));
    });
  });

  el.querySelectorAll('[data-edit-ex-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.editExNote);
      const ex = state.active.exercises[idx];
      if (!ex) return;
      const noteKey = ex._uid || `${idx}:${ex.name}`;
      triggerHaptic('light');
      state.editingNoteEx = state.editingNoteEx === noteKey ? null : noteKey;
      renderWorkoutTab();
      if (state.editingNoteEx) {
        const inp = document.querySelector('#tab-workout .ex-note-input');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      }
    });
  });

  const commitExNote = (exName) => {
    const inp = document.querySelector('#tab-workout .ex-note-input');
    const targetName = exName || inp?.dataset?.exNoteInput || '';
    const val = inp ? inp.value.trim() : '';
    if (targetName) saveExerciseSetupNote(targetName, val);
    state.editingNoteEx = null;
    triggerHaptic('light');
    playTapPop();
    renderWorkoutTab();
    showToast(val ? 'Makine notu kaydedildi' : 'Makine notu temizlendi');
  };

  el.querySelectorAll('[data-save-ex-note]').forEach((btn) => {
    btn.addEventListener('click', () => commitExNote(btn.dataset.saveExNote));
  });

  const noteInputEl = el.querySelector('.ex-note-input');
  if (noteInputEl) {
    noteInputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitExNote(noteInputEl.dataset.exNoteInput);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        state.editingNoteEx = null;
        renderWorkoutTab();
      }
    });
  }

  el.querySelectorAll('[data-apply-coach]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [ei, w] = btn.dataset.applyCoach.split(':').map(Number);
      const ex = state.active.exercises[ei];
      if (!ex || !w) return;
      for (const s of ex.sets) {
        if (!s.done && !s.warmup && normalizeSetType(s) !== 'drop') s.weight = w;
      }
      const inFocus = isFocusCockpitUI() && state.atelierActiveView === 'focus';
      const moved = !inFocus && ex.sets.some((s) => !s.done) && promoteExerciseToTop(ei);
      triggerHaptic('light');
      playTapPop();
      persistActive();
      renderWorkoutTab();
      if (moved) window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      showToast(`${w} kg tüm çalışma setlerine uygulandı`);
    });
  });

  el.querySelectorAll('[data-set-rpe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.setRpe;
      const [eiStr, valStr] = key.split(':');
      const ei = Number(eiStr);
      const val = Number(valStr);
      const ex = state.active?.exercises?.[ei];
      if (!ex || !Number.isFinite(val)) return;
      const same = Number(ex.rpe) > 0 && Math.abs(Number(ex.rpe) - val) < 0.6;
      ex.rpe = same ? null : val;
      triggerHaptic('light');
      playTapPop();
      persistActive();
      rerenderWorkoutKeepFocus('data-set-rpe', key);
      if (ex.rpe) showToast(`${ex.name}: ${formatRpeBadge(ex.rpe)}`);
    });
  });

  el.querySelectorAll('[data-toggle-superset]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.toggleSuperset);
      const ex = state.active.exercises[idx];
      if (!ex) return;
      if (ex.supersetId) {
        const oldId = ex.supersetId;
        state.active.exercises.forEach((item) => {
          if (item.supersetId === oldId) delete item.supersetId;
        });
        showToast('Süper set ayrıldı');
      } else if (idx < state.active.exercises.length - 1) {
        const partner = state.active.exercises[idx + 1];
        if (partner.supersetId) {
          const oldPartnerId = partner.supersetId;
          state.active.exercises.forEach((item) => {
            if (item.supersetId === oldPartnerId) delete item.supersetId;
          });
        }
        const gid = `ss_${Date.now()}`;
        ex.supersetId = gid;
        partner.supersetId = gid;
        showToast('Süper set bağlandı');
      }
      triggerHaptic('light');
      playTapPop();
      persistActive();
      renderWorkoutTab();
    });
  });

  const rerenderWorkoutKeepFocus = (focusAttr, focusVal) => {
    renderWorkoutTab();
    if (focusAttr && focusVal != null) {
      const nextEl = document.querySelector(`#tab-workout [${focusAttr}="${CSS.escape(String(focusVal))}"]`);
      nextEl?.focus?.({ preventScroll: true });
    }
  };

  el.querySelectorAll('[data-add-warmup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.addWarmup);
      const ex = state.active.exercises[ei];
      if (!ex) return;
      if (ex.sets.some((s) => s.warmup)) {
        triggerHaptic('light');
        showToast('Bu harekette ısınma setleri zaten var');
        return;
      }
      if (ex.sets.some((s) => !s.warmup && s.done)) {
        triggerHaptic('light');
        showToast('Çalışma seti başladıktan sonra ısınma eklenmez');
        return;
      }
      const firstWork = ex.sets.find((s) => !s.warmup && toNum(s.weight) > 0);
      const baseW = toNum(firstWork?.weight) || 40;
      const round25 = (v) => Math.max(5, Math.round(v / 2.5) * 2.5);
      const warmups = baseW >= 25
        ? [
            { weight: round25(baseW * 0.5), reps: 10, warmup: true, done: false },
            { weight: round25(baseW * 0.75), reps: 5, warmup: true, done: false },
          ]
        : [{ weight: Math.max(2, Math.round(baseW * 0.6)), reps: 10, warmup: true, done: false }];
      ex.sets.unshift(...warmups);
      ex.collapsed = false;
      const inFocus = isFocusCockpitUI() && state.atelierActiveView === 'focus';
      const moved = !inFocus && promoteExerciseToTop(ei);
      triggerHaptic('light');
      playTapPop();
      persistActive();
      renderWorkoutTab();
      if (moved) window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      showToast(`${warmups.length} ısınma seti eklendi`);
    });
  });

  el.querySelectorAll('[data-toggle-collapse]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.toggleCollapse);
      const ex = state.active.exercises[ei];
      if (!ex) return;
      ex.collapsed = !ex.collapsed;
      let shouldScrollTop = false;
      if (ex.collapsed && ex.sets.length > 0 && ex.sets.every((x) => x.done)) {
        if (demoteCompletedExercise(ei)) shouldScrollTop = true;
      }
      triggerHaptic('light');
      persistActive();
      renderWorkoutTab();
      if (shouldScrollTop) window.scrollTo({ top: 0, behavior: getScrollBehavior() });
    });
  });

  el.querySelectorAll('[data-copy-prev]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [ei, si, w, r] = btn.dataset.copyPrev.split(':');
      if (!w && !r) return;
      const ex = state.active?.exercises?.[ei];
      const s = ex?.sets?.[si];
      if (!ex || !s) return;
      s.weight = toNum(w);
      s.reps = Math.round(toNum(r));
      s.pr = (s.done && !s.warmup) ? detectSetPR(ex.name, toNum(s.weight), toNum(s.reps), s) : '';
      persistActive();
      renderWorkoutTab();
    });
  });

  el.querySelectorAll('[data-set-field]').forEach((inp) => {
    // 1-tap full auto-select (iOS Safari compatible via type="text" + inputmode)
    let justFocused = false;
    const selectAllVal = () => {
      if (!inp.value) return;
      try {
        inp.select();
        inp.setSelectionRange(0, inp.value.length);
      } catch {}
    };
    inp.addEventListener('focus', () => {
      justFocused = true;
      selectAllVal();
      requestAnimationFrame(selectAllVal);
      setTimeout(selectAllVal, 25);
    });
    inp.addEventListener('mouseup', (e) => {
      if (justFocused) {
        e.preventDefault();
        justFocused = false;
        selectAllVal();
      }
    });
    inp.addEventListener('input', (e) => {
      const [ei, si, field] = inp.dataset.setField.split(':');
      const ex = state.active.exercises[ei];
      const s = ex.sets[si];
      let val = e.target.value;
      if (field === 'reps') {
        val = val.replace(/[^0-9]/g, '').slice(0, 3);
        if (val && Number(val) > 100) val = '100';
      } else {
        val = val.replace(/[^0-9.,]/g, '');
        const firstSep = val.search(/[.,]/);
        if (firstSep !== -1) {
          val = val.slice(0, firstSep + 1) + val.slice(firstSep + 1).replace(/[.,]/g, '');
        }
        const parsedW = Number(val.replace(',', '.'));
        if (Number.isFinite(parsedW) && parsedW > 500) val = '500';
      }
      if (val !== e.target.value) e.target.value = val;
      s[field] = val;
      s.pr = (s.done && !s.warmup) ? detectSetPR(ex.name, toNum(s.weight), toNum(s.reps), s) : '';
      const prevBtn = inp.closest('.set-row')?.querySelector('.prev-btn');
      if (prevBtn) {
        const pill = prevBtn.querySelector('.pr-pill');
        if (s.done && s.pr) {
          if (!pill) prevBtn.insertAdjacentHTML('beforeend', '<span class="pr-pill">PR</span>');
        } else if (pill) {
          pill.remove();
        }
      }
      persistActive();
      const volEl = document.getElementById('liveVolume');
      if (volEl) volEl.textContent = `${calcVolume(state.active).toLocaleString('tr-TR')} kg`;
    });
  });

  el.querySelectorAll('[data-toggle-warmup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.toggleWarmup;
      const [ei, si] = key.split(':').map(Number);
      const ex = state.active.exercises[ei];
      const s = ex.sets[si];
      if (!ex || !s) return;
      const nextType = cycleSetType(normalizeSetType(s));
      applySetTypeToSet(s, nextType);
      s.pr = (s.done && !s.warmup) ? detectSetPR(ex.name, toNum(s.weight), toNum(s.reps), s) : '';
      triggerHaptic('light');
      persistActive();
      rerenderWorkoutKeepFocus('data-toggle-warmup', key);
      const meta = SET_TYPE_META[nextType];
      if (meta) showToast(`Set tipi: ${meta.label}`, 1700);
    });
  });

  el.querySelectorAll('[data-toggle-done]').forEach((btn) => {
    btn.addEventListener('click', () => {
      unlockAudio();
      const key = btn.dataset.toggleDone;
      const [ei, si] = key.split(':').map(Number);
      const ex = state.active.exercises[ei];
      const s = ex.sets[si];
      if (!s.done && toNum(s.reps) <= 0) {
        triggerHaptic('light');
        showToast('Tekrar sayısını gir');
        return;
      }
      s.done = !s.done;
      let shouldScrollTop = false;
      let focusKey = key;
      let prTriggered = false;
      if (s.done) {
        if (!ex.firstDoneAt) ex.firstDoneAt = Date.now();
        s.pr = !s.warmup ? detectSetPR(ex.name, toNum(s.weight), toNum(s.reps), s) : '';
        if (s.pr) {
          prTriggered = true;
          playPRChime();
          triggerHaptic('success');
          triggerPRBurst();
          showToast(`Yeni ${s.pr} · ${ex.name}`);
        } else {
          playTapPop();
          triggerHaptic('light');
        }

        // Superset round awareness across 2+ linked exercises
        let supersetPartner = null;
        if (ex.supersetId) {
          const group = state.active.exercises.filter((item) => item.supersetId === ex.supersetId);
          if (group.length >= 2) {
            const myWorkDone = ex.sets.filter((x) => !x.warmup && x.done).length;
            const myIdxInGroup = group.indexOf(ex);
            for (let step = 1; step < group.length; step++) {
              const cand = group[(myIdxInGroup + step) % group.length];
              const candWorkDone = cand.sets.filter((x) => !x.warmup && x.done).length;
              if (cand.sets.some((x) => !x.done) && (candWorkDone < myWorkDone || s.warmup)) {
                supersetPartner = cand;
                break;
              }
            }
          }
        }

        const inFocus = isFocusCockpitUI() && state.atelierActiveView === 'focus';
        if (supersetPartner) {
          const jumpAction = inFocus
            ? {
                label: 'Geç →',
                onClick: () => {
                  state.atelierFocusExUid = supersetPartner._uid || null;
                  state.atelierFocusExName = supersetPartner.name;
                  supersetPartner.collapsed = false;
                  triggerHaptic('light');
                  renderWorkoutTab();
                },
              }
            : null;
          showToast(`Süper Set → ${supersetPartner.name}`, 4800, jumpAction);
        } else {
          const info = getExerciseInfo(ex.name);
          const nextUndoneSet = ex.sets.slice(si + 1).find((x) => !x.done);
          const nextSetIsDrop = Boolean(nextUndoneSet && normalizeSetType(nextUndoneSet) === 'drop');
          const smart = computeSmartRestSec({
            exerciseName: ex.name,
            info,
            setType: normalizeSetType(s),
            baseRestSec: Number(state.config.restSec) || 120,
            autoRest: state.config.autoRest !== false,
            nextSetIsDrop,
          });
          startRestTimer(smart.seconds, ex.name || '', smart.label);
        }
        // Kartı asla otomatik kapatma/geçme — kullanıcı isterse ek set ekleyip kendisi kapatsın
        if (!inFocus && promoteExerciseToTop(ei)) shouldScrollTop = true;
      } else {
        s.pr = '';
        if (!ex.sets.some((x) => x.done)) ex.firstDoneAt = null;
        ex.collapsed = false;
        const inFocus = isFocusCockpitUI() && state.atelierActiveView === 'focus';
        if (!inFocus && promoteExerciseToTop(ei)) shouldScrollTop = true;
        triggerHaptic('light');
      }
      const newEi = state.active.exercises.indexOf(ex);
      if (state.justCheckedSetTimer) {
        clearTimeout(state.justCheckedSetTimer);
        state.justCheckedSetTimer = null;
      }
      if (newEi >= 0) {
        focusKey = `${newEi}:${si}`;
        if (s.done) {
          const checkedKey = `${ex._uid || newEi}:${si}`;
          state.justCheckedSetKey = checkedKey;
          state.justCheckedSetTimer = setTimeout(() => {
            if (state.justCheckedSetKey === checkedKey) state.justCheckedSetKey = null;
            state.justCheckedSetTimer = null;
          }, 360);
        } else {
          state.justCheckedSetKey = null;
        }
        if (prTriggered) {
          state.lastPRShimmEx = newEi;
          setTimeout(() => { if (state.lastPRShimmEx === newEi) state.lastPRShimmEx = -1; }, 1300);
        }
      } else {
        state.justCheckedSetKey = null;
      }
      persistActive();
      rerenderWorkoutKeepFocus('data-toggle-done', focusKey);
      if (shouldScrollTop) window.scrollTo({ top: 0, behavior: getScrollBehavior() });
    });
  });

  el.querySelectorAll('[data-add-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.addSet);
      const sets = state.active.exercises[ei].sets;
      const lastWork = [...sets].reverse().find((s) => !s.warmup);
      const prev = lastWork || sets[sets.length - 1] || { weight: '', reps: 10 };
      sets.push({ weight: prev.weight, reps: prev.reps, warmup: false, done: false });
      state.active.exercises[ei].collapsed = false;
      const inFocus = isFocusCockpitUI() && state.atelierActiveView === 'focus';
      const moved = !inFocus && promoteExerciseToTop(ei);
      triggerHaptic('light');
      persistActive();
      renderWorkoutTab();
      if (moved) window.scrollTo({ top: 0, behavior: getScrollBehavior() });
    });
  });

  el.querySelectorAll('[data-add-drop]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ei = Number(btn.dataset.addDrop);
      const ex = state.active?.exercises?.[ei];
      if (!ex) return;
      const info = getExerciseInfo(ex.name);
      const isDb = /dumbbell|dumbell|dambıl/i.test(String(info?.equipment || ex.name));
      const step = isDb ? 2 : 2.5;
      const lastWork = [...ex.sets].reverse().find((s) => !s.warmup && toNum(s.weight) > 0);
      const prevW = toNum(lastWork?.weight);
      const dropW = prevW > step
        ? Math.max(step, Math.round(((prevW * 0.8) / step)) * step)
        : prevW;
      const finalDropW = dropW === prevW && prevW > step ? Math.max(step, prevW - step) : (dropW || '');
      const prevR = Math.max(8, Math.round(toNum(lastWork?.reps)) || 10);
      ex.sets.push({
        weight: finalDropW,
        reps: prevR,
        warmup: false,
        setType: 'drop',
        done: false,
      });
      ex.collapsed = false;
      const inFocus = isFocusCockpitUI() && state.atelierActiveView === 'focus';
      const moved = !inFocus && promoteExerciseToTop(ei);
      triggerHaptic('light');
      playTapPop();
      persistActive();
      renderWorkoutTab();
      if (moved) window.scrollTo({ top: 0, behavior: getScrollBehavior() });
      showToast(`Drop set eklendi${finalDropW ? ` (${finalDropW} kg)` : ''}`);
    });
  });

  const deleteSetAt = (ei, si) => {
    const ex = state.active?.exercises?.[ei];
    if (!ex || !ex.sets[si]) return;
    if (ex.sets.length <= 1) {
      triggerHaptic('light');
      showToast('En az 1 set kalmalı (hareketi üstteki × ile kaldır)');
      return;
    }
    const [removed] = ex.sets.splice(si, 1);
    const exUid = ex._uid || null;
    const exName = ex.name;
    triggerHaptic('light');
    persistActive();
    renderWorkoutTab();
    showToast('Set kaldırıldı', 6000, {
      label: 'Geri Al',
      onClick: () => {
        const targetEx = (exUid && state.active?.exercises?.find((e) => e._uid === exUid))
          || state.active?.exercises?.find((e) => e.name === exName);
        if (!targetEx) return;
        const insertAt = Math.min(si, targetEx.sets.length);
        targetEx.sets.splice(insertAt, 0, removed);
        targetEx.collapsed = false;
        triggerHaptic('light');
        persistActive();
        renderWorkoutTab();
      },
    });
  };

  el.querySelectorAll('[data-del-set-row]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const [ei, si] = btn.dataset.delSetRow.split(':').map(Number);
      deleteSetAt(ei, si);
    });
  });

  let openSwipedWrap = null;
  const closeOpenSwipe = () => {
    if (openSwipedWrap) {
      const r = openSwipedWrap.querySelector('.set-row');
      if (r) r.style.transform = '';
      openSwipedWrap.classList.remove('is-open', 'is-swiping');
      openSwipedWrap = null;
    }
  };

  if (document._kadansSwipeCloseAbort) document._kadansSwipeCloseAbort.abort();
  document._kadansSwipeCloseAbort = new AbortController();
  document.addEventListener('click', (e) => {
    if (!openSwipedWrap) return;
    if (!openSwipedWrap.isConnected) {
      openSwipedWrap = null;
      return;
    }
    if (!openSwipedWrap.contains(e.target)) {
      closeOpenSwipe();
    }
  }, { signal: document._kadansSwipeCloseAbort.signal });

  el.querySelectorAll('[data-swipe-set]').forEach((wrap) => {
    const row = wrap.querySelector('.set-row');
    if (!row) return;
    const [ei, si] = wrap.dataset.swipeSet.split(':').map(Number);
    let startX = 0;
    let startY = 0;
    let curX = 0;
    let baseOffset = 0;
    let swiping = false;
    let lockedVertical = false;

    row.addEventListener('click', (e) => {
      if (wrap.classList.contains('is-open')) {
        e.preventDefault();
        e.stopPropagation();
        closeOpenSwipe();
      }
    }, true);

    row.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest('input')) return;
      if (openSwipedWrap && openSwipedWrap !== wrap) closeOpenSwipe();
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
      baseOffset = openSwipedWrap === wrap ? -78 : 0;
      curX = baseOffset;
      swiping = false;
      lockedVertical = false;
    }, { passive: true });

    row.addEventListener('touchmove', (e) => {
      if (lockedVertical || e.touches.length !== 1) return;
      const dx = e.touches[0].clientX - startX;
      const dy = e.touches[0].clientY - startY;
      if (!swiping) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) {
          lockedVertical = true;
          return;
        }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          swiping = true;
          row.classList.add('swiping');
          wrap.classList.add('is-swiping');
        } else {
          return;
        }
      }
      if (e.cancelable) e.preventDefault();
      curX = Math.max(-160, Math.min(0, baseOffset + dx));
      row.style.transform = `translate3d(${curX}px, 0, 0)`;
    }, { passive: false });

    const endSwipe = () => {
      if (!swiping) return;
      row.classList.remove('swiping');
      wrap.classList.remove('is-swiping');
      if (curX <= -132) {
        openSwipedWrap = null;
        wrap.classList.remove('is-open');
        deleteSetAt(ei, si);
      } else if (curX <= -40) {
        row.style.transform = 'translate3d(-78px, 0, 0)';
        wrap.classList.add('is-open');
        openSwipedWrap = wrap;
      } else {
        row.style.transform = '';
        wrap.classList.remove('is-open');
        if (openSwipedWrap === wrap) openSwipedWrap = null;
      }
      swiping = false;
    };

    row.addEventListener('touchend', endSwipe, { passive: true });
    row.addEventListener('touchcancel', endSwipe, { passive: true });
  });

  el.querySelectorAll('[data-remove-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.removeEx);
      const ex = state.active.exercises[idx];
      if (!ex) return;
      const doRemove = () => {
        const curIdx = state.active?.exercises?.indexOf(ex);
        if (curIdx == null || curIdx < 0) return;
        const removedEx = structuredClone ? structuredClone(ex) : JSON.parse(JSON.stringify(ex));
        const hadSupersetPartners = [];
        if (ex.supersetId) {
          const sid = ex.supersetId;
          state.active.exercises.forEach((item) => {
            if (item !== ex && item.supersetId === sid) {
              hadSupersetPartners.push(item._uid || item.name);
              delete item.supersetId;
            }
          });
        }
        state.active.exercises.splice(curIdx, 1);
        // Focus neighbor exercise instead of jumping to index 0
        const neighbor = state.active.exercises[Math.min(curIdx, state.active.exercises.length - 1)] || null;
        state.atelierFocusExUid = neighbor?._uid || null;
        state.atelierFocusExName = neighbor?.name || null;
        triggerHaptic('light');
        persistActive();
        renderWorkoutTab();
        showToast(`${removedEx.name} kaldırıldı`, 6000, {
          label: 'Geri Al',
          onClick: () => {
            if (!state.active) return;
            const insertAt = Math.min(curIdx, state.active.exercises.length);
            state.active.exercises.splice(insertAt, 0, removedEx);
            if (removedEx.supersetId && hadSupersetPartners.length) {
              state.active.exercises.forEach((item) => {
                if (hadSupersetPartners.includes(item._uid || item.name)) {
                  item.supersetId = removedEx.supersetId;
                }
              });
            }
            state.atelierFocusExUid = removedEx._uid || null;
            state.atelierFocusExName = removedEx.name;
            triggerHaptic('light');
            persistActive();
            renderWorkoutTab();
          },
        });
      };
      if (ex.sets?.some((s) => s.done)) {
        openActionDialog({
          title: 'Hareketi Kaldır',
          subtitle: ex.name,
          message: `${ex.name} hareketini ve tamamlanan setlerini kaldırmak istiyor musun?`,
          actions: [
            { label: 'Kaldır', variant: 'danger', onClick: doRemove },
            { label: 'Vazgeç', variant: 'ghost', onClick: () => {} },
          ],
        });
        return;
      }
      doRemove();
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
  return sorted.map(([ym, count], i) => ({
    label: TR_MONTHS[Number(ym.slice(5, 7)) - 1] || ym.slice(5, 7),
    count,
    px: Math.max(6, Math.round((count / max) * 52)),
    latest: i === sorted.length - 1,
  }));
}

function workoutToText(w) {
  const lines = [`${w.name} (${w.date} · ${w.durationMin} dk)`, `Toplam: ${calcSets(w)} set · ${calcVolume(w).toLocaleString('tr-TR')} kg`, ''];
  for (const ex of w.exercises || []) {
    const rpeTxt = formatRpeBadge(ex.rpe);
    lines.push(`${ex.name}${rpeTxt ? ` [${rpeTxt}]` : ''}`);
    let wIdx = 0;
    (ex.sets || []).forEach((s) => {
      const st = normalizeSetType(s);
      if (st !== 'warmup') wIdx++;
      const tag = st === 'warmup' ? 'W' : (st === 'drop' ? `${wIdx} [Drop]` : (st === 'failure' ? `${wIdx} [Tükeniş]` : String(wIdx)));
      lines.push(`  ${tag}: ${s.weight} kg × ${s.reps}${st === 'warmup' ? '' : ` (1RM ${est1RM(s.weight, s.reps)})`}`);
    });
  }
  const cTxt = formatCardioSummary(w.cardio);
  if (cTxt) lines.push('', `Kardiyo: ${cTxt}`);
  if (w.notes) lines.push('', `Not: ${w.notes}`);
  return lines.join('\n');
}

function recomputeSessionPrCount(targetWorkout) {
  if (!targetWorkout || !Array.isArray(targetWorkout.exercises)) return 0;
  const older = (state.workouts || []).filter(
    (ow) => ow && ow.id !== targetWorkout.id && String(ow.id || '').localeCompare(String(targetWorkout.id || '')) < 0
  );
  let prExCount = 0;
  for (const ex of targetWorkout.exercises) {
    let oldCount = 0;
    let oldBestRM = 0;
    let oldBestVol = 0;
    for (const ow of older) {
      const found = (ow.exercises || []).find((e) => e.name === ex.name);
      if (!found?.sets?.length) continue;
      const work = found.sets.filter((s) => !s.warmup && s.done !== false && toNum(s.reps) > 0);
      if (!work.length) continue;
      oldCount++;
      for (const s of work) {
        const sw = toNum(s.weight);
        const sr = toNum(s.reps);
        oldBestRM = Math.max(oldBestRM, est1RM(sw, sr));
        oldBestVol = Math.max(oldBestVol, sw * sr);
      }
    }
    if (oldCount === 0) continue;
    const hit = (ex.sets || []).some((s) => {
      if (s.warmup || s.done === false) return false;
      const w = toNum(s.weight);
      const r = toNum(s.reps);
      if (w <= 0 || r <= 0) return false;
      return est1RM(w, r) > oldBestRM + 0.05 || w * r > oldBestVol;
    });
    if (hit) prExCount++;
  }
  return prExCount;
}

function buildSessionDraft(w) {
  const clone = structuredClone ? structuredClone(w) : JSON.parse(JSON.stringify(w));
  clone.name = String(clone.name || 'Antrenman');
  clone.durationMin = Number(clone.durationMin) || 0;
  clone.notes = String(clone.notes || '');
  const c = clone.cardio && typeof clone.cardio === 'object' ? clone.cardio : {};
  clone.cardio = {
    type: c.type || 'Eğimli Yürüyüş',
    durationMin: c.durationMin ?? '',
    distanceKm: c.distanceKm ?? '',
    elevationM: c.elevationM ?? '',
    ...(c.inclinePct ? { inclinePct: c.inclinePct } : {}),
    ...(c.speedKmh ? { speedKmh: c.speedKmh } : {}),
    ...(c.calories ? { calories: c.calories } : {}),
  };
  clone.exercises = (Array.isArray(clone.exercises) ? clone.exercises : []).map((ex) => ({
    name: ex.name,
    rpe: Number.isFinite(Number(ex.rpe)) && Number(ex.rpe) > 0 ? Number(ex.rpe) : null,
    sets: (Array.isArray(ex.sets) && ex.sets.length ? ex.sets : [{ weight: 0, reps: 10, warmup: false, done: true }]).map((s) => {
      const st = normalizeSetType(s);
      return {
        weight: s.weight ?? 0,
        reps: s.reps ?? 10,
        warmup: st === 'warmup',
        ...(st === 'drop' || st === 'failure' ? { setType: st } : {}),
        done: true,
      };
    }),
  }));
  return clone;
}

function renderSessionModalContent(workoutId) {
  const w = (state.workouts || []).find((x) => x.id === workoutId);
  if (!w) return;
  document.getElementById('sessionModalTitle').textContent = w.name;
  document.getElementById('sessionModalSub').textContent = `${fmtShortDate(w.date)} · ${Number(w.durationMin) || 0} dk · ${calcSets(w)} set · ${calcVolume(w).toLocaleString('tr-TR')} kg`;

  const body = document.getElementById('sessionModalBody');

  // ---------------- FULL EDIT MODE ----------------
  if (state.sessionEditOpen) {
    if (!state.sessionFullDraft || state.sessionFullDraft.id !== workoutId) {
      state.sessionFullDraft = buildSessionDraft(w);
    }
    const draft = state.sessionFullDraft;
    const availExercises = getAvailableExercises();

    body.innerHTML = `
      <div class="session-full-editor">
        <div class="grid-2" style="margin-bottom:10px;">
          <div class="field" style="margin:0;">
            <label for="editSessName">Seans Adı</label>
            <input id="editSessName" class="field-input" type="text" maxlength="90" value="${esc(draft.name)}" />
          </div>
          <div class="field" style="margin:0;">
            <label for="editSessDur">Süre (dk)</label>
            <input id="editSessDur" class="field-input mono" type="text" inputmode="numeric" placeholder="60" value="${esc(draft.durationMin || '')}" />
          </div>
        </div>

        ${draft.exercises.map((ex, ei) => {
          let workNum = 0;
          const curRpe = Number(ex.rpe) || 0;
          return `
            <div class="session-ex-card is-editing">
              <div class="session-ex-top" style="margin-bottom:8px; align-items:center;">
                <span class="session-ex-name">${esc(ex.name)}</span>
                <button class="icon-quiet-btn" type="button" data-sedit-del-ex="${ei}" title="Hareketi kaldır" aria-label="${esc(ex.name)} kaldır">${SVG_X}</button>
              </div>
              <div class="sedit-set-head mono">
                <span>Tip</span>
                <span>KG</span>
                <span>Tekrar</span>
                <span></span>
              </div>
              ${ex.sets.map((s, si) => {
                if (!s.warmup) workNum++;
                const badge = getSetBadgeDisplay(s, workNum, false);
                return `
                  <div class="sedit-set-row">
                    <button class="set-idx ${badge.cls}" type="button" data-sedit-type="${ei}:${si}" title="Dokunarak değiştir (Normal / W / D / F)">${badge.code}</button>
                    <input class="set-input" type="text" inputmode="decimal" value="${esc(s.weight ?? '')}" data-sedit-field="${ei}:${si}:weight" aria-label="Set ağırlık" />
                    <input class="set-input" type="text" inputmode="numeric" value="${esc(s.reps ?? '')}" data-sedit-field="${ei}:${si}:reps" aria-label="Set tekrar" />
                    <button class="set-del-btn" type="button" data-sedit-del-set="${ei}:${si}" aria-label="Seti sil">${SVG_X}</button>
                  </div>
                `;
              }).join('')}
              <div class="row-between" style="margin-top:8px; gap:6px; flex-wrap:wrap;">
                <button class="btn btn-tinted btn-xs" type="button" data-sedit-add-set="${ei}">+ Set Ekle</button>
                <div class="ex-rpe-pills">
                  ${RPE_CHOICES.map((ch) => {
                    const active = curRpe > 0 && Math.abs(curRpe - ch.value) < 0.6;
                    return `<button class="ex-rpe-pill is-${ch.key} ${active ? 'active' : ''}" type="button" data-sedit-rpe="${ei}:${ch.value}">${esc(ch.label)}<span>${ch.value === 9.5 ? '9+' : ch.value}</span></button>`;
                  }).join('')}
                </div>
              </div>
            </div>
          `;
        }).join('')}

        <div class="sedit-add-ex-row">
          <select id="seditNewExSelect" class="field-input" aria-label="Seansa yeni hareket ekle">
            <option value="">+ Hareket seç ve seansa ekle…</option>
            ${availExercises.map((e) => `<option value="${esc(e.name)}">${esc(e.name)} (${esc(e.muscle || 'Genel')})</option>`).join('')}
          </select>
        </div>

        <div class="session-ex-card" style="margin-top:10px;">
          <div class="session-ex-name" style="margin-bottom:8px;">Kardiyo &amp; Not</div>
          <div class="grid-3" style="margin-bottom:8px;">
            <div class="field" style="margin:0;"><label for="editCardioDur">Süre (dk)</label><input id="editCardioDur" class="field-input mono" type="text" inputmode="decimal" placeholder="15" value="${esc(draft.cardio?.durationMin || '')}" /></div>
            <div class="field" style="margin:0;"><label for="editCardioDist">Mesafe (km)</label><input id="editCardioDist" class="field-input mono" type="text" inputmode="decimal" placeholder="1.10" value="${esc(draft.cardio?.distanceKm || '')}" /></div>
            <div class="field" style="margin:0;"><label for="editCardioElev">Tırmanış (m)</label><input id="editCardioElev" class="field-input mono" type="text" inputmode="numeric" placeholder="85" value="${esc(draft.cardio?.elevationM || '')}" /></div>
          </div>
          <div class="grid-3" style="margin-bottom:8px;">
            <div class="field" style="margin:0;"><label for="editCardioInc">Eğim (%)</label><input id="editCardioInc" class="field-input mono" type="text" inputmode="decimal" placeholder="9.0" value="${esc(draft.cardio?.inclinePct || '')}" /></div>
            <div class="field" style="margin:0;"><label for="editCardioSpd">Hız (km/sa)</label><input id="editCardioSpd" class="field-input mono" type="text" inputmode="decimal" placeholder="4.5" value="${esc(draft.cardio?.speedKmh || '')}" /></div>
            <div class="field" style="margin:0;"><label for="editCardioCal">Kalori</label><input id="editCardioCal" class="field-input mono" type="text" inputmode="numeric" placeholder="120" value="${esc(draft.cardio?.calories || '')}" /></div>
          </div>
          <div class="field" style="margin:0;"><label for="editSessionNote">Seans Notu</label><input id="editSessionNote" class="field-input" type="text" maxlength="300" placeholder="Opsiyonel not..." value="${esc(draft.notes || '')}" /></div>
        </div>

        <div class="grid-2" style="margin-top:10px;">
          <button id="btnCancelSessionEdit" class="btn btn-tinted" type="button">Vazgeç</button>
          <button id="btnSaveSessionEdit" class="btn btn-primary" type="button">Değişiklikleri Kaydet</button>
        </div>
      </div>
    `;

    body.querySelector('#editSessName')?.addEventListener('input', (e) => { draft.name = e.target.value; });
    body.querySelector('#editSessDur')?.addEventListener('input', (e) => { draft.durationMin = e.target.value; });
    body.querySelector('#editCardioDur')?.addEventListener('input', (e) => { draft.cardio.durationMin = e.target.value; });
    body.querySelector('#editCardioDist')?.addEventListener('input', (e) => { draft.cardio.distanceKm = e.target.value; });
    body.querySelector('#editCardioElev')?.addEventListener('input', (e) => { draft.cardio.elevationM = e.target.value; });
    body.querySelector('#editCardioInc')?.addEventListener('input', (e) => { draft.cardio.inclinePct = e.target.value; });
    body.querySelector('#editCardioSpd')?.addEventListener('input', (e) => { draft.cardio.speedKmh = e.target.value; });
    body.querySelector('#editCardioCal')?.addEventListener('input', (e) => { draft.cardio.calories = e.target.value; });
    body.querySelector('#editSessionNote')?.addEventListener('input', (e) => { draft.notes = e.target.value; });

    body.querySelectorAll('[data-sedit-field]').forEach((inp) => {
      inp.addEventListener('input', (e) => {
        const [ei, si, field] = inp.dataset.seditField.split(':');
        const targetSet = draft.exercises[Number(ei)]?.sets?.[Number(si)];
        if (targetSet) targetSet[field] = e.target.value;
      });
    });

    body.querySelectorAll('[data-sedit-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ei, si] = btn.dataset.seditType.split(':').map(Number);
        const s = draft.exercises[ei]?.sets?.[si];
        if (!s) return;
        applySetTypeToSet(s, cycleSetType(normalizeSetType(s)));
        triggerHaptic('light');
        renderSessionModalContent(workoutId);
      });
    });

    body.querySelectorAll('[data-sedit-add-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ei = Number(btn.dataset.seditAddSet);
        const ex = draft.exercises[ei];
        if (!ex) return;
        const prev = ex.sets[ex.sets.length - 1] || { weight: 20, reps: 10 };
        ex.sets.push({ weight: prev.weight, reps: prev.reps, warmup: false, done: true });
        triggerHaptic('light');
        renderSessionModalContent(workoutId);
      });
    });

    body.querySelectorAll('[data-sedit-del-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ei, si] = btn.dataset.seditDelSet.split(':').map(Number);
        const ex = draft.exercises[ei];
        if (!ex) return;
        if (ex.sets.length <= 1) {
          showToast('En az 1 set kalmalı (hareketi üstteki × ile kaldır)');
          return;
        }
        ex.sets.splice(si, 1);
        triggerHaptic('light');
        renderSessionModalContent(workoutId);
      });
    });

    body.querySelectorAll('[data-sedit-del-ex]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ei = Number(btn.dataset.seditDelEx);
        if (draft.exercises.length <= 1) {
          showToast('Seansta en az 1 hareket kalmalı');
          return;
        }
        draft.exercises.splice(ei, 1);
        triggerHaptic('light');
        renderSessionModalContent(workoutId);
      });
    });

    body.querySelectorAll('[data-sedit-rpe]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [eiStr, valStr] = btn.dataset.seditRpe.split(':');
        const ex = draft.exercises[Number(eiStr)];
        const val = Number(valStr);
        if (!ex) return;
        const same = Number(ex.rpe) > 0 && Math.abs(Number(ex.rpe) - val) < 0.6;
        ex.rpe = same ? null : val;
        triggerHaptic('light');
        renderSessionModalContent(workoutId);
      });
    });

    body.querySelector('#seditNewExSelect')?.addEventListener('change', (e) => {
      const name = e.target.value;
      if (!name) return;
      const last = getLastPerformance(name);
      const info = getExerciseInfo(name);
      const wDef = last?.top?.weight ?? info.targetW1 ?? 20;
      const rDef = last?.top?.reps ?? 10;
      draft.exercises.push({
        name,
        rpe: null,
        sets: [
          { weight: wDef, reps: rDef, warmup: false, done: true },
          { weight: wDef, reps: rDef, warmup: false, done: true },
          { weight: wDef, reps: rDef, warmup: false, done: true },
        ],
      });
      triggerHaptic('light');
      renderSessionModalContent(workoutId);
    });

    body.querySelector('#btnCancelSessionEdit')?.addEventListener('click', () => {
      state.sessionEditOpen = false;
      state.sessionFullDraft = null;
      triggerHaptic('light');
      renderSessionModalContent(workoutId);
    });

    body.querySelector('#btnSaveSessionEdit')?.addEventListener('click', () => {
      const target = (state.workouts || []).find((x) => x.id === workoutId);
      if (!target) {
        showToast('Seans bulunamadı');
        closeModal('sessionModal');
        return;
      }
      const prevSnapshot = structuredClone ? structuredClone(target) : JSON.parse(JSON.stringify(target));

      const cleanedExercises = draft.exercises
        .map((ex) => {
          const cleanSets = (ex.sets || [])
            .map((s) => {
              const st = normalizeSetType(s);
              return {
                weight: Math.min(500, Math.max(0, toNum(s.weight))),
                reps: Math.min(100, Math.max(0, Math.round(toNum(s.reps)))),
                warmup: st === 'warmup',
                ...(st === 'drop' || st === 'failure' ? { setType: st } : {}),
                done: true,
              };
            })
            .filter((s) => s.reps > 0);
          const rpeNum = Number(ex.rpe);
          return {
            name: ex.name,
            ...(Number.isFinite(rpeNum) && rpeNum >= 5 && rpeNum <= 10 ? { rpe: rpeNum } : {}),
            sets: cleanSets,
          };
        })
        .filter((ex) => ex.sets.length > 0);

      if (!cleanedExercises.length) {
        showToast('En az 1 geçerli set olmalı');
        return;
      }

      const dur = Math.max(0, toNum(draft.cardio?.durationMin));
      const dist = Math.max(0, toNum(draft.cardio?.distanceKm));
      const elev = Math.max(0, toNum(draft.cardio?.elevationM));
      const rawInc = Math.max(0, toNum(draft.cardio?.inclinePct));
      const rawSpd = Math.max(0, toNum(draft.cardio?.speedKmh));
      const rawCal = Math.max(0, Math.round(toNum(draft.cardio?.calories)));
      const prevCardio = target.cardio && typeof target.cardio === 'object' ? target.cardio : {};
      const cm = computeCardioMetrics({ durationMin: dur, distanceKm: dist, elevationM: elev });
      const finalInc = rawInc > 0 ? rawInc : (cm.effectiveInclinePct > 0 ? cm.effectiveInclinePct : 0);
      const finalSpd = rawSpd > 0 ? rawSpd : (cm.avgSpeedKmh > 0 ? cm.avgSpeedKmh : 0);
      const hasC = dur > 0 || dist > 0 || elev > 0 || finalInc > 0 || finalSpd > 0 || rawCal > 0;

      const affectedExNames = [
        ...(prevSnapshot.exercises || []).map((e) => e.name),
        ...cleanedExercises.map((e) => e.name),
      ];

      target.name = String(draft.name || '').trim() || target.name || 'Antrenman';
      target.durationMin = Math.min(600, Math.max(1, Math.round(toNum(draft.durationMin) || target.durationMin || 45)));
      target.exercises = cleanedExercises;
      target.cardio = hasC
        ? {
            type: prevCardio.type || 'Eğimli Yürüyüş',
            durationMin: dur,
            distanceKm: dist,
            elevationM: elev,
            ...(finalInc > 0 ? { inclinePct: finalInc } : {}),
            ...(finalSpd > 0 ? { speedKmh: finalSpd } : {}),
            ...(rawCal > 0 ? { calories: rawCal } : {}),
          }
        : null;
      target.notes = String(draft.notes || '').trim();
      target.prs = recomputeSessionPrCount(target);
      target.updatedAt = Date.now();

      delete state.sessionCoachCache[workoutId];
      saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
      enqueuePendingSession(target);
      syncCatalogExerciseStats(affectedExNames);
      refreshSyncIndicator();
      state.sessionEditOpen = false;
      state.sessionFullDraft = null;
      triggerHaptic('success');
      playTapPop();
      renderAll();
      renderSessionModalContent(workoutId);
      showToast('Seans güncellendi', 6500, {
        label: 'Geri Al',
        onClick: () => {
          const idx = (state.workouts || []).findIndex((x) => x.id === workoutId);
          if (idx >= 0) {
            prevSnapshot.updatedAt = Date.now();
            state.workouts[idx] = prevSnapshot;
            saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
            enqueuePendingSession(prevSnapshot);
            syncCatalogExerciseStats(affectedExNames);
            refreshSyncIndicator();
            renderAll();
            if (!document.getElementById('sessionModal')?.classList.contains('hidden')) {
              renderSessionModalContent(workoutId);
            }
            showToast('Önceki seans verisi geri yüklendi');
            if (hasGitHubConfig()) scheduleDebouncedPush(1500);
          }
        },
      });
      if (hasGitHubConfig()) scheduleDebouncedPush(1500);
    });
    return;
  }

  // ---------------- VIEW MODE ----------------
  const cardioTxt = formatCardioSummary(w.cardio);
  const cachedCoach = state.sessionCoachCache[workoutId] || null;

  body.innerHTML = `
    <div class="row-between" style="margin-bottom:4px;">
      <span class="caption mono">${w.prs > 0 ? `${w.prs} PR · ` : ''}${w.exercises?.length || 0} hareket</span>
      <button class="btn btn-tinted btn-xs" id="btnToggleSessionEdit" type="button">${ICONS.edit}<span>Seansı Düzenle</span></button>
    </div>

    ${(w.exercises || []).map((ex) => {
      const setsArr = Array.isArray(ex.sets) ? ex.sets : [];
      const workSets = setsArr.filter((s) => !s.warmup && s.done !== false && toNum(s.reps) > 0);
      const coreSets = getCoreWorkingSets(workSets);
      const topSource = coreSets.length ? coreSets : workSets;
      const top = topSource.length ? topSource.reduce((b, c) => (est1RM(c.weight, c.reps) > est1RM(b.weight, b.reps) ? c : b), topSource[0]) : null;
      const rm = top ? est1RM(top.weight, top.reps) : 0;
      const info = getExerciseInfo(ex.name);
      const peakRec = rm > 0 ? computePeakRecovery(rm, getLivePeakPR(ex.name, info)) : null;
      const rpeTxt = formatRpeBadge(ex.rpe);
      let idx = 0;
      return `
        <div class="session-ex-card">
          <div class="session-ex-top">
            <button class="ex-name-btn" type="button" data-open-progress="${esc(ex.name)}">
              <span class="session-ex-name" style="color:var(--blue);">${esc(ex.name)}</span>
            </button>
            <div style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
              ${rpeTxt ? `<span class="rpe-inline-tag">${esc(rpeTxt)}</span>` : ''}
              ${rm ? `<span class="session-ex-rm">1RM ${rm}${peakRec ? ` · %${peakRec.roundedPct}` : ''}</span>` : ''}
            </div>
          </div>
          ${setsArr.map((s) => {
            if (!s.warmup) idx++;
            const badge = getSetBadgeDisplay(s, idx, false);
            return `
              <div class="session-set-line">
                <span class="session-set-tag ${badge.cls}">${badge.code}</span>
                <span>${esc(s.weight)} kg × ${esc(s.reps)}</span>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }).join('')}

    <div class="session-ex-card">
      <div class="session-ex-top" style="margin:0; align-items:center;">
        <div style="min-width:0;">
          <div class="session-ex-name">Kardiyo</div>
          <div class="caption mono" style="margin-top:2px; color:${cardioTxt ? 'var(--green-text)' : 'var(--text-3)'};">${esc(cardioTxt || 'Eklenmedi')}</div>
        </div>
        <button class="btn btn-tinted btn-xs" id="btnQuickEditCardio" type="button">${cardioTxt ? 'Düzenle' : '+ Ekle'}</button>
      </div>
    </div>

    <div class="summary-coach-box">
      <div class="row-between" style="gap:8px;">
        <span style="font-size:13px; font-weight:700; display:flex; align-items:center; gap:6px;">${ICONS.spark}<span>Seans Koçu Analizi</span></span>
        <button id="btnRunSessionCoach" class="btn btn-tinted btn-xs" type="button">${cachedCoach ? 'Yenile' : 'Analiz Et'}</button>
      </div>
      <div id="sessionCoachOutput" class="summary-coach-output ${cachedCoach ? '' : 'hidden'}">
        ${cachedCoach ? `
          <div class="coach-res-headline">${esc(cachedCoach.headline || 'Seans Değerlendirmesi')}</div>
          <ul class="coach-res-list">
            ${(cachedCoach.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}
          </ul>
        ` : ''}
      </div>
    </div>

    ${w.notes ? `<div class="caption" style="padding:4px 2px;">Not: ${esc(w.notes)}</div>` : ''}
    <div class="grid-2" style="margin-top:4px;">
      <button class="btn btn-primary" id="btnSessionPng" type="button">${ICONS.share}<span>Seans Kartı</span></button>
      <button class="btn btn-tinted" id="btnCopySession" type="button">Özeti Kopyala</button>
    </div>
    <button class="btn btn-danger-ghost btn-block" id="btnDeleteSession" type="button" style="margin-top:6px;">Seansı Sil</button>
  `;

  body.querySelectorAll('[data-open-progress]').forEach((btn) => {
    btn.addEventListener('click', () => openExerciseProgressModal(btn.dataset.openProgress));
  });

  const openFullEdit = (focusCardio = false) => {
    triggerHaptic('light');
    state.sessionEditOpen = true;
    state.sessionFullDraft = buildSessionDraft(w);
    renderSessionModalContent(workoutId);
    if (focusCardio) {
      requestAnimationFrame(() => {
        body.querySelector('#editCardioDur')?.focus();
      });
    }
  };

  body.querySelector('#btnToggleSessionEdit')?.addEventListener('click', () => openFullEdit(false));
  body.querySelector('#btnQuickEditCardio')?.addEventListener('click', () => openFullEdit(true));

  body.querySelector('#btnRunSessionCoach')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const out = body.querySelector('#sessionCoachOutput');
    const fresh = (state.workouts || []).find((x) => x.id === workoutId) || w;
    if (!out || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = 'Analiz ediliyor…';
    triggerHaptic('light');
    try {
      const recs = computeSessionTargetRecommendations(fresh, state.catalog?.templates || [], getExerciseInfo);
      const res = await generateSessionCoachAnalysis(
        fresh,
        { getInfo: getExerciseInfo, getPeakPR: getLivePeakPR, recommendations: recs },
        { workerUrl: PUSH_WORKER_URL, pushApiKey: state.config.pushApiKey, geminiApiKey: state.config.geminiApiKey }
      );
      state.sessionCoachCache[workoutId] = res;
      out.innerHTML = `
        <div class="coach-res-headline">${esc(res.headline || 'Seans Değerlendirmesi')}</div>
        <ul class="coach-res-list">
          ${(res.bullets || []).map((b) => `<li>${esc(b)}</li>`).join('')}
        </ul>
      `;
      out.classList.remove('hidden');
      btn.disabled = false;
      btn.textContent = res.source === 'offline-coach' ? 'Koç Özeti ✓' : 'AI Koç ✓';
    } catch {
      btn.disabled = false;
      btn.textContent = 'Tekrar Dene';
    }
  });

  body.querySelector('#btnSessionPng')?.addEventListener('click', (e) => {
    const fresh = (state.workouts || []).find((x) => x.id === workoutId) || w;
    handleExportSessionCard(fresh, e.currentTarget);
  });
  body.querySelector('#btnCopySession')?.addEventListener('click', async () => {
    try {
      const fresh = (state.workouts || []).find((x) => x.id === workoutId) || w;
      await navigator.clipboard.writeText(workoutToText(fresh));
      showToast('Kopyalandı');
    } catch {
      showToast('Kopyalanamadı');
    }
  });
  body.querySelector('#btnDeleteSession')?.addEventListener('click', () => {
    const target = (state.workouts || []).find((x) => x.id === workoutId);
    if (!target) return;
    openActionDialog({
      title: 'Seansı Sil',
      subtitle: `${target.name} · ${fmtShortDate(target.date)}`,
      message: 'Bu seans geçmişinden kaldırılacak. Fikrini değiştirirsen bildirimdeki Geri Al ile kurtarabilirsin.',
      actions: [
        {
          label: 'Seansı Sil',
          variant: 'danger',
          onClick: () => {
            const snapshot = structuredClone ? structuredClone(target) : JSON.parse(JSON.stringify(target));
            const deletedExNames = (snapshot.exercises || []).map((e) => e.name);
            state.workouts = (state.workouts || []).filter((x) => x.id !== workoutId);
            saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
            markWorkoutDeleted(workoutId);
            syncCatalogExerciseStats(deletedExNames);
            refreshSyncIndicator();
            closeModal('sessionModal');
            renderAll();
            triggerHaptic('light');
            showToast(`"${snapshot.name}" silindi`, 7000, {
              label: 'Geri Al',
              onClick: () => {
                state.workouts = [snapshot, ...(state.workouts || []).filter((x) => x.id !== snapshot.id)]
                  .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
                saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
                enqueuePendingSession(snapshot);
                syncCatalogExerciseStats(deletedExNames);
                refreshSyncIndicator();
                renderAll();
                showToast('Seans geri yüklendi');
                if (hasGitHubConfig()) scheduleDebouncedPush(1500);
              },
            });
            if (hasGitHubConfig()) scheduleDebouncedPush(7500);
          },
        },
        { label: 'Vazgeç', variant: 'ghost', onClick: () => {} },
      ],
    });
  });
}

function openSessionModal(workoutId) {
  state.sessionEditOpen = false;
  state.sessionFullDraft = null;
  renderSessionModalContent(workoutId);
  openModal('sessionModal');
}

// ---------------- 50 Püf Noktası & Kendi Notların Modalı ----------------

function openTipsModal(initialFilter = null, focusTipId = null) {
  if (initialFilter) state.tipsFilter = initialFilter;
  else if (focusTipId != null) state.tipsFilter = 'Tümü';
  state.tipsFocusId = focusTipId != null ? String(focusTipId) : null;
  state.tipsFormOpen = false;
  renderTipsModal();
  openModal('tipsModal');
  if (state.tipsFocusId) {
    requestAnimationFrame(() => {
      const target = document.querySelector(`#tipsModalBody [data-tip-id="${CSS.escape(state.tipsFocusId)}"]`);
      if (target) {
        target.scrollIntoView({ behavior: getScrollBehavior(), block: 'center' });
      }
    });
  }
}

function renderTipsModal() {
  const all = getAllTips();
  const favCount = (state.tipsFavs || []).length;
  const customCount = (state.tipsCustom || []).length;
  const subEl = document.getElementById('tipsModalSub');
  if (subEl) {
    subEl.textContent = `${BUILTIN_TIPS.length} yerleşik${customCount ? ` · ${customCount} kişisel` : ''}${favCount ? ` · ${favCount} favori` : ''}`;
  }

  const filtered = all.filter((t) => {
    if (state.tipsFilter === 'Tümü') return true;
    if (state.tipsFilter === 'Favoriler') return isTipFav(t.id);
    if (state.tipsFilter === 'Notlarım') return Boolean(t.custom);
    return t.cat === state.tipsFilter;
  });

  const body = document.getElementById('tipsModalBody');
  body.innerHTML = `
    <div class="chip-row" style="margin-bottom:8px;">
      ${TIP_CATEGORIES.map((c) => `
        <button class="chip ${state.tipsFilter === c ? 'active' : ''}" type="button" data-tip-cat="${esc(c)}">${esc(c)}</button>
      `).join('')}
    </div>

    ${state.tipsFormOpen ? `
      <div class="surface tip-add-box" style="margin-bottom:10px; padding:12px;">
        <div class="field"><label>Başlık</label><input id="newTipTitle" class="field-input" placeholder="Örn: Kablo açışta dirsek açısı" /></div>
        <div class="field">
          <label>Kategori</label>
          <select id="newTipCat" class="field-input">
            <option value="Teknik">Teknik</option>
            <option value="Strateji">Strateji</option>
            <option value="Beslenme">Beslenme</option>
            <option value="Toparlanma">Toparlanma</option>
          </select>
        </div>
        <div class="field"><label>Not</label><textarea id="newTipText" class="field-input" rows="2" placeholder="Kısa, uygulanabilir püf noktası..."></textarea></div>
        <div class="grid-2">
          <button id="btnCancelNewTip" class="btn btn-tinted btn-sm" style="height:40px;" type="button">Vazgeç</button>
          <button id="btnSaveNewTip" class="btn btn-primary btn-sm" style="height:40px;" type="button">Ekle</button>
        </div>
      </div>
    ` : `
      <button id="btnShowNewTip" class="btn btn-tinted btn-block btn-sm" style="height:40px; margin-bottom:10px;" type="button">${ICONS.plus}<span>Kendi Püf Noktanı Ekle</span></button>
    `}

    ${filtered.length === 0 ? `
      <div class="caption" style="padding:14px 4px; text-align:center;">
        ${state.tipsFilter === 'Favoriler' ? 'Henüz favori eklemedin — yıldız ikonuna dokunarak saklayabilirsin.' : 'Bu kategoride not yok.'}
      </div>
    ` : filtered.map((t) => {
      const fav = isTipFav(t.id);
      const isFocused = state.tipsFocusId && String(t.id) === state.tipsFocusId;
      return `
        <div class="tip-card-item ${isFocused ? 'is-focused' : ''}" data-tip-id="${esc(String(t.id))}">
          <div class="tip-card-top">
            <span class="tip-card-badge mono">${t.custom ? `NOTUM · ${esc(t.cat)}` : esc(t.cat)}</span>
            <div class="tip-strip-actions">
              <button class="tip-ico-btn ${fav ? 'is-fav' : ''}" type="button" data-toggle-tip-fav="${esc(String(t.id))}" aria-label="Favorile">${fav ? ICONS.starFilled : ICONS.star}</button>
              ${t.custom ? `<button class="tip-ico-btn" type="button" data-del-custom-tip="${esc(String(t.id))}" aria-label="Sil">${SVG_X}</button>` : ''}
            </div>
          </div>
          <div class="tip-card-title">${esc(t.title)}</div>
          <div class="tip-card-text">${esc(t.text)}</div>
        </div>
      `;
    }).join('')}
  `;

  body.querySelectorAll('[data-tip-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      state.tipsFilter = btn.dataset.tipCat;
      state.tipsFocusId = null;
      renderTipsModal();
    });
  });

  body.querySelector('#btnShowNewTip')?.addEventListener('click', () => {
    triggerHaptic('light');
    state.tipsFormOpen = true;
    renderTipsModal();
  });

  body.querySelector('#btnCancelNewTip')?.addEventListener('click', () => {
    state.tipsFormOpen = false;
    renderTipsModal();
  });

  body.querySelector('#btnSaveNewTip')?.addEventListener('click', () => {
    const title = body.querySelector('#newTipTitle')?.value.trim() || '';
    const text = body.querySelector('#newTipText')?.value.trim() || '';
    const cat = body.querySelector('#newTipCat')?.value || 'Teknik';
    if (!title || !text) {
      showToast('Başlık ve not alanını doldur');
      return;
    }
    const newTip = { id: `c_${Date.now()}`, cat, title, text, custom: true };
    state.tipsCustom = [newTip, ...(state.tipsCustom || [])];
    saveJSON(STORAGE_KEYS.TIPS_CUSTOM, state.tipsCustom);
    state.activeTipId = newTip.id;
    state.tipsFormOpen = false;
    state.tipsFilter = 'Notlarım';
    triggerHaptic('success');
    renderTipsModal();
    renderWorkoutTab();
    showToast('Kişisel püf noktası eklendi');
  });

  body.querySelectorAll('[data-toggle-tip-fav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      toggleTipFav(btn.dataset.toggleTipFav);
      renderTipsModal();
      renderWorkoutTab();
    });
  });

  body.querySelectorAll('[data-del-custom-tip]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delCustomTip;
      const idx = (state.tipsCustom || []).findIndex((t) => String(t.id) === id);
      if (idx === -1) return;
      const removed = state.tipsCustom[idx];
      state.tipsCustom = state.tipsCustom.filter((t) => String(t.id) !== id);
      saveJSON(STORAGE_KEYS.TIPS_CUSTOM, state.tipsCustom);
      if (String(state.activeTipId) === id) state.activeTipId = null;
      triggerHaptic('light');
      renderTipsModal();
      renderWorkoutTab();
      showToast('Not silindi', 6000, {
        label: 'Geri Al',
        onClick: () => {
          state.tipsCustom = [...(state.tipsCustom || [])];
          state.tipsCustom.splice(Math.min(idx, state.tipsCustom.length), 0, removed);
          saveJSON(STORAGE_KEYS.TIPS_CUSTOM, state.tipsCustom);
          triggerHaptic('light');
          renderTipsModal();
          renderWorkoutTab();
        },
      });
    });
  });
}

// ---------------- Rutin Oluşturucu & Editörü Modalı ----------------

function openRoutineModal(editId = null) {
  if (editId === '__new__') {
    state.routineDraft = {
      id: `custom_${Date.now()}`,
      isNew: true,
      name: '',
      subtitle: '',
      tag: 'Özel Plan',
      exercises: [],
    };
  } else if (editId) {
    const existing = (state.catalog?.templates || []).find((t) => t.id === editId);
    if (existing) {
      state.routineDraft = {
        id: existing.id,
        isNew: false,
        name: existing.name || '',
        subtitle: existing.subtitle || '',
        tag: existing.tag || 'Plan',
        exercises: (existing.exercises || []).map((e) => ({ ...e })),
      };
    } else {
      state.routineDraft = null;
    }
  } else {
    state.routineDraft = null;
  }
  state.routineSearch = '';
  renderRoutineModal();
  openModal('routineModal');
}

function renderRoutineModal() {
  const titleEl = document.getElementById('routineModalTitle');
  const subEl = document.getElementById('routineModalSub');
  const body = document.getElementById('routineModalBody');
  const templates = state.catalog?.templates || [];

  if (!state.routineDraft) {
    if (titleEl) titleEl.textContent = 'Rutinler';
    if (subEl) subEl.textContent = `${templates.length} kayıtlı rutin · Düzenle veya yeni ekle`;
    body.innerHTML = `
      <button id="btnNewRoutine" class="btn btn-primary btn-block" style="margin-bottom:10px;" type="button">${ICONS.plus}<span>Yeni Rutin Oluştur</span></button>
      <div class="inset-list">
        ${templates.map((t, idx) => `
          <div class="inset-row static routine-mgr-row">
            <div style="min-width:0; flex:1;">
              <div class="row-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(t.name)}</div>
              <div class="row-sub">${esc(t.tag || 'Plan')} · ${(t.exercises || []).length} hareket${idx === 0 ? ' · Sıradaki Hero' : ''}</div>
            </div>
            <div class="routine-mgr-actions">
              ${idx > 0 ? `<button class="tip-ico-btn" type="button" data-promote-routine="${esc(t.id)}" title="Sıradaki (Hero) yap" aria-label="${esc(t.name)} rutinini sıradaki yap">${ICONS.arrowUp}</button>` : ''}
              <button class="btn btn-tinted btn-sm" type="button" data-edit-routine="${esc(t.id)}">Düzenle</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    body.querySelector('#btnNewRoutine')?.addEventListener('click', () => {
      triggerHaptic('light');
      openRoutineModal('__new__');
    });
    body.querySelectorAll('[data-edit-routine]').forEach((btn) => {
      btn.addEventListener('click', () => {
        triggerHaptic('light');
        openRoutineModal(btn.dataset.editRoutine);
      });
    });
    body.querySelectorAll('[data-promote-routine]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.promoteRoutine;
        const templates = state.catalog?.templates || [];
        const idx = templates.findIndex((t) => t.id === id);
        if (idx <= 0) return;
        const item = templates[idx];
        state.catalog.templates = applyTemplateRotationById(templates, id);
        saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
        markPendingCatalog({ nextTemplateId: item.id });
        refreshSyncIndicator();
        triggerHaptic('light');
        renderRoutineModal();
        renderWorkoutTab();
        showToast(`${item.name} sıradaki yapıldı`);
        if (hasGitHubConfig()) scheduleDebouncedPush(1500);
      });
    });
    return;
  }

  const draft = state.routineDraft;
  const catalogExercises = getAvailableExercises();
  const buildPickerHtml = (query) => {
    const q = (query || '').trim().toLocaleLowerCase('tr-TR');
    return catalogExercises
      .filter((e) => !q
        || (e?.name || '').toLocaleLowerCase('tr-TR').includes(q)
        || (e?.muscle || '').toLocaleLowerCase('tr-TR').includes(q)
        || (e?.equipment || '').toLocaleLowerCase('tr-TR').includes(q))
      .slice(0, 16)
      .map((e) => `
        <button class="ex-pick" type="button" data-rt-add="${esc(e.name)}">
          <div style="min-width:0;">
            <div class="row-title" style="font-size:13.5px;">${esc(e.name)}</div>
            <div class="row-sub">${esc(e.muscle || '')}${e.equipment ? ` · ${esc(e.equipment)}` : ''}</div>
          </div>
          <span class="row-right accent">+ Ekle</span>
        </button>
      `).join('');
  };

  if (titleEl) titleEl.textContent = draft.isNew ? 'Yeni Rutin' : 'Rutini Düzenle';
  if (subEl) subEl.textContent = `${draft.exercises.length} hareket seçili`;

  body.innerHTML = `
    <div class="grid-2">
      <div class="field"><label for="rtName">Rutin Adı</label><input id="rtName" class="field-input" placeholder="Örn: Üst Vücut B" value="${esc(draft.name)}" /></div>
      <div class="field"><label for="rtTag">Etiket</label><input id="rtTag" class="field-input" placeholder="Örn: Güç / Pump" value="${esc(draft.tag)}" /></div>
    </div>

    <div class="section-title" style="margin:2px 2px 6px;">Hareketler (${draft.exercises.length})</div>
    <div class="routine-ex-list">
      ${draft.exercises.length === 0 ? '<div class="caption" style="padding:10px 4px;">Aşağıdan hareket ekle.</div>' : draft.exercises.map((ex, i) => `
        <div class="routine-ex-row">
          <div style="min-width:0; flex:1;">
            <div class="row-title" style="font-size:13.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(ex.name)}</div>
            <div class="routine-ex-inputs">
              <label class="caption" for="rtSets_${i}">Set</label>
              <input id="rtSets_${i}" class="field-input mono routine-mini-inp" type="number" min="1" max="20" value="${esc(ex.sets || 3)}" data-rt-field="${i}:sets" />
              <label class="caption" for="rtReps_${i}">Tekrar</label>
              <input id="rtReps_${i}" class="field-input mono routine-mini-inp" style="width:62px;" value="${esc(ex.targetReps || '10-12')}" data-rt-field="${i}:targetReps" />
              <label class="caption" for="rtW_${i}">KG</label>
              <input id="rtW_${i}" class="field-input mono routine-mini-inp" style="width:56px;" type="text" inputmode="decimal" placeholder="—" value="${esc(ex.targetWeight ?? '')}" data-rt-field="${i}:targetWeight" />
            </div>
          </div>
          <div class="routine-ex-btns">
            <button class="tip-ico-btn" type="button" data-rt-move="${i}:-1" ${i === 0 ? 'disabled' : ''} aria-label="Yukarı">${ICONS.arrowUp}</button>
            <button class="tip-ico-btn" type="button" data-rt-move="${i}:1" ${i === draft.exercises.length - 1 ? 'disabled' : ''} aria-label="Aşağı">${ICONS.arrowDown}</button>
            <button class="tip-ico-btn" type="button" data-rt-del="${i}" aria-label="Kaldır">${SVG_X}</button>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="section-title" style="margin:10px 2px 6px;">Hareket Ekle</div>
    <div class="field" style="margin-bottom:8px;">
      <input id="rtExSearch" type="search" class="field-input" placeholder="Katalogda ara..." aria-label="Katalogda hareket ara" value="${esc(state.routineSearch)}" autocomplete="off" />
    </div>
    <div id="rtPickList" class="routine-pick-list">
      ${buildPickerHtml(state.routineSearch)}
    </div>

    <div class="grid-2" style="margin-top:10px;">
      <button id="btnRtBack" class="btn btn-tinted" type="button">Geri</button>
      <button id="btnRtSave" class="btn btn-primary" type="button">Kaydet</button>
    </div>
    ${!draft.isNew && templates.length > 1 ? `
      <button id="btnRtDelete" class="btn btn-danger-ghost btn-block" type="button">Bu Rutini Sil</button>
    ` : ''}
  `;

  const bindPickList = () => {
    body.querySelectorAll('[data-rt-add]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const exName = btn.dataset.rtAdd;
        const info = getExerciseInfo(exName);
        draft.exercises.push({
          name: exName,
          sets: 3,
          targetReps: '10-12',
          targetWeight: info.targetW1 || undefined,
        });
        triggerHaptic('light');
        playTapPop();
        renderRoutineModal();
      });
    });
  };
  bindPickList();

  body.querySelector('#rtName')?.addEventListener('input', (e) => { draft.name = e.target.value; });
  body.querySelector('#rtTag')?.addEventListener('input', (e) => { draft.tag = e.target.value; });
  body.querySelector('#rtExSearch')?.addEventListener('input', (e) => {
    state.routineSearch = e.target.value;
    const pickEl = body.querySelector('#rtPickList');
    if (pickEl) {
      pickEl.innerHTML = buildPickerHtml(state.routineSearch);
      bindPickList();
    }
  });

  body.querySelectorAll('[data-rt-field]').forEach((inp) => {
    inp.addEventListener('input', (e) => {
      const [idx, key] = inp.dataset.rtField.split(':');
      const targetEx = draft.exercises[Number(idx)];
      if (!targetEx) return;
      if (key === 'sets') {
        targetEx.sets = Math.min(20, Math.max(1, Math.round(toNum(e.target.value)) || 3));
      } else if (key === 'targetWeight') {
        const raw = e.target.value.trim();
        targetEx.targetWeight = raw ? Math.min(500, Math.max(0, toNum(raw))) : undefined;
      } else {
        targetEx[key] = e.target.value;
      }
    });
  });

  body.querySelectorAll('[data-rt-move]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [idx, dir] = btn.dataset.rtMove.split(':').map(Number);
      const target = idx + dir;
      if (target < 0 || target >= draft.exercises.length) return;
      const [moved] = draft.exercises.splice(idx, 1);
      draft.exercises.splice(target, 0, moved);
      triggerHaptic('light');
      renderRoutineModal();
    });
  });

  body.querySelectorAll('[data-rt-del]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.exercises.splice(Number(btn.dataset.rtDel), 1);
      triggerHaptic('light');
      renderRoutineModal();
    });
  });

  body.querySelector('#btnRtBack')?.addEventListener('click', () => {
    state.routineDraft = null;
    renderRoutineModal();
  });

  body.querySelector('#btnRtSave')?.addEventListener('click', async () => {
    const cleanName = (draft.name || '').trim();
    if (!cleanName) { showToast('Rutin adı gir'); return; }
    if (!draft.exercises.length) { showToast('En az 1 hareket ekle'); return; }
    if (!state.catalog) state.catalog = { templates: [], exercises: [] };
    if (!Array.isArray(state.catalog.templates)) state.catalog.templates = [];

    const saved = {
      id: draft.id,
      name: cleanName,
      ...(draft.subtitle ? { subtitle: draft.subtitle } : {}),
      tag: (draft.tag || 'Plan').trim(),
      exercises: draft.exercises.map((e) => {
        const tw = toNum(e.targetWeight);
        return {
          name: e.name,
          sets: Math.min(20, Math.max(1, Math.round(toNum(e.sets)) || 3)),
          targetReps: (e.targetReps || '10-12').trim() || '10-12',
          ...(tw > 0 ? { targetWeight: tw } : {}),
          ...(e.warmup ? { warmup: true } : {}),
        };
      }),
    };

    const existingIdx = state.catalog.templates.findIndex((t) => t.id === saved.id);
    if (existingIdx >= 0) state.catalog.templates[existingIdx] = saved;
    else state.catalog.templates.push(saved);

    saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
    markPendingCatalog({ templates: true });
    refreshSyncIndicator();
    state.routineDraft = null;
    triggerHaptic('success');
    renderRoutineModal();
    renderWorkoutTab();
    showToast('Rutin kaydedildi');
    if (hasGitHubConfig()) scheduleDebouncedPush(1500);
  });

  body.querySelector('#btnRtDelete')?.addEventListener('click', () => {
    openActionDialog({
      title: 'Rutini Sil',
      subtitle: draft.name,
      message: `"${draft.name}" rutinini silmek istiyor musun?`,
      actions: [
        {
          label: 'Rutini Sil',
          variant: 'danger',
          onClick: () => {
            state.catalog.templates = (state.catalog.templates || []).filter((t) => t.id !== draft.id);
            saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
            markPendingCatalog({ templates: true });
            refreshSyncIndicator();
            state.routineDraft = null;
            triggerHaptic('light');
            renderRoutineModal();
            renderWorkoutTab();
            showToast('Rutin silindi');
            if (hasGitHubConfig()) scheduleDebouncedPush(1500);
          },
        },
        { label: 'Vazgeç', variant: 'ghost', onClick: () => {} },
      ],
    });
  });
}

function openCalendarModal(initialIso = null) {
  if (initialIso && /^\d{4}-\d{2}-\d{2}$/.test(initialIso)) {
    const [y, m] = initialIso.split('-').map(Number);
    state.calYear = y;
    state.calMonth = m - 1;
    state.calSelectedDate = initialIso;
  } else {
    const now = new Date();
    state.calYear = now.getFullYear();
    state.calMonth = now.getMonth();
    state.calSelectedDate = null;
  }
  renderCalendarModal();
  openModal('calendarModal');
}

function renderCalendarModal() {
  const year = state.calYear;
  const month = state.calMonth;
  const ymPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const todayIso = todayStr();
  const now = new Date();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  const byDate = new Map();
  for (const w of state.workouts || []) {
    if (!w.date) continue;
    if (!byDate.has(w.date)) byDate.set(w.date, []);
    byDate.get(w.date).push(w);
  }

  const monthWorkouts = (state.workouts || [])
    .filter((w) => (w.date || '').startsWith(ymPrefix))
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.startTime || '').localeCompare(a.startTime || ''));
  const monthSets = monthWorkouts.reduce((sum, w) => sum + calcSets(w), 0);
  const monthVol = monthWorkouts.reduce((sum, w) => sum + calcVolume(w), 0);
  const monthVolTxt = monthVol >= 1000 ? `${(monthVol / 1000).toFixed(1)} ton` : `${monthVol} kg`;

  const monthLabel = `${TR_MONTHS_FULL[month]} ${year}`;
  const subEl = document.getElementById('calendarModalSub');
  if (subEl) {
    subEl.textContent = monthWorkouts.length
      ? `${monthLabel} · ${monthWorkouts.length} seans · ${monthSets} set · ${monthVolTxt}`
      : `${monthLabel} · Kayıtlı antrenman yok`;
  }

  const firstDay = new Date(year, month, 1);
  const startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push('<span class="mcal-blank" aria-hidden="true"></span>');
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayWorkouts = byDate.get(iso) || [];
    const hasW = dayWorkouts.length > 0;
    const isToday = iso === todayIso;
    const isFuture = iso > todayIso;
    const isSelected = state.calSelectedDate === iso;
    const cls = [
      'mcal-day',
      hasW ? 'has-workout' : '',
      isToday ? 'is-today' : '',
      isFuture ? 'is-future' : '',
      isSelected ? 'is-selected' : '',
    ].filter(Boolean).join(' ');
    const aria = hasW
      ? `${d} ${TR_MONTHS_FULL[month]}, ${dayWorkouts.length} antrenman`
      : `${d} ${TR_MONTHS_FULL[month]}`;
    cells.push(`
      <button type="button" class="${cls}" ${hasW ? `data-cal-day="${iso}"` : 'disabled'} aria-label="${aria}">
        <span>${d}</span>
        ${dayWorkouts.length > 1 ? `<span class="mcal-day-multi">×${dayWorkouts.length}</span>` : (hasW ? '<span class="mcal-day-dot" aria-hidden="true"></span>' : '')}
      </button>
    `);
  }

  const selectedDayWorkouts = state.calSelectedDate ? (byDate.get(state.calSelectedDate) || []) : [];
  const listWorkouts = selectedDayWorkouts.length ? selectedDayWorkouts : monthWorkouts;
  const listTitle = selectedDayWorkouts.length
    ? `${fmtShortDate(state.calSelectedDate)} · ${selectedDayWorkouts.length} Antrenman`
    : `${TR_MONTHS_FULL[month]} Antrenmanları`;

  const body = document.getElementById('calendarModalBody');
  body.innerHTML = `
    <div class="mcal-nav">
      <div class="mcal-nav-left">
        <span class="mcal-month-title">${esc(monthLabel)}</span>
      </div>
      <div class="mcal-nav-actions">
        ${!isCurrentMonth ? '<button id="btnCalToday" class="mcal-today-btn" type="button">Bugün</button>' : ''}
        <button id="btnCalPrev" class="mcal-nav-btn" type="button" aria-label="Önceki ay">${SVG_CHEV_LEFT}</button>
        <button id="btnCalNext" class="mcal-nav-btn" type="button" aria-label="Sonraki ay">${SVG_CHEV_RIGHT}</button>
      </div>
    </div>

    <div class="mcal-card">
      <div class="mcal-weekdays">
        ${TR_DAYS.map((lbl) => `<span>${lbl}</span>`).join('')}
      </div>
      <div class="mcal-grid">
        ${cells.join('')}
      </div>
      <div class="mcal-legend">
        <span class="mcal-legend-item"><span class="mcal-legend-swatch"></span><span>Antrenman günü</span></span>
        <span>Detay için güne dokun</span>
      </div>
    </div>

    <div class="mcal-list-head">
      <span class="mcal-list-title">${esc(listTitle)}</span>
      ${selectedDayWorkouts.length ? '<button id="btnCalResetDay" class="mcal-reset-btn" type="button">Tüm ayı göster</button>' : ''}
    </div>

    <div class="inset-list" style="margin-bottom:4px;">
      ${listWorkouts.length === 0 ? '<div class="inset-row static caption">Bu ayda kayıtlı antrenman yok.</div>' : listWorkouts.map((w) => `
        <button class="inset-row" type="button" data-open-cal-session="${esc(w.id)}">
          <div style="min-width:0;">
            <div style="display:flex; align-items:center; gap:5px; min-width:0;">
              <span class="row-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(w.name)}</span>
              ${w.prs > 0 ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
            </div>
            <div class="row-sub">${esc(fmtShortDate(w.date))} · ${Number(w.durationMin) || 0} dk · ${calcSets(w)} set</div>
          </div>
          <span class="row-right mono">${calcVolume(w).toLocaleString('tr-TR')} kg ${SVG_CHEV}</span>
        </button>
      `).join('')}
    </div>
  `;

  body.querySelector('#btnCalPrev')?.addEventListener('click', () => {
    triggerHaptic('light');
    state.calSelectedDate = null;
    if (state.calMonth === 0) {
      state.calMonth = 11;
      state.calYear -= 1;
    } else {
      state.calMonth -= 1;
    }
    renderCalendarModal();
  });

  body.querySelector('#btnCalNext')?.addEventListener('click', () => {
    triggerHaptic('light');
    state.calSelectedDate = null;
    if (state.calMonth === 11) {
      state.calMonth = 0;
      state.calYear += 1;
    } else {
      state.calMonth += 1;
    }
    renderCalendarModal();
  });

  body.querySelector('#btnCalToday')?.addEventListener('click', () => {
    triggerHaptic('light');
    const cur = new Date();
    state.calYear = cur.getFullYear();
    state.calMonth = cur.getMonth();
    state.calSelectedDate = null;
    renderCalendarModal();
  });

  body.querySelector('#btnCalResetDay')?.addEventListener('click', () => {
    triggerHaptic('light');
    state.calSelectedDate = null;
    renderCalendarModal();
  });

  body.querySelectorAll('[data-cal-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const iso = btn.dataset.calDay;
      const list = byDate.get(iso) || [];
      if (!list.length) return;
      triggerHaptic('light');
      playTapPop();
      if (list.length === 1) {
        openSessionModal(list[0].id);
      } else {
        state.calSelectedDate = state.calSelectedDate === iso ? null : iso;
        renderCalendarModal();
      }
    });
  });

  body.querySelectorAll('[data-open-cal-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      openSessionModal(btn.dataset.openCalSession);
    });
  });
}

function getSessionMuscleDots(w) {
  const seen = [];
  for (const ex of w.exercises || []) {
    const m = getExerciseInfo(ex.name).muscle;
    if (m && MUSCLE_COLORS[m] && !seen.includes(m)) seen.push(m);
    if (seen.length >= 3) break;
  }
  if (!seen.length) return '';
  return `<span class="session-dots-row">${seen.map((m) => `<span class="m-dot" style="background:${MUSCLE_COLORS[m]};" title="${esc(m)}"></span>`).join('')}</span>`;
}

function renderActivityCalendar(workouts) {
  const setsByDate = new Map();
  for (const w of workouts || []) {
    if (!w.date) continue;
    setsByDate.set(w.date, (setsByDate.get(w.date) || 0) + calcSets(w));
  }
  const today = new Date();
  const todayIso = todayStr();
  const dayIdx = (today.getDay() + 6) % 7; // Mon=0..Sun=6
  const thisMonday = new Date(today);
  thisMonday.setDate(today.getDate() - dayIdx);
  const startMonday = new Date(thisMonday);
  startMonday.setDate(thisMonday.getDate() - 11 * 7); // 12 weeks total

  const cells = [];
  let activeDays = 0;
  for (let i = 0; i < 84; i++) {
    const d = new Date(startMonday);
    d.setDate(startMonday.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const isFuture = iso > todayIso;
    const sets = setsByDate.get(iso) || 0;
    if (sets > 0) activeDays++;
    let lvl = '';
    if (sets >= 16) lvl = 'lvl-3';
    else if (sets >= 10) lvl = 'lvl-2';
    else if (sets > 0) lvl = 'lvl-1';
    const clickAttr = sets > 0 ? ` data-cal-date="${iso}" role="button" tabindex="0"` : '';
    cells.push(`<span class="cal-cell ${lvl} ${sets > 0 ? 'is-clickable' : ''} ${iso === todayIso ? 'is-today' : ''} ${isFuture ? 'is-future' : ''}"${clickAttr} title="${iso}${sets ? ` · ${sets} set` : ''}"></span>`);
  }

  return `
    <div class="cal-head">
      <span class="caption">Son 12 hafta</span>
      <span class="cal-stat-pill">${activeDays} aktif gün</span>
    </div>
    <div class="cal-grid-wrap">
      <div class="cal-day-labels">
        <span>Pt</span><span></span><span>Ça</span><span></span><span>Cu</span><span></span><span>Pz</span>
      </div>
      <div class="cal-grid">${cells.join('')}</div>
    </div>
    <div class="cal-legend">
      <span>Az</span>
      <span class="cal-cell"></span>
      <span class="cal-cell lvl-1"></span>
      <span class="cal-cell lvl-2"></span>
      <span class="cal-cell lvl-3"></span>
      <span>Yoğun</span>
    </div>
  `;
}

function renderHistoryTab() {
  const el = document.getElementById('tab-history');
  el?.classList.remove('is-entering');
  if (isApexUI()) {
    renderApexHistoryTab(getStudioCtx());
    return;
  }
  if (isAtelierUI()) {
    renderAtelierHistoryTab(getStudioCtx());
    return;
  }
  const all = state.workouts || [];
  const totalSets = all.reduce((sum, w) => sum + calcSets(w), 0);
  const thisMonth = todayStr().slice(0, 7);
  const monthCount = all.filter((w) => (w.date || '').startsWith(thisMonth)).length;
  const bars = buildMonthlyBars(all);

  // Son 7 gün kas ısı haritası (yerel YYYY-MM-DD karşılaştırması)
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 6);
  const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
  const recent7d = all.filter((w) => (w.date || '') >= cutoffStr);
  const weekBreakdown = computeMuscleZoneBreakdown(recent7d);
  const recovery = computeMuscleRecoveryHours(all);
  const underworked = getUnderworkedMuscles(weekBreakdown.counts);

  const chartTitle =
    state.historyChartMode === 'muscles'
      ? (state.historyMuscleMode === 'recovery' ? 'Kas Toparlanma' : 'Haftalık Kaslar')
      : state.historyChartMode === 'calendar' ? 'Aktivite Takvimi' : 'Aylık Sıklık';

  const renderHistoryRows = () => {
    const q = state.historyQuery.trim().toLocaleLowerCase('tr-TR');
    const filtered = q
      ? all.filter((w) =>
          (w.name || '').toLocaleLowerCase('tr-TR').includes(q) ||
          (w.date || '').includes(q) ||
          (w.exercises || []).some((e) => (e?.name || '').toLocaleLowerCase('tr-TR').includes(q))
        )
      : all;
    const visible = filtered.slice(0, state.historyLimit);
    return `
      <div class="inset-list">
        ${visible.length === 0 ? (all.length === 0 ? `
          <div class="inset-row static empty-guide-row">
            <div>
              <div class="row-title">Henüz antrenman yok</div>
              <div class="row-sub">İlk seansını tamamladığında geçmişin ve PR rekorların burada birikir.</div>
            </div>
            <button id="btnHistoryStartFirst" class="btn btn-primary btn-sm" type="button">Başla</button>
          </div>
        ` : '<div class="inset-row static caption">Aramayla eşleşen kayıt bulunamadı.</div>') : visible.map((w) => `
          <button class="inset-row" type="button" data-open-session="${esc(w.id)}">
            <div style="min-width:0;">
              <div style="display:flex; align-items:center; gap:5px; min-width:0;">
                <span class="row-title" style="white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${esc(w.name)}</span>
                ${w.prs > 0 ? '<span class="pr-pill" style="margin-left:0; flex-shrink:0;">PR</span>' : ''}
              </div>
              <div class="row-sub">${esc(fmtShortDate(w.date))} · ${Number(w.durationMin) || 0} dk · ${calcSets(w)} set</div>
            </div>
            <span class="row-right mono">${calcVolume(w).toLocaleString('tr-TR')} kg ${SVG_CHEV}</span>
          </button>
        `).join('')}
      </div>
      ${filtered.length > visible.length ? `
        <button id="btnMoreHistory" class="btn btn-secondary btn-block" type="button">Daha Fazla (${filtered.length - visible.length})</button>
      ` : ''}
    `;
  };

  el.innerHTML = `
    <div class="summary-strip">
      <div class="summary-tile">
        <div class="summary-num">${all.length}</div>
        <div class="summary-lbl">Seans</div>
      </div>
      <div class="summary-tile">
        <div class="summary-num">${totalSets.toLocaleString('tr-TR')}</div>
        <div class="summary-lbl">Set</div>
      </div>
      <div class="summary-tile">
        <div class="summary-num">${monthCount}</div>
        <div class="summary-lbl">Bu Ay</div>
      </div>
    </div>

    ${bars.length > 0 ? `
      <div class="surface">
        <div class="row-between" style="gap:8px;">
          <span style="font-size:14px; font-weight:700; white-space:nowrap;">${chartTitle}</span>
          <div class="chart-mode-bar cols-3">
            <button class="chart-mode-btn ${state.historyChartMode === 'calendar' ? 'active' : ''}" type="button" data-hist-mode="calendar">Takvim</button>
            <button class="chart-mode-btn ${state.historyChartMode === 'monthly' ? 'active' : ''}" type="button" data-hist-mode="monthly">Aylık</button>
            <button class="chart-mode-btn ${state.historyChartMode === 'muscles' ? 'active' : ''}" type="button" data-hist-mode="muscles">Kaslar</button>
          </div>
        </div>
        ${state.historyChartMode === 'muscles' ? `
          <div class="muscle-sub-bar">
            <button class="muscle-sub-btn ${state.historyMuscleMode === 'volume' ? 'active' : ''}" type="button" data-muscle-sub="volume">Hacim (7g)</button>
            <button class="muscle-sub-btn ${state.historyMuscleMode === 'recovery' ? 'active' : ''}" type="button" data-muscle-sub="recovery">Toparlanma</button>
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
              ${!state.historySelectedMuscle ? renderWeeklyMuscleTargetsHTML(recent7d) : ''}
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

    <div class="field">
      <input id="historySearch" type="search" class="field-input" placeholder="Hareket veya tarih ara..." value="${esc(state.historyQuery)}" autocomplete="off" />
    </div>

    <div id="historyListWrap">${renderHistoryRows()}</div>
  `;

  const bindHistoryRows = () => {
    const wrap = el.querySelector('#historyListWrap');
    if (!wrap) return;
    wrap.querySelectorAll('[data-open-session]').forEach((row) => {
      row.addEventListener('click', () => openSessionModal(row.dataset.openSession));
    });
    wrap.querySelector('#btnMoreHistory')?.addEventListener('click', () => {
      state.historyLimit += 25;
      wrap.innerHTML = renderHistoryRows();
      bindHistoryRows();
    });
    wrap.querySelector('#btnHistoryStartFirst')?.addEventListener('click', () => {
      triggerHaptic('light');
      switchTab('workout');
    });
  };
  bindHistoryRows();

  el.querySelectorAll('.cal-cell[data-cal-date]').forEach((cell) => {
    const openCalDay = () => {
      const iso = cell.dataset.calDate;
      const matches = all.filter((w) => w.date === iso);
      if (!matches.length) return;
      triggerHaptic('light');
      playTapPop();
      if (matches.length === 1) {
        openSessionModal(matches[0].id);
      } else {
        openCalendarModal(iso);
      }
    };
    cell.addEventListener('click', openCalDay);
    cell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCalDay();
      }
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
      wrap.innerHTML = renderHistoryRows();
      bindHistoryRows();
    }
  });

  el.querySelectorAll('[data-hist-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.historyChartMode = btn.dataset.histMode;
      triggerHaptic('light');
      renderHistoryTab();
    });
  });
}

// ---------------- TAB 3: ÖLÇÜM ----------------

function buildWeightSparkline(entries, targetKg = null) {
  const maData = computeMovingAverageWeight(entries, 7);
  const pts = maData.series.slice(-16);
  const waistSum = maData.waistSummary;
  const waistPill = waistSum && waistSum.count >= 2
    ? `<div class="caption mono" style="margin-top:6px; color:var(--text-2);">Bel Trendi: ${waistSum.startCm} → <strong>${waistSum.latestCm} cm</strong> (${waistSum.deltaCm > 0 ? `+${waistSum.deltaCm}` : waistSum.deltaCm} cm)</div>`
    : '';
  if (pts.length < 2) {
    return `
      <div class="caption" style="margin-top:10px; color:var(--text-3);">
        Kilo ve 7 günlük trend grafiği için 2. sabah tartımı bekleniyor.
      </div>
      ${waistPill}
    `;
  }
  const hasTarget = Number.isFinite(Number(targetKg)) && Number(targetKg) > 0;
  const vals = pts.map((p) => Number(p.weightKg));
  const maVals = pts.map((p) => Number(p.ma7));
  const min = Math.min(...vals, ...maVals, ...(hasTarget ? [Number(targetKg)] : [])) - 0.8;
  const max = Math.max(...vals, ...maVals, ...(hasTarget ? [Number(targetKg)] : [])) + 0.8;
  const range = Math.max(1, max - min);
  const w = 300;
  const h = 76;
  const padX = 8;
  const padT = 10;
  const padB = 10;
  const plotH = h - padT - padB;
  const coords = vals.map((v, i) => [
    padX + (i / (vals.length - 1)) * (w - padX * 2),
    padT + plotH - ((v - min) / range) * plotH,
  ]);
  const maCoords = maVals.map((v, i) => [
    padX + (i / (maVals.length - 1)) * (w - padX * 2),
    padT + plotH - ((v - min) / range) * plotH,
  ]);
  const poly = coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const maPoly = maCoords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${coords[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} ${poly} ${coords[coords.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)}`;
  const targetY = hasTarget ? padT + plotH - ((Number(targetKg) - min) / range) * plotH : null;
  const [lx, ly] = coords[coords.length - 1];
  const themeMeta = getActiveThemeMeta();
  const lineCol = themeMeta.bar || '#f5f5f7';
  const dotCol = themeMeta.accent || '#30d158';
  const latestMa = maVals[maVals.length - 1];
  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%; height:76px; margin-top:12px; display:block;">
      <defs>
        <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${lineCol}" stop-opacity="0.16"/>
          <stop offset="100%" stop-color="${lineCol}" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      ${hasTarget ? `<line x1="${padX}" y1="${targetY.toFixed(1)}" x2="${w - padX}" y2="${targetY.toFixed(1)}" stroke="${dotCol}" stroke-opacity="0.52" stroke-width="1.2" stroke-dasharray="4 4"/>` : ''}
      <polygon points="${area}" fill="url(#weightAreaGrad)" />
      <polyline fill="none" stroke="${lineCol}" stroke-opacity="0.45" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" points="${poly}" />
      <polyline fill="none" stroke="${dotCol}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" points="${maPoly}" />
      <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3.8" fill="${dotCol}" stroke="${themeMeta.bg}" stroke-width="1.6" />
    </svg>
    <div class="row-between caption mono" style="margin-top:3px; font-size:10.5px; color:var(--text-3);">
      <span>${esc(fmtShortDate(pts[0].date))} · ${vals[0].toFixed(1)} kg</span>
      <span>7g Ort: <strong style="color:var(--text);">${latestMa.toFixed(1)} kg</strong></span>
      ${hasTarget ? `<span style="color:var(--green-text);">Hedef ${esc(targetKg)} kg</span>` : `<span>Son ${vals[vals.length - 1].toFixed(1)} kg</span>`}
    </div>
    ${waistPill}
  `;
}

function renderActivityRingCard({ title, displayVal, goalLabel, pct, colorCls, btnId, btnLabel }) {
  const r = 38;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = circ * (1 - clamped / 100);
  return `
    <div class="ring-metric-box">
      <div class="ring-title">${title}</div>
      <div class="ring-wrap">
        <svg class="ring-svg" viewBox="0 0 96 96" aria-hidden="true">
          <circle class="ring-track" cx="48" cy="48" r="${r}"/>
          <circle class="ring-fill ${colorCls}" cx="48" cy="48" r="${r}" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}"/>
        </svg>
        <div class="ring-center">
          <div class="ring-val">${displayVal}</div>
          <div class="ring-goal">${goalLabel}</div>
        </div>
      </div>
      <button id="${btnId}" class="btn btn-tinted btn-sm btn-block" type="button">${btnLabel}</button>
    </div>
  `;
}

async function saveTodayMeasurement(partial, profilePatch = null, { toastLabel = 'Kaydedildi', allowUndo = true } = {}) {
  const today = todayStr();
  const prevSnapshot = state.measurements
    ? (structuredClone ? structuredClone(state.measurements) : JSON.parse(JSON.stringify(state.measurements)))
    : null;
  const data = state.measurements || {
    profile: { ...DEFAULT_MEASUREMENT_PROFILE },
    entries: [],
  };
  if (profilePatch) {
    data.profile = { ...(data.profile || {}), ...profilePatch };
  }
  const hasAnyValue = partial && Object.values(partial).some((v) => v !== null && v !== undefined && v !== '' && v !== false);
  const existingIdx = (data.entries || []).findIndex((e) => e.date === today);
  let deletedToday = false;
  if (hasAnyValue) {
    const existing = existingIdx >= 0 ? data.entries[existingIdx] : {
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
  } else if (partial && existingIdx >= 0) {
    // Allow clearing today's erroneous entry back to empty (with remote tombstone)
    data.entries = (data.entries || []).filter((e) => e.date !== today);
    deletedToday = true;
  }

  state.measurements = data;
  saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
  markPendingMeasurement(partial ? today : null, {
    deleted: deletedToday,
    profile: Boolean(profilePatch),
  });
  refreshSyncIndicator();
  renderBodyTab();
  if (!state.active) renderWorkoutTab();

  const undoAction = allowUndo && prevSnapshot
    ? {
        label: 'Geri Al',
        onClick: () => {
          state.measurements = prevSnapshot;
          saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
          const hadPrevToday = (prevSnapshot.entries || []).some((e) => e.date === today);
          markPendingMeasurement(today, { deleted: !hadPrevToday, profile: Boolean(profilePatch) });
          refreshSyncIndicator();
          renderBodyTab();
          if (!state.active) renderWorkoutTab();
          showToast('Geri alındı');
          if (hasGitHubConfig()) scheduleDebouncedPush(2500);
        },
      }
    : null;

  showToast(toastLabel, undoAction ? 6000 : 2400, undoAction);
  if (hasGitHubConfig()) {
    scheduleDebouncedPush(3000);
  }
}

function openBodyModal(focusGoals = false) {
  const today = todayStr();
  const entries = state.measurements?.entries || [];
  const todayEntry = entries.find((e) => e.date === today) || {};
  const prof = { ...DEFAULT_MEASUREMENT_PROFILE, ...(state.measurements?.profile || {}) };
  const body = document.getElementById('bodyModalBody');

  body.innerHTML = `
    <div id="bodyModalError" class="field-error hidden" role="alert"></div>
    <div class="grid-2">
      <div class="field"><label for="mWeight">Kilo (kg)</label><input id="mWeight" class="field-input mono" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" placeholder="98,5" value="${esc(todayEntry.weightKg ?? '')}" autocomplete="off" /></div>
      <div class="field"><label for="mWaist">Bel (cm)</label><input id="mWaist" class="field-input mono" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" placeholder="—" value="${esc(todayEntry.waistCm ?? '')}" autocomplete="off" /></div>
    </div>
    <div class="grid-3">
      <div class="field"><label for="mProtein">Protein (g)</label><input id="mProtein" class="field-input mono" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="${esc(prof.proteinGoalG)}" value="${esc(todayEntry.proteinG ?? '')}" autocomplete="off" /></div>
      <div class="field"><label for="mWater">Su (L)</label><input id="mWater" class="field-input mono" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" placeholder="${esc(prof.waterGoalL)}" value="${esc(todayEntry.waterL ?? '')}" autocomplete="off" /></div>
      <div class="field"><label for="mSteps">Adım</label><input id="mSteps" class="field-input mono" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="${esc(prof.stepsGoal)}" value="${esc(todayEntry.steps ?? '')}" autocomplete="off" /></div>
    </div>
    <div class="field"><label for="mNote">Not</label><input id="mNote" class="field-input" maxlength="200" placeholder="Opsiyonel" value="${esc(todayEntry.note || '')}" /></div>
    <details ${focusGoals ? 'open' : ''} style="margin:6px 0 12px;">
      <summary class="caption goals-summary-link">Günlük Hedefleri Düzenle</summary>
      <div class="grid-2" style="margin-top:10px; gap:8px;">
        <div class="field" style="margin:0;"><label for="gTargetW">Hedef Kilo</label><input id="gTargetW" class="field-input mono" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" placeholder="—" value="${esc(prof.targetWeightKg ?? '')}" autocomplete="off" /></div>
        <div class="field" style="margin:0;"><label for="gProtein">Protein (g)</label><input id="gProtein" class="field-input mono" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="175" value="${esc(prof.proteinGoalG ?? DEFAULT_MEASUREMENT_PROFILE.proteinGoalG)}" autocomplete="off" /></div>
        <div class="field" style="margin:0;"><label for="gWater">Su (L)</label><input id="gWater" class="field-input mono" type="text" inputmode="decimal" pattern="[0-9]*[.,]?[0-9]*" placeholder="3" value="${esc(prof.waterGoalL ?? DEFAULT_MEASUREMENT_PROFILE.waterGoalL)}" autocomplete="off" /></div>
        <div class="field" style="margin:0;"><label for="gSteps">Adım Hedefi</label><input id="gSteps" class="field-input mono" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="8500" value="${esc(prof.stepsGoal ?? DEFAULT_MEASUREMENT_PROFILE.stepsGoal)}" autocomplete="off" /></div>
      </div>
    </details>
    <button id="btnSaveBodyModal" class="btn btn-primary btn-block" type="button">Kaydet</button>
  `;

  const parseBounded = (raw, label, min, max) => {
    const trimmed = String(raw ?? '').trim();
    if (!trimmed) return { ok: true, value: null };
    const n = parseOptNum(trimmed);
    if (n === null || n < min || n > max) {
      return { ok: false, error: `${label} ${min} ile ${max} arasında olmalı.` };
    }
    return { ok: true, value: n };
  };

  body.querySelector('#btnSaveBodyModal').addEventListener('click', async () => {
    const errEl = body.querySelector('#bodyModalError');
    const checks = [
      ['weightKg', parseBounded(body.querySelector('#mWeight').value, 'Kilo (kg)', 30, 300)],
      ['waistCm', parseBounded(body.querySelector('#mWaist').value, 'Bel (cm)', 40, 220)],
      ['proteinG', parseBounded(body.querySelector('#mProtein').value, 'Protein (g)', 0, 500)],
      ['waterL', parseBounded(body.querySelector('#mWater').value, 'Su (L)', 0, 15)],
      ['steps', parseBounded(body.querySelector('#mSteps').value, 'Adım', 0, 100000)],
      ['targetWeightKg', parseBounded(body.querySelector('#gTargetW').value, 'Hedef Kilo (kg)', 30, 300)],
      ['proteinGoalG', parseBounded(body.querySelector('#gProtein').value, 'Protein hedefi (g)', 30, 400)],
      ['waterGoalL', parseBounded(body.querySelector('#gWater').value, 'Su hedefi (L)', 0.5, 10)],
      ['stepsGoal', parseBounded(body.querySelector('#gSteps').value, 'Adım hedefi', 500, 50000)],
    ];
    const bad = checks.find(([, r]) => !r.ok);
    if (bad) {
      if (errEl) {
        errEl.textContent = bad[1].error;
        errEl.classList.remove('hidden');
      }
      triggerHaptic('light');
      return;
    }
    if (errEl) errEl.classList.add('hidden');
    const map = Object.fromEntries(checks.map(([k, r]) => [k, r.value]));
    const nextTarget = map.targetWeightKg;
    const nextProteinGoal = map.proteinGoalG != null ? Math.round(map.proteinGoalG) : DEFAULT_MEASUREMENT_PROFILE.proteinGoalG;
    const nextWaterGoal = map.waterGoalL ?? DEFAULT_MEASUREMENT_PROFILE.waterGoalL;
    const nextStepsGoal = map.stepsGoal != null ? Math.round(map.stepsGoal) : DEFAULT_MEASUREMENT_PROFILE.stepsGoal;
    const curTarget = prof.targetWeightKg ?? null;
    const profileChanged =
      (nextTarget ?? null) !== (curTarget ?? null) ||
      nextProteinGoal !== prof.proteinGoalG ||
      nextWaterGoal !== prof.waterGoalL ||
      nextStepsGoal !== (prof.stepsGoal ?? DEFAULT_MEASUREMENT_PROFILE.stepsGoal);
    const profilePatch = profileChanged
      ? {
          targetWeightKg: nextTarget,
          proteinGoalG: nextProteinGoal,
          waterGoalL: nextWaterGoal,
          stepsGoal: nextStepsGoal,
        }
      : null;
    const entryPatch = {
      weightKg: map.weightKg,
      estimated: false,
      waistCm: map.waistCm,
      proteinG: map.proteinG != null ? Math.round(map.proteinG) : null,
      waterL: map.waterL != null ? Math.round(map.waterL * 100) / 100 : null,
      steps: map.steps != null ? Math.round(map.steps) : null,
      note: body.querySelector('#mNote').value.trim(),
    };
    closeModal('bodyModal');
    await saveTodayMeasurement(entryPatch, profilePatch);
  });

  openModal('bodyModal');
}

function renderBodyTab() {
  const el = document.getElementById('tab-body');
  el?.classList.remove('is-entering');
  if (isApexUI()) {
    renderApexBodyTab(getStudioCtx());
    return;
  }
  if (isAtelierUI()) {
    renderAtelierBodyTab(getStudioCtx());
    return;
  }
  const data = state.measurements || {
    profile: { ...DEFAULT_MEASUREMENT_PROFILE },
    entries: [],
  };
  const entries = [...(data.entries || [])].sort((a, b) => (b?.date || '').localeCompare(a?.date || ''));
  const today = todayStr();
  const todayEntry = entries.find((e) => e.date === today) || {};
  const latestWeight = entries.find((e) => toNum(e?.weightKg) > 0);
  const target = toNum(data.profile?.targetWeightKg) > 0
    ? toNum(data.profile.targetWeightKg)
    : null;
  const curW = latestWeight ? toNum(latestWeight.weightKg) : null;
  const diff = curW != null && target != null ? (curW - target).toFixed(1) : null;

  const curWater = toNum(todayEntry.waterL);
  const curProtein = Math.round(toNum(todayEntry.proteinG));
  const curSteps = Math.round(toNum(todayEntry.steps));
  const waterGoal = toNum(data.profile?.waterGoalL) || DEFAULT_MEASUREMENT_PROFILE.waterGoalL;
  const proteinGoal = toNum(data.profile?.proteinGoalG) || DEFAULT_MEASUREMENT_PROFILE.proteinGoalG;
  const stepsGoal = toNum(data.profile?.stepsGoal) || DEFAULT_MEASUREMENT_PROFILE.stepsGoal;
  const waterPct = Math.min(100, Math.round((curWater / waterGoal) * 100));
  const proteinPct = Math.min(100, Math.round((curProtein / proteinGoal) * 100));
  const stepsPct = Math.min(100, Math.round((curSteps / stepsGoal) * 100));

  el.innerHTML = `
    <div class="surface">
      <div class="row-between">
        <span class="card-head-ico caption" style="font-weight:700; text-transform:uppercase; letter-spacing:0.05em;">${ICONS.scale}<span>Kilo</span></span>
        <button id="btnEditBodyGoals" class="cal-stat-pill" type="button" style="background:var(--surface-2); color:var(--text-2); border:1px solid var(--hairline); cursor:pointer;">${target ? `Hedef ${esc(target)} kg` : 'Hedef Belirle'}</button>
      </div>
      <div class="weight-figure">
        <span class="weight-num">${curW != null ? curW.toFixed(1) : '—'}</span>
        <span class="caption" style="font-size:15px; font-weight:700;">kg</span>
        ${diff != null ? `<span class="caption mono" style="margin-left:auto; color:${Number(diff) > 0 ? 'var(--text-2)' : 'var(--green-text)'};">${Number(diff) > 0 ? `${diff} kg kaldı` : 'Hedefte'}</span>` : ''}
      </div>
      ${buildWeightSparkline(entries, target)}
    </div>

    <div class="metric-pair">
      ${renderActivityRingCard({
        title: `${ICONS.water}<span>Su</span>`,
        displayVal: `${curWater.toFixed(1)}L`,
        goalLabel: `/ ${esc(waterGoal)} L`,
        pct: waterPct,
        colorCls: 'blue',
        btnId: 'btnQuickWater',
        btnLabel: '+0.5 L',
      })}
      ${renderActivityRingCard({
        title: `${ICONS.flame}<span>Protein</span>`,
        displayVal: `${curProtein}g`,
        goalLabel: `/ ${esc(proteinGoal)} g`,
        pct: proteinPct,
        colorCls: 'green',
        btnId: 'btnQuickProtein',
        btnLabel: '+30 g',
      })}
    </div>

    <div class="surface" style="margin-bottom:14px; padding:12px 14px;">
      <div class="row-between" style="margin-bottom:8px;">
        <div>
          <div class="caption" style="font-weight:700; text-transform:uppercase; letter-spacing:0.05em;">Günlük Adım</div>
          <div class="mono" style="font-size:17px; font-weight:800; margin-top:2px;">${curSteps.toLocaleString('tr-TR')} <span class="caption">/ ${stepsGoal.toLocaleString('tr-TR')}</span></div>
        </div>
        <button id="btnQuickSteps" class="btn btn-tinted btn-sm" type="button">+1.500 adım</button>
      </div>
      <div style="height:6px; border-radius:999px; background:var(--surface-2); overflow:hidden;">
        <div style="height:100%; width:${stepsPct}%; background:var(--amber); border-radius:999px; transition:width 0.25s ease;"></div>
      </div>
    </div>

    <button id="btnOpenBodyModal" class="btn btn-primary btn-block" style="margin-bottom:16px;" type="button">${ICONS.plus}<span>Ölçüm Gir</span></button>

    <div class="section-title">Geçmiş</div>
    <div class="inset-list">
      ${entries.length === 0 ? '<div class="inset-row static caption">Henüz ölçüm kaydı yok — yukarıdaki Ölçüm Gir butonuyla ilk sabah tartımını ekleyebilirsin.</div>' : entries.slice(0, 15).map((e) => `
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
  `;

  el.querySelector('#btnQuickWater')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ waterL: Math.round((curWater + 0.5) * 100) / 100 });
  });
  el.querySelector('#btnQuickProtein')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ proteinG: curProtein + 30 });
  });
  el.querySelector('#btnQuickSteps')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    saveTodayMeasurement({ steps: curSteps + 1500 });
  });
  el.querySelector('#btnOpenBodyModal')?.addEventListener('click', () => openBodyModal(false));
  el.querySelector('#btnEditBodyGoals')?.addEventListener('click', () => openBodyModal(true));
}

// ---------------- TAB 4: AYARLAR ----------------

function renderThemesModalBody() {
  const body = document.getElementById('themesModalBody');
  const sub = document.getElementById('themesModalSub');
  if (!body) return;
  const activeMeta = getActiveThemeMeta();
  const curTheme = activeMeta.id;
  const uiLabel = UI_LABELS[getActiveUiMode()] || 'Atelier';
  if (sub) sub.textContent = `Arayüz: ${uiLabel} · Renk: ${activeMeta.name}`;

  body.innerHTML = `
    ${renderUiModeSwitcherHTML(state.config.ui)}
    <div class="ui-switch-head" style="margin-top:4px;">
      <span class="ui-switch-title">Renk Temaları</span>
      <span class="caption">${THEMES.length} tema</span>
    </div>
    <div class="theme-grid" style="padding:2px 0 8px;">
      ${THEMES.map((t) => `
        <button class="theme-card ${curTheme === t.id ? 'active' : ''}" type="button" data-pick-theme="${t.id}">
          <div class="theme-swatch" style="background:${t.bg}; border-color:${t.id === 'manifesto' ? '#0a0a0c' : (t.id === 'daylight' ? 'rgba(15,17,22,0.14)' : 'rgba(255,255,255,0.12)')};">
            <div class="theme-swatch-bars">
              <span class="theme-swatch-bar" style="width:82%; background:${t.bar};"></span>
              <span class="theme-swatch-bar" style="width:52%; background:${t.bar}; opacity:0.42;"></span>
            </div>
            <span class="theme-swatch-dot" style="background:${t.accent}; ${t.id === 'manifesto' ? 'border-radius:0;' : ''}"></span>
          </div>
          <div>
            <div class="theme-card-name">
              <span>${esc(t.name)}</span>
              ${curTheme === t.id ? '<span class="theme-check">✓</span>' : ''}
            </div>
            <div class="theme-card-sub">${esc(t.sub)}</div>
          </div>
        </button>
      `).join('')}
    </div>
  `;

  bindUiModeSwitcher(body, setUiMode);

  body.querySelectorAll('[data-pick-theme]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = btn.dataset.pickTheme;
      if (state.config.theme === next) return;
      state.config.theme = next;
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
      applyAppearance();
      triggerHaptic('light');
      playTapPop();
      renderAll();
      renderThemesModalBody();
      showToast(`Tema: ${getActiveThemeMeta().name}`);
    });
  });
}

function openThemesModal() {
  renderThemesModalBody();
  openModal('themesModal');
}

function renderSettingsTab() {
  const el = document.getElementById('tab-settings');
  el?.classList.remove('is-entering');
  const connected = hasGitHubConfig();
  const showForm = Boolean(state.ghFormOpen);
  const pendingCount = (state.pending.sessions?.length || 0) + (state.pending.workouts ? 1 : 0) + (state.pending.measurements ? 1 : 0) + (state.pending.catalog ? 1 : 0);
  const restChoices = [60, 90, 120, 150];

  const activeTheme = getActiveThemeMeta();
  const motionOn = state.config.motion !== false;
  const tipsOn = state.config.showTips !== false;
  const favTipsCount = (state.tipsFavs || []).length;

  el.innerHTML = `
    ${renderUiModeSwitcherHTML(state.config.ui)}
    <div class="section-title">Görünüm</div>
    <div class="inset-list">
      <button class="inset-row" id="btnSettingsThemes" type="button">
        <div>
          <div class="row-title">Temalar & Arayüz</div>
          <div class="row-sub">${THEMES.length} renk teması · ${UI_MODES.length} arayüz tasarımı</div>
        </div>
        <span class="row-right">
          <span class="theme-row-pill">
            <span class="theme-row-dot" style="background:${activeTheme.accent}; ${activeTheme.id === 'manifesto' ? 'border-radius:0;' : ''}"></span>
            <span>${esc(activeTheme.name)}</span>
          </span>
          ${SVG_CHEV}
        </span>
      </button>
      <label class="inset-row static switch-row" for="swMotion">
        <div>
          <div class="row-title">Canlı Hareketler</div>
          <div class="row-sub">Tema arka planı, anatomi nefesi, sayaç & PR efektleri</div>
        </div>
        <span class="switch"><input type="checkbox" id="swMotion" ${motionOn ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      <label class="inset-row static switch-row" for="swShowTips">
        <div>
          <div class="row-title">Ana Sayfada Püf Noktası</div>
          <div class="row-sub">Her açılışta 50 püf noktasından rastgele biri</div>
        </div>
        <span class="switch"><input type="checkbox" id="swShowTips" ${tipsOn ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      <button class="inset-row" id="btnSettingsTips" type="button">
        <div>
          <div class="row-title">50 Püf Noktası & Favoriler</div>
          <div class="row-sub">${BUILTIN_TIPS.length + (state.tipsCustom?.length || 0)} püf noktası${favTipsCount ? ` · ${favTipsCount} favori` : ''}</div>
        </div>
        <span class="row-right">${SVG_CHEV}</span>
      </button>
      <button class="inset-row" id="btnSettingsRoutines" type="button">
        <div>
          <div class="row-title">Rutin Oluştur & Düzenle</div>
          <div class="row-sub">${(state.catalog?.templates || []).length} kayıtlı rutin</div>
        </div>
        <span class="row-right">${SVG_CHEV}</span>
      </button>
    </div>

    <div class="section-title">Dinlenme &amp; Hacim Motoru</div>
    <div class="surface" style="padding:12px;">
      <div class="segmented">
        ${restChoices.map((s) => `
          <button class="seg-btn ${Number(state.config.restSec) === s ? 'active' : ''}" type="button" data-rest-sec="${s}">${s === 120 ? '2 dk' : `${s}s`}</button>
        `).join('')}
      </div>
    </div>

    <div class="inset-list">
      <label class="inset-row static switch-row" for="swAutoRest">
        <div>
          <div class="row-title">Akıllı Dinlenme Süresi</div>
          <div class="row-sub">Bileşik ${Number(state.config.restSec) || 120}s · İzolasyon ${Math.max(60, Math.min(90, (Number(state.config.restSec) || 120) - 30))}s · Isınma 60s · Drop 25s</div>
        </div>
        <span class="switch"><input type="checkbox" id="swAutoRest" ${state.config.autoRest !== false ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      <label class="inset-row static switch-row" for="swPairDbVol">
        <div>
          <div class="row-title">Çift Dambıl Hacmi (×2)</div>
          <div class="row-sub">Çift el dambıl setlerinde tonajı toplam yük üzerinden hesaplar</div>
        </div>
        <span class="switch"><input type="checkbox" id="swPairDbVol" ${state.config.pairDumbbellVolume !== false ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      <label class="inset-row static switch-row" for="swWake">
        <div>
          <div class="row-title">Ekranı Açık Tut</div>
          <div class="row-sub">Dinlenme bitene kadar kilitlenmeyi önler</div>
        </div>
        <span class="switch"><input type="checkbox" id="swWake" ${state.config.wakeLock ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      <label class="inset-row static switch-row" for="swSound">
        <div>
          <div class="row-title">Ses Efektleri</div>
          <div class="row-sub">Set onayı, PR ve dinlenme uyarıları</div>
        </div>
        <span class="switch"><input type="checkbox" id="swSound" ${state.config.sound ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      ${state.config.sound ? `
        <div class="sound-sub-row">
          <div class="sound-sub-controls">
            <div class="segmented" role="group" aria-label="Ses modu">
              <button class="seg-btn ${getSoundMode() === 'ambient' ? 'active' : ''}" type="button" data-sound-mode="ambient">Müzik Dostu</button>
              <button class="seg-btn ${getSoundMode() === 'playback' ? 'active' : ''}" type="button" data-sound-mode="playback">Sessiz Modu Aş</button>
            </div>
            <button id="btnTestSound" class="btn btn-tinted btn-sm" style="min-height:40px; padding:0 12px; flex-shrink:0;" type="button">Sesi Test Et</button>
          </div>
          <div class="row-sub">${getSoundMode() === 'playback' ? 'iPhone sessiz modda bile çalar (arka plan müziğini duraklatabilir)' : 'Arkadaki müzik/YouTube durmaz (iPhone sessizdeyse kısıtlanabilir)'}</div>
        </div>
      ` : ''}
      <label class="inset-row static switch-row" for="swHaptic">
        <div>
          <div class="row-title">Dokunsal Geri Bildirim</div>
          <div class="row-sub">Hafif titreşim (iOS & Android)</div>
        </div>
        <span class="switch"><input type="checkbox" id="swHaptic" ${state.config.haptic ? 'checked' : ''} /><span class="slider"></span></span>
      </label>
      <div class="inset-row static">
        <div>
          <div class="row-title">KADANS Bildirimleri</div>
          <div class="row-sub">${(() => {
            if (isNativeWebPushActive()) {
              return esc(`Aktif · ${getPushProviderLabel(state.webPushSub?.endpoint)}${state.webPushDiag ? ` · ${state.webPushDiag}` : ''}`);
            }
            if (isIOSDevice() && !isStandalonePWA()) return 'iPhone’da Ana Ekrana Ekle üzerinden aç';
            if (typeof Notification !== 'undefined' && Notification.permission === 'denied') return 'İzin engelli — iPhone Ayarlar → Bildirimler → KADANS';
            if (!supportsNativeWebPush()) return 'Bu tarayıcı yerel web bildirimini desteklemiyor';
            return esc(state.webPushDiag || 'Kendi logosuyla kilit ekranı bildirimi (ntfy gerekmez)');
          })()}</div>
        </div>
        ${isNativeWebPushActive()
          ? `<button id="btnDisableWebPush" class="btn btn-tinted btn-sm" style="min-height:40px; padding:0 14px;" type="button" ${state.webPushBusy ? 'disabled' : ''}>Kapat</button>`
          : `<button id="btnEnableWebPush" class="btn btn-primary btn-sm" style="min-height:40px; padding:0 16px;" type="button" ${state.webPushBusy ? 'disabled' : ''}>${state.webPushBusy ? '…' : 'Aç'}</button>`}
      </div>
      ${isNativeWebPushActive() ? `
        <div class="sound-sub-row">
          <div class="sound-sub-controls push-sub-actions">
            <button id="btnTestWebPushNow" class="btn btn-primary btn-sm" style="min-height:40px; padding:0 12px;" type="button">Anında Test</button>
            <button id="btnTestWebPush" class="btn btn-tinted btn-sm" style="min-height:40px; padding:0 12px;" type="button">Kilit Ekranı (5s)</button>
            <button id="btnRefreshWebPush" class="btn btn-tinted btn-sm" style="min-height:40px; padding:0 12px;" type="button" ${state.webPushBusy ? 'disabled' : ''}>Yenile</button>
          </div>
          <div class="row-sub">Anında Test gerçek teslimatı doğrular; abonelik eskidiyse otomatik yeniler.</div>
        </div>
        <label class="inset-row static switch-row" for="swKeepPushFg">
          <div>
            <div class="row-title">Ekran Açıkken de Bildirim</div>
            <div class="row-sub">Ekran kilitli olmasa da (sessiz mod / Apple Watch) sistem bildirimi gönderir</div>
          </div>
          <span class="switch"><input type="checkbox" id="swKeepPushFg" ${state.config.keepPushForeground ? 'checked' : ''} /><span class="slider"></span></span>
        </label>
      ` : ''}
      <button class="inset-row" id="btnToggleNtfyForm" type="button">
        <div>
          <div class="row-title">Bildirim Anahtarı & Yedek (ntfy)</div>
          <div class="row-sub">${state.config.pushApiKey ? 'Push anahtarı kayıtlı' : (cleanNtfyTopic(state.config.ntfyTopic) ? (isNativeWebPushActive() ? 'Yedek · KADANS bildirimi öncelikli' : esc(cleanNtfyTopic(state.config.ntfyTopic))) : 'İsteğe bağlı güvenlik anahtarı veya ntfy')}</div>
        </div>
        <span class="row-right ${cleanNtfyTopic(state.config.ntfyTopic) && !isNativeWebPushActive() ? 'positive' : ''}">${state.ntfyFormOpen ? 'Kapat' : 'Düzenle'} ${SVG_CHEV}</span>
      </button>
      ${state.ntfyFormOpen ? `
        <div class="inset-expand">
          <div class="field">
            <label for="cfgPushApiKey">Push Worker Anahtarı (opsiyonel)</label>
            <div style="display:flex; gap:8px;">
              <input id="cfgPushApiKey" class="field-input mono" type="password" placeholder="${state.config.pushApiKey ? 'Kayıtlı — değiştirmek için yeni anahtar gir' : 'X-Kadans-Key (Worker secret varsa)'}" value="" autocomplete="off" />
              ${state.config.pushApiKey ? `<button id="btnClearPushKey" class="btn btn-danger-ghost btn-sm" style="height:43px; flex-shrink:0;" type="button">Kaldır</button>` : ''}
            </div>
          </div>
          <div class="field">
            <label for="cfgNtfyTopic">ntfy Kanal Adı</label>
            <div style="display:flex; gap:8px;">
              <input id="cfgNtfyTopic" class="field-input mono" placeholder="kadans-..." value="${esc(state.config.ntfyTopic || '')}" autocomplete="off" />
              <button id="btnGenNtfy" class="btn btn-tinted btn-sm" style="height:43px; flex-shrink:0;" type="button">Oluştur</button>
            </div>
          </div>
          <div class="grid-2">
            <button id="btnSaveNtfy" class="btn btn-primary btn-sm" style="height:42px;" type="button">Kaydet</button>
            <button id="btnTestNtfy" class="btn btn-tinted btn-sm" style="height:42px;" type="button">ntfy Test (10s)</button>
          </div>
        </div>
      ` : ''}
      <button class="inset-row" id="btnToggleAiForm" type="button">
        <div>
          <div class="row-title">AI Asistan (Ekran Okuma &amp; Koç)</div>
          <div class="row-sub">${state.config.geminiApiKey ? 'Kişisel Gemini anahtarı aktif (yalnızca bu cihazda)' : 'Koşu bandı fotoğrafı okuma ve AI Seans Koçu'}</div>
        </div>
        <span class="row-right ${state.config.geminiApiKey ? 'positive' : ''}">${state.aiFormOpen ? 'Kapat' : (state.config.geminiApiKey ? 'Düzenle' : 'Ayarla')} ${SVG_CHEV}</span>
      </button>
      ${state.aiFormOpen ? `
        <div class="inset-expand" style="border-bottom:none;">
          <div class="field">
            <label for="cfgGeminiKey">Gemini API Anahtarı (opsiyonel · sadece yerel saklanır)</label>
            <div style="display:flex; gap:8px;">
              <input id="cfgGeminiKey" class="field-input mono" type="password" placeholder="${state.config.geminiApiKey ? 'Kayıtlı — değiştirmek için yenisini gir' : 'AIza...'}" value="" autocomplete="off" />
              ${state.config.geminiApiKey ? `<button id="btnClearGeminiKey" class="btn btn-danger-ghost btn-sm" style="height:43px; flex-shrink:0;" type="button">Kaldır</button>` : ''}
            </div>
          </div>
          <div class="caption" style="margin-bottom:8px; color:var(--text-3);">Anahtar repoya veya JSON yedeğe asla yazılmaz. Girilmezse Worker üzerinden veya çevrimdışı akıllı koç moduyla çalışır.</div>
          <button id="btnSaveGeminiKey" class="btn btn-primary btn-sm btn-block" style="height:42px;" type="button">Kaydet</button>
        </div>
      ` : ''}
    </div>

    <div class="section-title">Yedekleme &amp; Bulut</div>
    <div class="inset-list">
      <button id="btnExportCSV" class="inset-row" type="button">
        <div>
          <div class="row-title">CSV İndir (Excel / Strong)</div>
          <div class="row-sub">Tüm antrenman geçmişini tablo formatında dışa aktar</div>
        </div>
        <span class="row-right">${SVG_CHEV}</span>
      </button>
      <button id="btnExportJSON" class="inset-row" type="button">
        <div>
          <div class="row-title">JSON Yedek İndir</div>
          <div class="row-sub">Antrenman, rutin, ölçüm ve notların tam yedeği</div>
        </div>
        <span class="row-right">${SVG_CHEV}</span>
      </button>
      <button id="btnImportJSON" class="inset-row" type="button">
        <div>
          <div class="row-title">JSON Yedek Geri Yükle</div>
          <div class="row-sub">Önceki yedek dosyasından verilerini aktar</div>
        </div>
        <span class="row-right">${SVG_CHEV}</span>
      </button>
      <input id="importJsonInput" type="file" accept=".json,application/json" class="hidden" />
      <button class="inset-row" id="btnToggleGhForm" type="button">
        <div>
          <div class="row-title">${connected ? `${esc(state.config.owner)}/${esc(state.config.repo)}` : 'GitHub Bulut Senkronizasyonu'}</div>
          <div class="row-sub">${connected ? 'Bağlı · Otomatik yedekleme aktif' : 'İsteğe bağlı · Veriler bu cihazda saklanır'}</div>
        </div>
        <span class="row-right ${connected ? 'positive' : 'accent'}">${showForm ? 'Kapat' : (connected ? 'Düzenle' : 'Bağla')} ${SVG_CHEV}</span>
      </button>
      ${showForm ? `
        <div class="inset-expand">
          <div class="grid-2">
            <div class="field"><label for="cfgOwner">Kullanıcı</label><input id="cfgOwner" class="field-input" placeholder="kullanici-adi" value="${esc(state.config.owner || '')}" /></div>
            <div class="field"><label for="cfgRepo">Repo</label><input id="cfgRepo" class="field-input" placeholder="workout" value="${esc(state.config.repo || '')}" /></div>
          </div>
          <div class="field"><label for="cfgBranch">Branch</label><input id="cfgBranch" class="field-input" placeholder="main" value="${esc(state.config.branch || 'main')}" /></div>
          <div class="field">
            <label for="cfgToken">Fine-Grained Token</label>
            <div style="display:flex; gap:8px;">
              <input id="cfgToken" class="field-input mono" type="password" placeholder="${state.config.token ? 'Token kayıtlı — değiştirmek için yenisini gir' : 'github_pat_...'}" value="" autocomplete="off" />
              ${state.config.token ? `<button id="btnClearGhToken" class="btn btn-danger-ghost btn-sm" style="height:43px; flex-shrink:0;" type="button">Kaldır</button>` : ''}
            </div>
          </div>
          <button id="btnSaveConfig" class="btn btn-primary btn-block" type="button">Kaydet & Bağlan</button>
        </div>
      ` : ''}
      ${connected ? `
        <button id="btnPull" class="inset-row" type="button">
          <span class="row-title">Verileri Yenile</span>
          <span class="row-right">${SVG_CHEV}</span>
        </button>
        <button id="btnPush" class="inset-row" type="button">
          <span class="row-title">Bekleyenleri Gönder</span>
          <span class="row-right mono">${pendingCount} ${SVG_CHEV}</span>
        </button>
      ` : ''}
      <button id="btnForceUpdate" class="inset-row" type="button">
        <span class="row-title">Uygulamayı Güncelle</span>
        <span class="row-right accent">Yenile ${SVG_CHEV}</span>
      </button>
    </div>
    ${(() => {
      const st = estimateStorageStats(state.workouts);
      return `<div class="caption mono" style="text-align:center; padding:8px 0 4px; color:var(--text-3);">KADANS v49 · ${UI_LABELS[getActiveUiMode()] || 'Atelier'} · ${st.workoutCount} seans${st.idbSupported ? ' · IDB Arşiv Aktif' : ''}</div>`;
    })()}
  `;

  bindUiModeSwitcher(el, setUiMode);

  el.querySelector('#btnEnableWebPush')?.addEventListener('click', () => {
    triggerHaptic('light');
    enableNativeWebPush();
  });

  el.querySelector('#btnDisableWebPush')?.addEventListener('click', () => {
    triggerHaptic('light');
    disableNativeWebPush();
  });

  el.querySelector('#btnRefreshWebPush')?.addEventListener('click', () => {
    triggerHaptic('light');
    enableNativeWebPush();
  });

  el.querySelector('#swKeepPushFg')?.addEventListener('change', (e) => {
    state.config.keepPushForeground = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    triggerHaptic('light');
    showToast(
      e.target.checked
        ? 'Ekran açıkken de sistem bildirimi gönderilecek'
        : 'Ekran açıkken çift bildirim önleme aktif'
    );
  });

  el.querySelector('#btnTestWebPushNow')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    btn.disabled = true;
    triggerHaptic('light');
    const res = await testNativeWebPush(0);
    if (res.ok) {
      showToast(
        res.resubscribed
          ? 'Abonelik yenilendi ve bildirim gönderildi!'
          : 'Anında bildirim gönderildi — üstten gelmeli!',
        4000
      );
    } else {
      showToast(
        res.upstreamStatus
          ? `Bildirim reddedildi (Kod ${res.upstreamStatus}) — Yenile’ye bas`
          : (res.error || 'Bildirim gönderilemedi — Yenile’ye bas'),
        4800
      );
    }
    renderSettingsTab();
  });

  el.querySelector('#btnTestWebPush')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    btn.disabled = true;
    triggerHaptic('light');
    const res = await testNativeWebPush(5);
    if (res.ok) {
      showToast(
        res.resubscribed
          ? 'Abonelik yenilendi · 5 sn içinde gelecek — ekranı kilitle!'
          : '5 sn içinde gelecek — şimdi ekranı kilitle!',
        4000
      );
    } else {
      showToast(
        res.upstreamStatus
          ? `Bildirim reddedildi (Kod ${res.upstreamStatus}) — Yenile’ye bas`
          : (res.error || 'Test bildirimi gönderilemedi — Yenile’ye bas'),
        4800
      );
    }
    renderSettingsTab();
  });

  el.querySelector('#btnSettingsThemes')?.addEventListener('click', () => {
    triggerHaptic('light');
    openThemesModal();
  });

  el.querySelector('#swMotion')?.addEventListener('change', (e) => {
    state.config.motion = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    applyAppearance();
    triggerHaptic('light');
    showToast(e.target.checked ? 'Canlı hareketler açıldı' : 'Sade mod aktif');
  });

  el.querySelector('#swShowTips')?.addEventListener('change', (e) => {
    state.config.showTips = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    triggerHaptic('light');
    renderWorkoutTab();
    showToast(e.target.checked ? 'Ana sayfa ipucu açıldı' : 'Ana sayfa ipucu gizlendi');
  });

  el.querySelector('#btnSettingsTips')?.addEventListener('click', () => {
    triggerHaptic('light');
    openTipsModal();
  });

  el.querySelector('#btnSettingsRoutines')?.addEventListener('click', () => {
    triggerHaptic('light');
    openRoutineModal();
  });

  el.querySelectorAll('[data-rest-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.config.restSec = Number(btn.dataset.restSec);
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
      triggerHaptic('light');
      renderSettingsTab();
    });
  });

  el.querySelector('#swAutoRest')?.addEventListener('change', (e) => {
    state.config.autoRest = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    triggerHaptic('light');
    showToast(e.target.checked ? 'Akıllı dinlenme aktif' : 'Sabit dinlenme süresi aktif');
  });

  el.querySelector('#swPairDbVol')?.addEventListener('change', (e) => {
    state.config.pairDumbbellVolume = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    triggerHaptic('light');
    renderWorkoutTab();
    renderHistoryTab();
    showToast(e.target.checked ? 'Çift dambıl hacmi (×2) aktif' : 'Tek el dambıl hacmi aktif');
  });

  el.querySelector('#swWake')?.addEventListener('change', (e) => {
    state.config.wakeLock = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
  });

  el.querySelector('#swSound')?.addEventListener('change', (e) => {
    state.config.sound = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    if (e.target.checked) {
      unlockAudio();
      playTapPop();
    }
    renderSettingsTab();
  });

  el.querySelectorAll('[data-sound-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.soundMode === 'playback' ? 'playback' : 'ambient';
      state.config.soundMode = mode;
      state.chimeUnlocked = false;
      saveJSON(STORAGE_KEYS.CONFIG, state.config);
      applyAudioSessionMode();
      unlockAudio();
      playTapPop();
      triggerHaptic('light');
      renderSettingsTab();
    });
  });

  el.querySelector('#btnTestSound')?.addEventListener('click', () => {
    unlockAudio();
    playCountdownTick(1);
    setTimeout(() => {
      playChime();
    }, 240);
    showToast(
      getSoundMode() === 'playback'
        ? 'Zil çalındı · Sessiz modu aşma aktif'
        : 'Zil çalındı · Duymadıysan "Sessiz Modu Aş"ı seç',
      3800
    );
  });

  el.querySelector('#swHaptic')?.addEventListener('change', (e) => {
    state.config.haptic = e.target.checked;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    if (e.target.checked) triggerHaptic('light');
  });

  el.querySelector('#btnToggleNtfyForm')?.addEventListener('click', () => {
    state.ntfyFormOpen = !state.ntfyFormOpen;
    renderSettingsTab();
  });

  el.querySelector('#btnToggleAiForm')?.addEventListener('click', () => {
    state.aiFormOpen = !state.aiFormOpen;
    renderSettingsTab();
  });

  el.querySelector('#btnClearGeminiKey')?.addEventListener('click', () => {
    state.config.geminiApiKey = '';
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    renderSettingsTab();
    showToast('Gemini anahtarı kaldırıldı');
  });

  el.querySelector('#btnSaveGeminiKey')?.addEventListener('click', () => {
    const val = el.querySelector('#cfgGeminiKey')?.value.trim() || '';
    if (val) state.config.geminiApiKey = val;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    state.aiFormOpen = false;
    triggerHaptic('light');
    renderSettingsTab();
    showToast(state.config.geminiApiKey ? 'AI Asistan anahtarı kaydedildi' : 'AI ayarları güncellendi');
  });

  el.querySelector('#btnClearPushKey')?.addEventListener('click', () => {
    state.config.pushApiKey = '';
    pushAuthWarnedOnce = false;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    renderSettingsTab();
    showToast('Push Worker anahtarı kaldırıldı');
  });

  el.querySelector('#btnGenNtfy')?.addEventListener('click', () => {
    const bytes = new Uint8Array(12);
    crypto.getRandomValues(bytes);
    const rand = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    const topic = `kadans-${rand}`;
    el.querySelector('#cfgNtfyTopic').value = topic;
  });

  el.querySelector('#btnSaveNtfy')?.addEventListener('click', () => {
    const topic = cleanNtfyTopic(el.querySelector('#cfgNtfyTopic').value);
    const keyInput = el.querySelector('#cfgPushApiKey')?.value.trim() || '';
    state.config.ntfyTopic = topic;
    if (keyInput) {
      state.config.pushApiKey = keyInput;
      pushAuthWarnedOnce = false;
    }
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    state.ntfyFormOpen = false;
    renderSettingsTab();
    showToast('Bildirim ayarları kaydedildi');
  });

  el.querySelector('#btnTestNtfy')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.disabled) return;
    const topic = cleanNtfyTopic(el.querySelector('#cfgNtfyTopic').value);
    if (!topic) {
      showToast('Önce kanal adı gir veya Oluştur\'a bas');
      return;
    }
    btn.disabled = true;
    state.config.ntfyTopic = topic;
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    const ok = await scheduleNtfyPush(10, '', 'Test başarılı! Kilit ekranı bildirimi çalışıyor.', 'workout-test');
    if (ok) {
      showToast('10 sn sonrası ayarlandı — ekranı kilitle!');
    } else {
      showToast('ntfy.sh bağlantı hatası');
    }
    setTimeout(() => { btn.disabled = false; }, 3500);
  });

  el.querySelector('#btnToggleGhForm')?.addEventListener('click', () => {
    state.ghFormOpen = !state.ghFormOpen;
    renderSettingsTab();
  });

  el.querySelector('#btnClearGhToken')?.addEventListener('click', () => {
    state.config.token = '';
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    refreshSyncIndicator();
    renderSettingsTab();
    showToast('GitHub tokeni kaldırıldı');
  });

  el.querySelector('#btnSaveConfig')?.addEventListener('click', async () => {
    const nextOwner = el.querySelector('#cfgOwner').value.trim();
    const nextRepo = el.querySelector('#cfgRepo').value.trim();
    const nextBranch = el.querySelector('#cfgBranch').value.trim() || 'main';
    const nextToken = el.querySelector('#cfgToken').value.trim();
    state.config.owner = nextOwner;
    state.config.repo = nextRepo;
    state.config.branch = nextBranch;
    if (nextToken) state.config.token = nextToken;
    else if (!nextOwner && !nextRepo) state.config.token = '';
    saveJSON(STORAGE_KEYS.CONFIG, state.config);
    refreshSyncIndicator();
    if (hasGitHubConfig()) {
      const ok = await pullFromGitHub(false);
      if (ok) {
        state.ghFormOpen = false;
        renderSettingsTab();
      }
    } else {
      state.ghFormOpen = false;
      renderSettingsTab();
      showToast('Bağlantı bilgileri güncellendi');
    }
  });

  el.querySelector('#btnPull')?.addEventListener('click', () => pullFromGitHub(false));
  el.querySelector('#btnPush')?.addEventListener('click', () => pushPendingToGitHub(false));

  el.querySelector('#btnExportCSV')?.addEventListener('click', () => {
    const csvText = workoutsToCSV(state.workouts || []);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kadans_antrenmanlar_${todayStr()}.csv`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    triggerHaptic('light');
    showToast('CSV dosyası indirildi');
  });

  el.querySelector('#btnExportJSON')?.addEventListener('click', () => {
    const payload = {
      version: 1,
      app: 'KADANS',
      exportedAt: new Date().toISOString(),
      workouts: state.workouts || [],
      measurements: state.measurements || null,
      catalog: state.catalog || null,
      exNotes: state.exNotes || {},
      tipsFavs: state.tipsFavs || [],
      tipsCustom: state.tipsCustom || [],
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kadans_yedek_${todayStr()}.json`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast('Yedek dosyası indirildi');
  });

  const importInput = el.querySelector('#importJsonInput');
  el.querySelector('#btnImportJSON')?.addEventListener('click', () => {
    importInput?.click();
  });
  importInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
    if (file.size > MAX_IMPORT_BYTES) {
      showToast('Dosya çok büyük (maks 5 MB)');
      importInput.value = '';
      return;
    }
    const isPlainObj = (v) => Boolean(v && typeof v === 'object' && !Array.isArray(v));
    const safeNumOrNull = (v) => (v == null || v === '' ? null : (Number.isFinite(Number(v)) ? Number(v) : null));
    const validZones = (arr) => (Array.isArray(arr) ? arr.filter((z) => typeof z === 'string' && Object.prototype.hasOwnProperty.call(MUSCLE_TR, z)) : []);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!isPlainObj(parsed)) {
        showToast('Geçersiz yedek dosyası');
        return;
      }

      let cleanWorkouts = null;
      if (parsed.workouts !== undefined) {
        if (!Array.isArray(parsed.workouts)) {
          showToast('Geçersiz antrenman verisi');
          return;
        }
        const okWorkouts = [];
        for (const w of parsed.workouts) {
          if (!isPlainObj(w) || !Array.isArray(w.exercises)) {
            showToast('Geçersiz antrenman kaydı');
            return;
          }
          const cleanExercises = [];
          for (const ex of w.exercises) {
            if (!isPlainObj(ex) || typeof ex.name !== 'string' || !Array.isArray(ex.sets)) {
              showToast('Geçersiz hareket kaydı');
              return;
            }
            const cleanSets = ex.sets
              .filter(isPlainObj)
              .map((s) => {
                const st = normalizeSetType(s);
                return {
                  weight: Number.isFinite(Number(s.weight)) ? Number(s.weight) : 0,
                  reps: Number.isFinite(Number(s.reps)) ? Math.round(Number(s.reps)) : 0,
                  warmup: st === 'warmup',
                  ...(st === 'drop' || st === 'failure' ? { setType: st } : {}),
                  done: s.done !== false,
                };
              });
            const exRpe = safeNumOrNull(ex.rpe);
            cleanExercises.push({
              name: ex.name.slice(0, 120),
              ...(exRpe != null && exRpe >= 5 && exRpe <= 10 ? { rpe: exRpe } : {}),
              sets: cleanSets,
            });
          }
          const cleanCardio = isPlainObj(w.cardio)
            ? {
                type: String(w.cardio.type || 'Eğimli Yürüyüş').slice(0, 60),
                durationMin: Number.isFinite(Number(w.cardio.durationMin)) ? Number(w.cardio.durationMin) : 0,
                distanceKm: Number.isFinite(Number(w.cardio.distanceKm)) ? Number(w.cardio.distanceKm) : 0,
                elevationM: Number.isFinite(Number(w.cardio.elevationM)) ? Number(w.cardio.elevationM) : 0,
                ...(Number.isFinite(Number(w.cardio.inclinePct)) && Number(w.cardio.inclinePct) > 0
                  ? { inclinePct: Number(w.cardio.inclinePct) }
                  : {}),
                ...(Number.isFinite(Number(w.cardio.speedKmh)) && Number(w.cardio.speedKmh) > 0
                  ? { speedKmh: Number(w.cardio.speedKmh) }
                  : {}),
                ...(Number.isFinite(Number(w.cardio.calories)) && Number(w.cardio.calories) > 0
                  ? { calories: Number(w.cardio.calories) }
                  : {}),
              }
            : null;
          okWorkouts.push({
            id: String(w.id || `${w.date || todayStr()}_${okWorkouts.length}`).slice(0, 64),
            date: String(w.date || '').slice(0, 16),
            startTime: String(w.startTime || '').slice(0, 10),
            durationMin: Number.isFinite(Number(w.durationMin)) ? Math.max(0, Math.round(Number(w.durationMin))) : 0,
            name: String(w.name || 'Antrenman').slice(0, 100),
            templateId: String(w.templateId || 'custom').slice(0, 64),
            ...(typeof w.source === 'string' && w.source ? { source: w.source.slice(0, 32) } : {}),
            ...(Number.isFinite(Number(w.updatedAt)) && Number(w.updatedAt) > 0 ? { updatedAt: Number(w.updatedAt) } : {}),
            prs: Number.isFinite(Number(w.prs)) ? Math.max(0, Math.round(Number(w.prs))) : 0,
            notes: String(w.notes || '').slice(0, 500),
            cardio: cleanCardio,
            exercises: cleanExercises,
          });
        }
        cleanWorkouts = okWorkouts.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
      }

      let cleanMeasurements = null;
      if (parsed.measurements !== undefined && parsed.measurements !== null) {
        if (!isPlainObj(parsed.measurements) || !Array.isArray(parsed.measurements.entries)) {
          showToast('Geçersiz ölçüm verisi');
          return;
        }
        const prof = isPlainObj(parsed.measurements.profile) ? parsed.measurements.profile : {};
        const cleanEntries = [];
        for (const en of parsed.measurements.entries) {
          if (!isPlainObj(en) || typeof en.date !== 'string') {
            showToast('Geçersiz ölçüm satırı');
            return;
          }
          cleanEntries.push({
            date: en.date.slice(0, 16),
            weightKg: safeNumOrNull(en.weightKg),
            estimated: Boolean(en.estimated),
            waistCm: safeNumOrNull(en.waistCm),
            proteinG: safeNumOrNull(en.proteinG),
            waterL: safeNumOrNull(en.waterL),
            steps: safeNumOrNull(en.steps),
            note: String(en.note || '').slice(0, 300),
          });
        }
        cleanMeasurements = {
          profile: {
            ...(safeNumOrNull(prof.age) ? { age: safeNumOrNull(prof.age) } : {}),
            ...(safeNumOrNull(prof.heightCm) ? { heightCm: safeNumOrNull(prof.heightCm) } : {}),
            targetWeightKg: safeNumOrNull(prof.targetWeightKg),
            proteinGoalG: safeNumOrNull(prof.proteinGoalG) || DEFAULT_MEASUREMENT_PROFILE.proteinGoalG,
            waterGoalL: safeNumOrNull(prof.waterGoalL) || DEFAULT_MEASUREMENT_PROFILE.waterGoalL,
            stepsGoal: safeNumOrNull(prof.stepsGoal) || DEFAULT_MEASUREMENT_PROFILE.stepsGoal,
          },
          entries: cleanEntries.sort((a, b) => b.date.localeCompare(a.date)),
        };
      }

      let cleanCatalog = null;
      if (parsed.catalog !== undefined && parsed.catalog !== null) {
        if (!isPlainObj(parsed.catalog) || !Array.isArray(parsed.catalog.exercises) || !Array.isArray(parsed.catalog.templates)) {
          showToast('Geçersiz katalog verisi');
          return;
        }
        const cleanCatEx = [];
        for (const ex of parsed.catalog.exercises) {
          if (!isPlainObj(ex) || typeof ex.name !== 'string') {
            showToast('Geçersiz katalog hareketi');
            return;
          }
          const rawImg = String(ex.imgId || '');
          const cleanPeak = isPlainObj(ex.peakPR)
            ? {
                ...(safeNumOrNull(ex.peakPR.weight) != null ? { weight: safeNumOrNull(ex.peakPR.weight) } : {}),
                ...(safeNumOrNull(ex.peakPR.reps) != null ? { reps: Math.round(safeNumOrNull(ex.peakPR.reps)) } : {}),
                ...(safeNumOrNull(ex.peakPR.est1RM) != null ? { est1RM: safeNumOrNull(ex.peakPR.est1RM) } : {}),
                ...(typeof ex.peakPR.date === 'string' ? { date: ex.peakPR.date.slice(0, 16) } : {}),
              }
            : null;
          cleanCatEx.push({
            name: ex.name.slice(0, 120),
            muscle: String(ex.muscle || 'Diğer').slice(0, 40),
            equipment: String(ex.equipment || inferEquipment(ex.name)).slice(0, 40),
            imgId: /^[A-Za-z0-9_-]+$/.test(rawImg) ? rawImg : '',
            primary: validZones(ex.primary),
            secondary: validZones(ex.secondary),
            cues: Array.isArray(ex.cues) ? ex.cues.filter((c) => typeof c === 'string').map((c) => c.slice(0, 200)) : [],
            ...(ex.custom ? { custom: true } : {}),
            ...(safeNumOrNull(ex.historySets) != null ? { historySets: Math.max(0, Math.round(safeNumOrNull(ex.historySets))) } : {}),
            ...(cleanPeak && Object.keys(cleanPeak).length ? { peakPR: cleanPeak } : {}),
            ...(safeNumOrNull(ex.targetW1) != null ? { targetW1: safeNumOrNull(ex.targetW1) } : {}),
            ...(safeNumOrNull(ex.targetW4) != null ? { targetW4: safeNumOrNull(ex.targetW4) } : {}),
            ...(safeNumOrNull(ex.targetWeight) != null ? { targetWeight: safeNumOrNull(ex.targetWeight) } : {}),
          });
        }
        const cleanTemplates = [];
        for (const tpl of parsed.catalog.templates) {
          if (!isPlainObj(tpl) || typeof tpl.name !== 'string' || !Array.isArray(tpl.exercises)) {
            showToast('Geçersiz rutin şablonu');
            return;
          }
          const tEx = tpl.exercises
            .filter((te) => isPlainObj(te) && typeof te.name === 'string')
            .map((te) => ({
              name: te.name.slice(0, 120),
              sets: Number.isFinite(Number(te.sets)) ? Math.max(1, Math.min(20, Math.round(Number(te.sets)))) : 3,
              targetReps: String(te.targetReps || '10-12').slice(0, 20),
              ...(safeNumOrNull(te.targetWeight) != null ? { targetWeight: safeNumOrNull(te.targetWeight) } : {}),
              warmup: Boolean(te.warmup),
            }));
          cleanTemplates.push({
            id: String(tpl.id || `tpl_${cleanTemplates.length}`).slice(0, 64),
            name: tpl.name.slice(0, 80),
            subtitle: String(tpl.subtitle || '').slice(0, 120),
            tag: String(tpl.tag || 'Plan').slice(0, 40),
            exercises: tEx,
          });
        }
        const catNotes = {};
        if (isPlainObj(parsed.catalog.exerciseNotes)) {
          for (const [k, v] of Object.entries(parsed.catalog.exerciseNotes)) {
            if (typeof v === 'string' && v.trim()) catNotes[String(k).slice(0, 120)] = v.trim().slice(0, 90);
          }
        }
        const rawRules = isPlainObj(parsed.catalog.rules) ? parsed.catalog.rules : {};
        cleanCatalog = {
          updatedAt: String(parsed.catalog.updatedAt || todayStr()).slice(0, 20),
          rules: {
            noSquatOrBodyweight: true,
            defaultRestSec: safeNumOrNull(rawRules.defaultRestSec) || 120,
          },
          templates: cleanTemplates,
          exercises: cleanCatEx,
          exerciseNotes: catNotes,
        };
      }

      let cleanNotes = null;
      if (parsed.exNotes !== undefined && parsed.exNotes !== null) {
        if (!isPlainObj(parsed.exNotes)) {
          showToast('Geçersiz makine notları');
          return;
        }
        cleanNotes = {};
        for (const [k, v] of Object.entries(parsed.exNotes)) {
          if (typeof v === 'string' && v.trim()) cleanNotes[String(k).slice(0, 120)] = v.trim().slice(0, 90);
        }
      }

      if (!cleanWorkouts && !cleanMeasurements && !cleanCatalog && !cleanNotes) {
        showToast('Geçersiz yedek dosyası');
        return;
      }

      const applyImport = (mode) => {
        const clone = (v) => (v == null ? v : (structuredClone ? structuredClone(v) : JSON.parse(JSON.stringify(v))));
        const preSnapshot = {
          workouts: clone(state.workouts),
          measurements: clone(state.measurements),
          catalog: clone(state.catalog),
          exNotes: clone(state.exNotes),
          tipsFavs: clone(state.tipsFavs),
          tipsCustom: clone(state.tipsCustom),
          pending: clone(state.pending),
        };
        saveJSON('wt_import_backup_v1', preSnapshot);

        if (cleanWorkouts) {
          if (mode === 'merge') {
            const byId = new Map((state.workouts || []).filter((w) => w?.id).map((w) => [w.id, w]));
            const changedIds = [];
            for (const iw of cleanWorkouts) {
              if (!iw?.id) continue;
              const existing = byId.get(iw.id);
              if (!existing) {
                byId.set(iw.id, iw);
                changedIds.push(iw.id);
              } else {
                const inTs = Number(iw.updatedAt) || 0;
                const exTs = Number(existing.updatedAt) || 0;
                if (inTs > exTs) {
                  byId.set(iw.id, iw);
                  changedIds.push(iw.id);
                }
              }
            }
            state.workouts = Array.from(byId.values()).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
            for (const id of changedIds) markPending('workouts', id);
          } else {
            state.workouts = cleanWorkouts.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
            state.pending.sessions = [];
            state.pending.deletedWorkoutIds = [];
            state.pending.dirtyWorkoutIds = [];
            state.pending.fullReplaceWorkouts = true;
            for (const w of cleanWorkouts) {
              if (w?.id) markPending('workouts', w.id);
            }
            if (cleanWorkouts.length === 0) markPending('workouts');
          }
          saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
        }
        if (cleanMeasurements) {
          if (mode === 'merge' && state.measurements) {
            const mergedEntriesMap = new Map((state.measurements.entries || []).map((en) => [en.date, en]));
            for (const en of cleanMeasurements.entries || []) {
              if (!mergedEntriesMap.has(en.date)) {
                mergedEntriesMap.set(en.date, en);
                markPendingMeasurement(en.date);
              }
            }
            state.measurements = {
              profile: { ...(cleanMeasurements.profile || {}), ...(state.measurements.profile || {}) },
              entries: Array.from(mergedEntriesMap.values()).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
            };
          } else {
            state.measurements = cleanMeasurements;
            markPendingMeasurement(null, { fullReplace: true, profile: true });
          }
          saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
        }
        if (cleanCatalog) {
          if (mode === 'merge' && state.catalog) {
            const exByName = new Map((state.catalog.exercises || []).filter((e) => e?.name).map((e) => [e.name, e]));
            for (const ie of cleanCatalog.exercises || []) {
              if (ie?.name && !exByName.has(ie.name)) {
                exByName.set(ie.name, ie);
                markPendingCatalog({ exerciseName: ie.name });
              }
            }
            const tplById = new Map((state.catalog.templates || []).filter((t) => t?.id).map((t) => [t.id, t]));
            let addedTpl = false;
            for (const it of cleanCatalog.templates || []) {
              if (it?.id && !tplById.has(it.id)) {
                tplById.set(it.id, it);
                addedTpl = true;
              }
            }
            state.catalog = {
              ...state.catalog,
              exercises: Array.from(exByName.values()),
              templates: Array.from(tplById.values()),
            };
            saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
            if (addedTpl) markPendingCatalog({ templates: true });
          } else {
            state.catalog = cleanCatalog;
            saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
            markPendingCatalog({ fullReplace: true });
          }
        }
        if (cleanNotes || cleanCatalog?.exerciseNotes) {
          const incomingNotes = { ...(cleanCatalog?.exerciseNotes || {}), ...(cleanNotes || {}) };
          if (mode === 'merge') {
            const curNotes = { ...(state.exNotes || {}) };
            const addedKeys = [];
            for (const [nk, nv] of Object.entries(incomingNotes)) {
              if (!curNotes[nk]) {
                curNotes[nk] = nv;
                addedKeys.push(nk);
              }
            }
            state.exNotes = curNotes;
            saveJSON(STORAGE_KEYS.EX_NOTES, state.exNotes);
            if (state.catalog && addedKeys.length) {
              state.catalog.exerciseNotes = { ...(state.catalog.exerciseNotes || {}), ...curNotes };
              saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
              for (const nk of addedKeys) markPendingCatalog({ noteKey: nk });
            }
          } else {
            state.exNotes = incomingNotes;
            saveJSON(STORAGE_KEYS.EX_NOTES, state.exNotes);
            if (state.catalog) {
              state.catalog.exerciseNotes = { ...incomingNotes };
              saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
              for (const nk of Object.keys(incomingNotes)) markPendingCatalog({ noteKey: nk });
            }
          }
        }
        if (Array.isArray(parsed.tipsFavs)) {
          const incomingFavs = parsed.tipsFavs.filter((x) => typeof x === 'string' || typeof x === 'number').map(String);
          state.tipsFavs = mode === 'merge'
            ? Array.from(new Set([...(state.tipsFavs || []), ...incomingFavs]))
            : incomingFavs;
          saveJSON(STORAGE_KEYS.TIPS_FAVS, state.tipsFavs);
        }
        if (Array.isArray(parsed.tipsCustom)) {
          const incomingCustom = parsed.tipsCustom
            .filter((t) => isPlainObj(t) && typeof t.title === 'string' && typeof t.text === 'string')
            .map((t, i) => ({
              id: String(t.id || `c_${Date.now()}_${i}`).slice(0, 64),
              cat: String(t.cat || 'Teknik').slice(0, 30),
              title: t.title.slice(0, 120),
              text: t.text.slice(0, 400),
              custom: true,
            }));
          if (mode === 'merge') {
            const existingIds = new Set((state.tipsCustom || []).map((t) => t.id));
            state.tipsCustom = [...(state.tipsCustom || []), ...incomingCustom.filter((t) => !existingIds.has(t.id))];
          } else {
            state.tipsCustom = incomingCustom;
          }
          saveJSON(STORAGE_KEYS.TIPS_CUSTOM, state.tipsCustom);
        }
        ensureStarterData();
        refreshSyncIndicator();
        renderAll();
        triggerHaptic('light');
        playTapPop();
        showToast(mode === 'merge' ? 'Yedek mevcut verilerle birleştirildi' : 'Yedek geri yüklendi', 8000, {
          label: 'Geri Al',
          onClick: () => {
            state.workouts = preSnapshot.workouts || [];
            state.measurements = preSnapshot.measurements;
            state.catalog = preSnapshot.catalog;
            state.exNotes = preSnapshot.exNotes || {};
            state.tipsFavs = preSnapshot.tipsFavs || [];
            state.tipsCustom = preSnapshot.tipsCustom || [];
            state.pending = sanitizePending(preSnapshot.pending);
            saveJSON(STORAGE_KEYS.WORKOUTS, state.workouts);
            saveJSON(STORAGE_KEYS.MEASUREMENTS, state.measurements);
            saveJSON(STORAGE_KEYS.CATALOG, state.catalog);
            saveJSON(STORAGE_KEYS.EX_NOTES, state.exNotes);
            saveJSON(STORAGE_KEYS.TIPS_FAVS, state.tipsFavs);
            saveJSON(STORAGE_KEYS.TIPS_CUSTOM, state.tipsCustom);
            if (cleanWorkouts) {
              state.pending.fullReplaceWorkouts = true;
              markPending('workouts');
            }
            if (cleanMeasurements) {
              markPendingMeasurement(null, { fullReplace: true, profile: true });
            }
            if (cleanCatalog || cleanNotes) {
              markPendingCatalog({ fullReplace: true });
            }
            saveJSON(STORAGE_KEYS.PENDING, state.pending);
            refreshSyncIndicator();
            renderAll();
            showToast('İçe aktarma geri alındı');
            if (hasGitHubConfig()) scheduleDebouncedPush(2000);
          },
        });
        if (hasGitHubConfig()) scheduleDebouncedPush(8500);
      };

      const curCount = (state.workouts || []).length;
      const inCount = cleanWorkouts ? cleanWorkouts.length : 0;
      openActionDialog({
        title: 'Yedeği Geri Yükle',
        subtitle: file.name,
        message: `Bu cihazda ${curCount} seans var, yedekte ${inCount} seans bulunuyor.\n\nBirleştir seçeneği mevcut kayıtlarını koruyup eksikleri ekler. Üzerine Yaz seçeneği bu cihazdaki verileri yedektekiyle değiştirir (Geri Al ile kurtarılabilir).`,
        actions: [
          { label: 'Birleştir (Önerilen)', variant: 'primary', onClick: () => applyImport('merge') },
          { label: 'Üzerine Yaz', variant: 'danger', onClick: () => applyImport('replace') },
          { label: 'Vazgeç', variant: 'ghost', onClick: () => {} },
        ],
      });
    } catch {
      showToast('Dosya okunamadı');
    } finally {
      importInput.value = '';
    }
  });

  el.querySelector('#btnForceUpdate')?.addEventListener('click', async () => {
    if (!navigator.onLine) {
      showToast('Çevrimdışısın — güncellemek için internet gerekli');
      return;
    }
    showToast('Güncelleniyor...');
    forceSwReloadRequested = true;
    let reloadedBySw = false;
    try {
      if ('serviceWorker' in navigator) {
        const onCtrl = () => { reloadedBySw = true; };
        navigator.serviceWorker.addEventListener('controllerchange', onCtrl, { once: true });
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => {})));
        await new Promise((r) => setTimeout(r, 900));
        navigator.serviceWorker.removeEventListener('controllerchange', onCtrl);
      }
      if (reloadedBySw) return;
      const freshRes = await fetch('./index.html', { cache: 'reload' }).catch(() => null);
      if (freshRes?.ok && 'caches' in window) {
        const keys = await caches.keys();
        for (const k of keys) {
          if (k.startsWith('workout-pwa-')) {
            const c = await caches.open(k);
            await c.put('./index.html', freshRes.clone());
            await c.put('./', freshRes.clone());
          }
        }
      }
    } catch { /* ignore */ }
    if (!reloadedBySw) {
      window.location.replace(window.location.pathname);
    }
  });
}

let forceSwReloadRequested = false;

// ---------------- Exercise Modal ----------------

const modalStack = [];
const FOCUSABLE_SEL = 'button:not([disabled]):not([tabindex="-1"]), [href], input:not([disabled]):not([type="hidden"]):not([tabindex="-1"]), select:not([disabled]):not([tabindex="-1"]), textarea:not([disabled]):not([tabindex="-1"]), summary, [tabindex]:not([tabindex="-1"])';

function getModalFocusables(modal) {
  return Array.from(modal.querySelectorAll(FOCUSABLE_SEL)).filter((el) => el.offsetParent !== null && !el.closest('.hidden'));
}

function updateModalInertStates() {
  const appEl = document.getElementById('app');
  const topEntry = modalStack[modalStack.length - 1] || null;
  if (appEl) {
    if (topEntry) {
      appEl.setAttribute('inert', '');
      appEl.setAttribute('aria-hidden', 'true');
    } else {
      appEl.removeAttribute('inert');
      appEl.removeAttribute('aria-hidden');
    }
  }
  document.querySelectorAll('.modal').forEach((m) => {
    const isTop = topEntry && m.id === topEntry.id;
    if (m.classList.contains('hidden') || !isTop) {
      if (!m.classList.contains('hidden')) m.setAttribute('inert', '');
    } else {
      m.removeAttribute('inert');
    }
  });
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  const existingIdx = modalStack.findIndex((e) => e.id === id);
  let triggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (existingIdx >= 0) {
    const prev = modalStack.splice(existingIdx, 1)[0];
    if (prev?.triggerEl) triggerEl = prev.triggerEl;
  }
  modalStack.push({ id, triggerEl });

  modal.classList.remove('hidden');
  document.body.classList.add('modal-open');
  const list = modal.querySelector('.modal-list');
  if (list) list.scrollTop = 0;
  updateModalInertStates();

  requestAnimationFrame(() => {
    const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches || (navigator.maxTouchPoints > 0 && window.innerWidth <= 900));
    const preferred = isCoarse
      ? modal.querySelector('.close-btn, .btn-primary')
      : modal.querySelector('.close-btn, .btn-primary, input:not([type="hidden"])');
    const focusables = getModalFocusables(modal);
    const nonInputFocusable = focusables.find((el) => !isTextInputEl(el));
    const target = (preferred && focusables.includes(preferred))
      ? preferred
      : ((isCoarse ? nonInputFocusable : focusables[0]) || modal.querySelector('.modal-sheet'));
    if (target && typeof target.focus === 'function') {
      if (target.classList?.contains('modal-sheet') && !target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
      }
      target.focus({ preventScroll: true });
    }
  });
}

function openActionDialog({ title = 'Onay', subtitle = '', message = '', input = null, actions = [] }) {
  const modal = document.getElementById('actionDialogModal');
  if (!modal) {
    const primary = actions[0];
    if (primary && confirm(message || title)) primary.onClick?.(input?.value ?? null);
    return;
  }
  const titleEl = document.getElementById('actionDialogTitle');
  const subEl = document.getElementById('actionDialogSub');
  const bodyEl = document.getElementById('actionDialogBody');
  if (titleEl) titleEl.textContent = title;
  if (subEl) {
    subEl.textContent = subtitle || '';
    subEl.classList.toggle('hidden', !subtitle);
  }
  const paras = String(message || '')
    .split('\n\n')
    .filter(Boolean)
    .map((p) => `<p class="dialog-msg">${esc(p)}</p>`)
    .join('');

  bodyEl.innerHTML = `
    ${paras}
    ${input ? `
      <div class="field" style="margin-top:10px;">
        <label for="actionDialogInput">${esc(input.label || 'Değer')}</label>
        <input id="actionDialogInput" class="field-input mono" type="text" inputmode="${esc(input.inputmode || 'text')}" placeholder="${esc(input.placeholder || '')}" value="${esc(input.value ?? '')}" autocomplete="off" />
      </div>
    ` : ''}
    <div class="dialog-actions">
      ${actions.map((act, i) => {
        const cls = act.variant === 'primary'
          ? 'btn btn-primary btn-block'
          : act.variant === 'danger'
            ? 'btn btn-danger-solid btn-block'
            : act.variant === 'tinted'
              ? 'btn btn-tinted btn-block'
              : 'btn btn-secondary btn-block';
        return `<button class="${cls}" type="button" data-dialog-act="${i}">${esc(act.label)}</button>`;
      }).join('')}
    </div>
  `;

  bodyEl.querySelectorAll('[data-dialog-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.dialogAct);
      const act = actions[idx];
      const inpVal = bodyEl.querySelector('#actionDialogInput')?.value ?? null;
      closeModal('actionDialogModal');
      if (act && typeof act.onClick === 'function') {
        act.onClick(inpVal);
      }
    });
  });

  openModal('actionDialogModal');
}

function openExerciseModal(swapIdx = null) {
  const isSwap = typeof swapIdx === 'number' && Number.isInteger(swapIdx) && Boolean(state.active?.exercises?.[swapIdx]);
  state.swapExIdx = isSwap ? swapIdx : null;
  document.getElementById('exerciseSearch').value = '';
  const titleEl = document.getElementById('modalTitle');
  if (titleEl) titleEl.textContent = isSwap ? 'Alternatif Seç' : 'Hareket Ekle';

  const validMuscles = ['Göğüs', 'Sırt', 'Omuz', 'Bacak', 'Biceps', 'Triceps', 'Karın'];
  if (isSwap) {
    const curMuscle = getExerciseInfo(state.active.exercises[swapIdx].name).muscle;
    state.muscleFilter = validMuscles.includes(curMuscle) ? curMuscle : 'Tümü';
  } else {
    state.muscleFilter = 'Tümü';
  }
  state.pickerMuscleZone = null;
  state.pickerShowMap = false;
  renderExerciseModalList();
  openModal('exerciseModal');
}

function closeModal(id) {
  if (id === 'progressModal') stopMotionLoop();
  if (id === 'exerciseModal') state.swapExIdx = null;
  if (id === 'sharePreviewModal') clearSharePreviewUrl(true);
  const modal = document.getElementById(id);
  const sheet = modal?.querySelector('.modal-sheet');
  if (sheet) {
    sheet.classList.remove('dragging');
    sheet.style.transform = '';
  }
  modal?.classList.add('hidden');
  modal?.removeAttribute('inert');

  let restoreEl = null;
  const idx = modalStack.findIndex((e) => e.id === id);
  if (idx >= 0) {
    restoreEl = modalStack[idx].triggerEl;
    modalStack.splice(idx, 1);
  }
  updateModalInertStates();

  if (modalStack.length === 0 && !document.querySelector('.modal:not(.hidden)')) {
    document.body.classList.remove('modal-open');
  }
  if (restoreEl && document.contains(restoreEl) && !restoreEl.closest('[inert]')) {
    requestAnimationFrame(() => restoreEl.focus({ preventScroll: true }));
  }
}

function initSwipeToDismiss() {
  document.querySelectorAll('.modal').forEach((modal) => {
    const sheet = modal.querySelector('.modal-sheet');
    const handle = modal.querySelector('.sheet-handle');
    const header = modal.querySelector('.modal-header');
    if (!sheet) return;
    let startY = 0;
    let deltaY = 0;
    let tracking = false;
    let dragging = false;

    const onStart = (e) => {
      if (e.touches.length !== 1) return;
      if (e.target.closest('button, a, input, select, textarea, [data-close-modal]')) return;
      startY = e.touches[0].clientY;
      deltaY = 0;
      tracking = true;
      dragging = false;
    };
    const onMove = (e) => {
      if (!tracking) return;
      deltaY = Math.max(0, e.touches[0].clientY - startY);
      if (!dragging && deltaY > 8) {
        dragging = true;
        sheet.classList.add('dragging');
      }
      if (dragging) {
        if (e.cancelable) e.preventDefault();
        sheet.style.transform = `translateY(${deltaY}px)`;
      }
    };
    const onEnd = () => {
      if (!tracking) return;
      tracking = false;
      if (!dragging) return;
      dragging = false;
      sheet.classList.remove('dragging');
      if (deltaY > 95) {
        triggerHaptic('light');
        closeModal(modal.id);
      } else {
        sheet.style.transform = '';
      }
    };

    [handle, header].filter(Boolean).forEach((el) => {
      el.addEventListener('touchstart', onStart, { passive: true });
      el.addEventListener('touchmove', onMove, { passive: false });
      el.addEventListener('touchend', onEnd, { passive: true });
      el.addEventListener('touchcancel', onEnd, { passive: true });
    });
  });
}

function renderExerciseModalList() {
  const exercises = getAvailableExercises();
  const muscles = ['Tümü', 'Göğüs', 'Sırt', 'Omuz', 'Bacak', 'Biceps', 'Triceps', 'Karın'];
  const rawQ = document.getElementById('exerciseSearch').value.trim();
  const q = rawQ.toLowerCase();
  const isSwap = typeof state.swapExIdx === 'number' && Boolean(state.active?.exercises?.[state.swapExIdx]);
  const swappingName = isSwap ? state.active.exercises[state.swapExIdx].name : null;

  const toggleBtn = document.getElementById('btnTogglePickerMap');
  if (toggleBtn) {
    toggleBtn.classList.toggle('active', state.pickerShowMap || !!state.pickerMuscleZone);
    toggleBtn.setAttribute('aria-pressed', String(state.pickerShowMap));
  }

  const filtersEl = document.getElementById('muscleFilters');
  filtersEl.innerHTML = (state.pickerMuscleZone ? `
    <button class="chip active" type="button" data-clear-zone="1">${esc(MUSCLE_TR[state.pickerMuscleZone] || state.pickerMuscleZone)} ×</button>
  ` : '') + muscles.map((m) => `
    <button class="chip ${!state.pickerMuscleZone && state.muscleFilter === m ? 'active' : ''}" type="button" data-muscle="${m}">${m}</button>
  `).join('');

  filtersEl.querySelector('[data-clear-zone]')?.addEventListener('click', () => {
    triggerHaptic('light');
    state.pickerMuscleZone = null;
    renderExerciseModalList();
  });

  filtersEl.querySelectorAll('[data-muscle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      state.pickerMuscleZone = null;
      state.muscleFilter = btn.dataset.muscle;
      renderExerciseModalList();
    });
  });

  const zoneKeys = state.pickerMuscleZone ? getZoneMatchKeys(state.pickerMuscleZone) : null;
  const filtered = exercises.filter((e) => {
    if (swappingName && e.name === swappingName) return false;
    if (zoneKeys) {
      const info = getExerciseInfo(e.name);
      const hitP = (info.primary || []).some((z) => zoneKeys.includes(z));
      const hitS = (info.secondary || []).some((z) => zoneKeys.includes(z));
      if (!hitP && !hitS) return false;
    } else if (state.muscleFilter !== 'Tümü' && e.muscle !== state.muscleFilter) {
      return false;
    }
    if (q) {
      const hay = `${e.name} ${e.muscle || ''} ${e.equipment || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (zoneKeys) {
    filtered.sort((a, b) => {
      const aP = (getExerciseInfo(a.name).primary || []).some((z) => zoneKeys.includes(z)) ? 0 : 1;
      const bP = (getExerciseInfo(b.name).primary || []).some((z) => zoneKeys.includes(z)) ? 0 : 1;
      return aP - bP;
    });
  }

  const listEl = document.getElementById('exerciseList');
  const mapHtml = state.pickerShowMap ? `
    <div class="picker-map-card" id="pickerMuscleCard">
      ${renderMusclePickerSVG(state.pickerMuscleZone)}
    </div>
  ` : '';

  const hasExactMatch = rawQ && exercises.some((e) => e.name.toLowerCase() === q);
  const defaultCustomMuscle = state.muscleFilter !== 'Tümü' ? state.muscleFilter : 'Göğüs';
  const muscleOpts = muscles.filter((m) => m !== 'Tümü');
  const customCreatorHtml = `
    <div class="custom-ex-box">
      <div class="caption" style="font-weight:600; color:var(--text-2);">${rawQ && !hasExactMatch ? `"${esc(rawQ)}" hareketini kütüphanene ekle` : 'Aradığın hareket yok mu? Özel hareket ekle'}</div>
      <input id="customExName" class="field-input" type="text" maxlength="100" placeholder="Örn: Cable Woodchopper" value="${esc(rawQ && !hasExactMatch ? rawQ : '')}" autocomplete="off" />
      <div class="custom-ex-row">
        <select id="customExMuscle" class="custom-ex-select" aria-label="Kas grubu">
          ${muscleOpts.map((m) => `<option value="${m}" ${m === defaultCustomMuscle ? 'selected' : ''}>${m}</option>`).join('')}
        </select>
        <button id="btnCreateCustomEx" class="btn btn-primary btn-sm" style="height:40px; flex-shrink:0;" type="button">+ Oluştur &amp; ${isSwap ? 'Değiştir' : 'Ekle'}</button>
      </div>
    </div>
  `;

  listEl.innerHTML = mapHtml + (filtered.map((e) => {
    const livePR = getLivePeakPR(e.name, e);
    const eqTxt = e.equipment ? ` · ${e.equipment}` : '';
    return `
      <button class="ex-pick" type="button" data-pick-ex="${esc(e.name)}">
        <div style="min-width:0;">
          <div class="row-title" style="font-size:14.5px;">${esc(e.name)}</div>
          <div class="row-sub mono">${esc(e.muscle)}${esc(eqTxt)}${livePR ? ` · PR ${esc(livePR.weight)}×${esc(livePR.reps)}` : ''}</div>
        </div>
        <span class="row-right accent">${isSwap ? 'Değiştir' : 'Ekle'}</span>
      </button>
    `;
  }).join('') || '<div class="caption" style="padding:8px 4px;">Eşleşen hareket bulunamadı — aşağıdan hemen ekleyebilirsin.</div>') + customCreatorHtml;

  const mapCard = listEl.querySelector('#pickerMuscleCard');
  if (mapCard) {
    bindMuscleMapClicks(mapCard, (z) => {
      state.pickerMuscleZone = state.pickerMuscleZone === z ? null : z;
      if (state.pickerMuscleZone) state.muscleFilter = 'Tümü';
      renderExerciseModalList();
    });
  }

  listEl.querySelectorAll('[data-pick-ex]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      if (isSwap) replaceExerciseInActive(state.swapExIdx, btn.dataset.pickEx);
      else addExerciseToActive(btn.dataset.pickEx);
    });
  });

  listEl.querySelector('#btnCreateCustomEx')?.addEventListener('click', () => {
    const nameVal = listEl.querySelector('#customExName')?.value.trim() || '';
    const muscleVal = listEl.querySelector('#customExMuscle')?.value || 'Göğüs';
    if (!nameVal) {
      showToast('Önce hareket adını yaz');
      listEl.querySelector('#customExName')?.focus();
      return;
    }
    const created = createCustomExercise(nameVal, muscleVal);
    if (!created) return;
    triggerHaptic('light');
    playTapPop();
    if (isSwap) replaceExerciseInActive(state.swapExIdx, created);
    else addExerciseToActive(created);
    showToast(`Özel hareket eklendi: ${created}`);
  });
}

// ---------------- Navigation & Boot ----------------

function syncHeaderHeightVar() {
  const bar = document.getElementById('topBar');
  if (!bar) return;
  const h = Math.round(bar.getBoundingClientRect().height);
  if (h > 0) document.documentElement.style.setProperty('--header-h', `${h}px`);
}

function triggerPanelEntrance(panel) {
  if (!panel || state.config.motion === false) return;
  if (panel._enterTimer) {
    clearTimeout(panel._enterTimer);
    panel._enterTimer = null;
  }
  panel.classList.add('is-entering');
  panel._enterTimer = setTimeout(() => {
    panel.classList.remove('is-entering');
    panel._enterTimer = null;
  }, 460);
}

function switchTab(tab) {
  const changed = tab !== state.tab;
  state.tab = tab;
  document.querySelectorAll('.tab-panel').forEach((p) => {
    const isTarget = p.id === `tab-${tab}`;
    p.classList.toggle('active', isTarget);
    p.classList.remove('is-entering');
  });
  document.querySelectorAll('.nav-btn').forEach((b) => {
    const isActive = b.dataset.tab === tab;
    b.classList.toggle('active', isActive);
    if (isActive) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  });
  renderAll();
  if (changed) {
    triggerPanelEntrance(document.getElementById(`tab-${tab}`));
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function renderAll() {
  renderHeader();
  renderWorkoutTab();
  renderHistoryTab();
  renderBodyTab();
  renderSettingsTab();
  requestAnimationFrame(syncHeaderHeightVar);
}

function isTextInputEl(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA') return true;
  if (tag !== 'INPUT') return false;
  const type = String(el.type || 'text').toLowerCase();
  return !['checkbox', 'radio', 'range', 'file', 'button', 'submit', 'reset', 'color'].includes(type);
}

function initNoZoomGuard() {
  const preventZoom = (e) => {
    if (e.cancelable) e.preventDefault();
  };
  document.addEventListener('gesturestart', preventZoom, { passive: false });
  document.addEventListener('gesturechange', preventZoom, { passive: false });
  document.addEventListener('gestureend', preventZoom, { passive: false });

  let multiTouchActive = false;
  const onMultiTouchMove = (e) => {
    if (e.touches && e.touches.length > 1 && e.cancelable) {
      e.preventDefault();
    }
  };
  const detachMultiTouch = () => {
    if (!multiTouchActive) return;
    multiTouchActive = false;
    document.removeEventListener('touchmove', onMultiTouchMove);
  };
  document.addEventListener('touchstart', (e) => {
    if (e.touches && e.touches.length > 1 && !multiTouchActive) {
      multiTouchActive = true;
      document.addEventListener('touchmove', onMultiTouchMove, { passive: false });
    }
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    if (!e.touches || e.touches.length <= 1) detachMultiTouch();
  }, { passive: true });
  document.addEventListener('touchcancel', detachMultiTouch, { passive: true });

  document.addEventListener('dblclick', (e) => {
    if (!isTextInputEl(e.target) && e.cancelable) {
      e.preventDefault();
    }
  }, { passive: false });
}

function initKeyboardViewportGuard() {
  let blurTimer = null;
  let scrollTimers = [];
  const vv = window.visualViewport;
  let baselineHeight = Math.max(window.innerHeight, vv ? vv.height : window.innerHeight);
  let lastVvHeight = vv ? vv.height : window.innerHeight;
  let kbWasOpenByViewport = false;

  const isTouchKeyboardEnv = () => Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches
    || (navigator.maxTouchPoints > 0 && window.innerWidth <= 900)
  );

  const shouldSkipKbGuard = (el) => Boolean(
    !el || el.closest('#topBar, .modal-controls')
  );

  const clearScrollTimers = () => {
    scrollTimers.forEach((id) => clearTimeout(id));
    scrollTimers = [];
  };

  const closeKbState = () => {
    clearScrollTimers();
    kbWasOpenByViewport = false;
    document.body.classList.remove('kb-open');
    document.documentElement.style.setProperty('--kb-height', '0px');
    document.documentElement.style.removeProperty('--vv-height');
  };

  const updateKbCssVars = () => {
    const root = document.documentElement;
    if (!vv) {
      root.style.setProperty('--kb-height', '0px');
      root.style.removeProperty('--vv-height');
      return { kbH: 0, overlayKbH: 0, vvH: window.innerHeight, vvTop: 0 };
    }
    if (!document.body.classList.contains('kb-open')) {
      baselineHeight = Math.max(baselineHeight, window.innerHeight, vv.height);
    }
    // iOS Safari: innerHeight stays full while vv.height shrinks; Android resizes-content: both shrink together
    const overlayKbH = Math.max(0, Math.round(window.innerHeight - vv.height));
    const totalKbH = Math.max(overlayKbH, Math.round(baselineHeight - vv.height));
    // Expose only overlay keyboard height so Android resizes-content does not double-shrink modals
    root.style.setProperty('--kb-height', `${overlayKbH}px`);
    root.style.setProperty('--vv-height', `${Math.round(vv.height)}px`);
    return { kbH: totalKbH, overlayKbH, vvH: vv.height, vvTop: vv.offsetTop };
  };

  const scrollFocusedInputIntoView = (inp) => {
    if (!inp || !inp.isConnected || document.activeElement !== inp || shouldSkipKbGuard(inp)) return;
    const row = inp.closest('.set-row, .field, .ex-note-editor, .plate-calc-row, .routine-ex-row, .cardio-grid') || inp;
    const { kbH, vvH, vvTop } = updateKbCssVars();
    const effectiveVvH = kbH >= 80
      ? vvH
      : (isTouchKeyboardEnv() ? Math.min(vvH, Math.round(window.innerHeight * 0.52)) : vvH);

    const modalScroll = inp.closest('.modal-list');
    if (modalScroll) {
      const mRect = modalScroll.getBoundingClientRect();
      const rect = row.getBoundingClientRect();
      const visibleBottom = Math.min(mRect.bottom, vvTop + effectiveVvH - 12);
      const desiredTop = mRect.top + Math.max(12, Math.min(48, (visibleBottom - mRect.top - rect.height) * 0.35));
      if (rect.bottom > visibleBottom || rect.top < mRect.top + 8 || Math.abs(rect.top - desiredTop) > 20) {
        modalScroll.scrollTop += (rect.top - desiredTop);
      }
      return;
    }

    let topBarBottom = document.getElementById('topBar')?.getBoundingClientRect().bottom || 64;
    const restEl = document.getElementById('restBanner');
    if (restEl && !restEl.classList.contains('hidden')) {
      topBarBottom = Math.max(topBarBottom, restEl.getBoundingClientRect().bottom);
    }
    const safeTop = Math.min(Math.max(0, topBarBottom - vvTop) + 14, effectiveVvH * 0.48);
    const safeBottom = effectiveVvH - 18;
    const rect = row.getBoundingClientRect();
    const visualTop = rect.top - vvTop;
    const visualBottom = rect.bottom - vvTop;
    const avail = Math.max(40, safeBottom - safeTop);
    const idealTop = safeTop + Math.min(44, Math.max(10, (avail - rect.height) * 0.32));
    const delta = visualTop - idealTop;
    if (visualBottom > safeBottom || visualTop < safeTop || (isTouchKeyboardEnv() && delta > 20)) {
      window.scrollBy({ top: delta, behavior: 'auto' });
    }
  };

  document.addEventListener('focusin', (e) => {
    if (!isTextInputEl(e.target) || shouldSkipKbGuard(e.target)) return;
    clearTimeout(blurTimer);
    clearScrollTimers();
    const { kbH } = updateKbCssVars();
    if (isTouchKeyboardEnv() || kbH > 100) {
      document.body.classList.add('kb-open');
      if (kbH > 100) kbWasOpenByViewport = true;
      updateKbCssVars();
      requestAnimationFrame(() => scrollFocusedInputIntoView(e.target));
      scrollTimers.push(setTimeout(() => scrollFocusedInputIntoView(e.target), 140));
      scrollTimers.push(setTimeout(() => scrollFocusedInputIntoView(e.target), 340));
    }
  });

  document.addEventListener('focusout', () => {
    clearTimeout(blurTimer);
    blurTimer = setTimeout(() => {
      if (!isTextInputEl(document.activeElement) || shouldSkipKbGuard(document.activeElement)) {
        closeKbState();
      }
    }, 180);
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      baselineHeight = Math.max(window.innerHeight, vv ? vv.height : window.innerHeight);
      if (document.body.classList.contains('kb-open') && (!isTextInputEl(document.activeElement) || shouldSkipKbGuard(document.activeElement))) {
        closeKbState();
      }
    }, 300);
  });

  if (vv) {
    vv.addEventListener('resize', () => {
      const prevH = lastVvHeight;
      const { kbH } = updateKbCssVars();
      if (Math.abs(vv.height - prevH) > 40) {
        lastVvHeight = vv.height;
        if (kbH > 100 && isTextInputEl(document.activeElement) && !shouldSkipKbGuard(document.activeElement)) {
          kbWasOpenByViewport = true;
          document.body.classList.add('kb-open');
          requestAnimationFrame(() => scrollFocusedInputIntoView(document.activeElement));
        } else if (kbWasOpenByViewport && kbH < 80 && vv.height > prevH + 60) {
          // Hardware/OS keyboard dismissed without blurring the active input
          closeKbState();
        }
      }
    });
  }
}

function enableDeferredFonts() {
  const link = document.getElementById('googleFontsLink');
  if (!link) return;
  const activate = () => {
    if (link.media !== 'all') link.media = 'all';
  };
  if (link.sheet) {
    activate();
  } else {
    link.addEventListener('load', activate, { once: true });
    setTimeout(() => {
      if (link.sheet) activate();
    }, 1500);
  }
}

async function init() {
  enableDeferredFonts();
  initNoZoomGuard();
  initKeyboardViewportGuard();
  applyAudioSessionMode();
  const autoUnlockAudio = () => {
    if (state.config.sound && (!state.audioCtx || state.audioCtx.state !== 'running' || audioCtxNeedsReset)) {
      unlockAudio();
    }
  };
  document.addEventListener('pointerdown', autoUnlockAudio, { passive: true, capture: true });
  document.addEventListener('touchstart', autoUnlockAudio, { passive: true, capture: true });
  document.addEventListener('touchend', autoUnlockAudio, { passive: true, capture: true });
  document.addEventListener('click', autoUnlockAudio, { passive: true, capture: true });
  const topBarEl = document.getElementById('topBar');
  if (topBarEl && typeof ResizeObserver === 'function') {
    new ResizeObserver(syncHeaderHeightVar).observe(topBarEl);
  }
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    if (btn.classList.contains('active')) btn.setAttribute('aria-current', 'page');
    btn.addEventListener('click', () => {
      triggerHaptic('light');
      switchTab(btn.dataset.tab);
    });
  });

  document.getElementById('btnQuickStartEmpty')?.addEventListener('click', () => {
    triggerHaptic('light');
    playTapPop();
    if (state.active) {
      switchTab('workout');
      showToast('Aktif antrenmana dönüldü');
    } else {
      startWorkoutFromTemplate('__empty__');
      showToast('Serbest antrenman başladı');
    }
  });

  document.getElementById('restMinus').addEventListener('click', () => {
    triggerHaptic('light');
    adjustRestTimer(-15);
  });
  document.getElementById('restPlus').addEventListener('click', () => {
    triggerHaptic('light');
    adjustRestTimer(15);
  });
  document.getElementById('restSkip').addEventListener('click', () => {
    triggerHaptic('light');
    stopRestTimer();
  });
  document.getElementById('restTipToggle')?.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerHaptic('light');
    state.restTipOpen = !state.restTipOpen;
    renderRestBanner();
  });
  document.getElementById('restTipLine')?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!state.restTip) return;
    triggerHaptic('light');
    openTipsModal(null, state.restTip.id);
  });
  document.getElementById('restBanner')?.addEventListener('click', () => {
    if (state.restDoneUntil > Date.now() && getRestRemainingMs() <= 0) {
      triggerHaptic('light');
      dismissRestDoneAlert();
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerHaptic('light');
      closeModal(el.dataset.closeModal);
    });
  });
  document.addEventListener('keydown', (e) => {
    const topEntry = modalStack[modalStack.length - 1];
    if (e.key === 'Escape') {
      if (topEntry) {
        e.preventDefault();
        closeModal(topEntry.id);
      } else {
        const openModals = Array.from(document.querySelectorAll('.modal:not(.hidden)'));
        const top = openModals[openModals.length - 1];
        if (top) closeModal(top.id);
      }
      return;
    }
    if (e.key === 'Tab' && topEntry) {
      const modal = document.getElementById(topEntry.id);
      if (!modal || modal.classList.contains('hidden')) return;
      const focusables = getModalFocusables(modal);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
  });
  initSwipeToDismiss();
  document.getElementById('exerciseSearch').addEventListener('input', renderExerciseModalList);
  document.getElementById('btnTogglePickerMap')?.addEventListener('click', () => {
    triggerHaptic('light');
    state.pickerShowMap = !state.pickerShowMap;
    renderExerciseModalList();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      if (
        state.timer.endAt &&
        isNativeWebPushEnabled() &&
        getRestRemainingMs() >= 3500 &&
        !state.timer.remotePushScheduled &&
        webPushInFlightEndAt !== state.timer.endAt
      ) {
        clearTimeout(ntfyAdjustTimeout);
        dispatchRestPushForCurrentTimer();
      }
      return;
    }
    if (document.visibilityState !== 'visible') return;
    if (state.config.sound && state.audioCtx && state.audioCtx.state !== 'running') {
      if (state.audioCtx.state === 'interrupted') audioCtxNeedsReset = true;
      applyAudioSessionMode();
      state.audioCtx.resume().catch(() => {});
    }
    if (state.config.nativePush && !state.webPushSub?.endpoint && navigator.onLine !== false) {
      syncWebPushState().catch(() => {});
    }
    if (state.timer.endAt) {
      tickRestTimer();
      if (getRestRemainingMs() > 0) acquireWakeLock();
    }
    refreshSyncIndicator();
    if (hasGitHubConfig() && navigator.onLine) {
      if (hasAnyPending()) {
        pushPendingToGitHub(true);
      } else if (!state.active && Date.now() - lastPullAt > 5 * 60 * 1000) {
        pullFromGitHub(true);
      }
    }
  });

  window.addEventListener('online', () => {
    refreshSyncIndicator();
    if (hasGitHubConfig()) {
      if (hasAnyPending()) pushPendingToGitHub(true);
      else if (!state.active) pullFromGitHub(true);
    }
  });

  window.addEventListener('offline', () => {
    refreshSyncIndicator();
  });

  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let swReloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || swReloading) return;
      const hasOpenDraft = Boolean(
        state.active || modalStack.length > 0 || state.sessionEditOpen || state.routineDraft
      );
      if (!forceSwReloadRequested && hasOpenDraft) {
        showToast('Yeni sürüm hazır', 6500, {
          label: 'Yenile',
          onClick: () => {
            swReloading = true;
            window.location.reload();
          },
        });
        return;
      }
      swReloading = true;
      window.location.reload();
    });
    navigator.serviceWorker.addEventListener('message', (event) => {
      if (event.data?.type === 'PUSH_SUBSCRIPTION_CHANGED') {
        syncWebPushState().catch(() => {});
      }
    });
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then((reg) => {
        if (navigator.onLine !== false) reg.update().catch(() => {});
        syncWebPushState();
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && navigator.onLine !== false) {
            reg.update().catch(() => {});
          }
        });
      })
      .catch(() => {});
  }

  // Render immediately from synchronous localStorage so cold offline/iOS boots never stall on IDB
  ensureStarterData();
  if (state.active) ensureSessionTimer();
  if (state.timer.endAt) {
    tickRestTimer();
    if (getRestRemainingMs() > 0) {
      acquireWakeLock();
      state.restInterval = setInterval(tickRestTimer, 250);
    }
  }

  refreshSyncIndicator();
  renderAll();
  syncHeaderHeightVar();

  // Hydrate multi-year IndexedDB archive (bounded by IDB_TIMEOUT_MS) after first paint and BEFORE GitHub sync
  try {
    const hydrated = await hydrateWorkoutsFromIDB(
      state.workouts,
      STORAGE_KEYS.WORKOUTS,
      state.pending?.deletedWorkoutIds || []
    );
    if (Array.isArray(hydrated) && hydrated.length > (state.workouts?.length || 0)) {
      state.workouts = hydrated;
      renderAll();
    }
  } catch { /* ignore */ }

  await loadBundledFallback();

  if (hasGitHubConfig() && navigator.onLine !== false) {
    await pullFromGitHub(true);
    await pushPendingToGitHub(true);
  }
}

init();
