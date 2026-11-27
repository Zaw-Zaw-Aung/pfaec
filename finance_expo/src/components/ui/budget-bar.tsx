import { View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';
import { formatCurrency } from '@/utils/currency';
import type { CurrencyCode } from '@/types/finance';

type BudgetBarProps = {
  category: string;
  spent: number;
  limit: number;
  currency: CurrencyCode;
};

export function BudgetBar({ category, spent, limit, currency }: BudgetBarProps) {
  const { accent, accentFill } = usePreferences();
  const ratio = limit > 0 ? spent / limit : 0;
  const percent = Math.round(ratio * 100);
  const statusColor = ratio > 1 ? '#EF4444' : ratio > 0.8 ? '#F59E0B' : accentFill;
  const labelColor = ratio > 1 ? '#DC2626' : ratio > 0.8 ? '#D97706' : accent;
  const width = `${Math.min(ratio * 100, 100)}%`;

  return (
    <View className="gap-2 rounded-3xl bg-white p-4 dark:bg-zinc-900">
      <View className="flex-row items-center justify-between">
        <Text className="font-semibold text-slate-900 dark:text-zinc-50">{category}</Text>
        <Text style={{ color: labelColor }} className="text-sm">{limit > 0 ? `${percent}%` : 'No limit'}</Text>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-zinc-800">
        <View style={{ width, backgroundColor: statusColor }} className="h-2 rounded-full" />
      </View>
      <Text className="text-sm text-slate-500 dark:text-zinc-400">
        {formatCurrency(spent, currency)} / {limit > 0 ? formatCurrency(limit, currency) : '—'}
      </Text>
    </View>
  );
}
