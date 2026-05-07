import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Plus, Filter, Search } from 'lucide-react';
import { TransactionList } from '@/components/ui/TransactionList';
import { TransactionForm } from '@/components/ui/TransactionForm';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/EmptyState';
import { GlassCard } from '@/components/ui/GlassCard';
import { useTransactionStore } from '@/store/transactionStore';
import { useCategoryStore } from '@/store/categoryStore';
import { cn } from '@/utils/cn';

export function ExpensesPage() {
  const transactions = useTransactionStore((s) => s.transactions);
  const expenseCategories = useCategoryStore((s) => s.getByType('expense'));
  const [modalOpen, setModalOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterType, setFilterType] = useState<'all' | 'fixed' | 'variable'>('all');

  const expenses = useMemo(() => {
    let filtered = transactions.filter((t) => t.type === 'expense');
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter((t) =>
        t.description.toLowerCase().includes(q)
      );
    }
    if (filterCategory) {
      filtered = filtered.filter((t) => t.categoryId === filterCategory);
    }
    if (filterType !== 'all') {
      filtered = filtered.filter((t) => t.fixedOrVariable === filterType);
    }
    return filtered;
  }, [transactions, search, filterCategory, filterType]);

  const totalExpenses = expenses.reduce((s, t) => s + t.amount, 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Gastos</h1>
          <p className="mt-1 text-[var(--color-text-secondary)]">
            {expenses.length} gastos{' '}
            <span className="font-semibold text-brand-rose">
              -{totalExpenses.toLocaleString('es-ES', { minimumFractionDigits: 2 })}{'\u20AC'}
            </span>
          </p>
        </div>
        <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          Nuevo gasto
        </button>
      </div>

      {/* Filters */}
      <GlassCard className="!p-4" delay={0.1}>
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
            />
            <input
              type="text"
              placeholder="Buscar gastos..."
              className="input-field !py-2.5 pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="input-field !py-2.5 md:w-48"
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
          >
            <option value="">Todas las categorias</option>
            {expenseCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl border border-[var(--color-border)] p-0.5">
            {(['all', 'fixed', 'variable'] as const).map((opt) => (
              <button
                key={opt}
                onClick={() => setFilterType(opt)}
                className={cn(
                  'rounded-lg px-3 py-2 text-xs font-semibold transition-all',
                  filterType === opt
                    ? 'bg-brand-purple text-white'
                    : 'text-[var(--color-text-secondary)]'
                )}
              >
                {opt === 'all' ? 'Todos' : opt === 'fixed' ? 'Fijos' : 'Variables'}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* List */}
      {expenses.length > 0 ? (
        <TransactionList transactions={expenses} />
      ) : (
        <EmptyState
          icon={Filter}
          title="Sin gastos"
          description="No se encontraron gastos con estos filtros. Registra tu primer gasto."
          action={{ label: 'Registrar gasto', onClick: () => setModalOpen(true) }}
        />
      )}

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nuevo gasto"
      >
        <TransactionForm
          type="expense"
          onSuccess={() => setModalOpen(false)}
        />
      </Modal>
    </motion.div>
  );
}
