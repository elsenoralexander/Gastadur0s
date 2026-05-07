import { v4 as uuid } from 'uuid';
import type { TransactionType } from '@/domain/types';

export interface DetectedRow {
  id: string;
  selected: boolean;
  date: Date;
  description: string;
  concept: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  confidence: 'high' | 'medium' | 'low';
}

/** Parse a Spanish amount string like "1.234,56" or "-456,78" or "1234.56" */
function parseSpanishAmount(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s/g, '');
  // Spanish: 1.234,56 → remove dots, replace comma with dot
  const es = cleaned.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(es);
  return isNaN(n) ? null : n;
}

/** Try to parse a date from common Spanish bank formats */
function parseDate(raw: string): Date | null {
  // dd/mm/yyyy or dd-mm-yyyy or dd.mm.yyyy
  const m = raw.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (m) {
    const [, d, mo, y] = m;
    const year = y.length === 2 ? 2000 + parseInt(y) : parseInt(y);
    const date = new Date(year, parseInt(mo) - 1, parseInt(d));
    if (!isNaN(date.getTime())) return date;
  }
  return null;
}

/**
 * Main parser: given raw OCR text from a bank statement screenshot,
 * return an array of detected transaction rows.
 *
 * Strategy:
 * - Split into lines
 * - For each line find: date token + description text + amount token
 * - Determine type by sign of amount
 * - Return rows sorted by date desc
 */
export function parseBankStatement(text: string, categorize: (desc: string) => { categoryId: string; confidence: 'high' | 'medium' | 'low' }): DetectedRow[] {
  const rows: DetectedRow[] = [];
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 3);

  // Amount pattern: optional sign, digits, optional thousands sep, decimal part
  // Matches: -1.234,56 | 1234,56 | -234.56 | +1.234,56 | 464,000
  const amountRe = /([+\-]?\d{1,3}(?:[.,]\d{3})*[.,]\d{2,3})/g;
  // Date pattern at start of token
  const dateTokenRe = /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{2,4}$/;

  for (const line of lines) {
    const tokens = line.split(/\s{2,}|\t/).map(t => t.trim()).filter(Boolean);
    if (tokens.length < 2) continue;

    // Find date token
    let dateToken: string | null = null;
    let dateIdx = -1;
    for (let i = 0; i < Math.min(tokens.length, 3); i++) {
      if (dateTokenRe.test(tokens[i])) {
        dateToken = tokens[i];
        dateIdx = i;
        break;
      }
    }

    // Find amount tokens (rightmost two look like amounts — last is often balance, second-last is movement)
    const amountMatches = [...line.matchAll(amountRe)];
    if (amountMatches.length === 0) continue;

    // Use second-to-last amount if there's a balance column, else last
    const amountRaw = amountMatches.length >= 2
      ? amountMatches[amountMatches.length - 2][0]
      : amountMatches[amountMatches.length - 1][0];

    const amount = parseSpanishAmount(amountRaw);
    if (amount === null || Math.abs(amount) < 0.01) continue;

    // Description: everything between date and the amounts
    // Strip all amount-like tokens and date from the line
    let desc = line;
    // Remove date
    if (dateToken) desc = desc.replace(dateToken, '');
    // Remove all amounts
    desc = desc.replace(amountRe, '').replace(/\s{2,}/g, ' ').trim();
    // Clean leading/trailing punctuation
    desc = desc.replace(/^[\s\-|:]+|[\s\-|:]+$/g, '').trim();

    if (desc.length < 2) continue;

    const date = dateToken ? (parseDate(dateToken) ?? new Date()) : new Date();
    // Negative = expense, positive = income
    const type: TransactionType = amount < 0 ? 'expense' : 'income';
    const absAmount = Math.abs(amount);

    const { categoryId, confidence } = categorize(desc);

    rows.push({
      id: uuid(),
      selected: true,
      date,
      description: desc.substring(0, 80),
      concept: '',
      amount: absAmount,
      type,
      categoryId,
      confidence,
    });
  }

  // Deduplicate: same date + same amount + very similar description
  const deduped = rows.filter((row, i) =>
    !rows.slice(0, i).some(
      prev =>
        prev.date.toDateString() === row.date.toDateString() &&
        prev.amount === row.amount &&
        prev.description.slice(0, 20) === row.description.slice(0, 20)
    )
  );

  return deduped.sort((a, b) => b.date.getTime() - a.date.getTime());
}
