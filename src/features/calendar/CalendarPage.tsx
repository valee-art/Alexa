import React, { useMemo, useState } from 'react';
import { Bell, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { AuroraCard, ModalSheet } from '../../components/ui/Primitives';
import { useFinance } from '../../contexts/FinanceContext';
import { RecurrenceFrequency, ReminderItem } from '../../types/finance';
import { formatDateID, formatIDR, getTimePeriodLabel, getTodayISO } from '../../utils/formatters';

interface CalendarEvent {
  id: string;
  date: string;
  time?: string;
  title: string;
  kind: string;
  amount: number;
  completed?: boolean;
}

export const CalendarPage: React.FC = () => {
  const { db, todayISO, addReminder, toggleReminderCompleted, deleteReminder, notify } = useFinance();
  const [selectedMonth, setSelectedMonth] = useState(todayISO.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(todayISO);

  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<ReminderItem['type']>('tagihan');
  const [amountStr, setAmountStr] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [recurrence, setRecurrence] = useState<RecurrenceFrequency>('monthly');

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    const push = (date: string, ev: CalendarEvent) => {
      const list = map.get(date) || [];
      list.push(ev);
      map.set(date, list);
    };

    for (const tx of db.transactions) {
      push(tx.date, {
        id: tx.id,
        date: tx.date,
        time: tx.time,
        title: tx.description,
        kind: tx.recurrence !== 'none' ? 'Berulang' : tx.type === 'income' ? 'Pemasukan' : 'Transaksi',
        amount: tx.amount,
      });
    }

    for (const r of db.reminders) {
      push(r.dueDate, {
        id: r.id,
        date: r.dueDate,
        title: r.title,
        kind: r.type,
        amount: r.amount,
        completed: r.isCompleted,
      });
    }

    for (const d of db.debts) {
      if (d.status === 'active') {
        push(d.dueDate, {
          id: d.id,
          date: d.dueDate,
          title: `Jatuh Tempo: ${d.name}`,
          kind: 'utang',
          amount: d.remainingAmount,
        });
      }
    }

    for (const g of db.savingsGoals) {
      push(g.deadline, {
        id: g.id,
        date: g.deadline,
        title: `Batas Target: ${g.name}`,
        kind: 'tabungan',
        amount: g.targetAmount,
      });
    }

    return map;
  }, [db.transactions, db.reminders, db.debts, db.savingsGoals]);

  const calendarMeta = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    return {
      daysInMonth: new Date(y, m, 0).getDate(),
      firstWeekday: new Date(y, m - 1, 1).getDay(),
    };
  }, [selectedMonth]);

  const selectedDayEvents = useMemo(
    () =>
      [...(eventsByDate.get(selectedDate) || [])].sort((a, b) =>
        (b.time || '00:00').localeCompare(a.time || '00:00')
      ),
    [eventsByDate, selectedDate]
  );

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amountStr.replace(/[^0-9]/g, '') || '0');
    if (!title.trim()) {
      notify('Masukkan judul pengingat.', 'error');
      return;
    }
    addReminder({
      title: title.trim(),
      type,
      amount: amt,
      dueDate,
      recurrence,
      isCompleted: false,
    });
    setTitle('');
    setAmountStr('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <AuroraCard className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-lg font-bold text-[#123456] dark:text-[#F8FAFF]">
                Kalender Finansial
              </h2>
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                Memuat transaksi, jadwal pemasukan, tagihan, cicilan, jatuh tempo utang, dan target tabungan.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs font-semibold"
              />
              <button
                type="button"
                onClick={() => {
                  setDueDate(selectedDate);
                  setModalOpen(true);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Pengingat
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-2">
            {['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: calendarMeta.firstWeekday }).map((_, i) => (
              <div key={`e-${i}`} />
            ))}
            {Array.from({ length: calendarMeta.daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = `${selectedMonth}-${String(day).padStart(2, '0')}`;
              const evs = eventsByDate.get(iso) || [];
              const isSelected = selectedDate === iso;
              const isToday = iso === todayISO;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDate(iso)}
                  className={`min-h-[58px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#3A6FD8] border-[#3A6FD8] text-white dark:bg-[#6EC6FF] dark:border-[#6EC6FF] dark:text-[#101629]'
                      : isToday
                      ? 'bg-[#EAF6FF] dark:bg-[#222E49] border-[#6EC6FF]'
                      : 'border-[#C9D6EF]/60 dark:border-[#34415E] hover:bg-[#EAF6FF]/50 dark:hover:bg-[#222E49]/50'
                  }`}
                >
                  <span className="text-xs font-bold font-mono-num">{day}</span>
                  {evs.length > 0 && (
                    <span
                      className={`text-[10px] font-mono-num truncate ${
                        isSelected ? 'opacity-90' : 'text-[#3A6FD8] dark:text-[#6EC6FF] font-semibold'
                      }`}
                    >
                      {evs.length} agenda
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </AuroraCard>

        <AuroraCard className="lg:col-span-4 space-y-4">
          <div>
            <p className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
              Agenda Tanggal
            </p>
            <h3 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF] mt-0.5">
              {formatDateID(selectedDate, 'long')}
            </h3>
          </div>

          {selectedDayEvents.length === 0 ? (
            <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] py-4">
              Tidak ada transaksi atau jatuh tempo pada tanggal ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {selectedDayEvents.map((ev) => (
                <div
                  key={`${ev.id}-${ev.kind}`}
                  className="p-3 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{ev.title}</p>
                    <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8] capitalize">
                      {ev.time ? (
                        <span className="font-mono-num">
                          Pukul {ev.time} ({getTimePeriodLabel(ev.time)})
                        </span>
                      ) : null}
                      {ev.time ? ' · ' : ''}
                      {ev.kind}
                    </p>
                  </div>
                  <span className="text-xs font-mono-num font-bold shrink-0">
                    {formatIDR(ev.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-4 border-t border-[#C9D6EF]/60 dark:border-[#34415E]">
            <h4 className="text-xs font-bold text-[#123456] dark:text-[#F8FAFF] mb-2.5 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#8B8CF6]" />
              Daftar Pengingat Terkonfigurasi
            </h4>
            {db.reminders.length === 0 ? (
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">Belum ada pengingat.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {db.reminders.map((r) => (
                  <div
                    key={r.id}
                    className={`p-2.5 rounded-xl border border-[#C9D6EF]/80 dark:border-[#34415E] flex items-center justify-between gap-2 ${
                      r.isCompleted ? 'opacity-55' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold truncate">{r.title}</p>
                      <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8] font-mono-num">
                        {formatDateID(r.dueDate)} · {formatIDR(r.amount)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleReminderCompleted(r.id)}
                        aria-label="Selesaikan pengingat"
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteReminder(r.id)}
                        aria-label="Hapus pengingat"
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </AuroraCard>
      </div>

      <ModalSheet open={modalOpen} onClose={() => setModalOpen(false)} title="Tambah Pengingat Finansial" maxWidth="sm">
        <form onSubmit={handleSaveReminder} className="space-y-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul tagihan / jadwal"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as ReminderItem['type'])}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
            >
              <option value="tagihan">Tagihan</option>
              <option value="cicilan">Cicilan</option>
              <option value="utang">Jatuh Tempo Utang</option>
              <option value="tabungan">Setoran Tabungan</option>
              <option value="pemasukan">Jadwal Pemasukan</option>
              <option value="berulang">Pengeluaran Berulang</option>
            </select>
            <select
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as RecurrenceFrequency)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
            >
              <option value="none">Sekali saja</option>
              <option value="weekly">Mingguan</option>
              <option value="monthly">Bulanan</option>
              <option value="yearly">Tahunan</option>
            </select>
          </div>
          <input
            type="text"
            inputMode="numeric"
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value.replace(/[^0-9]/g, ''))}
            placeholder="Nominal (Rp)"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
          />
          <input
            type="date"
            required
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Simpan Pengingat
          </button>
        </form>
      </ModalSheet>
    </div>
  );
};
