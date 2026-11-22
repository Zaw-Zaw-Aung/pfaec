import { Platform } from 'react-native';

import type { Budget, CurrencyCode, Transaction, UserProfile } from '@/types/finance';

const STORAGE_KEY = 'finance_local_db_v1';

export type LocalUser = UserProfile & { password: string };

export type LocalDb = {
  users: LocalUser[];
  transactions: Transaction[];
  budgets: Omit<Budget, 'spent'>[];
};

const emptyDb = (): LocalDb => ({ users: [], transactions: [], budgets: [] });

let cache: LocalDb | null = null;
type Listener = () => void;
const listeners = new Set<Listener>();

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeLocalDb(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function readRaw(): Promise<string | null> {
  if (Platform.OS === 'web' || typeof localStorage !== 'undefined') {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  }

  const FileSystem = await import('expo-file-system/legacy');
  const path = `${FileSystem.documentDirectory}${STORAGE_KEY}.json`;
  const info = await FileSystem.getInfoAsync(path);
  if (!info.exists) return null;
  return FileSystem.readAsStringAsync(path);
}

async function writeRaw(value: string): Promise<void> {
  if (Platform.OS === 'web' || typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, value);
      return;
    } catch (error) {
      console.error('Unable to persist local finance data', error);
      return;
    }
  }

  const FileSystem = await import('expo-file-system/legacy');
  const path = `${FileSystem.documentDirectory}${STORAGE_KEY}.json`;
  await FileSystem.writeAsStringAsync(path, value);
}

export async function getLocalDb(): Promise<LocalDb> {
  if (cache) return cache;
  try {
    const raw = await readRaw();
    cache = raw ? (JSON.parse(raw) as LocalDb) : emptyDb();
  } catch {
    cache = emptyDb();
  }
  return cache;
}

export async function saveLocalDb(next: LocalDb): Promise<LocalDb> {
  cache = next;
  await writeRaw(JSON.stringify(next));
  notify();
  return next;
}

export function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function defaultUser(email: string, name?: string, currency: CurrencyCode = 'MMK'): Omit<LocalUser, 'password'> {
  return {
    id: createId('usr'),
    email: email.trim().toLowerCase(),
    name: name?.trim() || email.split('@')[0],
    currency,
  };
}
