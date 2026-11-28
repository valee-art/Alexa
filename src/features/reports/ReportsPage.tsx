import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { AuroraCard } from '../../components/ui/Primitives';
import { calculatePeriodSummary, getBudgetUsage } from '../../calculations/financeEngine';
import { TRANSACTION_TYPE_LABELS } from '../../constants/categories';
import { useFinance } from '../../contexts/FinanceContext';
import {
  exportReportToPDF,
  exportTransactionsToCSV,
  exportTransactionsToExcel,
} from '../../utils/exporters';
import { formatDateID, formatIDR, getTimePeriodLabel } from '../../utils/formatters';

type ReportGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';
type ReportFocus = 'all' | 'income' | 'expense' | 'savings' | 'budgets' | 'debts' | 'assets';

export const ReportsPage: React.FC = () => {
  const { db, todayISO, netSummary, notify } = useFinance();
  const [granularity, setGranularity] = useState<ReportGranularity>('monthly');
  const [focus, setFocus] = useState<ReportFocus>('all');
  const [refDate, setRefDate] = useState(todayISO);

  const walletMap = useMemo(() => new Map(db.wallets.map((w) => [w.id, w.name])), [db.wallets]);

  const { periodLabel, periodTransactions } = useMemo(() => {
    const base = new Date(`${refDate}T00:00:00`);
    let label = formatDateID(refDate, 'long');
    let list = db.transactions;

    if (granularity === 'daily') {
      list = db.transactions.filter((t) => t.date === refDate);
      label = `Harian · ${formatDateID(refDate, 'long')}`;
    } else if (granularity === 'weekly') {
      const end = new Date(base);
      const start = new Date(base);
      start.setDate(base.getDate() - 6);
      const startISO = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;
      list = db.transactions.filter((t) => t.date >= startISO && t.date <= refDate);
      label = `Mingguan · ${formatDateID(startISO)} s.d. ${formatDateID(refDate)}`;
    } else if (granularity === 'monthly') {
      const ym = refDate.slice(0, 7);
      list = db.transactions.filter((t) => t.date.startsWith(ym));
      label = `Bulanan · ${ym}`;
    } else if (granularity === 'yearly') {
      const yr = refDate.slice(0, 4);
      list = db.transactions.filter((t) => t.date.startsWith(yr));
      label = `Tahunan · ${yr}`;
    }

    if (focus === 'income') list = list.filter((t) => t.type === 'income');
    if (focus === 'expense') list = list.filter((t) => t.type === 'expense');
    if (focus === 'savings') list = list.filter((t) => t.type === 'savings_allocation');

    return {
      periodLabel: label,
      periodTransactions: [...list].sort((a, b) => b.date.localeCompare(a.date)),
    };
  }, [db.transactions, granularity, focus, refDate]);

  const summary = useMemo(() => calculatePeriodSummary(periodTransactions), [periodTransactions]);

  const summaryRows = useMemo(
    () => [
      { label: 'Total Pemasukan', value: formatIDR(summary.income) },
      { label: 'Total Pengeluaran', value: formatIDR(summary.expense) },
      { label: 'Arus Kas Bersih', value: formatIDR(summary.cashflow) },
      { label: 'Alokasi Tabungan Periode Ini', value: formatIDR(summary.savingsAllocated) },
      { label: 'Total Saldo Dompet Saat Ini', value: formatIDR(netSummary.totalWalletBalance) },
      { label: 'Total Aset Bersih Saat Ini', value: formatIDR(netSummary.netWorth) },
    ],
    [summary, netSummary]
  );

  const handleExportCSV = () => {
    exportTransactionsToCSV(periodTransactions, db.wallets, `alexa-finance-${granularity}-${refDate}.csv`);
    notify('Laporan CSV berhasil diunduh.');
  };

  const handleExportExcel = () => {
    exportTransactionsToExcel(
      periodTransactions,
      db.wallets,
      `Laporan Keuangan ALEXA FINANCE (${periodLabel})`,
      `alexa-finance-${granularity}-${refDate}.xls`
    );
    notify('Laporan Excel (.xls) berhasil diunduh.');
  };

  const handleExportPDF = () => {
    exportReportToPDF({
      title: 'Laporan Keuangan Resmi',
      periodLabel,
      userName: db.profile.name,
      summaryRows,
      transactions: periodTransactions,
      wallets: db.wallets,
      filename: `alexa-finance-${granularity}-${refDate}.pdf`,
    });
    notify('Laporan PDF berhasil dibuat dan diunduh.');
  };

  return (
    <div className="space-y-5">
      <AuroraCard>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#C9D6EF]/60 dark:border-[#34415E]">
          <div>
            <h2 className="text-lg font-bold text-[#123456] dark:text-[#F8FAFF]">
              Laporan Keuangan Terpadu
            </h2>
            <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-0.5">
              Seluruh angka dihitung dari data transaksi, anggaran, utang, tabungan, dan aset aktual Anda.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportPDF}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>Ekspor PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportCSV}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Ekspor Excel</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <select
            value={granularity}
            onChange={(e) => setGranularity(e.target.value as ReportGranularity)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs font-medium"
          >
            <option value="daily">Laporan Harian</option>
            <option value="weekly">Laporan Mingguan</option>
            <option value="monthly">Laporan Bulanan</option>
            <option value="yearly">Laporan Tahunan</option>
          </select>

          <select
            value={focus}
            onChange={(e) => setFocus(e.target.value as ReportFocus)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs font-medium"
          >
            <option value="all">Semua Ringkasan</option>
            <option value="income">Fokus Pemasukan</option>
            <option value="expense">Fokus Pengeluaran</option>
            <option value="savings">Fokus Tabungan</option>
            <option value="budgets">Laporan Anggaran</option>
            <option value="debts">Laporan Utang & Piutang</option>
            <option value="assets">Laporan Aset & Investasi</option>
          </select>

          <input
            type="date"
            value={refDate}
            onChange={(e) => setRefDate(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs font-medium"
          />
          <span className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">{periodLabel}</span>
        </div>

        {/* Ringkasan Eksekutif */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 rounded-xl border border-[#DCE6F4] dark:border-[#283552] bg-[#F8FAFF]/70 dark:bg-[#101629]/50 overflow-hidden">
          {summaryRows.map((row) => (
            <div
              key={row.label}
              className="p-4 border-b border-r border-[#DCE6F4]/70 dark:border-[#283552]/80 last:border-b-0"
            >
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">{row.label}</p>
              <p className="mt-1 text-base font-bold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
                {row.value}
              </p>
            </div>
          ))}
        </div>

        {/* Tabel khusus Anggaran / Utang / Aset atau Rincian Transaksi */}
        {focus === 'budgets' ? (
          <div className="mt-5 space-y-2">
            <h3 className="text-sm font-bold">Evaluasi Anggaran</h3>
            {db.budgets.map((b) => {
              const u = getBudgetUsage(b, db.transactions, refDate);
              return (
                <div key={b.id} className="py-2.5 border-b border-[#C9D6EF]/60 dark:border-[#34415E] flex justify-between text-xs font-mono-num">
                  <span className="font-sans font-semibold">{b.name} ({b.category})</span>
                  <span>{formatIDR(u.spent)} / {formatIDR(b.limitAmount)} ({Math.round(u.ratio)}%)</span>
                </div>
              );
            })}
          </div>
        ) : focus === 'debts' ? (
          <div className="mt-5 space-y-2">
            <h3 className="text-sm font-bold">Posisi Utang & Piutang</h3>
            {db.debts.map((d) => (
              <div key={d.id} className="py-2.5 border-b border-[#C9D6EF]/60 dark:border-[#34415E] flex justify-between text-xs font-mono-num">
                <span className="font-sans font-semibold">Utang: {d.name} ({d.lender})</span>
                <span>Sisa {formatIDR(d.remainingAmount)}</span>
              </div>
            ))}
            {db.receivables.map((r) => (
              <div key={r.id} className="py-2.5 border-b border-[#C9D6EF]/60 dark:border-[#34415E] flex justify-between text-xs font-mono-num">
                <span className="font-sans font-semibold">Piutang: {r.name} ({r.borrower})</span>
                <span>Sisa {formatIDR(r.remainingAmount)}</span>
              </div>
            ))}
          </div>
        ) : focus === 'assets' ? (
          <div className="mt-5 space-y-2">
            <h3 className="text-sm font-bold">Daftar Aset & Investasi</h3>
            {db.assets.map((a) => (
              <div key={a.id} className="py-2.5 border-b border-[#C9D6EF]/60 dark:border-[#34415E] flex justify-between text-xs font-mono-num">
                <span className="font-sans font-semibold">Aset: {a.name} ({a.category})</span>
                <span>{formatIDR(a.estimatedValue)}</span>
              </div>
            ))}
            {db.investments.map((i) => (
              <div key={i.id} className="py-2.5 border-b border-[#C9D6EF]/60 dark:border-[#34415E] flex justify-between text-xs font-mono-num">
                <span className="font-sans font-semibold">Investasi: {i.name} ({i.category})</span>
                <span>{formatIDR(i.currentValue)}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#C9D6EF] dark:border-[#34415E] text-[#4D7399] dark:text-[#B6C5E8]">
                  <th className="py-2.5 pr-3">Tanggal</th>
                  <th className="py-2.5 pr-3">Jam</th>
                  <th className="py-2.5 pr-3">Jenis</th>
                  <th className="py-2.5 pr-3">Kategori</th>
                  <th className="py-2.5 pr-3">Keterangan</th>
                  <th className="py-2.5 pr-3">Dompet</th>
                  <th className="py-2.5 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C9D6EF]/50 dark:divide-[#34415E]">
                {periodTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-[#4D7399] dark:text-[#B6C5E8]">
                      Tidak ada transaksi pada periode ini.
                    </td>
                  </tr>
                ) : (
                  periodTransactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-3 font-mono-num whitespace-nowrap">{formatDateID(tx.date, 'short')}</td>
                      <td className="py-2.5 pr-3 font-mono-num whitespace-nowrap text-[#4D7399] dark:text-[#B6C5E8]">
                        {tx.time} ({getTimePeriodLabel(tx.time)})
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">{TRANSACTION_TYPE_LABELS[tx.type]}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">{tx.category}</td>
                      <td className="py-2.5 pr-3 max-w-xs truncate">{tx.description}</td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">{walletMap.get(tx.walletId) || '-'}</td>
                      <td className="py-2.5 text-right font-mono-num font-semibold whitespace-nowrap">{formatIDR(tx.amount)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </AuroraCard>
    </div>
  );
};
