import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'auth_token';
const AUTH_MODE_KEY = 'auth_mode';
const CURRENCY_KEY = 'pref_currency';
const APP_SETTINGS_KEY = 'app_settings';

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
  return SecureStore.getItemAsync(key);
}

async function setItem(key: string, value: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      if (value == null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch (error) {
      console.error('Local storage is unavailable:', error);
    }
    return;
  }

  if (value == null) {
    await SecureStore.deleteItemAsync(key);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

export const tokenStore = {
  get: () => getItem(TOKEN_KEY),
  set: (token: string) => setItem(TOKEN_KEY, token),
  clear: () => setItem(TOKEN_KEY, null),
};

export const authModeStore = {
  get: () => getItem(AUTH_MODE_KEY) as Promise<'remote' | 'local' | null>,
  set: (mode: 'remote' | 'local') => setItem(AUTH_MODE_KEY, mode),
  clear: () => setItem(AUTH_MODE_KEY, null),
};

export const currencyStore = {
  get: () => getItem(CURRENCY_KEY),
  set: (currency: string) => setItem(CURRENCY_KEY, currency),
};

export const appSettingsStore = {
  get: () => getItem(APP_SETTINGS_KEY),
  set: (settings: string) => setItem(APP_SETTINGS_KEY, settings),
};
