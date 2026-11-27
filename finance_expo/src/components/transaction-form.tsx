import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { categoriesFor } from '@/constants/categories';
import { usePreferences } from '@/context/preferences-context';
import { parseAmount } from '@/utils/currency';
import { toISODate } from '@/utils/dates';
import { Alert } from '@/services/app-alert';
import type { Transaction, TransactionType } from '@/types/finance';

type TransactionFormProps = {
  initial?: Partial<Transaction>;
  submitting?: boolean;
  submitLabel: string;
  onSubmit: (payload: {
    type: TransactionType;
    amount: number;
    category: string;
    date: string;
    note?: string;
  }) => Promise<void>;
};

export function TransactionForm({ initial, submitting, submitLabel, onSubmit }: TransactionFormProps) {
  const { accentFill } = usePreferences();
  const [type, setType] = useState<TransactionType>(initial?.type ?? 'expense');
  const [amount, setAmount] = useState(initial?.amount ? String(initial.amount) : '');
  const [category, setCategory] = useState(initial?.category ?? categoriesFor(initial?.type ?? 'expense')[0]);
  const [note, setNote] = useState(initial?.note ?? '');
  const [date, setDate] = useState(initial?.date ? new Date(`${initial.date}T00:00:00`) : new Date());
  const [showPicker, setShowPicker] = useState(false);
  const [errors, setErrors] = useState<{ amount?: string }>({});

  const categories = useMemo(() => categoriesFor(type), [type]);

  function selectType(next: TransactionType) {
    setType(next);
    const nextCategories = categoriesFor(next);
    if (!nextCategories.includes(category as (typeof nextCategories)[number])) {
      setCategory(nextCategories[0]);
    }
  }

  async function handleSubmit() {
    const parsed = parseAmount(amount);
    if (parsed == null) {
      setErrors({ amount: 'Enter a valid amount greater than 0.' });
      return;
    }
    setErrors({});
    try {
      await onSubmit({
        type,
        amount: parsed,
        category,
        date: toISODate(date),
        note: note.trim() || undefined,
      });
    } catch (error) {
      Alert.alert('Could not save', error instanceof Error ? error.message : 'Please try again.');
    }
  }

  return (
    <ScrollView
      className="flex-1 bg-slate-50 dark:bg-black"
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      contentContainerClassName="gap-5 p-5 pb-10">
      <View className="flex-row rounded-2xl bg-slate-200 p-1 dark:bg-zinc-800">
        {(['income', 'expense'] as const).map((item) => {
          const active = type === item;
          return (
            <Pressable
              key={item}
              onPress={() => selectType(item)}
              style={active ? { backgroundColor: accentFill } : undefined}
              className="flex-1 items-center rounded-xl py-3">
              <Text className={`font-semibold ${active ? 'text-white' : 'text-slate-500'}`}>
                {item === 'income' ? 'ငွေဝင် (Income)' : 'ငွေထွက် (Expense)'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <TextField
        label="Amount"
        value={amount}
        onChangeText={setAmount}
        keyboardType="decimal-pad"
        placeholder="150000"
        error={errors.amount}
      />

      <View className="gap-2">
        <Text className="text-sm font-medium text-slate-600 dark:text-zinc-400">Category</Text>
        <View className="flex-row flex-wrap gap-2">
          {categories.map((item) => {
            const active = category === item;
            return (
              <Pressable
                key={item}
                onPress={() => setCategory(item)}
                style={active ? { backgroundColor: accentFill } : undefined}
                className={`rounded-full px-3 py-2 ${active ? '' : 'bg-white dark:bg-zinc-900'}`}>
                <Text className={`text-sm ${active ? 'text-white' : 'text-slate-700 dark:text-zinc-200'}`}>{item}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View className="gap-2">
        <Text className="text-sm font-medium text-slate-600 dark:text-zinc-400">Date</Text>
        <Pressable
          onPress={() => setShowPicker(true)}
          className="min-h-[52px] flex-row items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 dark:border-zinc-700 dark:bg-zinc-900">
          <Text className="text-base text-slate-900 dark:text-zinc-100">{toISODate(date)}</Text>
          <Ionicons name="calendar-outline" size={18} color="#64748B" />
        </Pressable>
        {showPicker ? (
          <DateTimePicker
            value={date}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(_, selected) => {
              setShowPicker(Platform.OS === 'ios');
              if (selected) setDate(selected);
            }}
          />
        ) : null}
      </View>

      <TextField
        label="Note"
        value={note}
        onChangeText={setNote}
        placeholder="Optional description"
        multiline
        className="min-h-[88px] py-3"
      />

      <Button title={submitLabel} loading={submitting} onPress={() => void handleSubmit()} />
    </ScrollView>
  );
}
