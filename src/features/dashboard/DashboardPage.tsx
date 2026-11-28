import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronRight,
  Cloud,
  Compass,
  MapPin,
  PiggyBank,
  Plus,
  Target,
  Wallet as WalletIcon,
} from 'lucide-react';
import { DualLineAreaChart } from '../../components/charts/AuroraCharts';
import { AuroraCard, EmptyState, ModalSheet } from '../../components/ui/Primitives';
import { getBudgetUsage } from '../../calculations/financeEngine';
import { TRANSACTION_TYPE_LABELS } from '../../constants/categories';
import { useFinance } from '../../contexts/FinanceContext';
import { useRegionTime } from '../../hooks/useRegionTime';
import { MainRoute, TargetSubTab, TransactionType } from '../../types/finance';
import {
  formatCompactIDR,
  formatDateID,
  formatIDR,
  formatMonthYearID,
  getTimePeriodLabel,
} from '../../utils/formatters';
import { INDONESIAN_REGION_PRESETS } from '../../utils/regionTime';
import { TransactionModal } from '../transactions/TransactionModal';
import { WalletQuickModal } from '../targets/WalletQuickModal';

export const DashboardPage: React.FC<{
  onNavigate: (route: MainRoute, subTab?: string) => void;
}> = ({ onNavigate }) => {
  const {
    db,
    todayISO,
    isOnline,
    cloudUser,
    syncingCloud,
    signInWithGoogle,
    netSummary,
    monthlySummary,
    aurevaIndex,
    intelligence,
    loadSampleData,
    toggleReminderCompleted,
    notify,
  } = useFinance();

  const {
    region,
    liveTime,
    detecting: detectingRegion,
    selectPreset,
    setAutoMode,
    detectFromGPS,
  } = useRegionTime(1000);

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txInitialType, setTxInitialType] = useState<TransactionType>('expense');
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [regionModalOpen, setRegionModalOpen] = useState(false);

  const handleDetectLocation = async () => {
    try {
      const updated = await detectFromGPS(isOnline);
      notify(`Waktu disesuaikan ke ${updated.locationLabel}.`);
      setRegionModalOpen(false);
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal membaca lokasi perangkat. Pastikan izin lokasi aktif.';
      notify(msg, 'error');
    }
  };

  const openQuickTx = (type: TransactionType) => {
    setTxInitialType(type);
    setTxModalOpen(true);
  };

  const activeWallets = useMemo(() => db.wallets.filter((w) => !w.isArchived), [db.wallets]);
  const walletMap = useMemo(() => new Map(db.wallets.map((w) => [w.id, w.name])), [db.wallets]);

  const sixMonthSeries = useMemo(() => {
    const now = new Date(`${todayISO}T00:00:00`);
    const points = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const monthTx = db.transactions.filter((t) => t.date.startsWith(ym));
      const inc = monthTx.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const exp = monthTx.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      points.push({
        label: formatMonthYearID(ym).slice(0, 3),
        primary: inc,
        secondary: exp,
      });
    }
    return points;
  }, [db.transactions, todayISO]);

  const recentTransactions = useMemo(
    () =>
      [...db.transactions]
        .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`))
        .slice(0, 5),
    [db.transactions]
  );

  const upcomingReminders = useMemo(
    () =>
      db.reminders
        .filter((r) => !r.isCompleted)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 4),
    [db.reminders]
  );

  const monthCount = useMemo(() => {
    const monthPrefix = todayISO.slice(0, 7);
    return db.transactions.filter((t) => t.date.startsWith(monthPrefix)).length;
  }, [db.transactions, todayISO]);

  const isBrandNewUser =
    db.wallets.length === 0 &&
    db.transactions.length === 0 &&
    db.savingsGoals.length === 0;

  return (
    <div className="space-y-6">
      {/* Panduan Awal untuk Pengguna Baru */}
      {isBrandNewUser && (
        <section className="relative overflow-hidden rounded-2xl border border-[#DCE6F4] dark:border-[#283552] bg-[#101629] text-white p-6 sm:p-8">
          <img
            src="/src/assets/images/aurora_celestial_backdrop_1795850800970.jpg"
            alt="Celestial Aurora"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
          <div className="relative z-10 max-w-xl space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Beyond Numbers. Build Your Future.
            </h1>
            <p className="text-sm text-[#E4ECFA] leading-relaxed">
              Buat dompet pertamamu dulu (misalnya Tunai, SeaBank, BRI, atau DANA) supaya bisa langsung mencatat. Kalau masih mau lihat-lihat fiturnya, coba isi pakai data contoh.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setWalletModalOpen(true)}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#6EC6FF] hover:bg-[#58B6F5] text-[#101629] text-xs font-bold transition-colors cursor-pointer"
              >
                Buat Dompet Pertama
              </button>
              <button
                type="button"
                onClick={loadSampleData}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-medium border border-white/20 transition-colors cursor-pointer"
              >
                Muat Data Contoh
              </button>
              {!cloudUser && (
                <button
                  type="button"
                  disabled={syncingCloud}
                  onClick={() => void signInWithGoogle()}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-xs font-medium border border-white/20 transition-colors flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>{syncingCloud ? 'Menghubungkan...' : 'Masuk Google (Cloud)'}</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Ringkasan Kekayaan Utama — Satu Anchor Terpadu (tanpa 6 kotak terpisah) */}
      <AuroraCard padding="lg">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#DCE6F4] dark:border-[#283552]">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#5B7699] dark:text-[#9BB0D3]">
              <span>
                Total Saldo Seluruh Dompet · {formatDateID(todayISO, 'long')} ·{' '}
                <span className="font-mono-num">{liveTime}</span>
              </span>
              <button
                type="button"
                onClick={() => setRegionModalOpen(true)}
                className="inline-flex items-center gap-1 text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
                title="Atur wilayah dan zona waktu"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{region.locationLabel}</span>
              </button>
            </div>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="text-3xl sm:text-4xl font-extrabold font-mono-num text-[#0F2544] dark:text-[#F8FAFF] tracking-tight">
                {formatIDR(netSummary.totalWalletBalance)}
              </h1>
              <span
                className={`text-xs font-semibold font-mono-num ${
                  monthlySummary.cashflow >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                Arus kas {monthlySummary.cashflow >= 0 ? '+' : ''}
                {formatIDR(monthlySummary.cashflow)} bulan ini
              </span>
            </div>
          </div>

          {/* 5 Tombol Cepat dengan gaya seragam dan rapi */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openQuickTx('income')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:hover:bg-[#58B6F5] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowDownLeft className="w-3.5 h-3.5" />
              <span>Pemasukan</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickTx('expense')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-[#0F2544] dark:text-[#F8FAFF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-500" />
              <span>Pengeluaran</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickTx('transfer')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-[#0F2544] dark:text-[#F8FAFF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#3A6FD8] dark:text-[#6EC6FF]" />
              <span>Transfer</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickTx('savings_allocation')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-[#0F2544] dark:text-[#F8FAFF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <PiggyBank className="w-3.5 h-3.5 text-[#8B8CF6]" />
              <span>Tabungan</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('targets', 'savings' satisfies TargetSubTab)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-[#0F2544] dark:text-[#F8FAFF] text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Target className="w-3.5 h-3.5 text-[#5B7699]" />
              <span>Target</span>
            </button>
          </div>
        </div>

        {/* Strip Metrik Kunci dengan Hairline Dividers */}
        <div className="pt-5 grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-0 lg:divide-x lg:divide-[#DCE6F4] dark:lg:divide-[#283552]">
          <div className="lg:pr-6">
            <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Pemasukan Bulan Ini</p>
            <p className="mt-1 text-lg sm:text-xl font-bold font-mono-num text-emerald-600 dark:text-emerald-400">
              {formatIDR(monthlySummary.income)}
            </p>
          </div>
          <div className="lg:px-6">
            <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Pengeluaran Bulan Ini</p>
            <p className="mt-1 text-lg sm:text-xl font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
              {formatIDR(monthlySummary.expense)}
            </p>
          </div>
          <div className="lg:px-6">
            <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Total Tabungan</p>
            <p className="mt-1 text-lg sm:text-xl font-bold font-mono-num text-[#3A6FD8] dark:text-[#6EC6FF]">
              {formatIDR(netSummary.totalSavings)}
            </p>
          </div>
          <div className="lg:pl-6">
            <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Total Aset Bersih</p>
            <p className="mt-1 text-lg sm:text-xl font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
              {formatIDR(netSummary.netWorth)}
            </p>
          </div>
        </div>
      </AuroraCard>

      {/* Grafik Keuangan & Insight Finansial */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <AuroraCard className="lg:col-span-8 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                Tren Pemasukan & Pengeluaran
              </h2>
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">
                Perbandingan arus dana 6 bulan terakhir
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <span>Buka Analitik</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <DualLineAreaChart
            data={sixMonthSeries}
            primaryLabel="Pemasukan"
            secondaryLabel="Pengeluaran"
            primaryColor="#6EC6FF"
            secondaryColor="#8B8CF6"
          />
        </AuroraCard>

        <AuroraCard className="lg:col-span-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE6F4] dark:border-[#283552]">
              <div>
                <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                  Aureva Index
                </h2>
                <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">{aurevaIndex.tierLabel}</p>
              </div>
              <span className="font-mono-num text-xl font-extrabold text-[#3A6FD8] dark:text-[#6EC6FF]">
                {aurevaIndex.totalScore}
                <span className="text-xs font-normal text-[#5B7699] dark:text-[#9BB0D3]">/100</span>
              </span>
            </div>

            <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552] mt-1">
              {intelligence.slice(0, 3).map((item) => (
                <div key={item.id} className="py-3">
                  <p className="text-xs font-semibold text-[#0F2544] dark:text-[#F8FAFF]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] mt-0.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('analytics', 'aureva')}
            className="mt-3 w-full min-h-[40px] rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-xs font-semibold text-[#1E3A5F] dark:text-[#E4ECFA] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] transition-colors cursor-pointer"
          >
            Rincian Penilaian Kesehatan Finansial
          </button>
        </AuroraCard>
      </div>

      {/* Ringkasan Anggaran & Target Keuangan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AuroraCard>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
              Ringkasan Anggaran
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('targets', 'budgets' satisfies TargetSubTab)}
              className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
            >
              Kelola
            </button>
          </div>
          {db.budgets.length === 0 ? (
            <EmptyState
              title="Belum ada anggaran"
              description="Tetapkan batas pengeluaran per kategori untuk menjaga keseimbangan bulanan."
              actionLabel="Buat Anggaran"
              onAction={() => onNavigate('targets', 'budgets' satisfies TargetSubTab)}
            />
          ) : (
            <div className="space-y-4">
              {db.budgets.slice(0, 4).map((b) => {
                const usage = getBudgetUsage(b, db.transactions, todayISO);
                const pct = Math.min(100, Math.round(usage.ratio));
                return (
                  <div key={b.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF] truncate">
                        {b.name}
                      </span>
                      <span className="font-mono-num text-[#5B7699] dark:text-[#9BB0D3] shrink-0">
                        {formatIDR(usage.spent)} / {formatIDR(b.limitAmount)}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#EEF5FD] dark:bg-[#1B2540] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          usage.status === 'exceeded'
                            ? 'bg-rose-500'
                            : usage.status === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-[#3A6FD8] dark:bg-[#6EC6FF]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AuroraCard>

        <AuroraCard>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
              Target Keuangan
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('targets', 'savings' satisfies TargetSubTab)}
              className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
            >
              Kelola
            </button>
          </div>
          {db.savingsGoals.length === 0 ? (
            <EmptyState
              title="Belum ada target tabungan"
              description="Tentukan target dana darurat, pendidikan, atau rencana pembelian Anda."
              actionLabel="Buat Target"
              onAction={() => onNavigate('targets', 'savings' satisfies TargetSubTab)}
            />
          ) : (
            <div className="space-y-4">
              {db.savingsGoals.slice(0, 4).map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
                return (
                  <div key={g.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF] truncate">
                        {g.name}
                      </span>
                      <span className="font-mono-num font-semibold text-[#3A6FD8] dark:text-[#6EC6FF]">
                        {formatIDR(g.currentAmount)} · {pct}%
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#EEF5FD] dark:bg-[#1B2540] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#3A6FD8] to-[#8B8CF6]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </AuroraCard>
      </div>

      {/* Transaksi Terbaru, Pengingat Tagihan, & Ringkasan Aktivitas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <AuroraCard className="lg:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
              Transaksi Terbaru
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
            >
              Semua Transaksi
            </button>
          </div>
          {recentTransactions.length === 0 ? (
            <EmptyState
              title="Belum ada transaksi"
              description="Catat pemasukan atau pengeluaran pertama Anda."
              actionLabel="Catat Transaksi"
              onAction={() => openQuickTx('expense')}
            />
          ) : (
            <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
              {recentTransactions.map((tx) => {
                const isPos = tx.type === 'income' || tx.type === 'receivable_return';
                const isNeutral = tx.type === 'transfer' || tx.type === 'savings_allocation';
                return (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF] truncate">
                        {tx.description}
                      </p>
                      <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] truncate mt-0.5">
                        {TRANSACTION_TYPE_LABELS[tx.type]} · {walletMap.get(tx.walletId) || '-'} · {formatDateID(tx.date)} ·{' '}
                        <span className="font-mono-num">Pukul {tx.time}</span> ({getTimePeriodLabel(tx.time)})
                      </p>
                    </div>
                    <span
                      className={`text-sm font-bold font-mono-num shrink-0 ${
                        isPos
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isNeutral
                          ? 'text-[#3A6FD8] dark:text-[#6EC6FF]'
                          : 'text-[#0F2544] dark:text-[#F8FAFF]'
                      }`}
                    >
                      {isPos ? '+' : isNeutral ? '' : '-'}
                      {formatCompactIDR(tx.amount)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </AuroraCard>

        <AuroraCard className="lg:col-span-5 flex flex-col justify-between space-y-5">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                Pengingat Tagihan
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('analytics', 'calendar')}
                className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
              >
                Kalender
              </button>
            </div>
            {upcomingReminders.length === 0 ? (
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] py-2">
                Tidak ada tagihan jatuh tempo dalam waktu dekat.
              </p>
            ) : (
              <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
                {upcomingReminders.map((rem) => (
                  <div key={rem.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F2544] dark:text-[#F8FAFF] truncate">
                        {rem.title}
                      </p>
                      <p className="text-[11px] text-[#5B7699] dark:text-[#9BB0D3] font-mono-num">
                        {formatDateID(rem.dueDate)} · {formatIDR(rem.amount)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleReminderCompleted(rem.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#EEF5FD] dark:bg-[#1B2540] text-[11px] font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] shrink-0 cursor-pointer"
                    >
                      Selesai
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#DCE6F4] dark:border-[#283552] flex items-center justify-between gap-3">
            <div className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">
              <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF] font-mono-num">
                {monthCount}
              </span>{' '}
              transaksi bulan ini ·{' '}
              <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF] font-mono-num">
                {activeWallets.length}
              </span>{' '}
              dompet aktif
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'universe')}
              className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Money Universe</span>
            </button>
          </div>
        </AuroraCard>
      </div>

      {/* Daftar Dompet Ringkas */}
      {activeWallets.length > 0 && (
        <AuroraCard>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">Dompet Anda</h2>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setWalletModalOpen(true)}
                className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Dompet
              </button>
              <button
                type="button"
                onClick={() => onNavigate('targets', 'wallets' satisfies TargetSubTab)}
                className="text-xs font-medium text-[#5B7699] dark:text-[#9BB0D3] hover:underline cursor-pointer"
              >
                Kelola
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-4">
            {activeWallets.map((w) => (
              <div
                key={w.id}
                className="py-3 sm:p-3.5 sm:rounded-xl sm:border border-[#DCE6F4] dark:border-[#283552] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <WalletIcon className="w-4 h-4 shrink-0" style={{ color: w.color }} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF] truncate">
                      {w.name}
                    </p>
                    <p className="text-[11px] text-[#5B7699] dark:text-[#9BB0D3]">{w.type}</p>
                  </div>
                </div>
                <span className="text-sm font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF] shrink-0">
                  {formatIDR(w.balance)}
                </span>
              </div>
            ))}
          </div>
        </AuroraCard>
      )}

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        initialType={txInitialType}
        onNeedWallet={() => setWalletModalOpen(true)}
      />

      <WalletQuickModal open={walletModalOpen} onClose={() => setWalletModalOpen(false)} />

      <ModalSheet
        open={regionModalOpen}
        onClose={() => setRegionModalOpen(false)}
        title="Wilayah & Zona Waktu"
        maxWidth="md"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] bg-[#F7FAFF] dark:bg-[#141D34] space-y-1">
            <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Waktu aktif saat ini</p>
            <p className="text-base font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
              {liveTime} · {region.locationLabel}
            </p>
            <p className="text-[11px] text-[#5B7699] dark:text-[#9BB0D3]">
              Mode:{' '}
              {region.mode === 'gps'
                ? 'Lokasi GPS perangkat'
                : region.mode === 'manual'
                ? 'Pilihan wilayah manual'
                : 'Otomatis sesuai perangkat'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={detectingRegion}
              onClick={() => void handleDetectLocation()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{detectingRegion ? 'Mendeteksi Lokasi...' : 'Deteksi Lokasi Saya (GPS)'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const updated = setAutoMode();
                notify(`Waktu kembali mengikuti perangkat (${updated.locationLabel}).`);
                setRegionModalOpen(false);
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-xs font-semibold hover:bg-[#EEF5FD] dark:hover:bg-[#1F2C4C] cursor-pointer"
            >
              Otomatis Sesuai Perangkat
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#DCE6F4] dark:border-[#283552]">
            <p className="text-xs font-semibold text-[#5B7699] dark:text-[#9BB0D3]">
              Atau pilih wilayah Indonesia
            </p>
            <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552] rounded-xl border border-[#DCE6F4] dark:border-[#283552] overflow-hidden">
              {INDONESIAN_REGION_PRESETS.map((preset) => {
                const isSelected =
                  region.mode === 'manual' &&
                  region.timeZone === preset.timeZone &&
                  region.locationLabel === preset.locationLabel;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      selectPreset(preset);
                      notify(`Waktu disesuaikan ke ${preset.locationLabel} (${preset.zoneLabel}).`);
                      setRegionModalOpen(false);
                    }}
                    className={`w-full px-3.5 py-2.5 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EAF6FF] dark:bg-[#1F2C4C] font-semibold text-[#0F2544] dark:text-[#F8FAFF]'
                        : 'hover:bg-[#F7FAFF] dark:hover:bg-[#141D34] text-[#0F2544] dark:text-[#F8FAFF]'
                    }`}
                  >
                    <span>{preset.label}</span>
                    <span className="font-mono-num text-[11px] font-bold text-[#3A6FD8] dark:text-[#6EC6FF] shrink-0">
                      {preset.zoneLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </ModalSheet>
    </div>
  );
};
