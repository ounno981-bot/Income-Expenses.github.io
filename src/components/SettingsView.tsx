import { useEffect, useState } from 'react';
import { Database, Download, Trash2 } from 'lucide-react';
import type { CurrencyCode, LedgerSettings } from '../types/ledger';

interface SettingsViewProps {
  settings: LedgerSettings;
  storageMode: 'mongodb' | 'local';
  onSaveSettings: (next: LedgerSettings) => Promise<void>;
  onClearAllTransactions: () => Promise<void>;
}

export function SettingsView({
  settings,
  storageMode,
  onSaveSettings,
  onClearAllTransactions,
}: SettingsViewProps) {
  const [exchangeRate, setExchangeRate] = useState(String(settings.exchangeRate));
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>(
    settings.displayCurrency
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    setExchangeRate(String(settings.exchangeRate));
    setDisplayCurrency(settings.displayCurrency);
  }, [settings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage('');
    setError('');
    const rateNum = Number(exchangeRate);
    if (!Number.isFinite(rateNum) || rateNum < 100 || rateNum > 100000) {
      setError('អត្រាប្តូរប្រាក់ត្រូវតែនៅចន្លោះ 100 និង 100,000 រៀល។');
      return;
    }
    setSaving(true);
    try {
      await onSaveSettings({
        exchangeRate: Math.round(rateNum),
        displayCurrency,
      });
      setMessage('បានរក្សាទុកការកំណត់ដោយជោគជ័យ។');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'មិនអាចរក្សាទុកបានទេ។');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          រូបិយប័ណ្ណ និងអត្រាប្តូរប្រាក់
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          ប្រើសម្រាប់បម្លែងសរុបចំណូល និងចំណាយរវាងប្រាក់ដុល្លារ (USD) និងប្រាក់រៀល (KHR)
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="exchange-rate"
              className="mb-1.5 block text-xs font-medium text-slate-700"
            >
              អត្រាប្តូរប្រាក់ (1 USD ស្មើនឹងប៉ុន្មានរៀល)
            </label>
            <input
              id="exchange-rate"
              type="number"
              min="100"
              max="100000"
              step="50"
              value={exchangeRate}
              onChange={(e) => setExchangeRate(e.target.value)}
              className="font-num w-full max-w-xs rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              រូបិយប័ណ្ណបង្ហាញលំនាំដើមលើរបាយការណ៍
            </label>
            <div className="inline-flex gap-1 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setDisplayCurrency('USD')}
                className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  displayCurrency === 'USD'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ដុល្លារអាមេរិក (USD $)
              </button>
              <button
                type="button"
                onClick={() => setDisplayCurrency('KHR')}
                className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  displayCurrency === 'KHR'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ប្រាក់រៀលខ្មែរ (KHR ៛)
              </button>
            </div>
          </div>

          {message && (
            <p className="text-xs font-medium text-emerald-700">{message}</p>
          )}
          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <div className="pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
            >
              {saving ? 'កំពុងរក្សាទុក...' : 'រក្សាទុកការកំណត់'}
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <Database className="mt-0.5 h-5 w-5 shrink-0 text-slate-700" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              ការតភ្ជាប់មូលដ្ឋានទិន្នន័យ (MongoDB)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {storageMode === 'mongodb'
                ? 'ម៉ាស៊ីនមេ Express កំពុងភ្ជាប់ និងរក្សាទុកទិន្នន័យផ្ទាល់ទៅកាន់ MongoDB តាមរយៈ Mongoose។'
                : 'បច្ចុប្បន្នម៉ាស៊ីនមេ Express កំពុងរក្សាទុកទិន្នន័យបណ្តោះអាសន្ននៅក្នុងឯកសារមូលដ្ឋាន (Local JSON Store)។ ដើម្បីភ្ជាប់ទៅ MongoDB Atlas ផ្ទាល់ សូមកំណត់អថេរបរិស្ថាន MONGODB_URI នៅក្នុង Settings → Secrets ឬ .env។'}
            </p>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          គ្រប់គ្រងទិន្នន័យ និងការនាំចេញ
        </h2>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <a
            href="/api/export/csv"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>ទាញយកទិន្នន័យទាំងអស់ (CSV)</span>
          </a>

          {!confirmClear ? (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 whitespace-nowrap"
            >
              <Trash2 className="h-4 w-4" />
              <span>សម្អាតកំណត់ត្រាទាំងអស់</span>
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-red-700">
                តើអ្នកប្រាកដជាចង់លុបកំណត់ត្រាទាំងអស់ឬ?
              </span>
              <button
                type="button"
                disabled={clearing}
                onClick={async () => {
                  setClearing(true);
                  await onClearAllTransactions();
                  setClearing(false);
                  setConfirmClear(false);
                }}
                className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50 whitespace-nowrap"
              >
                {clearing ? 'កំពុងលុប...' : 'បញ្ជាក់លុបទាំងអស់'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
              >
                បោះបង់
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
