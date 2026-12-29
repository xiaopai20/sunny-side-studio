import { PROGRESS_STORAGE_KEY, type ProgressStore, normalizeStore } from './progressStore';

const IDB_NAME = 'chess-puzzle-quest';
const IDB_STORE = 'progress';
const IDB_KEY = 'v1';

let persistRequested = false;

export function requestStoragePersist(): void {
  if (persistRequested) return;
  persistRequested = true;
  try {
    void navigator.storage?.persist?.();
  } catch {
    /* ignore */
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(IDB_STORE);
    };
  });
}

async function idbGet(): Promise<ProgressStore | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result as ProgressStore | undefined;
        resolve(val ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet(store: ProgressStore): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(store, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* mirror is best-effort */
  }
}

export function readProgressFromLocalStorage(): ProgressStore | null {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return null;
    return normalizeStore(JSON.parse(raw) as ProgressStore);
  } catch {
    return null;
  }
}

function writeProgressToLocalStorage(store: ProgressStore): void {
  localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(store));
}

/** Load progress: localStorage first, else restore from IndexedDB into localStorage. */
export async function hydrateProgressStore(): Promise<ProgressStore> {
  const ls = readProgressFromLocalStorage();
  if (ls && Object.keys(ls).length > 0) return ls;
  const idb = await idbGet();
  if (idb && Object.keys(idb).length > 0) {
    const norm = normalizeStore(idb);
    writeProgressToLocalStorage(norm);
    return norm;
  }
  return {};
}

let hydratePromise: Promise<ProgressStore> | null = null;
let memoryStore: ProgressStore | null = null;
let hydrated = false;

export function isProgressHydrated(): boolean {
  return hydrated;
}

export function ensureProgressHydrated(): Promise<ProgressStore> {
  if (memoryStore) return Promise.resolve(memoryStore);
  if (!hydratePromise) {
    hydratePromise = hydrateProgressStore().then((s) => {
      memoryStore = s;
      hydrated = true;
      return s;
    });
  }
  return hydratePromise;
}

export function getMemoryStore(): ProgressStore {
  return memoryStore ?? {};
}

export function commitProgressStore(store: ProgressStore): void {
  memoryStore = normalizeStore(store);
  writeProgressToLocalStorage(memoryStore);
  void idbSet(memoryStore);
}