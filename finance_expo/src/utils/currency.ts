import type { CurrencyCode } from '@/types/finance';

const SYMBOLS: Record<CurrencyCode, string> = {
  MMK: 'ကျပ်',
  USD: 'USD',
};

export function formatCurrency(amount: number, currency: CurrencyCode = 'MMK'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fractionDigits = currency === 'USD' ? 2 : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(safe);

  if (currency === 'USD') {
    const sign = safe < 0 ? '-' : '';
    return `${sign}$${formatted.replace('-', '')}`;
  }

  return `${formatted} ${SYMBOLS[currency]}`;
}

export function parseAmount(raw: string): number | null {
  const normalized = raw.replace(/,/g, '').trim();
  if (!normalized || !/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return null;
  }
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}
