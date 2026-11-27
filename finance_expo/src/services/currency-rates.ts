import { CURRENCY_OPTIONS, isCurrencyCode } from '@/constants/currencies';
import { currencyRateAttemptStore, currencyRateCacheStore } from '@/services/secure-storage';
import type { CurrencyCode } from '@/types/finance';

const RATE_BASE = 'USD';
const PROVIDER_URLS = ['https://www.exchangerate-api.com', 'https://www.exchangerate-api.com/'];

type ExchangeRateResponse = {
  result: string;
  base_code: string;
  provider: string;
  time_last_update_utc: string;
  time_last_update_unix: number;
  time_next_update_utc: string;
  time_next_update_unix: number;
  rates: Record<string, number>;
};

export type CurrencyRateSnapshot = {
  baseCode: 'USD';
  provider: string;
  updatedAt: string;
  updatedAtUnix: number;
  nextUpdateAt: string;
  nextUpdateAtUnix: number;
  fetchedAt: number;
  rates: Partial<Record<CurrencyCode, number>>;
};

export const MINIMUM_REQUEST_INTERVAL_MS = 60 * 60 * 1000;

export async function fetchLatestRateTable(signal?: AbortSignal): Promise<CurrencyRateSnapshot> {
  const controller = new AbortController();
  let timedOut = false;
  const abortRequest = () => controller.abort();
  if (signal?.aborted) controller.abort();
  else signal?.addEventListener('abort', abortRequest, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 20_000);

  let response: Response;
  let payload: Partial<ExchangeRateResponse>;
  try {
    response = await fetch(`https://open.er-api.com/v6/latest/${RATE_BASE}`, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Exchange rate service returned ${response.status}.`);
    }
    payload = (await response.json()) as Partial<ExchangeRateResponse>;
  } catch (error) {
    if (timedOut) throw new Error('The exchange rate request timed out.');
    throw error;
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abortRequest);
  }

  if (signal?.aborted) throw new Error('The exchange rate request was cancelled.');
  if (
    payload.result !== 'success' ||
    payload.base_code !== RATE_BASE ||
    !payload.provider ||
    !PROVIDER_URLS.includes(payload.provider) ||
    !payload.rates ||
    typeof payload.time_last_update_unix !== 'number' ||
    !Number.isFinite(payload.time_last_update_unix) ||
    payload.time_last_update_unix <= 0 ||
    typeof payload.time_next_update_unix !== 'number' ||
    !Number.isFinite(payload.time_next_update_unix) ||
    payload.time_next_update_unix <= payload.time_last_update_unix ||
    !payload.time_last_update_utc ||
    !Number.isFinite(Date.parse(payload.time_last_update_utc)) ||
    !payload.time_next_update_utc ||
    !Number.isFinite(Date.parse(payload.time_next_update_utc))
  ) {
    throw new Error('The exchange rate service returned an invalid response.');
  }

  const rates: Partial<Record<CurrencyCode, number>> = {};
  for (const { code } of CURRENCY_OPTIONS) {
    const rate = payload.rates[code];
    if (Number.isFinite(rate) && rate > 0) rates[code] = rate;
  }

  if (!rates.USD) throw new Error('The exchange rate response is missing its USD base rate.');

  return {
    baseCode: RATE_BASE,
    provider: payload.provider,
    updatedAt: payload.time_last_update_utc,
    updatedAtUnix: payload.time_last_update_unix,
    nextUpdateAt: payload.time_next_update_utc,
    nextUpdateAtUnix: payload.time_next_update_unix,
    fetchedAt: Date.now(),
    rates,
  };
}

export function getCrossRate(snapshot: CurrencyRateSnapshot, base: CurrencyCode, target: CurrencyCode) {
  if (base === target) return 1;

  const baseRate = snapshot.rates[base];
  const targetRate = snapshot.rates[target];
  if (!Number.isFinite(baseRate) || !Number.isFinite(targetRate) || !baseRate || !targetRate) {
    throw new Error(`The current data source does not have a rate for ${base} to ${target}.`);
  }

  const rate = targetRate / baseRate;
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error(`The current data source returned an invalid rate for ${base} to ${target}.`);
  }
  return rate;
}

export async function loadCachedRateTable(): Promise<CurrencyRateSnapshot | null> {
  const raw = await currencyRateCacheStore.get();
  if (!raw) return null;

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new Error('The saved exchange-rate cache is unreadable.');
  }

  if (!isRateSnapshot(value)) {
    throw new Error('The saved exchange-rate cache is invalid.');
  }

  return value;
}

export async function saveCachedRateTable(snapshot: CurrencyRateSnapshot) {
  await currencyRateCacheStore.set(JSON.stringify(snapshot));
}

export async function loadLastRateAttempt(): Promise<number | null> {
  const raw = await currencyRateAttemptStore.get();
  if (raw === null) return null;

  const timestamp = Number(raw);
  if (!Number.isFinite(timestamp) || timestamp <= 0 || timestamp > Date.now() + 5 * 60 * 1000) {
    throw new Error('The saved exchange-rate check time is invalid.');
  }
  return timestamp;
}

export async function saveLastRateAttempt(timestamp: number) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) {
    throw new Error('A valid exchange-rate check time is required.');
  }
  await currencyRateAttemptStore.set(String(timestamp));
}

function isRateSnapshot(value: unknown): value is CurrencyRateSnapshot {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as Partial<CurrencyRateSnapshot>;
  if (
    snapshot.baseCode !== RATE_BASE ||
    typeof snapshot.provider !== 'string' ||
    !PROVIDER_URLS.includes(snapshot.provider) ||
    typeof snapshot.updatedAt !== 'string' ||
    !snapshot.updatedAt ||
    typeof snapshot.nextUpdateAt !== 'string' ||
    !snapshot.nextUpdateAt ||
    typeof snapshot.updatedAtUnix !== 'number' ||
    !Number.isFinite(snapshot.updatedAtUnix) ||
    snapshot.updatedAtUnix <= 0 ||
    typeof snapshot.nextUpdateAtUnix !== 'number' ||
    !Number.isFinite(snapshot.nextUpdateAtUnix) ||
    snapshot.nextUpdateAtUnix <= snapshot.updatedAtUnix ||
    !Number.isFinite(Date.parse(snapshot.updatedAt)) ||
    !Number.isFinite(Date.parse(snapshot.nextUpdateAt)) ||
    typeof snapshot.fetchedAt !== 'number' ||
    !Number.isFinite(snapshot.fetchedAt) ||
    snapshot.fetchedAt <= 0 ||
    snapshot.fetchedAt > Date.now() + 5 * 60 * 1000 ||
    !snapshot.rates ||
    typeof snapshot.rates !== 'object' ||
    Array.isArray(snapshot.rates)
  ) {
    return false;
  }

  return (
    typeof snapshot.rates.USD === 'number' &&
    Number.isFinite(snapshot.rates.USD) &&
    snapshot.rates.USD > 0 &&
    Object.entries(snapshot.rates).every(
      ([code, rate]) => isCurrencyCode(code) && typeof rate === 'number' && Number.isFinite(rate) && rate > 0,
    )
  );
}
