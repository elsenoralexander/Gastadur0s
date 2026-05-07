import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import { GlassCard } from '@/components/ui/GlassCard';
import type { Transaction } from '@/domain/types';
import { formatCurrency } from '@/utils/format';

interface Props {
  transactions: Transaction[];
  months?: number;
  delay?: number;
}

export function MonthlyBarChart({
  transactions,
  months = 6,
  delay = 0,
}: Props) {
  const now = new Date();

  const data = Array.from({ length: months }, (_, i) => {
    const monthDate = subMonths(now, months - 1 - i);
    const start = startOfMonth(monthDate);
    const end = endOfMonth(monthDate);

    const monthTx = transactions.filter((tx) => {
      const d = new Date(tx.date);
      return d >= start && d <= end;
    });

    const income = monthTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = monthTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    return {
      month: format(monthDate, 'MMM', { locale: es }),
      Ingresos: income,
      Gastos: expenses,
      Balance: income - expenses,
    };
  });

  return (
    <GlassCard delay={delay}>
      <h3 className="mb-4 text-base font-bold">Ingresos vs Gastos</h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={4}>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148,163,184,0.1)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fontSize: 12, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${(v / 1).toFixed(0)}`}
            />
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
            <Legend
              wrapperStyle={{ fontSize: 12 }}
              iconType="circle"
              iconSize={8}
            />
            <Bar
              dataKey="Ingresos"
              fill="#10b981"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
            />
            <Bar
              dataKey="Gastos"
              fill="#f43f5e"
              radius={[6, 6, 0, 0]}
              maxBarSize={40}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
