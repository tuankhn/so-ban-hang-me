import type { CartItem, InvoiceItem, Product } from '@/types/shop';

export function computeLineTotal(quantity: number, unitPrice: number): number {
  if (!Number.isFinite(quantity) || !Number.isFinite(unitPrice) || quantity <= 0 || unitPrice < 0) {
    return 0;
  }
  return Math.round(quantity * unitPrice);
}

export function computeCartTotal(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + computeLineTotal(item.quantity, item.unitPrice), 0);
}

export function upsertCartItem(items: CartItem[], product: Product, deltaQty: number): CartItem[] {
  const existingIndex = items.findIndex((item) => item.productId === product.id);
  const imageSource = product.imageDataUrl || product.imageUrl || null;

  if (existingIndex === -1) {
    const initialQty = Math.round(deltaQty * 1000) / 1000;
    if (initialQty <= 0) return items;
    return [
      ...items,
      {
        productId: product.id,
        name: product.name,
        unit: product.unit,
        quantity: initialQty,
        unitPrice: product.price,
        catalogPrice: product.price,
        imageUrl: imageSource,
      },
    ];
  }

  const current = items[existingIndex];
  const nextQty = Math.round((current.quantity + deltaQty) * 1000) / 1000;
  if (nextQty <= 0) {
    return items.filter((_, idx) => idx !== existingIndex);
  }

  return items.map((item, idx) =>
    idx === existingIndex
      ? {
          ...item,
          name: product.name,
          unit: product.unit,
          catalogPrice: product.price,
          imageUrl: imageSource,
          quantity: nextQty,
        }
      : item
  );
}

export function setCartQuantity(items: CartItem[], productId: string, quantity: number): CartItem[] {
  const cleanQty = Math.round(quantity * 1000) / 1000;
  if (!Number.isFinite(cleanQty) || cleanQty <= 0) {
    return items.filter((item) => item.productId !== productId);
  }
  return items.map((item) => (item.productId === productId ? { ...item, quantity: cleanQty } : item));
}

export function setCartUnitPrice(items: CartItem[], productId: string, unitPrice: number): CartItem[] {
  const cleanPrice = Math.max(0, Math.round(unitPrice));
  return items.map((item) => (item.productId === productId ? { ...item, unitPrice: cleanPrice } : item));
}

export function cartToInvoiceItems(items: CartItem[]): InvoiceItem[] {
  return items.map((item) => ({
    productId: item.productId,
    name: item.name,
    unit: item.unit,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    lineTotal: computeLineTotal(item.quantity, item.unitPrice),
  }));
}
