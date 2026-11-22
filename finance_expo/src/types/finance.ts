export type TransactionType = 'income' | 'expense';
export type CurrencyCode = 'MMK' | 'USD';

export type UserProfile = {
  id: string;
  email: string;
  name?: string | null;
  currency: CurrencyCode;
};

export type AuthResponse = {
  token: string;
  user: UserProfile;
};

export type Transaction = {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string;
  note?: string | null;
  createdAt: string;
};

export type Budget = {
  id: string;
  userId: string;
  category: string;
  monthlyLimit: number;
  month: string;
  spent: number;
};

export type MonthSummary = {
  income: number;
  expenses: number;
  balance: number;
  month: string;
};

export type TransactionFilters = {
  type?: TransactionType | 'all';
  category?: string;
  from?: string;
  to?: string;
};
