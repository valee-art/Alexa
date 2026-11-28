import React, { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Download, Info, Smartphone, WifiOff, X } from 'lucide-react';
import { useFinance } from '../../contexts/FinanceContext';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const AuroraCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  padding?: 'sm' | 'md' | 'lg';
}> = ({ children, className = '', padding = 'md' }) => {
  const padClass = padding === 'sm' ? 'p-4' : padding === 'lg' ? 'p-6 sm:p-7' : 'p-5 sm:p-6';
  return (
    <section className={`celestial-surface rounded-2xl ${padClass} ${className}`}>
      {children}
    </section>
  );
};

export const SectionTabs: React.FC<{
  items: Array<{ id: string; label: string; icon?: React.ReactNode }>;
  activeId: string;
  onChange: (id: string) => void;
}> = ({ items, activeId, onChange }) => {
  return (
    <div className="border-b border-[#DCE6F4] dark:border-[#283552] flex items-center gap-6 overflow-x-auto">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onChange(item.id)}
            className={`relative py-3 text-sm font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              active
                ? 'text-[#3A6FD8] dark:text-[#6EC6FF]'
                : 'text-[#5B7699] dark:text-[#9BB0D3] hover:text-[#0F2544] dark:hover:text-[#F8FAFF]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
            {active && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#3A6FD8] dark:bg-[#6EC6FF]" />
            )}
          </button>
        );
      })}
    </div>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}> = ({ icon, title, description, actionLabel, onAction, secondaryLabel, onSecondary }) => {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-6">
      {icon && (
        <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#EEF5FD] dark:bg-[#1B2540] text-[#3A6FD8] dark:text-[#6EC6FF] mb-3">
          {icon}
        </div>
      )}
      <h3 className="text-sm font-semibold text-[#0F2544] dark:text-[#F8FAFF]">{title}</h3>
      <p className="mt-1 text-xs text-[#5B7699] dark:text-[#9BB0D3] max-w-sm leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:hover:bg-[#58B6F5] text-white dark:text-[#101629] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-[#1E3A5F] dark:text-[#E4ECFA] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const ModalSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, maxWidth = 'md', children }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const widthClass =
    maxWidth === 'sm'
      ? 'sm:max-w-md'
      : maxWidth === 'lg'
      ? 'sm:max-w-2xl'
      : maxWidth === 'xl'
      ? 'sm:max-w-4xl'
      : 'sm:max-w-lg';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F2544]/45 dark:bg-[#060A16]/70 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${widthClass} max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#FFFFFF] dark:bg-[#161F36] border border-[#DCE6F4] dark:border-[#283552] shadow-xl overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden w-10 h-1 bg-[#DCE6F4] dark:bg-[#283552] rounded-full mx-auto mt-3" />
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#DCE6F4] dark:border-[#283552]">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#0F2544] dark:text-[#F8FAFF] truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[#5B7699] dark:text-[#9BB0D3] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-[#5B7699] dark:text-[#9BB0D3] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}> = ({ open, title, message, confirmLabel = 'Ya, Hapus', danger = true, onConfirm, onCancel }) => {
  return (
    <ModalSheet open={open} onClose={onCancel} title={title} maxWidth="sm">
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              danger
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : 'bg-[#6EC6FF]/15 text-[#3A6FD8] dark:text-[#6EC6FF]'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <p className="text-sm text-[#1E3A5F] dark:text-[#E4ECFA] leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-sm font-medium text-[#1E3A5F] dark:text-[#E4ECFA] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[42px] px-5 py-2 rounded-xl text-sm font-semibold text-white cursor-pointer ${
              danger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:text-[#101629]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useFinance();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border shadow-md text-sm font-medium transition-all ${
            toast.type === 'error'
              ? 'bg-rose-50 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-100'
              : toast.type === 'info'
              ? 'bg-[#EEF5FD] dark:bg-[#1B2540] border-[#6EC6FF]/40 text-[#0F2544] dark:text-[#F8FAFF]'
              : 'bg-white dark:bg-[#161F36] border-[#DCE6F4] dark:border-[#283552] text-[#0F2544] dark:text-[#F8FAFF]'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {toast.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
            ) : toast.type === 'info' ? (
              <Info className="w-4 h-4 text-[#3A6FD8] dark:text-[#6EC6FF] shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Tutup notifikasi"
            className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
};

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = React.useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center justify-center gap-2 rounded-xl bg-[#3A6FD8] hover:bg-[#2E5BB8] dark:bg-[#6EC6FF] dark:hover:bg-[#58B6F5] text-white dark:text-[#101629] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          variant === 'full' ? 'w-full min-h-[42px] px-4 py-2 text-xs' : 'min-h-[38px] px-3 py-1.5 text-xs'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Pasang Aplikasi</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border border-[#DCE6F4] dark:border-[#283552] text-[#1E3A5F] dark:text-[#E4ECFA] hover:bg-[#EEF5FD] dark:hover:bg-[#1B2540] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            variant === 'full' ? 'w-full min-h-[42px] px-4 py-2 text-xs' : 'min-h-[38px] px-3 py-1.5 text-xs'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Pasang di iOS</span>
        </button>

        <ModalSheet
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="Pasang ALEXA FINANCE di iPhone / iPad"
          maxWidth="sm"
        >
          <div className="space-y-3 text-sm text-[#1E3A5F] dark:text-[#E4ECFA]">
            <p>1. Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.</p>
            <p>2. Gulir ke bawah dan pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</p>
            <p>3. Ketuk <strong>Tambah</strong> untuk membuka aplikasi dari layar utama.</p>
          </div>
        </ModalSheet>
      </>
    );
  }

  return null;
};

export const OfflineBanner: React.FC = () => {
  const { isOnline } = useFinance();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 text-white px-3.5 py-2 text-xs font-semibold shadow-md">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>Mode Offline — Data tersimpan lokal</span>
    </div>
  );
};
