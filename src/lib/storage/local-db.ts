import type { Invoice, Product, ShopSettings } from '@/types/shop';

export interface PendingSyncRecord {
  dirtySettings: boolean;
  dirtyProductIds: string[];
  dirtyInvoiceIds: string[];
}

export interface LocalStoreSnapshot {
  settings: ShopSettings | null;
  products: Product[];
  invoices: Invoice[];
  pending: PendingSyncRecord;
  seeded: boolean;
}

export interface LocalStoreAdapter {
  readSnapshot(): Promise<LocalStoreSnapshot>;
  writeSnapshot(snapshot: LocalStoreSnapshot): Promise<void>;
}

const EMPTY_PENDING: PendingSyncRecord = {
  dirtySettings: false,
  dirtyProductIds: [],
  dirtyInvoiceIds: [],
};

export function createMemoryStoreAdapter(initial?: Partial<LocalStoreSnapshot>): LocalStoreAdapter {
  let state: LocalStoreSnapshot = {
    settings: initial?.settings ?? null,
    products: initial?.products ?? [],
    invoices: initial?.invoices ?? [],
    pending: initial?.pending ?? { ...EMPTY_PENDING },
    seeded: initial?.seeded ?? false,
  };

  return {
    async readSnapshot() {
      return structuredClone(state);
    },
    async writeSnapshot(next) {
      state = structuredClone(next);
    },
  };
}

const DB_NAME = 'so_ban_hang_me_v1';
const STORE_NAME = 'app_state';
const SNAPSHOT_KEY = 'snapshot';

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function createBrowserStoreAdapter(): LocalStoreAdapter {
  const memoryFallback = createMemoryStoreAdapter();

  return {
    async readSnapshot() {
      if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
        return memoryFallback.readSnapshot();
      }
      try {
        const db = await openIdb();
        return await new Promise<LocalStoreSnapshot>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const store = tx.objectStore(STORE_NAME);
          const getReq = store.get(SNAPSHOT_KEY);
          getReq.onsuccess = () => {
            const raw = getReq.result as Partial<LocalStoreSnapshot> | undefined;
            resolve({
              settings: raw?.settings ?? null,
              products: Array.isArray(raw?.products) ? raw.products : [],
              invoices: Array.isArray(raw?.invoices) ? raw.invoices : [],
              pending: raw?.pending ?? { ...EMPTY_PENDING },
              seeded: Boolean(raw?.seeded),
            });
          };
          getReq.onerror = () => reject(getReq.error);
        });
      } catch {
        return memoryFallback.readSnapshot();
      }
    },

    async writeSnapshot(snapshot) {
      if (typeof window === 'undefined' || typeof indexedDB === 'undefined') {
        await memoryFallback.writeSnapshot(snapshot);
        return;
      }
      try {
        const db = await openIdb();
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          const store = tx.objectStore(STORE_NAME);
          store.put(snapshot, SNAPSHOT_KEY);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } catch {
        await memoryFallback.writeSnapshot(snapshot);
      }
    },
  };
}
