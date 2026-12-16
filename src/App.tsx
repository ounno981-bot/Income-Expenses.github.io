import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  X,
} from 'lucide-react';
import {
  clearAllTransactions,
  createTransaction,
  deleteBudget,
  deleteTransaction,
  fetchBudgets,
  fetchSettings,
  fetchTransactions,
  saveBudget,
  saveSettings,
  updateTransaction,
} from './api/ledgerApi';
import { BudgetsView } from './components/BudgetsView';
import { DashboardView } from './components/DashboardView';
import { LedgerView } from './components/LedgerView';
import { SettingsView } from './components/SettingsView';
import { TransactionModal } from './components/TransactionModal';
import type {
  Budget,
  CurrencyCode,
  LedgerSettings,
  Transaction,
  TransactionPayload,
  TransactionType,
} from './types/ledger';
import {
  formatKhmerMonth,
  getCurrentMonthKey,
  shiftMonthKey,
} from './utils/format';

type NavTab = 'dashboard' | 'ledger' | 'budgets' | 'settings';

const NAV_ITEMS: Array<{
  id: NavTab;
  label: string;
  icon: typeof BarChart3;
}> = [
  { id: 'dashboard', label: 'ទិដ្ឋភាពទូទៅ', icon: BarChart3 },
  { id: 'ledger', label: 'បញ្ជីប្រតិបត្តិការ', icon: BookOpen },
  { id: 'budgets', label: 'ផែនការថវិកា', icon: PiggyBank },
  { id: 'settings', label: 'ការកំណត់', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [showAllMonths, setShowAllMonths] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [settings, setSettings] = useState<LedgerSettings>({
    exchangeRate: 4100,
    displayCurrency: 'USD',
  });
  const [storageMode, setStorageMode] = useState<'mongodb' | 'local'>('local');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [modalDefaultType, setModalDefaultType] =
    useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [txList, budgetList, settingsRes] = await Promise.all([
        fetchTransactions(),
        fetchBudgets(),
        fetchSettings(),
      ]);
      setTransactions(txList);
      setBudgets(budgetList);
      setSettings(settingsRes.settings);
      setStorageMode(settingsRes.storage);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'មិនអាចផ្ទុកទិន្នន័យបានទេ។'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenAddModal = (type: TransactionType = 'expense') => {
    setEditingTx(null);
    setModalDefaultType(type);
    setModalOpen(true);
  };

  const handleOpenEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalOpen(true);
  };

  const handleSaveTransaction = async (
    payload: TransactionPayload,
    editingId?: string
  ) => {
    if (editingId) {
      const updated = await updateTransaction(editingId, payload);
      setTransactions((prev) =>
        prev.map((item) => (item.id === editingId ? updated : item))
      );
    } else {
      const created = await createTransaction(payload);
      setTransactions((prev) => [created, ...prev]);
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    await deleteTransaction(id);
    setTransactions((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAllTransactions = async () => {
    await clearAllTransactions();
    setTransactions([]);
  };

  const handleSaveBudget = async (payload: {
    month: string;
    category: string;
    limitUsd: number;
  }) => {
    const saved = await saveBudget(payload);
    setBudgets((prev) => {
      const exists = prev.some(
        (b) => b.month === saved.month && b.category === saved.category
      );
      if (exists) {
        return prev.map((b) =>
          b.month === saved.month && b.category === saved.category ? saved : b
        );
      }
      return [...prev, saved];
    });
  };

  const handleDeleteBudget = async (id: string) => {
    await deleteBudget(id);
    setBudgets((prev) => prev.filter((b) => b.id !== id));
  };

  const handleSaveSettings = async (next: LedgerSettings) => {
    const updated = await saveSettings(next);
    setSettings(updated);
  };

  const handleQuickCurrencySwitch = async (currency: CurrencyCode) => {
    if (settings.displayCurrency === currency) return;
    const optimistic = { ...settings, displayCurrency: currency };
    setSettings(optimistic);
    try {
      await saveSettings(optimistic);
    } catch {
      // Keep local view preference if quick toggle request fails
    }
  };

  const activeNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label ?? 'ទិដ្ឋភាពទូទៅ';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
          <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
            រក្សា
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="បិទម៉ឺនុយ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="ម៉ឺនុយចម្បង">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleOpenAddModal('income');
            }}
            className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>បញ្ចូលចំណូល</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              handleOpenAddModal('expense');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100 whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>បញ្ចូលចំណាយ</span>
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="បើកម៉ឺនុយ"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm whitespace-nowrap truncate">
              <span className="text-slate-400">រក្សា</span>
              <span className="text-slate-300" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900">{activeNavLabel}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenAddModal('expense')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>កត់ត្រាថ្មី</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-6 sm:px-8">
          {activeTab !== 'settings' && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowAllMonths(false);
                    setMonthKey((prev) => shiftMonthKey(prev, -1));
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  aria-label="ខែមុន"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="min-w-[130px] px-3 text-center text-xs font-semibold text-slate-900 whitespace-nowrap">
                  {showAllMonths && activeTab === 'ledger'
                    ? 'គ្រប់ខែទាំងអស់'
                    : formatKhmerMonth(monthKey)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowAllMonths(false);
                    setMonthKey((prev) => shiftMonthKey(prev, 1));
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  aria-label="ខែបន្ទាប់"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
                <button
                  type="button"
                  onClick={() => handleQuickCurrencySwitch('USD')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.displayCurrency === 'USD'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  USD ($)
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickCurrencySwitch('KHR')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    settings.displayCurrency === 'KHR'
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  KHR (៛)
                </button>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs text-red-800">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadData}
                className="rounded-md bg-red-700 px-3 py-1.5 font-medium text-white hover:bg-red-800 whitespace-nowrap"
              >
                ព្យាយាមម្តងទៀត
              </button>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              transactions={transactions}
              loading={loading}
              monthKey={monthKey}
              displayCurrency={settings.displayCurrency}
              exchangeRate={settings.exchangeRate}
              onAddNew={handleOpenAddModal}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteTransaction}
              onViewAllLedger={() => setActiveTab('ledger')}
            />
          )}

          {activeTab === 'ledger' && (
            <LedgerView
              transactions={transactions}
              loading={loading}
              monthKey={monthKey}
              showAllMonths={showAllMonths}
              onToggleAllMonths={setShowAllMonths}
              displayCurrency={settings.displayCurrency}
              exchangeRate={settings.exchangeRate}
              onAddNew={() => handleOpenAddModal('expense')}
              onEdit={handleOpenEditModal}
              onDelete={handleDeleteTransaction}
            />
          )}

          {activeTab === 'budgets' && (
            <BudgetsView
              monthKey={monthKey}
              transactions={transactions}
              budgets={budgets}
              displayCurrency={settings.displayCurrency}
              exchangeRate={settings.exchangeRate}
              onSaveBudget={handleSaveBudget}
              onDeleteBudget={handleDeleteBudget}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              storageMode={storageMode}
              onSaveSettings={handleSaveSettings}
              onClearAllTransactions={handleClearAllTransactions}
            />
          )}
        </main>
      </div>

      <TransactionModal
        isOpen={modalOpen}
        editingTransaction={editingTx}
        defaultType={modalDefaultType}
        defaultCurrency={settings.displayCurrency}
        exchangeRate={settings.exchangeRate}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveTransaction}
      />
    </div>
  );
}
