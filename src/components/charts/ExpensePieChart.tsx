import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { GlassCard } from '@/components/ui/GlassCard';
import { useCategoryStore } from '@/store/categoryStore';
import type { Transaction } from '@/domain/types';
import { formatCurrency } from '@/utils/format';

interface Props {
  transactions: Transaction[];
  title?: string;
  delay?: number;
}

export function ExpensePieChart({
  transactions,
  title = 'Gastos por categoria',
  delay = 0,
}: Props) {
  const getById = useCategoryStore((s) => s.getById);

  const grouped = transactions.reduce<Record<string, number>>((acc, tx) => {
    acc[tx.categoryId] = (acc[tx.categoryId] || 0) + tx.amount;
    return acc;
  }, {});

  const data = Object.entries(grouped)
    .map(([categoryId, total]) => {
      const cat = getById(categoryId);
      return {
        name: cat?.name || 'Otros',
        value: total,
        color: cat?.color || '#6b7280',
      };
    })
    .sort((a, b) => b.value - a.value);

  const total = data.reduce((s, d) => s + d.value, 0);

  return (
    <GlassCard delay={delay}>
      <h3 className="mb-4 text-base font-bold">{title}</h3>
      {data.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-secondary)]">
          Sin datos
        </p>
      ) : (
        <div className="flex flex-col items-center gap-4 md:flex-row">
          <div className="h-52 w-52 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={80}
                  paddingAngle={3}
                  dataKey="value"
                  strokeWidth={0}
                >
                  {data.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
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
          <div className="flex-1 space-y-2">
            {data.slice(0, 6).map((item) => (
              <div key={item.name} className="flex items-center gap-2">
                <div
                  className="h-3 w-3 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="flex-1 text-sm truncate">{item.name}</span>
                <span className="text-sm font-semibold tabular-nums">
                  {formatCurrency(item.value)}
                </span>
                <span className="text-xs text-[var(--color-text-secondary)] tabular-nums w-10 text-right">
                  {total > 0 ? ((item.value / total) * 100).toFixed(0) : 0}%
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
