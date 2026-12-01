'use client';

import React from 'react';
import { Calculator, FileText, Package, Store } from 'lucide-react';

export type AppTabId = 'register' | 'catalog' | 'history' | 'settings';

interface BottomTabBarProps {
  activeTab: AppTabId;
  onSelectTab: (tab: AppTabId) => void;
  cartCount: number;
  needsSetupBadge?: boolean;
}

const TABS: Array<{
  id: AppTabId;
  label: string;
  Icon: typeof Calculator;
}> = [
  { id: 'register', label: 'Tính tiền', Icon: Calculator },
  { id: 'catalog', label: 'Kho hàng', Icon: Package },
  { id: 'history', label: 'Hoá đơn cũ', Icon: FileText },
  { id: 'settings', label: 'Cửa hàng', Icon: Store },
];

export function BottomTabBar({
  activeTab,
  onSelectTab,
  cartCount,
  needsSetupBadge = false,
}: BottomTabBarProps) {
  return (
    <nav
      aria-label="Điều hướng chính"
      className="bottom-safe-bar fixed right-0 bottom-0 left-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-4 gap-1 pt-1.5">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-xs font-semibold transition-colors duration-150 sm:text-sm ${
                isActive
                  ? 'bg-[var(--bg-tint-green)] text-[var(--color-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden="true" />
                {id === 'register' && cartCount > 0 && (
                  <span
                    aria-label={`${cartCount} món đang chọn`}
                    className="tabular-nums absolute -top-2 -right-4 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-[var(--color-amber)] px-1.5 text-[11px] font-bold text-white"
                  >
                    {cartCount}
                  </span>
                )}
                {id === 'settings' && needsSetupBadge && (
                  <span
                    aria-hidden="true"
                    className="absolute -top-1 -right-2 h-2.5 w-2.5 rounded-full bg-[var(--color-amber)]"
                  />
                )}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
