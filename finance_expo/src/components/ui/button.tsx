import { ActivityIndicator, Pressable } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';

type ButtonProps = {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
};

const variants = {
  primary: '',
  secondary: 'bg-slate-200 dark:bg-zinc-800',
  danger: 'bg-red-600',
  ghost: 'bg-transparent',
};

const labelVariants = {
  primary: 'text-white',
  secondary: 'text-slate-900 dark:text-zinc-100',
  danger: 'text-white',
  ghost: '',
};

export function Button({ title, onPress, loading, disabled, variant = 'primary' }: ButtonProps) {
  const { accent, accentFill } = usePreferences();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={variant === 'primary' ? { backgroundColor: accentFill } : undefined}
      className={`min-h-[52px] items-center justify-center rounded-2xl px-4 ${variants[variant]} ${disabled ? 'opacity-40' : 'active:opacity-70'}`}>
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' || variant === 'ghost' ? accent : '#fff'} />
      ) : (
        <Text
          style={variant === 'ghost' ? { color: accent } : undefined}
          className={`text-base font-semibold ${labelVariants[variant]}`}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}
