export type TransactionType = 'income' | 'expense';
export type CurrencyCode = 'USD' | 'KHR';

export interface Transaction {
  id: string;
  type: TransactionType;
  title: string;
  amount: number;
  currency: CurrencyCode;
  category: string;
  paymentMethod: string;
  date: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionPayload {
  type: TransactionType;
  title: string;
  amount: number;
  currency: CurrencyCode;
  category: string;
  paymentMethod: string;
  date: string;
  note: string;
}

export interface Budget {
  id: string;
  month: string;
  category: string;
  limitUsd: number;
}

export interface LedgerSettings {
  exchangeRate: number;
  displayCurrency: CurrencyCode;
}

export interface CategoryMeta {
  id: string;
  label: string;
  type: TransactionType;
  color: string;
}

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { id: 'salary', label: 'ប្រាក់ខែ', type: 'income', color: '#16A34A' },
  { id: 'business', label: 'អាជីវកម្ម / លក់ដូរ', type: 'income', color: '#0D9488' },
  { id: 'freelance', label: 'ការងារក្រៅម៉ោង', type: 'income', color: '#0284C7' },
  { id: 'bonus', label: 'ប្រាក់រង្វាន់', type: 'income', color: '#15803D' },
  { id: 'investment', label: 'ការវិនិយោគ / ការប្រាក់', type: 'income', color: '#0369A1' },
  { id: 'other_income', label: 'ចំណូលផ្សេងៗ', type: 'income', color: '#475569' },
];

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { id: 'food', label: 'ម្ហូបអាហារ និងភេសជ្ជៈ', type: 'expense', color: '#EA580C' },
  { id: 'transport', label: 'ធ្វើដំណើរ និងសាំង', type: 'expense', color: '#0284C7' },
  { id: 'housing', label: 'ផ្ទះសម្បែង និងទឹកភ្លើង', type: 'expense', color: '#4F46E5' },
  { id: 'shopping', label: 'ទិញទំនិញប្រើប្រាស់', type: 'expense', color: '#DB2777' },
  { id: 'health', label: 'សុខភាព និងឱសថ', type: 'expense', color: '#DC2626' },
  { id: 'education', label: 'ការសិក្សា', type: 'expense', color: '#0D9488' },
  { id: 'family', label: 'គ្រួសារ និងជំនួយ', type: 'expense', color: '#D97706' },
  { id: 'entertainment', label: 'កម្សាន្ត', type: 'expense', color: '#7C3AED' },
  { id: 'other_expense', label: 'ចំណាយផ្សេងៗ', type: 'expense', color: '#475569' },
];

export const PAYMENT_METHODS: Array<{ id: string; label: string }> = [
  { id: 'cash', label: 'សាច់ប្រាក់' },
  { id: 'aba', label: 'ABA Bank' },
  { id: 'acleda', label: 'ACLEDA / KHQR' },
  { id: 'wing', label: 'Wing / TrueMoney' },
  { id: 'card', label: 'កាតធនាគារ' },
];

export const CATEGORY_MAP: Record<string, CategoryMeta> = Object.fromEntries(
  [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES].map((cat) => [cat.id, cat])
);

export const PAYMENT_METHOD_MAP: Record<string, string> = Object.fromEntries(
  PAYMENT_METHODS.map((pm) => [pm.id, pm.label])
);
