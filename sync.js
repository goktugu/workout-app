// KADANS v46 — GitHub Cloud Sync Merge Engine & Archive Sharding Helpers
// Pure deterministic merge functions shared by app runtime and automated tests.

export function unionLocalWins(localList, remoteList) {
  const byId = new Map((Array.isArray(localList) ? localList : []).filter((w) => w?.id).map((w) => [w.id, w]));
  for (const rw of Array.isArray(remoteList) ? remoteList : []) {
    if (rw?.id && !byId.has(rw.id)) byId.set(rw.id, rw);
  }
  return Array.from(byId.values()).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
}

export function mergeWorkoutsWithRemote(localList, remoteList, dirtyIdsSet, deletedIdsSet = new Set()) {
  const safeLocal = Array.isArray(localList) ? localList : [];
  // Never wipe local history if remote list is missing/corrupt (404 / JSON_PARSE)
  if (!Array.isArray(remoteList)) {
    return safeLocal
      .filter((w) => w?.id && !deletedIdsSet?.has(w.id))
      .sort((a, b) => (b.id || '').localeCompare(a.id || ''));
  }
  const byId = new Map(remoteList.filter((w) => w?.id).map((w) => [w.id, w]));
  for (const delId of deletedIdsSet || []) {
    byId.delete(delId);
  }
  for (const lw of safeLocal) {
    if (!lw?.id || deletedIdsSet?.has(lw.id)) continue;
    if (dirtyIdsSet?.has(lw.id)) {
      byId.set(lw.id, lw);
    }
  }
  return Array.from(byId.values()).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
}

export function mergeMeasurementsWithRemote(localMeas, remoteMeas, pendingSnap = {}) {
  const validRemote = remoteMeas && typeof remoteMeas === 'object' && !Array.isArray(remoteMeas);
  const validLocal = localMeas && typeof localMeas === 'object' && !Array.isArray(localMeas);
  if (!validRemote) return validLocal ? localMeas : null;
  const remoteEntries = Array.isArray(remoteMeas.entries) ? remoteMeas.entries : null;
  if (!validLocal) {
    return remoteEntries
      ? { ...remoteMeas, entries: [...remoteEntries].sort((a, b) => (b.date || '').localeCompare(a.date || '')) }
      : remoteMeas;
  }
  if (!remoteEntries) return localMeas;
  const remoteProfile = remoteMeas.profile && typeof remoteMeas.profile === 'object' && !Array.isArray(remoteMeas.profile)
    ? remoteMeas.profile
    : {};
  const localProfile = localMeas.profile && typeof localMeas.profile === 'object' && !Array.isArray(localMeas.profile)
    ? localMeas.profile
    : {};
  if (pendingSnap?.fullReplaceMeasurements) {
    return {
      profile: { ...remoteProfile, ...localProfile },
      entries: [...(Array.isArray(localMeas.entries) ? localMeas.entries : [])].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    };
  }
  const dirtyDates = new Set(pendingSnap?.dirtyMeasurementDates || []);
  const deletedDates = new Set(pendingSnap?.deletedMeasurementDates || []);
  const hasGranular = dirtyDates.size > 0 || deletedDates.size > 0 || Boolean(pendingSnap?.dirtyMeasurementProfile);

  const byDate = new Map(remoteEntries.filter((e) => e?.date).map((e) => [e.date, e]));
  for (const d of deletedDates) byDate.delete(d);

  if (hasGranular) {
    for (const le of Array.isArray(localMeas.entries) ? localMeas.entries : []) {
      if (!le?.date || deletedDates.has(le.date)) continue;
      if (dirtyDates.has(le.date)) {
        byDate.set(le.date, { ...(byDate.get(le.date) || {}), ...le });
      }
    }
  } else if (pendingSnap?.measurements) {
    for (const le of Array.isArray(localMeas.entries) ? localMeas.entries : []) {
      if (le?.date) byDate.set(le.date, { ...(byDate.get(le.date) || {}), ...le });
    }
  }

  const mergedProfile = pendingSnap?.dirtyMeasurementProfile || (!hasGranular && pendingSnap?.measurements)
    ? { ...remoteProfile, ...localProfile }
    : { ...localProfile, ...remoteProfile };

  return {
    profile: mergedProfile,
    entries: Array.from(byDate.values()).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
  };
}

export function applyTemplateRotationById(templates, nextTemplateId) {
  if (!nextTemplateId || !Array.isArray(templates) || templates.length < 2) return templates || [];
  const main = templates.filter((t) => t.tag !== 'Opsiyonel');
  const opt = templates.filter((t) => t.tag === 'Opsiyonel');
  const mainIdx = main.findIndex((t) => t.id === nextTemplateId);
  if (mainIdx !== -1) {
    const rotated = [...main.slice(mainIdx), ...main.slice(0, mainIdx)].map((t, i) => ({
      ...t,
      tag: i === 0 ? 'Sıradaki' : 'Ana Plan',
    }));
    return [...rotated, ...opt];
  }
  const optIdx = opt.findIndex((t) => t.id === nextTemplateId);
  if (optIdx !== -1) {
    const promoted = { ...opt[optIdx], tag: 'Sıradaki' };
    const restOpt = opt.filter((_, i) => i !== optIdx);
    const demotedMain = main.map((t) => (t.tag === 'Sıradaki' ? { ...t, tag: 'Ana Plan' } : t));
    return [promoted, ...demotedMain, ...restOpt];
  }
  return templates;
}

export function mergeCatalogWithRemote(localCat, remoteCat, pendingSnap = {}) {
  const validRemote = remoteCat && typeof remoteCat === 'object' && !Array.isArray(remoteCat);
  const validLocal = localCat && typeof localCat === 'object' && !Array.isArray(localCat);
  if (!validRemote) return validLocal ? localCat : null;
  if (!validLocal) return remoteCat;
  const remoteExercises = Array.isArray(remoteCat.exercises) ? remoteCat.exercises : null;
  const remoteTemplates = Array.isArray(remoteCat.templates) ? remoteCat.templates : null;
  if (!remoteExercises && !remoteTemplates) return localCat;
  if (pendingSnap?.fullReplaceCatalog) {
    return {
      ...remoteCat,
      ...localCat,
      rules: { ...(remoteCat.rules || {}), ...(localCat.rules || {}) },
      exerciseNotes: { ...(localCat.exerciseNotes || {}) },
      templates: localCat.templates?.length ? localCat.templates : (remoteTemplates || []),
      exercises: localCat.exercises?.length ? localCat.exercises : (remoteExercises || []),
    };
  }

  const dirtyExNames = new Set(pendingSnap?.catalogDirtyExercises || []);
  const exByName = new Map((remoteExercises || []).filter((e) => e?.name).map((e) => [e.name, e]));
  for (const le of Array.isArray(localCat.exercises) ? localCat.exercises : []) {
    if (!le?.name) continue;
    if (dirtyExNames.has(le.name) || (le.custom && !exByName.has(le.name))) {
      exByName.set(le.name, { ...(exByName.get(le.name) || {}), ...le });
    }
  }

  let mergedTemplates = remoteTemplates && remoteTemplates.length
    ? remoteTemplates
    : (Array.isArray(localCat.templates) ? localCat.templates : []);
  if (pendingSnap?.catalogDirtyTemplates && Array.isArray(localCat.templates)) {
    mergedTemplates = localCat.templates;
  } else if (pendingSnap?.catalogNextTemplateId) {
    mergedTemplates = applyTemplateRotationById(mergedTemplates, pendingSnap.catalogNextTemplateId);
  }

  const mergedNotes = { ...(remoteCat.exerciseNotes || {}) };
  const dirtyNotes = new Set(pendingSnap?.catalogDirtyNotes || []);
  for (const key of dirtyNotes) {
    const val = localCat.exerciseNotes?.[key];
    if (val && String(val).trim()) mergedNotes[key] = String(val).trim();
    else delete mergedNotes[key];
  }

  return {
    ...localCat,
    ...remoteCat,
    rules: { ...(localCat.rules || {}), ...(remoteCat.rules || {}) },
    exerciseNotes: mergedNotes,
    templates: mergedTemplates,
    exercises: Array.from(exByName.values()),
  };
}

export function shardWorkoutsByYear(workouts = []) {
  const shards = new Map();
  for (const w of Array.isArray(workouts) ? workouts : []) {
    if (!w || typeof w !== 'object') continue;
    const year = /^\d{4}/.test(String(w.date || '')) ? String(w.date).slice(0, 4) : 'unknown';
    if (!shards.has(year)) shards.set(year, []);
    shards.get(year).push(w);
  }
  const result = {};
  for (const [yr, arr] of Array.from(shards.entries()).sort((a, b) => b[0].localeCompare(a[0]))) {
    result[yr] = arr.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
  }
  return result;
}
