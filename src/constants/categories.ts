import { CategoryItem } from '../types/finance';

export const DEFAULT_CATEGORY_BLUEPRINTS: Omit<CategoryItem, 'id' | 'userId' | 'createdAt' | 'updatedAt'>[] = [
  // A. Pemasukan
  {
    domain: 'income',
    name: 'Pemasukan',
    isCustom: false,
    subcategories: [
      'Uang saku',
      'Gaji',
      'Bonus',
      'Lembur',
      'Freelance',
      'Bisnis',
      'Penjualan',
      'Komisi',
      'Hadiah',
      'Beasiswa',
      'Bantuan',
      'Pengembalian dana',
      'Dividen',
      'Bunga simpanan',
      'Penjualan aset',
      'Pendapatan lainnya',
    ],
  },

  // B. Pengeluaran
  {
    domain: 'expense',
    name: 'Kebutuhan makanan',
    isCustom: false,
    subcategories: ['Sarapan', 'Makan siang', 'Makan malam', 'Camilan', 'Minuman', 'Belanja bahan makanan'],
  },
  {
    domain: 'expense',
    name: 'Transportasi',
    isCustom: false,
    subcategories: ['Bensin', 'Parkir', 'Ojek online', 'Transportasi umum', 'Perawatan kendaraan', 'Tiket perjalanan'],
  },
  {
    domain: 'expense',
    name: 'Pendidikan',
    isCustom: false,
    subcategories: ['Buku', 'Alat tulis', 'Perlengkapan sekolah', 'Biaya pendidikan', 'Kursus', 'Pelatihan', 'Kebutuhan tugas'],
  },
  {
    domain: 'expense',
    name: 'Kesehatan',
    isCustom: false,
    subcategories: ['Obat', 'Pemeriksaan', 'Perawatan', 'Vitamin', 'Kebutuhan kesehatan lainnya'],
  },
  {
    domain: 'expense',
    name: 'Perawatan pribadi',
    isCustom: false,
    subcategories: ['Skincare', 'Perlengkapan mandi', 'Perawatan rambut', 'Perlengkapan kebersihan'],
  },
  {
    domain: 'expense',
    name: 'Pakaian',
    isCustom: false,
    subcategories: ['Baju', 'Celana', 'Sepatu', 'Sandal', 'Tas', 'Hijab', 'Aksesori'],
  },
  {
    domain: 'expense',
    name: 'Komunikasi',
    isCustom: false,
    subcategories: ['Pulsa', 'Paket data', 'Internet', 'Biaya komunikasi lainnya'],
  },
  {
    domain: 'expense',
    name: 'Hiburan',
    isCustom: false,
    subcategories: ['Game', 'Top up', 'Film', 'Musik', 'Rekreasi', 'Langganan digital'],
  },
  {
    domain: 'expense',
    name: 'Keluarga',
    isCustom: false,
    subcategories: ['Orang tua', 'Adik', 'Kebutuhan rumah', 'Bantuan keluarga'],
  },
  {
    domain: 'expense',
    name: 'Rumah tangga',
    isCustom: false,
    subcategories: ['Listrik', 'Air', 'Kebersihan', 'Peralatan rumah', 'Perbaikan rumah'],
  },
  {
    domain: 'expense',
    name: 'Digital dan teknologi',
    isCustom: false,
    subcategories: ['Domain', 'Hosting', 'Aplikasi', 'Software', 'Penyimpanan cloud', 'Perangkat elektronik', 'Layanan digital'],
  },
  {
    domain: 'expense',
    name: 'Sosial',
    isCustom: false,
    subcategories: ['Hadiah', 'Donasi', 'Bantuan sosial', 'Kegiatan sosial'],
  },
  {
    domain: 'expense',
    name: 'Keuangan',
    isCustom: false,
    subcategories: ['Biaya administrasi', 'Biaya transfer', 'Pajak', 'Biaya layanan'],
  },
  {
    domain: 'expense',
    name: 'Belanja',
    isCustom: false,
    subcategories: ['Kebutuhan pribadi', 'Perlengkapan kerja', 'Kebutuhan sehari-hari'],
  },
  {
    domain: 'expense',
    name: 'Lainnya',
    isCustom: false,
    subcategories: ['Pengeluaran tak terduga', 'Kategori khusus pengguna'],
  },

  // C. Tabungan
  {
    domain: 'savings',
    name: 'Tabungan',
    isCustom: false,
    subcategories: [
      'Dana darurat',
      'Pendidikan',
      'Masa depan',
      'Keluarga',
      'Bisnis',
      'Perangkat teknologi',
      'Liburan',
      'Tujuan pribadi',
      'Tabungan jangka pendek',
      'Tabungan jangka panjang',
    ],
  },

  // D. Utang dan Piutang
  {
    domain: 'debt_receivable',
    name: 'Utang dan Piutang',
    isCustom: false,
    subcategories: [
      'Utang pribadi',
      'Pinjaman',
      'Cicilan',
      'Piutang',
      'Pengembalian pinjaman',
      'Pelunasan',
    ],
  },

  // E. Aset
  {
    domain: 'asset',
    name: 'Aset',
    isCustom: false,
    subcategories: [
      'Uang tunai',
      'Rekening bank',
      'Dompet digital',
      'Kendaraan',
      'Perangkat elektronik',
      'Aset usaha',
      'Aset lainnya',
    ],
  },

  // F. Investasi
  {
    domain: 'investment',
    name: 'Investasi',
    isCustom: false,
    subcategories: [
      'Emas',
      'Deposito',
      'Reksa dana',
      'Saham',
      'Obligasi',
      'Aset investasi lainnya',
    ],
  },
];

export const WALLET_SUGGESTIONS: Array<{
  name: string;
  type: 'Tunai' | 'Bank' | 'Dompet Digital' | 'Pribadi' | 'Bisnis' | 'Lainnya';
  color: string;
}> = [
  { name: 'Tunai', type: 'Tunai', color: '#3A6FD8' },
  { name: 'SeaBank', type: 'Bank', color: '#6EC6FF' },
  { name: 'BRI', type: 'Bank', color: '#245B88' },
  { name: 'DANA', type: 'Dompet Digital', color: '#3A8DFF' },
  { name: 'GoPay', type: 'Dompet Digital', color: '#8B8CF6' },
  { name: 'Dompet Pribadi', type: 'Pribadi', color: '#5A7AE2' },
  { name: 'Dompet Bisnis', type: 'Bisnis', color: '#7D74F1' },
];

export const DECISION_REASONS = [
  'Kebutuhan',
  'Keinginan',
  'Keadaan mendesak',
  'Pembelian terencana',
  'Keputusan spontan',
] as const;

export const TRANSACTION_TYPE_LABELS: Record<string, string> = {
  income: 'Pemasukan',
  expense: 'Pengeluaran',
  transfer: 'Transfer Antar-Dompet',
  savings_allocation: 'Alokasi Tabungan',
  debt_payment: 'Pembayaran Utang',
  receivable_return: 'Pengembalian Piutang',
};
