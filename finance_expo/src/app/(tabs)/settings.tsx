import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Modal, Platform, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';
import { Paths } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { useAuth } from '@/context/auth-context';
import { type AppSettings, usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { getErrorMessage } from '@/utils/errors';
import type { CurrencyCode } from '@/types/finance';

const CURRENCIES: CurrencyCode[] = ['MMK', 'USD'];
type ChoiceKey = 'theme' | 'fontSize' | 'homeLayout' | 'numberDisplay' | 'calendarStart' | 'language';
type Choice = { title: string; key: ChoiceKey; options: AppSettings[ChoiceKey][] };

function timeToDate(value: string) {
  const [hour, minute] = value.split(':').map((part) => Number(part));
  const date = new Date();
  date.setHours(Number.isFinite(hour) ? hour : 20, Number.isFinite(minute) ? minute : 0, 0, 0);
  return date;
}

function dateToTime(date: Date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatTimeLabel(value: string) {
  return timeToDate(value).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut, setUser } = useAuth();
  const { currency, setCurrency, settings, updateSettings, resetSettings, resolvedTheme, triggerFeedback } = usePreferences();
  const [profileOpen, setProfileOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [choice, setChoice] = useState<Choice | null>(null);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const accent = resolvedTheme === 'dark' ? '#5EEAD4' : '#0F766E';
  const muted = resolvedTheme === 'dark' ? '#71717A' : '#A1A1AA';

  async function handleCurrency(next: CurrencyCode) {
    triggerFeedback('tap');
    setSaving(true);
    try {
      await setCurrency(next);
      setUser(await financeApi.updateProfile({ currency: next }));
    } catch (error) {
      Alert.alert('Could not update currency', getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  function openChoice(title: string, key: ChoiceKey, options: AppSettings[ChoiceKey][]) {
    triggerFeedback('tap');
    setChoice({ title, key, options });
  }

  async function handleDeleteData() {
    try {
      await financeApi.clearAllData();
      Alert.alert('Data deleted', 'Your transactions and budgets have been removed from this device.');
    } catch (error) {
      Alert.alert('Could not delete data', getErrorMessage(error));
    }
  }

  function confirmDeleteData() {
    triggerFeedback('tap');
    Alert.alert('Delete all data?', 'This permanently removes your transactions and budgets. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete all', style: 'destructive', onPress: () => void handleDeleteData() },
    ]);
  }

  function confirmResetSettings() {
    triggerFeedback('tap');
    Alert.alert('Restore default settings?', 'Your preferences will return to their original values. Your finance records stay safe.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Restore', style: 'destructive', onPress: () => void resetSettings() },
    ]);
  }

  function confirmClearCache() {
    triggerFeedback('tap');
    Alert.alert('Clear cache?', 'Temporary files will be removed. Your finance records will stay safe.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear cache',
        style: 'destructive',
        onPress: () => {
          try {
            if (Platform.OS !== 'web') Paths.cache.list().forEach((entry) => entry.delete());
            Alert.alert('Cache cleared', 'Temporary files have been removed.');
          } catch (error) {
            Alert.alert('Could not clear cache', getErrorMessage(error));
          }
        },
      },
    ]);
  }

  function sendFeedback() {
    const body = encodeURIComponent(feedback.trim() || 'I would like to share feedback about Money Tracker.');
    setFeedbackOpen(false);
    setFeedback('');
    void Linking.openURL(`mailto:?subject=Money%20Tracker%20feedback&body=${body}`).catch(() => {
      Alert.alert('Feedback', 'Thanks for your feedback. Your mail app is not available on this device.');
    });
  }

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <View style={{ paddingTop: Math.max(insets.top, 12) }} className="border-b border-zinc-200 dark:border-zinc-800/70 px-5 pb-3">
        <Text className="text-[28px] font-bold tracking-tight text-zinc-900 dark:text-white">Settings</Text>
        <Text className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">Make Money Tracker work your way.</Text>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 80 }} showsVerticalScrollIndicator={false}>
        <SettingSection title="Account">
          <SettingsRow icon="person-outline" label="My profile" value={user?.name || 'Account'} onPress={() => setProfileOpen(true)} />
          <SettingsRow icon="grid-outline" label="Category settings" onPress={() => router.push('/category-settings')} />
        </SettingSection>

        <SettingSection title="Preferences">
          <SettingsRow icon="alarm-outline" label="Reminder" isSwitch value={settings.reminders} onChange={(value) => void updateSettings({ reminders: value })} />
          {settings.reminders ? (
            <SettingsRow icon="time-outline" label="Reminder time" value={formatTimeLabel(settings.reminderTime)} onPress={() => setTimePickerOpen(true)} />
          ) : null}
          <SettingsRow icon="color-palette-outline" label="Themes" value={settings.theme} onPress={() => openChoice('Themes', 'theme', ['System', 'Light', 'Dark'])} />
          <SettingsRow icon="text-outline" label="Font Size" value={settings.fontSize} onPress={() => openChoice('Font Size', 'fontSize', ['Small', 'Default', 'Large'])} />
          <SettingsRow icon="home-outline" label="Home page settings" value={settings.homeLayout} onPress={() => openChoice('Home page settings', 'homeLayout', ['Summary first', 'Transactions first'])} />
        </SettingSection>

        <SettingSection title="Tools & display">
          <SettingsRow icon="download-outline" label="Export Data" onPress={() => router.push('/(tabs)/transactions')} />
          <SettingsRow icon="notifications-outline" label="Notification Shortcut" isSwitch value={settings.notificationShortcut} onChange={(value) => void updateSettings({ notificationShortcut: value })} />
          <SettingsRow icon="volume-high-outline" label="Sound Effect" isSwitch value={settings.soundEffects} onChange={(value) => void updateSettings({ soundEffects: value })} />
          <SettingsRow icon="code-outline" label="Thousands separator" isSwitch value={settings.thousandsSeparator} onChange={(value) => void updateSettings({ thousandsSeparator: value })} />
          <SettingsRow icon="swap-horizontal-outline" label="Number display format" value={settings.numberDisplay} onPress={() => openChoice('Number display format', 'numberDisplay', ['Symbol first', 'Symbol after'])} />
          <SettingsRow icon="calculator-outline" label="Calculator" onPress={() => setCalculatorOpen(true)} />
          <SettingsRow icon="calendar-outline" label="Calendar" value={settings.calendarStart} onPress={() => openChoice('Calendar', 'calendarStart', ['Monday', 'Sunday'])} />
          <SettingsRow icon="image-outline" label="Icon" value={settings.appIcon} onPress={() => Alert.alert('App icon', 'The default Money Tracker icon is currently selected.')} />
          <SettingsRow icon="phone-portrait-outline" label="Widgets" isSwitch value={settings.widgets} onChange={(value) => void updateSettings({ widgets: value })} />
        </SettingSection>

        <SettingSection title="Data">
          <SettingsRow icon="trash-outline" label="Delete all data" destructive onPress={confirmDeleteData} />
          <SettingsRow icon="cloud-outline" label="Automatically backed up data" isSwitch value={settings.automaticBackup} onChange={(value) => void updateSettings({ automaticBackup: value })} />
          <SettingsRow icon="language-outline" label="Language" value={settings.language} onPress={() => openChoice('Language', 'language', ['English'])} />
        </SettingSection>

        <SettingSection title="Support">
          <SettingsRow icon="information-circle-outline" label="About us" onPress={() => Alert.alert('Money Tracker', 'A simple, private place to keep track of your money.')} />
          <SettingsRow icon="chatbox-ellipses-outline" label="Feedback" onPress={() => setFeedbackOpen(true)} />
          <SettingsRow icon="refresh-outline" label="Clear cache" onPress={confirmClearCache} />
          <SettingsRow icon="arrow-undo-outline" label="Restore default settings" onPress={confirmResetSettings} />
        </SettingSection>
      </ScrollView>

      <Modal visible={profileOpen} transparent animationType="slide" onRequestClose={() => setProfileOpen(false)}>
        <Sheet onClose={() => setProfileOpen(false)} bottom={insets.bottom}>
          <Text className="text-xl font-bold text-zinc-900 dark:text-white">My profile</Text>
          <View className="mt-5 flex-row items-center"><View className="h-14 w-14 items-center justify-center rounded-full bg-teal-100 dark:bg-teal-950"><Ionicons name="person-outline" size={27} color={accent} /></View><View className="ml-3"><Text className="text-base font-bold text-zinc-900 dark:text-white">{user?.name || 'Account'}</Text><Text className="mt-0.5 text-sm text-zinc-500 dark:text-zinc-400">{user?.email}</Text></View></View>
          <Text className="mt-6 text-xs font-semibold uppercase tracking-wide text-zinc-500">Currency</Text>
          <View className="mt-3 flex-row gap-2">{CURRENCIES.map((item) => <Pressable key={item} disabled={saving} onPress={() => void handleCurrency(item)} className={`flex-1 items-center rounded-xl py-3 ${currency === item ? 'bg-teal-700' : 'bg-zinc-200 dark:bg-zinc-800'}`}><Text className={`font-semibold ${currency === item ? 'text-white' : 'text-zinc-700 dark:text-zinc-300'}`}>{item === 'MMK' ? 'MMK · ကျပ်' : 'USD · $'}</Text></Pressable>)}</View>
          <Pressable onPress={() => { setProfileOpen(false); Alert.alert('Log out?', 'You will need to sign in again to see your data.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Log out', style: 'destructive', onPress: () => void signOut() }]); }} className="mt-5 items-center rounded-xl border border-red-900/60 py-3"><Text className="font-semibold text-red-500 dark:text-red-300">Log out</Text></Pressable>
        </Sheet>
      </Modal>

      <Modal visible={!!choice} transparent animationType="slide" onRequestClose={() => setChoice(null)}>
        <Sheet onClose={() => setChoice(null)} bottom={insets.bottom}>
          <Text className="text-xl font-bold text-zinc-900 dark:text-white">{choice?.title}</Text>
          <View className="mt-4 overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">{choice?.options.map((option) => { const active = choice && settings[choice.key] === option; return <Pressable key={String(option)} onPress={() => { void updateSettings({ [choice.key]: option } as Partial<AppSettings>); triggerFeedback('tap'); setChoice(null); }} className="flex-row items-center justify-between border-b border-zinc-200 dark:border-zinc-700/70 px-4 py-4"><Text className={`text-base ${active ? 'font-bold text-teal-700 dark:text-teal-300' : 'text-zinc-700 dark:text-zinc-200'}`}>{option}</Text>{active ? <Ionicons name="checkmark" size={20} color={accent} /> : null}</Pressable>; })}</View>
        </Sheet>
      </Modal>

      <Modal visible={timePickerOpen} transparent animationType="slide" onRequestClose={() => setTimePickerOpen(false)}>
        <Sheet onClose={() => setTimePickerOpen(false)} bottom={insets.bottom}>
          <Text className="text-xl font-bold text-zinc-900 dark:text-white">Reminder time</Text>
          <Text className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">We&apos;ll nudge you to log your transactions at this time.</Text>
          <View className="mt-4 rounded-2xl bg-zinc-100 dark:bg-zinc-800 p-2">
            <DateTimePicker
              value={timeToDate(settings.reminderTime)}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              themeVariant={resolvedTheme}
              onChange={(_, selected) => { if (Platform.OS !== 'ios') setTimePickerOpen(false); if (selected) void updateSettings({ reminderTime: dateToTime(selected) }); }}
            />
          </View>
          <Pressable onPress={() => setTimePickerOpen(false)} className="mt-4 items-center rounded-2xl bg-teal-700 py-3.5"><Text className="font-bold text-white">Done</Text></Pressable>
        </Sheet>
      </Modal>

      <Modal visible={calculatorOpen} transparent animationType="slide" onRequestClose={() => setCalculatorOpen(false)}>
        <Calculator onClose={() => setCalculatorOpen(false)} bottom={insets.bottom} />
      </Modal>

      <Modal visible={feedbackOpen} transparent animationType="slide" onRequestClose={() => setFeedbackOpen(false)}>
        <Sheet onClose={() => setFeedbackOpen(false)} bottom={insets.bottom}>
          <Text className="text-xl font-bold text-zinc-900 dark:text-white">Feedback</Text><Text className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Tell us what would make Money Tracker better.</Text>
          <TextInput value={feedback} onChangeText={setFeedback} placeholder="Write your feedback…" placeholderTextColor={muted} multiline className="mt-5 min-h-28 rounded-2xl bg-zinc-100 dark:bg-zinc-800 p-4 text-base text-zinc-900 dark:text-white" textAlignVertical="top" />
          <Pressable onPress={sendFeedback} className="mt-4 items-center rounded-2xl bg-teal-700 py-3.5"><Text className="font-bold text-white">Send feedback</Text></Pressable>
        </Sheet>
      </Modal>
    </View>
  );
}

function SettingSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <View className="mt-6"><Text className="mb-2 px-5 text-xs font-semibold uppercase tracking-[1.4px] text-zinc-500 dark:text-zinc-400">{title}</Text><View className="border-y border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#181818]">{children}</View></View>;
}

function SettingsRow({ icon, label, value, onPress, isSwitch, onChange, destructive }: { icon: keyof typeof Ionicons.glyphMap; label: string; value?: string | boolean; onPress?: () => void; isSwitch?: boolean; onChange?: (value: boolean) => void; destructive?: boolean }) {
  const { resolvedTheme, triggerFeedback } = usePreferences();
  const accent = resolvedTheme === 'dark' ? '#5EEAD4' : '#0F766E';
  const muted = resolvedTheme === 'dark' ? '#71717A' : '#A1A1AA';

  return (
    <Pressable
      disabled={isSwitch}
      onPress={onPress ? () => { triggerFeedback('tap'); onPress(); } : undefined}
      className="min-h-16 flex-row items-center border-b border-zinc-200/80 px-5 active:bg-zinc-100 dark:border-zinc-800/80 dark:active:bg-zinc-900">
      <View className="h-10 w-10 items-center justify-center"><Ionicons name={icon} size={23} color={destructive ? '#FB7185' : accent} /></View>
      <Text className={`ml-3 flex-1 text-[17px] ${destructive ? 'text-red-500 dark:text-red-300' : 'text-zinc-800 dark:text-zinc-100'}`}>{label}</Text>
      {isSwitch ? (
        <Switch value={Boolean(value)} onValueChange={(next) => { triggerFeedback('tap'); onChange?.(next); }} trackColor={{ false: '#A1A1AA', true: resolvedTheme === 'dark' ? '#14B8A6' : '#0F766E' }} thumbColor="#FFFFFF" />
      ) : (
        <><Text className="mr-2 max-w-28 text-right text-xs text-zinc-500 dark:text-zinc-400">{typeof value === 'string' ? value : ''}</Text><Ionicons name="chevron-forward" size={19} color={muted} /></>
      )}
    </Pressable>
  );
}

function Sheet({ children, onClose, bottom }: { children: React.ReactNode; onClose: () => void; bottom: number }) {
  return <Pressable onPress={onClose} className="flex-1 justify-end bg-black/65"><Pressable onPress={(event) => event.stopPropagation()} style={{ paddingBottom: Math.max(bottom, 18) }} className="rounded-t-[30px] border-t border-zinc-200 bg-white px-5 pt-3 dark:border-zinc-800 dark:bg-[#1B1B1D]"><View className="mb-5 h-1 w-10 self-center rounded-full bg-zinc-300 dark:bg-zinc-700" />{children}</Pressable></Pressable>;
}

function Calculator({ onClose, bottom }: { onClose: () => void; bottom: number }) {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('0');
  function enter(key: string) {
    if (key === 'C') { setExpression(''); setResult('0'); return; }
    if (key === '⌫') { setExpression((value) => value.slice(0, -1)); return; }
    if (key === '=') {
      try {
        if (!/^[0-9.+\-*/() ]+$/.test(expression)) throw new Error('Invalid');
        const value = Function(`"use strict"; return (${expression})`)();
        setResult(Number.isFinite(value) ? String(value) : 'Error');
      } catch { setResult('Error'); }
      return;
    }
    setExpression((value) => value + key);
  }
  const keys = ['C', '(', ')', '⌫', '7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'];
  return <Sheet onClose={onClose} bottom={bottom}><Text className="text-xl font-bold text-zinc-900 dark:text-white">Calculator</Text><View className="mt-4 rounded-2xl bg-zinc-100 dark:bg-zinc-900 p-4"><Text numberOfLines={1} className="text-right text-sm text-zinc-500">{expression || '0'}</Text><Text numberOfLines={1} className="mt-2 text-right text-3xl font-bold text-zinc-900 dark:text-white">{result}</Text></View><View className="mt-4 flex-row flex-wrap gap-2">{keys.map((key) => <Pressable key={key} onPress={() => enter(key)} className={`w-[23%] items-center rounded-xl py-3.5 ${key === '=' ? 'bg-teal-700' : key === 'C' ? 'bg-rose-200 dark:bg-rose-900/60' : 'bg-zinc-200 dark:bg-zinc-800'}`}><Text className={`text-lg font-semibold ${key === 'C' ? 'text-rose-700 dark:text-white' : 'text-zinc-900 dark:text-white'}`}>{key}</Text></Pressable>)}</View></Sheet>;
}
