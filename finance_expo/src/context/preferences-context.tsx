import { createContext, use, useCallback, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'nativewind';

import { appSettingsStore, currencyStore } from '@/services/secure-storage';
import { triggerFeedback as playFeedback, type FeedbackKind } from '@/services/feedback';
import { setCurrencyFormatPrefs } from '@/utils/currency';
import type { CurrencyCode } from '@/types/finance';
import { useAuth } from '@/context/auth-context';
import { COLOR_THEMES, type ColorPalette, type ColorThemeId } from '@/constants/palettes';
import { isCurrencyCode } from '@/constants/currencies';

export type AppTheme = 'System' | 'Light' | 'Dark' | ColorThemeId;
export type FontSize = 'Small' | 'Default' | 'Large';
export const APP_LANGUAGES = [
  'English',
  'Burmese',
  'Thai',
  'Simplified Chinese',
  'Japanese',
  'Korean',
  'Spanish',
  'French',
  'Hindi',
  'Arabic',
] as const;
export type AppLanguage = (typeof APP_LANGUAGES)[number];
export type ExchangeRateRefreshInterval = 60 | 360 | 720 | 1440;

type PreferencesContextValue = {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  resetSettings: () => Promise<void>;
  fontScale: number;
  resolvedTheme: 'light' | 'dark';
  colorPalette: ColorPalette;
  accent: string;
  accentFill: string;
  triggerFeedback: (kind?: FeedbackKind) => void;
};

export type AppSettings = {
  reminders: boolean;
  reminderTime: string;
  theme: AppTheme;
  fontSize: FontSize;
  homeLayout: 'Summary first' | 'Transactions first';
  notificationShortcut: boolean;
  soundEffects: boolean;
  thousandsSeparator: boolean;
  numberDisplay: 'Symbol first' | 'Symbol after';
  calendarStart: 'Monday' | 'Sunday';
  appIcon: 'Default';
  widgets: boolean;
  automaticBackup: boolean;
  language: AppLanguage;
  exchangeRateRefreshIntervalMinutes: ExchangeRateRefreshInterval;
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  reminders: false,
  reminderTime: '20:00',
  theme: 'System',
  fontSize: 'Default',
  homeLayout: 'Summary first',
  notificationShortcut: true,
  soundEffects: true,
  thousandsSeparator: true,
  numberDisplay: 'Symbol first',
  calendarStart: 'Monday',
  appIcon: 'Default',
  widgets: false,
  automaticBackup: false,
  language: 'English',
  exchangeRateRefreshIntervalMinutes: 60,
};

export const FONT_SCALES: Record<FontSize, number> = {
  Small: 0.9,
  Default: 1,
  Large: 1.15,
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: PropsWithChildren) {
  const { user, setUser } = useAuth();
  const currency: CurrencyCode = user?.currency ?? 'MMK';
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const { colorScheme, setColorScheme } = useColorScheme();

  useEffect(() => {
    void currencyStore.get().then((stored) => {
      if (stored && isCurrencyCode(stored)) {
        if (user && user.currency !== stored) {
          setUser({ ...user, currency: stored });
        }
      }
    });
  }, [setUser, user]);

  useEffect(() => {
    void appSettingsStore.get().then((stored) => {
      if (!stored) return;
      try {
        const parsed = JSON.parse(stored) as Partial<AppSettings>;
        const savedInterval = parsed.exchangeRateRefreshIntervalMinutes;
        const exchangeRateRefreshIntervalMinutes =
          savedInterval === 60 || savedInterval === 360 || savedInterval === 720 || savedInterval === 1440
            ? savedInterval
            : DEFAULT_APP_SETTINGS.exchangeRateRefreshIntervalMinutes;
        setSettings({
          ...DEFAULT_APP_SETTINGS,
          ...parsed,
          exchangeRateRefreshIntervalMinutes,
        });
      } catch {
        // Keep defaults when an older or malformed setting value is found.
      }
    });
  }, []);

  // Drive NativeWind's color scheme from the user's Theme preference.
  useEffect(() => {
    setColorScheme(settings.theme === 'System' ? 'system' : settings.theme === 'Dark' ? 'dark' : 'light');
  }, [setColorScheme, settings.theme]);

  // Keep the currency formatter aligned with the number display preferences.
  useEffect(() => {
    setCurrencyFormatPrefs({
      thousandsSeparator: settings.thousandsSeparator,
      numberDisplay: settings.numberDisplay,
    });
  }, [settings.numberDisplay, settings.thousandsSeparator]);

  const setCurrency = useCallback(
    async (next: CurrencyCode) => {
      await currencyStore.set(next);
      if (user) setUser({ ...user, currency: next });
    },
    [setUser, user],
  );

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((current) => {
      const next = { ...current, ...patch };
      void appSettingsStore.set(JSON.stringify(next));
      return next;
    });
  }, []);

  const resetSettings = useCallback(async () => {
    setSettings(DEFAULT_APP_SETTINGS);
    await appSettingsStore.set(JSON.stringify(DEFAULT_APP_SETTINGS));
  }, []);

  const triggerFeedback = useCallback(
    (kind: FeedbackKind = 'tap') => {
      if (!settings.soundEffects) return;
      playFeedback(kind);
    },
    [settings.soundEffects],
  );

  const fontScale = FONT_SCALES[settings.fontSize];
  const resolvedTheme: 'light' | 'dark' =
    colorScheme ?? (settings.theme === 'Light' ? 'light' : 'dark');
  const colorTheme: ColorThemeId = settings.theme in COLOR_THEMES ? (settings.theme as ColorThemeId) : 'Ocean';
  const colorPalette = COLOR_THEMES[colorTheme];
  const accent = resolvedTheme === 'dark' ? colorPalette.accentDark : colorPalette.accent;
  const accentFill = colorPalette.accent;

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      settings,
      updateSettings,
      resetSettings,
      fontScale,
      resolvedTheme,
      colorPalette,
      accent,
      accentFill,
      triggerFeedback,
    }),
    [currency, setCurrency, settings, updateSettings, resetSettings, fontScale, resolvedTheme, colorPalette, accent, accentFill, triggerFeedback],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = use(PreferencesContext);
  if (!value) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return value;
}
