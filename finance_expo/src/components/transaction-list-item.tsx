import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, View } from 'react-native';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';
import { getCategoryIconName } from '@/constants/categories';
import { formatCurrency } from '@/utils/currency';
import { formatDisplayDate } from '@/utils/dates';
import { Alert } from '@/services/app-alert';
import type { CurrencyCode, Transaction } from '@/types/finance';

type TransactionListItemProps = {
  item: Transaction;
  currency: CurrencyCode;
  onEdit: (item: Transaction) => void;
  onDelete: (item: Transaction) => void;
};

export function TransactionListItem({ item, currency, onEdit, onDelete }: TransactionListItemProps) {
  const { resolvedTheme, triggerFeedback, accentFill } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const income = item.type === 'income';
  const iconName = getCategoryIconName(item.category);

  function confirmDelete() {
    Alert.alert('Delete transaction?', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(item) },
    ]);
  }

  return (
    <Swipeable
      overshootRight={false}
      renderRightActions={() => (
        <View className="flex-row">
          <Pressable
            onPress={() => {
              triggerFeedback('tap');
              onEdit(item);
            }}
            style={{ backgroundColor: accentFill }}
            className="w-20 items-center justify-center">
            <Ionicons name="create-outline" size={20} color="#fff" />
            <Text className="mt-1 text-xs text-white">Edit</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerFeedback('tap');
              confirmDelete();
            }}
            className="w-20 items-center justify-center bg-red-600">
            <Ionicons name="trash-outline" size={20} color="#fff" />
            <Text className="mt-1 text-xs text-white">Delete</Text>
          </Pressable>
        </View>
      )}>
      <Pressable
        onPress={() => onEdit(item)}
        className="flex-row items-center gap-3.5 bg-[#F2F2F4] dark:bg-[#121212] px-4 py-3.5 active:bg-zinc-200 dark:active:bg-zinc-900">
        <View
          className={`h-11 w-11 items-center justify-center rounded-full border border-zinc-300/80 dark:border-zinc-700/80 ${
            income ? 'bg-emerald-950/40' : 'bg-zinc-200/80 dark:bg-zinc-800/80'
          }`}>
          <MaterialCommunityIcons
            name={iconName}
            size={22}
            color={income ? '#10B981' : isDark ? '#E4E4E7' : '#52525B'}
          />
        </View>
        <View className="flex-1">
          <Text className="text-base font-semibold text-zinc-900 dark:text-white">{item.category}</Text>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">
            {formatDisplayDate(item.date)}
            {item.note ? ` · ${item.note}` : ''}
          </Text>
        </View>
        <Text
          className={`text-base font-bold ${
            income ? 'text-emerald-500' : 'text-red-500'
          }`}>
          {income ? '+' : '-'}
          {formatCurrency(item.amount, currency)}
        </Text>
      </Pressable>
    </Swipeable>
  );
}
