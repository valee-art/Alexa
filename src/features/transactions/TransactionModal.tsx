import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { ModalSheet } from '../../components/ui/Primitives';
import { DECISION_REASONS, TRANSACTION_TYPE_LABELS } from '../../constants/categories';
import { useFinance } from '../../contexts/FinanceContext';
import { useRegionTime } from '../../hooks/useRegionTime';
import {
  CategoryDomain,
  DecisionReason,
  RecurrenceFrequency,
  Transaction,
  TransactionType,
} from '../../types/finance';
import { getCurrentTimeHHMM, getTodayISO } from '../../utils/formatters';

interface TransactionModalProps {
  open: boolean;
  onClose: () => void;
  initialType?: TransactionType;
  editingTransaction?: Transaction | null;
  onNeedWallet?: () => void;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  onClose,
  initialType = 'expense',
  editingTransaction = null,
  onNeedWallet,
}) => {
  const { db, addTransaction, updateTransaction, addCustomCategory, addSubcategory, notify } = useFinance();
  const { zoneAbbr } = useRegionTime(0);
  const activeWallets = useMemo(() => db.wallets.filter((w) => !w.isArchived), [db.wallets]);

  const [type, setType] = useState<TransactionType>(initialType);
  const [amountStr, setAmountStr] = useState('');
  const [category, setCategory] = useState('');
  const [subcategory, setSubcategory] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [time, setTime] = useState(getCurrentTimeHHMM());
  const [walletId, setWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [savingsGoalId, setSavingsGoalId] = useState('');
  const [debtId, setDebtId] = useState('');
  const [receivableId, setReceivableId] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState('');
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>('none');
  const [isReminderActive, setIsReminderActive] = useState(false);
  const [decisionReason, setDecisionReason] = useState<DecisionReason | ''>('');
  const [decisionReflection, setDecisionReflection] = useState('');

  // Inline custom category/subcategory creator
  const [showCustomCatForm, setShowCustomCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newSubName, setNewSubName] = useState('');

  const domainForType: CategoryDomain = useMemo(() => {
    if (type === 'income') return 'income';
    if (type === 'savings_allocation') return 'savings';
    if (type === 'debt_payment' || type === 'receivable_return') return 'debt_receivable';
    return 'expense';
  }, [type]);

  const availableCategories = useMemo(
    () => db.categories.filter((c) => c.domain === domainForType),
    [db.categories, domainForType]
  );

  const selectedCategoryObj = useMemo(
    () => availableCategories.find((c) => c.name === category) || availableCategories[0],
    [availableCategories, category]
  );

  useEffect(() => {
    if (!open) return;
    if (editingTransaction) {
      setType(editingTransaction.type);
      setAmountStr(String(editingTransaction.amount));
      setCategory(editingTransaction.category);
      setSubcategory(editingTransaction.subcategory);
      setDate(editingTransaction.date);
      setTime(editingTransaction.time);
      setWalletId(editingTransaction.walletId);
      setToWalletId(editingTransaction.toWalletId || '');
      setSavingsGoalId(editingTransaction.savingsGoalId || '');
      setDebtId(editingTransaction.debtId || '');
      setReceivableId(editingTransaction.receivableId || '');
      setDescription(editingTransaction.description);
      setNotes(editingTransaction.notes || '');
      setAttachmentName(editingTransaction.attachmentName || '');
      setAttachmentDataUrl(editingTransaction.attachmentDataUrl || '');
      setRecurrence(editingTransaction.recurrence);
      setIsReminderActive(Boolean(editingTransaction.isReminderActive));
      setDecisionReason(editingTransaction.decisionReason || '');
      setDecisionReflection(editingTransaction.decisionReflection || '');
    } else {
      setType(initialType);
      setAmountStr('');
      setDate(getTodayISO());
      setTime(getCurrentTimeHHMM());
      setWalletId(activeWallets[0]?.id || '');
      setToWalletId(activeWallets[1]?.id || activeWallets[0]?.id || '');
      setSavingsGoalId(db.savingsGoals[0]?.id || '');
      setDebtId(db.debts.find((d) => d.status === 'active')?.id || '');
      setReceivableId(db.receivables.find((r) => r.status === 'active')?.id || '');
      setDescription('');
      setNotes('');
      setAttachmentName('');
      setAttachmentDataUrl('');
      setRecurrence('none');
      setIsReminderActive(false);
      setDecisionReason(initialType === 'expense' ? 'Kebutuhan' : '');
      setDecisionReflection('');
    }
  }, [open, editingTransaction, initialType, activeWallets, db.savingsGoals, db.debts, db.receivables]);

  useEffect(() => {
    if (type === 'transfer') {
      setCategory('Transfer');
      setSubcategory('Transfer Antar-Dompet');
      return;
    }
    if (availableCategories.length > 0 && !availableCategories.some((c) => c.name === category)) {
      const first = availableCategories[0];
      setCategory(first.name);
      setSubcategory(first.subcategories[0] || 'Umum');
    }
  }, [type, availableCategories, category]);

  useEffect(() => {
    if (type === 'transfer') return;
    if (selectedCategoryObj && !selectedCategoryObj.subcategories.includes(subcategory)) {
      setSubcategory(selectedCategoryObj.subcategories[0] || 'Umum');
    }
  }, [selectedCategoryObj, subcategory, type]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 300 * 1024) {
      notify('Ukuran lampiran maksimal 300 KB untuk penyimpanan lokal.', 'error');
      return;
    }
    setAttachmentName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachmentDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateCustomCategory = () => {
    if (!newCatName.trim()) {
      notify('Masukkan nama kategori terlebih dahulu.', 'error');
      return;
    }
    const subs = newSubName.trim() ? [newSubName.trim()] : ['Umum'];
    addCustomCategory(domainForType, newCatName.trim(), subs);
    setCategory(newCatName.trim());
    setSubcategory(subs[0]);
    setNewCatName('');
    setNewSubName('');
    setShowCustomCatForm(false);
  };

  const handleAddQuickSubcategory = () => {
    if (!selectedCategoryObj || !newSubName.trim()) return;
    addSubcategory(selectedCategoryObj.id, newSubName.trim());
    setSubcategory(newSubName.trim());
    setNewSubName('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountStr.replace(/[^0-9]/g, ''));
    if (!numericAmount || numericAmount <= 0) {
      notify('Nominal transaksi harus lebih dari Rp0.', 'error');
      return;
    }
    if (!walletId) {
      notify('Silakan buat atau pilih dompet terlebih dahulu.', 'error');
      return;
    }
    if (type === 'transfer' && (!toWalletId || toWalletId === walletId)) {
      notify('Pilih dompet tujuan yang berbeda untuk transfer antar-dompet.', 'error');
      return;
    }

    const payload = {
      type,
      amount: numericAmount,
      category: type === 'transfer' ? 'Transfer' : category || 'Lainnya',
      subcategory: type === 'transfer' ? 'Transfer Antar-Dompet' : subcategory || 'Umum',
      date,
      time,
      walletId,
      toWalletId: type === 'transfer' ? toWalletId : undefined,
      savingsGoalId: type === 'savings_allocation' ? savingsGoalId || undefined : undefined,
      debtId: type === 'debt_payment' ? debtId || undefined : undefined,
      receivableId: type === 'receivable_return' ? receivableId || undefined : undefined,
      description:
        description.trim() ||
        `${TRANSACTION_TYPE_LABELS[type]} · ${type === 'transfer' ? 'Antar-Dompet' : subcategory || category}`,
      notes: notes.trim() || undefined,
      attachmentName: attachmentName || undefined,
      attachmentDataUrl: attachmentDataUrl || undefined,
      recurrence,
      isReminderActive,
      decisionReason: decisionReason || undefined,
      decisionReflection: decisionReflection.trim() || undefined,
    };

    if (editingTransaction) {
      updateTransaction(editingTransaction.id, payload);
    } else {
      addTransaction(payload);
    }
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title={editingTransaction ? 'Edit Transaksi' : 'Catat Transaksi Baru'}
      subtitle="Setiap perubahan langsung memperbarui saldo dompet secara konsisten."
      maxWidth="lg"
    >
      {activeWallets.length === 0 ? (
        <div className="py-6 text-center space-y-4">
          <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8]">
            Anda belum memiliki dompet aktif. Buat minimal satu dompet (misalnya Tunai, SeaBank, BRI, atau DANA) untuk mencatat transaksi.
          </p>
          {onNeedWallet && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onNeedWallet();
              }}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#3A6FD8] text-white dark:bg-[#6EC6FF] dark:text-[#101629] text-sm font-semibold cursor-pointer"
            >
              Buat Dompet Pertama
            </button>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Jenis Transaksi */}
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-2">
              Jenis Transaksi
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {(Object.keys(TRANSACTION_TYPE_LABELS) as TransactionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap truncate cursor-pointer ${
                    type === t
                      ? 'bg-[#3A6FD8] border-[#3A6FD8] text-white dark:bg-[#6EC6FF] dark:border-[#6EC6FF] dark:text-[#101629]'
                      : 'border-[#C9D6EF] dark:border-[#34415E] text-[#1A446B] dark:text-[#F1F5FF] hover:bg-[#EAF6FF] dark:hover:bg-[#222E49]'
                  }`}
                >
                  {TRANSACTION_TYPE_LABELS[t]}
                </button>
              ))}
            </div>
          </div>

          {/* Nominal & Dompet */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Nominal (IDR)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
                  Rp
                </span>
                <input
                  id="tx-amount"
                  type="text"
                  inputMode="numeric"
                  required
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="Contoh: 150000"
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num font-semibold text-[#123456] dark:text-[#F8FAFF] focus:outline-none focus:ring-2 focus:ring-[#6EC6FF]"
                />
              </div>
              {amountStr && (
                <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8] mt-1 font-mono-num">
                  Terformat: Rp{Number(amountStr).toLocaleString('id-ID')}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="tx-wallet" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                {type === 'transfer' ? 'Dari Dompet' : 'Dompet'}
              </label>
              <select
                id="tx-wallet"
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF] focus:outline-none focus:ring-2 focus:ring-[#6EC6FF]"
              >
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} (Rp{w.balance.toLocaleString('id-ID')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dompet Tujuan / Target / Utang / Piutang */}
          {type === 'transfer' && (
            <div>
              <label htmlFor="tx-to-wallet" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Ke Dompet Tujuan
              </label>
              <select
                id="tx-to-wallet"
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              >
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8] mt-1">
                Transfer antar-dompet tidak dihitung sebagai pemasukan atau pengeluaran baru.
              </p>
            </div>
          )}

          {type === 'savings_allocation' && (
            <div>
              <label htmlFor="tx-goal" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Target Tabungan (Opsional)
              </label>
              <select
                id="tx-goal"
                value={savingsGoalId}
                onChange={(e) => setSavingsGoalId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              >
                <option value="">Alokasi Tabungan Umum</option>
                {db.savingsGoals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({Math.round((g.currentAmount / Math.max(1, g.targetAmount)) * 100)}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          {type === 'debt_payment' && db.debts.length > 0 && (
            <div>
              <label htmlFor="tx-debt" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Pilih Utang / Cicilan
              </label>
              <select
                id="tx-debt"
                value={debtId}
                onChange={(e) => setDebtId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              >
                <option value="">Pembayaran Utang Umum</option>
                {db.debts
                  .filter((d) => d.status === 'active')
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (Sisa Rp{d.remainingAmount.toLocaleString('id-ID')})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {type === 'receivable_return' && db.receivables.length > 0 && (
            <div>
              <label htmlFor="tx-rec" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Pilih Piutang
              </label>
              <select
                id="tx-rec"
                value={receivableId}
                onChange={(e) => setReceivableId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              >
                <option value="">Pengembalian Piutang Umum</option>
                {db.receivables
                  .filter((r) => r.status === 'active')
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} (Sisa Rp{r.remainingAmount.toLocaleString('id-ID')})
                    </option>
                  ))}
              </select>
            </div>
          )}

          {/* Kategori & Subkategori */}
          {type !== 'transfer' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="tx-cat" className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
                      Kategori
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowCustomCatForm((v) => !v)}
                      className="text-xs font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Kategori Baru
                    </button>
                  </div>
                  <select
                    id="tx-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
                  >
                    {availableCategories.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tx-subcat" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                    Subkategori
                  </label>
                  <select
                    id="tx-subcat"
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
                  >
                    {(selectedCategoryObj?.subcategories || ['Umum']).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {showCustomCatForm && (
                <div className="p-3.5 rounded-xl bg-[#EAF6FF]/70 dark:bg-[#222E49]/70 border border-[#C9D6EF] dark:border-[#34415E] space-y-2.5">
                  <p className="text-xs font-semibold text-[#123456] dark:text-[#F8FAFF]">
                    Tambah Kategori atau Subkategori Khusus
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      placeholder="Nama kategori baru (opsional)"
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
                    />
                    <input
                      type="text"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      placeholder="Nama subkategori"
                      className="min-h-[40px] px-3 py-1.5 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleCreateCustomCategory}
                      className="px-3 py-1.5 rounded-lg bg-[#3A6FD8] text-white dark:bg-[#6EC6FF] dark:text-[#101629] text-xs font-semibold cursor-pointer"
                    >
                      Simpan Kategori Baru
                    </button>
                    {selectedCategoryObj && newSubName.trim() && (
                      <button
                        type="button"
                        onClick={handleAddQuickSubcategory}
                        className="px-3 py-1.5 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] text-xs font-medium cursor-pointer"
                      >
                        Tambah ke "{selectedCategoryObj.name}"
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tanggal, Waktu, Pengulangan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="tx-date" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Tanggal
              </label>
              <input
                id="tx-date"
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="tx-time" className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
                  Jam Transaksi ({zoneAbbr})
                </label>
                <button
                  type="button"
                  onClick={() => setTime(getCurrentTimeHHMM())}
                  className="text-[11px] font-semibold text-[#3A6FD8] dark:text-[#6EC6FF] hover:underline cursor-pointer"
                >
                  Sekarang
                </button>
              </div>
              <input
                id="tx-time"
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num text-[#123456] dark:text-[#F8FAFF]"
              />
            </div>
            <div>
              <label htmlFor="tx-recur" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Pengulangan
              </label>
              <select
                id="tx-recur"
                value={recurrence}
                onChange={(e) => setRecurrence(e.target.value as RecurrenceFrequency)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
              >
                <option value="none">Sekali saja</option>
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
                <option value="yearly">Tahunan</option>
              </select>
            </div>
          </div>

          {/* Keterangan & Catatan */}
          <div>
            <label htmlFor="tx-desc" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
              Keterangan Singkat
            </label>
            <input
              id="tx-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Contoh: Belanja bahan makanan mingguan"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm text-[#123456] dark:text-[#F8FAFF]"
            />
          </div>

          {/* Decision Journal */}
          <div className="pt-2 border-t border-[#C9D6EF]/60 dark:border-[#34415E] space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                Decision Journal · Alasan Transaksi (Opsional)
              </label>
              <div className="flex flex-wrap gap-2">
                {DECISION_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setDecisionReason(decisionReason === reason ? '' : reason)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      decisionReason === reason
                        ? 'bg-[#8B8CF6] border-[#8B8CF6] text-white'
                        : 'border-[#C9D6EF] dark:border-[#34415E] text-[#1A446B] dark:text-[#F1F5FF] hover:bg-[#EAF6FF] dark:hover:bg-[#222E49]'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="tx-reflection" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                  Refleksi Pribadi
                </label>
                <input
                  id="tx-reflection"
                  type="text"
                  value={decisionReflection}
                  onChange={(e) => setDecisionReflection(e.target.value)}
                  placeholder="Catatan evaluasi keputusan finansial..."
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
                />
              </div>
              <div>
                <label htmlFor="tx-notes" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
                  Catatan Tambahan & Lampiran
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="tx-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Catatan opsional"
                    className="flex-1 min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
                  />
                  <label className="min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-medium hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer flex items-center shrink-0">
                    <span>{attachmentName ? 'Ubah Bukti' : 'Lampiran'}</span>
                    <input type="file" accept="image/*,.pdf" className="hidden" onChange={handleFileChange} />
                  </label>
                </div>
                {attachmentName && (
                  <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8] mt-1 truncate">
                    Terlampir: {attachmentName}
                  </p>
                )}
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#1A446B] dark:text-[#F1F5FF] cursor-pointer">
              <input
                type="checkbox"
                checked={isReminderActive}
                onChange={(e) => setIsReminderActive(e.target.checked)}
                className="w-4 h-4 rounded accent-[#3A6FD8]"
              />
              <span>Aktifkan pengingat transaksi ini di Kalender Finansial</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#C9D6EF]/60 dark:border-[#34415E]">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-sm font-medium text-[#1A446B] dark:text-[#F1F5FF] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 py-2 rounded-xl bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:hover:bg-[#58B6F5] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
            >
              {editingTransaction ? 'Simpan Perubahan' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      )}
    </ModalSheet>
  );
};
