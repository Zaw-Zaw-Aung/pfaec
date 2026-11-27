import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { LocalizedTextInput as TextInput } from '@/components/ui/localized-text-input';
import { Alert } from '@/services/app-alert';
import {
  categoryItemsFor,
  loadStoredCategories,
  type CategoryItem,
} from '@/constants/categories';
import { usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { parseAmount } from '@/utils/currency';
import { toISODate } from '@/utils/dates';
import { getErrorMessage } from '@/utils/errors';
import type { TransactionType } from '@/types/finance';

type TabType = 'expense' | 'income' | 'transfer';

export default function AddScreen() {
  const insets = useSafeAreaInsets();
  const { currency, resolvedTheme, accent, accentFill, triggerFeedback } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  const [activeTab, setActiveTab] = useState<TabType>('expense');
  const [selectedCategory, setSelectedCategory] = useState<CategoryItem | null>(null);

  // Input Sheet / Keypad Modal state
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Bumped only to force a re-render so freshly loaded categories are picked up.
  const [, refreshCategories] = useState(0);

  useFocusEffect(
    useCallback(() => {
      loadStoredCategories().then(() => {
        refreshCategories((n) => n + 1);
      });
    }, []),
  );

  const categories = categoryItemsFor(activeTab);
  const saveDisabled = submitting || !amount || Number(amount) <= 0;

  function handleCategoryPress(item: CategoryItem) {
    triggerFeedback('tap');
    if (item.id === 'Settings') {
      router.push('/category-settings');
      return;
    }
    setSelectedCategory(item);
    setAmount('');
    setNote('');
    setDate(new Date());
  }

  function handleKeypadPress(key: string) {
    triggerFeedback('tap');
    if (key === 'C') {
      setAmount('');
    } else if (key === 'DEL') {
      setAmount((prev) => prev.slice(0, -1));
    } else if (key === '.') {
      if (!amount.includes('.')) {
        setAmount((prev) => (prev ? prev + '.' : '0.'));
      }
    } else {
      if (amount.length < 10) {
        setAmount((prev) => prev + key);
      }
    }
  }

  async function handleSaveTransaction() {
    if (!selectedCategory) return;
    const parsed = parseAmount(amount);
    if (!parsed || parsed <= 0) {
      Alert.alert('Invalid amount', 'Please enter a valid amount.');
      return;
    }

    setSubmitting(true);
    try {
      const type: TransactionType = activeTab === 'income' ? 'income' : 'expense';
      await financeApi.createTransaction({
        type,
        amount: parsed,
        category: selectedCategory.label,
        date: toISODate(date),
        note: note.trim() || undefined,
      });

      triggerFeedback('success');
      setSelectedCategory(null);
      router.replace('/(tabs)');
    } catch (err) {
      triggerFeedback('error');
      Alert.alert('Could not save', getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header */}
      <View
        style={{ paddingTop: Math.max(insets.top, 10) }}
        className="flex-row items-center justify-between border-b border-zinc-200 dark:border-zinc-800/60 bg-[#F2F2F4] dark:bg-[#121212] px-4 pb-3">
        <Pressable
          hitSlop={8}
          onPress={() => {
            triggerFeedback('tap');
            router.back();
          }}
          className="py-1">
          <Text className="text-base font-normal text-zinc-600 dark:text-zinc-300">Cancel</Text>
        </Pressable>

        <Text className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">Add</Text>

        <View className="w-12" />
      </View>

      {/* 3 Segmented Tabs: Expense | Income | Transfer */}
      <View className="px-4 py-3 bg-[#F2F2F4] dark:bg-[#121212]">
        <View className="flex-row rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-900/90 p-0.5">
          {(['expense', 'income', 'transfer'] as const).map((tab) => {
            const isSelected = activeTab === tab;
            const label = tab === 'expense' ? 'Expense' : tab === 'income' ? 'Income' : 'Transfer';
            return (
              <Pressable
                key={tab}
                onPress={() => {
                  triggerFeedback('tap');
                  setActiveTab(tab);
                }}
                style={isSelected ? { backgroundColor: accentFill } : undefined}
                className="flex-1 items-center justify-center rounded-lg py-2">
                <Text
                  className={`text-sm font-semibold capitalize ${
                    isSelected ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'
                  }`}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 4-column Grid of Categories matching Image 2 */}
      <ScrollView
        className="flex-1 px-3"
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 24) + 60 }}
        showsVerticalScrollIndicator={false}>
        <View className="flex-row flex-wrap justify-start pt-2">
          {categories.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => handleCategoryPress(item)}
              className="my-3 w-1/4 items-center justify-center active:opacity-75">
              <View className="h-14 w-14 items-center justify-center rounded-full border border-zinc-300/80 dark:border-zinc-700/80 bg-zinc-200/80 dark:bg-zinc-800/80">
                <MaterialCommunityIcons
                  name={item.icon as any}
                  size={26}
                  color={isDark ? '#FFFFFF' : '#18181B'}
                />
              </View>
              <Text
                numberOfLines={1}
                className="mt-2 text-xs font-normal text-zinc-800 dark:text-zinc-200 text-center">
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Amount Input & Keypad Bottom Sheet Modal */}
      <Modal
        visible={!!selectedCategory}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedCategory(null)}>
        <Pressable
          onPress={() => setSelectedCategory(null)}
          className="flex-1 justify-end bg-black/60">
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ paddingBottom: Math.max(insets.bottom, 16) }}
            className="rounded-t-3xl border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-5 pt-4 shadow-2xl">
            {/* Top Bar with selected category */}
            <View className="flex-row items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
              <View className="flex-row items-center gap-3">
                <View style={{ backgroundColor: accentFill }} className="h-10 w-10 items-center justify-center rounded-full">
                  <MaterialCommunityIcons
                    name={(selectedCategory?.icon as any) || 'tag-outline'}
                    size={22}
                    color="#FFFFFF"
                  />
                </View>
                <View>
                  <Text className="text-base font-bold text-zinc-900 dark:text-white">
                    {selectedCategory?.label}
                  </Text>
                  <Text className="text-xs text-zinc-500 dark:text-zinc-400 capitalize">
                    {activeTab}
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  triggerFeedback('tap');
                  setShowDatePicker(true);
                }}
                className="flex-row items-center gap-1.5 rounded-xl bg-zinc-200 dark:bg-zinc-800 px-3 py-1.5">
                <Ionicons name="calendar-outline" size={16} color={accent} />
                <Text className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  {toISODate(date)}
                </Text>
              </Pressable>
            </View>

            {/* Note input */}
            <View className="my-3 flex-row items-center rounded-2xl bg-zinc-100 dark:bg-zinc-900 px-3.5 py-2">
              <Ionicons name="create-outline" size={18} color={isDark ? '#A1A1AA' : '#71717A'} />
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="Write a note (optional)..."
                placeholderTextColor={isDark ? '#71717A' : '#A1A1AA'}
                className="ml-2.5 flex-1 text-sm text-zinc-900 dark:text-white"
              />
            </View>

            {/* Amount Display */}
            <View className="mb-4 flex-row items-center justify-between rounded-2xl bg-zinc-100 dark:bg-zinc-900 px-4 py-3">
              <Text className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">{currency}</Text>
              <Text className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white">
                {amount || '0'}
              </Text>
            </View>

            {/* Numeric Keypad */}
            <View className="gap-2">
              <View className="flex-row gap-2">
                {['1', '2', '3'].map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => handleKeypadPress(k)}
                    className="flex-1 items-center justify-center rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 py-3.5 active:bg-zinc-300 dark:active:bg-zinc-700">
                    <Text className="text-xl font-semibold text-zinc-900 dark:text-white">{k}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-row gap-2">
                {['4', '5', '6'].map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => handleKeypadPress(k)}
                    className="flex-1 items-center justify-center rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 py-3.5 active:bg-zinc-300 dark:active:bg-zinc-700">
                    <Text className="text-xl font-semibold text-zinc-900 dark:text-white">{k}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-row gap-2">
                {['7', '8', '9'].map((k) => (
                  <Pressable
                    key={k}
                    onPress={() => handleKeypadPress(k)}
                    className="flex-1 items-center justify-center rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 py-3.5 active:bg-zinc-300 dark:active:bg-zinc-700">
                    <Text className="text-xl font-semibold text-zinc-900 dark:text-white">{k}</Text>
                  </Pressable>
                ))}
              </View>
              <View className="flex-row gap-2">
                <Pressable
                  onPress={() => handleKeypadPress('.')}
                  className="flex-1 items-center justify-center rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 py-3.5 active:bg-zinc-300 dark:active:bg-zinc-700">
                  <Text className="text-xl font-semibold text-zinc-900 dark:text-white">.</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleKeypadPress('0')}
                  className="flex-1 items-center justify-center rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 py-3.5 active:bg-zinc-300 dark:active:bg-zinc-700">
                  <Text className="text-xl font-semibold text-zinc-900 dark:text-white">0</Text>
                </Pressable>
                <Pressable
                  onPress={() => handleKeypadPress('DEL')}
                  className="flex-1 items-center justify-center rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80 py-3.5 active:bg-zinc-300 dark:active:bg-zinc-700">
                  <Ionicons name="backspace-outline" size={22} color={isDark ? '#FFFFFF' : '#18181B'} />
                </Pressable>
              </View>

              {/* Save Button */}
              <Pressable
                disabled={saveDisabled}
                onPress={() => void handleSaveTransaction()}
                style={saveDisabled ? undefined : { backgroundColor: accentFill }}
                className={`mt-2 flex-row items-center justify-center rounded-2xl py-3.5 ${
                  saveDisabled ? 'bg-zinc-200 dark:bg-zinc-800 opacity-50' : 'active:opacity-80'
                }`}>
                <Ionicons
                  name="checkmark-sharp"
                  size={22}
                  color={saveDisabled ? (isDark ? '#FFFFFF' : '#18181B') : '#FFFFFF'}
                />
                <Text className={`ml-2 text-base font-bold ${
                  saveDisabled ? 'text-zinc-900 dark:text-white' : 'text-white'
                }`}>
                  {submitting ? 'Saving...' : 'Save Record'}
                </Text>
              </Pressable>
            </View>

            {/* Date Picker Modal for Android / iOS */}
            {showDatePicker ? (
              <DateTimePicker
                value={date}
                mode="date"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                onChange={(_, selected) => {
                  setShowDatePicker(Platform.OS === 'ios');
                  if (selected) setDate(selected);
                }}
              />
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
