'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArchiveRestore,
  ArrowLeft,
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  RefreshCw,
  Save,
  Upload,
} from 'lucide-react';
import { SUPABASE_SETUP_SQL } from '@/lib/supabase/schema-sql';
import { formatVnd } from '@/lib/vietnamese';
import type { Invoice, Product, ShopSettings, SyncState } from '@/types/shop';

interface AdminManageViewProps {
  settings: ShopSettings;
  deletedProducts: Product[];
  deletedInvoices: Invoice[];
  activeProductCount: number;
  activeInvoiceCount: number;
  syncState: SyncState;
  onSaveSettings: (input: Omit<ShopSettings, 'id' | 'updatedAt'>) => Promise<void>;
  onRestoreProduct: (product: Product) => Promise<void>;
  onRestoreInvoice: (invoice: Invoice) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: (rawJson: string) => Promise<void>;
}

export function AdminManageView({
  settings,
  deletedProducts,
  deletedInvoices,
  activeProductCount,
  activeInvoiceCount,
  syncState,
  onSaveSettings,
  onRestoreProduct,
  onRestoreInvoice,
  onSyncNow,
  onExportBackup,
  onImportBackup,
}: AdminManageViewProps) {
  const [shopName, setShopName] = useState(settings.shopName);
  const [businessLine, setBusinessLine] = useState(settings.businessLine);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [sellerName, setSellerName] = useState(settings.sellerName);

  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const [showSqlBox, setShowSqlBox] = useState(syncState.status === 'needs_setup');
  const [backupError, setBackupError] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const sqlTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setShopName(settings.shopName);
    setBusinessLine(settings.businessLine);
    setAddress(settings.address);
    setPhone(settings.phone);
    setSellerName(settings.sellerName);
  }, [settings]);

  useEffect(() => {
    setShowSqlBox(syncState.status === 'needs_setup');
  }, [syncState.status]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveSettings({
        shopName,
        businessLine,
        address,
        phone,
        sellerName,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 3000);
    } catch {
      if (sqlTextareaRef.current) {
        sqlTextareaRef.current.select();
        document.execCommand('copy');
        setCopiedSql(true);
        setTimeout(() => setCopiedSql(false), 3000);
      }
    }
  };

  const handleSyncClick = async () => {
    setSyncing(true);
    try {
      await onSyncNow();
    } finally {
      setSyncing(false);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupError('');
    try {
      const text = await file.text();
      await onImportBackup(text);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : 'Không thể nạp tệp sao lưu đã chọn.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const totalDeleted = deletedProducts.length + deletedInvoices.length;

  return (
    <div className="mx-auto max-w-2xl space-y-5 px-4 py-6 pb-16">
      {/* Simple Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            Trang quản lý (dành cho bro)
          </h1>
          <p className="tabular-nums text-sm text-[var(--text-secondary)]">
            Đang có {activeProductCount} sản phẩm · {activeInvoiceCount} hoá đơn
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Về trang bán hàng của mẹ</span>
        </Link>
      </div>

      {/* Urgent Top Banner when Supabase SQL tables haven't been created yet */}
      {syncState.status === 'needs_setup' && (
        <div
          role="alert"
          className="space-y-3 rounded-2xl border-2 border-[var(--color-amber)] bg-[var(--bg-tint-amber)] p-4 sm:p-5"
        >
          <p className="text-base font-bold text-[var(--color-amber)]">
            Bảng dữ liệu trên Supabase chưa được tạo — nên máy mẹ chưa nhận được tên cửa hàng mới!
          </p>
          <p className="text-sm leading-relaxed text-[var(--text-primary)]">
            Hiện tại mọi thứ bro sửa chỉ mới lưu tạm trên trình duyệt máy bro. Chỉ cần làm <strong>3 cú nhấp chuột (15 giây)</strong> dưới đây đúng 1 lần là máy bro và máy mẹ thông nhau ngay:
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)]"
            >
              {copiedSql ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Bước 1: Đã copy mã SQL!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Bước 1: Bấm Copy mã SQL</span>
                </>
              )}
            </button>

            <a
              href="https://supabase.com/dashboard/project/eodzpxedoizzazkxuovh/sql/new"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[var(--color-primary)] bg-white px-4 py-2 text-sm font-bold text-[var(--color-primary)] hover:bg-[var(--bg-tint-green)]"
            >
              <span>Bước 2: Mở Supabase SQL Editor (Dán & bấm Run) ↗</span>
            </a>

            <button
              type="button"
              disabled={syncing}
              onClick={handleSyncClick}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-strong)] bg-white px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Bước 3: Bấm đẩy dữ liệu lên mây</span>
            </button>
          </div>
        </div>
      )}

      {/* 1. Shop Header Info */}
      <form
        onSubmit={handleSave}
        aria-labelledby="admin-shop-info-heading"
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <div>
          <h2 id="admin-shop-info-heading" className="text-lg font-bold text-[var(--text-primary)]">
            1. Thông tin in trên đầu phiếu
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Tự động điền lên góc trên của mọi tờ PDF Hóa đơn bán hàng.
          </p>
        </div>

        <div>
          <label
            htmlFor="admin-shop-name"
            className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
          >
            Tên cửa hàng / đại lý
          </label>
          <input
            id="admin-shop-name"
            name="shopName"
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Ví dụ: ĐẠI LÝ VẬT TƯ NÔNG NGHIỆP CÔ TƯ"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base font-semibold text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="admin-business-line"
            className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
          >
            Mặt hàng bán (ngành nghề)
          </label>
          <input
            id="admin-business-line"
            name="businessLine"
            type="text"
            value={businessLine}
            onChange={(e) => setBusinessLine(e.target.value)}
            placeholder="Ví dụ: Chuyên phân bón, thuốc BVTV sầu riêng"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base text-[var(--text-primary)]"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="admin-phone"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Số điện thoại
            </label>
            <input
              id="admin-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ví dụ: 0912.345.678"
              className="tabular-nums w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="admin-seller"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Tên người bán (cuối phiếu)
            </label>
            <input
              id="admin-seller"
              name="sellerName"
              type="text"
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              placeholder="Bỏ trống nếu muốn ký tay"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="admin-address"
            className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
          >
            Địa chỉ cửa hàng
          </label>
          <input
            id="admin-address"
            name="address"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Ví dụ: Ấp Phú Hưng, Cai Lậy, Tiền Giang"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base text-[var(--text-primary)]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-base font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
        >
          <Save className="h-5 w-5" aria-hidden="true" />
          <span>{saving ? 'Đang lưu...' : 'Lưu thông tin cửa hàng'}</span>
        </button>
      </form>

      {/* 2. Simple Trash Recovery */}
      <section
        aria-labelledby="admin-trash-heading"
        className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <div>
          <h2 id="admin-trash-heading" className="text-lg font-bold text-[var(--text-primary)]">
            2. Thùng rác khôi phục ({totalDeleted})
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Món hàng hoặc hoá đơn mẹ lỡ tay bấm xoá sẽ nằm ở đây để bro khôi phục lại.
          </p>
        </div>

        {totalDeleted === 0 ? (
          <p className="rounded-xl bg-[var(--bg-canvas)] px-3.5 py-3 text-sm text-[var(--text-secondary)]">
            Hiện không có sản phẩm hay hoá đơn nào bị xoá nhầm.
          </p>
        ) : (
          <div className="space-y-2">
            {deletedProducts.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-bold text-[var(--text-primary)]">
                    <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      Sản phẩm
                    </span>
                    <span className="truncate">{item.name}</span>
                  </p>
                  <p className="tabular-nums mt-0.5 text-xs text-[var(--text-secondary)]">
                    {formatVnd(item.price)} đ / {item.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreProduct(item)}
                  className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)]"
                >
                  <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  <span>Khôi phục</span>
                </button>
              </div>
            ))}

            {deletedInvoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-sm font-bold text-[var(--text-primary)]">
                    <span className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                      Hoá đơn
                    </span>
                    <span className="truncate">{inv.customerName || 'Khách mua lẻ'}</span>
                    <span>—</span>
                    <span className="tabular-nums">{formatVnd(inv.totalAmount)} đ</span>
                  </p>
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{inv.issuedDate}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreInvoice(inv)}
                  className="inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)]"
                >
                  <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  <span>Khôi phục</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 3. Backup & Cloud Sync */}
      <section
        aria-labelledby="admin-backup-heading"
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cloud className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            <div>
              <h2 id="admin-backup-heading" className="text-lg font-bold text-[var(--text-primary)]">
                3. Sao lưu & Đồng bộ Supabase
              </h2>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                Trạng thái:{' '}
                <strong className="text-[var(--text-primary)]">
                  {syncState.status === 'synced'
                    ? 'Đã kết nối & lưu đám mây'
                    : syncState.status === 'needs_setup'
                      ? 'Chưa chạy lệnh tạo bảng lần đầu'
                      : syncState.message || 'Đang lưu trên máy'}
                </strong>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncClick}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>{syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
          </button>
        </div>

        {backupError && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--color-danger)] bg-[var(--bg-tint-danger)] px-3.5 py-2.5 text-sm font-semibold text-[var(--color-danger)]"
          >
            {backupError}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Tải tệp sao lưu (.json)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="sr-only"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Nạp tệp sao lưu</span>
          </button>

          <button
            type="button"
            aria-expanded={showSqlBox}
            onClick={() => setShowSqlBox((v) => !v)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>{showSqlBox ? 'Ẩn mã SQL' : 'Mã SQL tạo bảng (1 lần)'}</span>
          </button>
        </div>

        {showSqlBox && (
          <div className="space-y-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tint-amber)] p-3.5">
            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Copy đoạn SQL này &rarr; mở <strong>Supabase Dashboard &rarr; SQL Editor &rarr; New query</strong> &rarr; dán vào bấm <strong>Run</strong> (chỉ làm đúng 1 lần đầu).
            </p>
            <button
              type="button"
              onClick={handleCopySql}
              className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)]"
            >
              {copiedSql ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Đã copy mã SQL!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  <span>Copy mã SQL</span>
                </>
              )}
            </button>

            <label htmlFor="admin-sql-textarea" className="sr-only">
              Mã SQL khởi tạo bảng Supabase
            </label>
            <textarea
              ref={sqlTextareaRef}
              id="admin-sql-textarea"
              readOnly
              rows={4}
              value={SUPABASE_SETUP_SQL}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-white p-2.5 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        )}
      </section>
    </div>
  );
}
