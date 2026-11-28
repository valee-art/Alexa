import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeftRight,
  Landmark,
  PiggyBank,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Wallet as WalletIcon,
} from 'lucide-react';
import { AuroraCard, ConfirmDialog, EmptyState, ModalSheet, SectionTabs } from '../../components/ui/Primitives';
import { getBudgetUsage } from '../../calculations/financeEngine';
import { useFinance } from '../../contexts/FinanceContext';
import { BudgetPeriod, InvestmentItem, TargetSubTab, Wallet } from '../../types/finance';
import { formatDateID, formatIDR, getTodayISO } from '../../utils/formatters';
import { TransactionModal } from '../transactions/TransactionModal';
import { WalletQuickModal } from './WalletQuickModal';

export const TargetsPage: React.FC<{
  activeTab: TargetSubTab;
  onChangeTab: (tab: TargetSubTab) => void;
}> = ({ activeTab, onChangeTab }) => {
  const {
    db,
    todayISO,
    updateWallet,
    reconcileWalletBalance,
    toggleArchiveWallet,
    addBudget,
    deleteBudget,
    addSavingsGoal,
    allocateToSavingsGoal,
    deleteSavingsGoal,
    addDebt,
    payDebt,
    deleteDebt,
    addReceivable,
    receiveReceivableReturn,
    deleteReceivable,
    addAsset,
    deleteAsset,
    addInvestment,
    updateInvestment,
    deleteInvestment,
    notify,
  } = useFinance();

  // Wallet states
  const [walletModalOpen, setWalletModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [selectedWalletHistory, setSelectedWalletHistory] = useState<Wallet | null>(null);
  const [reconcileTarget, setReconcileTarget] = useState<Wallet | null>(null);
  const [reconcileAmount, setReconcileAmount] = useState('');

  // Budget form
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [bName, setBName] = useState('');
  const [bPeriod, setBPeriod] = useState<BudgetPeriod>('monthly');
  const [bCategory, setBCategory] = useState('Semua');
  const [bLimit, setBLimit] = useState('');

  // Savings goal form & allocation
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [gName, setGName] = useState('');
  const [gCategory, setGCategory] = useState('Dana darurat');
  const [gTarget, setGTarget] = useState('');
  const [gCurrent, setGCurrent] = useState('');
  const [gDeadline, setGDeadline] = useState(getTodayISO());
  const [allocateGoalId, setAllocateGoalId] = useState<string | null>(null);
  const [allocateAmount, setAllocateAmount] = useState('');
  const [allocateWalletId, setAllocateWalletId] = useState('');

  // Debt & Receivable forms
  const [debtModalOpen, setDebtModalOpen] = useState(false);
  const [dName, setDName] = useState('');
  const [dLender, setDLender] = useState('');
  const [dAmount, setDAmount] = useState('');
  const [dDue, setDDue] = useState(getTodayISO());
  const [payDebtId, setPayDebtId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payWalletId, setPayWalletId] = useState('');

  const [recModalOpen, setRecModalOpen] = useState(false);
  const [rName, setRName] = useState('');
  const [rBorrower, setRBorrower] = useState('');
  const [rAmount, setRAmount] = useState('');
  const [rDue, setRDue] = useState(getTodayISO());
  const [receiveRecId, setReceiveRecId] = useState<string | null>(null);

  // Asset & Investment forms
  const [assetModalOpen, setAssetModalOpen] = useState(false);
  const [aName, setAName] = useState('');
  const [aCategory, setACategory] = useState('Perangkat elektronik');
  const [aValue, setAValue] = useState('');

  const [invModalOpen, setInvModalOpen] = useState(false);
  const [iName, setIName] = useState('');
  const [iCat, setICat] = useState<InvestmentItem['category']>('Emas');
  const [iUnits, setIUnits] = useState('1');
  const [iCapital, setICapital] = useState('');
  const [iCurrent, setICurrent] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<{ label: string; onConfirm: () => void } | null>(null);

  const activeWallets = useMemo(() => db.wallets.filter((w) => !w.isArchived), [db.wallets]);
  const expenseCategories = useMemo(
    () => db.categories.filter((c) => c.domain === 'expense').map((c) => c.name),
    [db.categories]
  );

  const tabs: Array<{ id: TargetSubTab; label: string }> = [
    { id: 'wallets', label: 'Dompet' },
    { id: 'budgets', label: 'Anggaran' },
    { id: 'savings', label: 'Tabungan' },
    { id: 'debts', label: 'Utang & Piutang' },
    { id: 'assets', label: 'Aset & Investasi' },
  ];

  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const limitAmount = Number(bLimit.replace(/[^0-9]/g, ''));
    if (!bName.trim() || !limitAmount) {
      notify('Lengkapi nama dan batas nominal anggaran.', 'error');
      return;
    }
    addBudget({ name: bName.trim(), period: bPeriod, category: bCategory, limitAmount, alertEnabled: true });
    setBName('');
    setBLimit('');
    setBudgetModalOpen(false);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const targetAmount = Number(gTarget.replace(/[^0-9]/g, ''));
    const currentAmount = Number(gCurrent.replace(/[^0-9]/g, '') || '0');
    if (!gName.trim() || !targetAmount) {
      notify('Lengkapi nama target dan nominal target.', 'error');
      return;
    }
    addSavingsGoal({ name: gName.trim(), category: gCategory, targetAmount, currentAmount, deadline: gDeadline });
    setGName('');
    setGTarget('');
    setGCurrent('');
    setGoalModalOpen(false);
  };

  const handleAllocateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(allocateAmount.replace(/[^0-9]/g, ''));
    const wId = allocateWalletId || activeWallets[0]?.id;
    if (!allocateGoalId || !wId || !amt) {
      notify('Pilih dompet dan masukkan nominal alokasi.', 'error');
      return;
    }
    allocateToSavingsGoal(allocateGoalId, wId, amt);
    setAllocateGoalId(null);
    setAllocateAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#123456] dark:text-[#F8FAFF]">
            Target, Dompet & Kekayaan
          </h1>
          <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8] mt-1">
            Kelola dompet, anggaran, target tabungan, utang-piutang, serta aset dan investasi Anda.
          </p>
        </div>
      </div>

      {/* Underline Tabs */}
      <SectionTabs
        items={tabs}
        activeId={activeTab}
        onChange={(id) => onChangeTab(id as TargetSubTab)}
      />

      {/* TAB 1: DOMPET */}
      {activeTab === 'wallets' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8]">
              Saldo dompet dihitung akurat dari saldo awal dan seluruh riwayat transaksi tanpa integrasi perbankan otomatis.
            </p>
            <div className="flex gap-2">
              {activeWallets.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(true)}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  <span>Transfer Antar-Dompet</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setWalletModalOpen(true)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Dompet</span>
              </button>
            </div>
          </div>

          {db.wallets.length === 0 ? (
            <AuroraCard>
              <EmptyState
                icon={<WalletIcon className="w-6 h-6" />}
                title="Belum ada dompet"
                description="Tambahkan dompet seperti Tunai, SeaBank, BRI, DANA, atau GoPay untuk mulai mencatat transaksi."
                actionLabel="Tambah Dompet Pertama"
                onAction={() => setWalletModalOpen(true)}
              />
            </AuroraCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {db.wallets.map((w) => {
                const walletTxCount = db.transactions.filter(
                  (t) => t.walletId === w.id || t.toWalletId === w.id
                ).length;
                return (
                  <AuroraCard key={w.id} className={w.isArchived ? 'opacity-60' : ''}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
                          {w.type} {w.isArchived ? '· Diarsipkan' : ''}
                        </p>
                        <h3 className="text-lg font-bold text-[#123456] dark:text-[#F8FAFF] mt-0.5">
                          {w.name}
                        </h3>
                      </div>
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: w.color }}
                      >
                        <WalletIcon className="w-4 h-4" />
                      </div>
                    </div>

                    <p className="mt-4 text-2xl font-bold font-mono-num text-[#123456] dark:text-[#F8FAFF]">
                      {formatIDR(w.balance)}
                    </p>
                    <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-1">
                      {walletTxCount} transaksi terkait
                    </p>

                    <div className="mt-4 pt-3 border-t border-[#C9D6EF]/60 dark:border-[#34415E] flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedWalletHistory(w)}
                        className="px-3 py-1.5 rounded-lg bg-[#EAF6FF] dark:bg-[#222E49] text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] cursor-pointer"
                      >
                        Riwayat
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReconcileTarget(w);
                          setReconcileAmount(String(w.balance));
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Rekonsiliasi
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchiveWallet(w.id)}
                        className="px-3 py-1.5 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Archive className="w-3 h-3" />
                        {w.isArchived ? 'Aktifkan' : 'Arsipkan'}
                      </button>
                    </div>
                  </AuroraCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ANGGARAN */}
      {activeTab === 'budgets' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8]">
              Pantau batas pengeluaran harian, mingguan, bulanan, tahunan, atau per kategori.
            </p>
            <button
              type="button"
              onClick={() => setBudgetModalOpen(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Anggaran</span>
            </button>
          </div>

          {db.budgets.length === 0 ? (
            <AuroraCard>
              <EmptyState
                title="Belum ada batas anggaran"
                description="Buat anggaran per kategori untuk menerima evaluasi progres pengeluaran secara otomatis."
                actionLabel="Buat Anggaran"
                onAction={() => setBudgetModalOpen(true)}
              />
            </AuroraCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {db.budgets.map((b) => {
                const usage = getBudgetUsage(b, db.transactions, todayISO);
                const pct = Math.min(100, Math.round(usage.ratio));
                const periodLabel =
                  b.period === 'daily'
                    ? 'Harian'
                    : b.period === 'weekly'
                    ? 'Mingguan'
                    : b.period === 'monthly'
                    ? 'Bulanan'
                    : b.period === 'yearly'
                    ? 'Tahunan'
                    : 'Khusus';
                return (
                  <AuroraCard key={b.id}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                          {periodLabel} · {b.category}
                        </p>
                        <h3 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF] mt-0.5">
                          {b.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            label: `anggaran "${b.name}"`,
                            onConfirm: () => deleteBudget(b.id),
                          })
                        }
                        aria-label="Hapus anggaran"
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-xs font-mono-num">
                        <span>Terpakai: {formatIDR(usage.spent)}</span>
                        <span>Batas: {formatIDR(b.limitAmount)}</span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-[#EAF6FF] dark:bg-[#222E49] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            usage.status === 'exceeded'
                              ? 'bg-rose-500'
                              : usage.status === 'warning'
                              ? 'bg-amber-500'
                              : 'bg-gradient-to-r from-[#6EC6FF] to-[#8B8CF6]'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                        {usage.remaining >= 0
                          ? `Sisa tersedia ${formatIDR(usage.remaining)} (${Math.round(usage.ratio)}% terpakai)`
                          : `Melebihi anggaran sebesar ${formatIDR(Math.abs(usage.remaining))}`}
                      </p>
                    </div>
                  </AuroraCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: TARGET TABUNGAN */}
      {activeTab === 'savings' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8]">
              Alokasi dana tabungan terpisah dari pengeluaran konsumtif.
            </p>
            <button
              type="button"
              onClick={() => setGoalModalOpen(true)}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Target Tabungan</span>
            </button>
          </div>

          {db.savingsGoals.length === 0 ? (
            <AuroraCard>
              <EmptyState
                icon={<PiggyBank className="w-6 h-6" />}
                title="Belum ada target tabungan"
                description="Buat target dana darurat, pendidikan, liburan, atau pembelian terencana."
                actionLabel="Buat Target Pertama"
                onAction={() => setGoalModalOpen(true)}
              />
            </AuroraCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {db.savingsGoals.map((g) => {
                const pct = Math.min(100, Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100));
                const remaining = Math.max(0, g.targetAmount - g.currentAmount);
                const daysLeft = Math.max(
                  1,
                  Math.ceil((new Date(g.deadline).getTime() - new Date(todayISO).getTime()) / (1000 * 60 * 60 * 24))
                );
                const estMonthlyNeeded = Math.round(remaining / Math.max(1, daysLeft / 30));

                return (
                  <AuroraCard key={g.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                          {g.category} · Batas {formatDateID(g.deadline)}
                        </p>
                        <h3 className="text-lg font-bold text-[#123456] dark:text-[#F8FAFF] mt-0.5">
                          {g.name}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDelete({
                            label: `target "${g.name}"`,
                            onConfirm: () => deleteSavingsGoal(g.id),
                          })
                        }
                        aria-label="Hapus target"
                        className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4 space-y-2">
                      <div className="flex justify-between text-xs font-mono-num">
                        <span className="font-bold text-[#3A6FD8] dark:text-[#6EC6FF]">
                          {formatIDR(g.currentAmount)}
                        </span>
                        <span className="text-[#4D7399] dark:text-[#B6C5E8]">
                          Target {formatIDR(g.targetAmount)} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-3 rounded-full bg-[#EAF6FF] dark:bg-[#222E49] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#3A6FD8] via-[#6EC6FF] to-[#8B8CF6]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                        {remaining === 0
                          ? 'Target tabungan telah tercapai.'
                          : `Kurang ${formatIDR(remaining)} · Perkiraan butuh ${formatIDR(estMonthlyNeeded)}/bulan`}
                      </p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#C9D6EF]/60 dark:border-[#34415E] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8]">
                        {g.contributions.length} riwayat setoran
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAllocateGoalId(g.id);
                          setAllocateWalletId(activeWallets[0]?.id || '');
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold cursor-pointer"
                      >
                        Tambah Dana
                      </button>
                    </div>
                  </AuroraCard>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: UTANG & PIUTANG */}
      {activeTab === 'debts' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AuroraCard>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF]">Utang & Cicilan</h2>
                <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">Kewajiban yang perlu dilunasi</p>
              </div>
              <button
                type="button"
                onClick={() => setDebtModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat Utang
              </button>
            </div>
            {db.debts.length === 0 ? (
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] py-4">Tidak ada catatan utang.</p>
            ) : (
              <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
                {db.debts.map((d) => (
                  <div
                    key={d.id}
                    className="py-3.5 first:pt-0 last:pb-0 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">{d.name}</p>
                        <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                          Pemberi: {d.lender} · Jatuh tempo {formatDateID(d.dueDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteDebt(d.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono-num">
                        Sisa: <strong>{formatIDR(d.remainingAmount)}</strong> / {formatIDR(d.totalAmount)}
                      </span>
                      {d.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setPayDebtId(d.id);
                            setPayWalletId(activeWallets[0]?.id || '');
                          }}
                          className="px-3 py-1 rounded-lg bg-[#EAF6FF] dark:bg-[#222E49] text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] cursor-pointer"
                        >
                          Bayar
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Lunas
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AuroraCard>

          <AuroraCard>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF]">Piutang</h2>
                <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">Dana yang dipinjamkan ke pihak lain</p>
              </div>
              <button
                type="button"
                onClick={() => setRecModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#8B8CF6] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat Piutang
              </button>
            </div>
            {db.receivables.length === 0 ? (
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] py-4">Tidak ada catatan piutang.</p>
            ) : (
              <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
                {db.receivables.map((r) => (
                  <div
                    key={r.id}
                    className="py-3.5 first:pt-0 last:pb-0 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">{r.name}</p>
                        <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                          Peminjam: {r.borrower} · Jatuh tempo {formatDateID(r.dueDate)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteReceivable(r.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono-num">
                        Sisa: <strong>{formatIDR(r.remainingAmount)}</strong> / {formatIDR(r.totalAmount)}
                      </span>
                      {r.status === 'active' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setReceiveRecId(r.id);
                            setPayWalletId(activeWallets[0]?.id || '');
                          }}
                          className="px-3 py-1 rounded-lg bg-[#EAF6FF] dark:bg-[#222E49] text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] cursor-pointer"
                        >
                          Terima Pelunasan
                        </button>
                      ) : (
                        <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          Selesai
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AuroraCard>
        </div>
      )}

      {/* TAB 5: ASET & INVESTASI */}
      {activeTab === 'assets' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <AuroraCard>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#3A6FD8] dark:text-[#6EC6FF]" />
                <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF]">Daftar Aset</h2>
              </div>
              <button
                type="button"
                onClick={() => setAssetModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Aset
              </button>
            </div>
            {db.assets.length === 0 ? (
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] py-4">Belum ada aset non-kas tercatat.</p>
            ) : (
              <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
                {db.assets.map((a) => (
                  <div
                    key={a.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">{a.name}</p>
                      <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                        {a.category} · {formatDateID(a.acquisitionDate)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold font-mono-num">{formatIDR(a.estimatedValue)}</span>
                      <button
                        type="button"
                        onClick={() => deleteAsset(a.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </AuroraCard>

          <AuroraCard>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#8B8CF6]" />
                <div>
                  <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF]">Investasi (Pencatatan Manual)</h2>
                  <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8]">Hanya dicatat & dipantau tanpa eksekusi otomatis</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInvModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-[#8B8CF6] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat Investasi
              </button>
            </div>
            {db.investments.length === 0 ? (
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] py-4">Belum ada catatan portofolio investasi.</p>
            ) : (
              <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
                {db.investments.map((inv) => {
                  const diff = inv.currentValue - inv.investedCapital;
                  const diffPct = inv.investedCapital > 0 ? Math.round((diff / inv.investedCapital) * 1000) / 10 : 0;
                  return (
                    <div
                      key={inv.id}
                      className="py-3.5 first:pt-0 last:pb-0 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">{inv.name}</p>
                          <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                            {inv.category} · {inv.units} unit
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteInvestment(inv.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono-num">
                        <span>Modal: {formatIDR(inv.investedCapital)}</span>
                        <span className="font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                          Nilai: {formatIDR(inv.currentValue)} ({diff >= 0 ? '+' : ''}
                          {diffPct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </AuroraCard>
        </div>
      )}

      {/* Modals */}
      <WalletQuickModal open={walletModalOpen} onClose={() => setWalletModalOpen(false)} />
      <TransactionModal
        open={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        initialType="transfer"
      />

      {/* Riwayat Dompet */}
      <ModalSheet
        open={Boolean(selectedWalletHistory)}
        onClose={() => setSelectedWalletHistory(null)}
        title={`Riwayat Dompet · ${selectedWalletHistory?.name || ''}`}
      >
        <div className="space-y-3">
          {selectedWalletHistory &&
            db.transactions
              .filter((t) => t.walletId === selectedWalletHistory.id || t.toWalletId === selectedWalletHistory.id)
              .map((tx) => (
                <div
                  key={tx.id}
                  className="py-2.5 border-b border-[#C9D6EF]/60 dark:border-[#34415E] flex justify-between text-xs"
                >
                  <div>
                    <p className="font-semibold">{tx.description}</p>
                    <p className="text-[#4D7399] dark:text-[#B6C5E8]">
                      {formatDateID(tx.date)} · <span className="font-mono-num">{tx.time}</span> · {tx.category}
                    </p>
                  </div>
                  <span className="font-mono-num font-bold">{formatIDR(tx.amount)}</span>
                </div>
              ))}
        </div>
      </ModalSheet>

      {/* Rekonsiliasi Saldo */}
      <ModalSheet
        open={Boolean(reconcileTarget)}
        onClose={() => setReconcileTarget(null)}
        title="Rekonsiliasi Saldo Dompet"
        subtitle="Sesuaikan saldo aplikasi dengan saldo aktual yang Anda pegang."
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reconcileTarget) return;
            const val = Number(reconcileAmount.replace(/[^0-9]/g, '') || '0');
            reconcileWalletBalance(reconcileTarget.id, val);
            setReconcileTarget(null);
          }}
          className="space-y-4"
        >
          <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
            Saldo tercatat saat ini: <strong className="font-mono-num">{formatIDR(reconcileTarget?.balance || 0)}</strong>
          </p>
          <input
            type="text"
            inputMode="numeric"
            value={reconcileAmount}
            onChange={(e) => setReconcileAmount(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Masukkan saldo aktual (Rp)"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
          />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Sesuaikan Saldo
          </button>
        </form>
      </ModalSheet>

      {/* Modal Tambah Anggaran */}
      <ModalSheet open={budgetModalOpen} onClose={() => setBudgetModalOpen(false)} title="Buat Anggaran Baru" maxWidth="sm">
        <form onSubmit={handleSaveBudget} className="space-y-4">
          <input
            type="text"
            required
            value={bName}
            onChange={(e) => setBName(e.target.value)}
            placeholder="Nama anggaran (mis: Makanan Bulanan)"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={bPeriod}
              onChange={(e) => setBPeriod(e.target.value as BudgetPeriod)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
            >
              <option value="daily">Harian</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
              <option value="custom">Khusus</option>
            </select>
            <select
              value={bCategory}
              onChange={(e) => setBCategory(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
            >
              <option value="Semua">Semua Pengeluaran</option>
              {expenseCategories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            inputMode="numeric"
            required
            value={bLimit}
            onChange={(e) => setBLimit(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Batas nominal (Rp)"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
          />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Simpan Anggaran
          </button>
        </form>
      </ModalSheet>

      {/* Modal Target Tabungan */}
      <ModalSheet open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title="Buat Target Tabungan" maxWidth="sm">
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <input
            type="text"
            required
            value={gName}
            onChange={(e) => setGName(e.target.value)}
            placeholder="Nama target (mis: Dana Darurat)"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
          <select
            value={gCategory}
            onChange={(e) => setGCategory(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          >
            {[
              'Dana darurat',
              'Pendidikan',
              'Masa depan',
              'Keluarga',
              'Bisnis',
              'Perangkat teknologi',
              'Liburan',
              'Tujuan pribadi',
              'Tabungan jangka pendek',
              'Tabungan jangka panjang',
            ].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              inputMode="numeric"
              required
              value={gTarget}
              onChange={(e) => setGTarget(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Nominal target (Rp)"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
            />
            <input
              type="text"
              inputMode="numeric"
              value={gCurrent}
              onChange={(e) => setGCurrent(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="Saldo awal (opsional)"
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">Batas Waktu</label>
            <input
              type="date"
              required
              value={gDeadline}
              onChange={(e) => setGDeadline(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
            />
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Simpan Target Tabungan
          </button>
        </form>
      </ModalSheet>

      {/* Modal Alokasi Dana Tabungan */}
      <ModalSheet open={Boolean(allocateGoalId)} onClose={() => setAllocateGoalId(null)} title="Alokasi Dana ke Tabungan" maxWidth="sm">
        <form onSubmit={handleAllocateGoal} className="space-y-4">
          <select
            value={allocateWalletId}
            onChange={(e) => setAllocateWalletId(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          >
            {activeWallets.map((w) => (
              <option key={w.id} value={w.id}>{w.name} ({formatIDR(w.balance)})</option>
            ))}
          </select>
          <input
            type="text"
            inputMode="numeric"
            required
            value={allocateAmount}
            onChange={(e) => setAllocateAmount(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Nominal alokasi (Rp)"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
          />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Alokasikan Dana
          </button>
        </form>
      </ModalSheet>

      {/* Modal Catat Utang */}
      <ModalSheet open={debtModalOpen} onClose={() => setDebtModalOpen(false)} title="Catat Utang / Cicilan" maxWidth="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(dAmount.replace(/[^0-9]/g, ''));
            if (!dName.trim() || !amt) return;
            addDebt({
              name: dName.trim(),
              category: 'Cicilan',
              lender: dLender.trim() || 'Pribadi',
              totalAmount: amt,
              remainingAmount: amt,
              dueDate: dDue,
            });
            setDName('');
            setDLender('');
            setDAmount('');
            setDebtModalOpen(false);
          }}
          className="space-y-3"
        >
          <input type="text" required value={dName} onChange={(e) => setDName(e.target.value)} placeholder="Nama utang/cicilan" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <input type="text" value={dLender} onChange={(e) => setDLender(e.target.value)} placeholder="Pemberi pinjaman" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <input type="text" inputMode="numeric" required value={dAmount} onChange={(e) => setDAmount(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Total nominal (Rp)" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          <input type="date" value={dDue} onChange={(e) => setDDue(e.target.value)} className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer">Simpan</button>
        </form>
      </ModalSheet>

      {/* Modal Bayar Utang / Terima Piutang */}
      <ModalSheet
        open={Boolean(payDebtId || receiveRecId)}
        onClose={() => {
          setPayDebtId(null);
          setReceiveRecId(null);
        }}
        title={payDebtId ? 'Pembayaran Utang' : 'Pengembalian Piutang'}
        maxWidth="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(payAmount.replace(/[^0-9]/g, ''));
            const wId = payWalletId || activeWallets[0]?.id;
            if (!amt || !wId) return;
            if (payDebtId) payDebt(payDebtId, wId, amt);
            if (receiveRecId) receiveReceivableReturn(receiveRecId, wId, amt);
            setPayDebtId(null);
            setReceiveRecId(null);
            setPayAmount('');
          }}
          className="space-y-4"
        >
          <select value={payWalletId} onChange={(e) => setPayWalletId(e.target.value)} className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm">
            {activeWallets.map((w) => (
              <option key={w.id} value={w.id}>{w.name} ({formatIDR(w.balance)})</option>
            ))}
          </select>
          <input type="text" inputMode="numeric" required value={payAmount} onChange={(e) => setPayAmount(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Nominal (Rp)" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer">Proses</button>
        </form>
      </ModalSheet>

      {/* Modal Catat Piutang */}
      <ModalSheet open={recModalOpen} onClose={() => setRecModalOpen(false)} title="Catat Piutang" maxWidth="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const amt = Number(rAmount.replace(/[^0-9]/g, ''));
            if (!rName.trim() || !amt) return;
            addReceivable({
              name: rName.trim(),
              category: 'Piutang',
              borrower: rBorrower.trim() || 'Rekan',
              totalAmount: amt,
              remainingAmount: amt,
              dueDate: rDue,
            });
            setRName('');
            setRBorrower('');
            setRAmount('');
            setRecModalOpen(false);
          }}
          className="space-y-3"
        >
          <input type="text" required value={rName} onChange={(e) => setRName(e.target.value)} placeholder="Keterangan piutang" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <input type="text" value={rBorrower} onChange={(e) => setRBorrower(e.target.value)} placeholder="Nama peminjam" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <input type="text" inputMode="numeric" required value={rAmount} onChange={(e) => setRAmount(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Nominal (Rp)" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          <input type="date" value={rDue} onChange={(e) => setRDue(e.target.value)} className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#8B8CF6] text-white text-sm font-semibold cursor-pointer">Simpan</button>
        </form>
      </ModalSheet>

      {/* Modal Tambah Aset */}
      <ModalSheet open={assetModalOpen} onClose={() => setAssetModalOpen(false)} title="Tambah Aset" maxWidth="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const val = Number(aValue.replace(/[^0-9]/g, ''));
            if (!aName.trim() || !val) return;
            addAsset({ name: aName.trim(), category: aCategory, estimatedValue: val, acquisitionDate: todayISO });
            setAName('');
            setAValue('');
            setAssetModalOpen(false);
          }}
          className="space-y-3"
        >
          <input type="text" required value={aName} onChange={(e) => setAName(e.target.value)} placeholder="Nama aset" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <select value={aCategory} onChange={(e) => setACategory(e.target.value)} className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm">
            {['Uang tunai', 'Rekening bank', 'Dompet digital', 'Kendaraan', 'Perangkat elektronik', 'Aset usaha', 'Aset lainnya'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input type="text" inputMode="numeric" required value={aValue} onChange={(e) => setAValue(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Estimasi nilai (Rp)" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer">Simpan Aset</button>
        </form>
      </ModalSheet>

      {/* Modal Tambah Investasi Manual */}
      <ModalSheet open={invModalOpen} onClose={() => setInvModalOpen(false)} title="Catat Investasi Manual" maxWidth="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const cap = Number(iCapital.replace(/[^0-9]/g, ''));
            const cur = Number(iCurrent.replace(/[^0-9]/g, '') || String(cap));
            if (!iName.trim() || !cap) return;
            addInvestment({
              name: iName.trim(),
              category: iCat,
              units: Number(iUnits) || 1,
              investedCapital: cap,
              currentValue: cur,
            });
            setIName('');
            setICapital('');
            setICurrent('');
            setInvModalOpen(false);
          }}
          className="space-y-3"
        >
          <input type="text" required value={iName} onChange={(e) => setIName(e.target.value)} placeholder="Nama instrumen investasi" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={iCat} onChange={(e) => setICat(e.target.value as InvestmentItem['category'])} className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm">
              {['Emas', 'Deposito', 'Reksa dana', 'Saham', 'Obligasi', 'Aset investasi lainnya'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input type="number" step="0.01" value={iUnits} onChange={(e) => setIUnits(e.target.value)} placeholder="Jumlah unit" className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          </div>
          <input type="text" inputMode="numeric" required value={iCapital} onChange={(e) => setICapital(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Modal awal (Rp)" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          <input type="text" inputMode="numeric" value={iCurrent} onChange={(e) => setICurrent(e.target.value.replace(/[^0-9]/g, ''))} placeholder="Nilai saat ini (Rp)" className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num" />
          <button type="submit" className="w-full min-h-[44px] rounded-xl bg-[#8B8CF6] text-white text-sm font-semibold cursor-pointer">Simpan Catatan Investasi</button>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title="Konfirmasi Penghapusan"
        message={`Apakah Anda yakin ingin menghapus ${confirmDelete?.label || 'item ini'}?`}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          confirmDelete?.onConfirm();
          setConfirmDelete(null);
        }}
      />
    </div>
  );
};
