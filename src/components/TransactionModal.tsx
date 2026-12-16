import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  type CurrencyCode,
  type Transaction,
  type TransactionPayload,
  type TransactionType,
} from '../types/ledger';
import { formatMoney, getTodayDateKey } from '../utils/format';

interface TransactionModalProps {
  isOpen: boolean;
  editingTransaction: Transaction | null;
  defaultType?: TransactionType;
  defaultCurrency: CurrencyCode;
  exchangeRate: number;
  onClose: () => void;
  onSave: (payload: TransactionPayload, editingId?: string) => Promise<void>;
}

export function TransactionModal({
  isOpen,
  editingTransaction,
  defaultType = 'expense',
  defaultCurrency,
  exchangeRate,
  onClose,
  onSave,
}: TransactionModalProps) {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [category, setCategory] = useState('food');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [date, setDate] = useState(getTodayDateKey());
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingTransaction) {
      setType(editingTransaction.type);
      setTitle(editingTransaction.title);
      setAmount(String(editingTransaction.amount));
      setCurrency(editingTransaction.currency);
      setCategory(editingTransaction.category);
      setPaymentMethod(editingTransaction.paymentMethod);
      setDate(editingTransaction.date);
      setNote(editingTransaction.note);
    } else {
      setType(defaultType);
      setTitle('');
      setAmount('');
      setCurrency(defaultCurrency);
      setCategory(defaultType === 'income' ? 'salary' : 'food');
      setPaymentMethod('cash');
      setDate(getTodayDateKey());
      setNote('');
    }
  }, [isOpen, editingTransaction, defaultType, defaultCurrency]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    const valid = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!valid.some((c) => c.id === category)) {
      setCategory(valid[0].id);
    }
  };

  const numericAmount = Number(amount);
  const convertedPreview =
    Number.isFinite(numericAmount) && numericAmount > 0
      ? currency === 'USD'
        ? formatMoney(numericAmount * exchangeRate, 'KHR')
        : formatMoney(numericAmount / exchangeRate, 'USD')
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('សូមបញ្ចូលចំណងជើងប្រតិបត្តិការ។');
      return;
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError('សូមបញ្ចូលចំនួនទឹកប្រាក់ឱ្យបានត្រឹមត្រូវ (ធំជាង ០)។');
      return;
    }

    setSubmitting(true);
    try {
      await onSave(
        {
          type,
          title: title.trim(),
          amount: numericAmount,
          currency,
          category,
          paymentMethod,
          date,
          note: note.trim(),
        },
        editingTransaction?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មានបញ្ហាក្នុងការរក្សាទុក។');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 id="tx-modal-title" className="text-lg font-semibold text-slate-900">
            {editingTransaction ? 'កែប្រែប្រតិបត្តិការ' : 'កត់ត្រាចំណូល / ចំណាយថ្មី'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-slate-900"
            aria-label="បិទ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">
              ប្រភេទប្រតិបត្តិការ
            </label>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleTypeChange('expense')}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  type === 'expense'
                    ? 'bg-white text-red-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ចំណាយ (-)
              </button>
              <button
                type="button"
                onClick={() => handleTypeChange('income')}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  type === 'income'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ចំណូល (+)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="tx-amount"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                ចំនួនទឹកប្រាក់
              </label>
              <input
                id="tx-amount"
                type="number"
                step={currency === 'USD' ? '0.01' : '100'}
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={currency === 'USD' ? '0.00' : '0'}
                className="font-num w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-base font-medium text-slate-900 focus:border-slate-900 focus:outline-none"
                autoFocus
                required
              />
              {convertedPreview && (
                <p className="font-num mt-1 text-xs text-slate-500">
                  ស្មើនឹងប្រហែល {convertedPreview} (1 USD = {exchangeRate.toLocaleString('en-US')} ៛)
                </p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                រូបិយប័ណ្ណ
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`rounded-md px-2 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    currency === 'USD'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('KHR')}
                  className={`rounded-md px-2 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                    currency === 'KHR'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  KHR (៛)
                </button>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="tx-title"
              className="mb-1.5 block text-xs font-medium text-slate-600"
            >
              ចំណងជើង / បរិយាយសង្ខេប
            </label>
            <input
              id="tx-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'income'
                  ? 'ឧ. ប្រាក់ខែ, លក់ផលិតផល...'
                  : 'ឧ. អាហារថ្ងៃត្រង់, ចាក់សាំងម៉ូតូ...'
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-category"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                ប្រភេទ (Category)
              </label>
              <select
                id="tx-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="tx-payment"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                វិធីសាស្ត្រទូទាត់
              </label>
              <select
                id="tx-payment"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm.id} value={pm.id}>
                    {pm.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="tx-date"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                កាលបរិច្ឆេទ
              </label>
              <input
                id="tx-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="font-num w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                required
              />
            </div>

            <div>
              <label
                htmlFor="tx-note"
                className="mb-1.5 block text-xs font-medium text-slate-600"
              >
                កំណត់ចំណាំ (ស្រេចចិត្ត)
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={400}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="ព័ត៌មានបន្ថែម..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {submitting
                ? 'កំពុងរក្សាទុក...'
                : editingTransaction
                  ? 'រក្សាទុកការកែប្រែ'
                  : 'រក្សាទុក'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
