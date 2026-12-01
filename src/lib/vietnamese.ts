import { CATEGORY_LABELS, type Product } from '@/types/shop';

const DIGITS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'] as const;
const SCALE_UNITS = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'] as const;

export function formatVnd(amount: number): string {
  if (!Number.isFinite(amount)) return '0';
  const rounded = Math.round(amount);
  const sign = rounded < 0 ? '-' : '';
  const digits = Math.abs(rounded).toString();
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function parseVndInput(raw: string): number {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) return 0;
  const parsed = Number.parseInt(cleaned, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatQuantity(qty: number): string {
  if (!Number.isFinite(qty)) return '0';
  const rounded = Math.round(qty * 1000) / 1000;
  if (Number.isInteger(rounded)) {
    return rounded.toString();
  }
  return rounded.toString().replace('.', ',');
}

export function parseQuantityInput(raw: string): number {
  const normalized = raw.trim().replace(',', '.').replace(/[^0-9.]/g, '');
  if (!normalized) return 0;
  const val = Number.parseFloat(normalized);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.round(val * 1000) / 1000;
}

function readThreeDigits(n: number, showZeroHundred: boolean): string {
  const hundreds = Math.floor(n / 100);
  const tens = Math.floor((n % 100) / 10);
  const ones = n % 10;
  const parts: string[] = [];

  if (hundreds > 0 || showZeroHundred) {
    parts.push(`${DIGITS[hundreds]} trăm`);
  }

  if (tens > 1) {
    parts.push(`${DIGITS[tens]} mươi`);
    if (ones === 1) {
      parts.push('mốt');
    } else if (ones === 4) {
      parts.push('tư');
    } else if (ones === 5) {
      parts.push('lăm');
    } else if (ones > 0) {
      parts.push(DIGITS[ones]);
    }
  } else if (tens === 1) {
    parts.push('mười');
    if (ones === 5) {
      parts.push('lăm');
    } else if (ones > 0) {
      parts.push(DIGITS[ones]);
    }
  } else if (ones > 0) {
    if (hundreds > 0 || showZeroHundred) {
      parts.push('lẻ');
    }
    parts.push(DIGITS[ones]);
  }

  return parts.join(' ');
}

export function readVietnameseMoney(amount: number): string {
  if (!Number.isFinite(amount) || Math.round(amount) <= 0) {
    return 'Không đồng';
  }

  let remaining = Math.round(amount);
  const groups: number[] = [];
  while (remaining > 0) {
    groups.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const highestIndex = groups.length - 1;
  const segments: string[] = [];

  for (let i = highestIndex; i >= 0; i--) {
    const groupValue = groups[i];
    if (groupValue === 0) continue;

    const showZeroHundred = i < highestIndex;
    const words = readThreeDigits(groupValue, showZeroHundred);
    const unit = SCALE_UNITS[i] ?? '';
    segments.push(unit ? `${words} ${unit}` : words);
  }

  const joined = segments.join(' ').trim();
  const capitalized = joined.charAt(0).toUpperCase() + joined.slice(1);
  const suffix = Math.round(amount) % 100 === 0 ? 'đồng chẵn' : 'đồng';
  return `${capitalized} ${suffix}`;
}

export function normalizeVietnameseSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function matchesProductSearch(
  product: Pick<Product, 'name' | 'category' | 'unit'>,
  query: string
): boolean {
  const normalizedQuery = normalizeVietnameseSearch(query);
  if (!normalizedQuery) return true;

  const haystack = normalizeVietnameseSearch(
    `${product.name} ${product.unit} ${CATEGORY_LABELS[product.category] ?? ''}`
  );

  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return tokens.every((token) => haystack.includes(token));
}
