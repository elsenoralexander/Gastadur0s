import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { MainLayout } from './components/layout/MainLayout';
import { Dashboard } from './pages/Dashboard';
import { ExpensesPage } from './pages/ExpensesPage';
import { IncomePage } from './pages/IncomePage';
import { CategoriesPage } from './pages/CategoriesPage';
import { ReportsPage } from './pages/ReportsPage';
import { ScannerPage } from './pages/ScannerPage';
import { ImportPage } from './pages/ImportPage';
import { ReceiptsPage } from './pages/ReceiptsPage';
import { AuthPage } from './pages/AuthPage';
import { useTransactionStore } from './store/transactionStore';
import { useCategoryStore } from './store/categoryStore';
import { useSettingsStore } from './store/settingsStore';
import { useReceiptStore } from './store/receiptStore';
import { useAuthStore } from './store/authStore';

export default function App() {
  const { user, loading: authLoading, init } = useAuthStore();
  const loadTransactions = useTransactionStore((s) => s.loadTransactions);
  const loadCategories = useCategoryStore((s) => s.loadCategories);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadReceipts = useReceiptStore((s) => s.loadReceipts);

  // Init auth session on mount
  useEffect(() => { init(); }, [init]);

  // Load data only when authenticated
  useEffect(() => {
    if (user) {
      loadSettings();
      loadCategories();
      loadTransactions();
      loadReceipts();
    }
  }, [user, loadSettings, loadCategories, loadTransactions, loadReceipts]);

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[var(--color-bg)]">
        <div className="flex flex-col items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple to-indigo-600 font-bold text-white text-xl animate-pulse">
            G0
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">Cargando...</p>
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  return (
    <MainLayout>
      <AnimatePresence mode="wait">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/expenses" element={<ExpensesPage />} />
          <Route path="/income" element={<IncomePage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/scanner" element={<ScannerPage />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/receipts" element={<ReceiptsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </MainLayout>
  );
}
