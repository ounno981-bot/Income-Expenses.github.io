import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Trash2 } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  type Budget,
  type CurrencyCode,
  type Transaction,
} from '../types/ledger';
import {
  formatKhmerMonth,
  formatMoney,
  fromUsd,
  toUsd,
} from '../utils/format';

interface BudgetsViewProps {
  monthKey: string;
  transactions: Transaction[];
  budgets: Budget[];
  displayCurrency: CurrencyCode;
  exchangeRate: number;
  onSaveBudget: (payload: {
    month: string;
    category: string;
    limitUsd: number;
  }) => Promise<void>;
  onDeleteBudget: (id: string) => Promise<void>;
}

export function BudgetsView({
  monthKey,
  transactions,
  budgets,
  displayCurrency,
  exchangeRate,
  onSaveBudget,
  onDeleteBudget,
}: BudgetsViewProps) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].id);
  const [limitInput, setLimitInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const spentByCategoryUsd = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.type !== 'expense' || !tx.date.startsWith(monthKey)) continue;
      const usd = toUsd(tx.amount, tx.currency, exchangeRate);
      map.set(tx.category, (map.get(tx.category) ?? 0) + usd);
    }
    return map;
  }, [transactions, monthKey, exchangeRate]);

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month === monthKey),
    [budgets, monthKey]
  );

  const totals = useMemo(() => {
    let totalLimitUsd = 0;
    let totalSpentInBudgetedUsd = 0;
    for (const b of monthBudgets) {
      totalLimitUsd += b.limitUsd;
      totalSpentInBudgetedUsd += spentByCategoryUsd.get(b.category) ?? 0;
    }
    return {
      limit: fromUsd(totalLimitUsd, displayCurrency, exchangeRate),
      spent: fromUsd(totalSpentInBudgetedUsd, displayCurrency, exchangeRate),
      remaining: fromUsd(
        totalLimitUsd - totalSpentInBudgetedUsd,
        displayCurrency,
        exchangeRate
      ),
    };
  }, [monthBudgets, spentByCategoryUsd, displayCurrency, exchangeRate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const num = Number(limitInput);
    if (!Number.isFinite(num) || num <= 0) {
      setError('សូមបញ្ចូលកម្រិតថវិកាដែលធំជាង ០។');
      return;
    }
    setSaving(true);
    try {
      const limitUsd =
        displayCurrency === 'USD' ? num : num / exchangeRate;
      await onSaveBudget({
        month: monthKey,
        category,
        limitUsd: Math.round(limitUsd * 100) / 100,
      });
      setLimitInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចរក្សាទុកថវិកាបានទេ។');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">
            ថវិកាកំណត់សរុប ({formatKhmerMonth(monthKey)})
          </p>
          <p className="font-num mt-2 text-2xl font-bold text-slate-900">
            {formatMoney(totals.limit, displayCurrency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">បានចំណាយជាក់ស្តែង</p>
          <p className="font-num mt-2 text-2xl font-bold text-slate-900">
            {formatMoney(totals.spent, displayCurrency)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-medium text-slate-500">ថវិកានៅសល់</p>
          <p
            className={`font-num mt-2 text-2xl font-bold ${
              totals.remaining >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatMoney(totals.remaining, displayCurrency, {
              signed: totals.remaining < 0,
            })}
          </p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          កំណត់ថវិកាប្រចាំខែតាមប្រភេទចំណាយ
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          ជ្រើសរើសប្រភេទចំណាយ និងកំណត់ដែនកំណត់សម្រាប់ {formatKhmerMonth(monthKey)} (គិតជា{' '}
          {displayCurrency})
        </p>

        <form
          onSubmit={handleSubmit}
          className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4"
        >
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="ប្រភេទចំណាយ"
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none sm:col-span-2"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>

          <input
            type="number"
            min="0"
            step={displayCurrency === 'USD' ? '1' : '1000'}
            value={limitInput}
            onChange={(e) => setLimitInput(e.target.value)}
            placeholder={`ចំនួន (${displayCurrency})`}
            className="font-num rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            required
          />

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
          >
            {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកថវិកា'}
          </button>
        </form>
        {error && (
          <p className="mt-2 text-xs font-medium text-red-700">{error}</p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            បញ្ជីតាមដានថវិកា ({formatKhmerMonth(monthKey)})
          </h2>
        </div>

        {monthBudgets.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              មិនទាន់មានផែនការថវិកាសម្រាប់ខែនេះនៅឡើយទេ
            </p>
            <p className="mt-1 text-xs text-slate-500">
              ប្រើទម្រង់ខាងលើដើម្បីកំណត់ដែនកំណត់ចំណាយប្រចាំខែ។
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {monthBudgets.map((b) => {
              const meta = EXPENSE_CATEGORIES.find((c) => c.id === b.category);
              const spentUsd = spentByCategoryUsd.get(b.category) ?? 0;
              const pct = b.limitUsd > 0 ? Math.round((spentUsd / b.limitUsd) * 100) : 0;
              const limitDisplay = fromUsd(b.limitUsd, displayCurrency, exchangeRate);
              const spentDisplay = fromUsd(spentUsd, displayCurrency, exchangeRate);
              const isOver = pct > 100;
              const isWarning = !isOver && pct >= 80;

              return (
                <div key={b.id} className="px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {meta?.label ?? b.category}
                      </p>
                      <p className="font-num mt-0.5 text-xs text-slate-500">
                        ចំណាយ {formatMoney(spentDisplay, displayCurrency)} / កំណត់{' '}
                        {formatMoney(limitDisplay, displayCurrency)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <span
                        className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                          isOver
                            ? 'text-red-700'
                            : isWarning
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {isOver || isWarning ? (
                          <AlertTriangle className="h-3.5 w-3.5" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        <span className="font-num">{pct}%</span>
                        <span>
                          · {isOver ? 'លើសថវិកា' : isWarning ? 'ជិតដល់កំណត់' : 'ប្រក្រតី'}
                        </span>
                      </span>

                      <button
                        type="button"
                        onClick={() => onDeleteBudget(b.id)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-700"
                        aria-label="លុបថវិកា"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isOver
                          ? 'bg-red-600'
                          : isWarning
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(2, pct))}%` }}
                    />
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
