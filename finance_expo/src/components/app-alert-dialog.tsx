import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';
import {
  dismissAppAlert,
  registerAppAlertPresenter,
  type AppAlertButton,
  type AppAlertRequest,
  type AppAlertVariant,
} from '@/services/app-alert';

const VARIANTS: Record<AppAlertVariant, { icon: keyof typeof Ionicons.glyphMap; color: string; soft: string }> = {
  info: { icon: 'information', color: '#2563EB', soft: '#DBEAFE' },
  success: { icon: 'checkmark', color: '#16A34A', soft: '#DCFCE7' },
  warning: { icon: 'alert', color: '#D97706', soft: '#FEF3C7' },
  danger: { icon: 'close', color: '#E11D48', soft: '#FFE4E6' },
};

export function AppAlertDialog() {
  const [request, setRequest] = useState<AppAlertRequest | null>(null);
  const { accent, accentFill, resolvedTheme } = usePreferences();
  const dark = resolvedTheme === 'dark';

  useEffect(() => {
    registerAppAlertPresenter(setRequest);
    return () => registerAppAlertPresenter(null);
  }, []);

  if (!request) return null;

  const variant = VARIANTS[request.variant ?? 'info'];
  const alertColor = !request.variant || request.variant === 'info' ? accent : variant.color;
  const alertSoft = !request.variant || request.variant === 'info' ? `${accent}20` : variant.soft;
  const buttons = request.buttons?.length ? request.buttons : [{ text: 'OK' }];
  const close = (button?: AppAlertButton) => {
    setRequest(null);
    dismissAppAlert();
    button?.onPress?.();
  };

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={() => close()}>
      <View className="flex-1 items-center justify-center bg-black/60 px-6">
        <View
          style={{
            backgroundColor: dark ? '#202024' : '#FFFDF8',
            borderColor: `${alertColor}66`,
          }}
          className="w-full max-w-sm overflow-hidden rounded-[28px] border shadow-2xl">
          <View style={{ backgroundColor: alertColor }} className="h-1 w-full" />
          <View className="items-center px-6 pb-5 pt-7">
            <View style={{ backgroundColor: alertSoft }} className="h-14 w-14 items-center justify-center rounded-full">
              <Ionicons name={variant.icon} size={28} color={alertColor} />
            </View>
            <Text className="mt-4 text-center text-xl font-bold tracking-tight text-zinc-900 dark:text-white">{request.title}</Text>
            {request.message ? <Text className="mt-2 text-center text-[15px] leading-5 text-zinc-600 dark:text-zinc-300">{request.message}</Text> : null}
          </View>
          <View className="flex-row gap-2 border-t border-zinc-100 px-4 py-4 dark:border-zinc-700">
            {buttons.map((button, index) => {
              const destructive = button.style === 'destructive';
              const primary = buttons.length === 1 || (buttons.length > 1 && index === buttons.length - 1 && button.style !== 'cancel');
              return (
                <Pressable
                  key={`${button.text}-${index}`}
                  onPress={() => close(button)}
                  style={primary && !destructive ? { backgroundColor: accentFill } : undefined}
                  className={`flex-1 items-center justify-center rounded-2xl px-3 py-3.5 ${destructive ? 'bg-rose-600' : primary ? '' : dark ? 'bg-zinc-800' : 'bg-zinc-100'}`}>
                  <Text className={`font-bold ${primary || destructive ? 'text-white' : 'text-zinc-700 dark:text-zinc-100'}`}>{button.text}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}
