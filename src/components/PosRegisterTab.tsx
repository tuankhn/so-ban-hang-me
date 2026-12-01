'use client';

import React, { useMemo, useState } from 'react';
import {
  Check,
  FileSpreadsheet,
  Minus,
  PackagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { computeCartTotal, computeLineTotal } from '@/lib/cart';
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
  onClearCart: () => void;
  onOpenCheckout: () => void;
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
  onClearCart,
  onOpenCheckout,
  onSwitchToCatalog,
}: PosRegisterTabProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProductCategory>('all');
  const [editingCartProductId, setEditingCartProductId] = useState<string | null>(null);
  const [qtyDraft, setQtyDraft] = useState('');
  const [priceDraft, setPriceDraft] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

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

  const totalAmount = useMemo(() => computeCartTotal(cart), [cart]);
  const totalLines = cart.length;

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
    const parsedPrice = priceDraft.trim() === '' ? editingCartItem.unitPrice : parseVndInput(priceDraft);
    onSetUnitPrice(editingCartItem.productId, parsedPrice);
    onSetQuantity(editingCartItem.productId, nextQty);
    setEditingCartProductId(null);
  };

  return (
    <section aria-labelledby="pos-heading" className={totalLines > 0 ? 'pb-56' : 'pb-28'}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 id="pos-heading" className="text-xl font-bold text-[var(--text-primary)] sm:text-2xl">
          Chọn món tính tiền
        </h1>
        <p className="text-sm font-medium text-[var(--text-secondary)]">
          Chạm vào sản phẩm để cộng vào đơn
        </p>
      </div>

      {/* Search & Category Filter */}
      <search className="mb-4 space-y-3">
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
            placeholder="Tìm nhanh tên phân, thuốc..."
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pr-12 pl-11 text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--color-primary)]"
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
          className="flex flex-wrap gap-2"
        >
          {FILTER_OPTIONS.map((opt) => {
            const selected = categoryFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setCategoryFilter(opt.id)}
                className={`min-h-11 cursor-pointer rounded-xl border px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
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
            Kho hàng chưa có sản phẩm nào
          </p>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Thêm ảnh và giá bán một lần trong mục Kho hàng để bắt đầu bấm tính tiền.
          </p>
          <button
            type="button"
            onClick={onSwitchToCatalog}
            className="mt-4 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-3 text-base font-bold text-white transition-colors duration-150 hover:bg-[var(--color-primary-hover)]"
          >
            <PackagePlus className="h-5 w-5" aria-hidden="true" />
            <span>Mở Kho hàng thêm món đầu tiên</span>
          </button>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-center">
          <p className="text-base font-semibold text-[var(--text-primary)]">
            Không tìm thấy sản phẩm phù hợp với &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
            }}
            className="mt-3 inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            <span>Hiện lại toàn bộ sản phẩm</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredProducts.map((product) => {
            const cartItem = cartByProductId.get(product.id);
            const qty = cartItem?.quantity ?? 0;
            const activePrice = cartItem?.unitPrice ?? product.price;
            const imgSrc = product.imageDataUrl || product.imageUrl || null;
            const priceOverridden = Boolean(cartItem && cartItem.unitPrice !== product.price);

            return (
              <article
                key={product.id}
                className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-[var(--bg-surface)] transition-colors duration-150 ${
                  qty > 0
                    ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/20'
                    : 'border-[var(--border-subtle)]'
                }`}
              >
                <div>
                  {/* Product Photo */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--bg-subtle)]">
                    {imgSrc ? (
                      <img
                        src={imgSrc}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-[var(--bg-tint-green)] px-2 text-center">
                        <span className="text-xl font-bold text-[var(--color-primary)]">
                          {product.name.slice(0, 2).toUpperCase()}
                        </span>
                        <span className="mt-0.5 text-xs font-medium text-[var(--text-secondary)]">
                          {CATEGORY_LABELS[product.category]}
                        </span>
                      </div>
                    )}

                    {qty > 0 && (
                      <span className="tabular-nums absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-[var(--color-primary)] px-2.5 py-1 text-xs font-bold text-white shadow-sm">
                        <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                        <span>
                          {formatQuantity(qty)} {product.unit}
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Product Title & Price */}
                  <div className="p-3">
                    <h2 className="line-clamp-2 min-h-[2.6rem] text-sm font-bold leading-snug text-[var(--text-primary)] sm:text-base">
                      {product.name}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-baseline justify-between gap-1">
                      <p className="tabular-nums text-base font-bold text-[var(--color-primary)] sm:text-lg">
                        {formatVnd(activePrice)} đ
                      </p>
                      <span className="rounded-md bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                        /{product.unit}
                      </span>
                    </div>
                    {priceOverridden && (
                      <p className="tabular-nums mt-0.5 text-xs font-medium text-[var(--color-amber)]">
                        Giá riêng đơn này (gốc {formatVnd(product.price)} đ)
                      </p>
                    )}
                    {qty > 0 && (
                      <p className="tabular-nums mt-1 text-xs font-semibold text-[var(--text-secondary)]">
                        Tạm tính: {formatVnd(computeLineTotal(qty, activePrice))} đ
                      </p>
                    )}
                  </div>
                </div>

                {/* Forgiving Touch Controls */}
                <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onAddDelta(product, 1)}
                      aria-label={`Thêm ${product.name}`}
                      className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-3 py-2.5 text-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-hover)] sm:text-base"
                    >
                      <Plus className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
                      <span>Chọn mua</span>
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="grid grid-cols-3 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onAddDelta(product, -1)}
                          aria-label={`Giảm số lượng ${product.name}`}
                          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] active:bg-[var(--bg-subtle)]"
                        >
                          <Minus className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          onClick={() => cartItem && openItemQuickEdit(cartItem)}
                          aria-label={`Nhập số lượng hoặc sửa giá tạm cho ${product.name}`}
                          className="tabular-nums inline-flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 text-base font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                        >
                          <span>{formatQuantity(qty)}</span>
                          <span className="text-[10px] font-medium text-[var(--text-muted)]">
                            Sửa SL/giá
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onAddDelta(product, 1)}
                          aria-label={`Tăng số lượng ${product.name}`}
                          className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-xl bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-hover)] active:bg-[var(--color-primary-hover)]"
                        >
                          <Plus className="h-5 w-5" strokeWidth={2.3} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Checkout Summary Bar */}
      {totalLines > 0 && (
        <div
          role="region"
          aria-label="Tóm tắt đơn hàng đang tính"
          style={{ bottom: 'calc(4.4rem + env(safe-area-inset-bottom, 0px))' }}
          className="fixed right-0 left-0 z-20 mx-auto max-w-4xl px-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-primary)]/30 bg-[#133F24] p-3.5 text-white shadow-[0_12px_32px_rgba(20,83,45,0.32)] sm:px-5">
            <div>
              <p className="text-xs font-medium text-[#D8EDE0] sm:text-sm">
                Đã chọn <span className="tabular-nums font-bold">{totalLines}</span> mặt hàng
              </p>
              <p className="tabular-nums text-xl font-bold tracking-tight sm:text-2xl">
                {formatVnd(totalAmount)} đ
              </p>
            </div>

            <div className="flex items-center gap-2">
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  aria-label="Làm mới đơn đang chọn"
                  className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-2.5 text-xs font-semibold text-white hover:bg-white/20 sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>Làm mới</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClearCart();
                    setConfirmReset(false);
                  }}
                  onBlur={() => setConfirmReset(false)}
                  className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-xl bg-[#DC2626] px-3 py-2.5 text-xs font-bold text-white sm:text-sm"
                >
                  <span>Bấm lần nữa để xoá giỏ</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenCheckout}
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[#FAF8F4] px-4 py-2.5 text-sm font-bold text-[#14532D] transition-colors duration-150 hover:bg-white sm:px-5 sm:text-base"
              >
                <FileSpreadsheet className="h-5 w-5" strokeWidth={2.1} aria-hidden="true" />
                <span>Xem phiếu & Xuất PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Quantity & Per-Order Price Override Dialog */}
      <ModalDialog
        open={Boolean(editingCartItem)}
        onClose={() => setEditingCartProductId(null)}
        title={editingCartItem ? `Chỉnh số lượng: ${editingCartItem.name}` : 'Chỉnh số lượng'}
        maxWidthClass="max-w-md"
      >
        {editingCartItem && (
          <form onSubmit={handleSaveItemQuickEdit} className="space-y-4">
            <div>
              <label
                htmlFor="quick-qty-input"
                className="mb-1.5 block text-sm font-bold text-[var(--text-primary)]"
              >
                Số lượng ({editingCartItem.unit}) — nhập số lẻ như 0,5 hoặc số lớn:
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
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[0.5, 1, 2, 5, 10, 20].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQtyDraft(formatQuantity(preset))}
                    className="tabular-nums min-h-10 cursor-pointer rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-tint-green)]"
                  >
                    {formatQuantity(preset)} {editingCartItem.unit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-price-input"
                className="mb-1.5 flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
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
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Giá gốc trong kho: <strong className="tabular-nums">{formatVnd(editingCartItem.catalogPrice)} đ</strong> (sửa ở đây chỉ áp dụng cho hoá đơn này, không làm lệch giá kho).
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onSetQuantity(editingCartItem.productId, 0);
                  setEditingCartProductId(null);
                }}
                className="min-h-12 cursor-pointer rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-tint-danger)] px-4 py-2.5 text-sm font-bold text-[var(--color-danger)]"
              >
                Bỏ khỏi đơn này
              </button>
              <button
                type="submit"
                className="inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-base font-bold text-white hover:bg-[var(--color-primary-hover)]"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
                <span>Cập nhật vào đơn</span>
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </section>
  );
}
