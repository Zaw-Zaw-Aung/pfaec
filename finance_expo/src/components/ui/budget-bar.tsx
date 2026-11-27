import { View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { formatCurrency } from '@/utils/currency';
import type { CurrencyCode } from '@/types/finance';

type BudgetBarProps = {
  category: string;
  spent: number;
  limit: number;
  currency: CurrencyCode;
};

export function BudgetBar({ category, spent, limit, currency }: BudgetBarProps) {
  const ratio = limit > 0 ? spent / limit : 0;
  const percent = Math.round(ratio * 100);
  const tone = ratio > 1 ? 'bg-red-500' : ratio > 0.8 ? 'bg-amber-500' : 'bg-teal-600';
  const labelTone = ratio > 1 ? 'text-red-600' : ratio > 0.8 ? 'text-amber-600' : 'text-slate-500';
  const width = `${Math.min(ratio * 100, 100)}%`;

  return (
    <View className="gap-2 rounded-3xl bg-white p-4 dark:bg-zinc-900">
      <View className="flex-row items-center justify-between">
        <Text className="font-semibold text-slate-900 dark:text-zinc-50">{category}</Text>
        <Text className={`text-sm ${labelTone}`}>{limit > 0 ? `${percent}%` : 'No limit'}</Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
        <View className={`h-2 rounded-full ${tone}`} style={{ width }} />
      </View>
      <Text className="text-sm text-slate-500 dark:text-zinc-400">
        {formatCurrency(spent, currency)} / {limit > 0 ? formatCurrency(limit, currency) : '—'}
      </Text>
    </View>
  );
}
