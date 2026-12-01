'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Copy,
  Database,
  Download,
  RefreshCw,
  Save,
  Smartphone,
  Upload,
} from 'lucide-react';
import { SUPABASE_SETUP_SQL } from '@/lib/supabase/schema-sql';
import type { ShopSettings, SyncState } from '@/types/shop';

interface ShopSettingsTabProps {
  settings: ShopSettings;
  syncState: SyncState;
  onSaveSettings: (input: Omit<ShopSettings, 'id' | 'updatedAt'>) => Promise<void>;
  onSyncNow: () => Promise<void>;
  onExportBackup: () => Promise<void>;
  onImportBackup: (rawJson: string) => Promise<void>;
}

export function ShopSettingsTab({
  settings,
  syncState,
  onSaveSettings,
  onSyncNow,
  onExportBackup,
  onImportBackup,
}: ShopSettingsTabProps) {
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
    if (syncState.status === 'needs_setup') {
      setShowSqlBox(true);
    }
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

  return (
    <section aria-labelledby="settings-heading" className="space-y-6 pb-28">
      <div>
        <h1 id="settings-heading" className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
          Thông tin cửa hàng & Dữ liệu
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Thông tin dưới đây sẽ tự động in lên góc trên của mọi tờ Hóa đơn bán hàng PDF.
        </p>
      </div>

      {/* Shop Header Form */}
      <form
        onSubmit={handleSave}
        aria-labelledby="shop-info-legend"
        className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
      >
        <h2 id="shop-info-legend" className="text-lg font-bold text-[var(--text-primary)]">
          Thông tin in trên đầu phiếu
        </h2>

        <div>
          <label
            htmlFor="shop-name-input"
            className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
          >
            Tên cửa hàng / đại lý
          </label>
          <input
            id="shop-name-input"
            name="shopName"
            type="text"
            value={shopName}
            onChange={(e) => setShopName(e.target.value)}
            placeholder="Ví dụ: ĐẠI LÝ VẬT TƯ NÔNG NGHIỆP CÔ TƯ"
            className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 text-base font-semibold text-[var(--text-primary)]"
          />
        </div>

        <div>
          <label
            htmlFor="shop-business-input"
            className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
          >
            Mặt hàng bán (hoặc ngành nghề kinh doanh)
          </label>
          <input
            id="shop-business-input"
            name="businessLine"
            type="text"
            value={businessLine}
            onChange={(e) => setBusinessLine(e.target.value)}
            placeholder="Ví dụ: Chuyên phân bón, thuốc BVTV sầu riêng & vật tư nông nghiệp"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-base text-[var(--text-primary)]"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="shop-phone-input"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Số điện thoại cửa hàng
            </label>
            <input
              id="shop-phone-input"
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Ví dụ: 0912.345.678"
              className="tabular-nums w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-base text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="shop-seller-input"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Tên người bán hàng (ký tên cuối phiếu)
            </label>
            <input
              id="shop-seller-input"
              name="sellerName"
              type="text"
              autoComplete="name"
              value={sellerName}
              onChange={(e) => setSellerName(e.target.value)}
              placeholder="Để trống nếu muốn ký tay"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-base text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="shop-address-input"
            className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
          >
            Địa chỉ cửa hàng
          </label>
          <input
            id="shop-address-input"
            name="address"
            type="text"
            autoComplete="street-address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Ví dụ: Ấp Phú Hưng, Xã Phú Quý, Cai Lậy, Tiền Giang"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-3 text-base text-[var(--text-primary)]"
          />
        </div>

        <div className="pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 text-base font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
          >
            <Save className="h-5 w-5" aria-hidden="true" />
            <span>{saving ? 'Đang lưu...' : 'Lưu thông tin cửa hàng'}</span>
          </button>
        </div>
      </form>

      {/* Supabase Cloud Sync Panel */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
                Đồng bộ Đám mây (Supabase)
              </h2>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {syncState.message || 'Tự động lưu song song trên máy và đám mây'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={syncing}
            onClick={handleSyncClick}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${syncing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{syncing ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
          </button>
        </div>

        <div className="pt-1">
          <button
            type="button"
            aria-expanded={showSqlBox}
            onClick={() => setShowSqlBox((v) => !v)}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] underline underline-offset-4"
          >
            <Database className="h-4 w-4" aria-hidden="true" />
            <span>
              {showSqlBox
                ? 'Ẩn mã SQL khởi tạo bảng Supabase'
                : 'Xem mã SQL khởi tạo bảng Supabase lần đầu'}
            </span>
          </button>
        </div>

        {showSqlBox && (
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tint-amber)] p-3.5">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Hướng dẫn 15 giây cho bro (chỉ cần chạy đúng 1 lần duy nhất):
            </p>
            <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              <li>
                Bấm nút <strong>Copy mã SQL</strong> bên dưới.
              </li>
              <li>
                Mở trang quản trị <strong>Supabase Dashboard &rarr; SQL Editor &rarr; New query</strong>, dán đoạn mã vào và bấm <strong>Run</strong>.
              </li>
              <li>
                Quay lại đây bấm <strong>Đồng bộ ngay</strong> — toàn bộ sản phẩm & ảnh trên máy sẽ tự đẩy lên đám mây ngay lập tức!
              </li>
            </ol>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)]"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Đã copy mã SQL!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" aria-hidden="true" />
                    <span>Copy mã SQL khởi tạo bảng</span>
                  </>
                )}
              </button>
            </div>

            <label htmlFor="supabase-sql-readonly" className="sr-only">
              Mã SQL khởi tạo bảng Supabase
            </label>
            <textarea
              ref={sqlTextareaRef}
              id="supabase-sql-readonly"
              readOnly
              rows={5}
              value={SUPABASE_SETUP_SQL}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-white p-2.5 font-mono text-xs text-[var(--text-primary)]"
            />
          </div>
        )}
      </div>

      {/* Backup File Export / Import */}
      <div className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
        <h2 className="text-base font-bold text-[var(--text-primary)] sm:text-lg">
          Sao lưu tệp dự phòng (Gửi qua Zalo / Lưu máy)
        </h2>
        <p className="text-xs text-[var(--text-secondary)] sm:text-sm">
          Ngoài lưu trên đám mây, bro hoặc mẹ có thể tải toàn bộ danh sách giá + ảnh + hoá đơn ra 1 tệp dự phòng bất cứ lúc nào.
        </p>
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
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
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
            className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>Nạp tệp sao lưu</span>
          </button>
        </div>
      </div>

      {/* iPhone Home Screen PWA Tip */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-tint-green)] p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Smartphone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
          <div>
            <h2 className="text-base font-bold text-[var(--color-primary)]">
              Mẹo cài ra Màn hình chính iPhone cho mẹ
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Mở đường link này bằng <strong>Safari</strong> trên iPhone của mẹ &rarr; Bấm nút{' '}
              <strong>Chia sẻ</strong> (ô vuông có mũi tên hướng lên ở dưới đáy) &rarr; Chọn{' '}
              <strong>&ldquo;Thêm vào MH chính&rdquo; (Add to Home Screen)</strong>. App sẽ nằm ngoài màn hình chính iPhone với biểu tượng riêng, mở toàn màn hình cực kỳ dễ bấm!
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
