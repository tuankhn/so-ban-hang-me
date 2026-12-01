'use client';

import React, { useMemo, useState } from 'react';
import {
  ArchiveRestore,
  Download,
  Eye,
  Printer,
  Search,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { formatVietnameseDateLine } from '@/lib/pdf/invoice-doc';
import { formatQuantity, formatVnd, normalizeVietnameseSearch } from '@/lib/vietnamese';
import type { Invoice, ShopSettings } from '@/types/shop';
import { InvoicePaperPreview } from './InvoicePaperPreview';
import { ModalDialog } from './ModalDialog';

interface InvoiceHistoryTabProps {
  invoices: Invoice[];
  settings: ShopSettings;
  onSharePdf: (invoice: Invoice) => Promise<void>;
  onDownloadPdf: (invoice: Invoice) => Promise<void>;
  onPrintInvoice: (invoice: Invoice) => void;
  onSoftDeleteInvoice: (invoice: Invoice) => Promise<void>;
  onRestoreInvoice: (invoice: Invoice) => Promise<void>;
}

export function InvoiceHistoryTab({
  invoices,
  settings,
  onSharePdf,
  onDownloadPdf,
  onPrintInvoice,
  onSoftDeleteInvoice,
  onRestoreInvoice,
}: InvoiceHistoryTabProps) {
  const [query, setQuery] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const activeInvoices = useMemo(() => {
    const q = normalizeVietnameseSearch(query);
    return invoices
      .filter((inv) => !inv.isDeleted)
      .filter((inv) => {
        if (!q) return true;
        const haystack = normalizeVietnameseSearch(
          `${inv.customerName} ${inv.customerAddress} ${inv.invoiceNumber} ${inv.issuedDate} ${inv.items
            .map((i) => i.name)
            .join(' ')}`
        );
        return haystack.includes(q);
      });
  }, [invoices, query]);

  const deletedInvoices = useMemo(() => invoices.filter((inv) => inv.isDeleted), [invoices]);

  const handleQuickShare = async (inv: Invoice) => {
    setExportingId(inv.id);
    try {
      await onSharePdf(inv);
    } finally {
      setExportingId(null);
    }
  };

  return (
    <section aria-labelledby="history-heading" className="pb-28">
      <div className="mb-4">
        <h1 id="history-heading" className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
          Lịch sử hoá đơn đã xuất
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Xem lại các đơn đã bán hoặc gửi lại file PDF qua Zalo bất cứ lúc nào.
        </p>
      </div>

      <search className="mb-4">
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <label htmlFor="invoice-search-input" className="sr-only">
            Tìm hoá đơn theo tên khách hàng hoặc tên thuốc
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id="invoice-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên khách hàng, ngày lập hoặc tên phân thuốc..."
            autoComplete="off"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pr-11 pl-11 text-base font-medium text-[var(--text-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xoá từ khoá tìm hoá đơn"
              className="absolute top-1/2 right-2 inline-flex min-h-10 min-w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </form>
      </search>

      {activeInvoices.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
          <p className="text-base font-bold text-[var(--text-primary)]">
            {query ? 'Không tìm thấy hoá đơn phù hợp' : 'Chưa có hoá đơn nào được lưu'}
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Khi mẹ bấm xuất PDF ở tab Tính tiền, hoá đơn sẽ tự động lưu vào đây để tra cứu lại.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeInvoices.map((inv) => (
            <article
              key={inv.id}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                    {inv.customerName.trim() || 'Khách mua lẻ'}
                  </h2>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {formatVietnameseDateLine(inv.issuedDate)} · Mã {inv.invoiceNumber}
                  </p>
                  {inv.customerAddress.trim() && (
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      Địa chỉ: {inv.customerAddress}
                    </p>
                  )}
                </div>

                <p className="tabular-nums text-lg font-bold text-[var(--color-primary)] sm:text-xl">
                  {formatVnd(inv.totalAmount)} đ
                </p>
              </div>

              <p className="mt-2 line-clamp-2 text-sm text-[var(--text-secondary)]">
                {inv.items
                  .map((item) => `${item.name} (${formatQuantity(item.quantity)} ${item.unit})`)
                  .join(' · ')}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedInvoice(inv)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    <Eye className="h-4 w-4" aria-hidden="true" />
                    <span>Xem phiếu</span>
                  </button>

                  <button
                    type="button"
                    disabled={exportingId === inv.id}
                    onClick={() => handleQuickShare(inv)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                  >
                    <Share2 className="h-4 w-4" aria-hidden="true" />
                    <span>{exportingId === inv.id ? 'Đang tạo PDF...' : 'Gửi / Tải PDF'}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onSoftDeleteInvoice(inv)}
                  aria-label={`Ẩn hoá đơn của ${inv.customerName || 'Khách mua lẻ'} vào thùng rác`}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--color-danger)] hover:bg-[var(--bg-tint-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Deleted Invoices Trash */}
      {deletedInvoices.length > 0 && (
        <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Hoá đơn trong thùng rác ({deletedInvoices.length})
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Bấm khôi phục nếu mẹ vô tình ẩn nhầm hoá đơn.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleted((v) => !v)}
              className="min-h-11 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)]"
            >
              {showDeleted ? 'Thu gọn' : 'Mở thùng rác hoá đơn'}
            </button>
          </div>

          {showDeleted && (
            <div className="mt-3 space-y-2">
              {deletedInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {inv.customerName || 'Khách mua lẻ'} —{' '}
                      <span className="tabular-nums">{formatVnd(inv.totalAmount)} đ</span>
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{inv.issuedDate}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRestoreInvoice(inv)}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-white"
                  >
                    <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                    <span>Khôi phục</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Full Paper Preview Dialog */}
      <ModalDialog
        open={Boolean(selectedInvoice)}
        onClose={() => setSelectedInvoice(null)}
        title="Xem lại phiếu bán hàng"
        maxWidthClass="max-w-2xl"
      >
        {selectedInvoice && (
          <div className="space-y-4">
            <InvoicePaperPreview invoice={selectedInvoice} settings={settings} />

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => onPrintInvoice(selectedInvoice)}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <Printer className="h-4 w-4" aria-hidden="true" />
                <span>In máy in</span>
              </button>

              <button
                type="button"
                disabled={exportingId === selectedInvoice.id}
                onClick={async () => {
                  setExportingId(selectedInvoice.id);
                  try {
                    await onDownloadPdf(selectedInvoice);
                  } finally {
                    setExportingId(null);
                  }
                }}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Tải PDF về máy</span>
              </button>

              <button
                type="button"
                disabled={exportingId === selectedInvoice.id}
                onClick={() => handleQuickShare(selectedInvoice)}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-base font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
              >
                <Share2 className="h-5 w-5" aria-hidden="true" />
                <span>
                  {exportingId === selectedInvoice.id
                    ? 'Đang tạo PDF...'
                    : 'Chia sẻ PDF (Zalo / Lưu Tệp)'}
                </span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </section>
  );
}
