import { describe, expect, it } from 'vitest';
import {
  formatQuantity,
  formatVnd,
  matchesProductSearch,
  normalizeVietnameseSearch,
  readVietnameseMoney,
} from '../vietnamese';

describe('formatVnd & formatQuantity', () => {
  it('formats Vietnamese dong with dot thousands separators', () => {
    expect(formatVnd(0)).toBe('0');
    expect(formatVnd(185000)).toBe('185.000');
    expect(formatVnd(1250000)).toBe('1.250.000');
    expect(formatVnd(10500.4)).toBe('10.500');
  });

  it('formats integer and decimal quantities cleanly in Vietnamese comma style or clean digits', () => {
    expect(formatQuantity(5)).toBe('5');
    expect(formatQuantity(0.5)).toBe('0,5');
    expect(formatQuantity(2.25)).toBe('2,25');
  });
});

describe('readVietnameseMoney', () => {
  it('reads zero and round millions cleanly', () => {
    expect(readVietnameseMoney(0)).toBe('Không đồng');
    expect(readVietnameseMoney(1250000)).toBe('Một triệu hai trăm năm mươi nghìn đồng chẵn');
  });

  it('handles Vietnamese grammar rules for lẻ, mười lăm, mươi mốt, tư, and không trăm', () => {
    expect(readVietnameseMoney(105000)).toBe('Một trăm lẻ năm nghìn đồng chẵn');
    expect(readVietnameseMoney(215000)).toBe('Hai trăm mười lăm nghìn đồng chẵn');
    expect(readVietnameseMoney(221000)).toBe('Hai trăm hai mươi mốt nghìn đồng chẵn');
    expect(readVietnameseMoney(1000005000)).toBe('Một tỷ không trăm lẻ năm nghìn đồng chẵn');
  });
});

describe('normalizeVietnameseSearch & matchesProductSearch', () => {
  it('normalizes đ/Đ and stacked Vietnamese diacritics for accent-insensitive search', () => {
    expect(normalizeVietnameseSearch('Phân Đạm Phú Mỹ')).toBe('phan dam phu my');
    expect(normalizeVietnameseSearch('Thuốc đặc trị nấm Sầu Riêng')).toBe('thuoc dac tri nam sau rieng');
  });

  it('matches product names whether user types with or without Vietnamese accents', () => {
    const product = {
      name: 'Phân Đạm Đầu Trâu NPK 20-20-15',
      category: 'phan-bon' as const,
      unit: 'Bao',
    };
    expect(matchesProductSearch(product, 'dam dau trau')).toBe(true);
    expect(matchesProductSearch(product, 'Đầu Trâu')).toBe(true);
    expect(matchesProductSearch(product, 'bao')).toBe(true);
    expect(matchesProductSearch(product, 'ridomil')).toBe(false);
  });
});
