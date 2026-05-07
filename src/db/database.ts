import Dexie, { type EntityTable } from 'dexie';
import type { Transaction, Category, RecurringRule, AppSettings, Receipt } from '@/domain/types';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '@/domain/types';
import { v4 as uuid } from 'uuid';

export class GastaduroDB extends Dexie {
  transactions!: EntityTable<Transaction, 'id'>;
  categories!: EntityTable<Category, 'id'>;
  recurringRules!: EntityTable<RecurringRule, 'id'>;
  settings!: EntityTable<AppSettings & { id: string }, 'id'>;
  receipts!: EntityTable<Receipt, 'id'>;

  constructor() {
    super('gastadur0s');

    this.version(1).stores({
      transactions:
        'id, type, categoryId, fixedOrVariable, date, createdAt, recurringRuleId',
      categories: 'id, name, type',
      recurringRules: 'id, type, categoryId, periodicity, active',
      settings: 'id',
    });

    this.version(2).stores({
      transactions:
        'id, type, categoryId, fixedOrVariable, date, createdAt, recurringRuleId',
      categories: 'id, name, type',
      recurringRules: 'id, type, categoryId, periodicity, active',
      settings: 'id',
      receipts: 'id, transactionId, createdAt, mimeType',
    });
  }
}

export const db = new GastaduroDB();

/** Seed default categories and settings on first run */
export async function seedDatabase(): Promise<void> {
  const categoryCount = await db.categories.count();
  if (categoryCount === 0) {
    const categories: Category[] = DEFAULT_CATEGORIES.map((c) => ({
      ...c,
      id: uuid(),
      createdAt: new Date(),
    }));
    await db.categories.bulkAdd(categories);
  }

  const settingsCount = await db.settings.count();
  if (settingsCount === 0) {
    await db.settings.add({ ...DEFAULT_SETTINGS, id: 'app-settings' });
  }
}
