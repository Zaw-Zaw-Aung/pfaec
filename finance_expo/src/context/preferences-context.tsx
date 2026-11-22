import { createContext, use, useCallback, useEffect, useMemo, type PropsWithChildren } from 'react';

import { currencyStore } from '@/services/secure-storage';
import type { CurrencyCode } from '@/types/finance';
import { useAuth } from '@/context/auth-context';

type PreferencesContextValue = {
  currency: CurrencyCode;
  setCurrency: (currency: CurrencyCode) => Promise<void>;
};

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

export function PreferencesProvider({ children }: PropsWithChildren) {
  const { user, setUser } = useAuth();
  const currency: CurrencyCode = user?.currency ?? 'MMK';

  useEffect(() => {
    void currencyStore.get().then((stored) => {
      if (stored === 'MMK' || stored === 'USD') {
        if (user && user.currency !== stored) {
          setUser({ ...user, currency: stored });
        }
      }
    });
  }, [setUser, user]);

  const setCurrency = useCallback(
    async (next: CurrencyCode) => {
      await currencyStore.set(next);
      if (user) setUser({ ...user, currency: next });
    },
    [setUser, user],
  );

  const value = useMemo(() => ({ currency, setCurrency }), [currency, setCurrency]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const value = use(PreferencesContext);
  if (!value) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return value;
}
