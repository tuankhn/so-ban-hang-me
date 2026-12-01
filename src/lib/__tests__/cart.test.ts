import { describe, expect, it } from 'vitest';
import {
  computeCartTotal,
  computeLineTotal,
  setCartQuantity,
  setCartUnitPrice,
  upsertCartItem,
} from '../cart';
import type { Product } from '@/types/shop';

const sampleProduct: Product = {
  id: 'p-1',
  name: 'Canxi Bo Sầu Riêng',
  price: 145000,
  unit: 'Chai',
  category: 'thuoc-sau-rieng',
  isDeleted: false,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('cart calculations', () => {
  it('rounds fractional quantity * unitPrice cleanly without floating-point drift', () => {
    expect(computeLineTotal(0.3, 35000)).toBe(10500);
    expect(computeLineTotal(2.5, 145000)).toBe(362500);
  });

  it('adds, increments, updates quantity, and removes items when quantity <= 0', () => {
    let cart = upsertCartItem([], sampleProduct, 1);
    expect(cart).toHaveLength(1);
    expect(cart[0].quantity).toBe(1);

    cart = upsertCartItem(cart, sampleProduct, 2);
    expect(cart[0].quantity).toBe(3);

    cart = setCartQuantity(cart, 'p-1', 0.5);
    expect(cart[0].quantity).toBe(0.5);
    expect(computeCartTotal(cart)).toBe(72500);

    cart = setCartQuantity(cart, 'p-1', 0);
    expect(cart).toHaveLength(0);
  });

  it('allows overriding unit price per invoice without mutating catalogPrice', () => {
    let cart = upsertCartItem([], sampleProduct, 2);
    cart = setCartUnitPrice(cart, 'p-1', 140000);
    expect(cart[0].unitPrice).toBe(140000);
    expect(cart[0].catalogPrice).toBe(145000);
    expect(computeCartTotal(cart)).toBe(280000);
  });
});
