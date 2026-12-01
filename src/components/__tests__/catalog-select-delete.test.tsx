import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CatalogTab } from '../CatalogTab';
import type { Product } from '@/types/shop';

const sampleProducts: Product[] = [
  {
    id: 'p-1',
    name: 'Phân NPK Đầu Trâu',
    price: 820000,
    unit: 'Bao',
    category: 'phan-bon',
    isDeleted: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'p-2',
    name: 'Canxi Bo Sầu Riêng',
    price: 145000,
    unit: 'Chai',
    category: 'thuoc-sau-rieng',
    isDeleted: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
];

describe('CatalogTab select-to-delete mode', () => {
  it('hides per-row delete icons by default, enters checkbox selection mode on "Chọn để xoá", supports "Chọn tất cả", and batch-deletes after confirmation', async () => {
    const onSoftDeleteProducts = vi.fn().mockResolvedValue(undefined);

    render(
      <CatalogTab
        products={sampleProducts}
        onSaveProduct={vi.fn()}
        onSoftDeleteProducts={onSoftDeleteProducts}
      />
    );

    // By default: no checkboxes and no per-row trash buttons
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0);
    expect(screen.queryByRole('button', { name: /chuyển .* vào thùng rác/i })).toBeNull();

    // Enter select-to-delete mode
    fireEvent.click(screen.getByRole('button', { name: /chọn để xoá/i }));

    // Checkboxes now appear (1 "Chọn tất cả" checkbox + 2 product checkboxes = 3, or product checkboxes + select-all button/checkbox)
    const selectAllCheckbox = screen.getByLabelText(/chọn tất cả/i) as HTMLInputElement;
    fireEvent.click(selectAllCheckbox);
    expect(selectAllCheckbox.checked).toBe(true);

    // Click delete selected -> confirm step -> calls onSoftDeleteProducts with both IDs
    fireEvent.click(screen.getByRole('button', { name: /xoá 2 món đã chọn/i }));
    fireEvent.click(screen.getByRole('button', { name: /xác nhận xoá/i }));

    expect(onSoftDeleteProducts).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ id: 'p-1' }),
        expect.objectContaining({ id: 'p-2' }),
      ])
    );
  });
});
