import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';
import { BudgetModel } from './models/Budget.ts';
import { SettingsModel } from './models/Settings.ts';
import { TransactionModel } from './models/Transaction.ts';
import type {
  BudgetRecord,
  LedgerSettings,
  TransactionRecord,
} from './validation.ts';

interface LocalStoreData {
  initialized: boolean;
  transactions: TransactionRecord[];
  budgets: BudgetRecord[];
  settings: LedgerSettings;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'ledger-store.json');

let useMongo = false;
let localCache: LocalStoreData | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function formatDateOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getCurrentMonth(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function createInitialTransactions(): TransactionRecord[] {
  const now = new Date().toISOString();
  const entries: Array<Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>> = [
    {
      type: 'income',
      title: 'ប្រាក់ខែប្រចាំខែ',
      amount: 850,
      currency: 'USD',
      category: 'salary',
      paymentMethod: 'aba',
      date: formatDateOffset(12),
      note: 'ប្រាក់បៀវត្សរ៍ប្រចាំខែ',
    },
    {
      type: 'expense',
      title: 'ថ្លៃជួលបន្ទប់ និងទឹកភ្លើង',
      amount: 185,
      currency: 'USD',
      category: 'housing',
      paymentMethod: 'aba',
      date: formatDateOffset(10),
      note: 'បង់ថ្លៃបន្ទប់ ១៦០$ និងទឹកភ្លើង ២៥$',
    },
    {
      type: 'expense',
      title: 'ទិញគ្រឿងទេស និងម្ហូបប្រចាំសប្តាហ៍',
      amount: 98000,
      currency: 'KHR',
      category: 'food',
      paymentMethod: 'acleda',
      date: formatDateOffset(7),
      note: 'ទិញនៅផ្សារទំនើប',
    },
    {
      type: 'income',
      title: 'ការងាររចនាគេហទំព័រក្រៅម៉ោង',
      amount: 240,
      currency: 'USD',
      category: 'freelance',
      paymentMethod: 'aba',
      date: formatDateOffset(5),
      note: 'គម្រោងអតិថិជនក្នុងស្រុក',
    },
    {
      type: 'expense',
      title: 'ចាក់សាំងម៉ូតូ',
      amount: 22000,
      currency: 'KHR',
      category: 'transport',
      paymentMethod: 'cash',
      date: formatDateOffset(4),
      note: 'សាំងធម្មតា ពេញធុង',
    },
    {
      type: 'expense',
      title: 'អាហារថ្ងៃត្រង់ និងកាហ្វេ',
      amount: 6.5,
      currency: 'USD',
      category: 'food',
      paymentMethod: 'acleda',
      date: formatDateOffset(2),
      note: 'ជាមួយមិត្តរួមការងារ',
    },
    {
      type: 'expense',
      title: 'ទិញសៀវភៅ និងវគ្គសិក្សាអនឡាញ',
      amount: 28,
      currency: 'USD',
      category: 'education',
      paymentMethod: 'card',
      date: formatDateOffset(1),
      note: 'វគ្គរៀនអភិវឌ្ឍន៍កម្មវិធី',
    },
    {
      type: 'income',
      title: 'ចំណូលលក់ទំនិញអនឡាញ',
      amount: 145000,
      currency: 'KHR',
      category: 'business',
      paymentMethod: 'wing',
      date: formatDateOffset(0),
      note: 'ការបញ្ជាទិញពីអតិថិជនថ្ងៃនេះ',
    },
    {
      type: 'expense',
      title: 'កាហ្វេពេលព្រឹក និងនំប៉័ង',
      amount: 14500,
      currency: 'KHR',
      category: 'food',
      paymentMethod: 'cash',
      date: formatDateOffset(0),
      note: '',
    },
  ];

  return entries.map((entry) => ({
    ...entry,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  }));
}

function createInitialBudgets(): BudgetRecord[] {
  const month = getCurrentMonth();
  return [
    { id: crypto.randomUUID(), month, category: 'food', limitUsd: 180 },
    { id: crypto.randomUUID(), month, category: 'housing', limitUsd: 220 },
    { id: crypto.randomUUID(), month, category: 'transport', limitUsd: 60 },
    { id: crypto.randomUUID(), month, category: 'education', limitUsd: 80 },
  ];
}

async function readLocalStore(): Promise<LocalStoreData> {
  if (localCache) return localCache;

  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw) as LocalStoreData;
    localCache = {
      initialized: Boolean(parsed.initialized),
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      budgets: Array.isArray(parsed.budgets) ? parsed.budgets : [],
      settings: parsed.settings ?? { exchangeRate: 4100, displayCurrency: 'USD' },
    };
    return localCache;
  } catch {
    localCache = {
      initialized: true,
      transactions: createInitialTransactions(),
      budgets: createInitialBudgets(),
      settings: { exchangeRate: 4100, displayCurrency: 'USD' },
    };
    await writeLocalStore(localCache);
    return localCache;
  }
}

async function writeLocalStore(data: LocalStoreData): Promise<void> {
  localCache = data;
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, { recursive: true });
    const tmpFile = `${DATA_FILE}.tmp`;
    await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
    await fs.rename(tmpFile, DATA_FILE);
  });
  await writeQueue;
}

export async function initDatabase(): Promise<'mongodb' | 'local'> {
  const uri = process.env.MONGODB_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      useMongo = true;

      const count = await TransactionModel.countDocuments();
      const existingSettings = await SettingsModel.findOne({ key: 'default' }).lean();
      if (!existingSettings) {
        await SettingsModel.create({
          key: 'default',
          exchangeRate: 4100,
          displayCurrency: 'USD',
        });
        if (count === 0) {
          const initialTx = createInitialTransactions().map(({ id: _id, createdAt: _c, updatedAt: _u, ...rest }) => rest);
          await TransactionModel.insertMany(initialTx);
          const initialBudgets = createInitialBudgets().map(({ id: _id, ...rest }) => rest);
          await BudgetModel.insertMany(initialBudgets);
        }
      }
      console.log('Connected to MongoDB via Mongoose');
      return 'mongodb';
    } catch (err) {
      console.warn('MongoDB connection failed, falling back to local JSON store:', err instanceof Error ? err.message : String(err));
      useMongo = false;
    }
  }
  await readLocalStore();
  console.log('Using local JSON ledger persistence (set MONGODB_URI for MongoDB)');
  return 'local';
}

export function getStorageMode(): 'mongodb' | 'local' {
  return useMongo ? 'mongodb' : 'local';
}

function mapMongoTx(doc: Record<string, unknown>): TransactionRecord {
  return {
    id: String(doc._id),
    type: doc.type === 'income' ? 'income' : 'expense',
    title: String(doc.title ?? ''),
    amount: Number(doc.amount ?? 0),
    currency: doc.currency === 'KHR' ? 'KHR' : 'USD',
    category: String(doc.category ?? ''),
    paymentMethod: String(doc.paymentMethod ?? 'cash'),
    date: String(doc.date ?? ''),
    note: String(doc.note ?? ''),
    createdAt: doc.createdAt ? new Date(doc.createdAt as string | Date).toISOString() : new Date().toISOString(),
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string | Date).toISOString() : new Date().toISOString(),
  };
}

export interface TransactionFilters {
  type?: string;
  category?: string;
  currency?: string;
  month?: string;
  search?: string;
}

export async function listTransactions(filters: TransactionFilters = {}): Promise<TransactionRecord[]> {
  if (useMongo) {
    const query: Record<string, unknown> = {};
    if (filters.type === 'income' || filters.type === 'expense') {
      query.type = filters.type;
    }
    if (filters.category && typeof filters.category === 'string') {
      query.category = filters.category;
    }
    if (filters.currency === 'USD' || filters.currency === 'KHR') {
      query.currency = filters.currency;
    }
    if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
      query.date = { $regex: `^${filters.month}` };
    }
    const docs = await TransactionModel.find(query)
      .sort({ date: -1, createdAt: -1 })
      .lean();
    let results = docs.map((d) => mapMongoTx(d as unknown as Record<string, unknown>));
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      results = results.filter(
        (tx) =>
          tx.title.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q)
      );
    }
    return results;
  }

  const store = await readLocalStore();
  let items = [...store.transactions];
  if (filters.type === 'income' || filters.type === 'expense') {
    items = items.filter((tx) => tx.type === filters.type);
  }
  if (filters.category) {
    items = items.filter((tx) => tx.category === filters.category);
  }
  if (filters.currency === 'USD' || filters.currency === 'KHR') {
    items = items.filter((tx) => tx.currency === filters.currency);
  }
  if (filters.month && /^\d{4}-\d{2}$/.test(filters.month)) {
    items = items.filter((tx) => tx.date.startsWith(filters.month!));
  }
  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    items = items.filter(
      (tx) =>
        tx.title.toLowerCase().includes(q) ||
        tx.note.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q)
    );
  }
  items.sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.createdAt.localeCompare(a.createdAt);
  });
  return items;
}

export async function createTransaction(
  input: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<TransactionRecord> {
  if (useMongo) {
    const created = await TransactionModel.create(input);
    return mapMongoTx(created.toObject() as unknown as Record<string, unknown>);
  }
  const store = await readLocalStore();
  const now = new Date().toISOString();
  const record: TransactionRecord = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  store.transactions.unshift(record);
  await writeLocalStore(store);
  return record;
}

export async function updateTransaction(
  id: string,
  input: Omit<TransactionRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<TransactionRecord | null> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const updated = await TransactionModel.findByIdAndUpdate(
      id,
      { $set: input },
      { new: true, runValidators: true }
    ).lean();
    if (!updated) return null;
    return mapMongoTx(updated as unknown as Record<string, unknown>);
  }

  const store = await readLocalStore();
  const idx = store.transactions.findIndex((tx) => tx.id === id);
  if (idx === -1) return null;
  const updated: TransactionRecord = {
    ...store.transactions[idx],
    ...input,
    updatedAt: new Date().toISOString(),
  };
  store.transactions[idx] = updated;
  await writeLocalStore(store);
  return updated;
}

export async function deleteTransaction(id: string): Promise<boolean> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await TransactionModel.findByIdAndDelete(id);
    return Boolean(res);
  }
  const store = await readLocalStore();
  const before = store.transactions.length;
  store.transactions = store.transactions.filter((tx) => tx.id !== id);
  if (store.transactions.length === before) return false;
  await writeLocalStore(store);
  return true;
}

export async function listBudgets(month?: string): Promise<BudgetRecord[]> {
  if (useMongo) {
    const query: Record<string, unknown> = {};
    if (month && /^\d{4}-\d{2}$/.test(month)) query.month = month;
    const docs = await BudgetModel.find(query).lean();
    return docs.map((d) => ({
      id: String((d as unknown as Record<string, unknown>)._id),
      month: String((d as unknown as Record<string, unknown>).month),
      category: String((d as unknown as Record<string, unknown>).category),
      limitUsd: Number((d as unknown as Record<string, unknown>).limitUsd),
    }));
  }

  const store = await readLocalStore();
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    return store.budgets.filter((b) => b.month === month);
  }
  return [...store.budgets];
}

export async function upsertBudget(input: {
  month: string;
  category: string;
  limitUsd: number;
}): Promise<BudgetRecord> {
  if (useMongo) {
    const doc = await BudgetModel.findOneAndUpdate(
      { month: input.month, category: input.category },
      { $set: { limitUsd: input.limitUsd } },
      { upsert: true, new: true, runValidators: true }
    ).lean();
    const raw = doc as unknown as Record<string, unknown>;
    return {
      id: String(raw._id),
      month: String(raw.month),
      category: String(raw.category),
      limitUsd: Number(raw.limitUsd),
    };
  }

  const store = await readLocalStore();
  const existing = store.budgets.find(
    (b) => b.month === input.month && b.category === input.category
  );
  if (existing) {
    existing.limitUsd = input.limitUsd;
    await writeLocalStore(store);
    return existing;
  }
  const created: BudgetRecord = {
    id: crypto.randomUUID(),
    month: input.month,
    category: input.category,
    limitUsd: input.limitUsd,
  };
  store.budgets.push(created);
  await writeLocalStore(store);
  return created;
}

export async function deleteBudget(id: string): Promise<boolean> {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await BudgetModel.findByIdAndDelete(id);
    return Boolean(res);
  }
  const store = await readLocalStore();
  const before = store.budgets.length;
  store.budgets = store.budgets.filter((b) => b.id !== id);
  if (store.budgets.length === before) return false;
  await writeLocalStore(store);
  return true;
}

export async function getSettings(): Promise<LedgerSettings> {
  if (useMongo) {
    const doc = await SettingsModel.findOne({ key: 'default' }).lean();
    if (!doc) {
      return { exchangeRate: 4100, displayCurrency: 'USD' };
    }
    const raw = doc as unknown as Record<string, unknown>;
    return {
      exchangeRate: Number(raw.exchangeRate ?? 4100),
      displayCurrency: raw.displayCurrency === 'KHR' ? 'KHR' : 'USD',
    };
  }
  const store = await readLocalStore();
  return { ...store.settings };
}

export async function updateSettings(input: LedgerSettings): Promise<LedgerSettings> {
  if (useMongo) {
    const doc = await SettingsModel.findOneAndUpdate(
      { key: 'default' },
      { $set: input },
      { upsert: true, new: true, runValidators: true }
    ).lean();
    const raw = doc as unknown as Record<string, unknown>;
    return {
      exchangeRate: Number(raw.exchangeRate ?? 4100),
      displayCurrency: raw.displayCurrency === 'KHR' ? 'KHR' : 'USD',
    };
  }
  const store = await readLocalStore();
  store.settings = { ...input };
  await writeLocalStore(store);
  return { ...store.settings };
}

export async function clearAllTransactions(): Promise<void> {
  if (useMongo) {
    await TransactionModel.deleteMany({});
    return;
  }
  const store = await readLocalStore();
  store.transactions = [];
  await writeLocalStore(store);
}
