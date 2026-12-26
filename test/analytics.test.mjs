import test from 'node:test';
import assert from 'node:assert/strict';
import {
  est1RM,
  normalizeSetType,
  cycleSetType,
  applySetTypeToSet,
  formatRpeBadge,
  isExerciseBlockedByRules,
  isBilateralDumbbellExercise,
  calcVolume,
  calcSets,
  isCompoundExercise,
  computeSmartRestSec,
  computePeakRecovery,
  computeRelativeStrengthSeries,
  evaluateProgressiveOverload,
  computeSessionTargetRecommendations,
  computeWeeklyMuscleTargets,
  computeCardioMetrics,
  computeMovingAverageWeight,
  buildPlateBreakdown,
  workoutsToCSV,
} from '../analytics.js';
import { buildOfflineCoachAnalysis, containsForbiddenCoachText } from '../ai.js';

test('est1RM computes Epley 1RM accurately and clamps edge cases', () => {
  assert.equal(est1RM(100, 1), 100);
  assert.equal(est1RM(70, 12), 98);
  assert.equal(est1RM(0, 12), 0);
  assert.equal(est1RM(50, 0), 0);
});

test('Set types cycle deterministically: normal -> warmup -> drop -> failure -> normal', () => {
  const s = { weight: 60, reps: 10, warmup: false, done: true };
  assert.equal(normalizeSetType(s), 'normal');

  let t = cycleSetType(normalizeSetType(s));
  assert.equal(t, 'warmup');
  applySetTypeToSet(s, t);
  assert.equal(s.warmup, true);
  assert.equal(s.setType, undefined);

  t = cycleSetType(normalizeSetType(s));
  assert.equal(t, 'drop');
  applySetTypeToSet(s, t);
  assert.equal(s.warmup, false);
  assert.equal(s.setType, 'drop');

  t = cycleSetType(normalizeSetType(s));
  assert.equal(t, 'failure');
  applySetTypeToSet(s, t);
  assert.equal(s.warmup, false);
  assert.equal(s.setType, 'failure');

  t = cycleSetType(normalizeSetType(s));
  assert.equal(t, 'normal');
  applySetTypeToSet(s, t);
  assert.equal(s.warmup, false);
  assert.equal(s.setType, undefined);
});

test('Strict domain rule blocks squats and bodyweight exercises while allowing machine/cable abs', () => {
  assert.equal(isExerciseBlockedByRules({ name: 'Barbell Squat', equipment: 'Barbell' }, true), true);
  assert.equal(isExerciseBlockedByRules({ name: 'Bulgarian Split Squat', equipment: 'Dumbbell' }, true), true);
  assert.equal(isExerciseBlockedByRules({ name: 'Walking Lunges', equipment: 'Dumbbell' }, true), true);
  assert.equal(isExerciseBlockedByRules({ name: 'Push-ups', equipment: 'Bodyweight' }, true), true);
  assert.equal(isExerciseBlockedByRules({ name: 'Pull Up', equipment: 'Bodyweight' }, true), true);
  assert.equal(isExerciseBlockedByRules({ name: 'Crunch', equipment: 'Bodyweight' }, true), true);

  assert.equal(isExerciseBlockedByRules({ name: 'Cable Crunch', equipment: 'Cable' }, true), false);
  assert.equal(isExerciseBlockedByRules({ name: 'Ab Crunch (Machine)', equipment: 'Machine' }, true), false);
  assert.equal(isExerciseBlockedByRules({ name: 'Leg Press', equipment: 'Machine' }, true), false);
  assert.equal(isExerciseBlockedByRules({ name: 'Bicep Curl (Dumbbell)', equipment: 'Dumbbell' }, true), false);
});

test('Bilateral dumbbell volume doubles 2-hand dumbbell tonnage without doubling unilateral or machine lifts', () => {
  assert.equal(isBilateralDumbbellExercise('Lateral Raise (Dumbbell)', { equipment: 'Dumbbell' }), true);
  assert.equal(isBilateralDumbbellExercise('Incline Bench Press (Dumbbell)', { equipment: 'Dumbbell' }), true);
  assert.equal(isBilateralDumbbellExercise('One-Arm Dumbbell Row', { equipment: 'Dumbbell' }), false);
  assert.equal(isBilateralDumbbellExercise('Chest Press (Machine)', { equipment: 'Machine' }), false);

  const workout = {
    exercises: [
      {
        name: 'Lateral Raise (Dumbbell)',
        sets: [
          { weight: 10, reps: 10, warmup: true, done: true },
          { weight: 12.5, reps: 12, warmup: false, done: true },
        ],
      },
      {
        name: 'One-Arm Dumbbell Row',
        sets: [{ weight: 20, reps: 10, warmup: false, done: true }],
      },
      {
        name: 'Chest Press (Machine)',
        sets: [{ weight: 65, reps: 10, warmup: false, done: true }],
      },
    ],
  };

  // Without pairDumbbell: (12.5*12) + (20*10) + (65*10) = 150 + 200 + 650 = 1000
  assert.equal(calcVolume(workout, { pairDumbbell: false }), 1000);
  // With pairDumbbell: (12.5*12*2) + (20*10*1) + (65*10*1) = 300 + 200 + 650 = 1150
  assert.equal(calcVolume(workout, { pairDumbbell: true }), 1150);
  assert.equal(calcSets(workout), 3);
});

test('Smart Rest Timer distinguishes warmup, drop-set transition, compound, isolation, and failure sets', () => {
  assert.equal(isCompoundExercise('Chest Press (Machine)'), true);
  assert.equal(isCompoundExercise('Lat Pulldown (Cable)'), true);
  assert.equal(isCompoundExercise('Lateral Raise (Dumbbell)'), false);
  assert.equal(isCompoundExercise('Triceps Pushdown (Cable - Straight Bar)'), false);

  const warm = computeSmartRestSec({ exerciseName: 'Chest Press (Machine)', setType: 'warmup', baseRestSec: 120, autoRest: true });
  assert.equal(warm.seconds, 60);
  assert.equal(warm.kind, 'warmup');

  const dropPrep = computeSmartRestSec({ exerciseName: 'Chest Press (Machine)', setType: 'normal', baseRestSec: 120, autoRest: true, nextSetIsDrop: true });
  assert.equal(dropPrep.seconds, 25);
  assert.equal(dropPrep.kind, 'drop');

  const comp = computeSmartRestSec({ exerciseName: 'Chest Press (Machine)', setType: 'normal', baseRestSec: 120, autoRest: true });
  assert.equal(comp.seconds, 120);
  assert.equal(comp.kind, 'compound');

  const compFail = computeSmartRestSec({ exerciseName: 'Chest Press (Machine)', setType: 'failure', baseRestSec: 120, autoRest: true });
  assert.equal(compFail.seconds, 150);

  const iso = computeSmartRestSec({ exerciseName: 'Lateral Raise (Dumbbell)', setType: 'normal', baseRestSec: 120, autoRest: true });
  assert.equal(iso.seconds, 90);
  assert.equal(iso.kind, 'isolation');
});

test('Peak PR recovery (%) and Relative Strength (1RM / Body Weight) series compute accurately', () => {
  const rec = computePeakRecovery(93.3, { weight: 80, reps: 10, est1RM: 106.7 });
  assert.equal(rec.roundedPct, 87);
  assert.equal(rec.isPeakOrAbove, false);
  assert.equal(rec.label, 'Zirve %87');

  const newPeak = computePeakRecovery(108, { weight: 80, reps: 10, est1RM: 106.7 });
  assert.equal(newPeak.isPeakOrAbove, true);

  const rel = computeRelativeStrengthSeries(
    [
      { date: '2026-12-01', bestRM: 95 },
      { date: '2026-12-20', bestRM: 98 },
    ],
    [
      { date: '2026-11-30', weightKg: 95 },
      { date: '2026-12-19', weightKg: 91.5 },
    ]
  );
  assert.equal(rel.points.length, 2);
  assert.equal(rel.points[0].val, 1);
  assert.equal(rel.points[1].val, 1.07);
  assert.equal(rel.best.val, 1.07);
});

test('Progressive overload ignores drop-set weight drops and respects RPE 7 vs RPE 9+', () => {
  const nowMs = new Date(2026, 11, 21).getTime();

  // Top sets hit 12 reps + 1 lighter drop set at end -> should NOT penalize top sets, recommends +2.5 kg!
  const withDrop = evaluateProgressiveOverload({
    exerciseName: 'Seated Row (Cable)',
    lastPerf: {
      date: '2026-12-20',
      rpe: 8,
      sets: [
        { weight: 70, reps: 12, done: true },
        { weight: 70, reps: 12, done: true },
        { weight: 55, reps: 12, setType: 'drop', done: true },
      ],
    },
    targetRepsStr: '10-12',
    targetWeight: 70,
    nowMs,
  });
  assert.equal(withDrop.mode, 'up');
  assert.equal(withDrop.suggestedWeight, 72.5);

  // Same top sets but marked RPE 9.5 ("Zor") -> holds weight to consolidate form
  const hardRpe = evaluateProgressiveOverload({
    exerciseName: 'Seated Row (Cable)',
    lastPerf: {
      date: '2026-12-20',
      rpe: 9.5,
      sets: [
        { weight: 70, reps: 12, done: true },
        { weight: 70, reps: 12, done: true },
      ],
    },
    targetRepsStr: '10-12',
    targetWeight: 70,
    nowMs,
  });
  assert.equal(hardRpe.mode, 'hold');
  assert.equal(hardRpe.suggestedWeight, 70);
  assert.equal(formatRpeBadge(9.5), 'RPE 9+ · Zor');
});

test('Post-workout target calibration suggests template updates when upper reps or target weight exceeded', () => {
  const templates = [
    {
      id: 'pull-b',
      name: 'Gün B — Çekiş & Arka Bacak',
      tag: 'Ana Plan',
      exercises: [
        { name: 'Lat Pulldown (Cable)', sets: 3, targetReps: '10-12', targetWeight: 60 },
        { name: 'Seated Row (Cable)', sets: 3, targetReps: '10-12', targetWeight: 60 },
      ],
    },
  ];
  const workout = {
    id: '2026-12-20_1705',
    date: '2026-12-20',
    templateId: 'pull-b',
    exercises: [
      {
        name: 'Lat Pulldown (Cable)',
        sets: [
          { weight: 70, reps: 12, done: true },
          { weight: 70, reps: 12, done: true },
        ],
      },
      {
        name: 'Seated Row (Cable)',
        sets: [
          { weight: 65, reps: 10, done: true },
          { weight: 65, reps: 10, done: true },
        ],
      },
    ],
  };

  const recs = computeSessionTargetRecommendations(workout, templates, () => ({ step: 2.5, equipment: 'Cable' }));
  assert.equal(recs.length, 2);
  assert.equal(recs[0].exerciseName, 'Lat Pulldown (Cable)');
  assert.equal(recs[0].newWeight, 72.5);
  assert.equal(recs[1].exerciseName, 'Seated Row (Cable)');
  assert.equal(recs[1].newWeight, 65);
});

test('Weekly muscle targets & Push/Pull/Legs balance compute set ratios cleanly', () => {
  const infoMap = {
    'Chest Press (Machine)': { muscle: 'Göğüs' },
    'Shoulder Press (Machine)': { muscle: 'Omuz' },
    'Lat Pulldown (Cable)': { muscle: 'Sırt' },
    'Leg Press': { muscle: 'Bacak' },
  };
  const recent = [
    {
      exercises: [
        { name: 'Chest Press (Machine)', sets: [{ reps: 10 }, { reps: 10 }, { reps: 10 }] },
        { name: 'Shoulder Press (Machine)', sets: [{ reps: 10 }, { reps: 10 }, { reps: 10 }] },
        { name: 'Lat Pulldown (Cable)', sets: [{ reps: 10 }, { reps: 10 }, { reps: 10 }, { reps: 10 }] },
        { name: 'Leg Press', sets: [{ reps: 12 }, { reps: 12 }] },
      ],
    },
  ];
  const res = computeWeeklyMuscleTargets(recent, [], (n) => infoMap[n]);
  assert.equal(res.ppl.pushSets, 6);
  assert.equal(res.ppl.pullSets, 4);
  assert.equal(res.ppl.legSets, 2);
  assert.equal(res.ppl.pushPct + res.ppl.pullPct + res.ppl.legPct, 100);
});

test('Cardio telemetry computes effective incline, average speed, and missing-duration estimate', () => {
  const full = computeCardioMetrics({ durationMin: 13.17, distanceKm: 1.08, elevationM: 100 });
  assert.equal(full.effectiveInclinePct, 9.3);
  assert.equal(full.avgSpeedKmh, 4.9);
  assert.equal(full.missingDuration, false);

  const missing = computeCardioMetrics({ durationMin: 0, distanceKm: 1.08, elevationM: 100 });
  assert.equal(missing.missingDuration, true);
  assert.equal(missing.estimatedDurationMin, 14);
});

test('7-day moving average weight & waist delta work cleanly without GLP fields', () => {
  const entries = [
    { date: '2026-12-10', weightKg: 93.0, waistCm: 101.0 },
    { date: '2026-12-13', weightKg: 92.4 },
    { date: '2026-12-16', weightKg: 91.8, waistCm: 99.5 },
  ];
  const ma = computeMovingAverageWeight(entries, 7);
  assert.equal(ma.series.length, 3);
  assert.equal(ma.latestMa7, 92.4);
  assert.equal(ma.waistSummary.deltaCm, -1.5);
});

test('Plate breakdown & UTF-8 BOM CSV export handle W/D/F sets, RPE, and cardio rows', () => {
  const plates = buildPlateBreakdown(100, 20);
  assert.deepEqual(plates.perSide, [20, 20]);

  const csv = workoutsToCSV([
    {
      id: '2026-12-20_1705',
      date: '2026-12-20',
      startTime: '17:05',
      name: 'Gün B, Çekiş',
      durationMin: 48,
      notes: 'Harika "pump" seansı',
      exercises: [
        {
          name: 'Lat Pulldown (Cable)',
          rpe: 8,
          sets: [
            { weight: 40, reps: 12, warmup: true, done: true },
            { weight: 70, reps: 12, warmup: false, done: true },
            { weight: 55, reps: 10, warmup: false, setType: 'drop', done: true },
          ],
        },
      ],
      cardio: { type: 'Eğimli Yürüyüş', durationMin: 15, distanceKm: 1.2, elevationM: 110 },
    },
  ]);

  assert.equal(csv.startsWith('\uFEFFDate,Workout Name,Duration'), true);
  assert.equal(csv.includes('"Gün B, Çekiş"'), true);
  assert.equal(csv.includes('"Harika ""pump"" seansı"'), true);
  assert.equal(csv.includes(',Lat Pulldown (Cable),W,40,12,'), true);
  assert.equal(csv.includes(',Lat Pulldown (Cable),1,70,12,0,0,,'), true);
  assert.equal(csv.includes(',Lat Pulldown (Cable),D,55,10,0,0,Drop set,'), true);
  assert.equal(csv.includes(',Eğimli Yürüyüş,1,0,0,1.2,900,'), true);
});

test('Offline coach produces motivating Turkish feedback and never recommends squats or bodyweight exercises', () => {
  const coach = buildOfflineCoachAnalysis(
    {
      name: 'Gün A — İtiş & Ön Bacak',
      durationMin: 45,
      exercises: [
        {
          name: 'Pec Deck / Fly (Machine)',
          sets: [{ weight: 55, reps: 12, done: true }],
        },
        {
          name: 'Chest Press (Machine)',
          sets: [
            { weight: 70, reps: 10, done: true },
            { weight: 55, reps: 10, setType: 'drop', done: true },
          ],
        },
      ],
      cardio: { durationMin: 15, distanceKm: 1.1, elevationM: 100 },
    },
    {
      getInfo: (n) => ({ muscle: 'Göğüs', peakPR: { est1RM: 100 } }),
    }
  );
  assert.equal(coach.source, 'offline-coach');
  assert.equal(coach.bullets.length, 3);
  const joined = `${coach.headline} ${coach.bullets.join(' ')}`.toLowerCase();
  assert.equal(/squat|şınav|barfiks|push-up|pull-up|plank|lunge/.test(joined), false);
  // Detects isolation-before-compound ordering on Göğüs!
  assert.equal(joined.includes('sıralama notu'), true);

  assert.equal(containsForbiddenCoachText('Sonraki seansta Goblet Squat veya Lunge dene.'), true);
  assert.equal(containsForbiddenCoachText('Bitirişte 2 set şınav ya da barfiks ekle.'), true);
  assert.equal(containsForbiddenCoachText('Chest Press (Machine) 72.5 kg hedefle.'), false);
});

