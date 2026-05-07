import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { GlassCard } from '@/components/ui/GlassCard';
import { StatCard } from '@/components/ui/StatCard';
import { useTransactionStore } from '@/store/transactionStore';
import { useCategoryStore } from '@/store/categoryStore';
import { formatCurrency } from '@/utils/format';
import { TrendingUp, TrendingDown, Scale, Percent } from 'lucide-react';
import { cn } from '@/utils/cn';

type TimePeriod = '3m' | '6m' | '12m' | 'all';

export function ReportsPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const getById = useCategoryStore((s) => s.getById);
  const [period, setPeriod] = useState<TimePeriod>('6m');

  const now = new Date();
  const periodMonths: Record<TimePeriod, number> = {
    '3m': 3,
    '6m': 6,
    '12m': 12,
    all: 120,
  };

  const filteredTx = useMemo(() => {
    const months = periodMonths[period];
    const start = startOfMonth(subMonths(now, months - 1));
    return transactions.filter((tx) => new Date(tx.date) >= start);
  }, [transactions, period]);

  // Monthly evolution data
  const monthlyData = useMemo(() => {
    const months = periodMonths[period];
    const start = startOfMonth(subMonths(now, months - 1));
    const end = endOfMonth(now);
    const allMonths = eachMonthOfInterval({ start, end });

    return allMonths.map((monthDate) => {
      const mStart = startOfMonth(monthDate);
      const mEnd = endOfMonth(monthDate);
      const monthTx = filteredTx.filter((tx) => {
        const d = new Date(tx.date);
        return d >= mStart && d <= mEnd;
      });

      const income = monthTx
        .filter((t) => t.type === 'income')
        .reduce((s, t) => s + t.amount, 0);
      const expenses = monthTx
        .filter((t) => t.type === 'expense')
        .reduce((s, t) => s + t.amount, 0);

      return {
        month: format(monthDate, 'MMM yy', { locale: es }),
        Ingresos: income,
        Gastos: expenses,
        Balance: income - expenses,
      };
    });
  }, [filteredTx, period]);

  // Category breakdown for expenses
  const categoryData = useMemo(() => {
    const expenses = filteredTx.filter((t) => t.type === 'expense');
    const grouped: Record<string, number> = {};
    expenses.forEach((tx) => {
      grouped[tx.categoryId] = (grouped[tx.categoryId] || 0) + tx.amount;
    });

    return Object.entries(grouped)
      .map(([catId, total]) => {
        const cat = getById(catId);
        return {
          name: cat?.name || 'Otros',
          value: total,
          color: cat?.color || '#6b7280',
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTx, getById]);

  // Fixed vs variable breakdown
  const fixedVsVariable = useMemo(() => {
    const expenses = filteredTx.filter((t) => t.type === 'expense');
    const fixed = expenses
      .filter((t) => t.fixedOrVariable === 'fixed')
      .reduce((s, t) => s + t.amount, 0);
    const variable = expenses
      .filter((t) => t.fixedOrVariable === 'variable')
      .reduce((s, t) => s + t.amount, 0);
    return [
      { name: 'Fijos', value: fixed, color: '#8b5cf6' },
      { name: 'Variables', value: variable, color: '#f59e0b' },
    ];
  }, [filteredTx]);

  // Summary stats
  const stats = useMemo(() => {
    const income = filteredTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = filteredTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    const months = periodMonths[period];
    return {
      totalIncome: income,
      totalExpenses: expenses,
      balance: income - expenses,
      savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
      avgMonthlyExpense: expenses / Math.min(months, monthlyData.length || 1),
      avgMonthlyIncome: income / Math.min(months, monthlyData.length || 1),
    };
  }, [filteredTx, period, monthlyData]);

  const totalCat = categoryData.reduce((s, d) => s + d.value, 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Informes</h1>
          <p className="mt-1 text-[var(--color-text-secondary)]">
            Analisis detallado de tus finanzas
          </p>
        </div>
        <div className="flex rounded-xl border border-[var(--color-border)] p-1">
          {(['3m', '6m', '12m', 'all'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'rounded-lg px-4 py-2 text-xs font-semibold transition-all',
                period === p
                  ? 'bg-brand-purple text-white shadow-md'
                  : 'text-[var(--color-text-secondary)]'
              )}
            >
              {p === 'all' ? 'Todo' : p.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Ingresos" value={stats.totalIncome} icon={TrendingUp} color="emerald" delay={0} />
        <StatCard title="Total Gastos" value={stats.totalExpenses} icon={TrendingDown} color="rose" delay={0.1} />
        <StatCard title="Balance" value={stats.balance} icon={Scale} color="purple" delay={0.2} />
        <StatCard title="Tasa de Ahorro" value={stats.savingsRate} icon={Percent} color="amber" suffix="%" delay={0.3} />
      </div>

      {/* Monthly Evolution */}
      <GlassCard delay={0.2}>
        <h3 className="mb-4 text-base font-bold">Evolucion mensual</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData}>
              <defs>
                <linearGradient id="colorInc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorExp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ payload, label }) => {
                  if (!payload?.length) return null;
                  return (
                    <div className="glass-card !p-3 text-sm space-y-1">
                      <p className="font-semibold capitalize">{label}</p>
                      {payload.map((p) => (
                        <p key={p.name} style={{ color: p.color as string }}>
                          {p.name}: {formatCurrency(p.value as number)}
                        </p>
                      ))}
                    </div>
                  );
                }}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Area type="monotone" dataKey="Ingresos" stroke="#10b981" strokeWidth={2} fill="url(#colorInc)" />
              <Area type="monotone" dataKey="Gastos" stroke="#f43f5e" strokeWidth={2} fill="url(#colorExp)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      {/* Category + Fixed/Variable */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <GlassCard delay={0.3}>
          <h3 className="mb-4 text-base font-bold">Gastos por categoria</h3>
          {categoryData.length > 0 ? (
            <div className="flex flex-col items-center gap-4 md:flex-row">
              <div className="h-52 w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" strokeWidth={0}>
                      {categoryData.map((e, i) => (
                        <Cell key={i} fill={e.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ payload }) => {
                        if (!payload?.length) return null;
                        const item = payload[0];
                        return (
                          <div className="glass-card !p-3 text-sm">
                            <p className="font-semibold">{item.name}</p>
                            <p>{formatCurrency(item.value as number)}</p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-2 w-full">
                {categoryData.slice(0, 8).map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="flex-1 text-sm truncate">{item.name}</span>
                    <span className="text-sm font-semibold tabular-nums">{formatCurrency(item.value)}</span>
                    <span className="text-xs text-[var(--color-text-secondary)] tabular-nums w-10 text-right">
                      {totalCat > 0 ? ((item.value / totalCat) * 100).toFixed(0) : 0}%
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">Sin datos</p>
          )}
        </GlassCard>

        <GlassCard delay={0.4}>
          <h3 className="mb-4 text-base font-bold">Fijos vs Variables</h3>
          {fixedVsVariable.some((d) => d.value > 0) ? (
            <div className="flex flex-col items-center gap-4 md:flex-row">
              <div className="h-52 w-52 shrink-0">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={fixedVsVariable} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={5} dataKey="value" strokeWidth={0}>
                      {fixedVsVariable.map((e, i) => (
                        <Cell key={i} fill={e.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      content={({ payload }) => {
                        if (!payload?.length) return null;
                        const item = payload[0];
                        return (
                          <div className="glass-card !p-3 text-sm">
                            <p className="font-semibold">{item.name}</p>
                            <p>{formatCurrency(item.value as number)}</p>
                          </div>
                        );
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 space-y-4 w-full">
                {fixedVsVariable.map((item) => {
                  const total = fixedVsVariable.reduce((s, d) => s + d.value, 0);
                  const pct = total > 0 ? (item.value / total) * 100 : 0;
                  return (
                    <div key={item.name}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-sm font-medium">{item.name}</span>
                        </div>
                        <span className="text-sm font-semibold tabular-nums">{formatCurrency(item.value)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[var(--color-border)]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: item.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">Sin datos</p>
          )}
        </GlassCard>
      </div>

      {/* Monthly Averages Bar Chart */}
      <GlassCard delay={0.5}>
        <h3 className="mb-4 text-base font-bold">Comparativa mensual</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.1)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ payload, label }) => {
                  if (!payload?.length) return null;
                  return (
                    <div className="glass-card !p-3 text-sm space-y-1">
                      <p className="font-semibold capitalize">{label}</p>
                      {payload.map((p) => (
                        <p key={p.name} style={{ color: p.color as string }}>
                          {p.name}: {formatCurrency(p.value as number)}
                        </p>
                      ))}
                    </div>
                  );
                }}
              />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Ingresos" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={40} />
              <Bar dataKey="Gastos" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={40} />
              <Bar dataKey="Balance" fill="#8b5cf6" radius={[6, 6, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </motion.div>
  );
}
