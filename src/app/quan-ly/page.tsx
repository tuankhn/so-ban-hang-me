'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { AdminManageView } from '@/components/AdminManageView';
import { triggerBlobDownload } from '@/lib/pdf/export-pdf';
import { createShopRepository } from '@/lib/storage/repository';
import { DEFAULT_SHOP_SETTINGS } from '@/lib/storage/seed-data';
import type { Invoice, Product, ShopSettings, SyncState } from '@/types/shop';

function todayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function AdminManagePage() {
  const repoRef = useRef<ReturnType<typeof createShopRepository> | null>(null);
  if (!repoRef.current) {
    repoRef.current = createShopRepository();
  }

  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'syncing',
    pendingCount: 0,
  });
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4500);
  }, []);

  const applyLocalSnapshot = useCallback(async () => {
    const snap = await repoRef.current!.getSnapshotState();
    setSettings(snap.settings);
    setProducts(snap.products);
    setInvoices(snap.invoices);
    setSyncState(snap.syncState);
  }, []);

  useEffect(() => {
    void repoRef.current!.loadInitialState().then((data) => {
      setSettings(data.settings);
      setProducts(data.products);
      setInvoices(data.invoices);
      setSyncState(data.syncState);
    });
  }, []);

  const deletedProducts = useMemo(() => products.filter((p) => p.isDeleted), [products]);
  const deletedInvoices = useMemo(() => invoices.filter((i) => i.isDeleted), [invoices]);
  const activeProductCount = useMemo(() => products.filter((p) => !p.isDeleted).length, [products]);
  const activeInvoiceCount = useMemo(() => invoices.filter((i) => !i.isDeleted).length, [invoices]);

  return (
    <main className="min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {notice && (
        <div role="status" aria-live="polite" className="mx-auto max-w-2xl px-4 pt-4">
          <div className="flex items-center gap-2 rounded-xl bg-[#133F24] px-4 py-2.5 text-sm font-semibold text-white shadow-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        </div>
      )}

      <AdminManageView
        settings={settings}
        deletedProducts={deletedProducts}
        deletedInvoices={deletedInvoices}
        activeProductCount={activeProductCount}
        activeInvoiceCount={activeInvoiceCount}
        syncState={syncState}
        onSaveSettings={async (input) => {
          const next = await repoRef.current!.saveSettings(input);
          const latestSync = repoRef.current!.getSyncState();
          setSettings(next);
          setSyncState(latestSync);
          if (latestSync.status === 'synced') {
            showNotice('Đã lưu & đồng bộ lên đám mây — máy mẹ tải lại là thấy ngay!');
          } else if (latestSync.status === 'needs_setup') {
            showNotice(
              'Đã lưu tạm trên máy này — hãy chạy mã SQL ở khung vàng bên trên để đẩy sang máy mẹ!'
            );
          } else {
            showNotice('Đã lưu trên máy này (chưa có mạng để đẩy lên mây).');
          }
        }}
        onRestoreProduct={async (product) => {
          await repoRef.current!.restoreProduct(product.id);
          await applyLocalSnapshot();
          showNotice(`Đã khôi phục "${product.name}" về danh sách bán hàng!`);
        }}
        onRestoreInvoice={async (invoice) => {
          await repoRef.current!.restoreInvoice(invoice.id);
          await applyLocalSnapshot();
          showNotice('Đã khôi phục hoá đơn!');
        }}
        onSyncNow={async () => {
          const nextSync = await repoRef.current!.syncNow();
          await applyLocalSnapshot();
          setSyncState(nextSync);
          showNotice(
            nextSync.status === 'synced'
              ? 'Đồng bộ Supabase thành công!'
              : nextSync.message || 'Đã kiểm tra đồng bộ'
          );
        }}
        onExportBackup={async () => {
          const json = await repoRef.current!.exportBackupJson();
          const blob = new Blob([json], { type: 'application/json' });
          triggerBlobDownload(blob, `Sao-luu-so-ban-hang-${todayIsoDate()}.json`);
          showNotice('Đã tải tệp sao lưu (.json)!');
        }}
        onImportBackup={async (rawJson) => {
          const next = await repoRef.current!.importBackupJson(rawJson);
          setSettings(next.settings);
          setProducts(next.products);
          setInvoices(next.invoices);
          setSyncState(next.syncState);
          showNotice('Đã nạp dữ liệu sao lưu thành công!');
        }}
      />
    </main>
  );
}
