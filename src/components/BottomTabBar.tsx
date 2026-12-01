'use client';

import React from 'react';
import { Calculator, FileSpreadsheet, FileText, Package } from 'lucide-react';
import { formatVnd } from '@/lib/vietnamese';

export type AppTabId = 'register' | 'catalog' | 'history';

interface BottomTabBarProps {
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
  cartCount: number;
  cartTotal?: number;
  onOpenCheckout?: () => void;
}

const TABS: Array<{
  id: AppTabId;
  label: string;
  Icon: typeof Calculator;
}> = [
  { id: 'register', label: 'Tính tiền', Icon: Calculator },
  { id: 'catalog', label: 'Sản phẩm', Icon: Package },
  { id: 'history', label: 'Hoá đơn cũ', Icon: FileText },
];

export function BottomTabBar({
  activeTab,
  onSelectTab,
  cartCount,
  cartTotal = 0,
  onOpenCheckout,
}: BottomTabBarProps) {
  const showCheckoutStrip = activeTab === 'register' && cartCount > 0 && Boolean(onOpenCheckout);

  return (
    <div className="fixed right-0 bottom-0 left-0 z-30 flex flex-col">
      {showCheckoutStrip && (
        <div
          role="region"
          aria-label="Tóm tắt đơn hàng đang tính"
          className="border-t border-[#0E331C] bg-[#133F24] px-3.5 py-2.5 text-white shadow-[0_-8px_24px_rgba(20,83,45,0.22)]"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="tabular-nums truncate text-lg font-bold leading-tight sm:text-xl">
                {formatVnd(cartTotal)} đ
              </p>
              <p className="tabular-nums text-sm font-medium text-[#D5ECDD]">
                Đã chọn {cartCount} mặt hàng
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenCheckout}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[15px] font-bold text-[#14532D] transition-colors duration-150 hover:bg-[#FAF8F4] active:bg-[#EFECE4]"
            >
              <FileSpreadsheet className="h-5 w-5 shrink-0" strokeWidth={2.1} aria-hidden="true" />
              <span>Xuất hoá đơn</span>
            </button>
          </div>
        </div>
      )}

      <nav
        aria-label="Điều hướng chính"
        className="bottom-safe-bar border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/98 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-3 gap-1.5 pt-1.5">
          {TABS.map(({ id, label, Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-sm font-bold transition-colors duration-150 ${
                  isActive
                    ? 'bg-[var(--bg-tint-green)] text-[var(--color-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span className="relative inline-flex items-center justify-center">
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={isActive ? 2.2 : 1.85}
                    aria-hidden="true"
                  />
                  {id === 'register' && cartCount > 0 && (
                    <span
                      aria-label={`${cartCount} món đang chọn`}
                      className="tabular-nums absolute -top-2 -right-4 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-amber)] px-1.5 text-xs font-bold text-white"
                    >
                      {cartCount}
                    </span>
                  )}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
