import { motion } from 'framer-motion';
import { Trash2, Repeat } from 'lucide-react';
import type { Transaction } from '@/domain/types';
import { useCategoryStore } from '@/store/categoryStore';
import { useTransactionStore } from '@/store/transactionStore';
import { CategoryIcon } from './CategoryIcon';
import { formatCurrency, formatDate, getPeriodicityLabel } from '@/utils/format';
import { cn } from '@/utils/cn';

interface Props {
  transactions: Transaction[];
  showType?: boolean;
}

export function TransactionList({ transactions, showType = false }: Props) {
  const getById = useCategoryStore((s) => s.getById);
  const deleteTransaction = useTransactionStore((s) => s.deleteTransaction);

  if (transactions.length === 0) {
    return null;
  }

  return (
    <div className="space-y-2">
      {transactions.map((tx, i) => {
        const category = getById(tx.categoryId);
        const isExpense = tx.type === 'expense';

        return (
          <motion.div
            key={tx.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.03 }}
            className="glass-card-hover flex items-center gap-4 !p-4"
          >
            <CategoryIcon
              iconName={category?.icon || 'CircleDot'}
              color={category?.color || '#6b7280'}
              size={20}
            />

            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{tx.description}</p>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-xs text-[var(--color-text-secondary)]">
                  {formatDate(tx.date)}
                </span>
                {tx.fixedOrVariable === 'fixed' && tx.recurrence && (
                  <span className="badge bg-brand-purple/10 text-brand-purple">
                    <Repeat size={10} className="mr-1" />
                    {getPeriodicityLabel(tx.recurrence.periodicity)}
                  </span>
                )}
                {showType && (
                  <span
                    className={cn(
                      'badge',
                      isExpense
                        ? 'bg-brand-rose/10 text-brand-rose'
                        : 'bg-brand-emerald/10 text-brand-emerald'
                    )}
                  >
                    {isExpense ? 'Gasto' : 'Ingreso'}
                  </span>
                )}
              </div>
            </div>

            <p
              className={cn(
                'text-lg font-bold tabular-nums whitespace-nowrap',
                isExpense ? 'text-brand-rose' : 'text-brand-emerald'
              )}
            >
              {isExpense ? '-' : '+'}
              {formatCurrency(tx.amount)}
            </p>

            <button
              onClick={() => deleteTransaction(tx.id)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--color-text-secondary)] transition-colors hover:bg-brand-rose/10 hover:text-brand-rose"
            >
              <Trash2 size={16} />
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}
