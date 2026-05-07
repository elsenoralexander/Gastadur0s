import { z } from 'zod';

export const transactionSchema = z.object({
  type: z.enum(['expense', 'income']),
  amount: z.number().positive('El importe debe ser mayor que 0'),
  description: z.string().min(1, 'La descripcion es obligatoria').max(200),
  categoryId: z.string().min(1, 'Selecciona una categoria'),
  fixedOrVariable: z.enum(['fixed', 'variable']),
  date: z.date(),
  periodicity: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
  concept: z.string().max(300).optional(),
  notes: z.string().max(500).optional(),
});

export type TransactionFormData = z.infer<typeof transactionSchema>;

export const categorySchema = z.object({
  name: z.string().min(1, 'El nombre es obligatorio').max(50),
  icon: z.string().min(1),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color invalido'),
  type: z.enum(['expense', 'income']),
});

export type CategoryFormData = z.infer<typeof categorySchema>;
