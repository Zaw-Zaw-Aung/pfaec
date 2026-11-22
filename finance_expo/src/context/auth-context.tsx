import { createContext, use, useCallback, useMemo, type PropsWithChildren } from 'react';

import { financeApi } from '@/services/api';
import { authModeStore, tokenStore } from '@/services/secure-storage';
import { useStorageState } from '@/hooks/use-storage-state';
import type { UserProfile } from '@/types/finance';

type AuthContextValue = {
  token: string | null;
  user: UserProfile | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: UserProfile | null) => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [[isLoading, token], setToken] = useStorageState('auth_token');
  const [[, userJson], setUserJson] = useStorageState('auth_user');

  const user = useMemo<UserProfile | null>(() => {
    if (!userJson) return null;
    try {
      return JSON.parse(userJson) as UserProfile;
    } catch {
      return null;
    }
  }, [userJson]);

  const persistSession = useCallback(
    async (nextToken: string, nextUser: UserProfile) => {
      await tokenStore.set(nextToken);
      setToken(nextToken);
      setUserJson(JSON.stringify(nextUser));
    },
    [setToken, setUserJson],
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await financeApi.login(email, password);
      await persistSession(result.token, result.user);
    },
    [persistSession],
  );

  const signUp = useCallback(
    async (email: string, password: string, name?: string) => {
      const result = await financeApi.register(email, password, name);
      await persistSession(result.token, result.user);
    },
    [persistSession],
  );

  const signOut = useCallback(async () => {
    await tokenStore.clear();
    await authModeStore.clear();
    setToken(null);
    setUserJson(null);
  }, [setToken, setUserJson]);

  const setUser = useCallback(
    (next: UserProfile | null) => {
      setUserJson(next ? JSON.stringify(next) : null);
    },
    [setUserJson],
  );

  const value = useMemo(
    () => ({ token, user, isLoading, signIn, signUp, signOut, setUser }),
    [token, user, isLoading, signIn, signUp, signOut, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = use(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return value;
}
