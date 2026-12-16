import { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  CATEGORY_MAP,
  PAYMENT_METHOD_MAP,
  type CurrencyCode,
  type Transaction,
} from '../types/ledger';
import {
  formatKhmerDate,
  formatKhmerMonth,
  formatMoney,
  fromUsd,
  toUsd,
} from '../utils/format';
import { CashflowChart } from './CashflowChart';

interface DashboardViewProps {
  transactions: Transaction[];
  loading: boolean;
  monthKey: string;
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onAddNew: (type?: 'income' | 'expense') => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (id: string) => Promise<void>;
  onViewAllLedger: () => void;
}

export function DashboardView({
  transactions,
  loading,
  monthKey,
  displayCurrency,
  exchangeRate,
  onAddNew,
  onEdit,
  onDelete,
  onViewAllLedger,
}: DashboardViewProps) {
  const monthlyTx = useMemo(
    () => transactions.filter((tx) => tx.date.startsWith(monthKey)),
    [transactions, monthKey]
  );

  const summary = useMemo(() => {
    let incomeUsd = 0;
    let expenseUsd = 0;
    const categoryExpenseUsd = new Map<string, number>();

    for (const tx of monthlyTx) {
      const usd = toUsd(tx.amount, tx.currency, exchangeRate);
      if (tx.type === 'income') {
        incomeUsd += usd;
      } else {
        expenseUsd += usd;
        categoryExpenseUsd.set(
          tx.category,
          (categoryExpenseUsd.get(tx.category) ?? 0) + usd
        );
      }
    }

    const netUsd = incomeUsd - expenseUsd;
    const savingsRate = incomeUsd > 0 ? Math.round((netUsd / incomeUsd) * 100) : 0;

    const categoryBreakdown = Array.from(categoryExpenseUsd.entries())
      .map(([catId, usd]) => {
        const meta = CATEGORY_MAP[catId];
        return {
          id: catId,
          label: meta?.label ?? catId,
          color: meta?.color ?? '#64748b',
          amount: fromUsd(usd, displayCurrency, exchangeRate),
          percent: expenseUsd > 0 ? Math.round((usd / expenseUsd) * 100) : 0,
        };
      })
      .sort((a, b) => b.amount - a.amount);

    return {
      income: fromUsd(incomeUsd, displayCurrency, exchangeRate),
      expense: fromUsd(expenseUsd, displayCurrency, exchangeRate),
      net: fromUsd(netUsd, displayCurrency, exchangeRate),
      savingsRate,
      count: monthlyTx.length,
      categoryBreakdown,
    };
  }, [monthlyTx, displayCurrency, exchangeRate]);

  const recentTx = monthlyTx.slice(0, 7);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">សមតុល្យសុទ្ធ ({formatKhmerMonth(monthKey)})</p>
          <p
            className={`font-num mt-2 text-2xl font-bold tracking-tight ${
              summary.net >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {formatMoney(summary.net, displayCurrency, { signed: summary.net !== 0 })}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {summary.net >= 0 ? 'ស្ថានភាពហិរញ្ញវត្ថុវិជ្ជមាន' : 'ចំណាយលើសចំណូល'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">ចំណូលសរុប</p>
          <p className="font-num mt-2 text-2xl font-bold tracking-tight text-emerald-700">
            {formatMoney(summary.income, displayCurrency)}
          </p>
          <p className="font-num mt-1.5 text-xs text-slate-500">
            {monthlyTx.filter((t) => t.type === 'income').length} ប្រតិបត្តិការចូល
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">ចំណាយសរុប</p>
          <p className="font-num mt-2 text-2xl font-bold tracking-tight text-red-700">
            {formatMoney(summary.expense, displayCurrency)}
          </p>
          <p className="font-num mt-1.5 text-xs text-slate-500">
            {monthlyTx.filter((t) => t.type === 'expense').length} ប្រតិបត្តិការចេញ
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">អត្រាសន្សំប្រចាំខែ</p>
          <p className="font-num mt-2 text-2xl font-bold tracking-tight text-slate-900">
            {summary.savingsRate}%
          </p>
          <p className="font-num mt-1.5 text-xs text-slate-500">
            សរុប {summary.count} កំណត់ត្រាក្នុងខែនេះ
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                លំហូរសាច់ប្រាក់ប្រចាំថ្ងៃ
              </h2>
              <p className="text-xs text-slate-500">
                ប្រៀបធៀបចំណូល និងចំណាយក្នុង {formatKhmerMonth(monthKey)}
              </p>
            </div>
            <span className="font-num text-xs text-slate-500">
              អត្រាប្តូរប្រាក់: 1 USD = {exchangeRate.toLocaleString('en-US')} ៛
            </span>
          </div>

          <CashflowChart
            transactions={monthlyTx}
            monthKey={monthKey}
            displayCurrency={displayCurrency}
            exchangeRate={exchangeRate}
          />
        </section>

        <section className="flex flex-col rounded-xl border border-slate-200 bg-white p-6">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              សមាមាត្រចំណាយតាមប្រភេទ
            </h2>
            <p className="text-xs text-slate-500">
              ការបែងចែកការចំណាយក្នុងខែនេះ
            </p>
          </div>

          {summary.categoryBreakdown.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <p className="text-sm text-slate-500">មិនទាន់មានទិន្នន័យចំណាយក្នុងខែនេះទេ</p>
              <button
                type="button"
                onClick={() => onAddNew('expense')}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                កត់ត្រាចំណាយ
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {summary.categoryBreakdown.slice(0, 6).map((item) => (
                <div key={item.id}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-slate-800">
                      {item.label}
                    </span>
                    <span className="font-num shrink-0 text-slate-600">
                      {formatMoney(item.amount, displayCurrency)} · {item.percent}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, item.percent)}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ប្រតិបត្តិការថ្មីៗ ({formatKhmerMonth(monthKey)})
            </h2>
            <p className="text-xs text-slate-500">
              ចំណូល និងចំណាយដែលបានកត់ត្រាចុងក្រោយគេ
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllLedger}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            <span>មើលបញ្ជីទាំងអស់</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {recentTx.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              មិនទាន់មានកំណត់ត្រាក្នុង {formatKhmerMonth(monthKey)} នៅឡើយទេ
            </p>
            <p className="mt-1 text-xs text-slate-500">
              ចាប់ផ្តើមកត់ត្រាចំណូល ឬចំណាយប្រចាំថ្ងៃរបស់អ្នកដើម្បីតាមដានលំហូរសាច់ប្រាក់។
            </p>
            <button
              type="button"
              onClick={() => onAddNew('expense')}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              កត់ត្រាដំបូង
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {recentTx.map((tx) => {
              const cat = CATEGORY_MAP[tx.category]?.label ?? tx.category;
              const pm = PAYMENT_METHOD_MAP[tx.paymentMethod] ?? tx.paymentMethod;
              const isIncome = tx.type === 'income';
              return (
                <div
                  key={tx.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 transition-colors hover:bg-slate-50"
                >
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                        isIncome
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-red-200 bg-red-50 text-red-700'
                      }`}
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="h-4 w-4" />
                      ) : (
                        <ArrowUpRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {tx.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {cat} <span aria-hidden="true">·</span> {pm}{' '}
                        <span aria-hidden="true">·</span>{' '}
                        <span className="font-num">{formatKhmerDate(tx.date)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p
                        className={`font-num text-sm font-semibold ${
                          isIncome ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatMoney(tx.amount, tx.currency)}
                      </p>
                      {tx.currency !== displayCurrency && (
                        <p className="font-num text-xs text-slate-400">
                          ≈{' '}
                          {formatMoney(
                            fromUsd(
                              toUsd(tx.amount, tx.currency, exchangeRate),
                              displayCurrency,
                              exchangeRate
                            ),
                            displayCurrency
                          )}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-800"
                        aria-label="កែប្រែ"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(tx.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                        aria-label="លុប"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
