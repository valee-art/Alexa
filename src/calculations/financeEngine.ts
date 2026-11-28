import {
  AlexaInsightItem,
  AssetItem,
  AurevaIndexResult,
  Budget,
  DebtItem,
  InvestmentItem,
  ReceivableItem,
  ReminderItem,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/finance';
import { formatIDR, getDayNameID, getMonthKey } from '../utils/formatters';

export interface MonthlySummary {
  income: number;
  expense: number;
  cashflow: number;
  savingsAllocated: number;
  transfersTotal: number;
  debtPaymentsTotal: number;
  receivableReturnsTotal: number;
}

/**
 * Menghitung ringkasan keuangan sesuai aturan akuntansi ketat ALEXA FINANCE:
 * - Transfer antar-dompet TIDAK dihitung sebagai pemasukan atau pengeluaran baru.
 * - Alokasi tabungan TIDAK dihitung sebagai pengeluaran konsumtif.
 * - Pengembalian piutang TIDAK dihitung sebagai pemasukan baru.
 * - Pembayaran utang dicatat terpisah agar pengeluaran konsumtif tetap akurat.
 */
export function calculatePeriodSummary(transactions: Transaction[]): MonthlySummary {
  let income = 0;
  let expense = 0;
  let savingsAllocated = 0;
  let transfersTotal = 0;
  let debtPaymentsTotal = 0;
  let receivableReturnsTotal = 0;

  for (const tx of transactions) {
    switch (tx.type) {
      case 'income':
        income += tx.amount;
        break;
      case 'expense':
        expense += tx.amount;
        break;
      case 'savings_allocation':
        savingsAllocated += tx.amount;
        break;
      case 'transfer':
        transfersTotal += tx.amount;
        break;
      case 'debt_payment':
        debtPaymentsTotal += tx.amount;
        break;
      case 'receivable_return':
        receivableReturnsTotal += tx.amount;
        break;
    }
  }

  return {
    income,
    expense,
    cashflow: income - expense,
    savingsAllocated,
    transfersTotal,
    debtPaymentsTotal,
    receivableReturnsTotal,
  };
}

/**
 * Menghitung dampak transaksi terhadap saldo suatu dompet.
 */
export function getWalletDeltaForTransaction(tx: Transaction, walletId: string): number {
  if (tx.type === 'income' || tx.type === 'receivable_return') {
    return tx.walletId === walletId ? tx.amount : 0;
  }
  if (tx.type === 'expense' || tx.type === 'savings_allocation' || tx.type === 'debt_payment') {
    return tx.walletId === walletId ? -tx.amount : 0;
  }
  if (tx.type === 'transfer') {
    let delta = 0;
    if (tx.walletId === walletId) delta -= tx.amount;
    if (tx.toWalletId === walletId) delta += tx.amount;
    return delta;
  }
  return 0;
}

/**
 * Rekonsiliasi saldo dompet dari saldo awal ditambah seluruh mutasi transaksi aktual.
 */
export function reconcileWalletsFromTransactions(
  wallets: Wallet[],
  transactions: Transaction[]
): Wallet[] {
  return wallets.map((wallet) => {
    const delta = transactions.reduce(
      (sum, tx) => sum + getWalletDeltaForTransaction(tx, wallet.id),
      0
    );
    return {
      ...wallet,
      balance: wallet.initialBalance + delta,
    };
  });
}

export function calculateNetWorth(params: {
  wallets: Wallet[];
  savingsGoals: SavingsGoal[];
  assets: AssetItem[];
  investments: InvestmentItem[];
  debts: DebtItem[];
  receivables: ReceivableItem[];
}): {
  totalWalletBalance: number;
  totalSavings: number;
  totalAssets: number;
  totalInvestments: number;
  totalReceivables: number;
  totalDebts: number;
  netWorth: number;
} {
  const totalWalletBalance = params.wallets
    .filter((w) => !w.isArchived)
    .reduce((acc, w) => acc + w.balance, 0);
  const totalSavings = params.savingsGoals.reduce((acc, s) => acc + s.currentAmount, 0);
  const totalAssets = params.assets.reduce((acc, a) => acc + a.estimatedValue, 0);
  const totalInvestments = params.investments.reduce((acc, i) => acc + i.currentValue, 0);
  const totalReceivables = params.receivables
    .filter((r) => r.status === 'active')
    .reduce((acc, r) => acc + r.remainingAmount, 0);
  const totalDebts = params.debts
    .filter((d) => d.status === 'active')
    .reduce((acc, d) => acc + d.remainingAmount, 0);

  const netWorth =
    totalWalletBalance +
    totalSavings +
    totalAssets +
    totalInvestments +
    totalReceivables -
    totalDebts;

  return {
    totalWalletBalance,
    totalSavings,
    totalAssets,
    totalInvestments,
    totalReceivables,
    totalDebts,
    netWorth,
  };
}

export function getBudgetUsage(
  budget: Budget,
  transactions: Transaction[],
  referenceDateISO: string
): { spent: number; ratio: number; remaining: number; status: 'safe' | 'warning' | 'exceeded' } {
  const refDate = new Date(`${referenceDateISO}T00:00:00`);
  const refYear = refDate.getFullYear();
  const refMonth = refDate.getMonth();

  const startOfWeek = new Date(refDate);
  const dayOfWeek = refDate.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  startOfWeek.setDate(refDate.getDate() + diffToMonday);
  startOfWeek.setHours(0, 0, 0, 0);

  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const spent = transactions
    .filter((tx) => {
      if (tx.type !== 'expense') return false;
      if (budget.category !== 'Semua' && tx.category !== budget.category) return false;

      if (budget.period === 'daily') {
        return tx.date === referenceDateISO;
      }
      if (budget.period === 'weekly') {
        const txDate = new Date(`${tx.date}T12:00:00`);
        return txDate >= startOfWeek && txDate <= endOfWeek;
      }
      if (budget.period === 'monthly') {
        return tx.date.slice(0, 7) === referenceDateISO.slice(0, 7);
      }
      if (budget.period === 'yearly') {
        return Number(tx.date.slice(0, 4)) === refYear;
      }
      if (budget.period === 'custom') {
        const afterStart = !budget.startDate || tx.date >= budget.startDate;
        const beforeEnd = !budget.endDate || tx.date <= budget.endDate;
        return afterStart && beforeEnd;
      }
      return Number(tx.date.slice(5, 7)) - 1 === refMonth;
    })
    .reduce((sum, tx) => sum + tx.amount, 0);

  const ratio = budget.limitAmount > 0 ? (spent / budget.limitAmount) * 100 : 0;
  const remaining = budget.limitAmount - spent;
  const status = ratio >= 100 ? 'exceeded' : ratio >= 80 ? 'warning' : 'safe';

  return { spent, ratio, remaining, status };
}

/**
 * Aureva Index: Skor Kesehatan Finansial dengan metode dan bobot transparan.
 * Tidak menghakimi pengguna dan tidak mengasumsikan saldo besar otomatis sehat.
 */
export function calculateAurevaIndex(params: {
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  referenceDateISO: string;
}): AurevaIndexResult {
  const currentMonth = params.referenceDateISO.slice(0, 7);
  const monthTx = params.transactions.filter((t) => getMonthKey(t.date) === currentMonth);
  const summary = calculatePeriodSummary(monthTx);

  // 1. Arus Kas (25%)
  let cashflowScore = 50;
  if (summary.income > 0) {
    const surplusRatio = (summary.income - summary.expense) / summary.income;
    if (surplusRatio >= 0.3) cashflowScore = 96;
    else if (surplusRatio >= 0.15) cashflowScore = 84;
    else if (surplusRatio >= 0) cashflowScore = 70;
    else if (surplusRatio >= -0.15) cashflowScore = 45;
    else cashflowScore = 25;
  } else if (monthTx.length === 0) {
    cashflowScore = 50;
  } else {
    cashflowScore = 35;
  }

  // 2. Konsistensi Pencatatan (20%) - jumlah hari unik mencatat transaksi dalam 30 hari terakhir
  const refTime = new Date(`${params.referenceDateISO}T23:59:59`).getTime();
  const thirtyDaysAgo = refTime - 30 * 24 * 60 * 60 * 1000;
  const activeDays = new Set(
    params.transactions
      .filter((t) => {
        const time = new Date(`${t.date}T12:00:00`).getTime();
        return time >= thirtyDaysAgo && time <= refTime;
      })
      .map((t) => t.date)
  ).size;
  const consistencyScore = Math.min(100, Math.round((activeDays / 20) * 100));

  // 3. Pengendalian Anggaran (20%)
  let budgetingScore = 60;
  if (params.budgets.length > 0) {
    const ratios = params.budgets.map((b) => getBudgetUsage(b, params.transactions, params.referenceDateISO).ratio);
    const withinLimit = ratios.filter((r) => r <= 100).length;
    const avgRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    budgetingScore = Math.round((withinLimit / params.budgets.length) * 70 + (avgRatio <= 85 ? 30 : avgRatio <= 100 ? 15 : 0));
  }

  // 4. Perkembangan Tabungan (20%)
  let savingsScore = 45;
  if (params.savingsGoals.length > 0) {
    const avgProgress =
      params.savingsGoals.reduce((acc, g) => acc + Math.min(1, g.targetAmount > 0 ? g.currentAmount / g.targetAmount : 0), 0) /
      params.savingsGoals.length;
    const monthlySavingsBoost = summary.income > 0 ? Math.min(40, Math.round((summary.savingsAllocated / summary.income) * 200)) : 0;
    savingsScore = Math.min(100, Math.round(avgProgress * 60 + monthlySavingsBoost + (summary.savingsAllocated > 0 ? 15 : 0)));
  } else if (summary.savingsAllocated > 0) {
    savingsScore = 70;
  }

  // 5. Kesadaran Finansial (15%) - proporsi pengeluaran terencana/kebutuhan & penggunaan Decision Journal
  const expenseTx = params.transactions.filter((t) => t.type === 'expense');
  let awarenessScore = 55;
  if (expenseTx.length > 0) {
    const documented = expenseTx.filter((t) => Boolean(t.decisionReason));
    const mindfulCount = documented.filter(
      (t) => t.decisionReason === 'Kebutuhan' || t.decisionReason === 'Pembelian terencana'
    ).length;
    const docRate = documented.length / expenseTx.length;
    const mindfulRate = documented.length > 0 ? mindfulCount / documented.length : 0.5;
    awarenessScore = Math.round(docRate * 50 + mindfulRate * 50);
  }

  const pillars = [
    {
      key: 'cashflow' as const,
      label: 'Arus Kas',
      weight: 25,
      score: cashflowScore,
      weightedScore: Math.round(cashflowScore * 0.25 * 10) / 10,
      explanation:
        summary.income > 0
          ? `Rasio surplus bersih bulan ini terhadap pemasukan (${formatIDR(summary.cashflow)} dari ${formatIDR(summary.income)}).`
          : 'Diukur dari keseimbangan pemasukan dan pengeluaran bulan berjalan.',
    },
    {
      key: 'consistency' as const,
      label: 'Konsistensi Pencatatan',
      weight: 20,
      score: consistencyScore,
      weightedScore: Math.round(consistencyScore * 0.2 * 10) / 10,
      explanation: `${activeDays} hari aktif mencatat transaksi dalam 30 hari terakhir (target optimal ≥ 20 hari/bulan).`,
    },
    {
      key: 'budgeting' as const,
      label: 'Pengendalian Anggaran',
      weight: 20,
      score: budgetingScore,
      weightedScore: Math.round(budgetingScore * 0.2 * 10) / 10,
      explanation:
        params.budgets.length > 0
          ? `Evaluasi kepatuhan dari ${params.budgets.length} batas anggaran aktif.`
          : 'Belum ada anggaran aktif; skor dasar 60 diberikan sebagai titik awal netral.',
    },
    {
      key: 'savings' as const,
      label: 'Perkembangan Tabungan',
      weight: 20,
      score: savingsScore,
      weightedScore: Math.round(savingsScore * 0.2 * 10) / 10,
      explanation:
        params.savingsGoals.length > 0
          ? `Mengukur progres ${params.savingsGoals.length} target tabungan serta alokasi dana bulan ini.`
          : 'Buat target tabungan untuk memantau perkembangan dana masa depan.',
    },
    {
      key: 'awareness' as const,
      label: 'Kesadaran Finansial',
      weight: 15,
      score: awarenessScore,
      weightedScore: Math.round(awarenessScore * 0.15 * 10) / 10,
      explanation:
        expenseTx.length > 0
          ? 'Berdasarkan kelengkapan Decision Journal dan proporsi pengeluaran terencana atau kebutuhan.'
          : 'Catat alasan transaksi di Decision Journal untuk mengukur kesadaran finansial.',
    },
  ];

  const totalScore = Math.round(pillars.reduce((sum, p) => sum + p.weightedScore, 0));

  let tierLabel = 'Fondasi Awal';
  let summaryText = 'Pencatatan rutin membantu Anda membangun gambaran keuangan yang lebih jernih.';
  if (totalScore >= 85) {
    tierLabel = 'Sangat Seimbang';
    summaryText = 'Arus kas, disiplin anggaran, dan kebiasaan menabung Anda berjalan selaras.';
  } else if (totalScore >= 70) {
    tierLabel = 'Terarah & Stabil';
    summaryText = 'Ritme keuangan Anda cukup terjaga; optimalkan alokasi tabungan dan evaluasi pos terbesar.';
  } else if (totalScore >= 50) {
    tierLabel = 'Bertumbuh';
    summaryText = 'Anda memiliki dasar pencatatan yang baik untuk mulai memperkuat surplus dan anggaran.';
  }

  return {
    totalScore,
    tierLabel,
    summary: summaryText,
    pillars,
  };
}

export interface FinancialDNAProfile {
  topExpenseCategory: { name: string; amount: number; share: number } | null;
  peakSpendingDay: { dayName: string; amount: number } | null;
  peakSpendingHour: { slotLabel: string; count: number; amount: number } | null;
  transactionFrequencyPerWeek: number;
  savingsConsistencyRate: number;
  incomePatternLabel: string;
  habitShiftNote: string;
}

export function analyzeFinancialDNA(
  transactions: Transaction[],
  referenceDateISO: string
): FinancialDNAProfile {
  const expenses = transactions.filter((t) => t.type === 'expense');
  const totalExpense = expenses.reduce((s, t) => s + t.amount, 0);

  // Kategori pengeluaran terbesar
  const catMap = new Map<string, number>();
  for (const tx of expenses) {
    catMap.set(tx.category, (catMap.get(tx.category) || 0) + tx.amount);
  }
  const sortedCats = Array.from(catMap.entries()).sort((a, b) => b[1] - a[1]);
  const topExpenseCategory =
    sortedCats.length > 0
      ? {
          name: sortedCats[0][0],
          amount: sortedCats[0][1],
          share: totalExpense > 0 ? Math.round((sortedCats[0][1] / totalExpense) * 100) : 0,
        }
      : null;

  // Hari dengan pengeluaran tertinggi
  const dayMap = new Map<string, number>();
  for (const tx of expenses) {
    const dayName = getDayNameID(tx.date);
    dayMap.set(dayName, (dayMap.get(dayName) || 0) + tx.amount);
  }
  const sortedDays = Array.from(dayMap.entries()).sort((a, b) => b[1] - a[1]);
  const peakSpendingDay =
    sortedDays.length > 0 ? { dayName: sortedDays[0][0], amount: sortedDays[0][1] } : null;

  // Jam belanja paling aktif
  const hourMap = new Map<string, { count: number; amount: number }>();
  for (const tx of expenses) {
    const h = Number((tx.time || '12:00').slice(0, 2));
    const slot =
      h >= 5 && h < 11
        ? 'Pagi (05:00 - 10:59)'
        : h >= 11 && h < 15
        ? 'Siang (11:00 - 14:59)'
        : h >= 15 && h < 18
        ? 'Sore (15:00 - 17:59)'
        : h >= 18
        ? 'Malam (18:00 - 23:59)'
        : 'Dini Hari (00:00 - 04:59)';
    const cur = hourMap.get(slot) || { count: 0, amount: 0 };
    hourMap.set(slot, { count: cur.count + 1, amount: cur.amount + tx.amount });
  }
  const sortedHours = Array.from(hourMap.entries()).sort(
    (a, b) => b[1].amount - a[1].amount || b[1].count - a[1].count
  );
  const peakSpendingHour =
    sortedHours.length > 0
      ? { slotLabel: sortedHours[0][0], count: sortedHours[0][1].count, amount: sortedHours[0][1].amount }
      : null;

  // Frekuensi transaksi per minggu (4 minggu terakhir)
  const refTime = new Date(`${referenceDateISO}T23:59:59`).getTime();
  const fourWeeksAgo = refTime - 28 * 24 * 60 * 60 * 1000;
  const recentCount = transactions.filter((t) => {
    const ts = new Date(`${t.date}T12:00:00`).getTime();
    return ts >= fourWeeksAgo && ts <= refTime;
  }).length;
  const transactionFrequencyPerWeek = Math.round((recentCount / 4) * 10) / 10;

  // Konsistensi menabung (bulan yang memiliki alokasi tabungan vs total bulan tercatat)
  const allMonths = new Set(transactions.map((t) => getMonthKey(t.date)));
  const savingMonths = new Set(
    transactions.filter((t) => t.type === 'savings_allocation').map((t) => getMonthKey(t.date))
  );
  const savingsConsistencyRate =
    allMonths.size > 0 ? Math.round((savingMonths.size / allMonths.size) * 100) : 0;

  // Pola pemasukan
  const incomes = transactions.filter((t) => t.type === 'income');
  const incomeSubs = new Map<string, number>();
  for (const tx of incomes) {
    incomeSubs.set(tx.subcategory, (incomeSubs.get(tx.subcategory) || 0) + 1);
  }
  const topIncomeSub = Array.from(incomeSubs.entries()).sort((a, b) => b[1] - a[1])[0];
  const incomePatternLabel =
    incomes.length === 0
      ? 'Belum ada data pemasukan tercatat'
      : incomes.length === 1
      ? `Sumber utama dari ${incomes[0].subcategory}`
      : `${incomes.length} pemasukan tercatat · Dominan ${topIncomeSub?.[0] || 'Gaji'}`;

  // Perubahan kebiasaan bulan ini vs bulan lalu
  const currentMonth = referenceDateISO.slice(0, 7);
  const refDate = new Date(`${referenceDateISO}T00:00:00`);
  const prevMonthDate = new Date(refDate.getFullYear(), refDate.getMonth() - 1, 1);
  const prevMonth = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

  const curExp = expenses.filter((t) => getMonthKey(t.date) === currentMonth).reduce((s, t) => s + t.amount, 0);
  const prevExp = expenses.filter((t) => getMonthKey(t.date) === prevMonth).reduce((s, t) => s + t.amount, 0);

  let habitShiftNote = 'Catat transaksi selama dua bulan untuk melihat perubahan kebiasaan pengeluaran.';
  if (prevExp > 0) {
    const pct = Math.round(((curExp - prevExp) / prevExp) * 100);
    if (pct > 5) {
      habitShiftNote = `Pengeluaran bulan ini naik ${pct}% dibanding bulan lalu (${formatIDR(curExp)} vs ${formatIDR(prevExp)}).`;
    } else if (pct < -5) {
      habitShiftNote = `Pengeluaran bulan ini turun ${Math.abs(pct)}% dibanding bulan lalu (${formatIDR(curExp)} vs ${formatIDR(prevExp)}).`;
    } else {
      habitShiftNote = `Pengeluaran bulan ini relatif stabil (${formatIDR(curExp)} vs ${formatIDR(prevExp)} bulan lalu).`;
    }
  }

  return {
    topExpenseCategory,
    peakSpendingDay,
    peakSpendingHour,
    transactionFrequencyPerWeek,
    savingsConsistencyRate,
    incomePatternLabel,
    habitShiftNote,
  };
}

export function generateAlexaIntelligence(params: {
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  reminders: ReminderItem[];
  referenceDateISO: string;
}): AlexaInsightItem[] {
  const insights: AlexaInsightItem[] = [];
  const currentMonth = params.referenceDateISO.slice(0, 7);
  const refDate = new Date(`${params.referenceDateISO}T00:00:00`);
  const prevMonthDate = new Date(refDate.getFullYear(), refDate.getMonth() - 1, 1);
  const prevMonth = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

  // 1. Kategori pengeluaran meningkat
  const curCat = new Map<string, number>();
  const prevCat = new Map<string, number>();
  for (const tx of params.transactions) {
    if (tx.type !== 'expense') continue;
    const m = getMonthKey(tx.date);
    if (m === currentMonth) curCat.set(tx.category, (curCat.get(tx.category) || 0) + tx.amount);
    if (m === prevMonth) prevCat.set(tx.category, (prevCat.get(tx.category) || 0) + tx.amount);
  }
  for (const [cat, curVal] of curCat.entries()) {
    const prevVal = prevCat.get(cat) || 0;
    if (prevVal > 0 && curVal > prevVal * 1.15) {
      const pct = Math.round(((curVal - prevVal) / prevVal) * 100);
      insights.push({
        id: `cat-surge-${cat}`,
        severity: 'warning',
        title: `Pengeluaran ${cat} meningkat ${pct}%`,
        description: `Bulan ini tercatat ${formatIDR(curVal)}, lebih tinggi dari bulan sebelumnya.`,
        calculationBasis: `Perbandingan total pengeluaran kategori ${cat} bulan ${currentMonth} (${formatIDR(curVal)}) terhadap bulan ${prevMonth} (${formatIDR(prevVal)}).`,
      });
    }
  }

  // 2. Anggaran hampir habis / terlampaui
  for (const b of params.budgets) {
    const usage = getBudgetUsage(b, params.transactions, params.referenceDateISO);
    if (usage.ratio >= 80) {
      insights.push({
        id: `budget-alert-${b.id}`,
        severity: usage.ratio >= 100 ? 'warning' : 'info',
        title:
          usage.ratio >= 100
            ? `Anggaran "${b.name}" telah melampaui batas`
            : `Anggaran "${b.name}" terpakai ${Math.round(usage.ratio)}%`,
        description: `Realisasi saat ini ${formatIDR(usage.spent)} dari batas ${formatIDR(b.limitAmount)}.`,
        calculationBasis: `Akumulasi transaksi pengeluaran kategori "${b.category}" pada periode ${b.period} dibagi limit ${formatIDR(b.limitAmount)}.`,
      });
    }
  }

  // 3. Perkembangan target tabungan
  for (const g of params.savingsGoals) {
    if (g.targetAmount > 0 && g.currentAmount > 0) {
      const pct = Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100));
      insights.push({
        id: `goal-progress-${g.id}`,
        severity: 'positive',
        title: `Target "${g.name}" mencapai ${pct}%`,
        description: `Terkumpul ${formatIDR(g.currentAmount)} dari target ${formatIDR(g.targetAmount)}.`,
        calculationBasis: `Rasio saldo terkumpul (${formatIDR(g.currentAmount)}) terhadap nominal target (${formatIDR(g.targetAmount)}).`,
      });
    }
  }

  // 4. Tagihan jatuh tempo dalam 7 hari
  const todayMs = new Date(`${params.referenceDateISO}T00:00:00`).getTime();
  const sevenDaysMs = todayMs + 7 * 24 * 60 * 60 * 1000;
  const upcomingReminders = params.reminders.filter((r) => {
    if (r.isCompleted) return false;
    const dueMs = new Date(`${r.dueDate}T00:00:00`).getTime();
    return dueMs >= todayMs && dueMs <= sevenDaysMs;
  });
  if (upcomingReminders.length > 0) {
    const totalDue = upcomingReminders.reduce((s, r) => s + r.amount, 0);
    insights.push({
      id: 'upcoming-bills',
      severity: 'warning',
      title: `${upcomingReminders.length} jadwal tagihan/pengingat mendekati jatuh tempo`,
      description: `Total kebutuhan dana sebesar ${formatIDR(totalDue)} dalam 7 hari ke depan.`,
      calculationBasis: `Jumlah seluruh pengingat aktif dengan tanggal jatuh tempo antara ${params.referenceDateISO} hingga 7 hari ke depan.`,
    });
  }

  // 5. Pengeluaran berulang terdeteksi
  const recurringTx = params.transactions.filter((t) => t.recurrence !== 'none' && t.type === 'expense');
  if (recurringTx.length > 0) {
    const totalRec = recurringTx.reduce((s, t) => s + t.amount, 0);
    insights.push({
      id: 'recurring-detected',
      severity: 'info',
      title: `${recurringTx.length} transaksi pengeluaran berulang aktif`,
      description: `Total komitmen berulang tercatat senilai ${formatIDR(totalRec)}.`,
      calculationBasis: `Dihitung dari daftar transaksi pengeluaran dengan jadwal berulang (harian/mingguan/bulanan/tahunan).`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      id: 'neutral-ready',
      severity: 'info',
      title: 'Belum cukup pola transaksi untuk analisis mendalam',
      description: 'Tambahkan pemasukan, pengeluaran, atau anggaran agar Alexa Intelligence dapat memantau kondisi finansial Anda.',
      calculationBasis: 'Insight dihitung secara otomatis dari riwayat transaksi aktual, anggaran, dan target tabungan Anda.',
    });
  }

  return insights.slice(0, 6);
}

export interface SimulationScenarioResult {
  monthsToTarget: number | null;
  projectedSeries: Array<{ month: number; balance: number }>;
  totalContribution: number;
  finalBalance: number;
}

export function simulateSavingsProjection(params: {
  initialAmount: number;
  contributionAmount: number;
  cadence: 'daily' | 'weekly' | 'monthly';
  annualYieldPercent: number;
  horizonMonths: number;
  targetAmount: number;
  monthlyBudgetSavingsDelta?: number;
}): SimulationScenarioResult {
  const monthlyContributionFromCadence =
    params.cadence === 'daily'
      ? params.contributionAmount * 30
      : params.cadence === 'weekly'
      ? params.contributionAmount * 4.33
      : params.contributionAmount;

  const monthlyAdd = monthlyContributionFromCadence + (params.monthlyBudgetSavingsDelta || 0);
  const monthlyRate = params.annualYieldPercent / 100 / 12;

  let balance = params.initialAmount;
  let monthsToTarget: number | null = balance >= params.targetAmount && params.targetAmount > 0 ? 0 : null;
  const projectedSeries: Array<{ month: number; balance: number }> = [{ month: 0, balance: Math.round(balance) }];

  const maxMonthsToCheck = Math.max(params.horizonMonths, 120);
  for (let m = 1; m <= maxMonthsToCheck; m++) {
    balance = balance * (1 + monthlyRate) + monthlyAdd;
    if (monthsToTarget === null && params.targetAmount > 0 && balance >= params.targetAmount) {
      monthsToTarget = m;
    }
    if (m <= params.horizonMonths) {
      projectedSeries.push({ month: m, balance: Math.round(balance) });
    }
  }

  const finalPoint = projectedSeries[projectedSeries.length - 1]?.balance || params.initialAmount;
  return {
    monthsToTarget,
    projectedSeries,
    totalContribution: Math.round(monthlyAdd * params.horizonMonths),
    finalBalance: finalPoint,
  };
}
