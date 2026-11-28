import React, { useEffect, useState } from 'react';
import {
  Cloud,
  CloudOff,
  Download,
  LogOut,
  MapPin,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { AuroraCard, ConfirmDialog, ModalSheet, PWAInstallButton } from '../../components/ui/Primitives';
import { useFinance } from '../../contexts/FinanceContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useRegionTime } from '../../hooks/useRegionTime';
import { ThemeMode } from '../../types/finance';
import { exportFullJsonBackup } from '../../utils/exporters';
import { formatDateID } from '../../utils/formatters';
import { INDONESIAN_REGION_PRESETS } from '../../utils/regionTime';

export const ProfilePage: React.FC = () => {
  const {
    db,
    profiles,
    isOnline,
    cloudUser,
    syncingCloud,
    hasPendingCloudWrites,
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
    notify,
  } = useFinance();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const {
    region,
    liveTime,
    detecting: detectingRegion,
    selectPreset,
    setAutoMode,
    detectFromGPS,
  } = useRegionTime(1000);

  const [name, setName] = useState(db.profile.name);
  const [email, setEmail] = useState(db.profile.email);
  const [registerModalOpen, setRegisterModalOpen] = useState(false);

  useEffect(() => {
    setName(db.profile.name);
    setEmail(db.profile.email);
  }, [db.profile.name, db.profile.email]);
  const [newAccName, setNewAccName] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmDeleteAccountOpen, setConfirmDeleteAccountOpen] = useState(false);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({ name: name.trim() || 'Pengguna Alexa', email: email.trim() || 'akun@lokal.alexa' });
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 250 * 1024) {
      notify('Ukuran foto profil maksimal 250 KB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ avatarUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        importJsonBackup(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const themeOptions: Array<{ id: ThemeMode; label: string; desc: string; icon: React.ReactNode }> = [
    {
      id: 'celestial',
      label: 'Tema Terang — Celestial',
      desc: 'Cerah, bersih, lembut (#F8FAFF & #6EC6FF)',
      icon: <Sun className="w-4 h-4" />,
    },
    {
      id: 'galaxy',
      label: 'Tema Gelap — Galaxy',
      desc: 'Futuristik tenang & cahaya lembut (#101629)',
      icon: <Moon className="w-4 h-4" />,
    },
    {
      id: 'auto',
      label: 'Tema Otomatis',
      desc: `Mengikuti perangkat (${resolvedTheme === 'galaxy' ? 'Gelap' : 'Terang'})`,
      icon: <Monitor className="w-4 h-4" />,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#123456] dark:text-[#F8FAFF]">
          Profil, Akun & Pengaturan
        </h1>
        <p className="text-sm text-[#4D7399] dark:text-[#B6C5E8] mt-1">
          Kelola identitas akun, tema visual Celestial Aurora, pencadangan data, dan pemasangan aplikasi.
        </p>
      </div>

      {/* Profil Pengguna */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <AuroraCard className="lg:col-span-7">
          <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF] mb-4">
            Identitas Akun Lokal
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              <img
                src={db.profile.avatarUrl || '/src/assets/images/avatar_celestial_profile_1795850801879.jpg'}
                alt="Foto profil pengguna"
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border border-[#C9D6EF] dark:border-[#34415E]"
              />
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer">
                  <span>Ubah Foto Profil</span>
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} />
                </label>
                <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8]">
                  Data tersimpan terpisah per akun di perangkat ini.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-name" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="p-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
                />
              </div>
              <div>
                <label htmlFor="p-email" className="block text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-1">
                  Alamat Email
                </label>
                <input
                  id="p-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
              >
                Simpan Profil
              </button>
              <button
                type="button"
                onClick={() => setRegisterModalOpen(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Buat / Tambah Akun Baru
              </button>
            </div>
          </form>

          {profiles.length > 1 && (
            <div className="mt-5 pt-4 border-t border-[#C9D6EF]/60 dark:border-[#34415E]">
              <p className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8] mb-2">
                Pindah Akun Lokal Terpisah
              </p>
              <div className="flex flex-wrap gap-2">
                {profiles.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      switchAccount(p.id);
                      setName(p.name);
                      setEmail(p.email);
                    }}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                      p.id === db.profile.id
                        ? 'bg-[#EAF6FF] dark:bg-[#222E49] border-[#6EC6FF] text-[#123456] dark:text-[#F8FAFF]'
                        : 'border-[#C9D6EF] dark:border-[#34415E]'
                    }`}
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </AuroraCard>

        {/* Status Cloud & Offline-First */}
        <AuroraCard className="lg:col-span-5 space-y-4">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                cloudUser
                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                  : 'bg-[#EEF5FD] dark:bg-[#1F2C4C] text-[#3A6FD8] dark:text-[#6EC6FF]'
              }`}
            >
              {cloudUser && isOnline ? <Cloud className="w-5 h-5" /> : <CloudOff className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
                Sinkronisasi Cloud & Mode Offline
              </h2>
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-1 leading-relaxed">
                {cloudUser
                  ? isOnline
                    ? hasPendingCloudWrites
                      ? 'Menyinkronkan perubahan offline ke akun Google Anda...'
                      : `Tersambung dengan ${cloudUser.email}. Data tersimpan aman di perangkat dan cloud.`
                    : `Sedang offline — Anda tetap bebas mencatat transaksi. Perubahan otomatis terkirim ke ${cloudUser.email} saat internet kembali aktif.`
                  : `Mode Offline Aktif (${isOnline ? 'Internet Tersedia' : 'Tanpa Internet'}). Semua catatan langsung tersimpan di perangkat (${formatDateID(db.lastLocalSaveAt)}).`}
              </p>
            </div>
          </div>

          <div className="pt-2 border-t border-[#DCE6F4] dark:border-[#283552] space-y-2.5">
            {cloudUser ? (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={syncingCloud}
                  onClick={() => void syncNowToCloud()}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingCloud ? 'animate-spin' : ''}`} />
                  <span>{syncingCloud ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOutGoogle()}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#EEF5FD] dark:hover:bg-[#1F2C4C] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar dari Cloud</span>
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled={syncingCloud}
                  onClick={() => void signInWithGoogle()}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                >
                  <Cloud className="w-4 h-4" />
                  <span>
                    {syncingCloud
                      ? 'Menghubungkan Akun Google...'
                      : 'Masuk dengan Google (Sinkronisasi Cloud)'}
                  </span>
                </button>
                <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8] leading-relaxed">
                  Masuk dengan Google bersifat opsional. Pengguna tanpa kuota internet tetap bisa memakai seluruh fitur pencatatan secara penuh tanpa login.
                </p>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[#DCE6F4] dark:border-[#283552] space-y-2">
            <p className="text-xs font-semibold text-[#4D7399] dark:text-[#B6C5E8]">
              Aplikasi Web Progresif (PWA / Android)
            </p>
            <PWAInstallButton variant="full" />
            <p className="text-[11px] text-[#4D7399] dark:text-[#B6C5E8]">
              Dapat dipasang di layar utama ponsel dan tetap berjalan penuh saat offline tanpa kuota internet.
            </p>
          </div>
        </AuroraCard>
      </div>

      {/* Pengaturan Tema */}
      <AuroraCard>
        <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF] mb-1">
          Pengaturan Tema Visual — Celestial Aurora
        </h2>
        <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mb-4">
          Perubahan tema langsung diterapkan tanpa memuat ulang aplikasi dan preferensi tersimpan permanen.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {themeOptions.map((opt) => {
            const active = theme === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setTheme(opt.id);
                  updateSettings({ theme: opt.id });
                }}
                className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#3A6FD8] dark:border-[#6EC6FF] bg-[#EAF6FF] dark:bg-[#222E49] ring-2 ring-[#6EC6FF]/40'
                    : 'border-[#C9D6EF] dark:border-[#34415E] hover:bg-[#EAF6FF]/50 dark:hover:bg-[#222E49]/50'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#123456] dark:text-[#F8FAFF]">
                  {opt.icon}
                  <span>{opt.label}</span>
                </div>
                <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-1">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </AuroraCard>

      {/* Preferensi Umum & Backup / Pemulihan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <AuroraCard className="space-y-4">
          <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF]">
            Preferensi Aplikasi & Notifikasi
          </h2>
          <div className="divide-y divide-[#DCE6F4] dark:divide-[#283552]">
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#4D7399] dark:text-[#B6C5E8]">Bahasa Aplikasi</span>
              <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF]">Bahasa Indonesia (ID)</span>
            </div>
            <div className="py-2.5 flex items-center justify-between text-xs">
              <span className="text-[#4D7399] dark:text-[#B6C5E8]">Mata Uang Utama</span>
              <span className="font-semibold text-[#0F2544] dark:text-[#F8FAFF]">Rupiah (IDR)</span>
            </div>
            <div className="py-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#4D7399] dark:text-[#B6C5E8]">Wilayah & Zona Waktu</span>
                <span className="font-semibold font-mono-num text-[#0F2544] dark:text-[#F8FAFF]">
                  {liveTime} · {region.locationLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={detectingRegion}
                  onClick={async () => {
                    try {
                      const updated = await detectFromGPS(isOnline);
                      notify(`Waktu disesuaikan ke ${updated.locationLabel}.`);
                    } catch (err) {
                      notify(
                        err instanceof Error && err.message
                          ? err.message
                          : 'Gagal membaca lokasi perangkat.',
                        'error'
                      );
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#EEF5FD] dark:bg-[#1F2C4C] text-[#3A6FD8] dark:text-[#6EC6FF] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{detectingRegion ? 'Mendeteksi...' : 'Deteksi Lokasi GPS'}</span>
                </button>
                <select
                  aria-label="Pilih zona waktu wilayah"
                  value={
                    region.mode === 'auto'
                      ? 'auto'
                      : region.mode === 'gps'
                      ? 'gps'
                      : INDONESIAN_REGION_PRESETS.find(
                          (p) =>
                            p.timeZone === region.timeZone && p.locationLabel === region.locationLabel
                        )?.id || 'auto'
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'auto') {
                      const updated = setAutoMode();
                      notify(`Waktu mengikuti perangkat (${updated.locationLabel}).`);
                      return;
                    }
                    const found = INDONESIAN_REGION_PRESETS.find((p) => p.id === val);
                    if (found) {
                      selectPreset(found);
                      notify(`Waktu disesuaikan ke ${found.locationLabel} (${found.zoneLabel}).`);
                    }
                  }}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-xs text-[#0F2544] dark:text-[#F8FAFF]"
                >
                  <option value="auto">Otomatis sesuai perangkat</option>
                  {region.mode === 'gps' && (
                    <option value="gps">Lokasi GPS ({region.locationLabel})</option>
                  )}
                  {INDONESIAN_REGION_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <label className="pt-3 flex items-center justify-between gap-3 cursor-pointer">
              <div>
                <p className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">
                  Notifikasi Pengingat Anggaran & Tagihan
                </p>
                <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8]">
                  Tampilkan peringatan saat pemakaian anggaran mencapai {db.settings.budgetWarningThreshold}%
                </p>
              </div>
              <input
                type="checkbox"
                checked={db.settings.notificationsEnabled}
                onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#3A6FD8] shrink-0"
              />
            </label>
          </div>
        </AuroraCard>

        <AuroraCard className="space-y-4">
          <h2 className="text-base font-bold text-[#123456] dark:text-[#F8FAFF]">
            Cadangan, Pemulihan & Manajemen Data
          </h2>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => {
                exportFullJsonBackup(db, `backup-alexa-${db.profile.id}.json`);
                notify('Cadangan JSON lengkap berhasil diunduh.');
              }}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Cadangkan Data (JSON)
            </button>

            <label className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#EAF6FF] dark:hover:bg-[#222E49] cursor-pointer">
              <Upload className="w-4 h-4" />
              Pulihkan dari JSON
              <input type="file" accept=".json,application/json" className="hidden" onChange={handleImportJson} />
            </label>

            <button
              type="button"
              onClick={loadSampleData}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] text-xs font-semibold cursor-pointer"
            >
              Muat Data Contoh
            </button>
          </div>

          <div className="pt-3 border-t border-[#C9D6EF]/60 dark:border-[#34415E] flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-500/40 text-amber-700 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Kosongkan Data Transaksi
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteAccountOpen(true)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Akun Ini
            </button>
          </div>
        </AuroraCard>
      </div>

      {/* Modal Register Akun Lokal */}
      <ModalSheet open={registerModalOpen} onClose={() => setRegisterModalOpen(false)} title="Buat Akun Lokal Baru" maxWidth="sm">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            registerAccount(newAccName, newAccEmail);
            setName(newAccName || 'Pengguna Alexa');
            setEmail(newAccEmail || 'akun@lokal.alexa');
            setNewAccName('');
            setNewAccEmail('');
            setRegisterModalOpen(false);
          }}
          className="space-y-3"
        >
          <input
            type="text"
            required
            value={newAccName}
            onChange={(e) => setNewAccName(e.target.value)}
            placeholder="Nama lengkap"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
          <input
            type="email"
            required
            value={newAccEmail}
            onChange={(e) => setNewAccEmail(e.target.value)}
            placeholder="Email"
            className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#C9D6EF] dark:border-[#34415E] bg-white dark:bg-[#101629] text-sm"
          />
          <button
            type="submit"
            className="w-full min-h-[44px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold cursor-pointer"
          >
            Buat & Masuk Akun
          </button>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Kosongkan Semua Data Keuangan?"
        message="Seluruh dompet, transaksi, anggaran, target tabungan, utang, aset, dan pengingat pada akun ini akan dihapus permanen. Sebaiknya lakukan cadangan JSON terlebih dahulu."
        confirmLabel="Ya, Kosongkan Data"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetAllUserData();
          setConfirmResetOpen(false);
        }}
      />

      <ConfirmDialog
        open={confirmDeleteAccountOpen}
        title="Hapus Akun Pengguna?"
        message={`Akun "${db.profile.name}" beserta seluruh data lokalnya akan dihapus dari perangkat ini.`}
        confirmLabel="Ya, Hapus Akun"
        onCancel={() => setConfirmDeleteAccountOpen(false)}
        onConfirm={() => {
          deleteCurrentAccount();
          setConfirmDeleteAccountOpen(false);
        }}
      />
    </div>
  );
};
