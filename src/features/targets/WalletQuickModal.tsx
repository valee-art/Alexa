import React, { useState } from 'react';
import { ModalSheet } from '../../components/ui/Primitives';
import { WALLET_SUGGESTIONS } from '../../constants/categories';
import { useFinance } from '../../contexts/FinanceContext';
import { Wallet } from '../../types/finance';

export const WalletQuickModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { addWallet, notify } = useFinance();
  const [name, setName] = useState('');
  const [type, setType] = useState<Wallet['type']>('Bank');
  const [initialStr, setInitialStr] = useState('');
  const [color, setColor] = useState('#6EC6FF');
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      notify('Masukkan nama dompet.', 'error');
      return;
    }
    const initialBalance = Number(initialStr.replace(/[^0-9]/g, '') || '0');
    addWallet({
      name: name.trim(),
      type,
      initialBalance,
      color,
      isArchived: false,
      note: note.trim() || undefined,
    });
    setName('');
    setInitialStr('');
    setNote('');
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="Tambah Dompet Baru"
      subtitle="Buat dompet tunai, rekening bank, atau dompet digital Anda."
      maxWidth="sm"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-2">
            Pilihan Cepat
          </span>
          <div className="flex flex-wrap gap-1.5">
            {WALLET_SUGGESTIONS.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => {
                  setName(s.name);
                  setType(s.type);
                  setColor(s.color);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] text-xs font-medium hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer"
              >
                {s.name}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="w-name" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
            Nama Dompet
          </label>
          <input
            id="w-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: SeaBank, BRI, DANA, Tunai"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="w-type" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
              Jenis Dompet
            </label>
            <select
              id="w-type"
              value={type}
              onChange={(e) => setType(e.target.value as Wallet['type'])}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
            >
              <option value="Tunai">Tunai</option>
              <option value="Bank">Bank</option>
              <option value="Dompet Digital">Dompet Digital</option>
              <option value="Pribadi">Dompet Pribadi</option>
              <option value="Bisnis">Dompet Bisnis</option>
              <option value="Lainnya">Lainnya</option>
            </select>
          </div>
          <div>
            <label htmlFor="w-init" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
              Saldo Awal (Rp)
            </label>
            <input
              id="w-init"
              type="text"
              inputMode="numeric"
              value={initialStr}
              onChange={(e) => setInitialStr(e.target.value.replace(/[^0-9]/g, ''))}
              placeholder="0"
              className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
            />
          </div>
        </div>

        <div>
          <label htmlFor="w-note" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1.5">
            Catatan (Opsional)
          </label>
          <input
            id="w-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan kegunaan dompet..."
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-sm font-medium cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 rounded-xl bg-[#3A6FD8] text-white dark:bg-[#6EC6FF] dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Simpan Dompet
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
