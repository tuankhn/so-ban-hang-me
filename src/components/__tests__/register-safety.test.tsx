import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PosRegisterTab } from '../PosRegisterTab';
import { BottomTabBar } from '../BottomTabBar';
import type { CartItem, Product } from '@/types/shop';
import { computeCartTotal, setCartQuantity, setCartUnitPrice, upsertCartItem } from '@/lib/cart';

const sampleProducts: Product[] = [
  {
    id: 'p-1',
    name: 'Phân NPK Đầu Trâu 20-20-15',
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

function RegisterHarness({ onOpenCheckout = vi.fn() }: { onOpenCheckout?: () => void }) {
  const [cart, setCart] = React.useState<CartItem[]>([]);
  return (
    <>
      <PosRegisterTab
        products={sampleProducts}
        cart={cart}
        onAddDelta={(product, delta) => setCart((prev) => upsertCartItem(prev, product, delta))}
        onSetQuantity={(productId, qty) => setCart((prev) => setCartQuantity(prev, productId, qty))}
        onSetUnitPrice={(productId, price) => setCart((prev) => setCartUnitPrice(prev, productId, price))}
        onSwitchToCatalog={vi.fn()}
      />
      <BottomTabBar
        activeTab="register"
        onSelectTab={vi.fn()}
        cartCount={cart.length}
        cartTotal={computeCartTotal(cart)}
        onOpenCheckout={onOpenCheckout}
      />
    </>
  );
}

describe('PosRegisterTab', () => {
  it('tallies items accurately, filters accent-insensitively, and exposes zero catalog-delete buttons', () => {
    const onOpenCheckout = vi.fn();
    render(<RegisterHarness onOpenCheckout={onOpenCheckout} />);

    // Verify no catalog-delete controls exist on the register screen
    expect(screen.queryByRole('button', { name: /xoá khỏi kho|xóa sản phẩm|thùng rác/i })).toBeNull();

    // Add 2 bags of NPK
    const addNpkBtn = screen.getByRole('button', {
      name: /thêm phân npk đầu trâu 20-20-15/i,
    });
    fireEvent.click(addNpkBtn);
    const plusNpkBtn = screen.getByRole('button', {
      name: /tăng số lượng phân npk đầu trâu 20-20-15/i,
    });
    fireEvent.click(plusNpkBtn);

    // Total should be 1.640.000
    expect(screen.getAllByText(/1\.640\.000/).length).toBeGreaterThan(0);

    // Search without accents
    const searchInput = screen.getByRole('searchbox');
    fireEvent.change(searchInput, { target: { value: 'canxi bo' } });
    expect(screen.getByText('Canxi Bo Sầu Riêng')).toBeTruthy();
    expect(screen.queryByText('Phân NPK Đầu Trâu 20-20-15')).toBeNull();
  });

  it('allows clearing the quick-edit price input to empty without snapping back to "0"', () => {
    render(<RegisterHarness />);

    fireEvent.click(
      screen.getByRole('button', { name: /thêm phân npk đầu trâu 20-20-15/i })
    );
    fireEvent.click(
      screen.getByRole('button', {
        name: /nhập số lượng hoặc sửa giá tạm cho phân npk đầu trâu 20-20-15/i,
      })
    );

    const priceInput = screen.getByLabelText(/đơn giá tính riêng cho đơn này/i) as HTMLInputElement;
    expect(priceInput.value).toBe('820.000');

    fireEvent.change(priceInput, { target: { value: '' } });
    expect(priceInput.value).toBe('');
  });

  it('uses clean readable typography with zero microscopic 10px labels on product cards', () => {
    const { container } = render(<RegisterHarness />);
    fireEvent.click(
      screen.getByRole('button', { name: /thêm phân npk đầu trâu 20-20-15/i })
    );
    expect(container.querySelector('[class*="text-[10px]"]')).toBeNull();
  });
});
