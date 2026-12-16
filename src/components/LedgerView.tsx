import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_MAP,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHOD_MAP,
  type CurrencyCode,
  type Transaction,
} from '../types/ledger';
import {
  formatKhmerDate,
  formatMoney,
  fromUsd,
  toUsd,
} from '../utils/format';

interface LedgerViewProps {
  transactions: Transaction[];
  loading: boolean;
  monthKey: string;
  showAllMonths: boolean;
  onToggleAllMonths: (all: boolean) => void;
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onAddNew: () => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
}

export function LedgerView({
  transactions,
  loading,
  monthKey,
  showAllMonths,
  onToggleAllMonths,
  displayCurrency,
  exchangeRate,
  onAddNew,
  onEdit,
  onDelete,
}: LedgerViewProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [currencyFilter, setCurrencyFilter] = useState<'all' | 'USD' | 'KHR'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (!showAllMonths && !tx.date.startsWith(monthKey)) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (currencyFilter !== 'all' && tx.currency !== currencyFilter) return false;
      if (q) {
        const catLabel = CATEGORY_MAP[tx.category]?.label.toLowerCase() ?? '';
        const pmLabel = (PAYMENT_METHOD_MAP[tx.paymentMethod] ?? '').toLowerCase();
        const match =
          tx.title.toLowerCase().includes(q) ||
          tx.note.toLowerCase().includes(q) ||
          catLabel.includes(q) ||
          pmLabel.includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [
    transactions,
    showAllMonths,
    monthKey,
    typeFilter,
    categoryFilter,
    currencyFilter,
    search,
  ]);

  const totals = useMemo(() => {
    let incUsd = 0;
    let expUsd = 0;
    for (const tx of filtered) {
      const usd = toUsd(tx.amount, tx.currency, exchangeRate);
      if (tx.type === 'income') incUsd += usd;
      else expUsd += usd;
    }
    return {
      income: fromUsd(incUsd, displayCurrency, exchangeRate),
      expense: fromUsd(expUsd, displayCurrency, exchangeRate),
      net: fromUsd(incUsd - expUsd, displayCurrency, exchangeRate),
    };
  }, [filtered, displayCurrency, exchangeRate]);

  const exportUrl = `/api/export/csv?${new URLSearchParams({
    ...(showAllMonths ? {} : { month: monthKey }),
    ...(typeFilter !== 'all' ? { type: typeFilter } : {}),
  }).toString()}`;

  const availableCategories =
    typeFilter === 'income'
      ? INCOME_CATEGORIES
      : typeFilter === 'expense'
        ? EXPENSE_CATEGORIES
        : [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ស្វែងរកតាមចំណងជើង ប្រភេទ ឬកំណត់ចំណាំ..."
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  { id: 'all', label: 'ទាំងអស់' },
                  { id: 'income', label: 'ចំណូល' },
                  { id: 'expense', label: 'ចំណាយ' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setTypeFilter(tab.id);
                    setCategoryFilter('all');
                  }}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    typeFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="ត្រងតាមប្រភេទ"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">គ្រប់ប្រភេទ</option>
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>

            <select
              value={currencyFilter}
              onChange={(e) =>
                setCurrencyFilter(e.target.value as 'all' | 'USD' | 'KHR')
              }
              aria-label="ត្រងតាមរូបិយប័ណ្ណ"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
            >
              <option value="all">គ្រប់រូបិយប័ណ្ណ</option>
              <option value="USD">USD ($)</option>
              <option value="KHR">KHR (៛)</option>
            </select>

            <button
              type="button"
              onClick={() => onToggleAllMonths(!showAllMonths)}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                showAllMonths
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {showAllMonths ? 'បង្ហាញគ្រប់ខែ' : 'តែខែដែលបានជ្រើស'}
            </button>

            <a
              href={exportUrl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>នាំចេញ CSV</span>
            </a>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-6 border-t border-slate-200 pt-3 text-xs text-slate-600">
          <span>
            បង្ហាញ <strong className="font-num text-slate-900">{filtered.length}</strong> ប្រតិបត្តិការ
          </span>
          <span>
            ចំណូល:{' '}
            <strong className="font-num text-emerald-700">
              {formatMoney(totals.income, displayCurrency)}
            </strong>
          </span>
          <span>
            ចំណាយ:{' '}
            <strong className="font-num text-red-700">
              {formatMoney(totals.expense, displayCurrency)}
            </strong>
          </span>
          <span>
            សមតុល្យសុទ្ធ:{' '}
            <strong
              className={`font-num ${
                totals.net >= 0 ? 'text-slate-900' : 'text-red-700'
              }`}
            >
              {formatMoney(totals.net, displayCurrency, { signed: totals.net !== 0 })}
            </strong>
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="divide-y divide-slate-200">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 animate-pulse bg-white px-6 py-3" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-700">
              រកមិនឃើញប្រតិបត្តិការដែលត្រូវគ្នាទេ
            </p>
            <p className="mt-1 text-xs text-slate-500">
              សាកល្បងផ្លាស់ប្តូរពាក្យស្វែងរក ឬបន្ថែមប្រតិបត្តិការថ្មី។
            </p>
            <button
              type="button"
              onClick={onAddNew}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              កត់ត្រាថ្មី
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-5 py-3">កាលបរិច្ឆេទ</th>
                  <th className="px-5 py-3">ចំណងជើង និងកំណត់ចំណាំ</th>
                  <th className="px-5 py-3">ប្រភេទ និងការទូទាត់</th>
                  <th className="px-5 py-3">ស្ថានភាព</th>
                  <th className="px-5 py-3 text-right">ទឹកប្រាក់</th>
                  <th className="px-5 py-3 text-right">សកម្មភាព</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((tx) => {
                  const cat = CATEGORY_MAP[tx.category]?.label ?? tx.category;
                  const pm = PAYMENT_METHOD_MAP[tx.paymentMethod] ?? tx.paymentMethod;
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50"
                    >
                      <td className="font-num px-5 py-3 text-xs whitespace-nowrap text-slate-600">
                        {formatKhmerDate(tx.date)}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-slate-900">{tx.title}</p>
                        {tx.note && (
                          <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500">
                            {tx.note}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                        <span>{cat}</span>
                        <span className="mx-1.5 text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-slate-500">{pm}</span>
                      </td>
                      <td className="px-5 py-3 text-xs whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            isIncome ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowDownLeft className="h-3.5 w-3.5" />
                          ) : (
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          )}
                          <span>{isIncome ? 'ចំណូល' : 'ចំណាយ'}</span>
                        </span>
                      </td>
                      <td className="font-num px-5 py-3 text-right whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            isIncome ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatMoney(tx.amount, tx.currency)}
                        </span>
                        {tx.currency !== displayCurrency && (
                          <span className="block text-xs text-slate-400">
                            ≈{' '}
                            {formatMoney(
                              fromUsd(
                                toUsd(tx.amount, tx.currency, exchangeRate),
                                displayCurrency,
                                exchangeRate
                              ),
                              displayCurrency
                            )}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === tx.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDelete(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700"
                            >
                              បញ្ជាក់លុប
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                            >
                              ទេ
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEdit(tx)}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-900"
                              aria-label="កែប្រែ"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                              aria-label="លុប"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
