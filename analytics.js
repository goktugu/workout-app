// KADANS v46 — Core Domain Analytics, Smart Coach, Cardio Telemetry & CSV Engine
// Pure ES module (zero DOM dependency) shared by Classic, Atelier, Apex HUD, and unit tests.

export function toNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  const n = Number(String(v ?? '').trim().replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

export function parseOptNum(v) {
  const s = String(v ?? '').trim().replace(',', '.');
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function est1RM(w, r) {
  const weight = toNum(w);
  const reps = Math.min(30, toNum(r));
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return Math.round(weight * 10) / 10;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

// ---------------- SET TYPES & RPE ----------------

export const SET_TYPES = ['normal', 'warmup', 'drop', 'failure'];

export const SET_TYPE_META = {
  normal: { code: '', label: 'Çalışma Seti', shortLabel: 'Normal' },
  warmup: { code: 'W', label: 'Isınma Seti', shortLabel: 'Isınma' },
  drop: { code: 'D', label: 'Drop Set', shortLabel: 'Drop' },
  failure: { code: 'F', label: 'Tükeniş Seti', shortLabel: 'Tükeniş' },
};

export const RPE_CHOICES = [
  { value: 7, key: 'easy', label: 'Rahat', sub: 'RPE 7 · +2-3 tkr' },
  { value: 8, key: 'good', label: 'Tam', sub: 'RPE 8 · +1-2 tkr' },
  { value: 9.5, key: 'hard', label: 'Zor', sub: 'RPE 9+ · Limit' },
];

export function normalizeSetType(setObj) {
  if (!setObj || typeof setObj !== 'object') return 'normal';
  if (setObj.warmup) return 'warmup';
  const raw = String(setObj.setType || '').toLowerCase();
  if (raw === 'warmup') return 'warmup';
  if (raw === 'drop') return 'drop';
  if (raw === 'failure') return 'failure';
  return 'normal';
}

export function cycleSetType(currentType) {
  const norm = SET_TYPES.includes(currentType) ? currentType : 'normal';
  const idx = SET_TYPES.indexOf(norm);
  return SET_TYPES[(idx + 1) % SET_TYPES.length];
}

export function applySetTypeToSet(setObj, nextType) {
  if (!setObj || typeof setObj !== 'object') return setObj;
  const clean = SET_TYPES.includes(nextType) ? nextType : 'normal';
  setObj.warmup = clean === 'warmup';
  if (clean === 'normal' || clean === 'warmup') {
    delete setObj.setType;
  } else {
    setObj.setType = clean;
  }
  return setObj;
}

export function formatRpeBadge(rpeVal) {
  const n = Number(rpeVal);
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n <= 7.2) return 'RPE 7 · Rahat';
  if (n <= 8.5) return 'RPE 8 · Tam';
  return 'RPE 9+ · Zor';
}

// ---------------- EQUIPMENT, RULES & BILATERAL DUMBBELL VOLUME ----------------

export function inferEquipment(name = '') {
  const n = String(name || '').toLowerCase();
  if (n.includes('cable') || n.includes('kablo') || n.includes('pulldown') || n.includes('pushdown') || n.includes('face pull') || n.includes('crossover') || n.includes('rope') || n.includes('low row') || n.includes('pallof') || n.includes('bayesian') || n.includes('pullover')) return 'Cable';
  if (n.includes('plate loaded')) return 'Plate Loaded';
  if (n.includes('machine') || n.includes('makine') || n.includes('pec deck') || n.includes('leg press') || n.includes('leg extension') || n.includes('leg curl') || n.includes('vertical traction') || n.includes('abductor') || n.includes('adductor')) return 'Machine';
  if (n.includes('dumbbell') || n.includes('dumbell') || n.includes('dambıl')) return 'Dumbbell';
  if (n.includes('barbell') || n.includes('z-bar') || n.includes('ez-bar') || n.includes('deadlift') || n.includes('squat') || n.includes('hip thrust') || n.includes('skull crusher')) return 'Barbell';
  if (n.includes('band')) return 'Band';
  if (n.includes('bodyweight') || /\b(push[ -]?ups?|pull[ -]?ups?|chin[ -]?ups?|dips?|plank|burpees?|sit[ -]?ups?|crunch|ab roller|hanging leg raise|hyperextension)\b/.test(n)) return 'Bodyweight';
  return 'Machine';
}

export function isExerciseBlockedByRules(ex, enforceStrict = true) {
  if (!enforceStrict) return false;
  const n = String(ex?.name || '').toLowerCase();
  const eq = String(ex?.equipment || '').toLowerCase();
  if (eq === 'bodyweight') return true;
  if (/\b(squat|lunges?|bodyweight|push[ -]?ups?|pull[ -]?ups?|chin[ -]?ups?|dips?|plank|burpees?|sit[ -]?ups?|ab roller|hanging leg raise|hyperextension)\b/i.test(n)) {
    return true;
  }
  const hasApparatus = ['cable', 'machine', 'dumbbell', 'plate loaded', 'band'].includes(eq)
    || /\b(cable|machine|dumbbell|dumbell|band|plate loaded)\b/i.test(n);
  if (/\bcrunch\b/i.test(n) && !hasApparatus) {
    return true;
  }
  return false;
}

const UNILATERAL_OR_SINGLE_DB_RE = /\b(one[ -]?arm|single[ -]?arm|tek kol|concentration|russian twist|goblet|pullover)\b/i;

export function isBilateralDumbbellExercise(name = '', info = null) {
  const eq = String(info?.equipment || inferEquipment(name)).toLowerCase();
  const n = String(name || '').toLowerCase();
  const isDb = eq === 'dumbbell' || n.includes('dumbbell') || n.includes('dumbell') || n.includes('dambıl');
  if (!isDb) return false;
  if (UNILATERAL_OR_SINGLE_DB_RE.test(n)) return false;
  // Standing overhead two-hand single-dumbbell triceps extension is typically single dumbbell unless specified
  if (n.includes('triceps extension') && !n.includes('kickback')) return false;
  return true;
}

export function getVolumeMultiplier(name = '', info = null, pairDumbbell = false) {
  if (!pairDumbbell) return 1;
  return isBilateralDumbbellExercise(name, info) ? 2 : 1;
}

export function calcVolume(workout, opts = {}) {
  if (!workout || !Array.isArray(workout.exercises)) return 0;
  const pairDumbbell = Boolean(opts.pairDumbbell);
  const getInfo = typeof opts.getInfo === 'function' ? opts.getInfo : null;
  let vol = 0;
  for (const ex of workout.exercises) {
    const info = getInfo ? getInfo(ex.name) : null;
    const mult = getVolumeMultiplier(ex.name, info, pairDumbbell);
    for (const s of ex.sets || []) {
      if (s.done !== false && !s.warmup) {
        vol += toNum(s.weight) * toNum(s.reps) * mult;
      }
    }
  }
  return Math.round(vol);
}

export function calcSets(workout) {
  if (!workout || !Array.isArray(workout.exercises)) return 0;
  let count = 0;
  for (const ex of workout.exercises) {
    for (const s of ex.sets || []) {
      if (s.done !== false && !s.warmup) count++;
    }
  }
  return count;
}

// ---------------- COMPOUND VS ISOLATION & SMART REST TIMER ----------------

const ISOLATION_OVERRIDE_RE = /\b(fly|flyes|crossover|pec deck|reverse fly|lateral raise|front raise|rear delt|face pull|pull apart|curl|pushdown|triceps extension|skull crusher|kickback|leg extension|leg curl|calf|abductor|adductor|shrug|straight[ -]?arm pulldown|pullover|crunch|pallof|twist)\b/i;
const COMPOUND_RE = /\b(chest press|bench press|shoulder press|overhead press|arnold press|military press|leg press|low row|seated cable row|t-bar row|bent over row|dumbbell row|supported row|vertical traction|lat pulldown|deadlift|romanian deadlift|hip thrust|upright row|close-grip bench)\b/i;

export function isCompoundExercise(name = '', info = null) {
  const n = String(name || '').toLowerCase();
  if (ISOLATION_OVERRIDE_RE.test(n)) return false;
  if (COMPOUND_RE.test(n)) return true;
  const primCount = Array.isArray(info?.primary) ? info.primary.length : 0;
  const secCount = Array.isArray(info?.secondary) ? info.secondary.length : 0;
  return primCount + secCount >= 3;
}

export function computeSmartRestSec({
  exerciseName = '',
  info = null,
  setType = 'normal',
  baseRestSec = 120,
  autoRest = true,
  nextSetIsDrop = false,
} = {}) {
  const base = Number.isFinite(Number(baseRestSec)) && Number(baseRestSec) >= 30 ? Number(baseRestSec) : 120;
  if (!autoRest) {
    return { seconds: base, kind: 'fixed', label: 'DİNLENME' };
  }
  if (setType === 'warmup') {
    return { seconds: Math.min(60, base), kind: 'warmup', label: 'DİNLENME · ISINMA' };
  }
  if (nextSetIsDrop) {
    return { seconds: 25, kind: 'drop', label: 'DROP SET · HAZIRLAN' };
  }
  const compound = isCompoundExercise(exerciseName, info);
  if (compound) {
    const sec = setType === 'failure' ? Math.min(180, base + 30) : base;
    return { seconds: sec, kind: 'compound', label: 'DİNLENME · BİLEŞİK' };
  }
  const isoBase = Math.max(60, Math.min(90, base - 30));
  const sec = setType === 'failure' ? Math.min(120, isoBase + 15) : isoBase;
  return { seconds: sec, kind: 'isolation', label: 'DİNLENME · İZOLASYON' };
}

// ---------------- PEAK PR RECOVERY (%) & RELATIVE STRENGTH (×BW) ----------------

export function computePeakRecovery(currentRM, peakPR) {
  const cur = toNum(currentRM);
  if (cur <= 0 || !peakPR) return null;
  const peakRM = toNum(peakPR.est1RM) || est1RM(peakPR.weight, peakPR.reps);
  if (peakRM <= 0) return null;
  const rawPct = (cur / peakRM) * 100;
  const pct = Math.round(rawPct * 10) / 10;
  const roundedInt = Math.round(rawPct);
  return {
    currentRM: Math.round(cur * 10) / 10,
    peakRM: Math.round(peakRM * 10) / 10,
    pct,
    roundedPct: roundedInt,
    isPeakOrAbove: pct >= 99.8,
    label: pct >= 99.8 ? `%${roundedInt} Zirve!` : `Zirve %${roundedInt}`,
  };
}

export function resolveBodyWeightForDate(dateIso, entries = [], fallbackKg = null) {
  const valid = (Array.isArray(entries) ? entries : [])
    .filter((e) => e && e.date && Number.isFinite(Number(e.weightKg)) && Number(e.weightKg) > 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  if (!valid.length) {
    const fb = Number(fallbackKg);
    return Number.isFinite(fb) && fb > 0 ? fb : null;
  }
  if (!dateIso) return Number(valid[valid.length - 1].weightKg);
  let chosen = null;
  for (const e of valid) {
    if (e.date <= dateIso) chosen = e;
    else break;
  }
  if (chosen) return Number(chosen.weightKg);
  return Number(valid[0].weightKg);
}

export function computeRelativeStrengthSeries(chronoHistory = [], measurementEntries = [], fallbackKg = null) {
  const points = [];
  for (const h of Array.isArray(chronoHistory) ? chronoHistory : []) {
    const rm = toNum(h?.bestRM);
    if (rm <= 0) continue;
    const bw = resolveBodyWeightForDate(h.date, measurementEntries, fallbackKg);
    if (!bw || bw <= 0) continue;
    const ratio = Math.round((rm / bw) * 100) / 100;
    points.push({
      date: h.date,
      val: ratio,
      rm,
      bw,
    });
  }
  const latest = points.length ? points[points.length - 1] : null;
  const best = points.reduce((m, p) => (!m || p.val > m.val ? p : m), null);
  return { points, latest, best };
}

// ---------------- PROGRESSIVE OVERLOAD COACH & TARGET CALIBRATION ----------------

export function getCoreWorkingSets(sets = []) {
  const allWork = (Array.isArray(sets) ? sets : []).filter(
    (s) => !s.warmup && s.done !== false && toNum(s.weight) > 0 && toNum(s.reps) > 0
  );
  if (!allWork.length) return [];
  const nonDrop = allWork.filter((s) => normalizeSetType(s) !== 'drop');
  return nonDrop.length ? nonDrop : allWork;
}

export function evaluateProgressiveOverload({
  exerciseName = '',
  lastPerf = null,
  info = null,
  targetRepsStr = '10-12',
  targetWeight = null,
  nowMs = Date.now(),
} = {}) {
  if (!lastPerf || !Array.isArray(lastPerf.sets) || !lastPerf.sets.length) return null;
  const hasCurrentTarget = toNum(targetWeight) > 0 || toNum(info?.targetW1) > 0;
  if (hasCurrentTarget && lastPerf.date) {
    const [y, m, d] = String(lastPerf.date).split('-').map(Number);
    if (y && m && d) {
      const ageDays = (nowMs - new Date(y, m - 1, d).getTime()) / 86400000;
      if (ageDays > 60) return null;
    }
  }

  const nums = String(targetRepsStr || '10-12').match(/\d+/g)?.map(Number) || [10, 12];
  const lowerRep = nums[0] || 10;
  const upperRep = nums[nums.length - 1] || 12;

  const coreSets = getCoreWorkingSets(lastPerf.sets);
  if (!coreSets.length) return null;

  const topW = coreSets.reduce((mx, s) => Math.max(mx, toNum(s.weight)), 0);
  if (topW <= 0) return null;

  const isDb = /dumbbell|dumbell|dambıl/i.test(String(info?.equipment || exerciseName));
  const step = Number(info?.step) > 0 ? Number(info.step) : (isDb && topW <= 20 ? 2 : 2.5);
  const lastRpe = toNum(lastPerf.rpe);

  const topWeightSets = coreSets.filter((s) => toNum(s.weight) >= topW);
  const hitUpperCount = topWeightSets.filter((s) => toNum(s.reps) >= upperRep).length;
  const exceededUpperCount = topWeightSets.filter((s) => toNum(s.reps) > upperRep).length;
  const needed = Math.min(2, coreSets.length);

  // If athlete marked session as "Zor" (RPE 9+), don't push weight prematurely unless reps clearly exceeded ceiling
  if (lastRpe >= 9 && hitUpperCount >= needed && exceededUpperCount < needed) {
    return {
      mode: 'hold',
      suggestedWeight: topW,
      step: 0,
      text: `${topW} kg · RPE 9+ sonrası formu sabitle`,
    };
  }

  // Easy RPE (<= 7.2): allow weight bump even if 1 strong top set hit upper rep and others hit at least lowerRep
  const easyReady = lastRpe > 0 && lastRpe <= 7.2 && hitUpperCount >= 1 && topWeightSets.every((s) => toNum(s.reps) >= lowerRep);

  if (hitUpperCount >= needed || easyReady) {
    const nextW = Math.round((topW + step) * 10) / 10;
    return {
      mode: 'up',
      suggestedWeight: nextW,
      step,
      text: `+${step} kg dene (${nextW} kg)`,
    };
  }

  return {
    mode: 'reps',
    suggestedWeight: topW,
    step: 0,
    text: `${topW} kg · +1 tekrar hedefle`,
  };
}

export function computeSessionTargetRecommendations(workout, templates = [], getInfo = null) {
  if (!workout || !Array.isArray(workout.exercises) || !Array.isArray(templates) || !templates.length) {
    return [];
  }

  const recs = [];
  for (const ex of workout.exercises) {
    const coreSets = getCoreWorkingSets(ex.sets);
    if (!coreSets.length) continue;

    // Find matching templates (prefer the workout's own template, but include any main template containing this exercise)
    const matchingTpls = templates.filter((t) =>
      Array.isArray(t.exercises) && t.exercises.some((te) => te.name === ex.name)
    );
    if (!matchingTpls.length) continue;

    const primaryTpl = matchingTpls.find((t) => t.id === workout.templateId) || matchingTpls[0];
    const tplEx = primaryTpl.exercises.find((te) => te.name === ex.name);
    if (!tplEx) continue;

    const curTarget = toNum(tplEx.targetWeight);
    const info = typeof getInfo === 'function' ? getInfo(ex.name) : null;
    const nums = String(tplEx.targetReps || '10-12').match(/\d+/g)?.map(Number) || [10, 12];
    const lowerRep = nums[0] || 10;
    const upperRep = nums[nums.length - 1] || 12;

    const topW = coreSets.reduce((mx, s) => Math.max(mx, toNum(s.weight)), 0);
    if (topW <= 0) continue;

    const coach = evaluateProgressiveOverload({
      exerciseName: ex.name,
      lastPerf: { date: workout.date, sets: ex.sets, rpe: ex.rpe },
      info,
      targetRepsStr: tplEx.targetReps || '10-12',
      targetWeight: curTarget,
    });

    let suggested = null;
    let reason = '';

    if (coach?.mode === 'up' && coach.suggestedWeight > curTarget) {
      suggested = coach.suggestedWeight;
      reason = `${topW} kg üst tekrar hedefini tamamladı`;
    } else {
      // Check if athlete already lifted heavier than template targetWeight cleanly (>= lowerRep)
      const solidAtTop = coreSets.filter((s) => toNum(s.weight) >= topW && toNum(s.reps) >= Math.max(6, lowerRep - 2));
      if (topW > curTarget && solidAtTop.length >= 1) {
        suggested = topW;
        reason = `Şablon hedefi (${curTarget || '—'} kg) aşıldı`;
      }
    }

    if (suggested && suggested > 0 && Math.abs(suggested - curTarget) >= 0.5) {
      recs.push({
        exerciseName: ex.name,
        oldWeight: curTarget,
        newWeight: suggested,
        delta: Math.round((suggested - curTarget) * 10) / 10,
        targetReps: `${lowerRep}-${upperRep}`,
        reason,
        templateId: primaryTpl.id,
        templateName: primaryTpl.name,
      });
    }
  }
  return recs;
}

// ---------------- WEEKLY MUSCLE TARGET BANDS & PUSH / PULL / LEGS BALANCE ----------------

const DEFAULT_WEEKLY_MUSCLE_TARGETS = {
  'Göğüs': 9,
  'Sırt': 12,
  'Bacak': 9,
  'Omuz': 9,
  'Biceps': 9,
  'Triceps': 6,
};

export function computeWeeklyMuscleTargets(recent7dWorkouts = [], templates = [], getInfo = null) {
  const mainTemplates = (Array.isArray(templates) ? templates : []).filter((t) => t && t.tag !== 'Opsiyonel');
  const derivedTargets = { ...DEFAULT_WEEKLY_MUSCLE_TARGETS };

  if (mainTemplates.length >= 2 && typeof getInfo === 'function') {
    const sums = {};
    for (const tpl of mainTemplates) {
      for (const te of tpl.exercises || []) {
        const m = getInfo(te.name)?.muscle;
        if (!m || m === 'Diğer' || m === 'Karın') continue;
        sums[m] = (sums[m] || 0) + (Math.max(1, Number(te.sets) || 3));
      }
    }
    for (const k of Object.keys(DEFAULT_WEEKLY_MUSCLE_TARGETS)) {
      if (sums[k] > 0) derivedTargets[k] = sums[k];
    }
  }

  const actual = {
    'Göğüs': 0,
    'Sırt': 0,
    'Bacak': 0,
    'Omuz': 0,
    'Biceps': 0,
    'Triceps': 0,
    'Karın': 0,
  };

  for (const w of Array.isArray(recent7dWorkouts) ? recent7dWorkouts : []) {
    for (const ex of w.exercises || []) {
      const workSets = (ex.sets || []).filter((s) => !s.warmup && s.done !== false && toNum(s.reps) > 0).length;
      if (workSets <= 0) continue;
      const m = (typeof getInfo === 'function' ? getInfo(ex.name)?.muscle : ex.muscle) || 'Diğer';
      if (Object.prototype.hasOwnProperty.call(actual, m)) {
        actual[m] += workSets;
      }
    }
  }

  const rows = Object.keys(DEFAULT_WEEKLY_MUSCLE_TARGETS).map((muscle) => {
    const target = derivedTargets[muscle] || 9;
    const sets = actual[muscle] || 0;
    const pct = Math.min(100, Math.round((sets / target) * 100));
    const status = sets >= target ? 'optimal' : (sets >= Math.ceil(target * 0.5) ? 'progress' : 'low');
    return { muscle, sets, target, pct, status };
  });

  const pushSets = actual['Göğüs'] + actual['Omuz'] + actual['Triceps'];
  const pullSets = actual['Sırt'] + actual['Biceps'];
  const legSets = actual['Bacak'];
  const totalPPL = pushSets + pullSets + legSets;

  const ppl = {
    pushSets,
    pullSets,
    legSets,
    total: totalPPL,
    pushPct: totalPPL > 0 ? Math.round((pushSets / totalPPL) * 100) : 0,
    pullPct: totalPPL > 0 ? Math.round((pullSets / totalPPL) * 100) : 0,
    legPct: totalPPL > 0 ? Math.max(0, 100 - Math.round((pushSets / totalPPL) * 100) - Math.round((pullSets / totalPPL) * 100)) : 0,
  };

  return { rows, ppl, actual };
}

// ---------------- CARDIO TELEMETRY & MOVING AVERAGE WEIGHT ----------------

export function computeCardioMetrics(c) {
  if (!c || typeof c !== 'object') {
    return {
      hasAny: false,
      durationMin: 0,
      distanceKm: 0,
      elevationM: 0,
      effectiveInclinePct: 0,
      avgSpeedKmh: 0,
      missingDuration: false,
      estimatedDurationMin: 0,
    };
  }
  const durationMin = Math.max(0, toNum(c.durationMin));
  const distanceKm = Math.max(0, toNum(c.distanceKm));
  const elevationM = Math.max(0, toNum(c.elevationM));
  const explicitIncline = Math.max(0, toNum(c.inclinePct));
  const explicitSpeed = Math.max(0, toNum(c.speedKmh));

  let effectiveInclinePct = explicitIncline;
  if (effectiveInclinePct <= 0 && distanceKm > 0.05 && elevationM > 0) {
    effectiveInclinePct = Math.min(30, Math.round(((elevationM / (distanceKm * 1000)) * 100) * 10) / 10);
  }

  let avgSpeedKmh = explicitSpeed;
  if (avgSpeedKmh <= 0 && durationMin > 0 && distanceKm > 0) {
    avgSpeedKmh = Math.min(25, Math.round((distanceKm / (durationMin / 60)) * 10) / 10);
  }

  const hasAny = durationMin > 0 || distanceKm > 0 || elevationM > 0 || explicitIncline > 0;
  const missingDuration = durationMin <= 0 && (distanceKm > 0 || elevationM > 0);
  const estimatedDurationMin = missingDuration
    ? (distanceKm > 0 ? Math.max(5, Math.round((distanceKm / 4.5) * 60)) : Math.max(5, Math.round(elevationM / 7)))
    : durationMin;

  return {
    hasAny,
    durationMin,
    distanceKm,
    elevationM,
    effectiveInclinePct,
    avgSpeedKmh,
    missingDuration,
    estimatedDurationMin,
  };
}

export function computeMovingAverageWeight(entries = [], windowDays = 7) {
  const chrono = (Array.isArray(entries) ? entries : [])
    .filter((e) => e && e.date && Number.isFinite(Number(e.weightKg)) && Number(e.weightKg) > 0)
    .map((e) => ({ date: e.date, weightKg: Number(e.weightKg), estimated: Boolean(e.estimated) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const windowMs = Math.max(1, windowDays) * 86400000;
  const series = chrono.map((pt, idx) => {
    const [y, m, d] = pt.date.split('-').map(Number);
    const tCur = y && m && d ? new Date(y, m - 1, d).getTime() : 0;
    let sum = 0;
    let cnt = 0;
    for (let j = idx; j >= 0; j--) {
      const [jy, jm, jd] = chrono[j].date.split('-').map(Number);
      const tPrev = jy && jm && jd ? new Date(jy, jm - 1, jd).getTime() : 0;
      if (tCur && tPrev && tCur - tPrev > windowMs) break;
      sum += chrono[j].weightKg;
      cnt++;
      if (cnt >= windowDays) break;
    }
    const ma = cnt > 0 ? Math.round((sum / cnt) * 100) / 100 : pt.weightKg;
    return { ...pt, ma7: ma };
  });

  const waistChrono = (Array.isArray(entries) ? entries : [])
    .filter((e) => e && e.date && Number.isFinite(Number(e.waistCm)) && Number(e.waistCm) > 0)
    .map((e) => ({ date: e.date, waistCm: Number(e.waistCm) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const waistSummary = waistChrono.length
    ? {
        startCm: waistChrono[0].waistCm,
        latestCm: waistChrono[waistChrono.length - 1].waistCm,
        deltaCm: Math.round((waistChrono[waistChrono.length - 1].waistCm - waistChrono[0].waistCm) * 10) / 10,
        count: waistChrono.length,
      }
    : null;

  return { series, latestMa7: series.length ? series[series.length - 1].ma7 : null, waistSummary };
}

// ---------------- PLATE CALCULATOR & CSV EXPORT ----------------

export function buildPlateBreakdown(totalKg, barKg = 20) {
  const total = Number(totalKg) || 0;
  if (total <= barKg) return { barKg, perSide: [], remainder: 0, note: total > 0 ? `Bar (${barKg} kg) veya makine pini` : '—' };
  if (total > 1000) return { barKg, perSide: [], remainder: 0, note: 'Maksimum 1000 kg desteklenir' };
  let rem = (total - barKg) / 2;
  const plates = [20, 15, 10, 5, 2.5, 1.25];
  const perSide = [];
  for (const p of plates) {
    while (rem >= p - 0.001) {
      perSide.push(p);
      rem -= p;
    }
  }
  const remainder = Math.round(rem * 100) / 100;
  const note = !perSide.length && remainder > 0 ? `Bar (${barKg} kg) + tek taraf ${remainder} kg` : '';
  return { barKg, perSide, remainder, note };
}

function csvEscape(val) {
  const str = String(val ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function workoutsToCSV(workouts = []) {
  const headers = [
    'Date',
    'Workout Name',
    'Duration',
    'Exercise Name',
    'Set Order',
    'Weight',
    'Reps',
    'Distance',
    'Seconds',
    'Notes',
    'Workout Notes',
    'RPE',
  ];
  const lines = [headers.join(',')];
  const chrono = [...(Array.isArray(workouts) ? workouts : [])].sort((a, b) =>
    String(a?.id || a?.date || '').localeCompare(String(b?.id || b?.date || ''))
  );

  for (const w of chrono) {
    if (!w || typeof w !== 'object') continue;
    const dt = `${w.date || ''}${w.startTime ? ` ${w.startTime}:00` : ' 18:00:00'}`.trim();
    const wName = w.name || 'Antrenman';
    const durStr = `${Number(w.durationMin) || 0}m`;
    const wNotes = w.notes || '';

    for (const ex of w.exercises || []) {
      if (!ex || !ex.name) continue;
      let workIdx = 0;
      const exRpe = Number.isFinite(Number(ex.rpe)) && Number(ex.rpe) > 0 ? Number(ex.rpe) : '';
      for (const s of ex.sets || []) {
        if (s.done === false) continue;
        const st = normalizeSetType(s);
        let orderCode = '';
        if (st === 'warmup') {
          orderCode = 'W';
        } else {
          workIdx++;
          orderCode = st === 'drop' ? 'D' : (st === 'failure' ? 'F' : String(workIdx));
        }
        const row = [
          dt,
          wName,
          durStr,
          ex.name,
          orderCode,
          toNum(s.weight),
          Math.round(toNum(s.reps)),
          0,
          0,
          st === 'drop' ? 'Drop set' : (st === 'failure' ? 'Tükeniş' : ''),
          wNotes,
          st === 'warmup' ? '' : exRpe,
        ];
        lines.push(row.map(csvEscape).join(','));
      }
    }

    const cm = computeCardioMetrics(w.cardio);
    if (cm.hasAny) {
      const cNoteBits = [];
      if (cm.elevationM > 0) cNoteBits.push(`${cm.elevationM}m tırmanış`);
      if (cm.effectiveInclinePct > 0) cNoteBits.push(`%${cm.effectiveInclinePct} eğim`);
      if (cm.avgSpeedKmh > 0) cNoteBits.push(`${cm.avgSpeedKmh} km/sa`);
      const row = [
        dt,
        wName,
        durStr,
        w.cardio?.type || 'Eğimli Yürüyüş',
        '1',
        0,
        0,
        cm.distanceKm || 0,
        Math.round((cm.durationMin || 0) * 60),
        cNoteBits.join(' · '),
        wNotes,
        '',
      ];
      lines.push(row.map(csvEscape).join(','));
    }
  }

  // Include UTF-8 BOM so Microsoft Excel / Numbers render Turkish characters cleanly
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}
