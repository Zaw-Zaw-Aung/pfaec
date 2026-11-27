import { TextInput, View, type KeyboardTypeOptions, type TextInputProps } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';

type TextFieldProps = TextInputProps & {
  label: string;
  error?: string;
  keyboardType?: KeyboardTypeOptions;
};

export function TextField({ label, error, className, ...props }: TextFieldProps) {
  return (
    <View className="gap-2">
      <Text className="text-sm font-medium text-slate-600 dark:text-zinc-400">{label}</Text>
      <TextInput
        placeholderTextColor="#94A3B8"
        className={`min-h-[52px] rounded-2xl border bg-white px-4 text-base text-slate-900 dark:bg-zinc-900 dark:text-zinc-100 ${
          error ? 'border-red-500' : 'border-slate-200 dark:border-zinc-700'
        } ${className ?? ''}`}
        {...props}
      />
      {error ? <Text className="text-sm text-red-600">{error}</Text> : null}
    </View>
  );
}
