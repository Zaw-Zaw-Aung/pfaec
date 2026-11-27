import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CURRENCY_OPTIONS } from '../constants/currencies';
import { usePreferences } from '../context/preferences-context';
import type { CurrencyCode } from '../types/finance';
import {
  type CurrencyRateSnapshot,
  getCrossRate,
  loadCachedRateTable,
  loadLastRateAttempt,
  MINIMUM_REQUEST_INTERVAL_MS,
  fetchLatestRateTable,
  saveLastRateAttempt,
  saveCachedRateTable,
} from '../services/currency-rates';
import { formatCurrency } from '../utils/currency';
import { translateText } from '@/constants/translations';

type ComparisonColors = {
  background: string;
  card: string;
  surface: string;
  input: string;
  border: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  warning: string;
  warningSurface: string;
};

function CurrencySelect({
  label,
  value,
  onChange,
  colors,
}: {
  label: string;
  value: CurrencyCode;
  onChange: (currency: CurrencyCode) => void;
  colors: ComparisonColors;
}) {
  const { settings } = usePreferences();
  const [open, setOpen] = useState(false);
  const selected = CURRENCY_OPTIONS.find((item) => item.code === value);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen(true)}
        style={{
          backgroundColor: colors.input,
          borderColor: colors.border,
          borderRadius: 14,
          borderWidth: 1,
          flex: 1,
          minWidth: 0,
          padding: 11,
        }}
      >
        <Text style={{ color: colors.muted, fontSize: 12 }}>
          {translateText(label, settings.language)}
        </Text>
        <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 5 }}>
          <Text style={{ color: colors.text, fontSize: 15, fontWeight: '700' }}>
            {value} · {selected?.symbol}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.muted} />
        </View>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View
          style={{
            alignItems: 'center',
            backgroundColor: '#0009',
            flex: 1,
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <View
            style={{
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: 20,
              borderWidth: 1,
              maxHeight: '80%',
              overflow: 'hidden',
              width: '100%',
            }}
          >
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700', padding: 18 }}>
              {translateText('Select currency', settings.language)}
            </Text>
            <ScrollView>
              {CURRENCY_OPTIONS.map((item) => (
                <Pressable
                  key={item.code}
                  onPress={() => {
                    onChange(item.code);
                    setOpen(false);
                  }}
                  style={{
                    alignItems: 'center',
                    borderTopColor: colors.border,
                    borderTopWidth: 1,
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingHorizontal: 18,
                    paddingVertical: 13,
                  }}
                >
                  <Text style={{ color: colors.text, fontSize: 15 }}>
                    {item.code} · {item.name}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 14 }}>{item.symbol}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Pressable onPress={() => setOpen(false)} style={{ alignItems: 'center', padding: 14 }}>
              <Text style={{ color: colors.accent, fontWeight: '700' }}>
                {translateText('Cancel', settings.language)}
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}

function formatRefreshInterval(minutes: number) {
  if (minutes === 60) return 'Every hour';
  return `Every ${minutes / 60} hours`;
}

function formatExchangeRate(rate: number, thousandsSeparator: boolean) {
  return new Intl.NumberFormat('en-US', {
    maximumSignificantDigits: 8,
    useGrouping: thousandsSeparator,
  }).format(rate);
}

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The exchange-rate request failed.';
}

export default function CurrencyComparisonScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { settings, colorPalette, resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const colors: ComparisonColors = {
    background: isDark ? '#121212' : '#F2F2F4',
    card: isDark ? '#181818' : '#FFFFFF',
    surface: isDark ? '#27272A' : '#F4F4F5',
    input: isDark ? '#27272A' : '#FFFFFF',
    border: isDark ? '#3F3F46' : '#E4E4E7',
    text: isDark ? '#FAFAFA' : '#18181B',
    muted: isDark ? '#A1A1AA' : '#71717A',
    accent: isDark ? colorPalette.accentDark : colorPalette.accent,
    onAccent: isDark ? '#111827' : '#FFFFFF',
    warning: isDark ? '#FBBF24' : '#B45309',
    warningSurface: isDark ? '#422006' : '#FFFBEB',
  };
  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState<CurrencyCode>('USD');
  const [to, setTo] = useState<CurrencyCode>('MMK');
  const [snapshot, setSnapshot] = useState<CurrencyRateSnapshot | null>(null);
  const [previousSnapshot, setPreviousSnapshot] = useState<CurrencyRateSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cacheWarning, setCacheWarning] = useState<string | null>(null);
  const [providerLinkError, setProviderLinkError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [lastAttemptAt, setLastAttemptAt] = useState(0);
  const snapshotRef = useRef<CurrencyRateSnapshot | null>(null);
  const requestInFlight = useRef(false);
  const lastAttemptAtRef = useRef<number | null>(null);
  const hasLoadedLastAttemptRef = useRef(false);
  const refreshIntervalMs = settings.exchangeRateRefreshIntervalMinutes * 60_000;
  const refreshIntervalRef = useRef(refreshIntervalMs);
  useEffect(() => {
    refreshIntervalRef.current = refreshIntervalMs;
  }, [refreshIntervalMs]);

  const updateSnapshot = useCallback((next: CurrencyRateSnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
  }, []);

  const checkRates = useCallback(
    async (signal: AbortSignal) => {
      if (requestInFlight.current) return;
      requestInFlight.current = true;
      setLoading(!snapshotRef.current);

      let savedSnapshot = snapshotRef.current;
      let cacheReadError: string | null = null;
      if (!savedSnapshot || Date.now() - savedSnapshot.fetchedAt >= refreshIntervalRef.current) {
        try {
          const cached = await loadCachedRateTable();
          if (cached && (!savedSnapshot || cached.fetchedAt > savedSnapshot.fetchedAt)) {
            savedSnapshot = cached;
            updateSnapshot(cached);
          }
        } catch (cacheError) {
          cacheReadError = `Could not read the saved exchange rates: ${getErrorMessage(cacheError)}`;
        }
      }
      if (!hasLoadedLastAttemptRef.current) {
        try {
          lastAttemptAtRef.current = await loadLastRateAttempt();
          setLastAttemptAt(lastAttemptAtRef.current ?? 0);
        } catch (attemptReadError) {
          cacheReadError = [
            cacheReadError,
            `Could not read the last rate-check time: ${getErrorMessage(attemptReadError)}`,
          ]
            .filter(Boolean)
            .join(' ');
        } finally {
          hasLoadedLastAttemptRef.current = true;
        }
      }
      if (signal.aborted) {
        requestInFlight.current = false;
        return;
      }

      const minimumInterval = Math.max(refreshIntervalRef.current, MINIMUM_REQUEST_INTERVAL_MS);
      const lastRequestAt = Math.max(savedSnapshot?.fetchedAt ?? 0, lastAttemptAtRef.current ?? 0);
      if (lastRequestAt && Date.now() - lastRequestAt < minimumInterval) {
        setLoading(false);
        setRefreshing(false);
        if (!savedSnapshot) {
          setError('No successful rate data is saved. The next check will run after the configured interval.');
        }
        requestInFlight.current = false;
        return;
      }

      setRefreshing(Boolean(savedSnapshot));
      lastAttemptAtRef.current = Date.now();
      setLastAttemptAt(lastAttemptAtRef.current);
      let attemptWriteWarning: string | null = null;
      try {
        await saveLastRateAttempt(lastAttemptAtRef.current);
      } catch (attemptWriteError) {
        attemptWriteWarning = `Could not save the last rate-check time: ${getErrorMessage(attemptWriteError)}`;
      }

      try {
        const latest = await fetchLatestRateTable(signal);
        if (signal.aborted) return;
        setPreviousSnapshot(savedSnapshot);
        updateSnapshot(latest);
        setError(null);
        try {
          await saveCachedRateTable(latest);
          setCacheWarning(attemptWriteWarning);
        } catch (cacheError) {
          setCacheWarning(
            [
              attemptWriteWarning,
              `Rates were retrieved but could not be saved: ${getErrorMessage(cacheError)}`,
            ]
              .filter(Boolean)
              .join(' '),
          );
        }
      } catch (requestError) {
        if (!signal.aborted) {
          const requestMessage = getErrorMessage(requestError);
          setCacheWarning(attemptWriteWarning);
          setError(
            savedSnapshot
              ? requestMessage
              : [cacheReadError, attemptWriteWarning, requestMessage].filter(Boolean).join(' '),
          );
        }
      } finally {
        requestInFlight.current = false;
        if (!signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [updateSnapshot],
  );

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      const initialCheck = setTimeout(() => {
        setCurrentTime(Date.now());
        void checkRates(controller.signal);
      }, 0);
      const interval = setInterval(() => {
        setCurrentTime(Date.now());
        if (AppState.currentState === 'active') void checkRates(controller.signal);
      }, 60_000);
      const appStateSubscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          setCurrentTime(Date.now());
          void checkRates(controller.signal);
        }
      });

      return () => {
        clearTimeout(initialCheck);
        clearInterval(interval);
        appStateSubscription.remove();
        controller.abort();
      };
    }, [checkRates]),
  );

  const rateResult = useMemo(() => {
    if (!snapshot) return { rate: null, error: null };
    try {
      return { rate: getCrossRate(snapshot, from, to), error: null };
    } catch (rateError) {
      return { rate: null, error: getErrorMessage(rateError) };
    }
  }, [from, snapshot, to]);

  const previousRateResult = useMemo(() => {
    if (!previousSnapshot) return { rate: null, error: null };
    try {
      return { rate: getCrossRate(previousSnapshot, from, to), error: null };
    } catch (previousRateError) {
      return { rate: null, error: getErrorMessage(previousRateError) };
    }
  }, [from, previousSnapshot, to]);

  const normalizedAmount = amount.trim();
  const numericAmount = /^\d+(?:\.\d+)?$/.test(normalizedAmount) ? Number(normalizedAmount) : null;
  const validAmount = numericAmount !== null && Number.isFinite(numericAmount) && numericAmount > 0;
  const rawConverted = rateResult.rate !== null && validAmount ? numericAmount * rateResult.rate : null;
  const converted = rawConverted !== null && Number.isFinite(rawConverted) ? rawConverted : null;
  const rateChange =
    rateResult.rate !== null && previousRateResult.rate !== null
      ? rateResult.rate - previousRateResult.rate
      : null;
  const rawChangePercent =
    rateChange !== null && previousRateResult.rate !== null && previousRateResult.rate !== 0
      ? (rateChange / previousRateResult.rate) * 100
      : null;
  const changePercent =
    rawChangePercent !== null && Number.isFinite(rawChangePercent) ? rawChangePercent : null;
  const providerUpdateOverdue = Boolean(snapshot && currentTime >= snapshot.nextUpdateAtUnix * 1000);
  const failedRateCheck = Boolean(snapshot && lastAttemptAt > snapshot.fetchedAt);
  const rateStatus = error
    ? snapshot
      ? 'Unavailable — showing the last successful rate (stale)'
      : 'Unavailable'
    : snapshot
      ? failedRateCheck
        ? 'Stale — the latest rate check did not update data'
        : providerUpdateOverdue
        ? 'Stale — provider update is overdue'
        : 'Delayed — provider data updates once per day'
      : 'Loading latest available rates';

  const swapCurrencies = () => {
    setFrom(to);
    setTo(from);
  };

  const openProvider = async () => {
    try {
      await Linking.openURL('https://www.exchangerate-api.com');
    } catch (linkError) {
      setProviderLinkError(`Could not open the rate provider website: ${getErrorMessage(linkError)}`);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          alignItems: 'center',
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
          flexDirection: 'row',
          gap: 12,
          paddingBottom: 14,
          paddingHorizontal: 20,
          paddingTop: Math.max(insets.top, 12),
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={translateText('Go back', settings.language)}
          onPress={() => router.back()}
          style={{ padding: 4 }}
        >
          <Ionicons name="arrow-back" size={23} color={colors.text} />
        </Pressable>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>
          {translateText('Currency comparison', settings.language)}
        </Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 24) + 12 }}>
        <View
          style={{
            backgroundColor: colors.card,
            borderColor: colors.border,
            borderRadius: 22,
            borderWidth: 1,
            padding: 18,
            gap: 18,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.text, fontSize: 17, fontWeight: '700' }}>
                {translateText('Compare currencies', settings.language)}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 4 }}>
                {translateText('Using the latest available reference rates', settings.language)}
              </Text>
            </View>
            {refreshing ? <ActivityIndicator color={colors.accent} /> : null}
          </View>

          <View style={{ gap: 10 }}>
            <Text style={{ color: colors.muted, fontSize: 13 }}>
              {translateText('Amount', settings.language)}
            </Text>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="1.00"
              placeholderTextColor={colors.muted}
              style={{
                backgroundColor: colors.input,
                borderColor: colors.border,
                borderRadius: 14,
                borderWidth: 1,
                color: colors.text,
                fontSize: 20,
                paddingHorizontal: 14,
                paddingVertical: 13,
              }}
            />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <CurrencySelect label="From" value={from} onChange={setFrom} colors={colors} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={translateText('Swap currencies', settings.language)}
              onPress={swapCurrencies}
              style={{
                alignItems: 'center',
                backgroundColor: colors.accent,
                borderRadius: 24,
                height: 44,
                justifyContent: 'center',
                marginTop: 22,
                width: 44,
              }}
            >
              <Ionicons name="swap-horizontal" size={21} color={colors.onAccent} />
            </Pressable>
            <CurrencySelect label="To" value={to} onChange={setTo} colors={colors} />
          </View>

          {loading && !snapshot ? (
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 18 }}>
              <ActivityIndicator color={colors.accent} />
              <Text style={{ color: colors.muted }}>
                {translateText('Loading the latest available rates…', settings.language)}
              </Text>
            </View>
          ) : rateResult.rate !== null ? (
            <View
              style={{
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: 16,
                borderWidth: 1,
                padding: 16,
              }}
            >
              <Text style={{ color: colors.muted, fontSize: 13 }}>
                1 {from} = {formatExchangeRate(rateResult.rate, settings.thousandsSeparator)} {to}
              </Text>
              {converted !== null ? (
                <Text style={{ color: colors.text, fontSize: 25, fontWeight: '800', marginTop: 6 }}>
                  {formatCurrency(converted, to)} {to}
                </Text>
              ) : (
                <Text style={{ color: colors.warning, fontSize: 14, marginTop: 6 }}>
                  {translateText(
                    validAmount ? 'The converted amount is outside the supported range.' : 'Enter a valid amount to compare.',
                    settings.language,
                  )}
                </Text>
              )}
              <Text style={{ color: colors.muted, fontSize: 13, marginTop: 12 }}>
                {rateChange === null
                  ? previousRateResult.error
                    ? translateText('Rate change is unavailable for this currency pair.', settings.language)
                    : translateText('Rate change will appear after the next successful update.', settings.language)
                  : rateChange === 0
                    ? translateText('No change since the previous successful update.', settings.language)
                    : `${translateText(rateChange > 0 ? 'Increased' : 'Decreased', settings.language)} ${translateText(
                        'by',
                        settings.language,
                      )} ${formatExchangeRate(Math.abs(rateChange), settings.thousandsSeparator)} ${to}${changePercent === null ? '' : ` (${Math.abs(changePercent).toFixed(2)}%)`} ${translateText(
                        'since the previous successful update.',
                        settings.language,
                      )}`}
              </Text>
            </View>
          ) : snapshot && rateResult.error ? (
            <Text style={{ color: colors.warning, fontSize: 14 }}>{rateResult.error}</Text>
          ) : null}

          {error ? (
            <View
              style={{
                backgroundColor: colors.warningSurface,
                borderColor: colors.warning,
                borderRadius: 14,
                borderWidth: 1,
                padding: 13,
              }}
            >
              <Text style={{ color: colors.warning, fontSize: 14, fontWeight: '700' }}>
                {translateText(
                  snapshot ? 'Showing saved rates; they may be outdated.' : 'Exchange rates are unavailable.',
                  settings.language,
                )}
              </Text>
              <Text style={{ color: colors.text, fontSize: 13, marginTop: 5 }}>
                {translateText(error, settings.language)}
              </Text>
            </View>
          ) : null}
          {!error && (providerUpdateOverdue || failedRateCheck) ? (
            <View
              style={{
                backgroundColor: colors.warningSurface,
                borderColor: colors.warning,
                borderRadius: 14,
                borderWidth: 1,
                padding: 13,
              }}
            >
              <Text style={{ color: colors.warning, fontSize: 13 }}>
                {translateText(
                  failedRateCheck
                    ? 'The latest check did not return newer data; these saved rates may be stale.'
                    : 'The provider update is overdue; these rates may be stale.',
                  settings.language,
                )}
              </Text>
            </View>
          ) : null}

          {snapshot ? (
            <View style={{ borderTopColor: colors.border, borderTopWidth: 1, gap: 8, paddingTop: 14 }}>
              <Text style={{ color: error ? colors.warning : colors.accent, fontSize: 13, fontWeight: '700' }}>
                {translateText(rateStatus, settings.language)}
              </Text>
              <Text style={{ color: colors.text, fontSize: 13 }}>
                {translateText('Provider', settings.language)}:{' '}
                {snapshot.provider.includes('exchangerate-api.com') ? 'ExchangeRate-API Open Access' : snapshot.provider}
              </Text>
              <Text style={{ color: colors.text, fontSize: 13 }}>
                {translateText('Rate last updated', settings.language)}: {snapshot.updatedAt}
              </Text>
              <Text style={{ color: colors.text, fontSize: 13 }}>
                {translateText('Provider next update', settings.language)}: {snapshot.nextUpdateAt}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {translateText('Last check on this device', settings.language)}:{' '}
                {new Date(Math.max(lastAttemptAt, snapshot.fetchedAt)).toLocaleString()}
              </Text>
              <Pressable onPress={() => void openProvider()} accessibilityRole="link">
                <Text style={{ color: colors.accent, fontSize: 13, textDecorationLine: 'underline' }}>
                  {translateText('Rates provided by ExchangeRate-API', settings.language)}
                </Text>
              </Pressable>
              {providerLinkError ? (
                <Text style={{ color: colors.warning, fontSize: 12 }}>{providerLinkError}</Text>
              ) : null}
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {translateText(
                  'Market reference rates may differ from bank and exchange-counter rates. This provider does not report separate official, bank, or counter rates for MMK.',
                  settings.language,
                )}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {translateText('Automatic checks', settings.language)}:{' '}
                {translateText(formatRefreshInterval(settings.exchangeRateRefreshIntervalMinutes), settings.language)}
              </Text>
              {cacheWarning ? (
                <Text style={{ color: colors.warning, fontSize: 12 }}>{cacheWarning}</Text>
              ) : null}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}
