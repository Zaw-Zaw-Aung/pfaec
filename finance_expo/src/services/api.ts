import axios, { AxiosError, type AxiosRequestConfig } from 'axios';
import Constants from 'expo-constants';

import { isLocalToken, localApi } from '@/services/local-api';
import { authModeStore, tokenStore } from '@/services/secure-storage';
import { currentMonthKey } from '@/utils/dates';
import type {
  AuthResponse,
  Budget,
  MonthSummary,
  Transaction,
  TransactionFilters,
  TransactionType,
  UserProfile,
} from '@/types/finance';

function resolveBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  const hostUri = Constants.expoConfig?.hostUri ?? Constants.linkingUri;
  const host = hostUri?.replace(/^\w+:\/\//, '').split(':')[0];
  if (host && host !== 'localhost') {
    return `http://${host}:3000`;
  }
  return 'http://localhost:3000';
}

export const api = axios.create({
  baseURL: resolveBaseUrl(),
  timeout: 12_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use(async (config) => {
  const token = await tokenStore.get();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function isNetworkError(error: unknown) {
  return axios.isAxiosError(error) && !error.response;
}

async function withFallback<T>(remote: () => Promise<T>, local: () => Promise<T> | T): Promise<T> {
  const token = await tokenStore.get();
  const mode = await authModeStore.get();
  if (mode === 'local' || isLocalToken(token)) {
    return local();
  }

  try {
    return await remote();
  } catch (error) {
    if (isNetworkError(error) || (error as AxiosError).response?.status === 404) {
      return local();
    }
    throw error;
  }
}

function unwrap<T>(payload: T | { data: T } | { user: T } | { transaction: T } | { transactions: T }): T {
  if (payload && typeof payload === 'object') {
    if ('data' in payload && payload.data) return payload.data as T;
    if ('transactions' in payload) return payload.transactions as T;
    if ('transaction' in payload) return payload.transaction as T;
    if ('user' in payload && !('token' in payload)) return payload.user as T;
  }
  return payload as T;
}

export const financeApi = {
  async login(email: string, password: string): Promise<AuthResponse> {
    try {
      const { data } = await api.post<AuthResponse>('/api/auth/login', { email, password });
      const result = data.token ? data : unwrap<AuthResponse>(data);
      await authModeStore.set('remote');
      return result;
    } catch (error) {
      if (!isNetworkError(error) && axios.isAxiosError(error) && error.response?.status && error.response.status < 500) {
        throw error;
      }
      const result = localApi.login({ email, password });
      await authModeStore.set('local');
      return result;
    }
  },

  async register(email: string, password: string, name?: string): Promise<AuthResponse> {
    try {
      const { data } = await api.post<AuthResponse>('/api/auth/register', { email, password, name });
      const result = data.token ? data : unwrap<AuthResponse>(data);
      await authModeStore.set('remote');
      return result;
    } catch (error) {
      if (!isNetworkError(error) && axios.isAxiosError(error) && error.response?.status && error.response.status < 500) {
        throw error;
      }
      const result = localApi.register({ email, password, name });
      await authModeStore.set('local');
      return result;
    }
  },

  async me(): Promise<UserProfile> {
    const token = await tokenStore.get();
    return withFallback(
      async () => unwrap<UserProfile>((await api.get('/api/auth/me')).data),
      () => localApi.me(token),
    );
  },

  async updateProfile(
    patch: Partial<Pick<UserProfile, 'currency' | 'name' | 'gender' | 'avatarUri'>>,
  ): Promise<UserProfile> {
    const token = await tokenStore.get();
    const { avatarUri: _avatarUri, ...remotePatch } = patch;
    return withFallback(
      async () => unwrap<UserProfile>((await api.patch('/api/users/me', remotePatch)).data),
      () => localApi.updateProfile(token, patch),
    );
  },

  async getTransactions(filters: TransactionFilters = {}): Promise<Transaction[]> {
    const token = await tokenStore.get();
    return withFallback(
      async () => {
        const { data } = await api.get('/api/transactions', { params: filters } satisfies AxiosRequestConfig);
        return unwrap<Transaction[]>(data);
      },
      () => localApi.listTransactions(token, filters),
    );
  },

  async createTransaction(payload: {
    type: TransactionType;
    amount: number;
    category: string;
    date: string;
    note?: string;
  }): Promise<Transaction> {
    const token = await tokenStore.get();
    return withFallback(
      async () => unwrap<Transaction>((await api.post('/api/transactions', payload)).data),
      () => localApi.createTransaction(token, payload),
    );
  },

  async updateTransaction(
    id: string,
    payload: Partial<{
      type: TransactionType;
      amount: number;
      category: string;
      date: string;
      note: string | null;
    }>,
  ): Promise<Transaction> {
    const token = await tokenStore.get();
    return withFallback(
      async () => unwrap<Transaction>((await api.patch(`/api/transactions/${id}`, payload)).data),
      () => localApi.updateTransaction(token, id, payload),
    );
  },

  async deleteTransaction(id: string): Promise<void> {
    const token = await tokenStore.get();
    await withFallback(
      async () => {
        await api.delete(`/api/transactions/${id}`);
      },
      () => localApi.deleteTransaction(token, id),
    );
  },

  async clearAllData(): Promise<void> {
    const token = await tokenStore.get();
    await withFallback(
      async () => {
        await api.delete('/api/data');
      },
      () => localApi.clearAllData(token),
    );
  },

  async getSummary(month = currentMonthKey()): Promise<MonthSummary> {
    const token = await tokenStore.get();
    return withFallback(
      async () => unwrap<MonthSummary>((await api.get('/api/dashboard/summary', { params: { month } })).data),
      () => localApi.summary(token, month),
    );
  },

  async getBudgets(month = currentMonthKey()): Promise<Budget[]> {
    const token = await tokenStore.get();
    return withFallback(
      async () => unwrap<Budget[]>((await api.get('/api/budgets', { params: { month } })).data),
      () => localApi.listBudgets(token, month),
    );
  },

  async upsertBudget(payload: { category: string; monthlyLimit: number; month?: string }): Promise<Budget> {
    const token = await tokenStore.get();
    return withFallback(
      async () => unwrap<Budget>((await api.post('/api/budgets', payload)).data),
      () => localApi.upsertBudget(token, payload),
    );
  },
};
