// KADANS v46 — High-Capacity IndexedDB Mirror & Quota-Safe Storage Layer
// Keeps fast synchronous localStorage boot while seamlessly scaling multi-year workout archives in IndexedDB.

const IDB_NAME = 'kadans_store_v1';
const IDB_VERSION = 1;
const STORE_NAME = 'kv';
const IDB_TIMEOUT_MS = 1200;

let dbPromise = null;

function hasIDB() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openKadansDB() {
  if (!hasIDB()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    let settled = false;
    const finish = (val, reset = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (reset) dbPromise = null;
      resolve(val);
    };
    const timer = setTimeout(() => finish(null, true), IDB_TIMEOUT_MS);
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        db.onclose = () => {
          if (dbPromise) dbPromise = null;
        };
        db.onversionchange = () => {
          try { db.close(); } catch {}
          dbPromise = null;
        };
        finish(db, false);
      };
      req.onerror = () => finish(null, true);
      req.onblocked = () => finish(null, true);
    } catch {
      finish(null, true);
    }
  });
  return dbPromise;
}

export async function idbGet(key, _retried = false) {
  const db = await openKadansDB();
  if (!db) return undefined;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(undefined), IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => finish(req.result);
      req.onerror = () => finish(undefined);
    } catch (err) {
      dbPromise = null;
      if (!_retried && err?.name === 'InvalidStateError') {
        clearTimeout(timer);
        settled = true;
        idbGet(key, true).then(resolve).catch(() => resolve(undefined));
        return;
      }
      finish(undefined);
    }
  });
}

export async function idbSet(key, value, _retried = false) {
  const db = await openKadansDB();
  if (!db) return false;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (val) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(val);
    };
    const timer = setTimeout(() => finish(false), IDB_TIMEOUT_MS);
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
    } catch (err) {
      dbPromise = null;
      if (!_retried && err?.name === 'InvalidStateError') {
        clearTimeout(timer);
        settled = true;
        idbSet(key, value, true).then(resolve).catch(() => resolve(false));
        return;
      }
      finish(false);
    }
  });
}

export async function hydrateWorkoutsFromIDB(
  localWorkouts = [],
  storageKey = 'wt_workouts_v1',
  deletedWorkoutIds = []
) {
  try {
    const deletedSet = new Set(Array.isArray(deletedWorkoutIds) ? deletedWorkoutIds : []);
    const safeLocal = Array.isArray(localWorkouts)
      ? localWorkouts.filter((w) => w?.id && !deletedSet.has(w.id))
      : [];
    const idbRaw = await idbGet(storageKey);
    const idbWorkouts = Array.isArray(idbRaw)
      ? idbRaw.filter((w) => w?.id && !deletedSet.has(w.id))
      : [];
    if (idbWorkouts.length === 0) {
      if (safeLocal.length > 0) {
        await idbSet(storageKey, safeLocal);
      }
      return safeLocal;
    }
    if (safeLocal.length === 0) {
      return idbWorkouts.sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    }
    // Union local (newest edits) + IDB archive seamlessly while honoring deletion tombstones
    const byId = new Map();
    for (const w of idbWorkouts) {
      byId.set(w.id, w);
    }
    for (const lw of safeLocal) {
      byId.set(lw.id, lw);
    }
    if (byId.size > safeLocal.length) {
      return Array.from(byId.values()).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    }
    return safeLocal;
  } catch {
    return Array.isArray(localWorkouts) ? localWorkouts : [];
  }
}

export function estimateStorageStats(workouts = []) {
  let lsBytes = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        const v = localStorage.getItem(k) || '';
        lsBytes += (k.length + v.length) * 2;
      }
    }
  } catch {}
  const years = new Set();
  for (const w of Array.isArray(workouts) ? workouts : []) {
    if (/^\d{4}/.test(String(w?.date || ''))) years.add(String(w.date).slice(0, 4));
  }
  return {
    localStorageKB: Math.round(lsBytes / 1024),
    idbSupported: hasIDB(),
    workoutCount: Array.isArray(workouts) ? workouts.length : 0,
    yearCount: years.size,
  };
}
