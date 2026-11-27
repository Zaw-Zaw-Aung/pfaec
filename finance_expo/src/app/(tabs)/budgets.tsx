import { MaterialCommunityIcons, Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { getCategoryIconName } from '@/constants/categories';
import { usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { formatCurrency } from '@/utils/currency';
import { toISODate } from '@/utils/dates';
import { getErrorMessage } from '@/utils/errors';
import type { Transaction } from '@/types/finance';

type PeriodType = 'Week' | 'Month' | 'Year' | 'Period';
type TabType = 'expense' | 'income';

export default function ChartsScreen() {
  const insets = useSafeAreaInsets();
  const { currency, resolvedTheme, triggerFeedback } = usePreferences();
  const isDark = resolvedTheme === 'dark';

  const [activeTab, setActiveTab] = useState<TabType>('expense');
  const [periodType, setPeriodType] = useState<PeriodType>('Month');
  const [menuOpen, setMenuOpen] = useState(false);

  // Date selection state
  const [currentDate, setCurrentDate] = useState(new Date());
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Compute date range based on periodType and currentDate
  const dateRange = useMemo(() => {
    const y = currentDate.getFullYear();
    const m = currentDate.getMonth();

    if (periodType === 'Week') {
      const day = currentDate.getDay(); // 0 is Sunday
      const diffToMonday = day === 0 ? -6 : 1 - day;
      const start = new Date(y, m, currentDate.getDate() + diffToMonday);
      const end = new Date(y, m, currentDate.getDate() + diffToMonday + 6);
      return {
        from: toISODate(start),
        to: toISODate(end),
        label: `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`,
        prevLabel: '',
        nextLabel: '',
      };
    }

    if (periodType === 'Year') {
      const start = new Date(y, 0, 1);
      const end = new Date(y, 11, 31);
      return {
        from: toISODate(start),
        to: toISODate(end),
        label: `${y}`,
        prevLabel: `${y - 1}`,
        nextLabel: `${y + 1}`,
      };
    }

    // Month (default)
    const start = new Date(y, m, 1);
    const end = new Date(y, m + 1, 0);
    const prev = new Date(y, m - 1, 1);
    const next = new Date(y, m + 1, 1);
    return {
      from: toISODate(start),
      to: toISODate(end),
      label: start.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      prevLabel: prev.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
      nextLabel: next.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    };
  }, [currentDate, periodType]);

  function shiftPeriod(delta: number) {
    const next = new Date(currentDate);
    if (periodType === 'Week') {
      next.setDate(next.getDate() + delta * 7);
    } else if (periodType === 'Year') {
      next.setFullYear(next.getFullYear() + delta);
    } else {
      next.setMonth(next.getMonth() + delta);
    }
    setCurrentDate(next);
  }

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const data = await financeApi.getTransactions({
        from: dateRange.from,
        to: dateRange.to,
      });
      setTransactions(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load chart data.'));
    } finally {
      setRefreshing(false);
    }
  }, [dateRange.from, dateRange.to]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  // Group by category for the activeTab
  const breakdown = useMemo(() => {
    const filtered = transactions.filter((t) => t.type === activeTab);
    const total = filtered.reduce((sum, t) => sum + t.amount, 0);

    const map = new Map<string, number>();
    for (const t of filtered) {
      map.set(t.category, (map.get(t.category) || 0) + t.amount);
    }

    const items = Array.from(map.entries())
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: total > 0 ? (amount / total) * 100 : 0,
        icon: getCategoryIconName(category),
      }))
      .sort((a, b) => b.amount - a.amount);

    return { total, items, count: filtered.length };
  }, [transactions, activeTab]);

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <StatusBar style={isDark ? 'light' : 'dark'} />

      {/* Header Bar matching Image 1 */}
      <View
        style={{ paddingTop: Math.max(insets.top, 10) }}
        className="flex-row items-center justify-between border-b border-zinc-200/70 dark:border-zinc-800/60 bg-[#F2F2F4] dark:bg-[#121212] px-4 pb-3">
        {/* Placeholder for left balance */}
        <View className="w-10" />

        {/* Center: Segmented Toggle (Expenses | Income) */}
        <View className="flex-row rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100/80 dark:bg-zinc-900/90 p-0.5">
          <Pressable
            onPress={() => {
              triggerFeedback('tap');
              setActiveTab('expense');
            }}
            className={`rounded-lg px-5 py-1.5 ${
              activeTab === 'expense' ? 'bg-zinc-900 dark:bg-white' : 'bg-transparent'
            }`}>
            <Text
              className={`text-sm font-semibold ${
                activeTab === 'expense' ? 'text-white dark:text-black' : 'text-zinc-600 dark:text-zinc-300'
              }`}>
              Expenses
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerFeedback('tap');
              setActiveTab('income');
            }}
            className={`rounded-lg px-5 py-1.5 ${
              activeTab === 'income' ? 'bg-zinc-900 dark:bg-white' : 'bg-transparent'
            }`}>
            <Text
              className={`text-sm font-semibold ${
                activeTab === 'income' ? 'text-white dark:text-black' : 'text-zinc-600 dark:text-zinc-300'
              }`}>
              Income
            </Text>
          </Pressable>
        </View>

        {/* Right: Period Dropdown Button */}
        <Pressable
          hitSlop={8}
          onPress={() => {
            triggerFeedback('tap');
            setMenuOpen(true);
          }}
          className="h-10 w-10 items-center justify-center rounded-full active:bg-zinc-200 dark:active:bg-zinc-800">
          <MaterialCommunityIcons name="calendar-month-outline" size={24} color={isDark ? '#FFFFFF' : '#18181B'} />
        </Pressable>
      </View>

      {/* Subheader Date Navigation Bar: < Dec 2025 Jan 2026 > */}
      <View className="flex-row items-center justify-between border-b border-zinc-200/40 dark:border-zinc-800/40 bg-[#F2F2F4] dark:bg-[#121212] px-4 py-3">
        <Pressable
          hitSlop={12}
          onPress={() => {
            triggerFeedback('tap');
            shiftPeriod(-1);
          }}
          className="h-8 w-8 items-center justify-center">
          <Ionicons name="chevron-back" size={20} color={isDark ? '#FFFFFF' : '#18181B'} />
        </Pressable>

        <View className="flex-row items-center justify-center gap-6">
          {dateRange.prevLabel ? (
            <Pressable onPress={() => {
              triggerFeedback('tap');
              shiftPeriod(-1);
            }}>
              <Text className="text-sm font-medium text-zinc-500">
                {dateRange.prevLabel}
              </Text>
            </Pressable>
          ) : null}
          <Text className="text-sm font-bold text-zinc-900 dark:text-white tracking-wide">
            {dateRange.label}
          </Text>
          {dateRange.nextLabel ? (
            <Pressable onPress={() => {
              triggerFeedback('tap');
              shiftPeriod(1);
            }}>
              <Text className="text-sm font-medium text-zinc-500">
                {dateRange.nextLabel}
              </Text>
            </Pressable>
          ) : null}
        </View>

        <Pressable
          hitSlop={12}
          onPress={() => {
            triggerFeedback('tap');
            shiftPeriod(1);
          }}
          className="h-8 w-8 items-center justify-center">
          <Ionicons name="chevron-forward" size={20} color={isDark ? '#FFFFFF' : '#18181B'} />
        </Pressable>
      </View>

      {/* Main Body Content */}
      <ScrollView
        className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]"
        contentContainerStyle={{ flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor="#14B8A6"
            colors={['#0F766E']}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
          />
        }>
        {error ? (
          <View className="m-4 rounded-xl bg-red-50 dark:bg-red-950/40 p-3 border border-red-200 dark:border-red-900/50">
            <Text className="text-center text-xs text-rose-600 dark:text-red-400">{error}</Text>
          </View>
        ) : null}

        {breakdown.count === 0 ? (
          /* Exact "No records" Center Empty State from Image 1 */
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
          /* Breakdown list of categories */
          <View className="p-4 pb-24">
            {/* Total Card */}
            <View className="mb-4 rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/90 p-4 border border-zinc-200 dark:border-zinc-800">
              <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                Total {activeTab === 'expense' ? 'Expenses' : 'Income'}
              </Text>
              <Text
                className={`mt-1 text-2xl font-bold ${
                  activeTab === 'expense' ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'
                }`}>
                {formatCurrency(breakdown.total, currency)}
              </Text>
            </View>

            {/* Category breakdown bars */}
            <View className="gap-3">
              {breakdown.items.map((item) => (
                <View
                  key={item.category}
                  className="rounded-2xl bg-zinc-100/80 dark:bg-zinc-900/60 p-3.5 border border-zinc-200/80 dark:border-zinc-800/80">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-3">
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800 border border-zinc-300/80 dark:border-zinc-700/80">
                        <MaterialCommunityIcons
                          name={item.icon}
                          size={20}
                          color={isDark ? '#FFFFFF' : '#18181B'}
                        />
                      </View>
                      <View>
                        <Text className="text-sm font-semibold text-zinc-900 dark:text-white">
                          {item.category}
                        </Text>
                        <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                          {item.percentage.toFixed(1)}%
                        </Text>
                      </View>
                    </View>
                    <Text className="text-sm font-bold text-zinc-900 dark:text-white">
                      {formatCurrency(item.amount, currency)}
                    </Text>
                  </View>

                  {/* Progress Bar */}
                  <View className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <View
                      style={{ width: `${Math.min(item.percentage, 100)}%` }}
                      className={`h-full rounded-full ${
                        activeTab === 'expense' ? 'bg-red-500' : 'bg-emerald-500'
                      }`}
                    />
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Period Dropdown Popup Menu matching Image 1 */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}>
        <Pressable
          onPress={() => setMenuOpen(false)}
          className="flex-1 bg-black/50">
          <View
            style={{
              top: Math.max(insets.top, 10) + 40,
              right: 16,
            }}
            className="absolute min-w-[140px] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] py-2 shadow-2xl">
            {(['Week', 'Month', 'Year', 'Period'] as const).map((period) => {
              const isSelected = periodType === period;
              return (
                <Pressable
                  key={period}
                  onPress={() => {
                    triggerFeedback('tap');
                    setPeriodType(period);
                    setMenuOpen(false);
                  }}
                  className="flex-row items-center justify-between px-4 py-2.5 active:bg-zinc-200 dark:active:bg-zinc-800">
                  <Text
                    className={`text-sm font-medium ${
                      isSelected ? 'text-zinc-900 dark:text-white' : 'text-zinc-600 dark:text-zinc-300'
                    }`}>
                    {period}
                  </Text>
                  {isSelected ? (
                    <Ionicons name="checkmark" size={18} color="#EAB308" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}
