'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArchiveRestore,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Minus,
  Plus,
  Printer,
  Share2,
} from 'lucide-react';
import { BottomTabBar, type AppTabId } from '@/components/BottomTabBar';
import { CatalogTab } from '@/components/CatalogTab';
import { InvoiceHistoryTab } from '@/components/InvoiceHistoryTab';
import { InvoicePaperPreview } from '@/components/InvoicePaperPreview';
import { ModalDialog } from '@/components/ModalDialog';
import { PosRegisterTab } from '@/components/PosRegisterTab';
import { ShopSettingsTab } from '@/components/ShopSettingsTab';
import {
  cartToInvoiceItems,
  computeCartTotal,
  setCartQuantity,
  setCartUnitPrice,
  upsertCartItem,
} from '@/lib/cart';
import { shareOrDownloadInvoicePdf, triggerBlobDownload } from '@/lib/pdf/export-pdf';
import { prewarmPdfEngine } from '@/lib/pdf/invoice-doc';
import { createShopRepository } from '@/lib/storage/repository';
import { DEFAULT_SHOP_SETTINGS } from '@/lib/storage/seed-data';
import { formatQuantity, formatVnd, parseVndInput } from '@/lib/vietnamese';
import type {
  CartItem,
  Invoice,
  Product,
  ProductCategory,
  ShopSettings,
  SyncState,
} from '@/types/shop';

function todayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function makeDraftInvoiceId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `hd-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `hd-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

const CART_SESSION_KEY = 'so_ban_hang_me_active_cart_v1';

interface ToastState {
  message: string;
  tone?: 'success' | 'error';
  onUndo?: () => Promise<void>;
}

export default function HomePage() {
  const repoRef = useRef<ReturnType<typeof createShopRepository> | null>(null);
  if (!repoRef.current) {
    repoRef.current = createShopRepository();
  }

  const [activeTab, setActiveTab] = useState<AppTabId>('register');
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<ShopSettings>(DEFAULT_SHOP_SETTINGS);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'syncing',
    pendingCount: 0,
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutDraftId, setCheckoutDraftId] = useState<string>(makeDraftInvoiceId);
  const [checkoutPriceDrafts, setCheckoutPriceDrafts] = useState<Record<string, string>>({});

  // Checkout customer fields
  const [customerName, setCustomerName] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [issuedDate, setIssuedDate] = useState(todayIsoDate);
  const [invoiceNote, setInvoiceNote] = useState('');
  const [savingInvoice, setSavingInvoice] = useState(false);

  // Dedicated top-level print target so @media print never clips inside <dialog>
  const [printTargetInvoice, setPrintTargetInvoice] = useState<Invoice | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((next: ToastState) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(next);
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 6500);
  }, []);

  const applyLocalSnapshot = useCallback(async () => {
    const repo = repoRef.current!;
    const snap = await repo.getSnapshotState();
    setSettings(snap.settings);
    setProducts(snap.products);
    setInvoices(snap.invoices);
    setSyncState(snap.syncState);
  }, []);

  const initialLoad = useCallback(async () => {
    const repo = repoRef.current!;
    const data = await repo.loadInitialState();
    setSettings(data.settings);
    setProducts(data.products);
    setInvoices(data.invoices);
    setSyncState(data.syncState);
    setLoading(false);
  }, []);

  useEffect(() => {
    void initialLoad();
    // Prewarm pdfmake + Vietnamese font VFS in idle background so iOS share gesture never expires
    const prewarmTimer = setTimeout(() => {
      void prewarmPdfEngine().catch(() => undefined);
    }, 400);

    try {
      const savedCart = sessionStorage.getItem(CART_SESSION_KEY);
      if (savedCart) {
        const parsed = JSON.parse(savedCart) as CartItem[];
        if (Array.isArray(parsed)) setCart(parsed);
      }
    } catch {
      // Ignore sessionStorage errors
    }

    return () => clearTimeout(prewarmTimer);
  }, [initialLoad]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CART_SESSION_KEY, JSON.stringify(cart));
    } catch {
      // Ignore sessionStorage errors
    }
  }, [cart]);

  const draftInvoice = useMemo<Invoice>(() => {
    const items = cartToInvoiceItems(cart);
    const totalAmount = computeCartTotal(cart);
    const seqNumber = (invoices.length + 1).toString().padStart(4, '0');
    return {
      id: checkoutDraftId,
      invoiceNumber: `HD-${issuedDate.replace(/-/g, '')}-${seqNumber}`,
      customerName,
      customerAddress,
      note: invoiceNote,
      items,
      totalAmount,
      issuedDate,
      isDeleted: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }, [cart, checkoutDraftId, customerAddress, customerName, invoiceNote, invoices.length, issuedDate]);

  const triggerPrintInvoice = useCallback((invoice: Invoice) => {
    setPrintTargetInvoice(invoice);
    setTimeout(() => {
      window.print();
    }, 60);
  }, []);

  const handleSaveAndExportCheckout = async (mode: 'share-first' | 'download-only') => {
    if (cart.length === 0) return;
    setSavingInvoice(true);
    try {
      const repo = repoRef.current!;
      // 1. Persist locally first (< 2ms, no network round-trip) with stable id so retries never duplicate
      const savedLocal = await repo.saveInvoice(
        {
          id: checkoutDraftId,
          customerName,
          customerAddress,
          note: invoiceNote,
          items: draftInvoice.items,
          totalAmount: draftInvoice.totalAmount,
          issuedDate,
        },
        { skipRemoteSync: true }
      );
      await applyLocalSnapshot();

      // 2. Immediately invoke share/download while iOS Safari user-gesture activation is fresh!
      const outcome = await shareOrDownloadInvoicePdf(savedLocal, settings, mode);

      // 3. Push to Supabase cloud in the background without blocking UI
      void repo.syncNow().then((nextSync) => setSyncState(nextSync));

      setCheckoutOpen(false);
      setCart([]);
      setCheckoutPriceDrafts({});
      setCheckoutDraftId(makeDraftInvoiceId());
      setCustomerName('');
      setCustomerAddress('');
      setInvoiceNote('');

      if (outcome === 'shared') {
        showToast({ message: 'Đã lưu hoá đơn và mở bảng chia sẻ PDF!' });
      } else if (outcome === 'downloaded') {
        showToast({ message: 'Đã lưu hoá đơn và tải file PDF về máy!' });
      } else {
        showToast({ message: 'Đã lưu hoá đơn vào mục Hoá đơn cũ!' });
      }
    } catch (err) {
      showToast({
        tone: 'error',
        message:
          err instanceof Error
            ? `Chưa xuất được PDF: ${err.message}`
            : 'Chưa xuất được file PDF, vui lòng bấm thử lại.',
      });
    } finally {
      setSavingInvoice(false);
    }
  };

  const handleSaveProduct = async (input: {
    id?: string;
    name: string;
    price: number;
    unit: string;
    category: ProductCategory;
    imageDataUrl?: string | null;
    note?: string | null;
  }) => {
    const repo = repoRef.current!;
    await repo.saveProduct(input);
    await applyLocalSnapshot();
    showToast({
      message: input.id ? `Đã cập nhật "${input.name}"` : `Đã thêm "${input.name}" vào kho hàng`,
    });
  };

  const handleSoftDeleteProduct = async (product: Product) => {
    const repo = repoRef.current!;
    const removedCartEntry = cart.find((item) => item.productId === product.id) ?? null;
    if (removedCartEntry) {
      setCart((prev) => prev.filter((item) => item.productId !== product.id));
    }
    await repo.softDeleteProduct(product.id);
    await applyLocalSnapshot();
    showToast({
      message: `Đã chuyển "${product.name}" vào Thùng rác`,
      onUndo: async () => {
        await repo.restoreProduct(product.id);
        await applyLocalSnapshot();
        if (removedCartEntry) {
          setCart((prev) =>
            prev.some((i) => i.productId === removedCartEntry.productId)
              ? prev
              : [...prev, removedCartEntry]
          );
        }
      },
    });
  };

  const handleRestoreProduct = async (product: Product) => {
    const repo = repoRef.current!;
    await repo.restoreProduct(product.id);
    await applyLocalSnapshot();
    showToast({ message: `Đã khôi phục "${product.name}" về kho hàng` });
  };

  const handleSoftDeleteInvoice = async (invoice: Invoice) => {
    const repo = repoRef.current!;
    await repo.softDeleteInvoice(invoice.id);
    await applyLocalSnapshot();
    showToast({
      message: `Đã ẩn hoá đơn ${invoice.customerName || 'Khách mua lẻ'} vào Thùng rác`,
      onUndo: async () => {
        await repo.restoreInvoice(invoice.id);
        await applyLocalSnapshot();
      },
    });
  };

  const handleRestoreInvoice = async (invoice: Invoice) => {
    const repo = repoRef.current!;
    await repo.restoreInvoice(invoice.id);
    await applyLocalSnapshot();
    showToast({ message: 'Đã khôi phục hoá đơn' });
  };

  const handleExportBackup = async () => {
    const repo = repoRef.current!;
    const json = await repo.exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    triggerBlobDownload(blob, `Sao-luu-so-ban-hang-${todayIsoDate()}.json`);
    showToast({ message: 'Đã tải tệp sao lưu dự phòng (.json)' });
  };

  const handleImportBackup = async (rawJson: string) => {
    const repo = repoRef.current!;
    const next = await repo.importBackupJson(rawJson);
    setSettings(next.settings);
    setProducts(next.products);
    setInvoices(next.invoices);
    setSyncState(next.syncState);
    showToast({ message: 'Đã nạp dữ liệu từ tệp sao lưu thành công!' });
  };

  const syncBadge = useMemo(() => {
    if (syncState.status === 'synced') {
      return {
        label: 'Đã lưu mây',
        bg: 'bg-[var(--bg-tint-green)] text-[var(--color-primary)] border-[var(--color-primary)]/20',
        Icon: Cloud,
      };
    }
    if (syncState.status === 'needs_setup') {
      return {
        label: 'Chờ tạo bảng',
        bg: 'bg-[var(--bg-tint-amber)] text-[var(--color-amber)] border-[var(--color-amber)]/25',
        Icon: CloudOff,
      };
    }
    if (syncState.status === 'offline') {
      return {
        label: 'Ngoại tuyến',
        bg: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
        Icon: CloudOff,
      };
    }
    return {
      label: 'Lưu trên máy',
      bg: 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
      Icon: Cloud,
    };
  }, [syncState.status]);

  const activePrintInvoice = printTargetInvoice ?? draftInvoice;

  return (
    <>
      {/* Dedicated Print-Only Invoice Sheet outside <dialog> so AirPrint/desktop print never clips */}
      <div className="print-only-container hidden">
        <InvoicePaperPreview invoice={activePrintInvoice} settings={settings} />
      </div>

      <div className="no-print min-h-[100dvh] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {/* Sleek Top Shop Bar */}
        <header className="top-safe-header sticky top-0 z-20 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-5">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-[var(--color-primary)] sm:text-lg">
                {settings.shopName}
              </p>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {settings.businessLine}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${syncBadge.bg}`}
            >
              <syncBadge.Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{syncBadge.label}</span>
            </button>
          </div>
        </header>

        {/* Undo / Status Toast Banner */}
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto max-w-4xl px-3.5 pt-3 sm:px-5"
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium text-white shadow-md ${
                toast.tone === 'error'
                  ? 'border-[#B91C1C] bg-[#991B1B]'
                  : 'border-[var(--color-primary)]/25 bg-[#133F24]'
              }`}
            >
              <div className="flex items-center gap-2">
                {toast.tone === 'error' ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#FECACA]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
                )}
                <span>{toast.message}</span>
              </div>
              {toast.onUndo && (
                <button
                  type="button"
                  onClick={async () => {
                    const fn = toast.onUndo;
                    setToast(null);
                    if (fn) await fn();
                  }}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1 rounded-lg bg-white px-3 py-1 text-xs font-bold text-[#14532D]"
                >
                  <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hoàn tác ngay</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Main Content */}
        <main className="mx-auto max-w-4xl px-3.5 pt-4 sm:px-5">
          {loading ? (
            <div aria-busy="true" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[1, 2, 3, 4].map((skeleton) => (
                <div
                  key={skeleton}
                  className="h-64 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <div className="aspect-[4/3] w-full rounded-xl bg-[var(--bg-subtle)]" />
                  <div className="mt-3 h-4 w-3/4 rounded bg-[var(--bg-subtle)]" />
                  <div className="mt-2 h-5 w-1/2 rounded bg-[var(--bg-subtle)]" />
                </div>
              ))}
            </div>
          ) : activeTab === 'register' ? (
            <PosRegisterTab
              products={products}
              cart={cart}
              onAddDelta={(product, delta) =>
                setCart((prev) => upsertCartItem(prev, product, delta))
              }
              onSetQuantity={(productId, qty) =>
                setCart((prev) => setCartQuantity(prev, productId, qty))
              }
              onSetUnitPrice={(productId, price) =>
                setCart((prev) => setCartUnitPrice(prev, productId, price))
              }
              onClearCart={() => {
                setCart([]);
                setCheckoutPriceDrafts({});
                setCheckoutDraftId(makeDraftInvoiceId());
              }}
              onOpenCheckout={() => {
                void prewarmPdfEngine().catch(() => undefined);
                setIssuedDate(todayIsoDate());
                const drafts: Record<string, string> = {};
                for (const item of cart) {
                  drafts[item.productId] = String(item.unitPrice);
                }
                setCheckoutPriceDrafts(drafts);
                setPrintTargetInvoice(null);
                setCheckoutOpen(true);
              }}
              onSwitchToCatalog={() => setActiveTab('catalog')}
            />
          ) : activeTab === 'catalog' ? (
            <CatalogTab
              products={products}
              onSaveProduct={handleSaveProduct}
              onSoftDeleteProduct={handleSoftDeleteProduct}
              onRestoreProduct={handleRestoreProduct}
            />
          ) : activeTab === 'history' ? (
            <InvoiceHistoryTab
              invoices={invoices}
              settings={settings}
              onSharePdf={async (inv) => {
                try {
                  await shareOrDownloadInvoicePdf(inv, settings, 'share-first');
                } catch (err) {
                  showToast({
                    tone: 'error',
                    message:
                      err instanceof Error ? err.message : 'Không thể xuất lại file PDF này',
                  });
                }
              }}
              onDownloadPdf={async (inv) => {
                try {
                  await shareOrDownloadInvoicePdf(inv, settings, 'download-only');
                } catch (err) {
                  showToast({
                    tone: 'error',
                    message:
                      err instanceof Error ? err.message : 'Không thể tải file PDF này',
                  });
                }
              }}
              onPrintInvoice={triggerPrintInvoice}
              onSoftDeleteInvoice={handleSoftDeleteInvoice}
              onRestoreInvoice={handleRestoreInvoice}
            />
          ) : (
            <ShopSettingsTab
              settings={settings}
              syncState={syncState}
              onSaveSettings={async (input) => {
                const repo = repoRef.current!;
                const nextSettings = await repo.saveSettings(input);
                setSettings(nextSettings);
                setSyncState(repo.getSyncState());
                showToast({ message: 'Đã lưu thông tin cửa hàng lên đầu phiếu!' });
              }}
              onSyncNow={async () => {
                const repo = repoRef.current!;
                const nextSync = await repo.syncNow();
                await applyLocalSnapshot();
                setSyncState(nextSync);
                showToast({
                  message:
                    nextSync.status === 'synced'
                      ? 'Đã đồng bộ dữ liệu thành công với Supabase!'
                      : nextSync.message || 'Đã cập nhật trạng thái đồng bộ',
                });
              }}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
            />
          )}
        </main>

        {/* Checkout & Paper Invoice Preview Modal */}
        <ModalDialog
          open={checkoutOpen}
          onClose={() => setCheckoutOpen(false)}
          title="Kiểm tra & Xuất Hóa Đơn Bán Hàng"
          maxWidthClass="max-w-2xl"
        >
          <div className="space-y-5">
            {/* Editable Cart Summary */}
            <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Các món khách mua ({cart.length} món)
              </h3>
              {cart.map((item) => {
                const rawDraft =
                  checkoutPriceDrafts[item.productId] !== undefined
                    ? checkoutPriceDrafts[item.productId]
                    : String(item.unitPrice);

                return (
                  <div
                    key={item.productId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {item.name}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <span className="whitespace-nowrap">Đơn giá:</span>
                        <label htmlFor={`checkout-price-${item.productId}`} className="sr-only">
                          Đơn giá {item.name}
                        </label>
                        <input
                          id={`checkout-price-${item.productId}`}
                          type="text"
                          inputMode="numeric"
                          value={rawDraft ? formatVnd(parseVndInput(rawDraft)) : ''}
                          placeholder={formatVnd(item.catalogPrice)}
                          onChange={(e) => {
                            const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                            const cleaned = digitsOnly
                              ? String(Number.parseInt(digitsOnly, 10))
                              : '';
                            setCheckoutPriceDrafts((prev) => ({
                              ...prev,
                              [item.productId]: cleaned,
                            }));
                            if (cleaned) {
                              setCart((prev) =>
                                setCartUnitPrice(prev, item.productId, Number.parseInt(cleaned, 10))
                              );
                            }
                          }}
                          onBlur={() => {
                            if (!rawDraft) {
                              setCheckoutPriceDrafts((prev) => ({
                                ...prev,
                                [item.productId]: String(item.catalogPrice),
                              }));
                              setCart((prev) =>
                                setCartUnitPrice(prev, item.productId, item.catalogPrice)
                              );
                            }
                          }}
                          className="tabular-nums min-h-9 w-28 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-sm font-bold text-[var(--color-primary)]"
                        />
                        <span className="whitespace-nowrap">đ/{item.unit}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Giảm ${item.name}`}
                        onClick={() =>
                          setCart((prev) =>
                            setCartQuantity(prev, item.productId, item.quantity - 1)
                          )
                        }
                        className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span className="tabular-nums min-w-8 text-center text-sm font-bold">
                        {formatQuantity(item.quantity)}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tăng ${item.name}`}
                        onClick={() =>
                          setCart((prev) =>
                            setCartQuantity(prev, item.productId, item.quantity + 1)
                          )
                        }
                        className="inline-flex min-h-10 min-w-10 cursor-pointer items-center justify-center rounded-lg bg-[var(--color-primary)] text-white"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Optional Customer Information */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="customer-name-input"
                  className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
                >
                  Tên khách hàng (bỏ trống được)
                </label>
                <input
                  id="customer-name-input"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ví dụ: Anh Năm Vườn Sầu Riêng"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-base text-[var(--text-primary)]"
                />
              </div>

              <div>
                <label
                  htmlFor="invoice-date-input"
                  className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
                >
                  Ngày lập phiếu
                </label>
                <input
                  id="invoice-date-input"
                  type="date"
                  value={issuedDate}
                  onChange={(e) => setIssuedDate(e.target.value)}
                  className="tabular-nums w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-base text-[var(--text-primary)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="customer-address-input"
                  className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
                >
                  Địa chỉ khách hàng (bỏ trống sẽ kẻ dòng chấm ......)
                </label>
                <input
                  id="customer-address-input"
                  type="text"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder="Ví dụ: Ấp Bình Hòa, Tam Bình"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-base text-[var(--text-primary)]"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="invoice-note-input"
                  className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
                >
                  Ghi chú thêm trên phiếu (nếu có)
                </label>
                <input
                  id="invoice-note-input"
                  type="text"
                  value={invoiceNote}
                  onChange={(e) => setInvoiceNote(e.target.value)}
                  placeholder="Ví dụ: Đã thanh toán đủ / Hẹn cuối tuần thanh toán"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 text-base text-[var(--text-primary)]"
                />
              </div>
            </div>

            {/* Live Paper Preview */}
            <div>
              <p className="mb-2 text-sm font-bold text-[var(--text-primary)]">
                Xem trước tờ phiếu sẽ xuất ra PDF:
              </p>
              <InvoicePaperPreview invoice={draftInvoice} settings={settings} />
            </div>

            {/* Primary Export Actions */}
            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => triggerPrintInvoice(draftInvoice)}
                className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>In máy in</span>
              </button>

              <button
                type="button"
                disabled={savingInvoice || cart.length === 0}
                onClick={() => handleSaveAndExportCheckout('download-only')}
                className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Lưu đơn & Tải PDF</span>
              </button>

              <button
                type="button"
                disabled={savingInvoice || cart.length === 0}
                onClick={() => handleSaveAndExportCheckout('share-first')}
                className="inline-flex min-h-13 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-3.5 text-base font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
              >
                <Share2 className="h-5 w-5" aria-hidden="true" />
                <span>
                  {savingInvoice
                    ? 'Đang tạo PDF...'
                    : 'Lưu đơn & Xuất PDF (Zalo / Lưu Tệp)'}
                </span>
              </button>
            </div>
          </div>
        </ModalDialog>

        {/* iOS Bottom Tab Bar */}
        <BottomTabBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          cartCount={cart.length}
          needsSetupBadge={syncState.status === 'needs_setup'}
        />
      </div>
    </>
  );
}
