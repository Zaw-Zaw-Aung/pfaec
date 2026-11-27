import type { CurrencyCode } from '@/types/finance';

const SYMBOLS: Record<CurrencyCode, string> = {
  MMK: 'ကျပ်',
  USD: '$',
};

type CurrencyFormatPrefs = {
  thousandsSeparator: boolean;
  numberDisplay: 'Symbol first' | 'Symbol after';
};

let formatPrefs: CurrencyFormatPrefs = {
  thousandsSeparator: true,
  numberDisplay: 'Symbol first',
};

/** Keeps the currency formatter in sync with the user's display preferences. */
export function setCurrencyFormatPrefs(next: Partial<CurrencyFormatPrefs>) {
  formatPrefs = { ...formatPrefs, ...next };
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'MMK'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fractionDigits = currency === 'USD' ? 2 : 0;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    useGrouping: formatPrefs.thousandsSeparator,
  }).format(Math.abs(safe));

  const symbol = SYMBOLS[currency];
  const body =
    formatPrefs.numberDisplay === 'Symbol after' ? `${formatted} ${symbol}` : `${symbol}${formatted}`;

  return safe < 0 ? `-${body}` : body;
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
