import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BottomTabBar } from '../BottomTabBar';
import { AdminManageView } from '../AdminManageView';
import { DEFAULT_SHOP_SETTINGS } from '@/lib/storage/seed-data';
import type { Invoice, Product } from '@/types/shop';

const deletedProduct: Product = {
  id: 'del-p1',
  name: 'Thuốc Sâu Đã Xoá Nhầm',
  price: 95000,
  unit: 'Chai',
  category: 'thuoc-sau-rieng',
  isDeleted: true,
  deletedAt: '2026-12-01T10:00:00.000Z',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const deletedInvoice: Invoice = {
  id: 'del-inv1',
  invoiceNumber: 'HD-20261201-0009',
  customerName: 'Chú Sáu',
  customerAddress: '',
  items: [],
  totalAmount: 450000,
  issuedDate: '2026-12-01',
  isDeleted: true,
  deletedAt: '2026-12-01T11:00:00.000Z',
  createdAt: '2026-12-01T10:30:00.000Z',
  updatedAt: '2026-12-01T11:00:00.000Z',
};

describe('Mom surface vs /quan-ly split', () => {
  it('renders only 3 simple tabs on BottomTabBar and unifies the checkout summary bar inside the same bottom dock', () => {
    const onOpenCheckout = vi.fn();
    render(
      <BottomTabBar
        activeTab="register"
        onSelectTab={vi.fn()}
        cartCount={2}
        cartTotal={965000}
        onOpenCheckout={onOpenCheckout}
      />
    );

    expect(screen.getByRole('button', { name: /tính tiền/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /sản phẩm/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /hoá đơn cũ/i })).toBeTruthy();
    expect(screen.queryByRole('button', { name: /cửa hàng/i })).toBeNull();
    expect(screen.getByText(/965\.000/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /xuất hoá đơn/i })).toBeTruthy();
  });

  it('renders AdminManageView with shop header form, trash recovery for deleted items/invoices, and backup/Supabase controls', () => {
    render(
      <AdminManageView
        settings={DEFAULT_SHOP_SETTINGS}
        deletedProducts={[deletedProduct]}
        deletedInvoices={[deletedInvoice]}
        activeProductCount={4}
        activeInvoiceCount={1}
        syncState={{ status: 'needs_setup', pendingCount: 2 }}
        onSaveSettings={vi.fn()}
        onRestoreProduct={vi.fn()}
        onRestoreInvoice={vi.fn()}
        onSyncNow={vi.fn()}
        onExportBackup={vi.fn()}
        onImportBackup={vi.fn()}
      />
    );

    expect(screen.getByText(/thông tin in trên đầu phiếu/i)).toBeTruthy();
    expect(screen.getByText('Thuốc Sâu Đã Xoá Nhầm')).toBeTruthy();
    expect(screen.getByText(/chú sáu/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /tải tệp sao lưu/i })).toBeTruthy();
  });
});
