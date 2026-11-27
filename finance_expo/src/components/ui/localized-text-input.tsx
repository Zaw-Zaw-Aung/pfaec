import { TextInput, type TextInputProps } from 'react-native';

import { usePreferences } from '@/context/preferences-context';
import { translateText } from '@/constants/translations';

export function LocalizedTextInput({ placeholder, accessibilityLabel, ...props }: TextInputProps) {
  const { settings } = usePreferences();

  return (
    <TextInput
      {...props}
      placeholder={placeholder ? translateText(placeholder, settings.language) : undefined}
      accessibilityLabel={accessibilityLabel ? translateText(accessibilityLabel, settings.language) : undefined}
    />
  );
}
