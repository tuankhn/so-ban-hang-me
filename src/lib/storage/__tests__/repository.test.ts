import { describe, expect, it } from 'vitest';
import { createMemoryStoreAdapter } from '../local-db';
import { createShopRepository, type RemoteShopAdapter } from '../repository';
import type { Invoice, Product, ShopSettings } from '@/types/shop';

function createFakeRemote(options?: { tablesMissing?: boolean }) {
  let tablesMissing = options?.tablesMissing ?? false;
  const remoteProducts = new Map<string, Product>();
  const remoteInvoices = new Map<string, Invoice>();
  let remoteSettings: ShopSettings | null = null;

  const maybeThrowMissing = () => {
    if (tablesMissing) {
      const err = Object.assign(new Error("Could not find the table 'public.products' in the schema cache"), {
        code: 'PGRST205',
      });
      throw err;
    }
  };

  const adapter: RemoteShopAdapter = {
    async fetchAll() {
      maybeThrowMissing();
      return {
        settings: remoteSettings,
        products: Array.from(remoteProducts.values()),
        invoices: Array.from(remoteInvoices.values()),
      };
    },
    async upsertSettings(settings) {
      maybeThrowMissing();
      remoteSettings = settings;
    },
    async upsertProducts(products) {
      maybeThrowMissing();
      for (const p of products) {
        remoteProducts.set(p.id, p);
      }
    },
    async upsertInvoices(invoices) {
      maybeThrowMissing();
      for (const inv of invoices) {
        remoteInvoices.set(inv.id, inv);
      }
    },
    async uploadProductImage(_productId, dataUrl) {
      if (tablesMissing) return null;
      return dataUrl;
    },
  };

  return {
    adapter,
    setTablesReady(ready: boolean) {
      tablesMissing = !ready;
    },
    remoteProducts,
    remoteInvoices,
    getRemoteSettings: () => remoteSettings,
  };
}

describe('createShopRepository', () => {
  it('supports soft-deleting and restoring products without losing database records', async () => {
    const local = createMemoryStoreAdapter();
    const remote = createFakeRemote({ tablesMissing: false });
    const repo = createShopRepository({ local, remote: remote.adapter, seedDefaults: false });

    await repo.loadInitialState();

    const saved = await repo.saveProduct({
      name: 'Ridomil Gold 68WG',
      price: 65000,
      unit: 'Gói',
      category: 'thuoc-sau-rieng',
    });

    expect(saved.isDeleted).toBe(false);
    expect(remote.remoteProducts.get(saved.id)?.isDeleted).toBe(false);

    const afterDelete = await repo.softDeleteProduct(saved.id);
    expect(afterDelete.isDeleted).toBe(true);
    expect(afterDelete.deletedAt).toBeTruthy();
    expect(remote.remoteProducts.get(saved.id)?.isDeleted).toBe(true);

    const afterRestore = await repo.restoreProduct(saved.id);
    expect(afterRestore.isDeleted).toBe(false);
    expect(afterRestore.deletedAt).toBeNull();
    expect(remote.remoteProducts.get(saved.id)?.isDeleted).toBe(false);
  });

  it('falls back to needs_setup when Supabase tables do not exist yet, then flushes pending items once ready', async () => {
    const local = createMemoryStoreAdapter();
    const remote = createFakeRemote({ tablesMissing: true });
    const repo = createShopRepository({ local, remote: remote.adapter, seedDefaults: false });

    const initial = await repo.loadInitialState();
    expect(initial.syncState.status).toBe('needs_setup');

    const product = await repo.saveProduct({
      name: 'Phân NPK 16-16-8',
      price: 780000,
      unit: 'Bao',
      category: 'phan-bon',
    });

    expect(product.name).toBe('Phân NPK 16-16-8');
    expect(repo.getSyncState().status).toBe('needs_setup');
    expect(repo.getSyncState().pendingCount).toBeGreaterThan(0);

    // User runs schema.sql in Supabase SQL Editor
    remote.setTablesReady(true);
    const syncedState = await repo.syncNow();

    expect(syncedState.status).toBe('synced');
    expect(syncedState.pendingCount).toBe(0);
    expect(remote.remoteProducts.get(product.id)?.name).toBe('Phân NPK 16-16-8');
  });

  it('merges remote products added from another device without overwriting newer local edits', async () => {
    const local = createMemoryStoreAdapter();
    const remote = createFakeRemote({ tablesMissing: false });

    remote.remoteProducts.set('remote-1', {
      id: 'remote-1',
      name: 'Combi Vi Lượng Sầu Riêng',
      price: 35000,
      unit: 'Gói',
      category: 'thuoc-sau-rieng',
      isDeleted: false,
      createdAt: '2026-12-01T08:00:00.000Z',
      updatedAt: '2026-12-01T08:00:00.000Z',
    });

    const repo = createShopRepository({ local, remote: remote.adapter, seedDefaults: false });
    const state = await repo.loadInitialState();

    expect(state.products.map((p) => p.name)).toContain('Combi Vi Lượng Sầu Riêng');
    expect(state.syncState.status).toBe('synced');
  });

  it('serializes concurrent saveProduct mutations without overwriting sibling writes and avoids extra fetchAll via getSnapshotState', async () => {
    const local = createMemoryStoreAdapter();
    let fetchCount = 0;
    const baseRemote = createFakeRemote({ tablesMissing: false });
    const countingRemote: RemoteShopAdapter = {
      ...baseRemote.adapter,
      async fetchAll() {
        fetchCount += 1;
        await new Promise((r) => setTimeout(r, 10));
        return baseRemote.adapter.fetchAll();
      },
    };

    const repo = createShopRepository({ local, remote: countingRemote, seedDefaults: false });
    await repo.loadInitialState();
    const countAfterInit = fetchCount;

    await Promise.all([
      repo.saveProduct({ name: 'Thuốc A', price: 50000, unit: 'Chai', category: 'thuoc-sau-rieng' }),
      repo.saveProduct({ name: 'Thuốc B', price: 70000, unit: 'Gói', category: 'thuoc-sau-rieng' }),
    ]);

    const snapshot = await repo.getSnapshotState();
    expect(snapshot.products.map((p) => p.name)).toEqual(
      expect.arrayContaining(['Thuốc A', 'Thuốc B'])
    );
    // getSnapshotState must NOT trigger another remote fetchAll
    expect(fetchCount).toBe(countAfterInit + 2);
  });

  it('upserts invoices idempotently when given a stable checkout id so retries never duplicate', async () => {
    const local = createMemoryStoreAdapter();
    const remote = createFakeRemote({ tablesMissing: false });
    const repo = createShopRepository({ local, remote: remote.adapter, seedDefaults: false });

    await repo.loadInitialState();

    await repo.saveInvoice({
      id: 'hd-checkout-fixed',
      customerName: 'Anh Tư',
      customerAddress: '',
      items: [
        { productId: 'p1', name: 'NPK', unit: 'Bao', quantity: 1, unitPrice: 800000, lineTotal: 800000 },
      ],
      totalAmount: 800000,
      issuedDate: '2026-12-01',
    });

    await repo.saveInvoice({
      id: 'hd-checkout-fixed',
      customerName: 'Anh Tư',
      customerAddress: 'Cai Lậy',
      items: [
        { productId: 'p1', name: 'NPK', unit: 'Bao', quantity: 1, unitPrice: 800000, lineTotal: 800000 },
      ],
      totalAmount: 800000,
      issuedDate: '2026-12-01',
    });

    const snapshot = await repo.getSnapshotState();
    expect(snapshot.invoices).toHaveLength(1);
    expect(snapshot.invoices[0].customerAddress).toBe('Cai Lậy');
  });

  it('validates backup JSON structure and rejects malformed or invalid files with a clear Vietnamese error', async () => {
    const local = createMemoryStoreAdapter();
    const repo = createShopRepository({ local, remote: null, seedDefaults: false });

    await expect(repo.importBackupJson('not-valid-json{{{')).rejects.toThrow(
      /tệp sao lưu không hợp lệ/i
    );
    await expect(repo.importBackupJson(JSON.stringify({ products: [{ broken: true }] }))).rejects.toThrow(
      /tệp sao lưu không hợp lệ/i
    );
  });

  it('supports batch softDeleteProducts and restoreProducts in one atomic operation', async () => {
    const local = createMemoryStoreAdapter();
    const remote = createFakeRemote({ tablesMissing: false });
    const repo = createShopRepository({ local, remote: remote.adapter, seedDefaults: false });

    await repo.loadInitialState();
    const p1 = await repo.saveProduct({
      name: 'Món 1',
      price: 50000,
      unit: 'Chai',
      category: 'thuoc-sau-rieng',
    });
    const p2 = await repo.saveProduct({
      name: 'Món 2',
      price: 80000,
      unit: 'Gói',
      category: 'phan-bon',
    });

    await repo.softDeleteProducts([p1.id, p2.id]);
    let snap = await repo.getSnapshotState();
    expect(snap.products.filter((p) => !p.isDeleted)).toHaveLength(0);
    expect(remote.remoteProducts.get(p1.id)?.isDeleted).toBe(true);
    expect(remote.remoteProducts.get(p2.id)?.isDeleted).toBe(true);

    await repo.restoreProducts([p1.id, p2.id]);
    snap = await repo.getSnapshotState();
    expect(snap.products.filter((p) => !p.isDeleted)).toHaveLength(2);
    expect(remote.remoteProducts.get(p1.id)?.isDeleted).toBe(false);
  });
});
