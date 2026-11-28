export type ThemeMode = 'celestial' | 'galaxy' | 'auto';

export type MainRoute =
  | 'dashboard'
  | 'transactions'
  | 'analytics'
  | 'targets'
  | 'profile';

export type TargetSubTab = 'wallets' | 'budgets' | 'savings' | 'debts' | 'assets';
export type AnalyticsSubTab = 'insight' | 'dna' | 'heatmap' | 'aureva' | 'universe' | 'timeline' | 'simulator' | 'calendar' | 'reports';

export type TransactionType =
  | 'income'
  | 'expense'
  | 'transfer'
  | 'savings_allocation'
  | 'debt_payment'
  | 'receivable_return';

export type DecisionReason =
  | 'Kebutuhan'
  | 'Keinginan'
  | 'Keadaan mendesak'
  | 'Pembelian terencana'
  | 'Keputusan spontan';

export type RecurrenceFrequency = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly';

export type BudgetPeriod = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export type CategoryDomain =
  | 'income'
  | 'expense'
  | 'savings'
  | 'debt_receivable'
  | 'asset'
  | 'investment';

export interface BaseDocument {
  id: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  authMode: 'local' | 'google';
  hasCompletedOnboarding: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialSettings extends BaseDocument {
  theme: ThemeMode;
  currency: 'IDR';
  language: 'id';
  notificationsEnabled: boolean;
  budgetWarningThreshold: number; // e.g., 80 (%)
  reminderLeadDays: number; // e.g., 3 days
  monthlyTargetSavingsRate: number; // e.g., 20 (%)
}

export interface Wallet extends BaseDocument {
  name: string;
  type: 'Tunai' | 'Bank' | 'Dompet Digital' | 'Pribadi' | 'Bisnis' | 'Lainnya';
  balance: number;
  initialBalance: number;
  color: string;
  isArchived: boolean;
  note?: string;
}

export interface CategoryItem extends BaseDocument {
  domain: CategoryDomain;
  name: string;
  subcategories: string[];
  isCustom: boolean;
}

export interface SavingsContribution {
  id: string;
  amount: number;
  date: string;
  walletId?: string;
  note?: string;
}

export interface SavingsGoal extends BaseDocument {
  name: string;
  category: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string;
  contributions: SavingsContribution[];
}

export interface DebtItem extends BaseDocument {
  name: string;
  category: string;
  lender: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string;
  monthlyInstallment?: number;
  status: 'active' | 'paid';
  note?: string;
}

export interface ReceivableItem extends BaseDocument {
  name: string;
  category: string;
  borrower: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: 'active' | 'settled';
  note?: string;
}

export interface AssetItem extends BaseDocument {
  name: string;
  category: string;
  estimatedValue: number;
  acquisitionDate: string;
  note?: string;
}

export interface InvestmentItem extends BaseDocument {
  name: string;
  category: 'Emas' | 'Deposito' | 'Reksa dana' | 'Saham' | 'Obligasi' | 'Aset investasi lainnya';
  units: number;
  investedCapital: number;
  currentValue: number;
  lastUpdatedNote?: string;
}

export interface Transaction extends BaseDocument {
  type: TransactionType;
  amount: number;
  category: string;
  subcategory: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  walletId: string;
  toWalletId?: string; // For transfer
  savingsGoalId?: string; // For savings_allocation
  debtId?: string; // For debt_payment
  receivableId?: string; // For receivable_return
  description: string;
  notes?: string;
  attachmentName?: string;
  attachmentDataUrl?: string;
  recurrence: RecurrenceFrequency;
  isReminderActive?: boolean;
  decisionReason?: DecisionReason;
  decisionReflection?: string;
  syncStatus: 'synced_local' | 'synced_cloud' | 'pending_cloud';
}

export interface Budget extends BaseDocument {
  name: string;
  period: BudgetPeriod;
  category: string; // 'Semua' or specific expense category
  limitAmount: number;
  startDate?: string;
  endDate?: string;
  alertEnabled: boolean;
}

export interface ReminderItem extends BaseDocument {
  title: string;
  type: 'tagihan' | 'cicilan' | 'utang' | 'tabungan' | 'pemasukan' | 'berulang';
  amount: number;
  dueDate: string; // YYYY-MM-DD
  recurrence: RecurrenceFrequency;
  isCompleted: boolean;
  walletId?: string;
  note?: string;
}

export interface UserFinancialDatabase {
  profile: UserProfile;
  settings: FinancialSettings;
  wallets: Wallet[];
  categories: CategoryItem[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  debts: DebtItem[];
  receivables: ReceivableItem[];
  assets: AssetItem[];
  investments: InvestmentItem[];
  reminders: ReminderItem[];
  lastLocalSaveAt: string;
}

export interface AurevaPillar {
  key: 'cashflow' | 'consistency' | 'budgeting' | 'savings' | 'awareness';
  label: string;
  weight: number;
  score: number; // 0-100
  weightedScore: number;
  explanation: string;
}

export interface AurevaIndexResult {
  totalScore: number; // 0-100
  tierLabel: string;
  summary: string;
  pillars: AurevaPillar[];
}

export interface AlexaInsightItem {
  id: string;
  severity: 'info' | 'warning' | 'positive';
  title: string;
  description: string;
  calculationBasis: string;
}
