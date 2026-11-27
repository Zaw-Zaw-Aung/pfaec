import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText as Text } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';

type EmptyStateProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function EmptyState({ icon = 'wallet-outline', title, message, actionLabel, onAction }: EmptyStateProps) {
  return (
    <View className="items-center gap-3 px-8 py-16">
      <View className="h-16 w-16 items-center justify-center rounded-full bg-slate-100 dark:bg-zinc-800">
        <Ionicons name={icon} size={28} color="#64748B" />
      </View>
      <Text className="text-center text-lg font-semibold text-slate-900 dark:text-zinc-50">{title}</Text>
      <Text className="text-center text-sm leading-5 text-slate-500 dark:text-zinc-400">{message}</Text>
      {actionLabel && onAction ? (
        <View className="mt-2 w-full max-w-xs">
          <Button title={actionLabel} onPress={onAction} />
        </View>
      ) : null}
    </View>
  );
}
