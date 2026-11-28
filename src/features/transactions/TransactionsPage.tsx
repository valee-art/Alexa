import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CalendarClock,
  Edit3,
  Filter,
  Plus,
  Repeat,
  Search,
  Trash2,
} from 'lucide-react';
import { AuroraCard, ConfirmDialog, EmptyState } from '../../components/ui/Primitives';
import { TRANSACTION_TYPE_LABELS } from '../../constants/categories';
import { useFinance } from '../../contexts/FinanceContext';
import { Transaction, TransactionType } from '../../types/finance';
import { formatDateID, formatIDR, getTimePeriodLabel } from '../../utils/formatters';
import { TransactionModal } from './TransactionModal';

export const TransactionsPage: React.FC<{
  onNavigateToWallets: () => void;
}> = ({ onNavigateToWallets }) => {
  const { db, deleteTransaction } = useFinance();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [minAmount, setMinAmount] = useState('');
  const [maxAmount, setMaxAmount] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const walletMap = useMemo(() => new Map(db.wallets.map((w) => [w.id, w.name])), [db.wallets]);

  const uniqueCategories = useMemo(() => {
    const set = new Set(db.transactions.map((t) => t.category));
    return Array.from(set).sort();
  }, [db.transactions]);

  const filteredTransactions = useMemo(() => {
    return db.transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
        if (
          walletFilter !== 'all' &&
          tx.walletId !== walletFilter &&
          tx.toWalletId !== walletFilter
        ) {
          return false;
        }
        if (startDate && tx.date < startDate) return false;
        if (endDate && tx.date > endDate) return false;
        if (minAmount && tx.amount < Number(minAmount)) return false;
        if (maxAmount && tx.amount > Number(maxAmount)) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          const haystack = `${tx.description} ${tx.category} ${tx.subcategory} ${tx.notes || ''} ${tx.decisionReason || ''} ${tx.decisionReflection || ''}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  }, [
    db.transactions,
    typeFilter,
    categoryFilter,
    walletFilter,
    startDate,
    endDate,
    minAmount,
    maxAmount,
    search,
  ]);

  const recurringTransactions = useMemo(
    () => db.transactions.filter((t) => t.recurrence !== 'none'),
    [db.transactions]
  );

  const clearFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setWalletFilter('all');
    setStartDate('');
    setEndDate('');
    setMinAmount('');
    setMaxAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#123456] dark:text-[#F8FAFF]">
            Riwayat & Manajemen Transaksi
          </h1>
          <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8] mt-1">
            Catat, telusuri, dan evaluasi setiap transaksi beserta Decision Journal Anda.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:hover:bg-[#58B6F5] text-white dark:text-[#101629] text-sm font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Catat Transaksi</span>
        </button>
      </div>

      {/* Filter & Search Bar */}
      <AuroraCard>
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#4D7399] dark:text-[#B6C5E8] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari keterangan, kategori, catatan, atau refleksi keputusan..."
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF] focus:outline-none focus:ring-2 focus:ring-[#6EC6FF]"
              />
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
                aria-label="Filter jenis transaksi"
                className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              >
                <option value="all">Semua Jenis</option>
                {(Object.keys(TRANSACTION_TYPE_LABELS) as TransactionType[]).map((t) => (
                  <option key={t} value={t}>
                    {TRANSACTION_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setShowAdvancedFilters((v) => !v)}
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                  showAdvancedFilters
                    ? 'bg-[#EAF6FF] dark:bg-[#222E49] border-[#6EC6FF] text-[#123456] dark:text-[#F8FAFF]'
                    : 'border-[#C9D6EF] dark:border-[#34415E] text-[#1A446B] dark:text-[#F1F5FF]'
                }`}
              >
                <Filter className="w-4 h-4" />
                <span>Filter Lanjutan</span>
              </button>
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-3 border-t border-[#C9D6EF]/60 dark:border-[#34415E]">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter kategori"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
              >
                <option value="all">Semua Kategori</option>
                {uniqueCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <select
                value={walletFilter}
                onChange={(e) => setWalletFilter(e.target.value)}
                aria-label="Filter dompet"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
              >
                <option value="all">Semua Dompet</option>
                {db.wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                aria-label="Tanggal mulai"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
              />
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                aria-label="Tanggal akhir"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
              />

              <div className="flex gap-2">
                <input
                  type="number"
                  value={minAmount}
                  onChange={(e) => setMinAmount(e.target.value)}
                  placeholder="Min Rp"
                  className="w-1/2 min-h-[42px] px-2.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
                />
                <input
                  type="number"
                  value={maxAmount}
                  onChange={(e) => setMaxAmount(e.target.value)}
                  placeholder="Maks Rp"
                  className="w-1/2 min-h-[42px] px-2.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-5 flex justify-end">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
                >
                  Atur Ulang Semua Filter
                </button>
              </div>
            </div>
          )}
        </div>
      </AuroraCard>

      {/* Ringkasan Berulang jika ada */}
      {recurringTransactions.length > 0 && (
        <AuroraCard padding="sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#123456] dark:text-[#F8FAFF]">
              <Repeat className="w-4 h-4 text-[#3A6FD8] dark:text-[#6EC6FF]" />
              <span>{recurringTransactions.length} transaksi terjadwal berulang</span>
            </div>
            <span className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
              Pantau jadwalnya pada halaman Kalender Finansial.
            </span>
          </div>
        </AuroraCard>
      )}

      {/* Daftar Transaksi */}
      <AuroraCard>
        {filteredTransactions.length === 0 ? (
          <EmptyState
            icon={<ArrowLeftRight className="w-6 h-6" />}
            title="Belum ada transaksi yang sesuai"
            description="Catat pemasukan, pengeluaran, transfer antar-dompet, atau ubah kriteria filter Anda."
            actionLabel="Catat Transaksi Pertama"
            onAction={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          />
        ) : (
          <div className="divide-y divide-[#C9D6EF]/60 dark:divide-[#34415E]">
            {filteredTransactions.map((tx) => {
              const isPositive = tx.type === 'income' || tx.type === 'receivable_return';
              const isNeutral = tx.type === 'transfer' || tx.type === 'savings_allocation';
              const walletLabel =
                tx.type === 'transfer'
                  ? `${walletMap.get(tx.walletId) || '-'} -> ${walletMap.get(tx.toWalletId || '') || '-'}`
                  : walletMap.get(tx.walletId) || '-';

              return (
                <div
                  key={tx.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EAF6FF]/40 dark:hover:bg-[#222E49]/40 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#123456] dark:text-[#F8FAFF] truncate">
                        {tx.description}
                      </span>
                      {tx.recurrence !== 'none' && (
                        <CalendarClock
                          className="w-3.5 h-3.5 text-[#8B8CF6] shrink-0"
                          aria-label="Transaksi berulang"
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                      <span>{TRANSACTION_TYPE_LABELS[tx.type]}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {tx.category} / {tx.subcategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{walletLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">
                        {formatDateID(tx.date)} · Pukul {tx.time} ({getTimePeriodLabel(tx.time)})
                      </span>
                      {tx.decisionReason && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#3A6FD8] dark:text-[#6EC6FF] font-medium">
                            {tx.decisionReason}
                          </span>
                        </>
                      )}
                    </div>
                    {tx.decisionReflection && (
                      <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] italic">
                        Refleksi: "{tx.decisionReflection}"
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span
                      className={`text-sm font-bold font-mono-num ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isNeutral
                          ? 'text-[#3A6FD8] dark:text-[#6EC6FF]'
                          : 'text-[#123456] dark:text-[#F8FAFF]'
                      }`}
                    >
                      {isPositive ? '+' : isNeutral ? '' : '-'}
                      {formatIDR(tx.amount)}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTx(tx);
                          setModalOpen(true);
                        }}
                        aria-label="Edit transaksi"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#4D7399] dark:text-[#B6C5E8] hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(tx)}
                        aria-label="Hapus transaksi"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </AuroraCard>

      <TransactionModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        editingTransaction={editingTx}
        onNeedWallet={onNavigateToWallets}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Transaksi?"
        message={
          deleteTarget
            ? `Transaksi "${deleteTarget.description}" sebesar ${formatIDR(deleteTarget.amount)} akan dihapus dan saldo dompet akan direkonsiliasi otomatis.`
            : ''
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteTransaction(deleteTarget.id);
            setDeleteTarget(null);
          }
        }}
      />
    </div>
  );
};
