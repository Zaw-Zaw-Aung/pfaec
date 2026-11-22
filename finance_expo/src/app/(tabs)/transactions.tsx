import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, Text, View } from 'react-native';

import { EmptyState } from '@/components/ui/empty-state';
import { TransactionListItem } from '@/components/transaction-list-item';
import { ALL_CATEGORIES } from '@/constants/categories';
import { usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { currentMonthKey, monthBounds } from '@/utils/dates';
import { getErrorMessage } from '@/utils/errors';
import type { Transaction, TransactionType } from '@/types/finance';

const TYPES: Array<TransactionType | 'all'> = ['all', 'income', 'expense'];

export default function TransactionsScreen() {
  const { currency } = usePreferences();
  const [rows, setRows] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [type, setType] = useState<TransactionType | 'all'>('all');
  const [category, setCategory] = useState('all');
  const [month, setMonth] = useState(currentMonthKey());
  const [error, setError] = useState<string | null>(null);

  const range = useMemo(() => monthBounds(month), [month]);

  const load = useCallback(async () => {
    try {
      setError(null);
      const data = await financeApi.getTransactions({
        type,
        category: category === 'all' ? undefined : category,
        from: range.from,
        to: range.to,
      });
      setRows(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load transactions.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category, range.from, range.to, type]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function handleDelete(item: Transaction) {
    try {
      await financeApi.deleteTransaction(item.id);
      setRows((current) => current.filter((row) => row.id !== item.id));
    } catch (err) {
      Alert.alert('Delete failed', getErrorMessage(err));
    }
  }

  function shiftMonth(delta: number) {
    const [year, monthNumber] = month.split('-').map(Number);
    const next = new Date(year, monthNumber - 1 + delta, 1);
    setMonth(`${next.getFullYear()}-${`${next.getMonth() + 1}`.padStart(2, '0')}`);
  }

  return (
    <FlatList
      className="flex-1 bg-slate-50 dark:bg-black"
      contentInsetAdjustmentBehavior="automatic"
      data={rows}
      keyExtractor={(item) => item.id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void load();
          }}
        />
      }
      ItemSeparatorComponent={() => <View className="h-px bg-slate-100 dark:bg-zinc-800" />}
      ListHeaderComponent={
        <View className="gap-3 p-5">
          <View className="flex-row items-center justify-between">
            <Pressable onPress={() => shiftMonth(-1)} className="rounded-full bg-white px-3 py-2 dark:bg-zinc-900">
              <Text className="text-teal-700">Prev</Text>
            </Pressable>
            <Text className="font-semibold text-slate-900 dark:text-white">{month}</Text>
            <Pressable onPress={() => shiftMonth(1)} className="rounded-full bg-white px-3 py-2 dark:bg-zinc-900">
              <Text className="text-teal-700">Next</Text>
            </Pressable>
          </View>
          <View className="flex-row gap-2">
            {TYPES.map((item) => (
              <Pressable
                key={item}
                onPress={() => setType(item)}
                className={`rounded-full px-3 py-2 ${type === item ? 'bg-teal-700' : 'bg-white dark:bg-zinc-900'}`}>
                <Text className={`capitalize ${type === item ? 'text-white' : 'text-slate-600 dark:text-zinc-300'}`}>
                  {item === 'all' ? 'All' : item === 'income' ? 'ငွေဝင်' : 'ငွေထွက်'}
                </Text>
              </Pressable>
            ))}
          </View>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={['all', ...ALL_CATEGORIES]}
            keyExtractor={(item) => item}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => setCategory(item)}
                className={`mr-2 rounded-full px-3 py-2 ${category === item ? 'bg-slate-900 dark:bg-white' : 'bg-white dark:bg-zinc-900'}`}>
                <Text className={category === item ? 'text-white dark:text-zinc-900' : 'text-slate-600 dark:text-zinc-300'}>
                  {item === 'all' ? 'All categories' : item}
                </Text>
              </Pressable>
            )}
          />
          {error ? <Text className="text-sm text-red-600">{error}</Text> : null}
        </View>
      }
      renderItem={({ item }) => (
        <TransactionListItem
          item={item}
          currency={currency}
          onEdit={(row) => router.push(`/transaction/${row.id}`)}
          onDelete={(row) => void handleDelete(row)}
        />
      )}
      ListEmptyComponent={
        loading ? (
          <Text className="px-5 text-slate-500">Loading…</Text>
        ) : (
          <EmptyState
            icon="receipt-outline"
            title="No matching transactions"
            message="Try a different type, category, or month."
            actionLabel="Add transaction"
            onAction={() => router.push('/(tabs)/add')}
          />
        )
      }
    />
  );
}
