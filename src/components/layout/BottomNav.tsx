import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowDownCircle,
  ArrowUpCircle,
  ScanLine,
  MoreHorizontal,
} from 'lucide-react';
import { cn } from '@/utils/cn';

const mainItems = [
  { to: '/', label: 'Inicio', icon: LayoutDashboard },
  { to: '/expenses', label: 'Gastos', icon: ArrowDownCircle },
  { to: '/scanner', label: 'Ticket', icon: ScanLine, highlight: true },
  { to: '/income', label: 'Ingresos', icon: ArrowUpCircle },
  { to: '/reports', label: 'Más', icon: MoreHorizontal },
];

export function BottomNav() {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md safe-pb">
      <div className="flex items-center justify-around px-2 py-2">
        {mainItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 transition-all duration-200 min-w-[52px]',
                item.highlight
                  ? isActive
                    ? 'bg-brand-purple text-white'
                    : 'bg-brand-purple/10 text-brand-purple'
                  : isActive
                  ? 'text-brand-purple'
                  : 'text-[var(--color-text-secondary)]'
              )
            }
          >
            {({ isActive }) => (
              <>
                <item.icon
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={item.highlight ? '' : undefined}
                />
                <span className="text-[10px] font-semibold leading-none">{item.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
