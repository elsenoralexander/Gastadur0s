import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import type { AppSettings } from '@/domain/types';
import { DEFAULT_SETTINGS } from '@/domain/types';

function applyTheme(theme: string) {
  if (theme === 'dark') document.documentElement.classList.add('dark');
  else document.documentElement.classList.remove('dark');
}

interface SettingsState {
  settings: AppSettings;
  loading: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (data: Partial<AppSettings>) => Promise<void>;
  toggleTheme: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: DEFAULT_SETTINGS,
  loading: false,

  loadSettings: async () => {
    set({ loading: true });
    const { data } = await supabase.from('user_settings').select('*').maybeSingle();
    if (data) {
      const settings: AppSettings = {
        theme: data.theme ?? 'dark',
        currency: data.currency ?? 'EUR',
        currencySymbol: data.currency_symbol ?? '€',
        locale: data.locale ?? 'es-ES',
        monthStartDay: data.month_start_day ?? 1,
      };
      applyTheme(settings.theme);
      set({ settings });
    } else {
      // First login — create settings row
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('user_settings').insert({
          user_id: user.id,
          theme: DEFAULT_SETTINGS.theme,
          currency: DEFAULT_SETTINGS.currency,
          currency_symbol: DEFAULT_SETTINGS.currencySymbol,
          locale: DEFAULT_SETTINGS.locale,
          month_start_day: DEFAULT_SETTINGS.monthStartDay,
        });
      }
      applyTheme(DEFAULT_SETTINGS.theme);
    }
    set({ loading: false });
  },

  updateSettings: async (data) => {
    const newSettings = { ...get().settings, ...data };
    const patch: Record<string, unknown> = {};
    if (data.theme) patch.theme = data.theme;
    if (data.currency) patch.currency = data.currency;
    if (data.currencySymbol) patch.currency_symbol = data.currencySymbol;
    if (data.locale) patch.locale = data.locale;
    if (data.monthStartDay !== undefined) patch.month_start_day = data.monthStartDay;
    await supabase.from('user_settings').update(patch).not('user_id', 'is', null);
    set({ settings: newSettings });
  },

  toggleTheme: async () => {
    const next = get().settings.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    await get().updateSettings({ theme: next });
  },
}));
