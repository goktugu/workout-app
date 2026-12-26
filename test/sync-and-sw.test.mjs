import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  mergeWorkoutsWithRemote,
  mergeMeasurementsWithRemote,
  applyTemplateRotationById,
  mergeCatalogWithRemote,
  shardWorkoutsByYear,
} from '../sync.js';
import { estimateStorageStats, hydrateWorkoutsFromIDB } from '../storage-idb.js';
import { computeShareCardExercises, extractCardioMetrics } from '../share-card.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

test('mergeWorkoutsWithRemote preserves dirty edits, honors tombstones, and guards corrupt remote payloads', () => {
  const local = [
    { id: '2026-12-20_1705', name: 'Edited Locally', durationMin: 52 },
    { id: '2026-12-18_1800', name: 'Stale Local', durationMin: 40 },
    { id: '2026-12-15_1800', name: 'Deleted Locally', durationMin: 45 },
  ];
  const remote = [
    { id: '2026-12-20_1705', name: 'Old Remote', durationMin: 48 },
    { id: '2026-12-18_1800', name: 'Updated On Other Device', durationMin: 44 },
    { id: '2026-12-15_1800', name: 'Deleted Locally', durationMin: 45 },
    { id: '2026-12-10_1800', name: 'Remote Only', durationMin: 50 },
  ];

  const merged = mergeWorkoutsWithRemote(
    local,
    remote,
    new Set(['2026-12-20_1705']),
    new Set(['2026-12-15_1800'])
  );

  assert.deepEqual(merged.map((w) => w.id), [
    '2026-12-20_1705',
    '2026-12-18_1800',
    '2026-12-10_1800',
  ]);
  assert.equal(merged[0].name, 'Edited Locally');
  assert.equal(merged[1].name, 'Updated On Other Device');

  // Corrupt/missing remote array must NEVER wipe local history
  const safeFallback = mergeWorkoutsWithRemote(local, null, new Set(), new Set(['2026-12-15_1800']));
  assert.equal(safeFallback.length, 2);
});

test('mergeMeasurementsWithRemote merges dirty dates and deleted tombstones deterministically', () => {
  const local = {
    profile: { heightCm: 182, goalWeightKg: 82 },
    entries: [
      { date: '2026-12-21', weightKg: 91.1 },
      { date: '2026-12-19', weightKg: 91.5 },
    ],
  };
  const remote = {
    profile: { heightCm: 182, goalWeightKg: 84 },
    entries: [
      { date: '2026-12-19', weightKg: 91.6, waistCm: 99 },
      { date: '2026-12-15', weightKg: 92.0 },
    ],
  };

  const merged = mergeMeasurementsWithRemote(local, remote, {
    dirtyMeasurementDates: ['2026-12-21'],
    deletedMeasurementDates: ['2026-12-15'],
    dirtyMeasurementProfile: true,
  });

  assert.equal(merged.profile.goalWeightKg, 82);
  assert.deepEqual(merged.entries.map((e) => e.date), ['2026-12-21', '2026-12-19']);
  assert.equal(merged.entries[1].waistCm, 99);
});

test('applyTemplateRotationById rotates main templates while keeping Opsiyonel templates untouched', () => {
  const templates = [
    { id: 'day-a', name: 'Gün A', tag: 'Sıradaki' },
    { id: 'day-b', name: 'Gün B', tag: 'Ana Plan' },
    { id: 'day-c', name: 'Gün C', tag: 'Ana Plan' },
    { id: 'opt-arms', name: 'Kol Ekstra', tag: 'Opsiyonel' },
  ];
  const rotated = applyTemplateRotationById(templates, 'day-b');
  assert.deepEqual(rotated.map((t) => [t.id, t.tag]), [
    ['day-b', 'Sıradaki'],
    ['day-c', 'Ana Plan'],
    ['day-a', 'Ana Plan'],
    ['opt-arms', 'Opsiyonel'],
  ]);
});

test('mergeCatalogWithRemote preserves calibrated templates and dirty exercises', () => {
  const localCat = {
    rules: { noSquatOrBodyweight: true },
    exercises: [{ name: 'Lat Pulldown (Cable)', targetW1: 72.5 }],
    templates: [{ id: 'pull-b', name: 'Gün B', tag: 'Sıradaki', exercises: [{ name: 'Lat Pulldown (Cable)', targetWeight: 72.5 }] }],
    exerciseNotes: { 'Lat Pulldown (Cable)': 'Dirsekleri kalçaya çek' },
  };
  const remoteCat = {
    rules: { noSquatOrBodyweight: true },
    exercises: [{ name: 'Lat Pulldown (Cable)', targetW1: 60, peakPR: { est1RM: 100 } }],
    templates: [{ id: 'pull-b', name: 'Gün B', tag: 'Ana Plan', exercises: [{ name: 'Lat Pulldown (Cable)', targetWeight: 60 }] }],
    exerciseNotes: {},
  };

  const merged = mergeCatalogWithRemote(localCat, remoteCat, {
    catalogDirtyExercises: ['Lat Pulldown (Cable)'],
    catalogDirtyTemplates: true,
    catalogDirtyNotes: ['Lat Pulldown (Cable)'],
  });

  assert.equal(merged.exercises[0].targetW1, 72.5);
  assert.equal(merged.exercises[0].peakPR.est1RM, 100);
  assert.equal(merged.templates[0].exercises[0].targetWeight, 72.5);
  assert.equal(merged.exerciseNotes['Lat Pulldown (Cable)'], 'Dirsekleri kalçaya çek');
});

test('shardWorkoutsByYear partitions multi-year archives and estimateStorageStats calculates footprint', () => {
  const list = [
    { id: '2024-05-10_1800', date: '2024-05-10' },
    { id: '2026-12-20_1705', date: '2026-12-20' },
    { id: '2026-12-18_1800', date: '2026-12-18' },
  ];
  const shards = shardWorkoutsByYear(list);
  assert.deepEqual(Object.keys(shards), ['2024', '2026']);
  assert.equal(shards['2026'].length, 2);
  assert.equal(shards['2026'][0].id, '2026-12-20_1705');

  const stats = estimateStorageStats(list);
  assert.equal(stats.workoutCount, 3);
  assert.equal(stats.yearCount, 2);
});

test('Service Worker ASSET_VERSION matches index.html and precaches every local ES module', () => {
  const swSrc = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');

  const verMatch = swSrc.match(/const\s+ASSET_VERSION\s*=\s*'(\d+)'/);
  assert.ok(verMatch, 'sw.js must declare ASSET_VERSION');
  const ver = verMatch[1];

  assert.ok(htmlSrc.includes(`./app.js?v=${ver}`), `index.html must load ./app.js?v=${ver}`);
  assert.ok(htmlSrc.includes(`./styles.css?v=${ver}`), `index.html must load ./styles.css?v=${ver}`);
  assert.ok(htmlSrc.includes(`./studio.css?v=${ver}`), `index.html must load ./studio.css?v=${ver}`);
  assert.ok(htmlSrc.includes(`./apex.css?v=${ver}`), `index.html must load ./apex.css?v=${ver}`);
  assert.ok(htmlSrc.includes('https://generativelanguage.googleapis.com'), 'CSP connect-src must permit Gemini REST endpoint');

  // Every relative ES module imported across JS files MUST use ?v=${ver} and be precached in sw.js CORE_ASSETS
  const jsFiles = fs.readdirSync(ROOT_DIR).filter((f) => f.endsWith('.js') && f !== 'sw.js');
  const importRe = /from\s+['"]\.\/([^'"?]+)(?:\?v=(\d+))?['"]/g;

  for (const file of jsFiles) {
    const content = fs.readFileSync(path.join(ROOT_DIR, file), 'utf8');
    let m;
    while ((m = importRe.exec(content)) !== null) {
      const targetMod = m[1];
      const importVer = m[2];
      assert.equal(importVer, ver, `${file} imports ./${targetMod} with ?v=${importVer}, expected ?v=${ver}`);
      assert.ok(
        swSrc.includes(`./${targetMod}?v=\${ASSET_VERSION}`),
        `sw.js CORE_ASSETS must precache ./${targetMod}?v=\${ASSET_VERSION} (imported by ${file})`
      );
      assert.ok(fs.existsSync(path.join(ROOT_DIR, targetMod)), `Imported module ${targetMod} must exist on disk`);
    }
  }
});

test('Service Worker push handler omits silent: false and includes minimal showNotification fallback', () => {
  const swSrc = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
  const pushStart = swSrc.indexOf("self.addEventListener('push'");
  const pushEnd = swSrc.indexOf("self.addEventListener('pushsubscriptionchange'");
  assert.ok(pushStart !== -1 && pushEnd > pushStart, 'push listener must exist');
  const pushBlock = swSrc.slice(pushStart, pushEnd);
  assert.ok(!/silent\s*:\s*false/.test(pushBlock), 'push handler must not set silent: false');
  assert.ok(pushBlock.includes('.catch('), 'push handler must include a .catch() fallback for showNotification');
  const showCalls = pushBlock.match(/showNotification\s*\(/g) || [];
  assert.ok(showCalls.length >= 2, 'push handler must retry showNotification with minimal options in fallback');
});

test('v48 Offline-First: SW uses Cache-First navigation, redirect sanitization, ignoreVary, and persistent font cache', () => {
  const swSrc = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
  assert.ok(swSrc.includes("const FONTS_CACHE_NAME = 'kadans-fonts-v1'"), 'sw.js must maintain persistent fonts cache');
  assert.ok(swSrc.includes('toCacheableResponse'), 'sw.js must sanitize redirected responses for WebKit/Safari');
  assert.ok(swSrc.includes('{ ignoreVary: true }'), 'sw.js must match cached assets with ignoreVary: true');

  const navStart = swSrc.indexOf("if (event.request.mode === 'navigate')");
  const navEnd = swSrc.indexOf('// Other same-origin GETs:', navStart);
  assert.ok(navStart !== -1 && navEnd > navStart, 'navigate handler must exist');
  const navBlock = swSrc.slice(navStart, navEnd);
  const cacheMatchPos = navBlock.indexOf("cache.match('./index.html'");
  const fetchPos = navBlock.indexOf('fetchWithTimeout(');
  assert.ok(cacheMatchPos !== -1 && fetchPos !== -1 && cacheMatchPos < fetchPos, 'navigate handler must serve cached index.html BEFORE attempting network fetch');
});

test('v48 Offline-First: index.html fonts are non-render-blocking, IDB has timeout, and app.js boots cleanly offline', () => {
  const htmlSrc = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const idbSrc = fs.readFileSync(path.join(ROOT_DIR, 'storage-idb.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'app.js'), 'utf8');

  assert.ok(
    /<link[^>]*id="googleFontsLink"[^>]*media="print"/.test(htmlSrc),
    'index.html must load Google Fonts non-render-blocking with media="print" and id="googleFontsLink"'
  );
  assert.ok(idbSrc.includes('IDB_TIMEOUT_MS'), 'storage-idb.js must enforce an IndexedDB timeout guard');

  assert.ok(appSrc.includes("offline: { label:"), 'SYNC_STATUS_META must define an offline state');
  assert.ok(appSrc.includes("window.addEventListener('offline'"), 'app.js must listen for offline events');
  assert.ok(appSrc.includes('function enableDeferredFonts()'), 'app.js must activate deferred Google Fonts stylesheet');

  // renderAll() must run BEFORE awaiting background IDB hydration in init()
  const initStart = appSrc.indexOf('async function init()');
  const initBlock = appSrc.slice(initStart);
  const renderPos = initBlock.indexOf('renderAll();');
  const idbPos = initBlock.indexOf('hydrateWorkoutsFromIDB(');
  const pullPos = initBlock.indexOf('await pullFromGitHub(true)');
  assert.ok(renderPos !== -1 && idbPos !== -1 && renderPos < idbPos, 'init() must render UI before background IDB hydration');
  assert.ok(pullPos !== -1 && idbPos < pullPos, 'init() must await IDB hydration BEFORE triggering startup GitHub pull');
  assert.ok(
    initBlock.includes('if (hasGitHubConfig() && navigator.onLine !== false)'),
    'init() must guard startup GitHub sync with navigator.onLine !== false'
  );
});

test('v49 Regression: SW navigate handler checks isRootNavPath before serving cached index.html', () => {
  const swSrc = fs.readFileSync(path.join(ROOT_DIR, 'sw.js'), 'utf8');
  const navStart = swSrc.indexOf("if (event.request.mode === 'navigate')");
  const navEnd = swSrc.indexOf('// Other same-origin GETs:', navStart);
  const navBlock = swSrc.slice(navStart, navEnd);
  const rootCheckPos = navBlock.indexOf('if (!isRootNavPath(url)) return;');
  const cacheMatchPos = navBlock.indexOf("cache.match('./index.html'");
  assert.ok(rootCheckPos !== -1 && rootCheckPos < cacheMatchPos, 'navigate handler must skip non-root paths before returning root index.html');
});

test('v49 Regression: mergeMeasurementsWithRemote sorts initial remote entries descending and hydrateWorkoutsFromIDB filters tombstones', async () => {
  const remoteOutOfOrder = {
    profile: { heightCm: 182 },
    entries: [
      { date: '2026-12-10', weightKg: 93.0 },
      { date: '2026-12-21', weightKg: 91.1 },
      { date: '2026-12-15', weightKg: 92.2 },
    ],
  };
  const initialMerged = mergeMeasurementsWithRemote(null, remoteOutOfOrder, {});
  assert.deepEqual(initialMerged.entries.map((e) => e.date), ['2026-12-21', '2026-12-15', '2026-12-10']);

  // Without IndexedDB in Node, hydrateWorkoutsFromIDB still filters tombstones on fallback
  const hydrated = await hydrateWorkoutsFromIDB(
    [{ id: 'w1' }, { id: 'w2' }],
    'workout_pwa_workouts_v1',
    ['w1']
  );
  assert.deepEqual(hydrated.map((w) => w.id), ['w2']);
});

test('v49 Regression: Share Card applies bilateral dumbbell ×2 tonnage, skips warmup-only rows, and preserves cardio incline & speed', () => {
  const workout = {
    exercises: [
      {
        name: 'Warmup Only Lift',
        sets: [{ weight: 30, reps: 10, warmup: true, done: true }],
      },
      {
        name: 'Lateral Raise (Dumbbell)',
        sets: [
          { weight: '12,5', reps: 12, warmup: false, done: true },
          { weight: '12,5', reps: 12, warmup: false, done: true },
        ],
      },
      {
        name: 'Chest Press (Machine)',
        sets: [{ weight: 70, reps: 10, warmup: false, done: true }],
      },
    ],
    cardio: { durationMin: 15, distanceKm: 1.2, elevationM: 110, inclinePct: 9.2, speedKmh: 4.8, calories: 135 },
  };
  // Total bilateral volume = (12.5 * 12 * 2 * 2) + (70 * 10) = 600 + 700 = 1300
  const rows = computeShareCardExercises(workout, {
    totalVol: 1300,
    pairDumbbell: true,
    getInfo: (n) => (n.includes('Dumbbell') ? { equipment: 'Dumbbell' } : { equipment: 'Machine' }),
  });
  assert.equal(rows.length, 2);
  assert.equal(rows[0].name, 'Lateral Raise (Dumbbell)');
  assert.equal(rows[0].vol, 600);
  assert.equal(rows[0].sharePct, Math.round((600 / 1300) * 100));
  assert.equal(rows[1].vol, 700);

  const cItems = extractCardioMetrics(workout.cardio);
  assert.equal(cItems.length, 5);
  assert.deepEqual(cItems.map((i) => i.lbl), ['SÜRE', 'MESAFE', 'TIRMANIŞ', 'EĞİM', 'HIZ']);
});


