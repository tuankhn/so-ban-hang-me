import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Sổ Bán Hàng Của Mẹ',
    short_name: 'Sổ Bán Hàng',
    description: 'Tính tiền phân thuốc sầu riêng & xuất PDF Hóa đơn bán hàng nhanh trên iPhone',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF8F4',
    theme_color: '#14532D',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
