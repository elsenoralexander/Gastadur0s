import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import { supabase } from '@/lib/supabase';
import type { Transaction, TransactionType } from '@/domain/types';

// Map Supabase snake_case → camelCase
function fromRow(r: Record<string, unknown>): Transaction {
  return {
    id: r.id as string,
    type: r.type as TransactionType,
    amount: Number(r.amount),
    description: r.description as string,
    concept: r.concept as string | undefined,
    categoryId: r.category_id as string,
    fixedOrVariable: r.fixed_or_variable as 'fixed' | 'variable',
    date: new Date(r.date as string),
    recurrence: r.recurrence as Transaction['recurrence'],
    recurringRuleId: r.recurring_rule_id as string | undefined,
    tags: r.tags as string[] | undefined,
    notes: r.notes as string | undefined,
    createdAt: new Date(r.created_at as string),
    updatedAt: new Date(r.updated_at as string),
  };
}

function toRow(data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>, userId: string) {
  return {
    id: uuid(),
    user_id: userId,
    type: data.type,
    amount: data.amount,
    description: data.description,
    concept: data.concept ?? null,
    category_id: data.categoryId,
    fixed_or_variable: data.fixedOrVariable,
    date: data.date.toISOString(),
    recurrence: data.recurrence ?? null,
    recurring_rule_id: data.recurringRuleId ?? null,
    tags: data.tags ?? null,
    notes: data.notes ?? null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
}

interface TransactionState {
  transactions: Transaction[];
  loading: boolean;
  loadTransactions: () => Promise<void>;
  addTransaction: (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Transaction>;
  updateTransaction: (id: string, data: Partial<Transaction>) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  getByType: (type: TransactionType) => Transaction[];
  getByDateRange: (start: Date, end: Date) => Transaction[];
  getByCategory: (categoryId: string) => Transaction[];
}

export const useTransactionStore = create<TransactionState>((set, get) => ({
  transactions: [],
  loading: false,

  loadTransactions: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('transactions')
      .select('*')
      .order('date', { ascending: false });
    if (!error && data) {
      set({ transactions: data.map(fromRow) });
    }
    set({ loading: false });
  },

  addTransaction: async (data) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const row = toRow(data, user.id);
    const { data: inserted, error } = await supabase
      .from('transactions')
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    const transaction = fromRow(inserted);
    set((s) => ({ transactions: [transaction, ...s.transactions] }));
    return transaction;
  },

  updateTransaction: async (id, data) => {
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (data.amount !== undefined) patch.amount = data.amount;
    if (data.description !== undefined) patch.description = data.description;
    if (data.concept !== undefined) patch.concept = data.concept;
    if (data.categoryId !== undefined) patch.category_id = data.categoryId;
    if (data.fixedOrVariable !== undefined) patch.fixed_or_variable = data.fixedOrVariable;
    if (data.date !== undefined) patch.date = data.date.toISOString();
    if (data.recurrence !== undefined) patch.recurrence = data.recurrence;
    if (data.notes !== undefined) patch.notes = data.notes;

    await supabase.from('transactions').update(patch).eq('id', id);
    set((s) => ({
      transactions: s.transactions.map((t) =>
        t.id === id ? { ...t, ...data, updatedAt: new Date() } : t
      ),
    }));
  },

  deleteTransaction: async (id) => {
    await supabase.from('transactions').delete().eq('id', id);
    set((s) => ({ transactions: s.transactions.filter((t) => t.id !== id) }));
  },

  getByType: (type) => get().transactions.filter((t) => t.type === type),
  getByDateRange: (start, end) =>
    get().transactions.filter((t) => t.date >= start && t.date <= end),
  getByCategory: (categoryId) =>
    get().transactions.filter((t) => t.categoryId === categoryId),
}));
