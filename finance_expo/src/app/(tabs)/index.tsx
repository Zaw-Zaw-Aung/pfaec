import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { LocalizedTextInput as TextInput } from '@/components/ui/localized-text-input';
import { Alert } from '@/services/app-alert';
import { TransactionListItem } from '@/components/transaction-list-item';
import { useAuth } from '@/context/auth-context';
import { usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { formatCurrency } from '@/utils/currency';
import { currentMonthKey, getMonthParts, MONTH_NAMES_SHORT, monthBounds } from '@/utils/dates';
import { getErrorMessage } from '@/utils/errors';
import type { MonthSummary, Transaction } from '@/types/finance';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useAuth();
  const { currency, settings, resolvedTheme, accent, accentFill, triggerFeedback } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const iconColor = isDark ? '#FFFFFF' : '#18181B';
  const mutedIcon = isDark ? '#A1A1AA' : '#71717A';

  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey());
  const [summary, setSummary] = useState<MonthSummary | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Modals state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const monthParts = useMemo(() => getMonthParts(selectedMonth), [selectedMonth]);
  const [pickerYear, setPickerYear] = useState(Number(monthParts.year));

  const loadData = useCallback(async (targetMonth: string) => {
    try {
      setError(null);
      const bounds = monthBounds(targetMonth);
      const [nextSummary, txs] = await Promise.all([
        financeApi.getSummary(targetMonth),
        financeApi.getTransactions({ from: bounds.from, to: bounds.to }),
      ]);
      setSummary(nextSummary);
      setTransactions(txs);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load records.'));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData(selectedMonth);
    }, [loadData, selectedMonth]),
  );

  const filteredTransactions = useMemo(() => {
    if (!searchQuery.trim()) return transactions;
    const q = searchQuery.toLowerCase().trim();
    return transactions.filter(
      (t) =>
        t.category.toLowerCase().includes(q) ||
        (t.note && t.note.toLowerCase().includes(q)) ||
        String(t.amount).includes(q),
    );
  }, [transactions, searchQuery]);

  async function handleDelete(item: Transaction) {
    try {
      await financeApi.deleteTransaction(item.id);
      triggerFeedback('success');
      void loadData(selectedMonth);
    } catch (err) {
      triggerFeedback('error');
      Alert.alert('Delete failed', getErrorMessage(err));
    }
  }

  function handleSelectMonth(monthIndex: number) {
    triggerFeedback('tap');
    const monthStr = `${monthIndex + 1}`.padStart(2, '0');
    const newKey = `${pickerYear}-${monthStr}`;
    setSelectedMonth(newKey);
    setMonthPickerOpen(false);
    void loadData(newKey);
  }

  function formatDisplayAmount(amount: number | undefined) {
    if (!amount || amount === 0) return '0';
    return formatCurrency(amount, currency);
  }

  const metrics = (
    <View className="flex-1 flex-row items-center justify-around pl-3">
      {[
        { label: 'Expenses', value: formatDisplayAmount(summary?.expenses) },
        { label: 'Income', value: formatDisplayAmount(summary?.income) },
        { label: 'Balance', value: formatDisplayAmount(summary?.balance) },
      ].map((metric) => (
        <View key={metric.label} className="items-center">
          <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{metric.label}</Text>
          <Text className="mt-0.5 text-lg font-bold text-zinc-900 dark:text-white">{metric.value}</Text>
        </View>
      ))}
    </View>
  );

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Top Header Bar */}
      <View
        style={{ paddingTop: Math.max(insets.top, 10) }}
        className="flex-row items-center justify-between border-b border-zinc-200 bg-[#F2F2F4] px-4 pb-3 dark:border-zinc-800/60 dark:bg-[#121212]">
        {/* Left: Hamburger Menu */}
        <Pressable
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Open navigation menu"
          onPress={() => {
            triggerFeedback('tap');
            setMenuOpen(true);
          }}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800/80">
          <Ionicons name="menu" size={26} color={iconColor} />
        </Pressable>

        {/* Center: Title */}
        <Text className="text-lg font-bold tracking-tight text-zinc-900 dark:text-white">Money Tracker</Text>

        {/* Right: Search & Calendar */}
        <View className="flex-row items-center gap-1">
          <Pressable
            hitSlop={8}
            onPress={() => {
              triggerFeedback('tap');
              setSearchOpen((prev) => !prev);
            }}
            className={`h-10 w-10 items-center justify-center rounded-full ${
              searchOpen ? 'bg-zinc-200 dark:bg-zinc-800' : 'active:bg-zinc-200 dark:active:bg-zinc-800/80'
            }`}>
            <Ionicons name="search" size={22} color={iconColor} />
          </Pressable>
          <Pressable
            hitSlop={8}
            onPress={() => {
              triggerFeedback('tap');
              setPickerYear(Number(monthParts.year));
              setMonthPickerOpen(true);
            }}
            className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800/80">
            <MaterialCommunityIcons name="calendar-month-outline" size={24} color={iconColor} />
          </Pressable>
        </View>
      </View>

      {/* Optional Search Input Banner */}
      {searchOpen ? (
        <View className="border-b border-zinc-200 bg-white px-4 py-2 dark:border-zinc-800 dark:bg-[#18181B]">
          <View className="flex-row items-center rounded-xl bg-zinc-200/70 px-3 py-1.5 dark:bg-zinc-800/90">
            <Ionicons name="search" size={18} color={mutedIcon} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search category, note, or amount..."
              placeholderTextColor={mutedIcon}
              autoFocus
              className="ml-2 flex-1 text-sm text-zinc-900 dark:text-white"
            />
            {searchQuery ? (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color={mutedIcon} />
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Month Selector & Summary Bar */}
      <View className="flex-row items-center justify-between border-b border-zinc-200/70 bg-[#F2F2F4] px-4 py-3 dark:border-zinc-800/40 dark:bg-[#121212]">
        {/* Left: Month / Year Badge */}
        <Pressable
          onPress={() => {
            triggerFeedback('tap');
            setPickerYear(Number(monthParts.year));
            setMonthPickerOpen(true);
          }}
          className="min-w-[70px] rounded-xl bg-zinc-200 px-3.5 py-1.5 active:bg-zinc-300 dark:bg-[#262626] dark:active:bg-[#333333]">
          <Text className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{monthParts.year}</Text>
          <View className="flex-row items-center gap-1">
            <Text className="text-base font-bold text-zinc-900 dark:text-white">{monthParts.monthShort}</Text>
            <Ionicons name="chevron-down" size={13} color={mutedIcon} />
          </View>
        </Pressable>

        {/* Right: Metrics (Summary first) or a label (Transactions first) */}
        {settings.homeLayout === 'Summary first' ? metrics : (
          <Text className="flex-1 text-right text-xs font-medium text-zinc-500 dark:text-zinc-400">Transactions</Text>
        )}
      </View>

      {/* Main Body Content */}
      <ScrollView
        className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]"
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={accent}
            colors={[accentFill]}
            onRefresh={() => {
              setRefreshing(true);
              void loadData(selectedMonth);
            }}
          />
        }>
        {error ? (
          <View className="m-4 rounded-xl bg-red-950/40 p-3 border border-red-900/50">
            <Text className="text-center text-xs text-red-400">{error}</Text>
          </View>
        ) : null}

        {filteredTransactions.length === 0 ? (
          /* Exact "No records" Center Empty State from the image */
          <View className="flex-1 items-center justify-center pb-24">
            <MaterialCommunityIcons
              name="receipt-text-outline"
              size={76}
              color={isDark ? '#52525B' : '#A1A1AA'}
            />
            <Text className="mt-3 text-base font-normal tracking-wide text-zinc-500 dark:text-zinc-400">
              No records
            </Text>
          </View>
        ) : (
          /* Transaction records list for the selected month */
          <View className="pb-24">
            {filteredTransactions.map((item, index) => (
              <View key={item.id}>
                <TransactionListItem
                  item={item}
                  currency={currency}
                  onEdit={(row) => router.push(`/transaction/${row.id}`)}
                  onDelete={(row) => void handleDelete(row)}
                />
                {index < filteredTransactions.length - 1 ? (
                  <View className="h-px bg-zinc-200 dark:bg-zinc-800/80" />
                ) : null}
              </View>
            ))}
          </View>
        )}

        {/* Summary card at the bottom when the user prefers Transactions first */}
        {settings.homeLayout === 'Transactions first' ? (
          <View className="mx-4 mb-24 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-[#18181B]">
            <Text className="text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              {monthParts.monthShort} {monthParts.year}
            </Text>
            <View className="mt-2 flex-row">{metrics}</View>
          </View>
        ) : null}
      </ScrollView>

      {/* Month & Year Picker Modal */}
      <Modal
        visible={monthPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMonthPickerOpen(false)}>
        <Pressable
          onPress={() => setMonthPickerOpen(false)}
          className="flex-1 items-center justify-center bg-black/75 p-5">
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-zinc-200 bg-white p-5 shadow-2xl dark:border-zinc-800 dark:bg-[#18181B]">
            {/* Year navigation header */}
            <View className="flex-row items-center justify-between pb-4 border-b border-zinc-200 dark:border-zinc-800">
              <Pressable
                onPress={() => {
                  triggerFeedback('tap');
                  setPickerYear((y) => y - 1);
                }}
                className="h-9 w-9 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800">
                <Ionicons name="chevron-back" size={18} color={iconColor} />
              </Pressable>
              <Text className="text-lg font-bold text-zinc-900 dark:text-white">{pickerYear}</Text>
              <Pressable
                onPress={() => {
                  triggerFeedback('tap');
                  setPickerYear((y) => y + 1);
                }}
                className="h-9 w-9 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800">
                <Ionicons name="chevron-forward" size={18} color={iconColor} />
              </Pressable>
            </View>

            {/* 12 Months Grid */}
            <View className="flex-row flex-wrap justify-between pt-4">
              {MONTH_NAMES_SHORT.map((name, idx) => {
                const monthStr = `${idx + 1}`.padStart(2, '0');
                const isSelected = selectedMonth === `${pickerYear}-${monthStr}`;
                return (
                  <Pressable
                    key={name}
                    onPress={() => handleSelectMonth(idx)}
                    style={isSelected ? { backgroundColor: accentFill } : undefined}
                    className={`my-1.5 w-[30%] items-center justify-center rounded-2xl py-3 ${
                      isSelected ? '' : 'bg-zinc-200/70 active:bg-zinc-300 dark:bg-zinc-800/60 dark:active:bg-zinc-700'
                    }`}>
                    <Text className={`font-semibold ${isSelected ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'}`}>
                      {name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Quick Actions */}
            <View className="mt-4 flex-row items-center justify-between pt-3 border-t border-zinc-200 dark:border-zinc-800">
              <Pressable
                onPress={() => {
                  triggerFeedback('tap');
                  const nowKey = currentMonthKey();
                  setSelectedMonth(nowKey);
                  setMonthPickerOpen(false);
                  void loadData(nowKey);
                }}
                className="rounded-xl px-3 py-2 bg-zinc-200 dark:bg-zinc-800">
                <Text style={{ color: accent }} className="text-xs font-medium">Current Month</Text>
              </Pressable>
              <Pressable
                onPress={() => setMonthPickerOpen(false)}
                className="rounded-xl px-4 py-2 bg-zinc-200 dark:bg-zinc-800">
                <Text className="text-xs font-medium text-zinc-600 dark:text-zinc-300">Close</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Side Menu Drawer Modal */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}>
        <Pressable
          onPress={() => setMenuOpen(false)}
          className="flex-1 flex-row bg-black/70">
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={{ paddingTop: Math.max(insets.top, 16), paddingBottom: Math.max(insets.bottom, 16) }}
            className="w-3/4 max-w-xs bg-white px-5 justify-between border-r border-zinc-200 shadow-2xl dark:border-zinc-800 dark:bg-[#18181B]">
            <View className="gap-5">
              {/* App title and user header */}
              <View className="flex-row items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
                <View>
                  <Text className="text-xl font-bold text-zinc-900 dark:text-white">Money Tracker</Text>
                  <Text className="text-xs text-zinc-500 mt-0.5 dark:text-zinc-400">{user?.name || user?.email || 'Personal Finance'}</Text>
                </View>
                <Pressable onPress={() => setMenuOpen(false)}>
                  <Ionicons name="close" size={24} color={mutedIcon} />
                </Pressable>
              </View>

              {/* Navigation shortcuts */}
              <View className="gap-2">
                <Pressable
                  onPress={() => {
                    triggerFeedback('tap');
                    setMenuOpen(false);
                    router.push('/(tabs)/budgets');
                  }}
                  className="flex-row items-center gap-3 rounded-2xl bg-zinc-200/60 p-3.5 active:bg-zinc-300 dark:bg-zinc-800/60 dark:active:bg-zinc-700">
                  <MaterialCommunityIcons name="chart-pie" size={22} color={accent} />
                  <Text className="font-semibold text-zinc-900 dark:text-white">Charts & Budgets</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerFeedback('tap');
                    setMenuOpen(false);
                    router.push('/(tabs)/transactions');
                  }}
                  className="flex-row items-center gap-3 rounded-2xl bg-zinc-200/60 p-3.5 active:bg-zinc-300 dark:bg-zinc-800/60 dark:active:bg-zinc-700">
                  <MaterialCommunityIcons name="script-text-outline" size={22} color={accent} />
                  <Text className="font-semibold text-zinc-900 dark:text-white">Reports & History</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerFeedback('tap');
                    setMenuOpen(false);
                    router.push('/(tabs)/profile');
                  }}
                  className="flex-row items-center gap-3 rounded-2xl bg-zinc-200/60 p-3.5 active:bg-zinc-300 dark:bg-zinc-800/60 dark:active:bg-zinc-700">
                  <Ionicons name="person-outline" size={22} color={accent} />
                  <Text className="font-semibold text-zinc-900 dark:text-white">Profile</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    triggerFeedback('tap');
                    setMenuOpen(false);
                    router.push('/currency-comparison');
                  }}
                  className="flex-row items-center gap-3 rounded-2xl bg-zinc-200/60 p-3.5 active:bg-zinc-300 dark:bg-zinc-800/60 dark:active:bg-zinc-700">
                  <Ionicons name="swap-horizontal-outline" size={22} color={accent} />
                  <Text className="font-semibold text-zinc-900 dark:text-white">Compare currencies</Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => {
                  triggerFeedback('tap');
                  setMenuOpen(false);
                  router.push('/(tabs)/settings');
                }}
                className="flex-row items-center justify-between rounded-2xl bg-zinc-100 p-3.5 dark:bg-zinc-800/40">
                <View>
                  <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Money</Text>
                  <Text style={{ color: accent }} className="mt-1 text-sm font-bold">{currency}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={accent} />
              </Pressable>
            </View>

            {/* Logout button at bottom */}
            <Pressable
              onPress={() => {
                setMenuOpen(false);
                void signOut();
              }}
              className="flex-row items-center justify-center gap-2 rounded-2xl bg-red-950/40 border border-red-900/50 py-3 active:bg-red-900/60">
              <Ionicons name="log-out-outline" size={18} color="#F87171" />
              <Text className="text-sm font-semibold text-red-400">Log out</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
