import '@/global.css';

import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { NotificationController } from '@/components/notification-controller';
import { AppAlertDialog } from '@/components/app-alert-dialog';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { PreferencesProvider, usePreferences } from '@/context/preferences-context';

SplashScreen.preventAutoHideAsync();

const SCREEN_BACKGROUND = { light: '#F2F2F4', dark: '#121212' } as const;

function SplashController() {
  const { isLoading } = useAuth();
  if (!isLoading) {
    void SplashScreen.hideAsync();
  }
  return null;
}

function RootNavigator() {
  const { isLoading, token } = useAuth();
  const { accentFill } = usePreferences();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F2F2F4] dark:bg-[#121212]">
        <ActivityIndicator size="large" color={accentFill} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!!token}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="transaction/[id]" options={{ headerShown: true, title: 'Edit transaction' }} />
        <Stack.Screen name="category-settings" options={{ headerShown: false }} />
        <Stack.Screen name="currency-comparison" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!token}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

function ThemedApp() {
  const { resolvedTheme } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(isDark ? SCREEN_BACKGROUND.dark : SCREEN_BACKGROUND.light).catch(() => {});
  }, [isDark]);

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <NotificationController />
      <AppAlertDialog />
      <SplashController />
      <RootNavigator />
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthProvider>
        <PreferencesProvider>
          <ThemedApp />
        </PreferencesProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
}
