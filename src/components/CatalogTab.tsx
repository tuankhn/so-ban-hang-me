'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  ArchiveRestore,
  Camera,
  ImagePlus,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { compressProductImage } from '@/lib/image-compress';
import {
  formatVnd,
  matchesProductSearch,
  parseVndInput,
} from '@/lib/vietnamese';
import {
  CATEGORY_LABELS,
  COMMON_UNITS,
  type Product,
  type ProductCategory,
} from '@/types/shop';
import { ModalDialog } from './ModalDialog';

interface CatalogTabProps {
  products: Product[];
  onSaveProduct: (input: {
    id?: string;
    name: string;
    price: number;
    unit: string;
    category: ProductCategory;
    imageDataUrl?: string | null;
    note?: string | null;
  }) => Promise<void>;
  onSoftDeleteProduct: (product: Product) => Promise<void>;
  onRestoreProduct: (product: Product) => Promise<void>;
}

export function CatalogTab({
  products,
  onSaveProduct,
  onSoftDeleteProduct,
  onRestoreProduct,
}: CatalogTabProps) {
  const [query, setQuery] = useState('');
  const [showTrash, setShowTrash] = useState(false);

  // Modal form state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [priceDigits, setPriceDigits] = useState('');
  const [unit, setUnit] = useState('Chai');
  const [category, setCategory] = useState<ProductCategory>('thuoc-sau-rieng');
  const [imageDataUrl, setImageDataUrl] = useState<string | null | undefined>(undefined);
  const [existingImagePreview, setExistingImagePreview] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [compressingImage, setCompressingImage] = useState(false);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const activeProducts = useMemo(
    () =>
      products
        .filter((p) => !p.isDeleted)
        .filter((p) => matchesProductSearch(p, query)),
    [products, query]
  );

  const deletedProducts = useMemo(
    () => products.filter((p) => p.isDeleted),
    [products]
  );

  const openCreateModal = () => {
    setEditingId(undefined);
    setName('');
    setPriceDigits('');
    setUnit('Chai');
    setCategory('thuoc-sau-rieng');
    setImageDataUrl(undefined);
    setExistingImagePreview(null);
    setNote('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setPriceDigits(product.price.toString());
    setUnit(product.unit);
    setCategory(product.category);
    setImageDataUrl(undefined);
    setExistingImagePreview(product.imageDataUrl || product.imageUrl || null);
    setNote(product.note ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressingImage(true);
    setFormError('');
    try {
      const compressed = await compressProductImage(file, 640, 0.78);
      setImageDataUrl(compressed);
      setExistingImagePreview(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể đọc ảnh đã chọn');
    } finally {
      setCompressingImage(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError('Vui lòng nhập tên sản phẩm (ví dụ: Canxi Bo Sầu Riêng).');
      return;
    }
    const numericPrice = parseVndInput(priceDigits);
    if (numericPrice <= 0) {
      setFormError('Vui lòng nhập đơn giá bán lớn hơn 0 đ.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await onSaveProduct({
        id: editingId,
        name: trimmedName,
        price: numericPrice,
        unit: unit.trim() || 'Chai',
        category,
        imageDataUrl,
        note: note.trim() || null,
      });
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể lưu sản phẩm');
    } finally {
      setSubmitting(false);
    }
  };

  const appendThreeZeros = () => {
    const current = parseVndInput(priceDigits);
    if (current > 0 && current < 1000000) {
      setPriceDigits(String(current * 1000));
    }
  };

  return (
    <section aria-labelledby="catalog-heading" className="pb-28">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id="catalog-heading" className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
            Kho hàng & Bảng giá
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Đang có <strong className="tabular-nums">{products.filter((p) => !p.isDeleted).length}</strong> mặt hàng đang bán
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--color-primary-hover)] sm:text-base"
        >
          <Plus className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
          <span>Thêm sản phẩm mới</span>
        </button>
      </div>

      {/* Search */}
      <search className="mb-4">
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <label htmlFor="catalog-search-input" className="sr-only">
            Tìm sản phẩm trong kho
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id="catalog-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm sản phẩm để sửa giá, đổi ảnh..."
            autoComplete="off"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pr-11 pl-11 text-base font-medium text-[var(--text-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xoá từ khoá tìm kho"
              className="absolute top-1/2 right-2 inline-flex min-h-10 min-w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </form>
      </search>

      {/* Active Product List */}
      {activeProducts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center">
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            {query ? `Không tìm thấy sản phẩm "${query}"` : 'Kho hàng đang trống'}
          </p>
        </div>
      ) : null}
      <div className="space-y-2.5">
        {activeProducts.map((product) => {
          const imgSrc = product.imageDataUrl || product.imageUrl || null;
          return (
            <article
              key={product.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                  {imgSrc ? (
                    <img
                      src={imgSrc}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[var(--bg-tint-green)] text-sm font-bold text-[var(--color-primary)]">
                      {product.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-base font-bold text-[var(--text-primary)]">
                    {product.name}
                  </h2>
                  <p className="tabular-nums mt-0.5 text-base font-bold text-[var(--color-primary)]">
                    {formatVnd(product.price)} đ{' '}
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      / {product.unit} · {CATEGORY_LABELS[product.category]}
                    </span>
                  </p>
                  {product.note && (
                    <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                      {product.note}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(product)}
                  aria-label={`Sửa ${product.name}`}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">Sửa giá / ảnh</span>
                </button>

                <button
                  type="button"
                  onClick={() => onSoftDeleteProduct(product)}
                  aria-label={`Chuyển ${product.name} vào thùng rác`}
                  className="inline-flex min-h-12 min-w-12 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--color-danger)] hover:bg-[var(--bg-tint-danger)]"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>

      {/* Recoverable Trash Tray (Soft Delete Safety Net) */}
      <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Thùng rác khôi phục ({deletedProducts.length})
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Sản phẩm lỡ bấm xoá vẫn được giữ an toàn tại đây — bấm 1 nút là khôi phục lại ngay.
            </p>
          </div>
          {deletedProducts.length > 0 && (
            <button
              type="button"
              aria-expanded={showTrash}
              onClick={() => setShowTrash((v) => !v)}
              className="min-h-11 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-semibold text-[var(--text-primary)]"
            >
              {showTrash ? 'Thu gọn thùng rác' : `Xem ${deletedProducts.length} món đã ẩn`}
            </button>
          )}
        </div>

        {showTrash && deletedProducts.length > 0 && (
          <div className="mt-3 space-y-2">
            {deletedProducts.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                    {item.name}
                  </p>
                  <p className="tabular-nums text-xs text-[var(--text-secondary)]">
                    {formatVnd(item.price)} đ / {item.unit}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onRestoreProduct(item)}
                  className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)] sm:text-sm"
                >
                  <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                  <span>Khôi phục</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      <ModalDialog
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Sửa thông tin sản phẩm' : 'Thêm sản phẩm mới vào kho'}
        allowBackdropClose={false}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--color-danger)] bg-[var(--bg-tint-danger)] px-3.5 py-2.5 text-sm font-semibold text-[var(--color-danger)]"
            >
              {formError}
            </div>
          )}

          {/* Photo Capture / Upload */}
          <div>
            <span className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]">
              Hình ảnh sản phẩm (giúp mẹ nhìn hình bấm nhanh):
            </span>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                {existingImagePreview ? (
                  <img
                    src={existingImagePreview}
                    alt="Xem trước ảnh sản phẩm"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="px-2 text-center text-xs font-medium text-[var(--text-muted)]">
                    Chưa có ảnh
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-wrap gap-2">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleImageSelected}
                  className="sr-only"
                  id="camera-file-input"
                />
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageSelected}
                  className="sr-only"
                  id="gallery-file-input"
                />

                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={compressingImage}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{compressingImage ? 'Đang nén ảnh...' : 'Chụp ảnh trực tiếp'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={compressingImage}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-60"
                >
                  <ImagePlus className="h-5 w-5" aria-hidden="true" />
                  <span>Chọn ảnh có sẵn</span>
                </button>
              </div>
            </div>
          </div>

          {/* Product Name */}
          <div>
            <label
              htmlFor="product-name-input"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Tên phân thuốc / mặt hàng <span aria-hidden="true">*</span>
            </label>
            <input
              id="product-name-input"
              name="name"
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Ví dụ: Phân NPK Đầu Trâu 20-20-15 (Bao 50kg)"
              enterKeyHint="next"
              className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 text-base font-semibold text-[var(--text-primary)]"
            />
          </div>

          {/* Price Input + .000 quick helper */}
          <div>
            <label
              htmlFor="product-price-input"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Đơn giá bán (VNĐ) <span aria-hidden="true">*</span>
            </label>
            <div className="flex gap-2">
              <input
                id="product-price-input"
                name="price"
                type="text"
                inputMode="numeric"
                required
                value={priceDigits ? formatVnd(parseVndInput(priceDigits)) : ''}
                onChange={(e) => {
                  const clean = parseVndInput(e.target.value);
                  setPriceDigits(clean > 0 ? String(clean) : '');
                  if (formError) setFormError('');
                }}
                placeholder="Ví dụ: 145.000"
                enterKeyHint="done"
                className="tabular-nums min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 text-lg font-bold text-[var(--color-primary)]"
              />
              <button
                type="button"
                onClick={appendThreeZeros}
                className="tabular-nums min-h-12 shrink-0 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tint-green)] px-3.5 py-2 text-sm font-bold text-[var(--color-primary)] hover:bg-[#DCEBDD]"
              >
                + .000 đ
              </button>
            </div>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Mẹo nhanh: gõ <strong>145</strong> rồi bấm nút <strong>+ .000 đ</strong> sẽ thành <strong>145.000 đ</strong>.
            </p>
          </div>

          {/* Unit Selection */}
          <div>
            <label
              htmlFor="product-unit-input"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Đơn vị tính
            </label>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {COMMON_UNITS.map((presetUnit) => (
                <button
                  key={presetUnit}
                  type="button"
                  onClick={() => setUnit(presetUnit)}
                  className={`min-h-10 cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold ${
                    unit === presetUnit
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  {presetUnit}
                </button>
              ))}
            </div>
            <input
              id="product-unit-input"
              name="unit"
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              placeholder="Hoặc tự gõ đơn vị (Thùng, Cặp, Lọ...)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base font-medium text-[var(--text-primary)]"
            />
          </div>

          {/* Category Radio Group (2-5 options -> visible radios per Modern Web Guidance) */}
          <fieldset>
            <legend className="mb-1.5 text-sm font-bold text-[var(--text-primary)]">
              Nhóm mặt hàng
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(Object.keys(CATEGORY_LABELS) as ProductCategory[]).map((catKey) => (
                <label
                  key={catKey}
                  className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold ${
                    category === catKey
                      ? 'border-[var(--color-primary)] bg-[var(--bg-tint-green)] text-[var(--color-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  <input
                    type="radio"
                    name="category"
                    value={catKey}
                    checked={category === catKey}
                    onChange={() => setCategory(catKey)}
                    className="h-4 w-4 accent-[#14532D]"
                  />
                  <span>{CATEGORY_LABELS[catKey]}</span>
                </label>
              ))}
            </div>
          </fieldset>

          {/* Optional Note */}
          <div>
            <label
              htmlFor="product-note-input"
              className="mb-1 block text-sm font-bold text-[var(--text-primary)]"
            >
              Ghi chú ngắn (không bắt buộc)
            </label>
            <input
              id="product-note-input"
              name="note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ví dụ: Pha 200 lít nước, phun giai đoạn xổ nhụy"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-base text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-12 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)]"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={submitting || compressingImage}
              className="min-h-12 cursor-pointer rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-base font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
            >
              {submitting ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Lưu sản phẩm'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </section>
  );
}
