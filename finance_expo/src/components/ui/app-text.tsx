import { cssInterop } from 'nativewind';
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { usePreferences } from '@/context/preferences-context';

function AppTextBase({ style, ...rest }: TextProps) {
  const { fontScale } = usePreferences();

  if (fontScale === 1) {
    return <RNText style={style} {...rest} />;
  }

  const flat = StyleSheet.flatten(style);
  if (!flat || typeof flat.fontSize !== 'number') {
    return <RNText style={style} {...rest} />;
  }

  return <RNText style={[style, { fontSize: Math.round(flat.fontSize * fontScale) }]} {...rest} />;
}

/**
 * Drop-in replacement for React Native's `Text` that scales every font size by the
 * user's Font Size preference. Register `className` support through NativeWind.
 */
export const AppText = cssInterop(AppTextBase, { className: 'style' });
