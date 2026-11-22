import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/auth-context';
import { usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';
import type { CurrencyCode } from '@/types/finance';

const CURRENCIES: CurrencyCode[] = ['MMK', 'USD'];

export default function SettingsScreen() {
  const { user, signOut, setUser } = useAuth();
  const { currency, setCurrency } = usePreferences();
  const [saving, setSaving] = useState(false);

  async function handleCurrency(next: CurrencyCode) {
    setSaving(true);
    try {
      await setCurrency(next);
      const updated = await financeApi.updateProfile({ currency: next });
      setUser(updated);
    } catch (error) {
      Alert.alert('Could not update currency', getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    Alert.alert('Log out?', 'You will need to sign in again to see your data.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void signOut();
        },
      },
    ]);
  }

  return (
    <ScrollView
      className="flex-1 bg-slate-50 dark:bg-black"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="gap-5 p-5 pb-10">
      <View className="gap-1">
        <Text className="text-3xl font-semibold text-slate-900 dark:text-white">Settings</Text>
        <Text className="text-slate-500">Profile, currency, and account.</Text>
      </View>

      <View className="gap-3 rounded-3xl bg-white p-4 dark:bg-zinc-900">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-teal-50">
            <Ionicons name="person-outline" size={22} color="#0F766E" />
          </View>
          <View>
            <Text className="text-lg font-semibold text-slate-900 dark:text-white">{user?.name || 'Account'}</Text>
            <Text className="text-slate-500">{user?.email}</Text>
          </View>
        </View>
      </View>

      <View className="gap-3 rounded-3xl bg-white p-4 dark:bg-zinc-900">
        <Text className="font-semibold text-slate-900 dark:text-white">Currency preference</Text>
        <View className="flex-row gap-2">
          {CURRENCIES.map((item) => {
            const active = currency === item;
            return (
              <Pressable
                key={item}
                disabled={saving}
                onPress={() => void handleCurrency(item)}
                className={`flex-1 items-center rounded-2xl py-3 ${active ? 'bg-teal-700' : 'bg-slate-100 dark:bg-zinc-800'}`}>
                <Text className={`font-semibold ${active ? 'text-white' : 'text-slate-700 dark:text-zinc-200'}`}>
                  {item === 'MMK' ? 'MMK · ကျပ်' : 'USD · $'}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <Text className="text-sm text-slate-500">Amounts are formatted with commas, e.g. 150,000 ကျပ်.</Text>
      </View>

      <Pressable
        onPress={() => router.push('/category-settings')}
        className="flex-row items-center justify-between rounded-3xl bg-white p-4 dark:bg-zinc-900 active:opacity-75">
        <View className="flex-row items-center gap-3">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-teal-50 dark:bg-teal-950/40">
            <Ionicons name="grid-outline" size={22} color="#0F766E" />
          </View>
          <View>
            <Text className="text-base font-semibold text-slate-900 dark:text-white">Category settings</Text>
            <Text className="text-xs text-slate-500">Customize expense & income categories</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
      </Pressable>

      <Button title="Log out" variant="danger" onPress={handleLogout} />
    </ScrollView>
  );
}
