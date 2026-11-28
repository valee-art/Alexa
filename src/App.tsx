import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/navigation/AppShell';
import { OfflineBanner, ToastContainer } from './components/ui/Primitives';
import { FinanceProvider } from './contexts/FinanceContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { TargetsPage } from './features/targets/TargetsPage';
import { WalletQuickModal } from './features/targets/WalletQuickModal';
import { TransactionModal } from './features/transactions/TransactionModal';
import { TransactionsPage } from './features/transactions/TransactionsPage';
import { AnalyticsSubTab, MainRoute, TargetSubTab } from './types/finance';

function AlexaFinanceRoot() {
  const [route, setRoute] = useState<MainRoute>('dashboard');
  const [targetTab, setTargetTab] = useState<TargetSubTab>('wallets');
  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsSubTab>('insight');
  const [quickTxOpen, setQuickTxOpen] = useState(false);
  const [quickWalletOpen, setQuickWalletOpen] = useState(false);

  const handleNavigate = (nextRoute: MainRoute, subTab?: string) => {
    setRoute(nextRoute);
    if (nextRoute === 'targets' && subTab) {
      setTargetTab(subTab as TargetSubTab);
    }
    if (nextRoute === 'analytics' && subTab) {
      setAnalyticsTab(subTab as AnalyticsSubTab);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <AppShell
        activeRoute={route}
        activeTargetTab={targetTab}
        activeAnalyticsTab={analyticsTab}
        onNavigate={handleNavigate}
        onQuickAddTransaction={() => setQuickTxOpen(true)}
      >
        {route === 'dashboard' && <DashboardPage onNavigate={handleNavigate} />}
        {route === 'transactions' && (
          <TransactionsPage
            onNavigateToWallets={() => handleNavigate('targets', 'wallets')}
          />
        )}
        {route === 'analytics' && (
          <AnalyticsPage
            activeTab={analyticsTab}
            onChangeTab={setAnalyticsTab}
          />
        )}
        {route === 'targets' && (
          <TargetsPage activeTab={targetTab} onChangeTab={setTargetTab} />
        )}
        {route === 'profile' && <ProfilePage />}
      </AppShell>

      <TransactionModal
        open={quickTxOpen}
        onClose={() => setQuickTxOpen(false)}
        onNeedWallet={() => setQuickWalletOpen(true)}
      />
      <WalletQuickModal
        open={quickWalletOpen}
        onClose={() => setQuickWalletOpen(false)}
      />
      <ToastContainer />
      <OfflineBanner />
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <FinanceProvider>
          <AlexaFinanceRoot />
        </FinanceProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
