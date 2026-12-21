// KADANS v46 — High-Capacity IndexedDB Mirror & Quota-Safe Storage Layer
// Keeps fast synchronous localStorage boot while seamlessly scaling multi-year workout archives in IndexedDB.

const IDB_NAME = 'kadans_store_v1';
const IDB_VERSION = 1;
const STORE_NAME = 'kv';

let dbPromise = null;

function hasIDB() {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openKadansDB() {
  if (!hasIDB()) return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        resolve(null);
      };
      req.onblocked = () => resolve(null);
    } catch {
      dbPromise = null;
      resolve(null);
    }
  });
  return dbPromise;
}

export async function idbGet(key) {
  const db = await openKadansDB();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(undefined);
    } catch {
      resolve(undefined);
    }
  });
}

export async function idbSet(key, value) {
  const db = await openKadansDB();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(value, key);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function hydrateWorkoutsFromIDB(localWorkouts = [], storageKey = 'wt_workouts_v1') {
  try {
    const idbWorkouts = await idbGet(storageKey);
    if (!Array.isArray(idbWorkouts) || idbWorkouts.length === 0) {
      if (Array.isArray(localWorkouts) && localWorkouts.length > 0) {
        await idbSet(storageKey, localWorkouts);
      }
      return Array.isArray(localWorkouts) ? localWorkouts : [];
    }
    if (!Array.isArray(localWorkouts) || localWorkouts.length === 0) {
      return idbWorkouts;
    }
    // If localStorage was trimmed due to 5MB quota, union local (newest) + IDB archive seamlessly
    if (idbWorkouts.length > localWorkouts.length) {
      const byId = new Map();
      for (const w of idbWorkouts) {
        if (w?.id) byId.set(w.id, w);
      }
      for (const lw of localWorkouts) {
        if (lw?.id) byId.set(lw.id, lw);
      }
      return Array.from(byId.values()).sort((a, b) => (b.id || '').localeCompare(a.id || ''));
    }
    return localWorkouts;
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
