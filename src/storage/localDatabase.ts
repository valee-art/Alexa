import { DEFAULT_CATEGORY_BLUEPRINTS } from '../constants/categories';
import {
  CategoryItem,
  FinancialSettings,
  UserFinancialDatabase,
  UserProfile,
} from '../types/finance';
import { generateId, getTodayISO } from '../utils/formatters';

const STORAGE_INDEX_KEY = 'alexa_finance_accounts_v1';
const ACTIVE_USER_KEY = 'alexa_finance_active_user_v1';
const DATA_PREFIX = 'alexa_finance_db_v1_';
const THEME_KEY = 'alexa_finance_theme_v1';

export function buildDefaultCategories(userId: string): CategoryItem[] {
  const now = new Date().toISOString();
  return DEFAULT_CATEGORY_BLUEPRINTS.map((bp, idx) => ({
    id: `cat_default_${idx}_${bp.domain}`,
    userId,
    domain: bp.domain,
    name: bp.name,
    subcategories: [...bp.subcategories],
    isCustom: false,
    createdAt: now,
    updatedAt: now,
  }));
}

export function buildDefaultSettings(userId: string): FinancialSettings {
  const now = new Date().toISOString();
  return {
    id: `settings_${userId}`,
    userId,
    theme: 'celestial',
    currency: 'IDR',
    language: 'id',
    notificationsEnabled: true,
    budgetWarningThreshold: 80,
    reminderLeadDays: 3,
    monthlyTargetSavingsRate: 20,
    createdAt: now,
    updatedAt: now,
  };
}

export function createEmptyDatabaseForUser(profile: UserProfile): UserFinancialDatabase {
  const now = new Date().toISOString();
  return {
    profile,
    settings: buildDefaultSettings(profile.id),
    wallets: [],
    categories: buildDefaultCategories(profile.id),
    transactions: [],
    budgets: [],
    savingsGoals: [],
    debts: [],
    receivables: [],
    assets: [],
    investments: [],
    reminders: [],
    lastLocalSaveAt: now,
  };
}

/**
 * Data contoh opsional yang hanya dimuat jika pengguna memilih tombol
 * "Muat Data Contoh" secara eksplisit saat onboarding atau di Pengaturan.
 */
export function buildSampleDatabaseForUser(profile: UserProfile): UserFinancialDatabase {
  const now = new Date().toISOString();
  const today = new Date();
  const fmt = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  const wSeaBank = generateId('wal');
  const wTunai = generateId('wal');
  const wGoPay = generateId('wal');
  const gDarurat = generateId('sav');
  const gTeknologi = generateId('sav');
  const dCicilan = generateId('dbt');
  const rTeman = generateId('rcv');

  return {
    profile: { ...profile, hasCompletedOnboarding: true, updatedAt: now },
    settings: buildDefaultSettings(profile.id),
    wallets: [
      {
        id: wSeaBank,
        userId: profile.id,
        name: 'SeaBank',
        type: 'Bank',
        initialBalance: 4500000,
        balance: 9250000,
        color: '#6EC6FF',
        isArchived: false,
        note: 'Rekening utama gaji dan tabungan harian',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: wTunai,
        userId: profile.id,
        name: 'Tunai',
        type: 'Tunai',
        initialBalance: 500000,
        balance: 620000,
        color: '#3A6FD8',
        isArchived: false,
        note: 'Kas harian',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: wGoPay,
        userId: profile.id,
        name: 'GoPay',
        type: 'Dompet Digital',
        initialBalance: 350000,
        balance: 745000,
        color: '#8B8CF6',
        isArchived: false,
        note: 'Transportasi dan jajan harian',
        createdAt: now,
        updatedAt: now,
      },
    ],
    categories: buildDefaultCategories(profile.id),
    transactions: [
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'income',
        amount: 8500000,
        category: 'Pemasukan',
        subcategory: 'Gaji',
        date: fmt(-18),
        time: '09:15',
        walletId: wSeaBank,
        description: 'Gaji bulanan utama',
        recurrence: 'monthly',
        decisionReason: 'Kebutuhan',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'income',
        amount: 1750000,
        category: 'Pemasukan',
        subcategory: 'Freelance',
        date: fmt(-10),
        time: '16:40',
        walletId: wSeaBank,
        description: 'Proyek desain antarmuka web',
        recurrence: 'none',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'transfer',
        amount: 800000,
        category: 'Transfer',
        subcategory: 'Transfer Antar-Dompet',
        date: fmt(-15),
        time: '10:00',
        walletId: wSeaBank,
        toWalletId: wGoPay,
        description: 'Isi saldo GoPay bulanan',
        recurrence: 'none',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'transfer',
        amount: 400000,
        category: 'Transfer',
        subcategory: 'Transfer Antar-Dompet',
        date: fmt(-14),
        time: '12:30',
        walletId: wSeaBank,
        toWalletId: wTunai,
        description: 'Tarik tunai ATM',
        recurrence: 'none',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'savings_allocation',
        amount: 2000000,
        category: 'Tabungan',
        subcategory: 'Dana darurat',
        date: fmt(-14),
        time: '13:00',
        walletId: wSeaBank,
        savingsGoalId: gDarurat,
        description: 'Sisihkan dana darurat otomatis',
        recurrence: 'monthly',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'savings_allocation',
        amount: 750000,
        category: 'Tabungan',
        subcategory: 'Perangkat teknologi',
        date: fmt(-6),
        time: '19:10',
        walletId: wSeaBank,
        savingsGoalId: gTeknologi,
        description: 'Tabungan upgrade laptop kerja',
        recurrence: 'none',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'expense',
        amount: 650000,
        category: 'Rumah tangga',
        subcategory: 'Listrik',
        date: fmt(-12),
        time: '14:20',
        walletId: wSeaBank,
        description: 'Token listrik & iuran air bulanan',
        recurrence: 'monthly',
        decisionReason: 'Kebutuhan',
        decisionReflection: 'Tagihan rutin rumah tepat waktu.',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'expense',
        amount: 420000,
        category: 'Kebutuhan makanan',
        subcategory: 'Belanja bahan makanan',
        date: fmt(-9),
        time: '17:05',
        walletId: wTunai,
        description: 'Belanja bahan masak mingguan',
        recurrence: 'weekly',
        decisionReason: 'Pembelian terencana',
        decisionReflection: 'Masak di rumah lebih hemat dan sehat.',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'expense',
        amount: 185000,
        category: 'Transportasi',
        subcategory: 'Ojek online',
        date: fmt(-5),
        time: '08:25',
        walletId: wGoPay,
        description: 'Perjalanan ke kantor & rapat klien',
        recurrence: 'none',
        decisionReason: 'Kebutuhan',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'expense',
        amount: 220000,
        category: 'Hiburan',
        subcategory: 'Film',
        date: fmt(-3),
        time: '20:15',
        walletId: wGoPay,
        description: 'Nonton bioskop akhir pekan & camilan',
        recurrence: 'none',
        decisionReason: 'Keinginan',
        decisionReflection: 'Masih dalam batas anggaran hiburan bulanan.',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'expense',
        amount: 145000,
        category: 'Komunikasi',
        subcategory: 'Paket data',
        date: fmt(-2),
        time: '11:00',
        walletId: wSeaBank,
        description: 'Perpanjangan paket internet seluler',
        recurrence: 'monthly',
        decisionReason: 'Kebutuhan',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'debt_payment',
        amount: 850000,
        category: 'Utang dan Piutang',
        subcategory: 'Cicilan',
        date: fmt(-4),
        time: '10:30',
        walletId: wSeaBank,
        debtId: dCicilan,
        description: 'Pembayaran cicilan bulanan perangkat kerja',
        recurrence: 'monthly',
        decisionReason: 'Pembelian terencana',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('tx'),
        userId: profile.id,
        type: 'expense',
        amount: 140000,
        category: 'Kebutuhan makanan',
        subcategory: 'Makan siang',
        date: getTodayISO(),
        time: '12:15',
        walletId: wTunai,
        description: 'Makan siang bersama rekan kerja',
        recurrence: 'none',
        decisionReason: 'Kebutuhan',
        syncStatus: 'synced_local',
        createdAt: now,
        updatedAt: now,
      },
    ],
    budgets: [
      {
        id: generateId('bdg'),
        userId: profile.id,
        name: 'Anggaran Makanan Bulanan',
        period: 'monthly',
        category: 'Kebutuhan makanan',
        limitAmount: 1800000,
        alertEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('bdg'),
        userId: profile.id,
        name: 'Anggaran Transportasi',
        period: 'monthly',
        category: 'Transportasi',
        limitAmount: 600000,
        alertEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('bdg'),
        userId: profile.id,
        name: 'Anggaran Hiburan',
        period: 'monthly',
        category: 'Hiburan',
        limitAmount: 450000,
        alertEnabled: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    savingsGoals: [
      {
        id: gDarurat,
        userId: profile.id,
        name: 'Dana Darurat 6 Bulan',
        category: 'Dana darurat',
        targetAmount: 24000000,
        currentAmount: 12500000,
        deadline: fmt(240),
        contributions: [
          { id: generateId('cnt'), amount: 2000000, date: fmt(-14), walletId: wSeaBank, note: 'Setoran bulan ini' },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: gTeknologi,
        userId: profile.id,
        name: 'Upgrade Perangkat Kerja',
        category: 'Perangkat teknologi',
        targetAmount: 15000000,
        currentAmount: 5750000,
        deadline: fmt(150),
        contributions: [
          { id: generateId('cnt'), amount: 750000, date: fmt(-6), walletId: wSeaBank, note: 'Alokasi proyek freelance' },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ],
    debts: [
      {
        id: dCicilan,
        userId: profile.id,
        name: 'Cicilan Monitor Kerja',
        category: 'Cicilan',
        lender: 'Kartu Kredit Bank',
        totalAmount: 5100000,
        remainingAmount: 2550000,
        dueDate: fmt(18),
        monthlyInstallment: 850000,
        status: 'active',
        note: 'Sisa 3 kali cicilan',
        createdAt: now,
        updatedAt: now,
      },
    ],
    receivables: [
      {
        id: rTeman,
        userId: profile.id,
        name: 'Pinjaman Rekan Tim',
        category: 'Piutang',
        borrower: 'Raka Pratama',
        totalAmount: 1000000,
        remainingAmount: 1000000,
        dueDate: fmt(12),
        status: 'active',
        note: 'Kesepakatan pelunasan awal bulan depan',
        createdAt: now,
        updatedAt: now,
      },
    ],
    assets: [
      {
        id: generateId('ast'),
        userId: profile.id,
        name: 'MacBook Air Kerja',
        category: 'Perangkat elektronik',
        estimatedValue: 14500000,
        acquisitionDate: fmt(-300),
        note: 'Nilai taksiran saat ini',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('ast'),
        userId: profile.id,
        name: 'Motor Harian',
        category: 'Kendaraan',
        estimatedValue: 16000000,
        acquisitionDate: fmt(-540),
        note: 'Estimasi nilai pasar wajar',
        createdAt: now,
        updatedAt: now,
      },
    ],
    investments: [
      {
        id: generateId('inv'),
        userId: profile.id,
        name: 'Logam Mulia 5 Gram',
        category: 'Emas',
        units: 5,
        investedCapital: 6200000,
        currentValue: 7450000,
        lastUpdatedNote: 'Pembaruan harga manual bulan ini',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('inv'),
        userId: profile.id,
        name: 'Reksa Dana Pasar Uang',
        category: 'Reksa dana',
        units: 4200,
        investedCapital: 5000000,
        currentValue: 5340000,
        lastUpdatedNote: 'Pemantauan manual portofolio',
        createdAt: now,
        updatedAt: now,
      },
    ],
    reminders: [
      {
        id: generateId('rem'),
        userId: profile.id,
        title: 'Tagihan Internet Rumah',
        type: 'tagihan',
        amount: 345000,
        dueDate: fmt(3),
        recurrence: 'monthly',
        isCompleted: false,
        walletId: wSeaBank,
        note: 'Jatuh tempo setiap awal bulan',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: generateId('rem'),
        userId: profile.id,
        title: 'Cicilan Monitor Kerja',
        type: 'cicilan',
        amount: 850000,
        dueDate: fmt(18),
        recurrence: 'monthly',
        isCompleted: false,
        walletId: wSeaBank,
        createdAt: now,
        updatedAt: now,
      },
    ],
    lastLocalSaveAt: now,
  };
}

export function listLocalProfiles(): UserProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_INDEX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveProfilesIndex(profiles: UserProfile[]): void {
  localStorage.setItem(STORAGE_INDEX_KEY, JSON.stringify(profiles));
}

export function getActiveUserId(): string | null {
  return localStorage.getItem(ACTIVE_USER_KEY);
}

export function setActiveUserId(userId: string | null): void {
  if (userId) {
    localStorage.setItem(ACTIVE_USER_KEY, userId);
  } else {
    localStorage.removeItem(ACTIVE_USER_KEY);
  }
}

export function loadUserDatabase(userId: string): UserFinancialDatabase | null {
  try {
    const raw = localStorage.getItem(`${DATA_PREFIX}${userId}`);
    if (!raw) return null;
    return JSON.parse(raw) as UserFinancialDatabase;
  } catch {
    return null;
  }
}

export function saveUserDatabase(db: UserFinancialDatabase): void {
  const updated: UserFinancialDatabase = {
    ...db,
    lastLocalSaveAt: new Date().toISOString(),
  };
  localStorage.setItem(`${DATA_PREFIX}${db.profile.id}`, JSON.stringify(updated));
  const profiles = listLocalProfiles();
  const idx = profiles.findIndex((p) => p.id === db.profile.id);
  if (idx >= 0) {
    profiles[idx] = updated.profile;
  } else {
    profiles.push(updated.profile);
  }
  saveProfilesIndex(profiles);
}

export function createLocalAccount(name: string, email: string): UserFinancialDatabase {
  const now = new Date().toISOString();
  const profile: UserProfile = {
    id: generateId('usr'),
    name: name.trim() || 'Pengguna Alexa',
    email: email.trim() || 'pengguna@lokal.alexa',
    avatarUrl: '/src/assets/images/avatar_celestial_profile_1795850801879.jpg',
    authMode: 'local',
    hasCompletedOnboarding: false,
    createdAt: now,
    updatedAt: now,
  };
  const db = createEmptyDatabaseForUser(profile);
  saveUserDatabase(db);
  setActiveUserId(profile.id);
  return db;
}

export function deleteLocalAccount(userId: string): void {
  localStorage.removeItem(`${DATA_PREFIX}${userId}`);
  const remaining = listLocalProfiles().filter((p) => p.id !== userId);
  saveProfilesIndex(remaining);
  if (getActiveUserId() === userId) {
    setActiveUserId(remaining[0]?.id ?? null);
  }
}

export function ensureInitialSession(): UserFinancialDatabase {
  const profiles = listLocalProfiles();
  const activeId = getActiveUserId();
  if (activeId) {
    const existing = loadUserDatabase(activeId);
    if (existing) return existing;
  }
  if (profiles.length > 0) {
    const first = loadUserDatabase(profiles[0].id);
    if (first) {
      setActiveUserId(first.profile.id);
      return first;
    }
  }
  return createLocalAccount('Pengguna Baru', 'akun@lokal.alexa');
}

export function loadSavedThemePreference(): 'celestial' | 'galaxy' | 'auto' {
  const raw = localStorage.getItem(THEME_KEY);
  if (raw === 'celestial' || raw === 'galaxy' || raw === 'auto') return raw;
  return 'celestial';
}

export function saveThemePreference(theme: 'celestial' | 'galaxy' | 'auto'): void {
  localStorage.setItem(THEME_KEY, theme);
}
