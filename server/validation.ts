export interface TransactionRecord {
  id: string;
  type: 'income' | 'expense';
  title: string;
  amount: number;
  currency: 'USD' | 'KHR';
  category: string;
  paymentMethod: string;
  date: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetRecord {
  id: string;
  month: string;
  category: string;
  limitUsd: number;
}

export interface LedgerSettings {
  exchangeRate: number;
  displayCurrency: 'USD' | 'KHR';
}

const VALID_INCOME_CATEGORIES = new Set([
  'salary',
  'business',
  'freelance',
  'bonus',
  'investment',
  'other_income',
]);

const VALID_EXPENSE_CATEGORIES = new Set([
  'food',
  'transport',
  'housing',
  'shopping',
  'health',
  'education',
  'family',
  'entertainment',
  'other_expense',
]);

const VALID_PAYMENT_METHODS = new Set([
  'cash',
  'aba',
  'acleda',
  'wing',
  'card',
]);

export function sanitizeString(val: unknown, maxLen: number): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (trimmed.length > maxLen) return trimmed.slice(0, maxLen);
  return trimmed;
}

export function validateTransactionInput(body: unknown): {
  ok: true;
  data: {
    type: 'income' | 'expense';
    title: string;
    amount: number;
    currency: 'USD' | 'KHR';
    category: string;
    paymentMethod: string;
    date: string;
    note: string;
  };
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'ទិន្នន័យមិនត្រឹមត្រូវ។' };
  }

  const raw = body as Record<string, unknown>;
  const type = raw.type;
  if (type !== 'income' && type !== 'expense') {
    return { ok: false, error: 'ប្រភេទប្រតិបត្តិការត្រូវតែជា ចំណូល ឬ ចំណាយ។' };
  }

  const title = sanitizeString(raw.title, 120);
  if (!title || title.length === 0) {
    return { ok: false, error: 'សូមបញ្ចូលចំណងជើងប្រតិបត្តិការ។' };
  }

  const amount = typeof raw.amount === 'number' ? raw.amount : Number(raw.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000_000) {
    return { ok: false, error: 'ទឹកប្រាក់ត្រូវតែធំជាង ០។' };
  }

  const currency = raw.currency === 'KHR' ? 'KHR' : raw.currency === 'USD' ? 'USD' : null;
  if (!currency) {
    return { ok: false, error: 'រូបិយប័ណ្ណត្រូវតែជា USD ឬ KHR។' };
  }

  const category = sanitizeString(raw.category, 50);
  const validCategories = type === 'income' ? VALID_INCOME_CATEGORIES : VALID_EXPENSE_CATEGORIES;
  if (!category || !validCategories.has(category)) {
    return { ok: false, error: 'សូមជ្រើសរើសប្រភេទឱ្យបានត្រឹមត្រូវ។' };
  }

  const paymentMethod = sanitizeString(raw.paymentMethod, 40) || 'cash';
  if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
    return { ok: false, error: 'វិធីសាស្ត្រទូទាត់មិនត្រឹមត្រូវ។' };
  }

  const date = sanitizeString(raw.date, 10);
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'ទម្រង់កាលបរិច្ឆេទមិនត្រឹមត្រូវ (YYYY-MM-DD)។' };
  }
  const parsedDate = new Date(date + 'T00:00:00Z');
  if (Number.isNaN(parsedDate.getTime())) {
    return { ok: false, error: 'កាលបរិច្ឆេទមិនត្រឹមត្រូវ។' };
  }

  const note = sanitizeString(raw.note ?? '', 400) ?? '';

  return {
    ok: true,
    data: {
      type,
      title,
      amount: currency === 'KHR' ? Math.round(amount) : Math.round(amount * 100) / 100,
      currency,
      category,
      paymentMethod,
      date,
      note,
    },
  };
}

export function validateBudgetInput(body: unknown): {
  ok: true;
  data: { month: string; category: string; limitUsd: number };
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'ទិន្នន័យថវិកាមិនត្រឹមត្រូវ។' };
  }
  const raw = body as Record<string, unknown>;
  const month = sanitizeString(raw.month, 7);
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return { ok: false, error: 'ទម្រង់ខែមិនត្រឹមត្រូវ (YYYY-MM)។' };
  }
  const category = sanitizeString(raw.category, 50);
  if (!category || !VALID_EXPENSE_CATEGORIES.has(category)) {
    return { ok: false, error: 'ប្រភេទចំណាយមិនត្រឹមត្រូវ។' };
  }
  const limitUsd = typeof raw.limitUsd === 'number' ? raw.limitUsd : Number(raw.limitUsd);
  if (!Number.isFinite(limitUsd) || limitUsd < 0 || limitUsd > 1_000_000) {
    return { ok: false, error: 'ចំនួនកំណត់ថវិកាមិនត្រឹមត្រូវ។' };
  }
  return {
    ok: true,
    data: {
      month,
      category,
      limitUsd: Math.round(limitUsd * 100) / 100,
    },
  };
}

export function validateSettingsInput(body: unknown): {
  ok: true;
  data: LedgerSettings;
} | { ok: false; error: string } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'ទិន្នន័យការកំណត់មិនត្រឹមត្រូវ។' };
  }
  const raw = body as Record<string, unknown>;
  const exchangeRate =
    typeof raw.exchangeRate === 'number' ? raw.exchangeRate : Number(raw.exchangeRate);
  if (!Number.isFinite(exchangeRate) || exchangeRate < 100 || exchangeRate > 100000) {
    return { ok: false, error: 'អត្រាប្តូរប្រាក់ត្រូវតែនៅចន្លោះ 100 និង 100,000 រៀល។' };
  }
  const displayCurrency = raw.displayCurrency === 'KHR' ? 'KHR' : 'USD';
  return {
    ok: true,
    data: {
      exchangeRate: Math.round(exchangeRate),
      displayCurrency,
    },
  };
}

export function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}
