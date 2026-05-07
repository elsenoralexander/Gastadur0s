import { create } from 'zustand';
import { v4 as uuid } from 'uuid';
import { supabase } from '@/lib/supabase';
import type { Category, TransactionType } from '@/domain/types';
import { DEFAULT_CATEGORIES } from '@/domain/types';

function fromRow(r: Record<string, unknown>): Category {
  return {
    id: r.id as string,
    name: r.name as string,
    icon: r.icon as string,
    color: r.color as string,
    type: r.type as TransactionType,
    createdAt: new Date(r.created_at as string),
  };
}

interface CategoryState {
  categories: Category[];
  loading: boolean;
  loadCategories: () => Promise<void>;
  addCategory: (data: Omit<Category, 'id' | 'createdAt'>) => Promise<Category>;
  updateCategory: (id: string, data: Partial<Category>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  getByType: (type: TransactionType) => Category[];
  getById: (id: string) => Category | undefined;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  loading: false,

  loadCategories: async () => {
    set({ loading: true });
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('created_at', { ascending: true });

    if (!error && data) {
      if (data.length === 0) {
        // First login — seed default categories
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const seeds = DEFAULT_CATEGORIES.map((c) => ({
            id: uuid(),
            user_id: user.id,
            name: c.name,
            icon: c.icon,
            color: c.color,
            type: c.type,
            created_at: new Date().toISOString(),
          }));
          const { data: seeded } = await supabase
            .from('categories')
            .insert(seeds)
            .select();
          if (seeded) set({ categories: seeded.map(fromRow) });
        }
      } else {
        set({ categories: data.map(fromRow) });
      }
    }
    set({ loading: false });
  },

  addCategory: async (data) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');
    const row = {
      id: uuid(),
      user_id: user.id,
      name: data.name,
      icon: data.icon,
      color: data.color,
      type: data.type,
      created_at: new Date().toISOString(),
    };
    const { data: inserted, error } = await supabase
      .from('categories')
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    const category = fromRow(inserted);
    set((s) => ({ categories: [...s.categories, category] }));
    return category;
  },

  updateCategory: async (id, data) => {
    await supabase.from('categories').update(data).eq('id', id);
    set((s) => ({
      categories: s.categories.map((c) => c.id === id ? { ...c, ...data } : c),
    }));
  },

  deleteCategory: async (id) => {
    await supabase.from('categories').delete().eq('id', id);
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
  },

  getByType: (type) => get().categories.filter((c) => c.type === type),
  getById: (id) => get().categories.find((c) => c.id === id),
}));
