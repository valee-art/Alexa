import React, { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  CalendarDays,
  Cloud,
  Compass,
  FileSpreadsheet,
  Home,
  Landmark,
  Menu,
  Moon,
  PiggyBank,
  Plus,
  Receipt,
  Settings,
  Sun,
  Target,
  User,
  Wallet,
} from 'lucide-react';
import { ModalSheet, PWAInstallButton } from '../ui/Primitives';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { AnalyticsSubTab, MainRoute, TargetSubTab } from '../../types/finance';

interface AppShellProps {
  activeRoute: MainRoute;
  activeTargetTab: TargetSubTab;
  activeAnalyticsTab: AnalyticsSubTab;
  onNavigate: (route: MainRoute, subTab?: string) => void;
  onQuickAddTransaction: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeRoute,
  activeTargetTab,
  activeAnalyticsTab,
  onNavigate,
  onQuickAddTransaction,
  children,
}) => {
  const { db, cloudUser, isOnline, syncingCloud, signInWithGoogle } = useFinance();
  const { resolvedTheme, setTheme } = useTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const mainNav: Array<{ id: MainRoute; label: string; icon: React.ReactNode }> = [
    { id: 'dashboard', label: 'Beranda', icon: <Home className="w-[18px] h-[18px]" /> },
    { id: 'transactions', label: 'Transaksi', icon: <ArrowLeftRight className="w-[18px] h-[18px]" /> },
    { id: 'analytics', label: 'Analitik', icon: <BarChart3 className="w-[18px] h-[18px]" /> },
    { id: 'targets', label: 'Target', icon: <Target className="w-[18px] h-[18px]" /> },
    { id: 'profile', label: 'Profil', icon: <User className="w-[18px] h-[18px]" /> },
  ];

  const planningNav: Array<{
    label: string;
    icon: React.ReactNode;
    route: MainRoute;
    subTab: string;
    isActive: boolean;
  }> = [
    {
      label: 'Dompet',
      icon: <Wallet className="w-4 h-4" />,
      route: 'targets',
      subTab: 'wallets',
      isActive: activeRoute === 'targets' && activeTargetTab === 'wallets',
    },
    {
      label: 'Anggaran',
      icon: <Receipt className="w-4 h-4" />,
      route: 'targets',
      subTab: 'budgets',
      isActive: activeRoute === 'targets' && activeTargetTab === 'budgets',
    },
    {
      label: 'Tabungan',
      icon: <PiggyBank className="w-4 h-4" />,
      route: 'targets',
      subTab: 'savings',
      isActive: activeRoute === 'targets' && activeTargetTab === 'savings',
    },
    {
      label: 'Utang & Piutang',
      icon: <ArrowLeftRight className="w-4 h-4" />,
      route: 'targets',
      subTab: 'debts',
      isActive: activeRoute === 'targets' && activeTargetTab === 'debts',
    },
    {
      label: 'Aset & Investasi',
      icon: <Landmark className="w-4 h-4" />,
      route: 'targets',
      subTab: 'assets',
      isActive: activeRoute === 'targets' && activeTargetTab === 'assets',
    },
    {
      label: 'Money Universe',
      icon: <Compass className="w-4 h-4" />,
      route: 'analytics',
      subTab: 'universe',
      isActive: activeRoute === 'analytics' && activeAnalyticsTab === 'universe',
    },
    {
      label: 'Kalender',
      icon: <CalendarDays className="w-4 h-4" />,
      route: 'analytics',
      subTab: 'calendar',
      isActive: activeRoute === 'analytics' && activeAnalyticsTab === 'calendar',
    },
    {
      label: 'Laporan',
      icon: <FileSpreadsheet className="w-4 h-4" />,
      route: 'analytics',
      subTab: 'reports',
      isActive: activeRoute === 'analytics' && activeAnalyticsTab === 'reports',
    },
  ];

  const pageTitleMap: Record<MainRoute, string> = {
    dashboard: 'Beranda',
    transactions: 'Transaksi',
    analytics: 'Alexa Insight',
    targets: 'Target & Kekayaan',
    profile: 'Profil & Pengaturan',
  };

  return (
    <div className="min-h-screen celestial-aurora-canvas flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#DCE6F4] dark:border-[#283552] bg-white/95 dark:bg-[#141C31]/95 backdrop-blur-md z-30">
        <div className="px-5 h-16 border-b border-[#DCE6F4] dark:border-[#283552] flex items-center gap-3">
          <img
            src="/src/assets/images/alexa_orbital_emblem_1795850801589.jpg"
            alt="ALEXA FINANCE"
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-lg object-cover shrink-0"
          />
          <span className="text-sm font-extrabold tracking-tight text-[#0F2544] dark:text-[#F8FAFF] whitespace-nowrap">
            ALEXA FINANCE
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Navigasi Utama">
          <div className="space-y-1">
            {mainNav.map((item) => {
              const active = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`w-full min-h-[40px] px-3 py-2 rounded-xl flex items-center gap-3 text-[13px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#EEF5FD] dark:bg-[#1F2C4C] text-[#3A6FD8] dark:text-[#6EC6FF]'
                      : 'text-[#4B6688] dark:text-[#9BB0D3] hover:bg-[#F4F8FE] dark:hover:bg-[#1B2540] hover:text-[#0F2544] dark:hover:text-[#F8FAFF]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-1 pt-4 border-t border-[#DCE6F4] dark:border-[#283552]">
            <p className="px-3 text-[11px] font-semibold text-[#5B7699] dark:text-[#7D92B8] mb-1.5">
              Ruang Kerja
            </p>
            {planningNav.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => onNavigate(item.route, item.subTab)}
                className={`w-full min-h-[36px] px-3 py-1.5 rounded-lg flex items-center gap-2.5 text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  item.isActive
                    ? 'text-[#3A6FD8] dark:text-[#6EC6FF] font-semibold bg-[#EEF5FD]/70 dark:bg-[#1F2C4C]/60'
                    : 'text-[#5B7699] dark:text-[#9BB0D3] hover:text-[#0F2544] dark:hover:text-[#F8FAFF] hover:bg-[#F4F8FE] dark:hover:bg-[#1B2540]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-3.5 border-t border-[#DCE6F4] dark:border-[#283552] space-y-2.5">
          <PWAInstallButton variant="full" />
          <div className="flex items-center justify-between gap-2 px-1.5 py-1">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
            >
              <img
                src={db.profile.avatarUrl || '/src/assets/images/avatar_celestial_profile_1795850801879.jpg'}
                alt={db.profile.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-[#DCE6F4] dark:border-[#283552] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F2544] dark:text-[#F8FAFF] truncate">
                  {db.profile.name}
                </p>
                <p className="text-[11px] text-[#5B7699] dark:text-[#9BB0D3] truncate">
                  {cloudUser ? (isOnline ? 'Cloud Tersambung' : 'Cloud (Offline)') : 'Mode Offline Lokal'}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'galaxy' ? 'celestial' : 'galaxy')}
              aria-label="Ubah tema"
              className="p-2 rounded-lg text-[#5B7699] dark:text-[#9BB0D3] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] cursor-pointer"
            >
              {resolvedTheme === 'galaxy' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
          {!cloudUser && (
            <button
              type="button"
              disabled={syncingCloud}
              onClick={() => void signInWithGoogle()}
              className="w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>{syncingCloud ? 'Menghubungkan...' : 'Hubungkan Cloud Google'}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-h-screen">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b border-[#DCE6F4] dark:border-[#283552] bg-white/85 dark:bg-[#101629]/85 backdrop-blur-md flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="lg:hidden text-sm font-extrabold tracking-tight text-[#0F2544] dark:text-[#F8FAFF] whitespace-nowrap cursor-pointer"
            >
              ALEXA FINANCE
            </button>
            <span className="hidden lg:inline-block text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF] whitespace-nowrap">
              {pageTitleMap[activeRoute]}
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-[#5B7699] dark:text-[#9BB0D3]">
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'universe')}
              className="hover:text-[#0F2544] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Money Universe
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'simulator')}
              className="hover:text-[#0F2544] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Simulator
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'calendar')}
              className="hover:text-[#0F2544] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Kalender
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'reports')}
              className="hover:text-[#0F2544] dark:hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Laporan
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {!cloudUser && (
              <button
                type="button"
                disabled={syncingCloud}
                onClick={() => void signInWithGoogle()}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-[#3A6FD8] dark:text-[#6EC6FF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60 cursor-pointer"
                title="Hubungkan akun Google untuk sinkronisasi Firebase Cloud"
              >
                <Cloud className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {syncingCloud ? 'Menghubungkan...' : 'Hubungkan Cloud'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'galaxy' ? 'celestial' : 'galaxy')}
              aria-label="Ubah tema"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#1E3A5F] dark:text-[#E4ECFA] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] cursor-pointer"
            >
              {resolvedTheme === 'galaxy' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Menu lainnya"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#1E3A5F] dark:text-[#E4ECFA] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onQuickAddTransaction}
              className="hidden sm:inline-flex min-h-[38px] px-4 py-2 rounded-xl bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:hover:bg-[#58B6F5] text-white dark:text-[#101629] text-xs font-semibold items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Catat Transaksi</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigasi Bawah"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#141C31]/95 backdrop-blur-md border-t border-[#DCE6F4] dark:border-[#283552] pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {mainNav.map((item) => {
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`flex flex-col items-center justify-center min-h-[46px] transition-colors cursor-pointer ${
                  active
                    ? 'text-[#3A6FD8] dark:text-[#6EC6FF]'
                    : 'text-[#5B7699] dark:text-[#9BB0D3]'
                }`}
              >
                {item.icon}
                <span className="text-[11px] font-semibold mt-0.5 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Menu Sheet */}
      <ModalSheet
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        title="Menu Lainnya"
      >
        <div className="grid grid-cols-2 gap-2.5">
          {planningNav.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => {
                onNavigate(item.route, item.subTab);
                setMobileMenuOpen(false);
              }}
              className={`min-h-[46px] px-3.5 py-2.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold text-left cursor-pointer ${
                item.isActive
                  ? 'bg-[#EEF5FD] dark:bg-[#1F2C4C] border-[#6EC6FF] text-[#0F2544] dark:text-[#F8FAFF]'
                  : 'border-[#DCE6F4] dark:border-[#283552] text-[#1E3A5F] dark:text-[#E4ECFA]'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onNavigate('profile');
              setMobileMenuOpen(false);
            }}
            className="min-h-[46px] px-3.5 py-2.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-[#1E3A5F] dark:text-[#E4ECFA] flex items-center gap-2.5 text-xs font-semibold text-left cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span>Pengaturan</span>
          </button>
        </div>
        <div className="mt-4">
          <PWAInstallButton variant="full" />
        </div>
      </ModalSheet>
    </div>
  );
};
