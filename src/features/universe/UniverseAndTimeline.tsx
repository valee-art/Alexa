import React, { useMemo, useState } from 'react';
import { DualLineAreaChart } from '../../components/charts/AuroraCharts';
import { AuroraCard } from '../../components/ui/Primitives';
import { simulateSavingsProjection } from '../../calculations/financeEngine';
import { TRANSACTION_TYPE_LABELS } from '../../constants/categories';
import { useFinance } from '../../contexts/FinanceContext';
import { formatDateID, formatIDR, getTimePeriodLabel } from '../../utils/formatters';

export const MoneyUniverseSection: React.FC = () => {
  const { db, netSummary, monthlySummary } = useFinance();
  const [selectedNode, setSelectedNode] = useState<string>('Dompet');

  const topIncomeSources = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of db.transactions) {
      if (tx.type === 'income') map.set(tx.subcategory, (map.get(tx.subcategory) || 0) + tx.amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [db.transactions]);

  const topExpenses = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of db.transactions) {
      if (tx.type === 'expense') map.set(tx.category, (map.get(tx.category) || 0) + tx.amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]).slice(0, 3);
  }, [db.transactions]);

  const nodes = [
    {
      id: 'Pemasukan',
      x: 130,
      y: 120,
      r: 44,
      value: monthlySummary.income,
      color: '#6EC6FF',
      desc: topIncomeSources.length > 0 ? topIncomeSources.map(([k, v]) => `${k}: ${formatIDR(v)}`).join(' · ') : 'Belum ada pemasukan bulan ini',
    },
    {
      id: 'Dompet',
      x: 340,
      y: 190,
      r: 58,
      value: netSummary.totalWalletBalance,
      color: '#3A6FD8',
      desc: `${db.wallets.filter((w) => !w.isArchived).length} dompet aktif sebagai pusat aliran dana.`,
    },
    {
      id: 'Pengeluaran',
      x: 550,
      y: 95,
      r: 44,
      value: monthlySummary.expense,
      color: '#8B8CF6',
      desc: topExpenses.length > 0 ? topExpenses.map(([k, v]) => `${k}: ${formatIDR(v)}`).join(' · ') : 'Belum ada pengeluaran bulan ini',
    },
    {
      id: 'Tabungan',
      x: 560,
      y: 230,
      r: 42,
      value: netSummary.totalSavings,
      color: '#56CFE1',
      desc: `${db.savingsGoals.length} target tabungan aktif.`,
    },
    {
      id: 'Aset',
      x: 140,
      y: 270,
      r: 42,
      value: netSummary.totalAssets + netSummary.totalInvestments,
      color: '#A59BFF',
      desc: `Aset ${formatIDR(netSummary.totalAssets)} + Investasi ${formatIDR(netSummary.totalInvestments)}.`,
    },
    {
      id: 'Target',
      x: 340,
      y: 325,
      r: 38,
      value: db.savingsGoals.reduce((s, g) => s + g.targetAmount, 0),
      color: '#6EC6FF',
      desc: `Total akumulasi nominal target finansial yang sedang dikejar.`,
    },
  ];

  const activeDetail = nodes.find((n) => n.id === selectedNode) || nodes[1];

  return (
    <AuroraCard>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-bold text-[#0F2544] dark:text-[#F8FAFF]">
            Money Universe · Peta Aliran Keuangan
          </h2>
          <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
            Menghubungkan sumber pemasukan, dompet, pengeluaran, tabungan, aset, dan target finansial. Klik planet mana pun untuk inspeksi.
          </p>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-[#EAF6FF] dark:bg-[#222E49] text-xs font-mono-num font-semibold">
          Aset Bersih: {formatIDR(netSummary.netWorth)}
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden bg-[#101629] border border-[#34415E] relative">
        <img
          src="/src/assets/images/aurora_celestial_backdrop_1795850800970.jpg"
          alt="Latar Orbital Money Universe"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
        />
        <svg viewBox="0 0 680 390" className="w-full h-auto relative z-10 select-none">
          {/* Cincin Orbital */}
          <ellipse cx="340" cy="195" rx="235" ry="130" fill="none" stroke="#6EC6FF" strokeOpacity="0.22" strokeDasharray="4 6" />
          <ellipse cx="340" cy="195" rx="150" ry="84" fill="none" stroke="#8B8CF6" strokeOpacity="0.25" />

          {/* Garis Aliran Uang ke/dari Dompet Pusat */}
          {nodes
            .filter((n) => n.id !== 'Dompet')
            .map((n) => (
              <line
                key={`flow-${n.id}`}
                x1={n.id === 'Pemasukan' || n.id === 'Aset' ? n.x : 340}
                y1={n.id === 'Pemasukan' || n.id === 'Aset' ? n.y : 190}
                x2={n.id === 'Pemasukan' || n.id === 'Aset' ? 340 : n.x}
                y2={n.id === 'Pemasukan' || n.id === 'Aset' ? 190 : n.y}
                stroke={n.color}
                strokeOpacity="0.55"
                strokeWidth="2.5"
                strokeDasharray="6 4"
              />
            ))}

          {/* Planet / Node */}
          {nodes.map((node) => {
            const isSelected = selectedNode === node.id;
            return (
              <g
                key={node.id}
                className="cursor-pointer"
                onClick={() => setSelectedNode(node.id)}
              >
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r + (isSelected ? 7 : 4)}
                  fill={node.color}
                  fillOpacity={isSelected ? 0.28 : 0.12}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill="#19233B"
                  stroke={node.color}
                  strokeWidth={isSelected ? 3 : 2}
                />
                <text
                  x={node.x}
                  y={node.y - 4}
                  textAnchor="middle"
                  fill="#F8FAFF"
                  className="text-[11px] font-semibold"
                >
                  {node.id}
                </text>
                <text
                  x={node.x}
                  y={node.y + 13}
                  textAnchor="middle"
                  fill="#6EC6FF"
                  className="text-[10px] font-mono-num font-bold"
                >
                  {node.value >= 1_000_000
                    ? `Rp${(node.value / 1_000_000).toFixed(1)}Jt`
                    : formatIDR(node.value)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 p-4 rounded-xl bg-[#EAF6FF]/60 dark:bg-[#222E49]/70 border border-[#C9D6EF] dark:border-[#34415E] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#123456] dark:text-[#F8FAFF]">
            Elemen Terpilih: {activeDetail.id} ({formatIDR(activeDetail.value)})
          </p>
          <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-0.5">{activeDetail.desc}</p>
        </div>
      </div>
    </AuroraCard>
  );
};

export const MoneyTimelineSection: React.FC = () => {
  const { db } = useFinance();
  const [filterType, setFilterType] = useState<'all' | string>('all');
  const walletMap = useMemo(() => new Map(db.wallets.map((w) => [w.id, w.name])), [db.wallets]);

  const sorted = useMemo(() => {
    return [...db.transactions]
      .filter((t) => (filterType === 'all' ? true : t.type === filterType))
      .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`));
  }, [db.transactions, filterType]);

  return (
    <AuroraCard>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-[#0F2544] dark:text-[#F8FAFF]">
            Money Timeline · Urutan Aktivitas Keuangan
          </h2>
          <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
            Telusuri kronologi pemasukan, perpindahan antar-dompet, pengeluaran, tabungan, dan pembayaran utang.
          </p>
        </div>
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
        >
          <option value="all">Semua Jejak Uang</option>
          {Object.entries(TRANSACTION_TYPE_LABELS).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
      </div>

      {sorted.length === 0 ? (
        <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8] py-8 text-center">
          Belum ada perjalanan uang yang tercatat untuk filter ini.
        </p>
      ) : (
        <div className="relative pl-6 border-l border-[#C9D6EF] dark:border-[#34415E] space-y-5">
          {sorted.map((tx) => (
            <div key={tx.id} className="relative">
              <span className="absolute -left-[29px] top-1.5 w-3 h-3 rounded-full bg-[#6EC6FF] ring-4 ring-[#F8FAFF] dark:ring-[#19233B]" />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <p className="text-xs font-mono-num text-[#4D7399] dark:text-[#B6C5E8]">
                    {formatDateID(tx.date, 'long')} · Pukul {tx.time} ({getTimePeriodLabel(tx.time)}) · {TRANSACTION_TYPE_LABELS[tx.type]}
                  </p>
                  <p className="text-sm font-bold text-[#123456] dark:text-[#F8FAFF] mt-0.5">
                    {tx.description}
                  </p>
                  <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                    Dompet: {walletMap.get(tx.walletId) || '-'}
                    {tx.toWalletId ? ` -> ${walletMap.get(tx.toWalletId) || '-'}` : ''} · {tx.category}
                  </p>
                </div>
                <span className="text-sm font-bold font-mono-num text-[#3A6FD8] dark:text-[#6EC6FF] shrink-0">
                  {formatIDR(tx.amount)}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </AuroraCard>
  );
};

export const FutureSimulatorSection: React.FC = () => {
  const [initialAmount, setInitialAmount] = useState(1000000);
  const [contributionAmount, setContributionAmount] = useState(100000);
  const [cadence, setCadence] = useState<'daily' | 'weekly' | 'monthly'>('weekly');
  const [targetAmount, setTargetAmount] = useState(15000000);
  const [horizonMonths, setHorizonMonths] = useState(24);
  const [annualYield, setAnnualYield] = useState(4);
  const [budgetReduction, setBudgetReduction] = useState(250000);

  const baselineResult = useMemo(
    () =>
      simulateSavingsProjection({
        initialAmount,
        contributionAmount,
        cadence,
        annualYieldPercent: annualYield,
        horizonMonths,
        targetAmount,
        monthlyBudgetSavingsDelta: 0,
      }),
    [initialAmount, contributionAmount, cadence, annualYield, horizonMonths, targetAmount]
  );

  const boostedResult = useMemo(
    () =>
      simulateSavingsProjection({
        initialAmount,
        contributionAmount,
        cadence,
        annualYieldPercent: annualYield,
        horizonMonths,
        targetAmount,
        monthlyBudgetSavingsDelta: budgetReduction,
      }),
    [initialAmount, contributionAmount, cadence, annualYield, horizonMonths, targetAmount, budgetReduction]
  );

  const chartData = useMemo(
    () =>
      baselineResult.projectedSeries.map((pt, idx) => ({
        label: `Bln ${pt.month}`,
        primary: pt.balance,
        secondary: boostedResult.projectedSeries[idx]?.balance ?? pt.balance,
      })),
    [baselineResult, boostedResult]
  );

  return (
    <div className="space-y-5">
      <AuroraCard>
        <div className="mb-4">
          <h2 className="text-lg font-bold text-[#0F2544] dark:text-[#F8FAFF]">
            Future Simulator · Simulasi Skenario Masa Depan
          </h2>
          <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-1">
            Hitung perkiraan waktu mencapai target tabungan serta dampak penghematan anggaran. Seluruh angka merupakan proyeksi matematis, bukan jaminan hasil.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
              Saldo Awal Simulasi (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={initialAmount}
              onChange={(e) => setInitialAmount(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
              Setoran Rutin (Rp)
            </label>
            <div className="flex gap-2">
              <input
                type="number"
                min={0}
                step={10000}
                value={contributionAmount}
                onChange={(e) => setContributionAmount(Math.max(0, Number(e.target.value)))}
                className="w-1/2 min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
              />
              <select
                value={cadence}
                onChange={(e) => setCadence(e.target.value as 'daily' | 'weekly' | 'monthly')}
                className="w-1/2 min-h-[42px] px-2.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs"
              >
                <option value="daily">Setiap Hari</option>
                <option value="weekly">Setiap Minggu</option>
                <option value="monthly">Setiap Bulan</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
              Target Tabungan (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={500000}
              value={targetAmount}
              onChange={(e) => setTargetAmount(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
              Durasi Proyeksi (Bulan): {horizonMonths} bln
            </label>
            <input
              type="range"
              min={6}
              max={60}
              value={horizonMonths}
              onChange={(e) => setHorizonMonths(Number(e.target.value))}
              className="w-full accent-[#3A6FD8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
              Asumsi Imbal Hasil / Tahun (%): {annualYield}%
            </label>
            <input
              type="range"
              min={0}
              max={15}
              step={0.5}
              value={annualYield}
              onChange={(e) => setAnnualYield(Number(e.target.value))}
              className="w-full accent-[#3A6FD8]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
              Skenario 2: Tambahan Penghematan Anggaran/Bln (Rp)
            </label>
            <input
              type="number"
              min={0}
              step={50000}
              value={budgetReduction}
              onChange={(e) => setBudgetReduction(Math.max(0, Number(e.target.value)))}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm font-mono-num"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="p-4 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-[#F8FAFF]/80 dark:bg-[#101629]/70">
            <p className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
              Skenario Dasar ({formatIDR(contributionAmount)} / {cadence === 'daily' ? 'hari' : cadence === 'weekly' ? 'minggu' : 'bulan'})
            </p>
            <p className="mt-1 text-xl font-bold font-mono-num text-[#123456] dark:text-[#F8FAFF]">
              Proyeksi Akhir: {formatIDR(baselineResult.finalBalance)}
            </p>
            <p className="text-xs text-[#3A6FD8] dark:text-[#6EC6FF] mt-1">
              {baselineResult.monthsToTarget !== null
                ? `Perkiraan mencapai target: ${baselineResult.monthsToTarget} bulan`
                : 'Belum mencapai target dalam batas 120 bulan'}
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[#8B8CF6]/50 bg-[#8B8CF6]/10">
            <p className="text-xs font-semibold text-[#8B8CF6]">
              Skenario Optimal (+ Penghematan {formatIDR(budgetReduction)}/bulan)
            </p>
            <p className="mt-1 text-xl font-bold font-mono-num text-[#123456] dark:text-[#F8FAFF]">
              Proyeksi Akhir: {formatIDR(boostedResult.finalBalance)}
            </p>
            <p className="text-xs text-[#8B8CF6] mt-1">
              {boostedResult.monthsToTarget !== null
                ? `Perkiraan mencapai target: ${boostedResult.monthsToTarget} bulan`
                : 'Belum mencapai target dalam batas 120 bulan'}
            </p>
          </div>
        </div>

        <DualLineAreaChart
          data={chartData}
          primaryLabel="Skenario Dasar"
          secondaryLabel="Skenario Optimal"
          primaryColor="#6EC6FF"
          secondaryColor="#8B8CF6"
        />
      </AuroraCard>
    </div>
  );
};
