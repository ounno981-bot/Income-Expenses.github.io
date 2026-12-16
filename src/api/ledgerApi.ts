import type {
  Budget,
  LedgerSettings,
  Transaction,
  TransactionPayload,
} from '../types/ledger';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'មានបញ្ហាក្នុងការភ្ជាប់ទៅម៉ាស៊ីនមេ។');
  }
  return data;
}

export async function fetchTransactions(params?: {
  month?: string;
  type?: string;
  category?: string;
  currency?: string;
  search?: string;
}): Promise<Transaction[]> {
  const searchParams = new URLSearchParams();
  if (params?.month) searchParams.set('month', params.month);
  if (params?.type) searchParams.set('type', params.type);
  if (params?.category) searchParams.set('category', params.category);
  if (params?.currency) searchParams.set('currency', params.currency);
  if (params?.search) searchParams.set('search', params.search);
  const query = searchParams.toString();
  const data = await requestJson<{ transactions: Transaction[] }>(
    `/api/transactions${query ? `?${query}` : ''}`
  );
  return data.transactions;
}

export async function createTransaction(
  payload: TransactionPayload
): Promise<Transaction> {
  const data = await requestJson<{ transaction: Transaction }>(
    '/api/transactions',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return data.transaction;
}

export async function updateTransaction(
  id: string,
  payload: TransactionPayload
): Promise<Transaction> {
  const data = await requestJson<{ transaction: Transaction }>(
    `/api/transactions/${encodeURIComponent(id)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    }
  );
  return data.transaction;
}

export async function deleteTransaction(id: string): Promise<void> {
  await requestJson<{ deleted: boolean }>(
    `/api/transactions/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function clearAllTransactions(): Promise<void> {
  await requestJson<{ cleared: boolean }>('/api/transactions', {
    method: 'DELETE',
  });
}

export async function fetchBudgets(month?: string): Promise<Budget[]> {
  const query = month ? `?month=${encodeURIComponent(month)}` : '';
  const data = await requestJson<{ budgets: Budget[] }>(`/api/budgets${query}`);
  return data.budgets;
}

export async function saveBudget(payload: {
  month: string;
  category: string;
  limitUsd: number;
}): Promise<Budget> {
  const data = await requestJson<{ budget: Budget }>('/api/budgets', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return data.budget;
}

export async function deleteBudget(id: string): Promise<void> {
  await requestJson<{ deleted: boolean }>(
    `/api/budgets/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    }
  );
}

export async function fetchSettings(): Promise<{
  settings: LedgerSettings;
  storage: 'mongodb' | 'local';
}> {
  return requestJson<{
    settings: LedgerSettings;
    storage: 'mongodb' | 'local';
  }>('/api/settings');
}

export async function saveSettings(
  settings: LedgerSettings
): Promise<LedgerSettings> {
  const data = await requestJson<{ settings: LedgerSettings }>('/api/settings', {
    method: 'PUT',
    body: JSON.stringify(settings),
  });
  return data.settings;
}
