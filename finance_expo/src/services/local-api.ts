import { ALL_CATEGORIES } from '@/constants/categories';
import { currentMonthKey, isInRange } from '@/utils/dates';
import type {
  AuthResponse,
  Budget,
  CurrencyCode,
  MonthSummary,
  Transaction,
  TransactionFilters,
  TransactionType,
  UserProfile,
} from '@/types/finance';

type LocalUser = UserProfile & { password: string };

type LocalDb = {
  users: LocalUser[];
  transactions: Transaction[];
  budgets: Omit<Budget, 'spent'>[];
};

const DB_KEY = 'finance_local_db_v1';
const memoryStore = new Map<string, string>();

const emptyDb = (): LocalDb => ({ users: [], transactions: [], budgets: [] });

function storageGet(key: string): string | null {
  try {
    if (typeof localStorage !== 'undefined') {
      return localStorage.getItem(key);
    }
  } catch {
    // Fall through to in-memory storage on native/web without localStorage.
  }
  return memoryStore.get(key) ?? null;
}

function storageSet(key: string, value: string) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Fall through to in-memory storage.
  }
  memoryStore.set(key, value);
}

function readDb(): LocalDb {
  try {
    const raw = storageGet(DB_KEY);
    if (!raw) return emptyDb();
    return { ...emptyDb(), ...JSON.parse(raw) } as LocalDb;
  } catch {
    return emptyDb();
  }
}

function writeDb(db: LocalDb) {
  storageSet(DB_KEY, JSON.stringify(db));
}

function createId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function parseToken(token?: string | null): string | null {
  if (!token?.startsWith('local.')) return null;
  return token.split('.')[1] ?? null;
}

function requireUser(token?: string | null): LocalUser {
  const userId = parseToken(token);
  const db = readDb();
  const user = db.users.find((item) => item.id === userId);
  if (!user) {
    throw Object.assign(new Error('Session expired. Please log in again.'), { status: 401 });
  }
  return user;
}

function publicUser(user: LocalUser): UserProfile {
  const { password: _password, ...profile } = user;
  return profile;
}

function spentFor(db: LocalDb, userId: string, category: string, month: string) {
  return db.transactions
    .filter(
      (item) =>
        item.userId === userId &&
        item.type === 'expense' &&
        item.category === category &&
        item.date.startsWith(month),
    )
    .reduce((sum, item) => sum + item.amount, 0);
}

export const localApi = {
  register(payload: { email: string; password: string; name?: string }): AuthResponse {
    const db = readDb();
    const email = payload.email.trim().toLowerCase();
    if (db.users.some((user) => user.email === email)) {
      throw Object.assign(new Error('An account with this email already exists.'), { status: 409 });
    }
    const user: LocalUser = {
      id: createId('usr'),
      email,
      name: payload.name?.trim() || email.split('@')[0],
      password: payload.password,
      currency: 'MMK',
    };
    db.users.push(user);
    writeDb(db);
    return { token: `local.${user.id}.${Date.now()}`, user: publicUser(user) };
  },

  login(payload: { email: string; password: string }): AuthResponse {
    const db = readDb();
    const email = payload.email.trim().toLowerCase();
    const user = db.users.find((item) => item.email === email && item.password === payload.password);
    if (!user) {
      throw Object.assign(new Error('Invalid email or password.'), { status: 401 });
    }
    return { token: `local.${user.id}.${Date.now()}`, user: publicUser(user) };
  },

  me(token?: string | null): UserProfile {
    return publicUser(requireUser(token));
  },

  updateProfile(
    token: string | null,
    patch: Partial<Pick<UserProfile, 'currency' | 'name' | 'gender' | 'avatarUri'>>,
  ): UserProfile {
    const user = requireUser(token);
    const db = readDb();
    const next = db.users.find((item) => item.id === user.id);
    if (!next) throw new Error('User not found.');
    if (patch.currency) next.currency = patch.currency;
    if (patch.name !== undefined) next.name = patch.name;
    if (patch.gender !== undefined) next.gender = patch.gender;
    if (patch.avatarUri !== undefined) next.avatarUri = patch.avatarUri;
    writeDb(db);
    return publicUser(next);
  },

  listTransactions(token: string | null, filters: TransactionFilters = {}): Transaction[] {
    const user = requireUser(token);
    const db = readDb();
    return db.transactions
      .filter((item) => item.userId === user.id)
      .filter((item) => (filters.type && filters.type !== 'all' ? item.type === filters.type : true))
      .filter((item) => (filters.category ? item.category === filters.category : true))
      .filter((item) => isInRange(item.date, filters.from, filters.to))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt.localeCompare(a.createdAt)));
  },

  createTransaction(
    token: string | null,
    payload: {
      type: TransactionType;
      amount: number;
      category: string;
      date: string;
      note?: string;
    },
  ): Transaction {
    const user = requireUser(token);
    const db = readDb();
    const transaction: Transaction = {
      id: createId('txn'),
      userId: user.id,
      type: payload.type,
      amount: payload.amount,
      category: payload.category,
      date: payload.date,
      note: payload.note?.trim() || null,
      createdAt: new Date().toISOString(),
    };
    db.transactions.push(transaction);
    writeDb(db);
    return transaction;
  },

  updateTransaction(
    token: string | null,
    id: string,
    payload: Partial<{
      type: TransactionType;
      amount: number;
      category: string;
      date: string;
      note: string | null;
    }>,
  ): Transaction {
    const user = requireUser(token);
    const db = readDb();
    const transaction = db.transactions.find((item) => item.id === id && item.userId === user.id);
    if (!transaction) throw Object.assign(new Error('Transaction not found.'), { status: 404 });
    Object.assign(transaction, payload);
    writeDb(db);
    return transaction;
  },

  deleteTransaction(token: string | null, id: string) {
    const user = requireUser(token);
    const db = readDb();
    const index = db.transactions.findIndex((item) => item.id === id && item.userId === user.id);
    if (index < 0) throw Object.assign(new Error('Transaction not found.'), { status: 404 });
    db.transactions.splice(index, 1);
    writeDb(db);
  },

  clearAllData(token: string | null) {
    const user = requireUser(token);
    const db = readDb();
    db.transactions = db.transactions.filter((item) => item.userId !== user.id);
    db.budgets = db.budgets.filter((item) => item.userId !== user.id);
    writeDb(db);
  },

  summary(token: string | null, month = currentMonthKey()): MonthSummary {
    const rows = this.listTransactions(token, {
      from: `${month}-01`,
      to: `${month}-31`,
    });
    const income = rows.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0);
    const expenses = rows.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0);
    return { income, expenses, balance: income - expenses, month };
  },

  listBudgets(token: string | null, month = currentMonthKey()): Budget[] {
    const user = requireUser(token);
    const db = readDb();
    const existing = db.budgets.filter((item) => item.userId === user.id && item.month === month);
    const byCategory = new Map(existing.map((item) => [item.category, item]));
    return ALL_CATEGORIES.filter((category) =>
      existing.length ? byCategory.has(category) : true,
    )
      .filter((category) => existing.length || ['အစားအသောက်', 'ယာဉ်ခ', 'အိမ်လခ', 'ဓာတ်အားခ'].includes(category))
      .map((category) => {
        const row = byCategory.get(category);
        const monthlyLimit = row?.monthlyLimit ?? 0;
        return {
          id: row?.id ?? createId('bdg'),
          userId: user.id,
          category,
          monthlyLimit,
          month,
          spent: spentFor(db, user.id, category, month),
        };
      });
  },

  upsertBudget(
    token: string | null,
    payload: { category: string; monthlyLimit: number; month?: string },
  ): Budget {
    const user = requireUser(token);
    const month = payload.month ?? currentMonthKey();
    const db = readDb();
    let row = db.budgets.find(
      (item) => item.userId === user.id && item.category === payload.category && item.month === month,
    );
    if (!row) {
      row = {
        id: createId('bdg'),
        userId: user.id,
        category: payload.category,
        monthlyLimit: payload.monthlyLimit,
        month,
      };
      db.budgets.push(row);
    } else {
      row.monthlyLimit = payload.monthlyLimit;
    }
    writeDb(db);
    return { ...row, spent: spentFor(db, user.id, payload.category, month) };
  },
};

export function isLocalToken(token?: string | null) {
  return Boolean(token?.startsWith('local.'));
}

export type { CurrencyCode };
