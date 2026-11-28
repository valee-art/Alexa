import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { firestoreDb, handleFirestoreError, OperationType } from '../firebase';
import {
  AssetItem,
  Budget,
  CategoryItem,
  DebtItem,
  FinancialSettings,
  InvestmentItem,
  ReceivableItem,
  ReminderItem,
  SavingsGoal,
  Transaction,
  UserFinancialDatabase,
  UserProfile,
  Wallet,
} from '../types/finance';

function clip(value: string | undefined, maxLen: number, fallback = ''): string {
  const s = (value ?? fallback).trim();
  return s.slice(0, maxLen);
}

function safeId(value: string, fallback = 'doc_1'): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || fallback;
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

const knownRemoteKeys = new Set<string>();

function keyOf(uid: string, colPath: string, docId: string): string {
  return `${uid}:${colPath}:${docId}`;
}

export function clearKnownRemoteKeys(): void {
  knownRemoteKeys.clear();
}

async function upsertDoc(
  uid: string,
  colPath: string,
  docId: string,
  createFields: Record<string, unknown>,
  updateFields: Record<string, unknown>
): Promise<void> {
  const cleanId = safeId(docId);
  const fullPath = `users/${uid}/${colPath}/${cleanId}`;
  const ref = doc(firestoreDb, 'users', uid, colPath, cleanId);
  const k = keyOf(uid, colPath, cleanId);

  try {
    let exists = knownRemoteKeys.has(k);
    if (!exists) {
      const snap = await getDoc(ref);
      exists = snap.exists();
      if (exists) knownRemoteKeys.add(k);
    }

    if (exists) {
      await updateDoc(ref, {
        ...stripUndefined(updateFields),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...stripUndefined(createFields),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      knownRemoteKeys.add(k);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, fullPath);
  }
}

export async function deleteCloudDoc(uid: string, colPath: string, docId: string): Promise<void> {
  const cleanId = safeId(docId);
  const fullPath = `users/${uid}/${colPath}/${cleanId}`;
  try {
    await deleteDoc(doc(firestoreDb, 'users', uid, colPath, cleanId));
    knownRemoteKeys.delete(keyOf(uid, colPath, cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, fullPath);
  }
}

// ==================== SERIALIZERS ====================
export async function syncProfileToCloud(uid: string, profile: UserProfile): Promise<void> {
  const safeAvatar =
    profile.avatarUrl && !profile.avatarUrl.startsWith('data:')
      ? clip(profile.avatarUrl, 500)
      : undefined;

  const mutable: Record<string, unknown> = {
    name: clip(profile.name, 120, 'Pengguna Alexa'),
    email: clip(profile.email, 180, 'pengguna@alexa.app'),
    authMode: 'google',
    hasCompletedOnboarding: Boolean(profile.hasCompletedOnboarding),
    ...(safeAvatar ? { avatarUrl: safeAvatar } : {}),
  };

  await upsertDoc(
    uid,
    'private',
    'profile',
    {
      id: 'profile',
      userId: uid,
      ...mutable,
    },
    mutable
  );
}

export async function syncSettingsToCloud(uid: string, settings: FinancialSettings): Promise<void> {
  const sid = safeId(settings.id || `settings_${uid}`);
  const mutable: Record<string, unknown> = {
    theme: settings.theme,
    notificationsEnabled: Boolean(settings.notificationsEnabled),
    budgetWarningThreshold: Math.min(100, Math.max(10, Number(settings.budgetWarningThreshold) || 80)),
    reminderLeadDays: Math.min(30, Math.max(0, Number(settings.reminderLeadDays) || 3)),
    monthlyTargetSavingsRate: Math.min(100, Math.max(0, Number(settings.monthlyTargetSavingsRate) || 20)),
  };

  await upsertDoc(
    uid,
    'settings',
    sid,
    {
      id: sid,
      userId: uid,
      currency: 'IDR',
      language: 'id',
      ...mutable,
    },
    mutable
  );
}

export async function syncWalletToCloud(uid: string, wallet: Wallet): Promise<void> {
  const wid = safeId(wallet.id);
  const mutable: Record<string, unknown> = {
    name: clip(wallet.name, 80, 'Dompet'),
    type: wallet.type,
    balance: Number(wallet.balance) || 0,
    initialBalance: Number(wallet.initialBalance) || 0,
    color: clip(wallet.color, 20, '#6EC6FF'),
    isArchived: Boolean(wallet.isArchived),
    ...(wallet.note ? { note: clip(wallet.note, 300) } : {}),
  };

  await upsertDoc(uid, 'wallets', wid, { id: wid, userId: uid, ...mutable }, mutable);
}

export async function syncCategoryToCloud(uid: string, category: CategoryItem): Promise<void> {
  const cid = safeId(category.id);
  const subs = category.subcategories.slice(0, 50).map((s) => clip(s, 80, 'Umum'));
  const mutable: Record<string, unknown> = {
    name: clip(category.name, 80, 'Kategori'),
    subcategories: subs,
  };

  await upsertDoc(
    uid,
    'categories',
    cid,
    {
      id: cid,
      userId: uid,
      domain: category.domain,
      isCustom: Boolean(category.isCustom),
      ...mutable,
    },
    mutable
  );
}

export async function syncTransactionToCloud(uid: string, tx: Transaction): Promise<void> {
  const tid = safeId(tx.id);
  const safeAmount = Math.min(1_000_000_000_000, Math.max(1, Number(tx.amount) || 1));
  const mutable: Record<string, unknown> = {
    type: tx.type,
    amount: safeAmount,
    category: clip(tx.category, 80, 'Lainnya'),
    subcategory: clip(tx.subcategory, 80, 'Umum'),
    date: /^\d{4}-\d{2}-\d{2}$/.test(tx.date) ? tx.date : new Date().toISOString().slice(0, 10),
    time: /^\d{2}:\d{2}$/.test(tx.time) ? tx.time : '12:00',
    walletId: safeId(tx.walletId),
    ...(tx.toWalletId ? { toWalletId: safeId(tx.toWalletId) } : {}),
    ...(tx.savingsGoalId ? { savingsGoalId: safeId(tx.savingsGoalId) } : {}),
    ...(tx.debtId ? { debtId: safeId(tx.debtId) } : {}),
    ...(tx.receivableId ? { receivableId: safeId(tx.receivableId) } : {}),
    description: clip(tx.description || tx.subcategory || tx.category, 200, 'Transaksi'),
    ...(tx.notes ? { notes: clip(tx.notes, 500) } : {}),
    ...(tx.attachmentName ? { attachmentName: clip(tx.attachmentName, 160) } : {}),
    recurrence: tx.recurrence || 'none',
    ...(tx.isReminderActive !== undefined ? { isReminderActive: Boolean(tx.isReminderActive) } : {}),
    ...(tx.decisionReason ? { decisionReason: clip(tx.decisionReason, 80) } : {}),
    ...(tx.decisionReflection ? { decisionReflection: clip(tx.decisionReflection, 400) } : {}),
    syncStatus: 'synced_cloud',
  };

  await upsertDoc(uid, 'transactions', tid, { id: tid, userId: uid, ...mutable }, mutable);
}

export async function syncBudgetToCloud(uid: string, budget: Budget): Promise<void> {
  const bid = safeId(budget.id);
  const mutable: Record<string, unknown> = {
    name: clip(budget.name, 100, 'Anggaran'),
    period: budget.period,
    category: clip(budget.category, 80, 'Semua'),
    limitAmount: Math.min(1_000_000_000_000, Math.max(1, Number(budget.limitAmount) || 1)),
    ...(budget.startDate ? { startDate: clip(budget.startDate, 10) } : {}),
    ...(budget.endDate ? { endDate: clip(budget.endDate, 10) } : {}),
    alertEnabled: Boolean(budget.alertEnabled),
  };

  await upsertDoc(uid, 'budgets', bid, { id: bid, userId: uid, ...mutable }, mutable);
}

export async function syncSavingsGoalToCloud(uid: string, goal: SavingsGoal): Promise<void> {
  const gid = safeId(goal.id);
  const mutable: Record<string, unknown> = {
    name: clip(goal.name, 100, 'Target Tabungan'),
    category: clip(goal.category, 80, 'Dana darurat'),
    targetAmount: Math.max(1, Number(goal.targetAmount) || 1),
    currentAmount: Math.max(0, Number(goal.currentAmount) || 0),
    deadline: /^\d{4}-\d{2}-\d{2}$/.test(goal.deadline) ? goal.deadline : new Date().toISOString().slice(0, 10),
    contributions: (goal.contributions || []).slice(-100),
  };

  await upsertDoc(uid, 'savingsGoals', gid, { id: gid, userId: uid, ...mutable }, mutable);
}

export async function syncDebtToCloud(uid: string, debt: DebtItem): Promise<void> {
  const did = safeId(debt.id);
  const mutable: Record<string, unknown> = {
    name: clip(debt.name, 100, 'Utang'),
    category: clip(debt.category, 80, 'Cicilan'),
    lender: clip(debt.lender, 100, 'Pribadi'),
    totalAmount: Math.max(1, Number(debt.totalAmount) || 1),
    remainingAmount: Math.max(0, Number(debt.remainingAmount) || 0),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(debt.dueDate) ? debt.dueDate : new Date().toISOString().slice(0, 10),
    ...(debt.monthlyInstallment !== undefined ? { monthlyInstallment: Number(debt.monthlyInstallment) || 0 } : {}),
    status: debt.status,
    ...(debt.note ? { note: clip(debt.note, 300) } : {}),
  };

  await upsertDoc(uid, 'debts', did, { id: did, userId: uid, ...mutable }, mutable);
}

export async function syncReceivableToCloud(uid: string, rec: ReceivableItem): Promise<void> {
  const rid = safeId(rec.id);
  const mutable: Record<string, unknown> = {
    name: clip(rec.name, 100, 'Piutang'),
    category: clip(rec.category, 80, 'Piutang'),
    borrower: clip(rec.borrower, 100, 'Peminjam'),
    totalAmount: Math.max(1, Number(rec.totalAmount) || 1),
    remainingAmount: Math.max(0, Number(rec.remainingAmount) || 0),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(rec.dueDate) ? rec.dueDate : new Date().toISOString().slice(0, 10),
    status: rec.status,
    ...(rec.note ? { note: clip(rec.note, 300) } : {}),
  };

  await upsertDoc(uid, 'receivables', rid, { id: rid, userId: uid, ...mutable }, mutable);
}

export async function syncAssetToCloud(uid: string, asset: AssetItem): Promise<void> {
  const aid = safeId(asset.id);
  const mutable: Record<string, unknown> = {
    name: clip(asset.name, 100, 'Aset'),
    category: clip(asset.category, 80, 'Lainnya'),
    estimatedValue: Math.max(0, Number(asset.estimatedValue) || 0),
    acquisitionDate: /^\d{4}-\d{2}-\d{2}$/.test(asset.acquisitionDate)
      ? asset.acquisitionDate
      : new Date().toISOString().slice(0, 10),
    ...(asset.note ? { note: clip(asset.note, 300) } : {}),
  };

  await upsertDoc(uid, 'assets', aid, { id: aid, userId: uid, ...mutable }, mutable);
}

export async function syncInvestmentToCloud(uid: string, inv: InvestmentItem): Promise<void> {
  const iid = safeId(inv.id);
  const mutable: Record<string, unknown> = {
    name: clip(inv.name, 100, 'Investasi'),
    category: inv.category,
    units: Math.max(0, Number(inv.units) || 0),
    investedCapital: Math.max(0, Number(inv.investedCapital) || 0),
    currentValue: Math.max(0, Number(inv.currentValue) || 0),
    ...(inv.lastUpdatedNote ? { lastUpdatedNote: clip(inv.lastUpdatedNote, 300) } : {}),
  };

  await upsertDoc(uid, 'investments', iid, { id: iid, userId: uid, ...mutable }, mutable);
}

export async function syncReminderToCloud(uid: string, rem: ReminderItem): Promise<void> {
  const rid = safeId(rem.id);
  const mutable: Record<string, unknown> = {
    title: clip(rem.title, 120, 'Pengingat'),
    type: rem.type,
    amount: Math.max(0, Number(rem.amount) || 0),
    dueDate: /^\d{4}-\d{2}-\d{2}$/.test(rem.dueDate) ? rem.dueDate : new Date().toISOString().slice(0, 10),
    recurrence: rem.recurrence || 'none',
    isCompleted: Boolean(rem.isCompleted),
    ...(rem.walletId ? { walletId: safeId(rem.walletId) } : {}),
    ...(rem.note ? { note: clip(rem.note, 300) } : {}),
  };

  await upsertDoc(uid, 'reminders', rid, { id: rid, userId: uid, ...mutable }, mutable);
}

export async function pushEntireDatabaseToCloud(
  uid: string,
  db: UserFinancialDatabase
): Promise<void> {
  await syncProfileToCloud(uid, { ...db.profile, id: uid, authMode: 'google' });
  await syncSettingsToCloud(uid, { ...db.settings, userId: uid });

  await Promise.all([
    ...db.wallets.map((w) => syncWalletToCloud(uid, w)),
    ...db.categories.filter((c) => c.isCustom).map((c) => syncCategoryToCloud(uid, c)),
    ...db.transactions.map((t) => syncTransactionToCloud(uid, t)),
    ...db.budgets.map((b) => syncBudgetToCloud(uid, b)),
    ...db.savingsGoals.map((g) => syncSavingsGoalToCloud(uid, g)),
    ...db.debts.map((d) => syncDebtToCloud(uid, d)),
    ...db.receivables.map((r) => syncReceivableToCloud(uid, r)),
    ...db.assets.map((a) => syncAssetToCloud(uid, a)),
    ...db.investments.map((i) => syncInvestmentToCloud(uid, i)),
    ...db.reminders.map((m) => syncReminderToCloud(uid, m)),
  ]);
}

// ==================== REAL-TIME SNAPSHOT SUBSCRIPTION ====================
export interface CloudCallbacks {
  onProfile: (profile: UserProfile) => void;
  onSettings: (settings: FinancialSettings) => void;
  onWallets: (wallets: Wallet[]) => void;
  onCustomCategories: (cats: CategoryItem[]) => void;
  onTransactions: (txs: Transaction[], hasPendingWrites: boolean) => void;
  onBudgets: (budgets: Budget[]) => void;
  onSavingsGoals: (goals: SavingsGoal[]) => void;
  onDebts: (debts: DebtItem[]) => void;
  onReceivables: (recs: ReceivableItem[]) => void;
  onAssets: (assets: AssetItem[]) => void;
  onInvestments: (invs: InvestmentItem[]) => void;
  onReminders: (rems: ReminderItem[]) => void;
}

export function subscribeToCloudWorkspace(uid: string, cb: CloudCallbacks): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const profileRef = doc(firestoreDb, 'users', uid, 'private', 'profile');
  unsubs.push(
    onSnapshot(
      profileRef,
      (snap) => {
        if (!snap.exists()) return;
        knownRemoteKeys.add(keyOf(uid, 'private', 'profile'));
        const d = snap.data();
        cb.onProfile({
          id: uid,
          name: String(d.name || 'Pengguna Alexa'),
          email: String(d.email || ''),
          avatarUrl: typeof d.avatarUrl === 'string' ? d.avatarUrl : undefined,
          authMode: 'google',
          hasCompletedOnboarding: Boolean(d.hasCompletedOnboarding),
          createdAt: tsToIso(d.createdAt),
          updatedAt: tsToIso(d.updatedAt),
        });
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/private/profile`)
    )
  );

  const subCol = <T,>(
    colName: string,
    mapper: (raw: Record<string, unknown>, hasPending: boolean) => T,
    onData: (items: T[], hasPending: boolean) => void
  ) => {
    const ref = collection(firestoreDb, 'users', uid, colName);
    unsubs.push(
      onSnapshot(
        ref,
        { includeMetadataChanges: true },
        (snap) => {
          const items: T[] = [];
          snap.docs.forEach((docSnap) => {
            knownRemoteKeys.add(keyOf(uid, colName, docSnap.id));
            const raw = docSnap.data() as Record<string, unknown>;
            items.push(
              mapper(
                {
                  ...raw,
                  id: String(raw.id || docSnap.id),
                  userId: uid,
                  createdAt: tsToIso(raw.createdAt),
                  updatedAt: tsToIso(raw.updatedAt),
                },
                docSnap.metadata.hasPendingWrites
              )
            );
          });
          onData(items, snap.metadata.hasPendingWrites);
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/${colName}`)
      )
    );
  };

  subCol<FinancialSettings>(
    'settings',
    (raw) => raw as unknown as FinancialSettings,
    (items) => {
      if (items[0]) cb.onSettings(items[0]);
    }
  );
  subCol<Wallet>('wallets', (raw) => raw as unknown as Wallet, (items) => cb.onWallets(items));
  subCol<CategoryItem>(
    'categories',
    (raw) => raw as unknown as CategoryItem,
    (items) => cb.onCustomCategories(items)
  );
  subCol<Transaction>(
    'transactions',
    (raw, pending) => ({
      ...(raw as unknown as Transaction),
      syncStatus: pending ? 'pending_cloud' : 'synced_cloud',
    }),
    (items, pending) => cb.onTransactions(items, pending)
  );
  subCol<Budget>('budgets', (raw) => raw as unknown as Budget, (items) => cb.onBudgets(items));
  subCol<SavingsGoal>('savingsGoals', (raw) => raw as unknown as SavingsGoal, (items) => cb.onSavingsGoals(items));
  subCol<DebtItem>('debts', (raw) => raw as unknown as DebtItem, (items) => cb.onDebts(items));
  subCol<ReceivableItem>('receivables', (raw) => raw as unknown as ReceivableItem, (items) => cb.onReceivables(items));
  subCol<AssetItem>('assets', (raw) => raw as unknown as AssetItem, (items) => cb.onAssets(items));
  subCol<InvestmentItem>('investments', (raw) => raw as unknown as InvestmentItem, (items) => cb.onInvestments(items));
  subCol<ReminderItem>('reminders', (raw) => raw as unknown as ReminderItem, (items) => cb.onReminders(items));

  return () => {
    unsubs.forEach((u) => u());
  };
}
