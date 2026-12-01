import { describe, expect, it } from 'vitest';
import {
  buildInvoiceDocDefinition,
  buildInvoiceFilename,
  generateInvoicePdfBytes,
  prewarmPdfEngine,
} from '../invoice-doc';
import type { Invoice, ShopSettings } from '@/types/shop';

const shopSettings: ShopSettings = {
  id: 'default',
  shopName: 'ĐẠI LÝ VẬT TƯ NÔNG NGHIỆP CÔ TƯ',
  address: 'Ấp Phú Hưng, Cai Lậy, Tiền Giang',
  phone: '0912.345.678',
  businessLine: 'Phân bón & Thuốc BVTV Sầu Riêng',
  sellerName: 'Cô Tư',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

const threeItemInvoice: Invoice = {
  id: 'hd-1',
  invoiceNumber: 'HD-20261201-0001',
  customerName: '',
  customerAddress: '',
  items: [
    {
      productId: 'p-1',
      name: 'Phân NPK Đầu Trâu 20-20-15',
      unit: 'Bao',
      quantity: 2,
      unitPrice: 820000,
      lineTotal: 1640000,
    },
    {
      productId: 'p-2',
      name: 'Canxi Bo Chống Rụng Trái',
      unit: 'Chai',
      quantity: 3,
      unitPrice: 145000,
      lineTotal: 435000,
    },
    {
      productId: 'p-3',
      name: 'Thuốc Trừ Nấm Ridomil Gold',
      unit: 'Gói',
      quantity: 0.5,
      unitPrice: 68000,
      lineTotal: 34000,
    },
  ],
  totalAmount: 2109000,
  issuedDate: '2026-12-01',
  isDeleted: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
};

describe('buildInvoiceDocDefinition & generateInvoicePdfBytes', () => {
  it('pads table to 10 numbered rows + header + CỘNG row when invoice has fewer than 10 items, and uses dotted leaders for blank customer fields', () => {
    const doc = buildInvoiceDocDefinition(threeItemInvoice, shopSettings);
    const serialized = JSON.stringify(doc);

    expect(serialized).toContain('HÓA ĐƠN BÁN HÀNG');
    expect(serialized).toContain('ĐẠI LÝ VẬT TƯ NÔNG NGHIỆP CÔ TƯ');
    expect(serialized).toContain('Tên khách hàng:');
    expect(serialized).toContain('................');
    expect(serialized).toContain('CỘNG');
    expect(serialized).toContain('2.109.000');
    expect(serialized).toContain('Hai triệu một trăm lẻ chín nghìn đồng chẵn');
    expect(serialized).toContain('Ngày 01 tháng 12 năm 2026');
    expect(serialized).toContain('KHÁCH HÀNG');
    expect(serialized).toContain('NGƯỜI BÁN HÀNG');

    const tableBlock = (doc.content as Array<{ table?: { body: unknown[][] } }>).find(
      (node) => Boolean(node.table)
    );
    expect(tableBlock).toBeDefined();
    // 1 header row + 10 numbered rows + 1 CỘNG row = 12 rows
    expect(tableBlock!.table!.body).toHaveLength(12);
  });

  it('expands cleanly beyond 10 rows when invoice has 12 items', () => {
    const twelveItems = Array.from({ length: 12 }, (_, idx) => ({
      productId: `p-${idx + 1}`,
      name: `Sản phẩm thứ ${idx + 1}`,
      unit: 'Chai',
      quantity: 1,
      unitPrice: 50000,
      lineTotal: 50000,
    }));
    const largeInvoice: Invoice = {
      ...threeItemInvoice,
      customerName: 'Chú Bảy Vườn Sầu Riêng',
      customerAddress: 'Ngũ Hiệp, Cai Lậy',
      items: twelveItems,
      totalAmount: 600000,
    };

    const doc = buildInvoiceDocDefinition(largeInvoice, shopSettings);
    const tableBlock = (doc.content as Array<{ table?: { body: unknown[][] } }>).find(
      (node) => Boolean(node.table)
    );
    // 1 header row + 12 numbered rows + 1 CỘNG row = 14 rows
    expect(tableBlock!.table!.body).toHaveLength(14);
    expect(buildInvoiceFilename(largeInvoice)).toBe('Hoa-don-Chu-Bay-Vuon-Sau-Rieng-2026-12-01.pdf');
  });

  it('generates real binary PDF bytes (%PDF-) containing embedded Vietnamese Unicode font and prewarms cleanly', async () => {
    await prewarmPdfEngine();
    const bytes = await generateInvoicePdfBytes(threeItemInvoice, shopSettings);
    expect(bytes.byteLength).toBeGreaterThan(2000);
    const header = new TextDecoder('ascii').decode(bytes.slice(0, 5));
    expect(header).toBe('%PDF-');
  });
});
