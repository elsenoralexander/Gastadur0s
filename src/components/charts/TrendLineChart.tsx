import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format, eachDayOfInterval, subDays } from 'date-fns';
import { es } from 'date-fns/locale';
import { GlassCard } from '@/components/ui/GlassCard';
import type { Transaction } from '@/domain/types';
import { formatCurrency } from '@/utils/format';

interface Props {
  transactions: Transaction[];
  days?: number;
  delay?: number;
}

export function TrendLineChart({ transactions, days = 30, delay = 0 }: Props) {
  const now = new Date();
  const start = subDays(now, days - 1);

  const allDays = eachDayOfInterval({ start, end: now });

  let cumulative = 0;
  const data = allDays.map((day) => {
    const dayStr = format(day, 'yyyy-MM-dd');
    const dayTx = transactions.filter(
      (tx) => format(new Date(tx.date), 'yyyy-MM-dd') === dayStr
    );
    const income = dayTx
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenses = dayTx
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);
    cumulative += income - expenses;

    return {
      date: format(day, 'dd MMM', { locale: es }),
      Gastos: expenses,
      Ingresos: income,
      Balance: cumulative,
    };
  });

  return (
    <GlassCard delay={delay}>
      <h3 className="mb-4 text-base font-bold">Tendencia (30 dias)</h3>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="rgba(148,163,184,0.1)"
              vertical={false}
            />
            <XAxis
              dataKey="date"
              tick={{ fontSize: 11, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />
            <YAxis
              tick={{ fontSize: 12, fill: '#94a3b8' }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={({ payload, label }) => {
                if (!payload?.length) return null;
                return (
                  <div className="glass-card !p-3 text-sm space-y-1">
                    <p className="font-semibold">{label}</p>
                    {payload.map((p) => (
                      <p key={p.name} style={{ color: p.color as string }}>
                        {p.name}: {formatCurrency(p.value as number)}
                      </p>
                    ))}
                  </div>
                );
              }}
            />
            <Area
              type="monotone"
              dataKey="Balance"
              stroke="#8b5cf6"
              strokeWidth={2}
              fill="url(#colorBalance)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
