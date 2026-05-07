import { Menu, Moon, Sun, LogOut } from 'lucide-react';
import { useSettingsStore } from '@/store/settingsStore';
import { useUIStore } from '@/store/uiStore';
import { useAuthStore } from '@/store/authStore';

export function TopBar() {
  const toggleTheme = useSettingsStore((s) => s.toggleTheme);
  const theme = useSettingsStore((s) => s.settings.theme);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const { user, signOut } = useAuthStore();

  const initials = user?.user_metadata?.full_name
    ? (user.user_metadata.full_name as string).split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()
    : user?.email?.slice(0, 2).toUpperCase() ?? 'U';

  return (
    <header className="flex h-14 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-4 md:px-6 lg:px-8">
      {/* Hamburger — mobile only */}
      <button
        className="rounded-xl p-2 hover:bg-[var(--color-surface-hover)] lg:hidden touch-target"
        onClick={toggleSidebar}
        aria-label="Menú"
      >
        <Menu size={22} />
      </button>

      {/* App title — mobile center */}
      <span className="text-sm font-bold lg:hidden">
        Gastadur<span className="gradient-text">0s</span>
      </span>

      <div className="hidden lg:block" />

      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <button
          onClick={toggleTheme}
          className="flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-200 hover:bg-[var(--color-surface-hover)] touch-target"
          aria-label="Cambiar tema"
        >
          {theme === 'dark'
            ? <Sun size={18} className="text-amber-400" />
            : <Moon size={18} className="text-indigo-500" />}
        </button>

        {/* User avatar */}
        <div className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-[var(--color-surface-hover)] transition-colors">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-purple/20 text-xs font-bold text-brand-purple">
            {initials}
          </div>
          <span className="hidden text-xs text-[var(--color-text-secondary)] max-w-[120px] truncate md:block">
            {user?.user_metadata?.full_name ?? user?.email}
          </span>
        </div>

        {/* Logout */}
        <button
          onClick={signOut}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--color-text-secondary)] hover:bg-brand-rose/10 hover:text-brand-rose transition-all duration-200 touch-target"
          aria-label="Cerrar sesión"
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
