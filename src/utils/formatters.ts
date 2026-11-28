import {
  getZonedTimeFullID,
  getZonedTimeHHMM,
  getZonedTodayISO,
} from './regionTime';

export function formatIDR(value: number): string {
  const rounded = Math.round(value);
  const abs = Math.abs(rounded);
  const formatted = abs.toLocaleString('id-ID');
  return rounded < 0 ? `-Rp${formatted}` : `Rp${formatted}`;
}

export function formatCompactIDR(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1_000_000_000) {
    return `${sign}Rp${(abs / 1_000_000_000).toFixed(1).replace('.', ',')}M`;
  }
  if (abs >= 1_000_000) {
    return `${sign}Rp${(abs / 1_000_000).toFixed(1).replace('.', ',')}Jt`;
  }
  if (abs >= 1_000) {
    return `${sign}Rp${Math.round(abs / 1_000)}Rb`;
  }
  return formatIDR(value);
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const BULAN_PENDEK_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const HARI_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatDateID(dateStr: string, style: 'short' | 'medium' | 'long' = 'medium'): string {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;

  const day = parsed.getDate();
  const monthIdx = parsed.getMonth();
  const year = parsed.getFullYear();

  if (style === 'short') {
    return `${String(day).padStart(2, '0')}/${String(monthIdx + 1).padStart(2, '0')}/${year}`;
  }
  if (style === 'long') {
    const dayName = HARI_ID[parsed.getDay()];
    return `${dayName}, ${day} ${BULAN_ID[monthIdx]} ${year}`;
  }
  return `${day} ${BULAN_PENDEK_ID[monthIdx]} ${year}`;
}

export function formatMonthYearID(yearMonth: string): string {
  const [y, m] = yearMonth.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return yearMonth;
  return `${BULAN_ID[m - 1]} ${y}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function getTodayISO(): string {
  return getZonedTodayISO();
}

export function getCurrentTimeHHMM(): string {
  return getZonedTimeHHMM();
}

export function getCurrentTimeFullID(): string {
  return getZonedTimeFullID();
}

export function getTimePeriodLabel(timeStr?: string): string {
  if (!timeStr || !/^\d{2}:\d{2}/.test(timeStr)) return '';
  const hour = Number(timeStr.slice(0, 2));
  if (hour >= 5 && hour < 11) return 'Pagi';
  if (hour >= 11 && hour < 15) return 'Siang';
  if (hour >= 15 && hour < 18) return 'Sore';
  if (hour >= 18 && hour <= 23) return 'Malam';
  return 'Dini hari';
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getDayNameID(dateStr: string): string {
  const parsed = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return '-';
  return HARI_ID[parsed.getDay()];
}
