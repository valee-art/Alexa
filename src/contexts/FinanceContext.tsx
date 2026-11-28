import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  analyzeFinancialDNA,
  calculateAurevaIndex,
  calculateNetWorth,
  calculatePeriodSummary,
  FinancialDNAProfile,
  generateAlexaIntelligence,
  reconcileWalletsFromTransactions,
} from '../calculations/financeEngine';
import { auth, firestoreDb, googleProvider } from '../firebase';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  clearKnownRemoteKeys,
  deleteCloudDoc,
  pushEntireDatabaseToCloud,
  subscribeToCloudWorkspace,
  syncAssetToCloud,
  syncBudgetToCloud,
  syncCategoryToCloud,
  syncDebtToCloud,
  syncInvestmentToCloud,
  syncProfileToCloud,
  syncReceivableToCloud,
  syncReminderToCloud,
  syncSavingsGoalToCloud,
  syncSettingsToCloud,
  syncTransactionToCloud,
  syncWalletToCloud,
} from '../storage/cloudSync';
import {
  buildDefaultCategories,
  buildSampleDatabaseForUser,
  createEmptyDatabaseForUser,
  createLocalAccount,
  deleteLocalAccount,
  ensureInitialSession,
  listLocalProfiles,
  loadUserDatabase,
  saveUserDatabase,
  setActiveUserId,
} from '../storage/localDatabase';
import {
  AlexaInsightItem,
  AssetItem,
  AurevaIndexResult,
  Budget,
  CategoryDomain,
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
import { generateId, getCurrentTimeHHMM, getMonthKey, getTodayISO } from '../utils/formatters';
import { REGION_CHANGE_EVENT } from '../utils/regionTime';

export interface ToastMessage {
  id: string;
  type: 'success' | 'info' | 'error';
  message: string;
}

interface FinanceContextValue {
  db: UserFinancialDatabase;
  profiles: UserProfile[];
  isOnline: boolean;
  cloudUser: User | null;
  authReady: boolean;
  syncingCloud: boolean;
  hasPendingCloudWrites: boolean;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (message: string, type?: ToastMessage['type']) => void;

  // Derived summaries
  todayISO: string;
  netSummary: ReturnType<typeof calculateNetWorth>;
  monthlySummary: ReturnType<typeof calculatePeriodSummary>;
  aurevaIndex: AurevaIndexResult;
  financialDNA: FinancialDNAProfile;
  intelligence: AlexaInsightItem[];

  // Cloud Auth & Sync actions
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  syncNowToCloud: () => Promise<void>;

  // Account & Profile actions
  updateProfile: (patch: Partial<Pick<UserProfile, 'name' | 'email' | 'avatarUrl' | 'hasCompletedOnboarding'>>) => void;
  updateSettings: (patch: Partial<FinancialSettings>) => void;
  switchAccount: (userId: string) => void;
  registerAccount: (name: string, email: string) => void;
  deleteCurrentAccount: () => void;
  loadSampleData: () => void;
  resetAllUserData: () => void;
  importJsonBackup: (jsonText: string) => boolean;

  // Wallets
  addWallet: (input: Omit<Wallet, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'balance'>) => Wallet;
  updateWallet: (id: string, patch: Partial<Wallet>) => void;
  reconcileWalletBalance: (id: string, actualBalance: number) => void;
  toggleArchiveWallet: (id: string) => void;

  // Transactions
  addTransaction: (input: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'syncStatus'>) => void;
  updateTransaction: (id: string, patch: Partial<Transaction>) => void;
  deleteTransaction: (id: string) => void;

  // Categories
  addCustomCategory: (domain: CategoryDomain, name: string, subcategories: string[]) => void;
  addSubcategory: (categoryId: string, subcategoryName: string) => void;

  // Budgets
  addBudget: (input: Omit<Budget, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  updateBudget: (id: string, patch: Partial<Budget>) => void;
  deleteBudget: (id: string) => void;

  // Savings Goals
  addSavingsGoal: (input: Omit<SavingsGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'contributions'>) => void;
  updateSavingsGoal: (id: string, patch: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  allocateToSavingsGoal: (goalId: string, walletId: string, amount: number, note?: string) => void;

  // Debts & Receivables
  addDebt: (input: Omit<DebtItem, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status'>) => void;
  payDebt: (debtId: string, walletId: string, amount: number, note?: string) => void;
  deleteDebt: (id: string) => void;
  addReceivable: (input: Omit<ReceivableItem, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status'>) => void;
  receiveReceivableReturn: (receivableId: string, walletId: string, amount: number, note?: string) => void;
  deleteReceivable: (id: string) => void;

  // Assets & Investments
  addAsset: (input: Omit<AssetItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  updateAsset: (id: string, patch: Partial<AssetItem>) => void;
  deleteAsset: (id: string) => void;
  addInvestment: (input: Omit<InvestmentItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  updateInvestment: (id: string, patch: Partial<InvestmentItem>) => void;
  deleteInvestment: (id: string) => void;

  // Reminders
  addReminder: (input: Omit<ReminderItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  toggleReminderCompleted: (id: string) => void;
  deleteReminder: (id: string) => void;
}

const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

export const FinanceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<UserFinancialDatabase>(() => ensureInitialSession());
  const [profiles, setProfiles] = useState<UserProfile[]>(() => listLocalProfiles());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncingCloud, setSyncingCloud] = useState(false);
  const [hasPendingCloudWrites, setHasPendingCloudWrites] = useState(false);

  const isOnline = useOnlineStatus();
  const [todayISO, setTodayISO] = useState<string>(() => getTodayISO());
  useEffect(() => {
    const refreshToday = () => setTodayISO(getTodayISO());
    const interval = setInterval(refreshToday, 60_000);
    window.addEventListener(REGION_CHANGE_EVENT, refreshToday);
    return () => {
      clearInterval(interval);
      window.removeEventListener(REGION_CHANGE_EVENT, refreshToday);
    };
  }, []);
  const dbRef = useRef(db);
  dbRef.current = db;

  const cloudUid = cloudUser?.uid && cloudUser.emailVerified ? cloudUser.uid : null;

  const notify = useCallback((message: string, type: ToastMessage['type'] = 'success') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Commit state synchronously to React + localStorage
  const commitDb = useCallback(
    (updater: (prev: UserFinancialDatabase) => UserFinancialDatabase): UserFinancialDatabase => {
      let computedFinal = dbRef.current;
      setDb((prev) => {
        const next = updater(prev);
        const reconciledWallets = reconcileWalletsFromTransactions(next.wallets, next.transactions);
        const finalDb: UserFinancialDatabase = {
          ...next,
          wallets: reconciledWallets,
          lastLocalSaveAt: new Date().toISOString(),
        };
        saveUserDatabase(finalDb);
        setProfiles(listLocalProfiles());
        computedFinal = finalDb;
        return finalDb;
      });
      return computedFinal;
    },
    []
  );

  // Merge cloud snapshot without echoing back to Firestore
  const applyCloudPatch = useCallback((patcher: (prev: UserFinancialDatabase) => UserFinancialDatabase) => {
    setDb((prev) => {
      const next = patcher(prev);
      const reconciledWallets = reconcileWalletsFromTransactions(next.wallets, next.transactions);
      const finalDb: UserFinancialDatabase = {
        ...next,
        wallets: reconciledWallets,
        lastLocalSaveAt: new Date().toISOString(),
      };
      saveUserDatabase(finalDb);
      setProfiles(listLocalProfiles());
      return finalDb;
    });
  }, []);

  const runCloudTask = useCallback((task: () => Promise<void>) => {
    void task().catch((err) => {
      console.error('Sinkronisasi cloud tertunda/gagal:', err);
    });
  }, []);

  // Listen to Firebase Auth state & subscribe to Firestore offline-capable cache/listeners
  useEffect(() => {
    let unsubFirestore: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (unsubFirestore) {
        unsubFirestore();
        unsubFirestore = null;
      }

      setCloudUser(user);
      setAuthReady(true);

      if (!user || !user.emailVerified) {
        clearKnownRemoteKeys();
        setHasPendingCloudWrites(false);
        return;
      }

      const uid = user.uid;
      const now = new Date().toISOString();
      const cached = loadUserDatabase(uid);

      if (cached) {
        setActiveUserId(uid);
        setDb(cached);
        setProfiles(listLocalProfiles());
      } else {
        const baseProfile: UserProfile = {
          id: uid,
          name: user.displayName || 'Pengguna Alexa',
          email: user.email || '',
          avatarUrl: user.photoURL || '/src/assets/images/avatar_celestial_profile_1795850801879.jpg',
          authMode: 'google',
          hasCompletedOnboarding: false,
          createdAt: now,
          updatedAt: now,
        };
        const fresh = createEmptyDatabaseForUser(baseProfile);
        saveUserDatabase(fresh);
        setActiveUserId(uid);
        setDb(fresh);
        setProfiles(listLocalProfiles());
      }

      // Check whether remote profile already exists; if brand new, push initial profile
      try {
        const profileSnap = await getDoc(doc(firestoreDb, 'users', uid, 'private', 'profile'));
        if (!profileSnap.exists()) {
          const current = loadUserDatabase(uid) || dbRef.current;
          const prepared: UserFinancialDatabase = {
            ...current,
            profile: {
              ...current.profile,
              id: uid,
              name: user.displayName || current.profile.name,
              email: user.email || current.profile.email,
              avatarUrl: user.photoURL || current.profile.avatarUrl,
              authMode: 'google',
              updatedAt: now,
            },
          };
          await pushEntireDatabaseToCloud(uid, prepared);
        }
      } catch (err) {
        console.warn('Membaca profil cloud dalam mode offline/tertunda:', err);
      }

      unsubFirestore = subscribeToCloudWorkspace(uid, {
        onProfile: (profile) =>
          applyCloudPatch((prev) => ({
            ...prev,
            profile: {
              ...profile,
              avatarUrl:
                prev.profile.avatarUrl?.startsWith('data:')
                  ? prev.profile.avatarUrl
                  : profile.avatarUrl || prev.profile.avatarUrl,
            },
          })),
        onSettings: (settings) => applyCloudPatch((prev) => ({ ...prev, settings })),
        onWallets: (wallets) => applyCloudPatch((prev) => ({ ...prev, wallets })),
        onCustomCategories: (customCats) =>
          applyCloudPatch((prev) => ({
            ...prev,
            categories: [
              ...buildDefaultCategories(uid),
              ...customCats.filter((c) => c.isCustom),
            ],
          })),
        onTransactions: (transactions, pending) => {
          setHasPendingCloudWrites(pending);
          applyCloudPatch((prev) => {
            const localAttachmentMap = new Map(
              prev.transactions
                .filter((t) => t.attachmentDataUrl)
                .map((t) => [t.id, t.attachmentDataUrl])
            );
            return {
              ...prev,
              transactions: transactions
                .map((t) => ({
                  ...t,
                  attachmentDataUrl: localAttachmentMap.get(t.id),
                }))
                .sort((a, b) => `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)),
            };
          });
        },
        onBudgets: (budgets) => applyCloudPatch((prev) => ({ ...prev, budgets })),
        onSavingsGoals: (savingsGoals) => applyCloudPatch((prev) => ({ ...prev, savingsGoals })),
        onDebts: (debts) => applyCloudPatch((prev) => ({ ...prev, debts })),
        onReceivables: (receivables) => applyCloudPatch((prev) => ({ ...prev, receivables })),
        onAssets: (assets) => applyCloudPatch((prev) => ({ ...prev, assets })),
        onInvestments: (investments) => applyCloudPatch((prev) => ({ ...prev, investments })),
        onReminders: (reminders) => applyCloudPatch((prev) => ({ ...prev, reminders })),
      });
    });

    return () => {
      unsubAuth();
      if (unsubFirestore) unsubFirestore();
    };
  }, [applyCloudPatch]);

  // Sign in with Google & migrate/merge offline local records created before login
  const signInWithGoogle = useCallback(async () => {
    if (!isOnline) {
      notify('Koneksi internet diperlukan untuk masuk pertama kali dengan Google. Anda tetap dapat mencatat secara offline.', 'info');
      return;
    }

    const preLoginLocalDb = dbRef.current;
    setSyncingCloud(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      if (!user || !user.emailVerified) {
        notify('Email akun Google belum terverifikasi.', 'error');
        return;
      }

      const uid = user.uid;
      const now = new Date().toISOString();
      const hasOfflineData =
        preLoginLocalDb.profile.authMode === 'local' &&
        (preLoginLocalDb.wallets.length > 0 ||
          preLoginLocalDb.transactions.length > 0 ||
          preLoginLocalDb.budgets.length > 0 ||
          preLoginLocalDb.savingsGoals.length > 0);

      if (hasOfflineData) {
        const merged: UserFinancialDatabase = {
          ...preLoginLocalDb,
          profile: {
            ...preLoginLocalDb.profile,
            id: uid,
            name: user.displayName || preLoginLocalDb.profile.name,
            email: user.email || preLoginLocalDb.profile.email,
            avatarUrl: user.photoURL || preLoginLocalDb.profile.avatarUrl,
            authMode: 'google',
            updatedAt: now,
          },
          settings: { ...preLoginLocalDb.settings, id: `settings_${uid}`, userId: uid },
          wallets: preLoginLocalDb.wallets.map((w) => ({ ...w, userId: uid })),
          categories: preLoginLocalDb.categories.map((c) => ({ ...c, userId: uid })),
          transactions: preLoginLocalDb.transactions.map((t) => ({
            ...t,
            userId: uid,
            syncStatus: 'synced_cloud',
          })),
          budgets: preLoginLocalDb.budgets.map((b) => ({ ...b, userId: uid })),
          savingsGoals: preLoginLocalDb.savingsGoals.map((g) => ({ ...g, userId: uid })),
          debts: preLoginLocalDb.debts.map((d) => ({ ...d, userId: uid })),
          receivables: preLoginLocalDb.receivables.map((r) => ({ ...r, userId: uid })),
          assets: preLoginLocalDb.assets.map((a) => ({ ...a, userId: uid })),
          investments: preLoginLocalDb.investments.map((i) => ({ ...i, userId: uid })),
          reminders: preLoginLocalDb.reminders.map((m) => ({ ...m, userId: uid })),
        };
        saveUserDatabase(merged);
        setActiveUserId(uid);
        setDb(merged);
        await pushEntireDatabaseToCloud(uid, merged);
        notify('Akun Google terhubung dan catatan offline Anda berhasil disinkronkan ke cloud.');
      } else {
        notify(`Masuk sebagai ${user.displayName || user.email}. Sinkronisasi cloud aktif.`);
      }
    } catch (error) {
      console.error('Gagal masuk Google:', error);
      const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code?: unknown }).code) : '';
      if (code === 'auth/popup-blocked') {
        notify('Pop-up login Google diblokir browser. Izinkan pop-up lalu coba lagi.', 'error');
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        notify('Login Google dibatalkan.', 'info');
      } else if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
        notify(
          `Domain "${host}" belum diizinkan di Firebase Console (Authentication → Settings → Authorized domains).`,
          'error'
        );
      } else if (code === 'auth/network-request-failed') {
        notify('Koneksi internet terputus saat menghubungkan akun Google.', 'error');
      } else {
        notify('Gagal menghubungkan akun Google ke Firebase. Coba lagi sebentar lagi.', 'error');
      }
    } finally {
      setSyncingCloud(false);
    }
  }, [isOnline, notify]);

  const signOutGoogle = useCallback(async () => {
    try {
      await signOut(auth);
      clearKnownRemoteKeys();
      const localProfiles = listLocalProfiles().filter((p) => p.authMode === 'local');
      if (localProfiles[0]) {
        const localDb = loadUserDatabase(localProfiles[0].id);
        if (localDb) {
          setActiveUserId(localDb.profile.id);
          setDb(localDb);
        }
      } else {
        const guest = ensureInitialSession();
        setDb(guest);
      }
      setProfiles(listLocalProfiles());
      notify('Keluar dari akun cloud. Aplikasi tetap dapat digunakan dalam mode offline.', 'info');
    } catch {
      notify('Gagal keluar dari akun Google.', 'error');
    }
  }, [notify]);

  const syncNowToCloud = useCallback(async () => {
    if (!cloudUid) {
      notify('Masuk dengan akun Google terlebih dahulu untuk sinkronisasi cloud.', 'info');
      return;
    }
    if (!isOnline) {
      notify('Perangkat sedang offline. Perubahan tersimpan lokal dan akan otomatis tersinkron saat terhubung internet.', 'info');
      return;
    }
    setSyncingCloud(true);
    try {
      await pushEntireDatabaseToCloud(cloudUid, dbRef.current);
      notify('Seluruh data keuangan berhasil disinkronkan ke cloud.');
    } catch {
      notify('Sebagian data belum dapat disinkronkan. Coba lagi saat koneksi stabil.', 'error');
    } finally {
      setSyncingCloud(false);
    }
  }, [cloudUid, isOnline, notify]);

  // Saat online kembali untuk mode lokal non-login, tandai status lokal
  useEffect(() => {
    if (!cloudUid && isOnline && db.transactions.some((t) => t.syncStatus === 'pending_cloud')) {
      commitDb((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) => ({ ...t, syncStatus: 'synced_local' })),
      }));
    }
  }, [cloudUid, isOnline, db.transactions, commitDb]);

  const currentMonthKey = todayISO.slice(0, 7);
  const currentMonthTransactions = useMemo(
    () => db.transactions.filter((t) => getMonthKey(t.date) === currentMonthKey),
    [db.transactions, currentMonthKey]
  );

  const monthlySummary = useMemo(
    () => calculatePeriodSummary(currentMonthTransactions),
    [currentMonthTransactions]
  );

  const netSummary = useMemo(
    () =>
      calculateNetWorth({
        wallets: db.wallets,
        savingsGoals: db.savingsGoals,
        assets: db.assets,
        investments: db.investments,
        debts: db.debts,
        receivables: db.receivables,
      }),
    [db.wallets, db.savingsGoals, db.assets, db.investments, db.debts, db.receivables]
  );

  const aurevaIndex = useMemo(
    () =>
      calculateAurevaIndex({
        transactions: db.transactions,
        budgets: db.budgets,
        savingsGoals: db.savingsGoals,
        referenceDateISO: todayISO,
      }),
    [db.transactions, db.budgets, db.savingsGoals, todayISO]
  );

  const financialDNA = useMemo(
    () => analyzeFinancialDNA(db.transactions, todayISO),
    [db.transactions, todayISO]
  );

  const intelligence = useMemo(
    () =>
      generateAlexaIntelligence({
        transactions: db.transactions,
        budgets: db.budgets,
        savingsGoals: db.savingsGoals,
        reminders: db.reminders,
        referenceDateISO: todayISO,
      }),
    [db.transactions, db.budgets, db.savingsGoals, db.reminders, todayISO]
  );

  // Account & Settings
  const updateProfile = useCallback(
    (patch: Partial<Pick<UserProfile, 'name' | 'email' | 'avatarUrl' | 'hasCompletedOnboarding'>>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...patch, updatedAt: new Date().toISOString() },
      }));
      if (cloudUid) {
        runCloudTask(() => syncProfileToCloud(cloudUid, updated.profile));
      }
      notify('Profil pengguna berhasil diperbarui.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const updateSettings = useCallback(
    (patch: Partial<FinancialSettings>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch, updatedAt: new Date().toISOString() },
      }));
      if (cloudUid) {
        runCloudTask(() => syncSettingsToCloud(cloudUid, updated.settings));
      }
      notify('Pengaturan berhasil disimpan.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const switchAccount = useCallback(
    (userId: string) => {
      const target = loadUserDatabase(userId);
      if (target) {
        setActiveUserId(userId);
        setDb(target);
        setProfiles(listLocalProfiles());
        notify(`Berhasil beralih ke akun ${target.profile.name}.`, 'info');
      }
    },
    [notify]
  );

  const registerAccount = useCallback(
    (name: string, email: string) => {
      const created = createLocalAccount(name, email);
      setDb(created);
      setProfiles(listLocalProfiles());
      notify(`Akun lokal "${created.profile.name}" berhasil dibuat.`);
    },
    [notify]
  );

  const deleteCurrentAccount = useCallback(() => {
    const deletingId = db.profile.id;
    deleteLocalAccount(deletingId);
    const nextDb = ensureInitialSession();
    setDb(nextDb);
    setProfiles(listLocalProfiles());
    notify('Akun dan data lokal terkait telah dihapus.', 'info');
  }, [db.profile.id, notify]);

  const loadSampleData = useCallback(() => {
    const sample = buildSampleDatabaseForUser(db.profile);
    const reconciled: UserFinancialDatabase = {
      ...sample,
      wallets: reconcileWalletsFromTransactions(sample.wallets, sample.transactions),
    };
    saveUserDatabase(reconciled);
    setDb(reconciled);
    setProfiles(listLocalProfiles());
    if (cloudUid) {
      runCloudTask(() => pushEntireDatabaseToCloud(cloudUid, reconciled));
    }
    notify('Data contoh berhasil dimuat untuk eksplorasi.');
  }, [cloudUid, db.profile, notify, runCloudTask]);

  const resetAllUserData = useCallback(() => {
    const oldDb = dbRef.current;
    const empty = createEmptyDatabaseForUser({
      ...db.profile,
      hasCompletedOnboarding: true,
      updatedAt: new Date().toISOString(),
    });
    saveUserDatabase(empty);
    setDb(empty);
    if (cloudUid) {
      runCloudTask(async () => {
        await Promise.all([
          ...oldDb.wallets.map((w) => deleteCloudDoc(cloudUid, 'wallets', w.id)),
          ...oldDb.transactions.map((t) => deleteCloudDoc(cloudUid, 'transactions', t.id)),
          ...oldDb.budgets.map((b) => deleteCloudDoc(cloudUid, 'budgets', b.id)),
          ...oldDb.savingsGoals.map((g) => deleteCloudDoc(cloudUid, 'savingsGoals', g.id)),
          ...oldDb.debts.map((d) => deleteCloudDoc(cloudUid, 'debts', d.id)),
          ...oldDb.receivables.map((r) => deleteCloudDoc(cloudUid, 'receivables', r.id)),
          ...oldDb.assets.map((a) => deleteCloudDoc(cloudUid, 'assets', a.id)),
          ...oldDb.investments.map((i) => deleteCloudDoc(cloudUid, 'investments', i.id)),
          ...oldDb.reminders.map((m) => deleteCloudDoc(cloudUid, 'reminders', m.id)),
        ]);
      });
    }
    notify('Seluruh data transaksi dan dompet telah dikosongkan.', 'info');
  }, [cloudUid, db.profile, notify, runCloudTask]);

  const importJsonBackup = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as UserFinancialDatabase;
        if (!parsed || !parsed.profile || !Array.isArray(parsed.wallets) || !Array.isArray(parsed.transactions)) {
          notify('Format berkas cadangan tidak valid.', 'error');
          return false;
        }
        const uid = db.profile.id;
        const migrated: UserFinancialDatabase = {
          ...parsed,
          profile: {
            ...parsed.profile,
            id: uid,
            authMode: db.profile.authMode,
            updatedAt: new Date().toISOString(),
          },
          wallets: reconcileWalletsFromTransactions(
            parsed.wallets.map((w) => ({ ...w, userId: uid })),
            parsed.transactions.map((t) => ({ ...t, userId: uid }))
          ),
          transactions: parsed.transactions.map((t) => ({ ...t, userId: uid })),
          budgets: (parsed.budgets || []).map((b) => ({ ...b, userId: uid })),
          savingsGoals: (parsed.savingsGoals || []).map((g) => ({ ...g, userId: uid })),
          debts: (parsed.debts || []).map((d) => ({ ...d, userId: uid })),
          receivables: (parsed.receivables || []).map((r) => ({ ...r, userId: uid })),
          assets: (parsed.assets || []).map((a) => ({ ...a, userId: uid })),
          investments: (parsed.investments || []).map((i) => ({ ...i, userId: uid })),
          reminders: (parsed.reminders || []).map((m) => ({ ...m, userId: uid })),
        };
        saveUserDatabase(migrated);
        setDb(migrated);
        if (cloudUid) {
          runCloudTask(() => pushEntireDatabaseToCloud(cloudUid, migrated));
        }
        notify('Data cadangan berhasil dipulihkan.');
        return true;
      } catch {
        notify('Gagal membaca berkas JSON cadangan.', 'error');
        return false;
      }
    },
    [cloudUid, db.profile.authMode, db.profile.id, notify, runCloudTask]
  );

  // Wallets
  const addWallet = useCallback(
    (input: Omit<Wallet, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'balance'>) => {
      const now = new Date().toISOString();
      const wallet: Wallet = {
        ...input,
        id: generateId('wal'),
        userId: db.profile.id,
        balance: input.initialBalance,
        createdAt: now,
        updatedAt: now,
      };
      const updated = commitDb((prev) => ({
        ...prev,
        profile: { ...prev.profile, hasCompletedOnboarding: true },
        wallets: [...prev.wallets, wallet],
      }));
      if (cloudUid) {
        const syncedWallet = updated.wallets.find((w) => w.id === wallet.id) || wallet;
        runCloudTask(async () => {
          await syncWalletToCloud(cloudUid, syncedWallet);
          await syncProfileToCloud(cloudUid, updated.profile);
        });
      }
      notify(`Dompet "${wallet.name}" berhasil ditambahkan.`);
      return wallet;
    },
    [cloudUid, commitDb, db.profile.id, notify, runCloudTask]
  );

  const updateWallet = useCallback(
    (id: string, patch: Partial<Wallet>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        wallets: prev.wallets.map((w) =>
          w.id === id ? { ...w, ...patch, updatedAt: new Date().toISOString() } : w
        ),
      }));
      if (cloudUid) {
        const target = updated.wallets.find((w) => w.id === id);
        if (target) runCloudTask(() => syncWalletToCloud(cloudUid, target));
      }
      notify('Perubahan dompet berhasil disimpan.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const reconcileWalletBalance = useCallback(
    (id: string, actualBalance: number) => {
      const updated = commitDb((prev) => {
        const target = prev.wallets.find((w) => w.id === id);
        if (!target) return prev;
        const delta = actualBalance - target.balance;
        return {
          ...prev,
          wallets: prev.wallets.map((w) =>
            w.id === id
              ? {
                  ...w,
                  initialBalance: w.initialBalance + delta,
                  updatedAt: new Date().toISOString(),
                }
              : w
          ),
        };
      });
      if (cloudUid) {
        const target = updated.wallets.find((w) => w.id === id);
        if (target) runCloudTask(() => syncWalletToCloud(cloudUid, target));
      }
      notify('Rekonsiliasi saldo dompet berhasil dilakukan.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const toggleArchiveWallet = useCallback(
    (id: string) => {
      const updated = commitDb((prev) => ({
        ...prev,
        wallets: prev.wallets.map((w) =>
          w.id === id ? { ...w, isArchived: !w.isArchived, updatedAt: new Date().toISOString() } : w
        ),
      }));
      if (cloudUid) {
        const target = updated.wallets.find((w) => w.id === id);
        if (target) runCloudTask(() => syncWalletToCloud(cloudUid, target));
      }
      notify('Status arsip dompet diperbarui.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  // Transactions
  const addTransaction = useCallback(
    (input: Omit<Transaction, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'syncStatus'>) => {
      const now = new Date().toISOString();
      const tx: Transaction = {
        ...input,
        id: generateId('tx'),
        userId: db.profile.id,
        syncStatus: cloudUid ? (isOnline ? 'synced_cloud' : 'pending_cloud') : isOnline ? 'synced_local' : 'pending_cloud',
        createdAt: now,
        updatedAt: now,
      };
      const updated = commitDb((prev) => {
        let savingsGoals = prev.savingsGoals;
        if (tx.type === 'savings_allocation' && tx.savingsGoalId) {
          savingsGoals = savingsGoals.map((g) =>
            g.id === tx.savingsGoalId
              ? {
                  ...g,
                  currentAmount: g.currentAmount + tx.amount,
                  contributions: [
                    ...g.contributions,
                    { id: generateId('cnt'), amount: tx.amount, date: tx.date, walletId: tx.walletId, note: tx.description },
                  ],
                  updatedAt: now,
                }
              : g
          );
        }

        let debts = prev.debts;
        if (tx.type === 'debt_payment' && tx.debtId) {
          debts = debts.map((d) => {
            if (d.id !== tx.debtId) return d;
            const rem = Math.max(0, d.remainingAmount - tx.amount);
            return { ...d, remainingAmount: rem, status: rem === 0 ? 'paid' : 'active', updatedAt: now };
          });
        }

        let receivables = prev.receivables;
        if (tx.type === 'receivable_return' && tx.receivableId) {
          receivables = receivables.map((r) => {
            if (r.id !== tx.receivableId) return r;
            const rem = Math.max(0, r.remainingAmount - tx.amount);
            return { ...r, remainingAmount: rem, status: rem === 0 ? 'settled' : 'active', updatedAt: now };
          });
        }

        return {
          ...prev,
          profile: { ...prev.profile, hasCompletedOnboarding: true },
          transactions: [tx, ...prev.transactions],
          savingsGoals,
          debts,
          receivables,
        };
      });

      if (cloudUid) {
        runCloudTask(async () => {
          await syncTransactionToCloud(cloudUid, tx);
          const affectedWallets = updated.wallets.filter(
            (w) => w.id === tx.walletId || (tx.toWalletId && w.id === tx.toWalletId)
          );
          await Promise.all(affectedWallets.map((w) => syncWalletToCloud(cloudUid, w)));
          if (tx.savingsGoalId) {
            const g = updated.savingsGoals.find((item) => item.id === tx.savingsGoalId);
            if (g) await syncSavingsGoalToCloud(cloudUid, g);
          }
          if (tx.debtId) {
            const d = updated.debts.find((item) => item.id === tx.debtId);
            if (d) await syncDebtToCloud(cloudUid, d);
          }
          if (tx.receivableId) {
            const r = updated.receivables.find((item) => item.id === tx.receivableId);
            if (r) await syncReceivableToCloud(cloudUid, r);
          }
        });
      }

      notify(
        isOnline
          ? 'Transaksi berhasil dicatat.'
          : 'Transaksi tersimpan di perangkat (offline) dan siap disinkronkan saat ada internet.'
      );
    },
    [cloudUid, commitDb, db.profile.id, isOnline, notify, runCloudTask]
  );

  const updateTransaction = useCallback(
    (id: string, patch: Partial<Transaction>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) =>
          t.id === id ? { ...t, ...patch, updatedAt: new Date().toISOString() } : t
        ),
      }));
      if (cloudUid) {
        const target = updated.transactions.find((t) => t.id === id);
        if (target) {
          runCloudTask(async () => {
            await syncTransactionToCloud(cloudUid, target);
            const affectedWallets = updated.wallets.filter(
              (w) => w.id === target.walletId || (target.toWalletId && w.id === target.toWalletId)
            );
            await Promise.all(affectedWallets.map((w) => syncWalletToCloud(cloudUid, w)));
          });
        }
      }
      notify('Transaksi berhasil diperbarui.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      const targetBefore = dbRef.current.transactions.find((t) => t.id === id);
      const updated = commitDb((prev) => {
        const target = prev.transactions.find((t) => t.id === id);
        if (!target) return prev;

        const now = new Date().toISOString();
        let savingsGoals = prev.savingsGoals;
        if (target.type === 'savings_allocation' && target.savingsGoalId) {
          savingsGoals = savingsGoals.map((g) =>
            g.id === target.savingsGoalId
              ? { ...g, currentAmount: Math.max(0, g.currentAmount - target.amount), updatedAt: now }
              : g
          );
        }

        let debts = prev.debts;
        if (target.type === 'debt_payment' && target.debtId) {
          debts = debts.map((d) => {
            if (d.id !== target.debtId) return d;
            const rem = Math.min(d.totalAmount, d.remainingAmount + target.amount);
            return { ...d, remainingAmount: rem, status: rem > 0 ? 'active' : 'paid', updatedAt: now };
          });
        }

        let receivables = prev.receivables;
        if (target.type === 'receivable_return' && target.receivableId) {
          receivables = receivables.map((r) => {
            if (r.id !== target.receivableId) return r;
            const rem = Math.min(r.totalAmount, r.remainingAmount + target.amount);
            return { ...r, remainingAmount: rem, status: rem > 0 ? 'active' : 'settled', updatedAt: now };
          });
        }

        return {
          ...prev,
          transactions: prev.transactions.filter((t) => t.id !== id),
          savingsGoals,
          debts,
          receivables,
        };
      });

      if (cloudUid && targetBefore) {
        runCloudTask(async () => {
          await deleteCloudDoc(cloudUid, 'transactions', id);
          const affectedWallets = updated.wallets.filter(
            (w) => w.id === targetBefore.walletId || (targetBefore.toWalletId && w.id === targetBefore.toWalletId)
          );
          await Promise.all(affectedWallets.map((w) => syncWalletToCloud(cloudUid, w)));
          if (targetBefore.savingsGoalId) {
            const g = updated.savingsGoals.find((item) => item.id === targetBefore.savingsGoalId);
            if (g) await syncSavingsGoalToCloud(cloudUid, g);
          }
          if (targetBefore.debtId) {
            const d = updated.debts.find((item) => item.id === targetBefore.debtId);
            if (d) await syncDebtToCloud(cloudUid, d);
          }
          if (targetBefore.receivableId) {
            const r = updated.receivables.find((item) => item.id === targetBefore.receivableId);
            if (r) await syncReceivableToCloud(cloudUid, r);
          }
        });
      }
      notify('Transaksi dihapus dan saldo telah direkonsiliasi.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  // Categories
  const addCustomCategory = useCallback(
    (domain: CategoryDomain, name: string, subcategories: string[]) => {
      const now = new Date().toISOString();
      const newId = generateId('cat');
      const updated = commitDb((prev) => ({
        ...prev,
        categories: [
          ...prev.categories,
          {
            id: newId,
            userId: prev.profile.id,
            domain,
            name: name.trim(),
            subcategories: subcategories.length > 0 ? subcategories : ['Umum'],
            isCustom: true,
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
      if (cloudUid) {
        const created = updated.categories.find((c) => c.id === newId);
        if (created) runCloudTask(() => syncCategoryToCloud(cloudUid, created));
      }
      notify(`Kategori "${name}" berhasil ditambahkan.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const addSubcategory = useCallback(
    (categoryId: string, subcategoryName: string) => {
      const trimmed = subcategoryName.trim();
      if (!trimmed) return;
      const updated = commitDb((prev) => ({
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === categoryId && !c.subcategories.includes(trimmed)
            ? { ...c, subcategories: [...c.subcategories, trimmed], updatedAt: new Date().toISOString() }
            : c
        ),
      }));
      if (cloudUid) {
        const target = updated.categories.find((c) => c.id === categoryId);
        if (target && target.isCustom) runCloudTask(() => syncCategoryToCloud(cloudUid, target));
      }
      notify(`Subkategori "${trimmed}" ditambahkan.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  // Budgets
  const addBudget = useCallback(
    (input: Omit<Budget, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newId = generateId('bdg');
      const updated = commitDb((prev) => ({
        ...prev,
        budgets: [
          ...prev.budgets,
          { ...input, id: newId, userId: prev.profile.id, createdAt: now, updatedAt: now },
        ],
      }));
      if (cloudUid) {
        const created = updated.budgets.find((b) => b.id === newId);
        if (created) runCloudTask(() => syncBudgetToCloud(cloudUid, created));
      }
      notify(`Anggaran "${input.name}" berhasil dibuat.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const updateBudget = useCallback(
    (id: string, patch: Partial<Budget>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        budgets: prev.budgets.map((b) =>
          b.id === id ? { ...b, ...patch, updatedAt: new Date().toISOString() } : b
        ),
      }));
      if (cloudUid) {
        const target = updated.budgets.find((b) => b.id === id);
        if (target) runCloudTask(() => syncBudgetToCloud(cloudUid, target));
      }
      notify('Anggaran berhasil diperbarui.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const deleteBudget = useCallback(
    (id: string) => {
      commitDb((prev) => ({ ...prev, budgets: prev.budgets.filter((b) => b.id !== id) }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'budgets', id));
      }
      notify('Anggaran dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  // Savings Goals
  const addSavingsGoal = useCallback(
    (input: Omit<SavingsGoal, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'contributions'>) => {
      const now = new Date().toISOString();
      const newId = generateId('sav');
      const updated = commitDb((prev) => ({
        ...prev,
        savingsGoals: [
          ...prev.savingsGoals,
          {
            ...input,
            id: newId,
            userId: prev.profile.id,
            contributions: [],
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
      if (cloudUid) {
        const created = updated.savingsGoals.find((g) => g.id === newId);
        if (created) runCloudTask(() => syncSavingsGoalToCloud(cloudUid, created));
      }
      notify(`Target tabungan "${input.name}" berhasil dibuat.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const updateSavingsGoal = useCallback(
    (id: string, patch: Partial<SavingsGoal>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === id ? { ...g, ...patch, updatedAt: new Date().toISOString() } : g
        ),
      }));
      if (cloudUid) {
        const target = updated.savingsGoals.find((g) => g.id === id);
        if (target) runCloudTask(() => syncSavingsGoalToCloud(cloudUid, target));
      }
      notify('Target tabungan diperbarui.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      commitDb((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
      }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'savingsGoals', id));
      }
      notify('Target tabungan dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const allocateToSavingsGoal = useCallback(
    (goalId: string, walletId: string, amount: number, note?: string) => {
      const goal = db.savingsGoals.find((g) => g.id === goalId);
      if (!goal || amount <= 0) return;
      addTransaction({
        type: 'savings_allocation',
        amount,
        category: 'Tabungan',
        subcategory: goal.category,
        date: getTodayISO(),
        time: getCurrentTimeHHMM(),
        walletId,
        savingsGoalId: goalId,
        description: note?.trim() || `Alokasi dana ke ${goal.name}`,
        recurrence: 'none',
      });
    },
    [addTransaction, db.savingsGoals]
  );

  // Debts & Receivables
  const addDebt = useCallback(
    (input: Omit<DebtItem, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status'>) => {
      const now = new Date().toISOString();
      const newId = generateId('dbt');
      const updated = commitDb((prev) => ({
        ...prev,
        debts: [
          ...prev.debts,
          {
            ...input,
            id: newId,
            userId: prev.profile.id,
            status: input.remainingAmount <= 0 ? 'paid' : 'active',
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
      if (cloudUid) {
        const created = updated.debts.find((d) => d.id === newId);
        if (created) runCloudTask(() => syncDebtToCloud(cloudUid, created));
      }
      notify(`Catatan utang "${input.name}" ditambahkan.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const payDebt = useCallback(
    (debtId: string, walletId: string, amount: number, note?: string) => {
      const debt = db.debts.find((d) => d.id === debtId);
      if (!debt || amount <= 0) return;
      addTransaction({
        type: 'debt_payment',
        amount,
        category: 'Utang dan Piutang',
        subcategory: debt.category || 'Pelunasan',
        date: getTodayISO(),
        time: getCurrentTimeHHMM(),
        walletId,
        debtId,
        description: note?.trim() || `Pembayaran utang: ${debt.name}`,
        recurrence: 'none',
      });
    },
    [addTransaction, db.debts]
  );

  const deleteDebt = useCallback(
    (id: string) => {
      commitDb((prev) => ({ ...prev, debts: prev.debts.filter((d) => d.id !== id) }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'debts', id));
      }
      notify('Catatan utang dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const addReceivable = useCallback(
    (input: Omit<ReceivableItem, 'id' | 'userId' | 'createdAt' | 'updatedAt' | 'status'>) => {
      const now = new Date().toISOString();
      const newId = generateId('rcv');
      const updated = commitDb((prev) => ({
        ...prev,
        receivables: [
          ...prev.receivables,
          {
            ...input,
            id: newId,
            userId: prev.profile.id,
            status: input.remainingAmount <= 0 ? 'settled' : 'active',
            createdAt: now,
            updatedAt: now,
          },
        ],
      }));
      if (cloudUid) {
        const created = updated.receivables.find((r) => r.id === newId);
        if (created) runCloudTask(() => syncReceivableToCloud(cloudUid, created));
      }
      notify(`Catatan piutang "${input.name}" ditambahkan.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const receiveReceivableReturn = useCallback(
    (receivableId: string, walletId: string, amount: number, note?: string) => {
      const rec = db.receivables.find((r) => r.id === receivableId);
      if (!rec || amount <= 0) return;
      addTransaction({
        type: 'receivable_return',
        amount,
        category: 'Utang dan Piutang',
        subcategory: 'Pengembalian pinjaman',
        date: getTodayISO(),
        time: getCurrentTimeHHMM(),
        walletId,
        receivableId,
        description: note?.trim() || `Pengembalian piutang: ${rec.name}`,
        recurrence: 'none',
      });
    },
    [addTransaction, db.receivables]
  );

  const deleteReceivable = useCallback(
    (id: string) => {
      commitDb((prev) => ({ ...prev, receivables: prev.receivables.filter((r) => r.id !== id) }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'receivables', id));
      }
      notify('Catatan piutang dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  // Assets & Investments
  const addAsset = useCallback(
    (input: Omit<AssetItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newId = generateId('ast');
      const updated = commitDb((prev) => ({
        ...prev,
        assets: [
          ...prev.assets,
          { ...input, id: newId, userId: prev.profile.id, createdAt: now, updatedAt: now },
        ],
      }));
      if (cloudUid) {
        const created = updated.assets.find((a) => a.id === newId);
        if (created) runCloudTask(() => syncAssetToCloud(cloudUid, created));
      }
      notify(`Aset "${input.name}" berhasil dicatat.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const updateAsset = useCallback(
    (id: string, patch: Partial<AssetItem>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.id === id ? { ...a, ...patch, updatedAt: new Date().toISOString() } : a
        ),
      }));
      if (cloudUid) {
        const target = updated.assets.find((a) => a.id === id);
        if (target) runCloudTask(() => syncAssetToCloud(cloudUid, target));
      }
      notify('Data aset diperbarui.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const deleteAsset = useCallback(
    (id: string) => {
      commitDb((prev) => ({ ...prev, assets: prev.assets.filter((a) => a.id !== id) }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'assets', id));
      }
      notify('Aset dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const addInvestment = useCallback(
    (input: Omit<InvestmentItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newId = generateId('inv');
      const updated = commitDb((prev) => ({
        ...prev,
        investments: [
          ...prev.investments,
          { ...input, id: newId, userId: prev.profile.id, createdAt: now, updatedAt: now },
        ],
      }));
      if (cloudUid) {
        const created = updated.investments.find((i) => i.id === newId);
        if (created) runCloudTask(() => syncInvestmentToCloud(cloudUid, created));
      }
      notify(`Investasi "${input.name}" dicatat secara manual.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const updateInvestment = useCallback(
    (id: string, patch: Partial<InvestmentItem>) => {
      const updated = commitDb((prev) => ({
        ...prev,
        investments: prev.investments.map((i) =>
          i.id === id ? { ...i, ...patch, updatedAt: new Date().toISOString() } : i
        ),
      }));
      if (cloudUid) {
        const target = updated.investments.find((i) => i.id === id);
        if (target) runCloudTask(() => syncInvestmentToCloud(cloudUid, target));
      }
      notify('Nilai investasi diperbarui.');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const deleteInvestment = useCallback(
    (id: string) => {
      commitDb((prev) => ({ ...prev, investments: prev.investments.filter((i) => i.id !== id) }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'investments', id));
      }
      notify('Catatan investasi dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  // Reminders
  const addReminder = useCallback(
    (input: Omit<ReminderItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const newId = generateId('rem');
      const updated = commitDb((prev) => ({
        ...prev,
        reminders: [
          ...prev.reminders,
          { ...input, id: newId, userId: prev.profile.id, createdAt: now, updatedAt: now },
        ],
      }));
      if (cloudUid) {
        const created = updated.reminders.find((r) => r.id === newId);
        if (created) runCloudTask(() => syncReminderToCloud(cloudUid, created));
      }
      notify(`Pengingat "${input.title}" berhasil dijadwalkan.`);
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const toggleReminderCompleted = useCallback(
    (id: string) => {
      const updated = commitDb((prev) => ({
        ...prev,
        reminders: prev.reminders.map((r) =>
          r.id === id ? { ...r, isCompleted: !r.isCompleted, updatedAt: new Date().toISOString() } : r
        ),
      }));
      if (cloudUid) {
        const target = updated.reminders.find((r) => r.id === id);
        if (target) runCloudTask(() => syncReminderToCloud(cloudUid, target));
      }
      notify('Status pengingat diperbarui.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  const deleteReminder = useCallback(
    (id: string) => {
      commitDb((prev) => ({ ...prev, reminders: prev.reminders.filter((r) => r.id !== id) }));
      if (cloudUid) {
        runCloudTask(() => deleteCloudDoc(cloudUid, 'reminders', id));
      }
      notify('Pengingat dihapus.', 'info');
    },
    [cloudUid, commitDb, notify, runCloudTask]
  );

  return (
    <FinanceContext.Provider
      value={{
        db,
        profiles,
        isOnline,
        cloudUser,
        authReady,
        syncingCloud,
        hasPendingCloudWrites,
        toasts,
        dismissToast,
        notify,
        todayISO,
        netSummary,
        monthlySummary,
        aurevaIndex,
        financialDNA,
        intelligence,
        signInWithGoogle,
        signOutGoogle,
        syncNowToCloud,
        updateProfile,
        updateSettings,
        switchAccount,
        registerAccount,
        deleteCurrentAccount,
        loadSampleData,
        resetAllUserData,
        importJsonBackup,
        addWallet,
        updateWallet,
        reconcileWalletBalance,
        toggleArchiveWallet,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addCustomCategory,
        addSubcategory,
        addBudget,
        updateBudget,
        deleteBudget,
        addSavingsGoal,
        updateSavingsGoal,
        deleteSavingsGoal,
        allocateToSavingsGoal,
        addDebt,
        payDebt,
        deleteDebt,
        addReceivable,
        receiveReceivableReturn,
        deleteReceivable,
        addAsset,
        updateAsset,
        deleteAsset,
        addInvestment,
        updateInvestment,
        deleteInvestment,
        addReminder,
        toggleReminderCompleted,
        deleteReminder,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
};

export function useFinance(): FinanceContextValue {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance harus digunakan di dalam FinanceProvider');
  return ctx;
}
