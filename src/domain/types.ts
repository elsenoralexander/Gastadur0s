/** Core domain types for Gastadur0s */

export type TransactionType = 'expense' | 'income';
export type Periodicity = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type FixedOrVariable = 'fixed' | 'variable';

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
  type: TransactionType;
  createdAt: Date;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  categoryId: string;
  fixedOrVariable: FixedOrVariable;
  date: Date;
  createdAt: Date;
  updatedAt: Date;
  /** If fixed, the recurrence config */
  recurrence?: RecurrenceConfig;
  /** ID of the recurring rule that generated this */
  recurringRuleId?: string;
  /** Attached receipt image (base64 or blob URL) */
  receiptImage?: string;
  /** OCR-extracted text from receipt */
  ocrText?: string;
  tags?: string[];
  /** Short summary of what was bought/received (auto-filled from OCR line items) */
  concept?: string;
  notes?: string;
}

export interface RecurrenceConfig {
  periodicity: Periodicity;
  /** Next date this recurrence fires */
  nextDate: Date;
  /** End date (optional) */
  endDate?: Date;
  /** Is the recurrence still active? */
  active: boolean;
}

export interface RecurringRule {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  categoryId: string;
  periodicity: Periodicity;
  startDate: Date;
  endDate?: Date;
  active: boolean;
  lastGeneratedDate?: Date;
  createdAt: Date;
}

export interface MonthlySummary {
  month: number;
  year: number;
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  byCategory: CategorySummary[];
}

export interface CategorySummary {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  categoryIcon: string;
  total: number;
  count: number;
  percentage: number;
}

export interface DailySummary {
  date: string;
  income: number;
  expenses: number;
  balance: number;
}

export interface Receipt {
  id: string;
  /** base64 data URL of the image (or first page of PDF rendered as image) */
  imageDataUrl: string;
  /** original file mime type */
  mimeType: string;
  /** original filename */
  filename: string;
  /** raw OCR text */
  ocrText?: string;
  /** linked transaction id (set after saving the expense/income) */
  transactionId?: string;
  /** parsed amount from OCR */
  detectedAmount?: number;
  /** parsed merchant from OCR */
  detectedMerchant?: string;
  /** parsed date from OCR */
  detectedDate?: string;
  createdAt: Date;
}

export interface AppSettings {
  theme: 'dark' | 'light';
  currency: string;
  currencySymbol: string;
  locale: string;
  monthStartDay: number;
}

/** Default categories seeded on first run */
export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'createdAt'>[] = [
  { name: 'Comida', icon: 'UtensilsCrossed', color: '#f59e0b', type: 'expense' },
  { name: 'Compra', icon: 'ShoppingCart', color: '#8b5cf6', type: 'expense' },
  { name: 'Casa', icon: 'Home', color: '#3b82f6', type: 'expense' },
  { name: 'Transporte', icon: 'Car', color: '#6366f1', type: 'expense' },
  { name: 'Salud', icon: 'HeartPulse', color: '#ef4444', type: 'expense' },
  { name: 'Ocio', icon: 'Gamepad2', color: '#ec4899', type: 'expense' },
  { name: 'Educacion', icon: 'GraduationCap', color: '#14b8a6', type: 'expense' },
  { name: 'Hobby', icon: 'Palette', color: '#f97316', type: 'expense' },
  { name: 'Suscripciones', icon: 'CreditCard', color: '#a855f7', type: 'expense' },
  { name: 'Otros', icon: 'MoreHorizontal', color: '#6b7280', type: 'expense' },
  { name: 'Trabajo', icon: 'Briefcase', color: '#10b981', type: 'income' },
  { name: 'Freelance', icon: 'Laptop', color: '#22d3ee', type: 'income' },
  { name: 'Inversiones', icon: 'TrendingUp', color: '#84cc16', type: 'income' },
  { name: 'Otros Ingresos', icon: 'Wallet', color: '#34d399', type: 'income' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  currency: 'EUR',
  currencySymbol: '\u20AC',
  locale: 'es-ES',
  monthStartDay: 1,
};
