import assert from 'node:assert/strict';
import {
  calculateAurevaIndex,
  calculateNetWorth,
  calculatePeriodSummary,
  reconcileWalletsFromTransactions,
  simulateSavingsProjection,
} from '../src/calculations/financeEngine';
import { Transaction, Wallet } from '../src/types/finance';

const now = '2026-11-27T10:00:00.000Z';

const wallets: Wallet[] = [
  {
    id: 'w1',
    userId: 'u1',
    name: 'SeaBank',
    type: 'Bank',
    initialBalance: 1000000,
    balance: 1000000,
    color: '#6EC6FF',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 'w2',
    userId: 'u1',
    name: 'Tunai',
    type: 'Tunai',
    initialBalance: 200000,
    balance: 200000,
    color: '#3A6FD8',
    isArchived: false,
    createdAt: now,
    updatedAt: now,
  },
];

const transactions: Transaction[] = [
  {
    id: 't1',
    userId: 'u1',
    type: 'income',
    amount: 5000000,
    category: 'Pemasukan',
    subcategory: 'Gaji',
    date: '2026-11-01',
    time: '09:00',
    walletId: 'w1',
    description: 'Gaji bulanan',
    recurrence: 'monthly',
    decisionReason: 'Kebutuhan',
    syncStatus: 'synced_local',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 't2',
    userId: 'u1',
    type: 'transfer',
    amount: 500000,
    category: 'Transfer',
    subcategory: 'Transfer Antar-Dompet',
    date: '2026-11-02',
    time: '10:00',
    walletId: 'w1',
    toWalletId: 'w2',
    description: 'Tarik tunai',
    recurrence: 'none',
    syncStatus: 'synced_local',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 't3',
    userId: 'u1',
    type: 'savings_allocation',
    amount: 1000000,
    category: 'Tabungan',
    subcategory: 'Dana darurat',
    date: '2026-11-03',
    time: '11:00',
    walletId: 'w1',
    savingsGoalId: 'g1',
    description: 'Alokasi dana darurat',
    recurrence: 'monthly',
    syncStatus: 'synced_local',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 't4',
    userId: 'u1',
    type: 'expense',
    amount: 300000,
    category: 'Kebutuhan makanan',
    subcategory: 'Belanja bahan makanan',
    date: '2026-11-04',
    time: '15:00',
    walletId: 'w2',
    description: 'Belanja dapur',
    recurrence: 'none',
    decisionReason: 'Pembelian terencana',
    syncStatus: 'synced_local',
    createdAt: now,
    updatedAt: now,
  },
  {
    id: 't5',
    userId: 'u1',
    type: 'receivable_return',
    amount: 250000,
    category: 'Utang dan Piutang',
    subcategory: 'Pengembalian pinjaman',
    date: '2026-11-05',
    time: '16:00',
    walletId: 'w2',
    receivableId: 'r1',
    description: 'Pengembalian piutang',
    recurrence: 'none',
    syncStatus: 'synced_local',
    createdAt: now,
    updatedAt: now,
  },
];

// 1. Uji Rekonsiliasi Saldo Dompet
const reconciled = reconcileWalletsFromTransactions(wallets, transactions);
assert.equal(reconciled[0].balance, 4500000, 'SeaBank: 1.000.000 + 5.000.000 - 500.000 - 1.000.000 = 4.500.000');
assert.equal(reconciled[1].balance, 650000, 'Tunai: 200.000 + 500.000 - 300.000 + 250.000 = 650.000');

// 2. Uji Aturan Akuntansi: Transfer, Tabungan, & Pengembalian Piutang tidak menggandakan Pemasukan/Pengeluaran
const summary = calculatePeriodSummary(transactions);
assert.equal(summary.income, 5000000, 'Pemasukan hanya menghitung gaji (bukan transfer/piutang)');
assert.equal(summary.expense, 300000, 'Pengeluaran hanya menghitung konsumsi (bukan transfer/tabungan)');
assert.equal(summary.savingsAllocated, 1000000, 'Alokasi tabungan dicatat terpisah');
assert.equal(summary.cashflow, 4700000, 'Arus kas = Pemasukan - Pengeluaran');

// 3. Uji Total Aset Bersih
const net = calculateNetWorth({
  wallets: reconciled,
  savingsGoals: [
    {
      id: 'g1',
      userId: 'u1',
      name: 'Dana Darurat',
      category: 'Dana darurat',
      targetAmount: 10000000,
      currentAmount: 1000000,
      deadline: '2027-01-01',
      contributions: [],
      createdAt: now,
      updatedAt: now,
    },
  ],
  assets: [],
  investments: [],
  debts: [],
  receivables: [],
});
assert.equal(net.totalWalletBalance, 5150000);
assert.equal(net.netWorth, 6150000);

// 4. Uji Aureva Index
const aureva = calculateAurevaIndex({
  transactions,
  budgets: [],
  savingsGoals: [],
  referenceDateISO: '2026-11-27',
});
assert.ok(aureva.totalScore > 0 && aureva.totalScore <= 100);
assert.equal(aureva.pillars.length, 5);

// 5. Uji Future Simulator
const sim = simulateSavingsProjection({
  initialAmount: 0,
  contributionAmount: 1000000,
  cadence: 'monthly',
  annualYieldPercent: 0,
  horizonMonths: 12,
  targetAmount: 10000000,
});
assert.equal(sim.monthsToTarget, 10);
assert.equal(sim.finalBalance, 12000000);

console.log('Semua pengujian akuntansi, saldo, transfer, tabungan, Aureva Index, dan simulator LULUS.');
