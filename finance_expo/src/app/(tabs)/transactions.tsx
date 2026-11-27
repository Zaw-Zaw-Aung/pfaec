import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText as Text } from '@/components/ui/app-text';
import { usePreferences } from '@/context/preferences-context';
import { financeApi } from '@/services/api';
import { exportReport } from '@/utils/report-export';
import { formatCurrency } from '@/utils/currency';
import { currentMonthKey, getMonthParts, MONTH_NAMES_SHORT, monthBounds } from '@/utils/dates';
import { getErrorMessage } from '@/utils/errors';
import { Alert } from '@/services/app-alert';
import type { Budget, CurrencyCode, Transaction } from '@/types/finance';

type Scope = 'month' | 'all';
type ExportFormat = 'csv' | 'pdf';
type MonthlyRow = { month: string; label: string; income: number; expenses: number; balance: number };

function monthLabel(monthKey: string) {
  const { monthShort, year } = getMonthParts(monthKey);
  return `${monthShort} ${year}`;
}

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const { currency, resolvedTheme, accent, accentFill, triggerFeedback } = usePreferences();
  const isDark = resolvedTheme === 'dark';
  const [scope, setScope] = useState<Scope>('month');
  const [month, setMonth] = useState(currentMonthKey());
  const [pickerYear, setPickerYear] = useState(Number(currentMonthKey().slice(0, 4)));
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);

  const selectedMonth = useMemo(() => getMonthParts(month), [month]);
  const periodLabel = scope === 'all' ? 'All time' : monthLabel(month);

  const load = useCallback(async () => {
    try {
      setError(null);
      const range = scope === 'month' ? monthBounds(month) : {};
      const [nextTransactions, nextBudgets] = await Promise.all([
        financeApi.getTransactions(range),
        financeApi.getBudgets(month),
      ]);
      setTransactions(nextTransactions);
      setBudgets(nextBudgets);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load reports.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [month, scope]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  const report = useMemo(() => {
    const income = transactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const expenses = transactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    const byMonth = new Map<string, { income: number; expenses: number }>();
    transactions.forEach((item) => {
      const key = item.date.slice(0, 7);
      const row = byMonth.get(key) ?? { income: 0, expenses: 0 };
      if (item.type === 'income') row.income += item.amount;
      else row.expenses += item.amount;
      byMonth.set(key, row);
    });
    const monthlyRows: MonthlyRow[] = Array.from(byMonth.entries())
      .map(([key, row]) => ({ month: key, label: monthLabel(key), ...row, balance: row.income - row.expenses }))
      .sort((a, b) => b.month.localeCompare(a.month));
    return { income, expenses, balance: income - expenses, monthlyRows };
  }, [transactions]);

  const budget = useMemo(() => {
    const total = budgets.reduce((sum, item) => sum + item.monthlyLimit, 0);
    const spent = budgets.reduce((sum, item) => sum + item.spent, 0);
    const ratio = total > 0 ? Math.min(spent / total, 1) : 0;
    return {
      total,
      spent,
      remaining: Math.max(total - spent, 0),
      percent: Math.round(ratio * 100),
      width: `${ratio * 100}%`,
      over: spent > total && total > 0,
    };
  }, [budgets]);

  function chooseMonth(monthIndex: number) {
    triggerFeedback('tap');
    setMonth(`${pickerYear}-${String(monthIndex + 1).padStart(2, '0')}`);
    setScope('month');
    setMonthPickerOpen(false);
  }

  async function handleExport(format: ExportFormat) {
    triggerFeedback('tap');
    setExporting(format);
    try {
      await exportReport({
        periodLabel,
        currency,
        transactions,
        monthlyRows: report.monthlyRows,
        income: report.income,
        expenses: report.expenses,
        balance: report.balance,
        budgets,
      }, format);
      setExportOpen(false);
      triggerFeedback('success');
      Alert.alert('Report ready', `Your ${format.toUpperCase()} report is ready to save or share.`);
    } catch (err) {
      triggerFeedback('error');
      Alert.alert('Export failed', getErrorMessage(err, 'Please try again.'));
    } finally {
      setExporting(null);
    }
  }

  return (
    <View className="flex-1 bg-[#F2F2F4] dark:bg-[#121212]">
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={{ paddingTop: Math.max(insets.top, 12) }} className="border-b border-zinc-200/70 dark:border-zinc-800/70 bg-[#F2F2F4] dark:bg-[#121212] px-5 pb-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-[28px] font-bold tracking-tight text-zinc-900 dark:text-white">Reports</Text>
          <Pressable onPress={() => { triggerFeedback('tap'); setExportOpen(true); }} accessibilityRole="button" accessibilityLabel="Export report" style={{ backgroundColor: `${accentFill}20`, borderColor: `${accent}66` }} className="flex-row items-center rounded-xl border px-3 py-2 active:opacity-70">
            <Ionicons name="share-outline" size={17} color={accent} />
            <Text style={{ color: accent }} className="ml-1.5 text-xs font-bold">Export</Text>
          </Pressable>
        </View>
        <View className="mt-3 flex-row items-center">
          <Pressable onPress={() => { triggerFeedback('tap'); setPickerYear(Number(selectedMonth.year)); setMonthPickerOpen(true); }} style={scope === 'month' ? { backgroundColor: accentFill } : undefined} className={`rounded-xl px-3.5 py-2 ${scope === 'month' ? '' : 'bg-zinc-200 dark:bg-zinc-900'}`}>
            <View className="flex-row items-center"><Text className={`text-sm font-semibold ${scope === 'month' ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'}`}>{monthLabel(month)}</Text><Ionicons name="chevron-down" size={15} color={scope === 'month' ? '#FFFFFF' : (isDark ? '#A1A1AA' : '#71717A')} /></View>
          </Pressable>
          <Pressable onPress={() => { triggerFeedback('tap'); setScope('all'); }} style={scope === 'all' ? { backgroundColor: accentFill } : undefined} className={`ml-2 rounded-xl px-3.5 py-2 ${scope === 'all' ? '' : 'bg-zinc-200 dark:bg-zinc-900'}`}><Text className={`text-sm font-semibold ${scope === 'all' ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'}`}>All</Text></Pressable>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: Math.max(insets.bottom, 24) + 74 }} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} tintColor={accent} colors={[accentFill]} onRefresh={() => { setRefreshing(true); void load(); }} />}>
        {error ? <View className="mb-4 rounded-2xl border border-red-900/60 bg-red-950/30 px-4 py-3"><Text className="text-sm text-rose-600 dark:text-red-300">{error}</Text></View> : null}
        <View className="overflow-hidden rounded-[26px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5">
          <View className="flex-row items-center justify-between"><Text className="text-xs font-semibold uppercase tracking-[1.5px] text-zinc-500">Total balance</Text><View className="rounded-full bg-zinc-200 dark:bg-zinc-800 px-2.5 py-1"><Text className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">{periodLabel}</Text></View></View>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.64} style={{ fontVariant: ['tabular-nums'] }} className={`mt-2 text-[34px] font-bold tracking-tight ${report.balance < 0 ? 'text-rose-600 dark:text-red-300' : 'text-zinc-900 dark:text-white'}`}>{formatCurrency(report.balance, currency)}</Text>
          <View className="mt-5 flex-row border-t border-zinc-200 dark:border-zinc-800 pt-4">
            <View className="flex-1 border-r border-zinc-200 dark:border-zinc-800 pr-4"><View className="flex-row items-center"><View className="h-2 w-2 rounded-full bg-rose-400" /><Text className="ml-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Expenses</Text></View><Text style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit className="mt-1 text-xl font-bold text-rose-600 dark:text-rose-300">{formatCurrency(report.expenses, currency)}</Text></View>
            <View className="flex-1 pl-4"><View className="flex-row items-center"><View className="h-2 w-2 rounded-full bg-emerald-400" /><Text className="ml-2 text-xs font-medium text-zinc-500 dark:text-zinc-400">Income</Text></View><Text style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-300">{formatCurrency(report.income, currency)}</Text></View>
          </View>
        </View>

        <View className="mt-5 rounded-[22px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-4">
          <View className="flex-row items-start justify-between"><View><Text className="text-base font-bold text-zinc-900 dark:text-white">Monthly budget</Text><Text className="mt-0.5 text-xs text-zinc-500">{monthLabel(month)}</Text></View><Text style={budget.over ? undefined : { color: accent }} className={`text-sm font-bold ${budget.over ? 'text-rose-600 dark:text-rose-300' : ''}`}>{budget.percent}%</Text></View>
          <View className="mt-4 h-2.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"><View style={{ width: budget.width, backgroundColor: budget.over ? '#FB7185' : accentFill }} className="h-full rounded-full" /></View>
          <View className="mt-4 flex-row justify-between"><Metric label="Budget" value={formatCurrency(budget.total, currency)} tone="text-zinc-800 dark:text-zinc-100" /><Metric label="Expenses" value={formatCurrency(budget.spent, currency)} tone="text-rose-600 dark:text-rose-300" centered /><Metric label="Remaining" value={formatCurrency(budget.remaining, currency)} tone="text-emerald-600 dark:text-emerald-300" right /></View>
        </View>

        {loading ? <View className="items-center py-16"><ActivityIndicator color={accent} /></View> : report.monthlyRows.length === 0 ? <EmptyReport isDark={isDark} /> : <Overview rows={report.monthlyRows} currency={currency} />}
      </ScrollView>

      <Modal visible={monthPickerOpen} transparent animationType="fade" onRequestClose={() => setMonthPickerOpen(false)}><Pressable onPress={() => setMonthPickerOpen(false)} className="flex-1 items-center justify-center bg-black/70 px-5"><Pressable onPress={(event) => event.stopPropagation()} className="w-full max-w-sm rounded-[28px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] p-5"><View className="flex-row items-center justify-between border-b border-zinc-200 dark:border-zinc-800 pb-4"><Pressable onPress={() => setPickerYear((year) => year - 1)} className="h-9 w-9 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800"><Ionicons name="chevron-back" size={18} color={isDark ? '#FFFFFF' : '#18181B'} /></Pressable><Text className="text-lg font-bold text-zinc-900 dark:text-white">{pickerYear}</Text><Pressable onPress={() => setPickerYear((year) => year + 1)} className="h-9 w-9 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800"><Ionicons name="chevron-forward" size={18} color={isDark ? '#FFFFFF' : '#18181B'} /></Pressable></View><View className="mt-4 flex-row flex-wrap justify-between">{MONTH_NAMES_SHORT.map((name, index) => { const isSelected = month === `${pickerYear}-${String(index + 1).padStart(2, '0')}`; return <Pressable key={name} onPress={() => chooseMonth(index)} style={isSelected ? { backgroundColor: accentFill } : undefined} className={`mb-2 w-[30%] items-center rounded-xl py-3 ${isSelected ? '' : 'bg-zinc-200 dark:bg-zinc-800'}`}><Text className={`text-sm font-semibold ${isSelected ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'}`}>{name}</Text></Pressable>; })}</View></Pressable></Pressable></Modal>

      <Modal visible={exportOpen} transparent animationType="slide" onRequestClose={() => setExportOpen(false)}><Pressable onPress={() => setExportOpen(false)} className="flex-1 justify-end bg-black/65"><Pressable onPress={(event) => event.stopPropagation()} style={{ paddingBottom: Math.max(insets.bottom, 18) }} className="rounded-t-[30px] border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B] px-5 pt-3"><View className="mb-5 h-1 w-10 self-center rounded-full bg-zinc-300 dark:bg-zinc-700" /><Text className="text-xl font-bold text-zinc-900 dark:text-white">Export report</Text><Text className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{periodLabel} • save or share a formatted copy</Text><ExportOption format="csv" exporting={exporting} onPress={handleExport} isDark={isDark} /><ExportOption format="pdf" exporting={exporting} onPress={handleExport} isDark={isDark} /><Pressable disabled={!!exporting} onPress={() => { triggerFeedback('tap'); setExportOpen(false); }} className="my-4 items-center py-3"><Text className="font-semibold text-zinc-500 dark:text-zinc-400">Cancel</Text></Pressable></Pressable></Pressable></Modal>
    </View>
  );
}

function Metric({ label, value, tone, centered, right }: { label: string; value: string; tone: string; centered?: boolean; right?: boolean }) {
  return <View className={centered ? 'items-center' : right ? 'items-end' : ''}><Text className="text-[11px] font-medium uppercase tracking-wide text-zinc-500">{label}</Text><Text style={{ fontVariant: ['tabular-nums'] }} className={`mt-1 text-sm font-semibold ${tone}`}>{value}</Text></View>;
}

function EmptyReport({ isDark }: { isDark: boolean }) {
  return <View className="items-center px-8 py-14"><View className="h-14 w-14 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-900"><MaterialCommunityIcons name="chart-box-outline" size={28} color={isDark ? '#A1A1AA' : '#71717A'} /></View><Text className="mt-4 text-base font-semibold text-zinc-800 dark:text-zinc-200">Nothing to report yet</Text><Text className="mt-1 text-center text-sm leading-5 text-zinc-500">Transactions in this period will appear here as a simple monthly overview.</Text></View>;
}

function Overview({ rows, currency }: { rows: MonthlyRow[]; currency: CurrencyCode }) {
  return <View className="mt-6 overflow-hidden rounded-[22px] border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#18181B]"><View className="flex-row items-center justify-between px-4 pb-3 pt-4"><View><Text className="text-base font-bold text-zinc-900 dark:text-white">Monthly overview</Text><Text className="mt-0.5 text-xs text-zinc-500">Income, expenses, and balance</Text></View><Text className="text-xs font-medium text-zinc-500">{rows.length} {rows.length === 1 ? 'month' : 'months'}</Text></View><View className="flex-row border-y border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/50 px-4 py-2.5"><Text className="flex-1 text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Month</Text><Text className="w-[24%] text-right text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Expenses</Text><Text className="w-[24%] text-right text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Income</Text><Text className="w-[24%] text-right text-[10px] font-semibold uppercase tracking-wide text-zinc-500">Balance</Text></View>{rows.map((row, index) => <View key={row.month} className={`flex-row items-center px-4 py-4 ${index < rows.length - 1 ? 'border-b border-zinc-200/70 dark:border-zinc-800/80' : ''}`}><Text className="flex-1 text-sm font-semibold text-zinc-800 dark:text-zinc-200">{row.label}</Text><Cell value={formatCurrency(row.expenses, currency)} tone="text-rose-600 dark:text-rose-300" /><Cell value={formatCurrency(row.income, currency)} tone="text-emerald-600 dark:text-emerald-300" /><Cell value={formatCurrency(row.balance, currency)} tone={row.balance < 0 ? 'text-rose-600 dark:text-rose-300' : 'text-zinc-800 dark:text-zinc-100'} bold /></View>)}</View>;
}

function Cell({ value, tone, bold }: { value: string; tone: string; bold?: boolean }) {
  return <Text style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit className={`w-[24%] text-right text-xs ${bold ? 'font-bold' : 'font-medium'} ${tone}`}>{value}</Text>;
}

function ExportOption({ format, exporting, onPress, isDark }: { format: ExportFormat; exporting: ExportFormat | null; onPress: (format: ExportFormat) => void; isDark: boolean }) {
  const { accent } = usePreferences();
  const isCsv = format === 'csv';
  return <Pressable disabled={!!exporting} onPress={() => void onPress(format)} className="mt-3 flex-row items-center rounded-2xl bg-zinc-200 dark:bg-zinc-800 p-4 active:bg-zinc-300 dark:active:bg-zinc-700"><View className={`h-11 w-11 items-center justify-center rounded-xl ${isCsv ? 'bg-emerald-500/15' : 'bg-rose-500/15'}`}><MaterialCommunityIcons name={isCsv ? 'file-delimited-outline' : 'file-pdf-box'} size={23} color={isCsv ? (isDark ? '#6EE7B7' : '#059669') : (isDark ? '#FDA4AF' : '#E11D48')} /></View><View className="ml-3 flex-1"><Text className="font-bold text-zinc-900 dark:text-white">{isCsv ? 'CSV spreadsheet' : 'PDF summary'}</Text><Text className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{isCsv ? 'Transactions and monthly summary' : 'Clean overview ready to save or share'}</Text></View>{exporting === format ? <ActivityIndicator color={accent} /> : <Ionicons name="chevron-forward" size={20} color={isDark ? '#A1A1AA' : '#71717A'} />}</Pressable>;
}
