import { openDB, IDBPDatabase } from "idb";

const DB_NAME = "storeops-offline";
const DB_VERSION = 1;

const STORES = {
  stores: "stores",
  meterMasters: "meter_masters",
  utilityReadings: "utility_readings",
  pendingReadings: "pending_readings",
  meta: "meta",
} as const;

export type PendingReading = {
  localId: string;
  payload: {
    store: string;
    meter_master_id: string;
    asset_id: string | null;
    reading_date: string;
    readings: Record<string, number>;
    multiplier_override: number | null;
    created_by: string;
    last_modified_by: string;
  };
  createdAt: string;
  status: "pending" | "syncing" | "failed";
  lastError?: string;
  retries: number;
};

const MAX_PENDING = 500;

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORES.stores)) {
          db.createObjectStore(STORES.stores, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.meterMasters)) {
          db.createObjectStore(STORES.meterMasters, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.utilityReadings)) {
          db.createObjectStore(STORES.utilityReadings, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORES.pendingReadings)) {
          db.createObjectStore(STORES.pendingReadings, { keyPath: "localId" });
        }
        if (!db.objectStoreNames.contains(STORES.meta)) {
          db.createObjectStore(STORES.meta, { keyPath: "key" });
        }
      },
    });
  }
  return dbPromise;
}

function isIDBAvailable() {
  return typeof indexedDB !== "undefined";
}

export async function cacheCollection<T extends { id: string }>(
  storeName: keyof typeof STORES,
  items: T[],
  replace = true
): Promise<void> {
  if (!isIDBAvailable()) return;
  try {
    const db = await getDB();
    const tx = db.transaction(STORES[storeName], "readwrite");
    if (replace) await tx.store.clear();
    for (const item of items) {
      if (item?.id != null) await tx.store.put(item);
    }
    await tx.done;
    await setMeta(`${storeName}_lastSync`, new Date().toISOString());
  } catch (e) {
    console.warn("[offlineDB] cacheCollection failed", storeName, e);
  }
}

export async function getCached<T = unknown>(
  storeName: keyof typeof STORES
): Promise<T[]> {
  if (!isIDBAvailable()) return [];
  try {
    const db = await getDB();
    return (await db.getAll(STORES[storeName])) as T[];
  } catch (e) {
    console.warn("[offlineDB] getCached failed", storeName, e);
    return [];
  }
}

export async function enqueueReading(
  payload: PendingReading["payload"]
): Promise<PendingReading | null> {
  if (!isIDBAvailable()) return null;
  const db = await getDB();
  const count = await db.count(STORES.pendingReadings);
  if (count >= MAX_PENDING) {
    throw new Error(
      `Offline queue is full (${MAX_PENDING} entries). Please reconnect to sync.`
    );
  }
  const entry: PendingReading = {
    localId:
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `local-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    payload,
    createdAt: new Date().toISOString(),
    status: "pending",
    retries: 0,
  };
  await db.put(STORES.pendingReadings, entry);
  notifySyncUpdate();
  return entry;
}

export async function listPending(): Promise<PendingReading[]> {
  if (!isIDBAvailable()) return [];
  const db = await getDB();
  const all = (await db.getAll(STORES.pendingReadings)) as PendingReading[];
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function countPending(): Promise<number> {
  if (!isIDBAvailable()) return 0;
  try {
    const db = await getDB();
    return await db.count(STORES.pendingReadings);
  } catch {
    return 0;
  }
}

export async function removePending(localId: string): Promise<void> {
  if (!isIDBAvailable()) return;
  const db = await getDB();
  await db.delete(STORES.pendingReadings, localId);
  notifySyncUpdate();
}

export async function updatePending(entry: PendingReading): Promise<void> {
  if (!isIDBAvailable()) return;
  const db = await getDB();
  await db.put(STORES.pendingReadings, entry);
  notifySyncUpdate();
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  if (!isIDBAvailable()) return;
  try {
    const db = await getDB();
    await db.put(STORES.meta, { key, value });
  } catch {
    // ignore
  }
}

export async function getMeta<T = unknown>(key: string): Promise<T | null> {
  if (!isIDBAvailable()) return null;
  try {
    const db = await getDB();
    const row = (await db.get(STORES.meta, key)) as
      | { key: string; value: T }
      | undefined;
    return row?.value ?? null;
  } catch {
    return null;
  }
}

export const SYNC_EVENT = "offline-sync-update";

export function notifySyncUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(SYNC_EVENT));
  }
}
