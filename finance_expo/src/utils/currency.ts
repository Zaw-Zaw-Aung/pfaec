import type { CurrencyCode } from '@/types/finance';
import { getCurrencyInfo } from '@/constants/currencies';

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

export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'MMK',
  options: { preserveSmallValues?: boolean } = {},
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fractionDigits = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).resolvedOptions().maximumFractionDigits ?? 2;
  const maximumFractionDigits =
    options.preserveSmallValues && Math.abs(safe) > 0 && Math.abs(safe) < 1
      ? Math.max(fractionDigits, Math.min(8, Math.ceil(-Math.log10(Math.abs(safe))) + fractionDigits))
      : fractionDigits;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits,
    useGrouping: formatPrefs.thousandsSeparator,
  }).format(Math.abs(safe));

  const symbol = getCurrencyInfo(currency).symbol;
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
