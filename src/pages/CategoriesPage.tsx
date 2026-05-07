import { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { GlassCard } from '@/components/ui/GlassCard';
import { Modal } from '@/components/ui/Modal';
import { CategoryIcon } from '@/components/ui/CategoryIcon';
import { useCategoryStore } from '@/store/categoryStore';
import { categorySchema, type CategoryFormData } from '@/domain/validation';
import type { TransactionType } from '@/domain/types';
import { cn } from '@/utils/cn';

const ICON_OPTIONS = [
  'UtensilsCrossed', 'ShoppingCart', 'Home', 'Car', 'HeartPulse',
  'Gamepad2', 'GraduationCap', 'Palette', 'CreditCard', 'MoreHorizontal',
  'Briefcase', 'Laptop', 'TrendingUp', 'Wallet', 'Plane',
  'Music', 'Coffee', 'Gift', 'Dumbbell', 'Baby',
  'Smartphone', 'Wifi', 'Zap', 'Droplets', 'Dog',
];

const COLOR_OPTIONS = [
  '#f59e0b', '#8b5cf6', '#3b82f6', '#6366f1', '#ef4444',
  '#ec4899', '#14b8a6', '#f97316', '#a855f7', '#6b7280',
  '#10b981', '#22d3ee', '#84cc16', '#34d399', '#e11d48',
];

export function CategoriesPage() {
  const { categories, addCategory, updateCategory, deleteCategory } =
    useCategoryStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [tab, setTab] = useState<TransactionType>('expense');

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<CategoryFormData>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', icon: 'CircleDot', color: '#8b5cf6', type: 'expense' },
  });

  const selectedIcon = watch('icon');
  const selectedColor = watch('color');

  const openNew = () => {
    setEditId(null);
    reset({ name: '', icon: 'CircleDot', color: '#8b5cf6', type: tab });
    setModalOpen(true);
  };

  const openEdit = (id: string) => {
    const cat = categories.find((c) => c.id === id);
    if (!cat) return;
    setEditId(id);
    reset({ name: cat.name, icon: cat.icon, color: cat.color, type: cat.type });
    setModalOpen(true);
  };

  const onSubmit = async (data: CategoryFormData) => {
    if (editId) {
      await updateCategory(editId, data);
    } else {
      await addCategory(data);
    }
    setModalOpen(false);
    reset();
  };

  const filtered = categories.filter((c) => c.type === tab);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Categorias</h1>
          <p className="mt-1 text-[var(--color-text-secondary)]">
            Organiza tus gastos e ingresos
          </p>
        </div>
        <button onClick={openNew} className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          Nueva categoria
        </button>
      </div>

      {/* Tabs */}
      <div className="flex rounded-xl border border-[var(--color-border)] p-1 w-fit">
        {(['expense', 'income'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              'rounded-lg px-5 py-2.5 text-sm font-semibold transition-all',
              tab === t
                ? 'bg-brand-purple text-white shadow-md'
                : 'text-[var(--color-text-secondary)]'
            )}
          >
            {t === 'expense' ? 'Gastos' : 'Ingresos'}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((cat, i) => (
          <motion.div
            key={cat.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <GlassCard hover className="!p-4 flex items-center gap-4">
              <CategoryIcon iconName={cat.icon} color={cat.color} size={22} />
              <span className="flex-1 font-semibold">{cat.name}</span>
              <div className="flex gap-1">
                <button
                  onClick={() => openEdit(cat.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-brand-purple/10 hover:text-brand-purple"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={() => deleteCategory(cat.id)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-brand-rose/10 hover:text-brand-rose"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </GlassCard>
          </motion.div>
        ))}
      </div>

      {/* Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Editar categoria' : 'Nueva categoria'}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Nombre</label>
            <input
              type="text"
              className="input-field"
              placeholder="Nombre de la categoria"
              {...register('name')}
            />
            {errors.name && (
              <p className="mt-1 text-xs text-brand-rose">{errors.name.message}</p>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Tipo</label>
            <div className="flex rounded-xl border border-[var(--color-border)] p-1">
              {(['expense', 'income'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setValue('type', t)}
                  className={cn(
                    'flex-1 rounded-lg py-2.5 text-sm font-semibold transition-all',
                    watch('type') === t
                      ? 'bg-brand-purple text-white shadow-md'
                      : 'text-[var(--color-text-secondary)]'
                  )}
                >
                  {t === 'expense' ? 'Gasto' : 'Ingreso'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Icono</label>
            <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
              {ICON_OPTIONS.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setValue('icon', icon)}
                  className={cn(
                    'flex h-10 w-10 items-center justify-center rounded-xl border transition-all',
                    selectedIcon === icon
                      ? 'border-brand-purple bg-brand-purple/10'
                      : 'border-[var(--color-border)]'
                  )}
                >
                  <CategoryIcon
                    iconName={icon}
                    color={selectedIcon === icon ? selectedColor : '#94a3b8'}
                    size={18}
                    withBg={false}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setValue('color', color)}
                  className={cn(
                    'h-8 w-8 rounded-full border-2 transition-all',
                    selectedColor === color
                      ? 'border-white scale-110 shadow-lg'
                      : 'border-transparent'
                  )}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <button type="submit" className="btn-primary w-full">
            {editId ? 'Guardar cambios' : 'Crear categoria'}
          </button>
        </form>
      </Modal>
    </motion.div>
  );
}
