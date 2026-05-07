import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  ArrowDownCircle,
  ArrowUpCircle,
  Tags,
  BarChart3,
  ScanLine,
  FileSpreadsheet,
  Archive,
  X,
} from 'lucide-react';
import { useUIStore } from '@/store/uiStore';
import { cn } from '@/utils/cn';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Gastos', icon: ArrowDownCircle },
  { to: '/income', label: 'Ingresos', icon: ArrowUpCircle },
  { to: '/categories', label: 'Categorias', icon: Tags },
  { to: '/reports', label: 'Informes', icon: BarChart3 },
  { to: '/scanner', label: 'Escaner ticket', icon: ScanLine },
  { to: '/import', label: 'Importar extracto', icon: FileSpreadsheet },
  { to: '/receipts', label: 'Archivo de tickets', icon: Archive },
];

export function Sidebar() {
  const sidebarOpen = useUIStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUIStore((s) => s.setSidebarOpen);

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[var(--color-border)] bg-[var(--color-surface)] transition-transform duration-300 lg:static lg:translate-x-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-indigo-600 font-bold text-white text-lg shadow-lg shadow-brand-purple/25">
            G0
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight">
              Gastadur<span className="gradient-text">0s</span>
            </h1>
            <p className="text-xs text-[var(--color-text-secondary)]">
              Family Expenses
            </p>
          </div>
        </div>
        <button
          className="lg:hidden p-1 rounded-lg hover:bg-[var(--color-surface-hover)]"
          onClick={() => setSidebarOpen(false)}
        >
          <X size={20} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) => cn('nav-link', isActive && 'active')}
            onClick={() => setSidebarOpen(false)}
          >
            {({ isActive }) => (
              <>
                <item.icon
                  size={20}
                  className={cn(
                    isActive ? 'text-brand-purple' : 'text-[var(--color-text-secondary)]'
                  )}
                />
                <span>{item.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="ml-auto h-2 w-2 rounded-full bg-brand-purple"
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Footer */}
      <div className="border-t border-[var(--color-border)] px-6 py-4">
        <p className="text-xs text-[var(--color-text-secondary)]">
          Gastadur0s v1.0.0
        </p>
        <p className="text-xs text-[var(--color-text-secondary)]">
          100% offline y privado
        </p>
      </div>
    </aside>
  );
}
