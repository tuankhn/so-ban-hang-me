import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/lib/supabase/client';
import type {
  Invoice,
  InvoiceItem,
  Product,
  ProductCategory,
  ShopSettings,
  SyncState,
} from '@/types/shop';
import {
  createBrowserStoreAdapter,
  type LocalStoreAdapter,
  type LocalStoreSnapshot,
} from './local-db';
import { createStarterProducts, DEFAULT_SHOP_SETTINGS } from './seed-data';

export interface RemoteShopAdapter {
  fetchAll(): Promise<{
    settings: ShopSettings | null;
    products: Product[];
    invoices: Invoice[];
  }>;
  upsertSettings(settings: ShopSettings): Promise<void>;
  upsertProducts(products: Product[]): Promise<void>;
  upsertInvoices(invoices: Invoice[]): Promise<void>;
  uploadProductImage(productId: string, dataUrl: string): Promise<string | null>;
}

function isMissingSchemaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code ?? '';
  const message = ((err as { message?: string }).message ?? '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === '42P01' ||
    message.includes('schema cache') ||
    message.includes('does not exist') ||
    message.includes('could not find the table')
  );
}

function isNetworkOfflineError(err: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true;
  }
  const message = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return message.includes('failed to fetch') || message.includes('networkerror') || message.includes('load failed');
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  if (!dataUrl.startsWith('data:image/')) return null;
  const parts = dataUrl.split(',');
  if (parts.length < 2) return null;
  const mimeMatch = parts[0].match(/data:(image\/[a-zA-Z0-9+.-]+);base64/);
  if (!mimeMatch) return null;
  const mime = mimeMatch[1];
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mime.includes('webp') ? 'webp' : mime.includes('png') ? 'png' : 'jpg';
  return { blob: new Blob([bytes], { type: mime }), ext };
}

export function createSupabaseRemoteAdapter(client: SupabaseClient): RemoteShopAdapter {
  return {
    async fetchAll() {
      const [settingsRes, productsRes, invoicesRes] = await Promise.all([
        client.from('shop_settings').select('*').eq('id', 'default').maybeSingle(),
        client.from('products').select('*').order('created_at', { ascending: false }),
        client.from('invoices').select('*').order('created_at', { ascending: false }),
      ]);

      if (settingsRes.error) throw settingsRes.error;
      if (productsRes.error) throw productsRes.error;
      if (invoicesRes.error) throw invoicesRes.error;

      const settings: ShopSettings | null = settingsRes.data
        ? {
            id: settingsRes.data.id,
            shopName: settingsRes.data.shop_name ?? DEFAULT_SHOP_SETTINGS.shopName,
            address: settingsRes.data.address ?? '',
            phone: settingsRes.data.phone ?? '',
            businessLine: settingsRes.data.business_line ?? DEFAULT_SHOP_SETTINGS.businessLine,
            sellerName: settingsRes.data.seller_name ?? '',
            updatedAt: settingsRes.data.updated_at ?? new Date().toISOString(),
          }
        : null;

      const products: Product[] = (productsRes.data ?? []).map((row) => ({
        id: String(row.id),
        name: String(row.name ?? ''),
        price: Number(row.price ?? 0),
        unit: String(row.unit ?? 'Chai'),
        category: (row.category as ProductCategory) || 'thuoc-sau-rieng',
        imageUrl: row.image_url ?? null,
        imageDataUrl: row.image_data_url ?? null,
        note: row.note ?? null,
        isDeleted: Boolean(row.is_deleted),
        deletedAt: row.deleted_at ?? null,
        createdAt: row.created_at ?? new Date().toISOString(),
        updatedAt: row.updated_at ?? new Date().toISOString(),
      }));

      const invoices: Invoice[] = (invoicesRes.data ?? []).map((row) => ({
        id: String(row.id),
        invoiceNumber: String(row.invoice_number ?? ''),
        customerName: String(row.customer_name ?? ''),
        customerAddress: String(row.customer_address ?? ''),
        customerPhone: row.customer_phone ?? '',
        note: row.note ?? '',
        items: Array.isArray(row.items) ? (row.items as InvoiceItem[]) : [],
        totalAmount: Number(row.total_amount ?? 0),
        issuedDate: String(row.issued_date ?? ''),
        isDeleted: Boolean(row.is_deleted),
        deletedAt: row.deleted_at ?? null,
        createdAt: row.created_at ?? new Date().toISOString(),
        updatedAt: row.updated_at ?? new Date().toISOString(),
      }));

      return { settings, products, invoices };
    },

    async upsertSettings(settings) {
      const { error } = await client.from('shop_settings').upsert({
        id: 'default',
        shop_name: settings.shopName,
        address: settings.address,
        phone: settings.phone,
        business_line: settings.businessLine,
        seller_name: settings.sellerName,
        updated_at: settings.updatedAt,
      });
      if (error) throw error;
    },

    async upsertProducts(products) {
      if (products.length === 0) return;
      const rows = products.map((p) => ({
        id: p.id,
        name: p.name,
        price: Math.round(p.price),
        unit: p.unit,
        category: p.category,
        image_url: p.imageUrl ?? null,
        image_data_url: p.imageDataUrl ?? null,
        note: p.note ?? null,
        is_deleted: p.isDeleted,
        deleted_at: p.deletedAt ?? null,
        created_at: p.createdAt,
        updated_at: p.updatedAt,
      }));
      const { error } = await client.from('products').upsert(rows);
      if (error) throw error;
    },

    async upsertInvoices(invoices) {
      if (invoices.length === 0) return;
      const rows = invoices.map((inv) => ({
        id: inv.id,
        invoice_number: inv.invoiceNumber,
        customer_name: inv.customerName,
        customer_address: inv.customerAddress,
        customer_phone: inv.customerPhone ?? '',
        note: inv.note ?? '',
        items: inv.items,
        total_amount: Math.round(inv.totalAmount),
        issued_date: inv.issuedDate,
        is_deleted: inv.isDeleted,
        deleted_at: inv.deletedAt ?? null,
        created_at: inv.createdAt,
        updated_at: inv.updatedAt,
      }));
      const { error } = await client.from('invoices').upsert(rows);
      if (error) throw error;
    },

    async uploadProductImage(productId, dataUrl) {
      const parsed = dataUrlToBlob(dataUrl);
      if (!parsed) return null;
      const filePath = `products/${productId}-${Date.now()}.${parsed.ext}`;
      const { error } = await client.storage
        .from('product-images')
        .upload(filePath, parsed.blob, { upsert: true, contentType: parsed.blob.type });
      if (error) {
        return null;
      }
      const { data } = client.storage.from('product-images').getPublicUrl(filePath);
      return data.publicUrl || null;
    },
  };
}

function nextMonotonicIso(previousIso?: string | null): string {
  const nowMs = Date.now();
  const prevMs = previousIso ? new Date(previousIso).getTime() : 0;
  const safePrev = Number.isFinite(prevMs) ? prevMs : 0;
  return new Date(Math.max(nowMs, safePrev + 1)).toISOString();
}

function mergeByUpdatedAt<T extends { id: string; updatedAt: string }>(
  localItems: T[],
  remoteItems: T[]
): T[] {
  const map = new Map<string, T>();
  for (const item of remoteItems) {
    map.set(item.id, item);
  }
  for (const localItem of localItems) {
    const existing = map.get(localItem.id);
    if (!existing) {
      map.set(localItem.id, localItem);
    } else if (
      new Date(localItem.updatedAt).getTime() >= new Date(existing.updatedAt).getTime()
    ) {
      map.set(localItem.id, localItem);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function countPending(snapshot: LocalStoreSnapshot): number {
  return (
    (snapshot.pending.dirtySettings ? 1 : 0) +
    snapshot.pending.dirtyProductIds.length +
    snapshot.pending.dirtyInvoiceIds.length
  );
}

export interface CreateShopRepositoryOptions {
  local?: LocalStoreAdapter;
  remote?: RemoteShopAdapter | null;
  seedDefaults?: boolean;
}

export function createShopRepository(options?: CreateShopRepositoryOptions) {
  const local = options?.local ?? createBrowserStoreAdapter();
  const defaultSupabase = options?.remote === undefined ? getSupabaseClient() : null;
  const remote =
    options?.remote !== undefined
      ? options.remote
      : defaultSupabase
        ? createSupabaseRemoteAdapter(defaultSupabase)
        : null;
  const seedDefaults = options?.seedDefaults ?? true;

  let syncState: SyncState = {
    status: remote ? 'syncing' : 'local_only',
    pendingCount: 0,
    lastSyncedAt: null,
  };

  let opChain: Promise<unknown> = Promise.resolve();
  function enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const next = opChain.then(fn, fn);
    opChain = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  async function pushDirtyAndPull(snapshot: LocalStoreSnapshot): Promise<LocalStoreSnapshot> {
    if (!remote) {
      syncState = {
        status: 'local_only',
        pendingCount: 0,
        lastSyncedAt: null,
        message: 'Đang lưu trực tiếp trên thiết bị này',
      };
      return snapshot;
    }

    try {
      // 1. Pull remote state FIRST so stale offline caches never overwrite newer cloud data
      const remoteData = await remote.fetchAll();

      // 2. Reconcile settings by updatedAt timestamp
      let mergedSettings: ShopSettings;
      if (remoteData.settings && snapshot.settings) {
        const localNewerOrEqual =
          new Date(snapshot.settings.updatedAt).getTime() >=
          new Date(remoteData.settings.updatedAt).getTime();
        if (snapshot.pending.dirtySettings && localNewerOrEqual) {
          await remote.upsertSettings(snapshot.settings);
          mergedSettings = snapshot.settings;
        } else {
          mergedSettings = remoteData.settings;
        }
      } else if (remoteData.settings) {
        mergedSettings = remoteData.settings;
      } else {
        mergedSettings = snapshot.settings ?? { ...DEFAULT_SHOP_SETTINGS };
        await remote.upsertSettings(mergedSettings);
      }

      // 3. Push only dirty local products that are missing on remote or newer than remote
      if (snapshot.pending.dirtyProductIds.length > 0) {
        const remoteProdMap = new Map(remoteData.products.map((p) => [p.id, p]));
        const dirtySet = new Set(snapshot.pending.dirtyProductIds);
        const toPush = snapshot.products.filter((p) => {
          if (!dirtySet.has(p.id)) return false;
          const rem = remoteProdMap.get(p.id);
          return !rem || new Date(p.updatedAt).getTime() >= new Date(rem.updatedAt).getTime();
        });
        if (toPush.length > 0) {
          await remote.upsertProducts(toPush);
          for (const pushed of toPush) {
            remoteProdMap.set(pushed.id, pushed);
          }
          remoteData.products = Array.from(remoteProdMap.values());
        }
      }

      // 4. Push only dirty local invoices that are missing on remote or newer than remote
      if (snapshot.pending.dirtyInvoiceIds.length > 0) {
        const remoteInvMap = new Map(remoteData.invoices.map((i) => [i.id, i]));
        const dirtySet = new Set(snapshot.pending.dirtyInvoiceIds);
        const toPush = snapshot.invoices.filter((inv) => {
          if (!dirtySet.has(inv.id)) return false;
          const rem = remoteInvMap.get(inv.id);
          return !rem || new Date(inv.updatedAt).getTime() >= new Date(rem.updatedAt).getTime();
        });
        if (toPush.length > 0) {
          await remote.upsertInvoices(toPush);
          for (const pushed of toPush) {
            remoteInvMap.set(pushed.id, pushed);
          }
          remoteData.invoices = Array.from(remoteInvMap.values());
        }
      }

      // 5. Merge remote & local cleanly (remote is source of truth; keep unsynced local-only items if remote is brand new)
      let finalProducts =
        remoteData.products.length > 0
          ? mergeByUpdatedAt(
              snapshot.products.filter((p) => !p.id.startsWith('seed-')),
              remoteData.products
            )
          : mergeByUpdatedAt(snapshot.products, remoteData.products);

      if (seedDefaults && !snapshot.seeded && finalProducts.length === 0) {
        finalProducts = createStarterProducts(new Date().toISOString());
        await remote.upsertProducts(finalProducts);
      } else if (remoteData.products.length === 0 && finalProducts.length > 0) {
        await remote.upsertProducts(finalProducts);
      }

      const mergedInvoices = mergeByUpdatedAt(snapshot.invoices, remoteData.invoices);

      const nextSnapshot: LocalStoreSnapshot = {
        settings: mergedSettings,
        products: finalProducts,
        invoices: mergedInvoices,
        pending: {
          dirtySettings: false,
          dirtyProductIds: [],
          dirtyInvoiceIds: [],
        },
        seeded: true,
      };

      await local.writeSnapshot(nextSnapshot);
      syncState = {
        status: 'synced',
        pendingCount: 0,
        lastSyncedAt: new Date().toISOString(),
        message: 'Đã đồng bộ an toàn lên đám mây',
      };
      return nextSnapshot;
    } catch (err) {
      if (isMissingSchemaError(err)) {
        // Seed starter items locally so UI works before SQL setup, WITHOUT marking seed items dirty
        if (seedDefaults && !snapshot.seeded && snapshot.products.length === 0) {
          snapshot.products = createStarterProducts('1970-01-01T00:00:00.000Z');
          snapshot.seeded = true;
        }
        if (!snapshot.settings) {
          snapshot.settings = { ...DEFAULT_SHOP_SETTINGS };
        }
        await local.writeSnapshot(snapshot);
        syncState = {
          status: 'needs_setup',
          pendingCount: countPending(snapshot),
          lastSyncedAt: syncState.lastSyncedAt,
          message: 'Cần chạy mã SQL khởi tạo bảng Supabase lần đầu (vẫn đang lưu an toàn trên máy)',
        };
        return snapshot;
      }

      if (isNetworkOfflineError(err)) {
        if (!snapshot.settings) snapshot.settings = { ...DEFAULT_SHOP_SETTINGS };
        await local.writeSnapshot(snapshot);
        syncState = {
          status: 'offline',
          pendingCount: countPending(snapshot),
          lastSyncedAt: syncState.lastSyncedAt,
          message: 'Đang mất mạng — dữ liệu lưu tạm trên máy và sẽ tự đồng bộ khi có mạng',
        };
        return snapshot;
      }

      if (!snapshot.settings) snapshot.settings = { ...DEFAULT_SHOP_SETTINGS };
      await local.writeSnapshot(snapshot);
      syncState = {
        status: 'error',
        pendingCount: countPending(snapshot),
        lastSyncedAt: syncState.lastSyncedAt,
        message: err instanceof Error ? err.message : 'Tạm lưu trên máy, chưa đồng bộ được',
      };
      return snapshot;
    }
  }

  return {
    getSyncState(): SyncState {
      return { ...syncState };
    },

    async getSnapshotState() {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        return {
          settings: snap.settings ?? { ...DEFAULT_SHOP_SETTINGS },
          products: snap.products,
          invoices: snap.invoices,
          syncState: { ...syncState },
        };
      });
    },

    async loadInitialState() {
      return enqueue(async () => {
        const localSnap = await local.readSnapshot();
        if (!localSnap.settings) {
          localSnap.settings = { ...DEFAULT_SHOP_SETTINGS };
        }
        if (!remote && seedDefaults && !localSnap.seeded && localSnap.products.length === 0) {
          localSnap.products = createStarterProducts(new Date().toISOString());
          localSnap.seeded = true;
          await local.writeSnapshot(localSnap);
        }

        const synced = await pushDirtyAndPull(localSnap);
        return {
          settings: synced.settings ?? { ...DEFAULT_SHOP_SETTINGS },
          products: synced.products,
          invoices: synced.invoices,
          syncState: { ...syncState },
        };
      });
    },

    async syncNow(): Promise<SyncState> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        await pushDirtyAndPull(snap);
        return { ...syncState };
      });
    },

    async saveSettings(input: Omit<ShopSettings, 'id' | 'updatedAt'>): Promise<ShopSettings> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const updated: ShopSettings = {
          id: 'default',
          shopName: input.shopName.trim() || DEFAULT_SHOP_SETTINGS.shopName,
          address: input.address.trim(),
          phone: input.phone.trim(),
          businessLine: input.businessLine.trim(),
          sellerName: input.sellerName.trim(),
          updatedAt: nextMonotonicIso(snap.settings?.updatedAt),
        };
        snap.settings = updated;
        if (remote) snap.pending.dirtySettings = true;
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
        return updated;
      });
    },

    async saveProduct(
      input: {
        id?: string;
        name: string;
        price: number;
        unit: string;
        category: ProductCategory;
        imageUrl?: string | null;
        imageDataUrl?: string | null;
        note?: string | null;
      }
    ): Promise<Product> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const id = input.id ?? makeId('sp');
        const existing = snap.products.find((p) => p.id === id);
        const now = nextMonotonicIso(existing?.updatedAt);

        let uploadedPublicUrl = input.imageUrl ?? existing?.imageUrl ?? null;
        if (remote && input.imageDataUrl && input.imageDataUrl !== existing?.imageDataUrl) {
          try {
            const maybeUrl = await remote.uploadProductImage(id, input.imageDataUrl);
            if (maybeUrl) uploadedPublicUrl = maybeUrl;
          } catch {
            // Keep compressed imageDataUrl locally & in DB row so image never breaks
          }
        }

        const product: Product = {
          id,
          name: input.name.trim(),
          price: Math.max(0, Math.round(input.price)),
          unit: input.unit.trim() || 'Chai',
          category: input.category,
          imageUrl: uploadedPublicUrl,
          imageDataUrl:
            input.imageDataUrl !== undefined ? input.imageDataUrl : (existing?.imageDataUrl ?? null),
          note: input.note !== undefined ? input.note : (existing?.note ?? null),
          isDeleted: existing?.isDeleted ?? false,
          deletedAt: existing?.deletedAt ?? null,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };

        const idx = snap.products.findIndex((p) => p.id === id);
        if (idx >= 0) {
          snap.products[idx] = product;
        } else {
          snap.products.unshift(product);
        }

        if (remote && !snap.pending.dirtyProductIds.includes(id)) {
          snap.pending.dirtyProductIds.push(id);
        }
        snap.seeded = true;
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
        return product;
      });
    },

    async softDeleteProduct(id: string): Promise<Product> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const target = snap.products.find((p) => p.id === id);
        if (!target) {
          throw new Error('Không tìm thấy sản phẩm');
        }
        const now = nextMonotonicIso(target.updatedAt);
        const updated: Product = {
          ...target,
          isDeleted: true,
          deletedAt: now,
          updatedAt: now,
        };
        snap.products = snap.products.map((p) => (p.id === id ? updated : p));
        if (remote && !snap.pending.dirtyProductIds.includes(id)) {
          snap.pending.dirtyProductIds.push(id);
        }
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
        return updated;
      });
    },

    async softDeleteProducts(ids: string[]): Promise<void> {
      if (ids.length === 0) return;
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const idSet = new Set(ids);
        snap.products = snap.products.map((p) => {
          if (!idSet.has(p.id)) return p;
          const now = nextMonotonicIso(p.updatedAt);
          return { ...p, isDeleted: true, deletedAt: now, updatedAt: now };
        });
        if (remote) {
          for (const id of ids) {
            if (!snap.pending.dirtyProductIds.includes(id)) {
              snap.pending.dirtyProductIds.push(id);
            }
          }
        }
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
      });
    },

    async restoreProduct(id: string): Promise<Product> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const target = snap.products.find((p) => p.id === id);
        if (!target) {
          throw new Error('Không tìm thấy sản phẩm');
        }
        const now = nextMonotonicIso(target.updatedAt);
        const updated: Product = {
          ...target,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
        };
        snap.products = snap.products.map((p) => (p.id === id ? updated : p));
        if (remote && !snap.pending.dirtyProductIds.includes(id)) {
          snap.pending.dirtyProductIds.push(id);
        }
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
        return updated;
      });
    },

    async restoreProducts(ids: string[]): Promise<void> {
      if (ids.length === 0) return;
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const idSet = new Set(ids);
        snap.products = snap.products.map((p) => {
          if (!idSet.has(p.id)) return p;
          const now = nextMonotonicIso(p.updatedAt);
          return { ...p, isDeleted: false, deletedAt: null, updatedAt: now };
        });
        if (remote) {
          for (const id of ids) {
            if (!snap.pending.dirtyProductIds.includes(id)) {
              snap.pending.dirtyProductIds.push(id);
            }
          }
        }
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
      });
    },

    async saveInvoice(
      input: {
        id?: string;
        customerName: string;
        customerAddress: string;
        customerPhone?: string;
        note?: string;
        items: InvoiceItem[];
        totalAmount: number;
        issuedDate: string;
      },
      opts?: { skipRemoteSync?: boolean }
    ): Promise<Invoice> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const id = input.id ?? makeId('hd');
        const existing = snap.invoices.find((inv) => inv.id === id);
        const now = nextMonotonicIso(existing?.updatedAt);
        const seqNumber = (snap.invoices.length + (existing ? 0 : 1)).toString().padStart(4, '0');
        const dateCompact = input.issuedDate.replace(/-/g, '');

        const invoice: Invoice = {
          id,
          invoiceNumber: existing?.invoiceNumber ?? `HD-${dateCompact}-${seqNumber}`,
          customerName: input.customerName.trim(),
          customerAddress: input.customerAddress.trim(),
          customerPhone: input.customerPhone?.trim() ?? '',
          note: input.note?.trim() ?? '',
          items: input.items,
          totalAmount: Math.round(input.totalAmount),
          issuedDate: input.issuedDate,
          isDeleted: existing?.isDeleted ?? false,
          deletedAt: existing?.deletedAt ?? null,
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        };

        const idx = snap.invoices.findIndex((inv) => inv.id === id);
        if (idx >= 0) {
          snap.invoices[idx] = invoice;
        } else {
          snap.invoices.unshift(invoice);
        }

        if (remote && !snap.pending.dirtyInvoiceIds.includes(id)) {
          snap.pending.dirtyInvoiceIds.push(id);
        }
        await local.writeSnapshot(snap);
        if (!opts?.skipRemoteSync) {
          await pushDirtyAndPull(snap);
        }
        return invoice;
      });
    },

    async softDeleteInvoice(id: string): Promise<Invoice> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const target = snap.invoices.find((inv) => inv.id === id);
        if (!target) throw new Error('Không tìm thấy hoá đơn');
        const now = nextMonotonicIso(target.updatedAt);
        const updated: Invoice = {
          ...target,
          isDeleted: true,
          deletedAt: now,
          updatedAt: now,
        };
        snap.invoices = snap.invoices.map((inv) => (inv.id === id ? updated : inv));
        if (remote && !snap.pending.dirtyInvoiceIds.includes(id)) {
          snap.pending.dirtyInvoiceIds.push(id);
        }
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
        return updated;
      });
    },

    async restoreInvoice(id: string): Promise<Invoice> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        const target = snap.invoices.find((inv) => inv.id === id);
        if (!target) throw new Error('Không tìm thấy hoá đơn');
        const now = nextMonotonicIso(target.updatedAt);
        const updated: Invoice = {
          ...target,
          isDeleted: false,
          deletedAt: null,
          updatedAt: now,
        };
        snap.invoices = snap.invoices.map((inv) => (inv.id === id ? updated : inv));
        if (remote && !snap.pending.dirtyInvoiceIds.includes(id)) {
          snap.pending.dirtyInvoiceIds.push(id);
        }
        await local.writeSnapshot(snap);
        await pushDirtyAndPull(snap);
        return updated;
      });
    },

    async exportBackupJson(): Promise<string> {
      return enqueue(async () => {
        const snap = await local.readSnapshot();
        return JSON.stringify(
          {
            exportedAt: new Date().toISOString(),
            version: 1,
            settings: snap.settings ?? DEFAULT_SHOP_SETTINGS,
            products: snap.products,
            invoices: snap.invoices,
          },
          null,
          2
        );
      });
    },

    async importBackupJson(rawJson: string) {
      return enqueue(async () => {
        let parsedUnknown: unknown;
        try {
          parsedUnknown = JSON.parse(rawJson);
        } catch {
          throw new Error('Tệp sao lưu không hợp lệ (không phải định dạng JSON).');
        }

        if (!parsedUnknown || typeof parsedUnknown !== 'object' || Array.isArray(parsedUnknown)) {
          throw new Error('Tệp sao lưu không hợp lệ.');
        }

        const parsed = parsedUnknown as {
          settings?: Partial<ShopSettings>;
          products?: unknown;
          invoices?: unknown;
        };

        if (
          parsed.products === undefined &&
          parsed.invoices === undefined &&
          parsed.settings === undefined
        ) {
          throw new Error('Tệp sao lưu không hợp lệ (thiếu dữ liệu cửa hàng).');
        }

        if (parsed.products !== undefined) {
          if (
            !Array.isArray(parsed.products) ||
            parsed.products.some(
              (item) =>
                !item ||
                typeof item !== 'object' ||
                typeof (item as Product).id !== 'string' ||
                typeof (item as Product).name !== 'string' ||
                typeof (item as Product).price !== 'number'
            )
          ) {
            throw new Error('Tệp sao lưu không hợp lệ (danh sách sản phẩm bị lỗi).');
          }
        }

        if (parsed.invoices !== undefined) {
          if (
            !Array.isArray(parsed.invoices) ||
            parsed.invoices.some(
              (inv) =>
                !inv ||
                typeof inv !== 'object' ||
                typeof (inv as Invoice).id !== 'string' ||
                !Array.isArray((inv as Invoice).items)
            )
          ) {
            throw new Error('Tệp sao lưu không hợp lệ (danh sách hoá đơn bị lỗi).');
          }
        }

        const snap = await local.readSnapshot();
        if (parsed.settings && typeof parsed.settings === 'object') {
          snap.settings = {
            ...DEFAULT_SHOP_SETTINGS,
            ...parsed.settings,
            id: 'default',
            updatedAt: new Date().toISOString(),
          };
          if (remote) snap.pending.dirtySettings = true;
        }
        if (Array.isArray(parsed.products)) {
          const validProducts = (parsed.products as Product[]).map((p) => ({
            ...p,
            updatedAt: p.updatedAt || new Date().toISOString(),
            createdAt: p.createdAt || new Date().toISOString(),
            isDeleted: Boolean(p.isDeleted),
          }));
          const merged = mergeByUpdatedAt(validProducts, snap.products);
          snap.products = merged;
          if (remote) snap.pending.dirtyProductIds = merged.map((p) => p.id);
        }
        if (Array.isArray(parsed.invoices)) {
          const validInvoices = (parsed.invoices as Invoice[]).map((i) => ({
            ...i,
            updatedAt: i.updatedAt || new Date().toISOString(),
            createdAt: i.createdAt || new Date().toISOString(),
            isDeleted: Boolean(i.isDeleted),
          }));
          const merged = mergeByUpdatedAt(validInvoices, snap.invoices);
          snap.invoices = merged;
          if (remote) snap.pending.dirtyInvoiceIds = merged.map((i) => i.id);
        }
        snap.seeded = true;
        await local.writeSnapshot(snap);
        const synced = await pushDirtyAndPull(snap);
        return {
          settings: synced.settings ?? DEFAULT_SHOP_SETTINGS,
          products: synced.products,
          invoices: synced.invoices,
          syncState: { ...syncState },
        };
      });
    },
  };
}
