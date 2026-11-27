import { ActivityIndicator, Pressable } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
};

const variants = {
  primary: 'bg-teal-700 dark:bg-teal-500',
  secondary: 'bg-slate-200 dark:bg-zinc-800',
  danger: 'bg-red-600',
  ghost: 'bg-transparent',
};

const labelVariants = {
  primary: 'text-white',
  secondary: 'text-slate-900 dark:text-zinc-100',
  danger: 'text-white',
  ghost: 'text-teal-700 dark:text-teal-400',
};

export function Button({ title, onPress, loading, disabled, variant = 'primary' }: ButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      className={`min-h-[52px] items-center justify-center rounded-2xl px-4 ${variants[variant]} ${disabled ? 'opacity-40' : 'active:opacity-70'}`}>
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' || variant === 'ghost' ? '#0F766E' : '#fff'} />
      ) : (
        <Text className={`text-base font-semibold ${labelVariants[variant]}`}>{title}</Text>
      )}
    </Pressable>
  );
}
