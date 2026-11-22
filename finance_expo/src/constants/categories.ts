import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { TransactionType } from '@/types/finance';

export type CategoryItem = {
  id: string;
  label: string;
  icon: string;
  color?: string;
};

export const DEFAULT_EXPENSE_ITEMS: CategoryItem[] = [
  { id: 'Shopping', label: 'Shopping', icon: 'cart-outline', color: '#F59E0B' },
  { id: 'Food', label: 'Food', icon: 'silverware-fork-knife', color: '#10B981' },
  { id: 'Phone', label: 'Phone', icon: 'cellphone', color: '#F43F5E' },
  { id: 'Entertainment', label: 'Entertainment', icon: 'gamepad-variant-outline', color: '#22C55E' },
  { id: 'Education', label: 'Education', icon: 'school-outline', color: '#F97316' },
  { id: 'Beauty', label: 'Beauty', icon: 'content-cut', color: '#EF4444' },
  { id: 'Sports', label: 'Sports', icon: 'run', color: '#A855F7' },
  { id: 'Social', label: 'Social', icon: 'account-group-outline', color: '#0EA5E9' },
  { id: 'Transportation', label: 'Transportation', icon: 'bus', color: '#FB923C' },
  { id: 'Clothing', label: 'Clothing', icon: 'tshirt-crew-outline', color: '#FDBA74' },
  { id: 'Car', label: 'Car', icon: 'car-outline', color: '#3B82F6' },
  { id: 'Alcohol', label: 'Alcohol', icon: 'glass-wine', color: '#EC4899' },
  { id: 'Cigarettes', label: 'Cigarettes', icon: 'smoking', color: '#64748B' },
  { id: 'Electronics', label: 'Electronics', icon: 'monitor', color: '#6366F1' },
  { id: 'Travel', label: 'Travel', icon: 'airplane', color: '#14B8A6' },
  { id: 'Health', label: 'Health', icon: 'heart-pulse', color: '#EF4444' },
  { id: 'Pets', label: 'Pets', icon: 'paw-outline', color: '#F59E0B' },
  { id: 'Repairs', label: 'Repairs', icon: 'wrench-outline', color: '#8B5CF6' },
  { id: 'Housing', label: 'Housing', icon: 'home-outline', color: '#06B6D4' },
  { id: 'Home', label: 'Home', icon: 'sofa-outline', color: '#3B82F6' },
  { id: 'Gifts', label: 'Gifts', icon: 'gift-outline', color: '#EC4899' },
  { id: 'Donations', label: 'Donations', icon: 'hand-heart-outline', color: '#F43F5E' },
  { id: 'Lottery', label: 'Lottery', icon: 'dice-5-outline', color: '#84CC16' },
  { id: 'Snacks', label: 'Snacks', icon: 'cupcake', color: '#F59E0B' },
  { id: 'Kids', label: 'Kids', icon: 'baby-face-outline', color: '#38BDF8' },
  { id: 'Vegetables', label: 'Vegetables', icon: 'carrot', color: '#10B981' },
  { id: 'Fruits', label: 'Fruits', icon: 'fruit-cherries', color: '#F43F5E' },
  { id: 'Settings', label: 'Settings', icon: 'cog-outline', color: '#71717A' },
];

export const DEFAULT_INCOME_ITEMS: CategoryItem[] = [
  { id: 'Salary', label: 'Salary', icon: 'cash-multiple', color: '#F59E0B' },
  { id: 'Investments', label: 'Investments', icon: 'chart-line', color: '#F43F5E' },
  { id: 'Part-Time', label: 'Part-Time', icon: 'clock-outline', color: '#10B981' },
  { id: 'Bonus', label: 'Bonus', icon: 'star-outline', color: '#22C55E' },
  { id: 'Others', label: 'Others', icon: 'dots-horizontal', color: '#F97316' },
];

export const DEFAULT_TRANSFER_ITEMS: CategoryItem[] = [
  { id: 'Bank Transfer', label: 'Bank Transfer', icon: 'bank-transfer', color: '#3B82F6' },
  { id: 'Card to Cash', label: 'Card to Cash', icon: 'credit-card-outline', color: '#0EA5E9' },
  { id: 'E-Wallet', label: 'E-Wallet', icon: 'wallet-outline', color: '#10B981' },
  { id: 'Savings', label: 'Savings', icon: 'piggy-bank-outline', color: '#EC4899' },
  { id: 'Other Transfer', label: 'Other', icon: 'swap-horizontal', color: '#71717A' },
];

export const LEGACY_BURMESE_MAP: Record<string, string> = {
  အစားအသောက်: 'Food',
  ယာဉ်ခ: 'Transportation',
  အိမ်လခ: 'Housing',
  ဓာတ်အားခ: 'Repairs',
  ကျန်းမာရေး: 'Health',
  ပညာရေး: 'Education',
  ဈေးဝယ်: 'Shopping',
  ဖျော်ဖြေရေး: 'Entertainment',
  လစာ: 'Salary',
  စီးပွားရေး: 'Investments',
  ရင်းနှီးမြှုပ်နှံမှု: 'Investments',
  လက်ဆောင်: 'Bonus',
  အခြား: 'Others',
};

// Memory cache for categories with fallbacks
let runtimeExpenseItems: CategoryItem[] = [...DEFAULT_EXPENSE_ITEMS];
let runtimeIncomeItems: CategoryItem[] = [...DEFAULT_INCOME_ITEMS];

export async function loadStoredCategories(): Promise<{ expense: CategoryItem[]; income: CategoryItem[] }> {
  try {
    let raw: string | null = null;
    if (Platform.OS === 'web') {
      raw = typeof localStorage !== 'undefined' ? localStorage.getItem('user_categories') : null;
    } else {
      raw = await SecureStore.getItemAsync('user_categories');
    }

    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.expense)) runtimeExpenseItems = parsed.expense;
      if (Array.isArray(parsed.income)) runtimeIncomeItems = parsed.income;
    }
  } catch (e) {
    console.error('Failed to load stored categories:', e);
  }
  return { expense: runtimeExpenseItems, income: runtimeIncomeItems };
}

export async function saveStoredCategories(expense: CategoryItem[], income: CategoryItem[]): Promise<void> {
  runtimeExpenseItems = expense;
  runtimeIncomeItems = income;
  const payload = JSON.stringify({ expense, income });
  try {
    if (Platform.OS === 'web') {
      localStorage.setItem('user_categories', payload);
    } else {
      await SecureStore.setItemAsync('user_categories', payload);
    }
  } catch (e) {
    console.error('Failed to save categories:', e);
  }
}

export function categoryItemsFor(type: 'expense' | 'income' | 'transfer'): CategoryItem[] {
  if (type === 'income') return runtimeIncomeItems;
  if (type === 'transfer') return DEFAULT_TRANSFER_ITEMS;
  return runtimeExpenseItems;
}

export function categoriesFor(type: TransactionType): readonly string[] {
  return type === 'income'
    ? runtimeIncomeItems.map((c) => c.label)
    : runtimeExpenseItems.map((c) => c.label);
}

export const ALL_CATEGORIES = [
  ...new Set([
    ...DEFAULT_EXPENSE_ITEMS.map((c) => c.label),
    ...DEFAULT_INCOME_ITEMS.map((c) => c.label),
    ...Object.keys(LEGACY_BURMESE_MAP),
  ]),
];

export function getCategoryIconName(category: string): any {
  const normalized = LEGACY_BURMESE_MAP[category] || category;
  const match =
    runtimeExpenseItems.find((c) => c.label.toLowerCase() === normalized.toLowerCase()) ||
    runtimeIncomeItems.find((c) => c.label.toLowerCase() === normalized.toLowerCase()) ||
    DEFAULT_TRANSFER_ITEMS.find((c) => c.label.toLowerCase() === normalized.toLowerCase());
  return match?.icon || 'tag-outline';
}

export function getCategoryColor(category: string): string {
  const normalized = LEGACY_BURMESE_MAP[category] || category;
  const match =
    runtimeExpenseItems.find((c) => c.label.toLowerCase() === normalized.toLowerCase()) ||
    runtimeIncomeItems.find((c) => c.label.toLowerCase() === normalized.toLowerCase()) ||
    DEFAULT_TRANSFER_ITEMS.find((c) => c.label.toLowerCase() === normalized.toLowerCase());
  return match?.color || '#0F766E';
}
