import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { transactionSchema, type TransactionFormData } from '@/domain/validation';
import type { TransactionType, Category, Transaction } from '@/domain/types';
import { useCategoryStore } from '@/store/categoryStore';
import { useTransactionStore } from '@/store/transactionStore';
import { CategoryIcon } from './CategoryIcon';
import { cn } from '@/utils/cn';

interface Props {
  type: TransactionType;
  onSuccess?: (transaction?: Transaction) => void;
  initialData?: Partial<TransactionFormData>;
}

export function TransactionForm({ type, onSuccess, initialData }: Props) {
  const categories = useCategoryStore((s) => s.getByType(type));
  const addTransaction = useTransactionStore((s) => s.addTransaction);

  const {
    register,
    handleSubmit,
    control,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormData>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type,
      amount: initialData?.amount || ('' as unknown as number),
      description: initialData?.description || '',
      concept: initialData?.concept || '',
      categoryId: initialData?.categoryId || '',
      fixedOrVariable: initialData?.fixedOrVariable || 'variable',
      date: initialData?.date || new Date(),
      periodicity: undefined,
      notes: '',
    },
  });

  // Sync form when scan data or type changes
  useEffect(() => {
    reset({
      type,
      amount: initialData?.amount || ('' as unknown as number),
      description: initialData?.description || '',
      concept: initialData?.concept || '',
      categoryId: initialData?.categoryId || '',
      fixedOrVariable: initialData?.fixedOrVariable || 'variable',
      date: initialData?.date || new Date(),
      periodicity: undefined,
      notes: '',
    });
  }, [initialData, type, reset]);

  const fixedOrVariable = watch('fixedOrVariable');

  const onSubmit = async (data: TransactionFormData) => {
    const transaction = await addTransaction({
      type: data.type,
      amount: data.amount,
      description: data.description,
      concept: data.concept || undefined,
      categoryId: data.categoryId,
      fixedOrVariable: data.fixedOrVariable,
      date: data.date,
      recurrence:
        data.fixedOrVariable === 'fixed' && data.periodicity
          ? {
              periodicity: data.periodicity,
              nextDate: data.date,
              active: true,
            }
          : undefined,
    });
    reset();
    onSuccess?.(transaction);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* Amount */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Importe</label>
        <div className="relative">
          <input
            type="number"
            step="0.01"
            placeholder="0.00"
            className="input-field pr-10 text-xl font-bold"
            {...register('amount', { valueAsNumber: true })}
          />
          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-lg font-semibold text-[var(--color-text-secondary)]">
            {'\u20AC'}
          </span>
        </div>
        {errors.amount && (
          <p className="mt-1 text-xs text-brand-rose">{errors.amount.message}</p>
        )}
      </div>

      {/* Description */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Descripcion</label>
        <input
          type="text"
          placeholder={
            type === 'expense' ? 'Supermercado, cena...' : 'Nomina, freelance...'
          }
          className="input-field"
          {...register('description')}
        />
        {errors.description && (
          <p className="mt-1 text-xs text-brand-rose">
            {errors.description.message}
          </p>
        )}
      </div>

      {/* Concept */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">
          Concepto <span className="text-[var(--color-text-secondary)] font-normal">(opcional)</span>
        </label>
        <input
          type="text"
          placeholder={type === 'expense' ? 'Qué has comprado...' : 'De qué fuente...'}
          className="input-field"
          {...register('concept')}
        />
        {errors.concept && (
          <p className="mt-1 text-xs text-brand-rose">{errors.concept.message}</p>
        )}
      </div>

      {/* Category */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Categoria</label>
        <Controller
          name="categoryId"
          control={control}
          render={({ field }) => (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {categories.map((cat: Category) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => field.onChange(cat.id)}
                  className={cn(
                    'flex flex-col items-center gap-1.5 rounded-xl border p-3 transition-all duration-200',
                    field.value === cat.id
                      ? 'border-brand-purple bg-brand-purple/10 shadow-lg shadow-brand-purple/10'
                      : 'border-[var(--color-border)] hover:border-brand-purple/30'
                  )}
                >
                  <CategoryIcon
                    iconName={cat.icon}
                    color={cat.color}
                    size={18}
                    withBg={false}
                  />
                  <span className="text-[10px] font-medium leading-tight text-center">
                    {cat.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        />
        {errors.categoryId && (
          <p className="mt-1 text-xs text-brand-rose">
            {errors.categoryId.message}
          </p>
        )}
      </div>

      {/* Fixed / Variable Toggle */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Tipo</label>
        <Controller
          name="fixedOrVariable"
          control={control}
          render={({ field }) => (
            <div className="flex rounded-xl border border-[var(--color-border)] p-1">
              {(['variable', 'fixed'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => field.onChange(opt)}
                  className={cn(
                    'flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all duration-200',
                    field.value === opt
                      ? 'bg-brand-purple text-white shadow-md'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                  )}
                >
                  {opt === 'variable' ? 'Variable' : 'Fijo'}
                </button>
              ))}
            </div>
          )}
        />
      </div>

      {/* Periodicity (only if fixed) */}
      {fixedOrVariable === 'fixed' && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
        >
          <label className="mb-1.5 block text-sm font-medium">
            Periodicidad
          </label>
          <select className="input-field" {...register('periodicity')}>
            <option value="">Seleccionar...</option>
            <option value="daily">Diario</option>
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensual</option>
            <option value="yearly">Anual</option>
          </select>
        </motion.div>
      )}

      {/* Date */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">Fecha</label>
        <Controller
          name="date"
          control={control}
          render={({ field }) => (
            <input
              type="date"
              className="input-field"
              value={
                field.value instanceof Date
                  ? field.value.toISOString().split('T')[0]
                  : ''
              }
              onChange={(e) => field.onChange(new Date(e.target.value))}
            />
          )}
        />
      </div>

      {/* Notes */}
      <div>
        <label className="mb-1.5 block text-sm font-medium">
          Notas (opcional)
        </label>
        <textarea
          rows={2}
          placeholder="Detalles adicionales..."
          className="input-field resize-none"
          {...register('notes')}
        />
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          'btn-primary w-full',
          isSubmitting && 'opacity-50 cursor-not-allowed'
        )}
      >
        {isSubmitting ? 'Guardando...' : type === 'expense' ? 'Registrar gasto' : 'Registrar ingreso'}
      </button>
    </form>
  );
}
