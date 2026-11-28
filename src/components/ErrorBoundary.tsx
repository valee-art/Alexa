import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kendala pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary menangkap kesalahan:', error, info);
  }

  render(): React.ReactNode {
    if (this.state.hasError) {
      let friendlyMsg = 'Terjadi gangguan tak terduga saat memproses data Anda.';
      try {
        const parsed = JSON.parse(this.state.errorMessage);
        if (parsed && parsed.operationType) {
          friendlyMsg = `Operasi sinkronisasi cloud (${parsed.operationType}) ditolak atau gagal. Data lokal Anda tetap aman di perangkat.`;
        }
      } catch {
        // non-JSON error
      }

      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFF] dark:bg-[#101629] text-[#0F2544] dark:text-[#F8FAFF]">
          <div className="max-w-md w-full p-6 rounded-2xl border border-[#DCE6F4] dark:border-[#283552] bg-white dark:bg-[#19233B] shadow-sm space-y-4">
            <div className="w-11 h-11 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Kendala Aplikasi Terdeteksi</h1>
              <p className="text-xs text-[#4D7399] dark:text-[#B6C5E8] mt-1 leading-relaxed">
                {friendlyMsg}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, errorMessage: '' });
                window.location.reload();
              }}
              className="w-full min-h-[42px] rounded-xl bg-[#3A6FD8] dark:bg-[#6EC6FF] text-white dark:text-[#101629] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Muat Ulang Aplikasi</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
