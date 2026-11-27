import { cssInterop } from 'nativewind';
import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { translateText } from '@/constants/translations';
import { usePreferences } from '@/context/preferences-context';

function AppTextBase({ accessibilityLabel, children, style, ...rest }: TextProps) {
  const { fontScale, settings } = usePreferences();
  const localizedChildren = typeof children === 'string'
    ? translateText(children, settings.language)
    : children;
  const localizedAccessibilityLabel = typeof accessibilityLabel === 'string'
    ? translateText(accessibilityLabel, settings.language)
    : accessibilityLabel;

  if (fontScale === 1) {
    return <RNText accessibilityLabel={localizedAccessibilityLabel} style={style} {...rest}>{localizedChildren}</RNText>;
  }

  const flat = StyleSheet.flatten(style);
  if (!flat || typeof flat.fontSize !== 'number') {
    return <RNText accessibilityLabel={localizedAccessibilityLabel} style={style} {...rest}>{localizedChildren}</RNText>;
  }

  return (
    <RNText accessibilityLabel={localizedAccessibilityLabel} style={[style, { fontSize: Math.round(flat.fontSize * fontScale) }]} {...rest}>
      {localizedChildren}
    </RNText>
  );
}

/**
 * Drop-in replacement for React Native's `Text` that scales every font size by the
 * user's Font Size preference. Register `className` support through NativeWind.
 */
export const AppText = cssInterop(AppTextBase, { className: 'style' });
