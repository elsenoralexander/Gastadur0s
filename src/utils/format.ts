import { format, startOfMonth, endOfMonth, subMonths, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';

export function formatCurrency(amount: number, symbol = '\u20AC'): string {
  return `${amount.toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}${symbol}`;
}

export function formatDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd MMM yyyy', { locale: es });
}

export function formatDateShort(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return format(d, 'dd/MM/yy');
}

export function formatMonth(date: Date): string {
  return format(date, 'MMMM yyyy', { locale: es });
}

export function getCurrentMonthRange(): { start: Date; end: Date } {
  const now = new Date();
  return {
    start: startOfMonth(now),
    end: endOfMonth(now),
  };
}

export function getLastNMonthsRange(n: number): { start: Date; end: Date } {
  const now = new Date();
  return {
    start: startOfMonth(subMonths(now, n - 1)),
    end: endOfMonth(now),
  };
}

export function isInDateRange(
  date: Date,
  range: { start: Date; end: Date }
): boolean {
  return isWithinInterval(date, { start: range.start, end: range.end });
}

export function getPeriodicityLabel(p: string): string {
  const labels: Record<string, string> = {
    daily: 'Diario',
    weekly: 'Semanal',
    monthly: 'Mensual',
    yearly: 'Anual',
  };
  return labels[p] || p;
}
