import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';

type SummaryCardProps = {
  label: string;
  value: string;
  tone?: 'income' | 'expense' | 'balance';
  icon: keyof typeof Ionicons.glyphMap;
};

const tones = {
  income: {
    wrap: 'bg-emerald-50 dark:bg-emerald-950/40',
    icon: '#059669',
    value: 'text-emerald-700 dark:text-emerald-400',
  },
  expense: {
    wrap: 'bg-red-50 dark:bg-red-950/40',
    icon: '#DC2626',
    value: 'text-red-700 dark:text-red-400',
  },
  balance: {
    wrap: '',
    icon: '',
    value: '',
  },
};

export function SummaryCard({ label, value, tone = 'balance', icon }: SummaryCardProps) {
  const { accent, accentFill, colorPalette, resolvedTheme } = usePreferences();
  const colors = tones[tone];
  return (
    <View
      style={tone === 'balance' ? { backgroundColor: resolvedTheme === 'dark' ? `${accentFill}30` : colorPalette.accentSoft } : undefined}
      className={`flex-1 gap-3 rounded-3xl p-4 ${colors.wrap}`}>
      <View className="h-9 w-9 items-center justify-center rounded-full bg-white/80 dark:bg-black/20">
        <Ionicons name={icon} size={18} color={tone === 'balance' ? accent : colors.icon} />
      </View>
      <Text className="text-sm text-slate-500 dark:text-zinc-400">{label}</Text>
      <Text style={tone === 'balance' ? { color: accent } : undefined} className={`text-lg font-semibold ${colors.value}`}>
        {value}
      </Text>
    </View>
  );
}
