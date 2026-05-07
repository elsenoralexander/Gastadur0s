import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  ArrowRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { StatCard } from '@/components/ui/StatCard';
import { GlassCard } from '@/components/ui/GlassCard';
import { TransactionList } from '@/components/ui/TransactionList';
import { ExpensePieChart } from '@/components/charts/ExpensePieChart';
import { MonthlyBarChart } from '@/components/charts/MonthlyBarChart';
import { TrendLineChart } from '@/components/charts/TrendLineChart';
import { useTransactionStore } from '@/store/transactionStore';
import { cn } from '@/utils/cn';

type Period = '1m' | '2m' | '3m' | 'all';

const PERIOD_LABELS: Record<Period, string> = {
  '1m': 'Este mes',
  '2m': 'Mes anterior',
  '3m': 'Últimos 3 meses',
  'all': 'Todo',
};

export function Dashboard() {
  const transactions = useTransactionStore((s) => s.transactions);
  const navigate = useNavigate();
  const [period, setPeriod] = useState<Period>('1m');

  const now = new Date();

  const { rangeStart, rangeEnd, prevStart, prevEnd, label } = useMemo(() => {
    if (period === '1m') {
      return {
        rangeStart: startOfMonth(now),
        rangeEnd: endOfMonth(now),
        prevStart: startOfMonth(subMonths(now, 1)),
        prevEnd: endOfMonth(subMonths(now, 1)),
        label: format(now, 'MMMM yyyy', { locale: es }),
      };
    }
    if (period === '2m') {
      const prev = subMonths(now, 1);
      return {
        rangeStart: startOfMonth(prev),
        rangeEnd: endOfMonth(prev),
        prevStart: startOfMonth(subMonths(now, 2)),
        prevEnd: endOfMonth(subMonths(now, 2)),
        label: format(prev, 'MMMM yyyy', { locale: es }),
      };
    }
    if (period === '3m') {
      const start = startOfMonth(subMonths(now, 2));
      return {
        rangeStart: start,
        rangeEnd: endOfMonth(now),
        prevStart: startOfMonth(subMonths(now, 5)),
        prevEnd: endOfMonth(subMonths(now, 3)),
        label: 'Últimos 3 meses',
      };
    }
    // all
    return {
      rangeStart: new Date(0),
      rangeEnd: new Date(9999, 11, 31),
      prevStart: new Date(0),
      prevEnd: new Date(0),
      label: 'Todo el historial',
    };
  }, [period]);

  const stats = useMemo(() => {
    const inRange = transactions.filter((tx) => {
      const d = new Date(tx.date);
      return d >= rangeStart && d <= rangeEnd;
    });
    const inPrev = transactions.filter((tx) => {
      const d = new Date(tx.date);
      return d >= prevStart && d <= prevEnd;
    });

    const income = inRange.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expenses = inRange.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const prevIncome = inPrev.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const prevExpenses = inPrev.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    return {
      income,
      expenses,
      balance: income - expenses,
      savings: income > 0 ? ((income - expenses) / income) * 100 : 0,
      incomeTrend: prevIncome > 0 ? ((income - prevIncome) / prevIncome) * 100 : 0,
      expenseTrend: prevExpenses > 0 ? ((expenses - prevExpenses) / prevExpenses) * 100 : 0,
      rangeTx: inRange,
    };
  }, [transactions, rangeStart, rangeEnd, prevStart, prevEnd]);

  const recentTransactions = transactions.slice(0, 8);
  const expensesTx = stats.rangeTx.filter((t) => t.type === 'expense');

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header with period selector */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Dashboard</h1>
          <p className="mt-1 text-[var(--color-text-secondary)] capitalize">{label}</p>
        </div>
        <div className="flex rounded-xl border border-[var(--color-border)] p-1 gap-1 self-start sm:self-auto">
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200',
                period === p
                  ? 'bg-brand-purple text-white shadow-md'
                  : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
              )}
            >
              {PERIOD_LABELS[p]}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Balance"
          value={stats.balance}
          icon={Wallet}
          color="purple"
          delay={0}
        />
        <StatCard
          title="Ingresos"
          value={stats.income}
          icon={TrendingUp}
          color="emerald"
          trend={stats.incomeTrend}
          delay={0.1}
        />
        <StatCard
          title="Gastos"
          value={stats.expenses}
          icon={TrendingDown}
          color="rose"
          trend={stats.expenseTrend}
          delay={0.2}
        />
        <StatCard
          title="Ahorro"
          value={stats.savings}
          icon={PiggyBank}
          color="amber"
          suffix="%"
          delay={0.3}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <MonthlyBarChart transactions={period === 'all' ? transactions : stats.rangeTx} delay={0.2} />
        <ExpensePieChart transactions={expensesTx} delay={0.3} />
      </div>

      {/* Trend + Recent */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TrendLineChart transactions={transactions} delay={0.4} />

        <GlassCard delay={0.5}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold">Ultimas transacciones</h3>
            <button
              onClick={() => navigate('/expenses')}
              className="flex items-center gap-1 text-sm font-medium text-brand-purple hover:underline"
            >
              Ver todo <ArrowRight size={14} />
            </button>
          </div>
          {recentTransactions.length > 0 ? (
            <TransactionList transactions={recentTransactions} showType />
          ) : (
            <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
              No hay transacciones aun. Empieza registrando tus gastos e
              ingresos.
            </p>
          )}
        </GlassCard>
      </div>
    </motion.div>
  );
}
