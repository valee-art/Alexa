import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Brain,
  CalendarDays,
  Compass,
  FileSpreadsheet,
  Flame,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  BarTrendChart,
  DonutBreakdownChart,
  DualLineAreaChart,
  SeriesPoint,
} from '../../components/charts/AuroraCharts';
import { AuroraCard, EmptyState, SectionTabs } from '../../components/ui/Primitives';
import { getBudgetUsage } from '../../calculations/financeEngine';
import { useFinance } from '../../contexts/FinanceContext';
import { AnalyticsSubTab } from '../../types/finance';
import { formatDateID, formatIDR, formatMonthYearID } from '../../utils/formatters';
import { CalendarPage } from '../calendar/CalendarPage';
import { ReportsPage } from '../reports/ReportsPage';
import { FutureSimulatorSection, MoneyTimelineSection, MoneyUniverseSection } from '../universe/UniverseAndTimeline';

export const AnalyticsPage: React.FC<{
  activeTab: AnalyticsSubTab;
  onChangeTab: (tab: AnalyticsSubTab) => void;
}> = ({ activeTab, onChangeTab }) => {
  const {
    db,
    todayISO,
    netSummary,
    aurevaIndex,
    financialDNA,
    intelligence,
  } = useFinance();

  // Filter interaktif ALEXA INSIGHT
  const [rangeMonths, setRangeMonths] = useState<3 | 6 | 12>(6);
  const [walletFilter, setWalletFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [compareMode, setCompareMode] = useState<'month' | 'year'>('month');
  const [selectedDetail, setSelectedDetail] = useState<string | null>(null);

  // Spending Heatmap selected date
  const [heatmapMonth, setHeatmapMonth] = useState(todayISO.slice(0, 7));
  const [selectedHeatmapDate, setSelectedHeatmapDate] = useState<string | null>(null);

  const filteredTx = useMemo(() => {
    return db.transactions.filter((tx) => {
      if (walletFilter !== 'all' && tx.walletId !== walletFilter && tx.toWalletId !== walletFilter) {
        return false;
      }
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [db.transactions, walletFilter, categoryFilter]);

  const monthKeys = useMemo(() => {
    const ref = new Date(`${todayISO}T00:00:00`);
    const keys: string[] = [];
    for (let i = rangeMonths - 1; i >= 0; i--) {
      const d = new Date(ref.getFullYear(), ref.getMonth() - i, 1);
      keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    }
    return keys;
  }, [rangeMonths, todayISO]);

  // 1. Pemasukan & Pengeluaran + 2. Arus Kas + 5. Pengeluaran Bulanan + 7. Perkembangan Tabungan + 8. Perkembangan Aset Bersih
  const monthlyMetrics = useMemo(() => {
    let runningSavings = 0;
    const baseOtherAssets = netSummary.totalAssets + netSummary.totalInvestments - netSummary.totalDebts + netSummary.totalReceivables;
    let runningCash = db.wallets.reduce((s, w) => s + w.initialBalance, 0);

    return monthKeys.map((ym) => {
      const txs = filteredTx.filter((t) => t.date.startsWith(ym));
      const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const saved = txs.filter((t) => t.type === 'savings_allocation').reduce((s, t) => s + t.amount, 0);
      runningSavings += saved;
      runningCash += income - expense - saved;
      return {
        ym,
        label: formatMonthYearID(ym).slice(0, 3),
        income,
        expense,
        cashflow: income - expense,
        savings: runningSavings,
        netWorthEst: Math.max(0, runningCash + runningSavings + baseOtherAssets),
      };
    });
  }, [monthKeys, filteredTx, netSummary, db.wallets]);

  // 3. Pengeluaran Harian (14 hari terakhir)
  const dailyExpenseSeries: SeriesPoint[] = useMemo(() => {
    const ref = new Date(`${todayISO}T00:00:00`);
    const arr: SeriesPoint[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(ref);
      d.setDate(ref.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const total = filteredTx
        .filter((t) => t.type === 'expense' && t.date === iso)
        .reduce((s, t) => s + t.amount, 0);
      arr.push({ label: `${d.getDate()}/${d.getMonth() + 1}`, primary: total });
    }
    return arr;
  }, [filteredTx, todayISO]);

  // 4. Pengeluaran Mingguan (6 minggu terakhir)
  const weeklyExpenseSeries: SeriesPoint[] = useMemo(() => {
    const ref = new Date(`${todayISO}T23:59:59`).getTime();
    const arr: SeriesPoint[] = [];
    for (let w = 5; w >= 0; w--) {
      const endMs = ref - w * 7 * 24 * 60 * 60 * 1000;
      const startMs = endMs - 6 * 24 * 60 * 60 * 1000;
      const total = filteredTx
        .filter((t) => {
          if (t.type !== 'expense') return false;
          const ms = new Date(`${t.date}T12:00:00`).getTime();
          return ms >= startMs && ms <= endMs;
        })
        .reduce((s, t) => s + t.amount, 0);
      arr.push({ label: w === 0 ? 'Minggu Ini' : `M-${w}`, primary: total });
    }
    return arr;
  }, [filteredTx, todayISO]);

  // 6. Distribusi Kategori Pengeluaran
  const categorySlices = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of filteredTx) {
      if (tx.type !== 'expense') continue;
      map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
    }
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTx]);

  // 9. Anggaran dibanding Realisasi
  const budgetVsActualSeries: SeriesPoint[] = useMemo(() => {
    return db.budgets.map((b) => {
      const usage = getBudgetUsage(b, db.transactions, todayISO);
      return {
        label: b.name.slice(0, 12),
        primary: b.limitAmount,
        secondary: usage.spent,
      };
    });
  }, [db.budgets, db.transactions, todayISO]);

  // 10. Perkembangan Target Tabungan
  const targetProgressSeries: SeriesPoint[] = useMemo(() => {
    return db.savingsGoals.map((g) => ({
      label: g.name.slice(0, 12),
      primary: g.targetAmount,
      secondary: g.currentAmount,
    }));
  }, [db.savingsGoals]);

  // 11. Sumber Pemasukan
  const incomeSourceSlices = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of filteredTx) {
      if (tx.type !== 'income') continue;
      map.set(tx.subcategory, (map.get(tx.subcategory) || 0) + tx.amount);
    }
    return Array.from(map.entries())
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value);
  }, [filteredTx]);

  // 12. Perbandingan Periode (Bulan Ini vs Bulan Lalu atau Tahun Ini vs Tahun Lalu)
  const periodComparisonSeries: SeriesPoint[] = useMemo(() => {
    const ref = new Date(`${todayISO}T00:00:00`);
    if (compareMode === 'month') {
      const curYm = todayISO.slice(0, 7);
      const prevD = new Date(ref.getFullYear(), ref.getMonth() - 1, 1);
      const prevYm = `${prevD.getFullYear()}-${String(prevD.getMonth() + 1).padStart(2, '0')}`;
      const calc = (ym: string) => {
        const txs = filteredTx.filter((t) => t.date.startsWith(ym));
        return {
          inc: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
          exp: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
          sav: txs.filter((t) => t.type === 'savings_allocation').reduce((s, t) => s + t.amount, 0),
        };
      };
      const cur = calc(curYm);
      const prev = calc(prevYm);
      return [
        { label: 'Pemasukan', primary: cur.inc, secondary: prev.inc },
        { label: 'Pengeluaran', primary: cur.exp, secondary: prev.exp },
        { label: 'Tabungan', primary: cur.sav, secondary: prev.sav },
      ];
    } else {
      const curY = String(ref.getFullYear());
      const prevY = String(ref.getFullYear() - 1);
      const calcY = (y: string) => {
        const txs = filteredTx.filter((t) => t.date.startsWith(y));
        return {
          inc: txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0),
          exp: txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
          sav: txs.filter((t) => t.type === 'savings_allocation').reduce((s, t) => s + t.amount, 0),
        };
      };
      const cur = calcY(curY);
      const prev = calcY(prevY);
      return [
        { label: 'Pemasukan', primary: cur.inc, secondary: prev.inc },
        { label: 'Pengeluaran', primary: cur.exp, secondary: prev.exp },
        { label: 'Tabungan', primary: cur.sav, secondary: prev.sav },
      ];
    }
  }, [compareMode, filteredTx, todayISO]);

  // Spending Heatmap Data
  const heatmapDays = useMemo(() => {
    const [y, m] = heatmapMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const firstWeekday = new Date(y, m - 1, 1).getDay(); // 0=Min
    const expenseByDay = new Map<string, number>();
    for (const tx of db.transactions) {
      if (tx.type === 'expense' && tx.date.startsWith(heatmapMonth)) {
        expenseByDay.set(tx.date, (expenseByDay.get(tx.date) || 0) + tx.amount);
      }
    }
    const maxDaily = Math.max(1, ...Array.from(expenseByDay.values()));
    return { daysInMonth, firstWeekday, expenseByDay, maxDaily };
  }, [heatmapMonth, db.transactions]);

  const subTabs = [
    { id: 'insight', label: 'Alexa Insight', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'dna', label: 'Financial DNA', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'heatmap', label: 'Spending Heatmap', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'aureva', label: 'Aureva Index', icon: <Brain className="w-3.5 h-3.5" /> },
    { id: 'universe', label: 'Money Universe', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'timeline', label: 'Money Timeline', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'simulator', label: 'Future Simulator', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'calendar', label: 'Kalender', icon: <CalendarDays className="w-3.5 h-3.5" /> },
    { id: 'reports', label: 'Laporan', icon: <FileSpreadsheet className="w-3.5 h-3.5" /> },
  ];

  const allCategories = useMemo(
    () => Array.from(new Set(db.transactions.map((t) => t.category))).sort(),
    [db.transactions]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F2544] dark:text-[#F8FAFF]">
          Analitik & Kecerdasan Finansial
        </h1>
        <p className="text-sm text-[#5B7699] dark:text-[#9BB0D3] mt-1">
          Visualisasi arus kas, kebiasaan belanja, dan proyeksi masa depan dari catatan transaksi Anda.
        </p>
      </div>

      {/* Navigasi Sub-Modul Analitik */}
      <SectionTabs
        items={subTabs}
        activeId={activeTab}
        onChange={(id) => onChangeTab(id as AnalyticsSubTab)}
      />

      {/* ALEXA INSIGHT — 12 GRAFIK INTERAKTIF */}
      {activeTab === 'insight' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={rangeMonths}
                onChange={(e) => setRangeMonths(Number(e.target.value) as 3 | 6 | 12)}
                aria-label="Rentang waktu grafik"
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] bg-white dark:bg-[#161F36] text-xs font-medium"
              >
                <option value={3}>3 Bulan Terakhir</option>
                <option value={6}>6 Bulan Terakhir</option>
                <option value={12}>12 Bulan Terakhir</option>
              </select>
              <select
                value={walletFilter}
                onChange={(e) => setWalletFilter(e.target.value)}
                aria-label="Filter dompet"
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] bg-white dark:bg-[#161F36] text-xs font-medium"
              >
                <option value="all">Semua Dompet</option>
                {db.wallets.map((w) => (
                  <option key={w.id} value={w.id}>{w.name}</option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter kategori"
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#DCE6F4] dark:border-[#283552] bg-white dark:bg-[#161F36] text-xs font-medium"
              >
                <option value="all">Semua Kategori</option>
                {allCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            {selectedDetail && (
              <div className="text-xs font-medium text-[#3A6FD8] dark:text-[#6EC6FF] font-mono-num">
                {selectedDetail}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Pemasukan & Pengeluaran</h3>
              <DualLineAreaChart
                data={monthlyMetrics.map((m) => ({ label: m.label, primary: m.income, secondary: m.expense }))}
                primaryLabel="Pemasukan"
                secondaryLabel="Pengeluaran"
                onSelectPoint={(p) => setSelectedDetail(`${p.label}: Masuk ${formatIDR(p.primary)}, Keluar ${formatIDR(p.secondary || 0)}`)}
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Arus Kas Bersih</h3>
              <DualLineAreaChart
                data={monthlyMetrics.map((m) => ({ label: m.label, primary: m.cashflow }))}
                primaryLabel="Arus Kas"
                primaryColor="#3A6FD8"
                onSelectPoint={(p) => setSelectedDetail(`Arus kas ${p.label}: ${formatIDR(p.primary)}`)}
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Pengeluaran Harian (14 Hari)</h3>
              <BarTrendChart
                data={dailyExpenseSeries}
                primaryLabel="Pengeluaran Harian"
                primaryColor="#6EC6FF"
                onSelectBar={(p) => setSelectedDetail(`Tanggal ${p.label}: ${formatIDR(p.primary)}`)}
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Pengeluaran Mingguan</h3>
              <BarTrendChart
                data={weeklyExpenseSeries}
                primaryLabel="Pengeluaran Mingguan"
                primaryColor="#8B8CF6"
                onSelectBar={(p) => setSelectedDetail(`${p.label}: ${formatIDR(p.primary)}`)}
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Pengeluaran Bulanan</h3>
              <BarTrendChart
                data={monthlyMetrics.map((m) => ({ label: m.label, primary: m.expense }))}
                primaryLabel="Pengeluaran Bulanan"
                primaryColor="#3A6FD8"
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Distribusi Kategori Pengeluaran</h3>
              <DonutBreakdownChart
                slices={categorySlices}
                centerLabel="Total Keluar"
                onSelectSlice={(s) => setSelectedDetail(`Kategori ${s.label}: ${formatIDR(s.value)}`)}
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Perkembangan Tabungan</h3>
              <DualLineAreaChart
                data={monthlyMetrics.map((m) => ({ label: m.label, primary: m.savings }))}
                primaryLabel="Akumulasi Tabungan"
                primaryColor="#8B8CF6"
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Perkembangan Aset Bersih</h3>
              <DualLineAreaChart
                data={monthlyMetrics.map((m) => ({ label: m.label, primary: m.netWorthEst }))}
                primaryLabel="Aset Bersih"
                primaryColor="#6EC6FF"
              />
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Anggaran Dibanding Realisasi</h3>
              {budgetVsActualSeries.length === 0 ? (
                <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] py-8 text-center">
                  Buat anggaran di menu Target untuk memantau realisasi.
                </p>
              ) : (
                <BarTrendChart
                  data={budgetVsActualSeries}
                  primaryLabel="Batas Anggaran"
                  secondaryLabel="Realisasi"
                  primaryColor="#6EC6FF"
                  secondaryColor="#8B8CF6"
                />
              )}
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Perkembangan Target Tabungan</h3>
              {targetProgressSeries.length === 0 ? (
                <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] py-8 text-center">
                  Buat target tabungan untuk memantau progres pencapaian.
                </p>
              ) : (
                <BarTrendChart
                  data={targetProgressSeries}
                  primaryLabel="Nominal Target"
                  secondaryLabel="Terkumpul"
                  primaryColor="#DCE6F4"
                  secondaryColor="#3A6FD8"
                />
              )}
            </AuroraCard>

            <AuroraCard>
              <h3 className="text-sm font-bold mb-3">Sumber Pemasukan</h3>
              <DonutBreakdownChart
                slices={incomeSourceSlices}
                centerLabel="Total Masuk"
                onSelectSlice={(s) => setSelectedDetail(`Sumber ${s.label}: ${formatIDR(s.value)}`)}
              />
            </AuroraCard>

            <AuroraCard>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold">Perbandingan Periode</h3>
                <div className="flex gap-1 p-0.5 rounded-lg bg-[#EEF5FD] dark:bg-[#1B2540]">
                  <button
                    type="button"
                    onClick={() => setCompareMode('month')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      compareMode === 'month' ? 'bg-white dark:bg-[#101629]' : 'text-[#5B7699]'
                    }`}
                  >
                    Bulan
                  </button>
                  <button
                    type="button"
                    onClick={() => setCompareMode('year')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                      compareMode === 'year' ? 'bg-white dark:bg-[#101629]' : 'text-[#5B7699]'
                    }`}
                  >
                    Tahun
                  </button>
                </div>
              </div>
              <BarTrendChart
                data={periodComparisonSeries}
                primaryLabel={compareMode === 'month' ? 'Bulan Ini' : 'Tahun Ini'}
                secondaryLabel={compareMode === 'month' ? 'Bulan Lalu' : 'Tahun Lalu'}
                primaryColor="#3A6FD8"
                secondaryColor="#A59BFF"
              />
            </AuroraCard>
          </div>
        </div>
      )}

      {/* FINANCIAL DNA */}
      {activeTab === 'dna' && (
        <AuroraCard>
          <div className="pb-4 border-b border-[#DCE6F4] dark:border-[#283552]">
            <h2 className="text-lg font-bold text-[#0F2544] dark:text-[#F8FAFF]">
              Financial DNA
            </h2>
            <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] mt-0.5">
              Ringkasan pola pengeluaran, ritme menabung, dan sumber pemasukan dari riwayat transaksi Anda.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:gap-x-8 sm:gap-y-6 pt-5">
            <div className="py-3 sm:py-0">
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Kategori Pengeluaran Terbesar</p>
              <p className="mt-1 text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                {financialDNA.topExpenseCategory ? financialDNA.topExpenseCategory.name : 'Belum ada data'}
              </p>
              {financialDNA.topExpenseCategory && (
                <p className="text-xs font-mono-num text-[#3A6FD8] dark:text-[#6EC6FF] mt-0.5">
                  {formatIDR(financialDNA.topExpenseCategory.amount)} ({financialDNA.topExpenseCategory.share}%)
                </p>
              )}
            </div>

            <div className="py-3 sm:py-0">
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Hari & Jam Belanja Teraktif</p>
              <p className="mt-1 text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                {financialDNA.peakSpendingDay ? financialDNA.peakSpendingDay.dayName : 'Belum ada data'}
              </p>
              {financialDNA.peakSpendingHour && (
                <p className="text-xs font-mono-num text-[#3A6FD8] dark:text-[#6EC6FF] mt-0.5">
                  {financialDNA.peakSpendingHour.slotLabel} · {formatIDR(financialDNA.peakSpendingDay?.amount || 0)}
                </p>
              )}
            </div>

            <div className="py-3 sm:py-0">
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Frekuensi Transaksi</p>
              <p className="mt-1 text-base font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
                {financialDNA.transactionFrequencyPerWeek} kali / minggu
              </p>
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] mt-0.5">Rata-rata 4 minggu terakhir</p>
            </div>

            <div className="py-3 sm:py-0">
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Konsistensi Menabung</p>
              <p className="mt-1 text-base font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
                {financialDNA.savingsConsistencyRate}% bulan aktif
              </p>
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] mt-0.5">Bulan dengan setoran tabungan</p>
            </div>

            <div className="py-3 sm:py-0">
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Pola Pemasukan</p>
              <p className="mt-1 text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">
                {financialDNA.incomePatternLabel}
              </p>
            </div>

            <div className="py-3 sm:py-0">
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">Perubahan Kebiasaan</p>
              <p className="mt-1 text-sm font-medium text-[#0F2544] dark:text-[#F8FAFF]">
                {financialDNA.habitShiftNote}
              </p>
            </div>
          </div>
        </AuroraCard>
      )}

      {/* 3. SPENDING HEATMAP */}
      {activeTab === 'heatmap' && (
        <AuroraCard>
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                Peta Aktivitas Pengeluaran
              </h2>
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                Klik tanggal mana pun untuk melihat rincian total pengeluaran harian.
              </p>
            </div>
            <input
              type="month"
              value={heatmapMonth}
              onChange={(e) => {
                setHeatmapMonth(e.target.value);
                setSelectedHeatmapDate(null);
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs font-semibold"
            />
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-2">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: heatmapDays.firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: heatmapDays.daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${heatmapMonth}-${String(day).padStart(2, '0')}`;
              const spent = heatmapDays.expenseByDay.get(iso) || 0;
              const ratio = spent / heatmapDays.maxDaily;
              let colorCls =
                'bg-[#F8FAFF] dark:bg-[#101629] border-[#C9D6EF]/60 dark:border-[#34415E] text-[#4D7399] dark:text-[#B6C5E8]';
              if (spent > 0 && ratio < 0.35) {
                colorCls = 'bg-[#6EC6FF]/25 border-[#6EC6FF]/50 text-[#123456] dark:text-[#F8FAFF]';
              } else if (spent > 0 && ratio < 0.7) {
                colorCls = 'bg-[#6EC6FF]/60 border-[#3A6FD8]/60 text-[#123456] dark:text-[#F8FAFF]';
              } else if (spent > 0) {
                colorCls = 'bg-[#8B8CF6]/85 border-[#8B8CF6] text-white';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedHeatmapDate(iso)}
                  className={`min-h-[54px] p-1.5 rounded-xl border flex flex-col items-center justify-center transition-transform hover:scale-[1.02] cursor-pointer ${colorCls} ${
                    selectedHeatmapDate === iso ? 'ring-2 ring-[#3A6FD8] dark:ring-[#6EC6FF]' : ''
                  }`}
                >
                  <span className="text-xs font-bold font-mono-num">{day}</span>
                  <span className="text-[10px] font-mono-num truncate max-w-full">
                    {spent > 0 ? `Rp${Math.round(spent / 1000)}rb` : '-'}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#C9D6EF]/60 dark:border-[#34415E] text-xs">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#F8FAFF] border border-[#C9D6EF]" /> Tanpa transaksi</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#6EC6FF]/35" /> Rendah</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-[#8B8CF6]" /> Tinggi</span>
            </div>
            {selectedHeatmapDate && (
              <div className="font-semibold text-[#123456] dark:text-[#F8FAFF] font-mono-num">
                {formatDateID(selectedHeatmapDate, 'long')}:{' '}
                {formatIDR(heatmapDays.expenseByDay.get(selectedHeatmapDate) || 0)}
              </div>
            )}
          </div>
        </AuroraCard>
      )}

      {/* AUREVA INDEX & ALEXA INTELLIGENCE */}
      {activeTab === 'aureva' && (
        <div className="space-y-6">
          <AuroraCard>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#DCE6F4] dark:border-[#283552]">
              <div>
                <p className="text-xs font-medium text-[#5B7699] dark:text-[#9BB0D3]">
                  Aureva Index · Metode & Bobot Penilaian
                </p>
                <h2 className="text-2xl font-bold text-[#0F2544] dark:text-[#F8FAFF] mt-1">
                  {aurevaIndex.tierLabel} ({aurevaIndex.totalScore}/100)
                </h2>
                <p className="text-sm text-[#5B7699] dark:text-[#9BB0D3] mt-1">
                  {aurevaIndex.summary}
                </p>
              </div>
              <div className="text-xs text-[#5B7699] dark:text-[#9BB0D3] max-w-xs">
                Skor dihitung dari 5 pilar terukur berdasarkan arus kas, anggaran, konsistensi, tabungan, dan catatan keputusan.
              </div>
            </div>

            <div className="mt-5 space-y-4">
              {aurevaIndex.pillars.map((p) => (
                <div key={p.key} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF]">
                      {p.label} ({p.weight}%)
                    </span>
                    <span className="font-mono-num font-semibold text-[#3A6FD8] dark:text-[#6EC6FF]">
                      {p.score}/100 · {p.weightedScore} poin
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#EEF5FD] dark:bg-[#1B2540] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#3A6FD8] to-[#8B8CF6]"
                      style={{ width: `${p.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3]">{p.explanation}</p>
                </div>
              ))}
            </div>
          </AuroraCard>

          <AuroraCard>
            <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF] pb-3 border-b border-[#DCE6F4] dark:border-[#283552]">
              Alexa Intelligence
            </h2>
            <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
              {intelligence.map((item) => (
                <div key={item.id} className="py-4 space-y-1">
                  <h3 className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#1E3A5F] dark:text-[#E4ECFA]">{item.description}</p>
                  <p className="text-[11px] text-[#5B7699] dark:text-[#9BB0D3] flex items-center gap-1.5 pt-1">
                    <Info className="w-3.5 h-3.5 shrink-0" />
                    <span>{item.calculationBasis}</span>
                  </p>
                </div>
              ))}
            </div>
          </AuroraCard>
        </div>
      )}

      {activeTab === 'universe' && <MoneyUniverseSection />}
      {activeTab === 'timeline' && <MoneyTimelineSection />}
      {activeTab === 'simulator' && <FutureSimulatorSection />}
      {activeTab === 'calendar' && <CalendarPage />}
      {activeTab === 'reports' && <ReportsPage />}
    </div>
  );
};
