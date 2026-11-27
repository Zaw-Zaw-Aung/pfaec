import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { TransactionForm } from '@/components/transaction-form';
import { financeApi } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';
import { Alert } from '@/services/app-alert';
import type { Transaction } from '@/types/finance';
import { usePreferences } from '@/context/preferences-context';

export default function EditTransactionScreen() {
  const { accentFill } = usePreferences();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [transaction, setTransaction] = useState<Transaction | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const rows = await financeApi.getTransactions();
        const match = rows.find((item) => item.id === id);
        if (!cancelled) setTransaction(match ?? null);
      } catch (error) {
        Alert.alert('Could not load transaction', getErrorMessage(error));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-black">
        <ActivityIndicator color={accentFill} />
      </View>
    );
  }

  if (!transaction) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 dark:bg-black">
        <Text className="text-slate-500">Transaction not found.</Text>
      </View>
    );
  }

  return (
    <TransactionForm
      initial={transaction}
      submitLabel="Update transaction"
      submitting={submitting}
      onSubmit={async (payload) => {
        if (!id || submitting) return;
        setSubmitting(true);
        try {
          await financeApi.updateTransaction(id, payload);
          Alert.alert('Updated', 'Transaction saved.');
          if (router.canGoBack()) router.back();
          else router.replace('/(tabs)/transactions');
        } catch (error) {
          Alert.alert('Could not update', getErrorMessage(error));
        } finally {
          setSubmitting(false);
        }
      }}
    />
  );
}
