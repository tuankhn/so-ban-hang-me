import type { Product, ShopSettings } from '@/types/shop';

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  id: 'default',
  shopName: 'CỬA HÀNG VẬT TƯ NÔNG NGHIỆP CỦA MẸ',
  address: '',
  phone: '',
  businessLine: 'Chuyên phân bón, thuốc dưỡng sầu riêng & hàng tiêu dùng',
  sellerName: '',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

function makeBottleSvgDataUrl(bgHex: string, accentHex: string, shortCode: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240">
    <rect width="240" height="240" rx="28" fill="${bgHex}"/>
    <rect x="74" y="42" width="92" height="156" rx="18" fill="#FFFFFF" stroke="${accentHex}" stroke-width="5"/>
    <rect x="96" y="24" width="48" height="22" rx="6" fill="${accentHex}"/>
    <rect x="84" y="88" width="72" height="58" rx="8" fill="${accentHex}" opacity="0.14"/>
    <text x="120" y="125" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="22" fill="${accentHex}">${shortCode}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function createStarterProducts(nowIso: string): Product[] {
  return [
    {
      id: 'seed-npk-20-20-15',
      name: 'Phân NPK Đầu Trâu 20-20-15 (Bao 50kg)',
      price: 820000,
      unit: 'Bao',
      category: 'phan-bon',
      imageDataUrl: makeBottleSvgDataUrl('#EEF5EE', '#14532D', 'NPK'),
      note: 'Bón thúc nuôi trái sầu riêng',
      isDeleted: false,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-canxi-bo',
      name: 'Canxi Bo Chống Rụng Trái Sầu Riêng (500ml)',
      price: 145000,
      unit: 'Chai',
      category: 'thuoc-sau-rieng',
      imageDataUrl: makeBottleSvgDataUrl('#FEF7EC', '#B45309', 'CaBo'),
      note: 'Dưỡng bông, cứng cuống trái non',
      isDeleted: false,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-ridomil-gold',
      name: 'Thuốc Trừ Nấm Ridomil Gold 68WG (100g)',
      price: 68000,
      unit: 'Gói',
      category: 'thuoc-sau-rieng',
      imageDataUrl: makeBottleSvgDataUrl('#F2F4F8', '#1E3A5F', '68WG'),
      note: 'Trị xì mủ thân, thối rễ sầu riêng',
      isDeleted: false,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'seed-kali-trang',
      name: 'Phân Kali Trắng Sunfat Lên Cơm Đẹp (Bao 25kg)',
      price: 650000,
      unit: 'Bao',
      category: 'phan-bon',
      imageDataUrl: makeBottleSvgDataUrl('#EEF5EE', '#166534', 'K2SO4'),
      note: 'Giúp sầu riêng vàng cơm, ngọt múi',
      isDeleted: false,
      deletedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
