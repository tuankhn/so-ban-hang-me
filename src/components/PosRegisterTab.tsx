'use client';

import React, { useMemo, useState } from 'react';
import {
  Minus,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import {
  formatQuantity,
  formatVnd,
  matchesProductSearch,
  parseQuantityInput,
  parseVndInput,
} from '@/lib/vietnamese';
import {
  CATEGORY_LABELS,
  type CartItem,
  type Product,
  type ProductCategory,
} from '@/types/shop';
import { ModalDialog } from './ModalDialog';

interface PosRegisterTabProps {
  products: Product[];
  cart: CartItem[];
  onAddDelta: (product: Product, delta: number) => void;
  onSetQuantity: (productId: string, quantity: number) => void;
  onSetUnitPrice: (productId: string, unitPrice: number) => void;
  onSwitchToCatalog: () => void;
}

const FILTER_OPTIONS: Array<{ id: 'all' | ProductCategory; label: string }> = [
  { id: 'all', label: 'Tất cả' },
  { id: 'thuoc-sau-rieng', label: 'Thuốc sầu riêng' },
  { id: 'phan-bon', label: 'Phân bón' },
  { id: 'hang-khac', label: 'Hàng khác' },
];

export function PosRegisterTab({
  products,
  cart,
  onAddDelta,
  onSetQuantity,
  onSetUnitPrice,
  onSwitchToCatalog,
}: PosRegisterTabProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [editingCartProductId, setEditingCartProductId] = useState<string | null>(null);
  const [qtyDraft, setQtyDraft] = useState('');
  const [priceDraft, setPriceDraft] = useState('');

  const activeProducts = useMemo(
    () => products.filter((p) => !p.isDeleted),
    [products]
  );

  const filteredProducts = useMemo(() => {
    return activeProducts.filter((product) => {
      if (categoryFilter !== 'all' && product.category !== categoryFilter) {
        return false;
      }
      return matchesProductSearch(product, query);
    });
  }, [activeProducts, categoryFilter, query]);

  const cartByProductId = useMemo(() => {
    const map = new Map<string, CartItem>();
    for (const item of cart) {
      map.set(item.productId, item);
    }
    return map;
  }, [cart]);

  const editingCartItem = editingCartProductId
    ? cartByProductId.get(editingCartProductId) ?? null
    : null;

  const openItemQuickEdit = (item: CartItem) => {
    setEditingCartProductId(item.productId);
    setQtyDraft(formatQuantity(item.quantity));
    setPriceDraft(item.unitPrice.toString());
  };

  const handleSaveItemQuickEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCartItem) return;
    const nextQty = parseQuantityInput(qtyDraft);
    const parsedPrice =
      priceDraft.trim() === '' ? editingCartItem.unitPrice : parseVndInput(priceDraft);
    onSetUnitPrice(editingCartItem.productId, parsedPrice);
    onSetQuantity(editingCartItem.productId, nextQty);
    setEditingCartProductId(null);
  };

  return (
    <section aria-labelledby="pos-heading" className="pb-48">
      <h1 id="pos-heading" className="mb-3 text-xl font-bold text-[var(--text-primary)]">
        Chọn món tính tiền
      </h1>

      {/* Search & Single-Row Category Filter */}
      <search className="mb-4 space-y-2.5">
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <label htmlFor="pos-search-input" className="sr-only">
            Tìm tên phân thuốc hoặc sản phẩm
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-5 w-5 -translate-y-1/2 text-[var(--text-muted)]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <input
            id="pos-search-input"
            name="q"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm tên phân, thuốc..."
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pr-11 pl-11 text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--color-primary)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Xoá từ khoá tìm kiếm"
              className="absolute top-1/2 right-2 inline-flex min-h-10 min-w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </form>

        <div
          role="group"
          aria-label="Lọc theo nhóm hàng"
          className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-0.5"
        >
          {FILTER_OPTIONS.map((opt) => {
            const selected = categoryFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategoryFilter(opt.id)}
                className={`h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-4 text-[15px] font-semibold transition-colors duration-150 ${
                  selected
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </search>

      {/* Empty States */}
      {activeProducts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
          <p className="text-lg font-bold text-[var(--text-primary)]">
            Chưa có sản phẩm nào
          </p>
          <p className="mt-1.5 text-base text-[var(--text-secondary)]">
            Vào mục Sản phẩm thêm ảnh và giá bán một lần để bắt đầu tính tiền.
          </p>
          <button
            type="button"
            onClick={onSwitchToCatalog}
            className="mt-4 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 text-base font-bold text-white transition-colors duration-150 hover:bg-[var(--color-primary-hover)]"
          >
            <PackagePlus className="h-5 w-5" aria-hidden="true" />
            <span>Thêm sản phẩm đầu tiên</span>
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
          <p className="text-base font-semibold text-[var(--text-primary)]">
            Không tìm thấy sản phẩm &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
            }}
            className="mt-3 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-base font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <span>Hiện lại tất cả</span>
          </button>
        </div>
      ) : (
        /* Balanced 2-Zone Product Cards: Left & Right Anchored on Every Viewport */
        <div className="grid grid-cols-1 gap-3.5 min-[680px]:grid-cols-2">
          {filteredProducts.map((product) => {
            const cartItem = cartByProductId.get(product.id);
            const qty = cartItem?.quantity ?? 0;
            const activePrice = cartItem?.unitPrice ?? product.price;
            const imgSrc = product.imageDataUrl || product.imageUrl || null;
            const priceOverridden = Boolean(cartItem && cartItem.unitPrice !== product.price);

            return (
              <article
                key={product.id}
                className={`flex flex-col justify-between rounded-2xl border bg-[var(--bg-surface)] p-3.5 transition-colors duration-150 ${
                  qty > 0
                    ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                    : 'border-[var(--border-subtle)]'
                }`}
              >
                {/* Top Zone: Photo + Product Name on Left, Unit Badge Flush Right */}
                <div className="flex min-h-[68px] items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[var(--bg-tint-green)] text-lg font-bold text-[var(--color-primary)]">
                          {product.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <h2 className="line-clamp-2 text-[17px] font-bold leading-snug text-[var(--text-primary)]">
                      {product.name}
                    </h2>
                  </div>

                  <span className="shrink-0 rounded-lg bg-[var(--bg-subtle)] px-2.5 py-1 text-sm font-semibold text-[var(--text-secondary)]">
                    /{product.unit}
                  </span>
                </div>

                {/* Bottom Zone: Price (+ Quick Edit) on Left, Action / Stepper Flush Right */}
                <div className="mt-3 flex min-h-11 items-center justify-between gap-2.5 border-t border-[var(--border-subtle)] pt-3">
                  {qty === 0 ? (
                    <>
                      <p className="tabular-nums text-[19px] font-extrabold text-[var(--color-primary)]">
                        {formatVnd(activePrice)} đ
                      </p>

                      <button
                        type="button"
                        onClick={() => onAddDelta(product, 1)}
                        aria-label={`Thêm ${product.name}`}
                        className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 text-[15px] font-bold text-white transition-colors duration-150 hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-hover)]"
                      >
                        <Plus className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                        <span>Chọn mua</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => cartItem && openItemQuickEdit(cartItem)}
                        aria-label={`Nhập số lượng hoặc sửa giá tạm cho ${product.name}`}
                        className="inline-flex h-11 min-w-0 cursor-pointer flex-col justify-center rounded-xl border border-[var(--color-primary)]/25 bg-[var(--bg-tint-green)] px-3 text-left transition-colors duration-150 hover:bg-[#DCEBDD]"
                      >
                        <span className="tabular-nums truncate text-[16px] leading-tight font-extrabold text-[var(--color-primary)]">
                          {formatVnd(activePrice)} đ
                        </span>
                        <span className="mt-0.5 inline-flex items-center gap-1 text-xs leading-tight font-bold text-[var(--color-primary)]">
                          <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>{priceOverridden ? 'Đã sửa giá' : 'Sửa giá'}</span>
                        </span>
                      </button>

                      <div className="inline-flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onAddDelta(product, -1)}
                          aria-label={`Giảm số lượng ${product.name}`}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] text-[var(--text-primary)] active:bg-[var(--bg-subtle)]"
                        >
                          <Minus className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => cartItem && openItemQuickEdit(cartItem)}
                          aria-label={`Gõ số lượng ${product.name}`}
                          className="tabular-nums inline-flex h-11 min-w-9 cursor-pointer items-center justify-center rounded-lg px-1.5 text-center text-lg font-bold text-[var(--text-primary)] underline decoration-[var(--border-strong)] decoration-dotted underline-offset-4 hover:bg-[var(--bg-subtle)]"
                        >
                          {formatQuantity(qty)}
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddDelta(product, 1)}
                          aria-label={`Tăng số lượng ${product.name}`}
                          className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl bg-[var(--color-primary)] text-white active:bg-[var(--color-primary-hover)]"
                        >
                          <Plus className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Quick Quantity & Per-Order Price Override Dialog */}
      <ModalDialog
        open={Boolean(editingCartItem)}
        onClose={() => setEditingCartProductId(null)}
        title={editingCartItem ? editingCartItem.name : 'Chỉnh số lượng'}
        maxWidthClass="max-w-md"
      >
        {editingCartItem && (
          <form onSubmit={handleSaveItemQuickEdit} className="space-y-4">
            <div>
              <label
                htmlFor="quick-qty-input"
                className="mb-1.5 block text-base font-bold text-[var(--text-primary)]"
              >
                Số lượng ({editingCartItem.unit}) — gõ số lẻ như 0,5 hoặc số lớn:
              </label>
              <input
                id="quick-qty-input"
                name="quantity"
                type="text"
                inputMode="decimal"
                value={qtyDraft}
                onChange={(e) => setQtyDraft(e.target.value)}
                autoFocus
                enterKeyHint="done"
                className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 text-lg font-bold text-[var(--text-primary)]"
              />
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[0.5, 1, 2, 5, 10, 20].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQtyDraft(formatQuantity(preset))}
                    className="tabular-nums min-h-11 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--bg-tint-green)]"
                  >
                    {formatQuantity(preset)} {editingCartItem.unit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-price-input"
                className="mb-1.5 flex items-center gap-1.5 text-base font-bold text-[var(--text-primary)]"
              >
                <SlidersHorizontal className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đơn giá tính riêng cho đơn này (VNĐ):</span>
              </label>
              <input
                id="quick-price-input"
                name="unitPrice"
                type="text"
                inputMode="numeric"
                value={priceDraft ? formatVnd(parseVndInput(priceDraft)) : ''}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/[^\d]/g, '');
                  setPriceDraft(digitsOnly ? String(Number.parseInt(digitsOnly, 10)) : '');
                }}
                placeholder={formatVnd(editingCartItem.catalogPrice)}
                enterKeyHint="done"
                className="tabular-nums w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 py-3 text-lg font-bold text-[var(--text-primary)]"
              />
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Giá gốc: <strong className="tabular-nums">{formatVnd(editingCartItem.catalogPrice)} đ</strong>
              </p>
            </div>

            <div className="flex items-center justify-between gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  onSetQuantity(editingCartItem.productId, 0);
                  setEditingCartProductId(null);
                }}
                className="min-h-12 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tint-danger)] px-4 py-2.5 text-sm font-bold text-[var(--color-danger)]"
              >
                Bỏ khỏi đơn
              </button>
              <button
                type="submit"
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-base font-bold text-white hover:bg-[var(--color-primary-hover)]"
              >
                <span>Lưu vào đơn</span>
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </section>
  );
}
