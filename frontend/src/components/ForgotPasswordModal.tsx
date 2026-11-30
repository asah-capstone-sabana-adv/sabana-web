import React from 'react';
import { X, KeyRound, ShieldCheck } from 'lucide-react';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultUsername?: string;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  defaultUsername = '',
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <div className="glass-modal rounded-[16px] max-w-md w-full p-6 relative text-[var(--sabana-ink)] space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog reset kata sandi"
          className="absolute top-4 right-4 p-2 text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] rounded-[8px] hover:bg-[var(--sabana-surface-muted)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        <div className="flex items-center gap-3 pr-8">
          <div className="w-10 h-10 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4 stroke-[1.5]" />
          </div>
          <div>
            <h2 id="forgot-password-title" className="font-display text-[17px] font-semibold text-[var(--sabana-ink)]">
              Reset Kata Sandi Pegawai
            </h2>
            <p className="text-xs text-[var(--sabana-muted)]">
              Pengaturan akses dikelola langsung oleh pengelola toko
            </p>
          </div>
        </div>

        <div className="rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] p-4 space-y-2.5 text-[13px] leading-relaxed text-[var(--sabana-ink-secondary)]">
          <p>
            Demi keamanan operasional kasir, pengaturan ulang kata sandi{defaultUsername.trim() ? (
              <> untuk akun <span className="font-mono font-medium text-[var(--sabana-ink)]">{defaultUsername.trim()}</span></>
            ) : null} tidak dilakukan secara otomatis melalui halaman ini.
          </p>
          <div className="flex items-start gap-2 pt-1 text-xs text-[var(--sabana-muted)]">
            <ShieldCheck className="w-4 h-4 stroke-[1.5] shrink-0 mt-0.5 text-[var(--sabana-ink-secondary)]" />
            <span>
              Hubungi Kepala Toko atau pengelola Sabana Adventure Jombor secara langsung untuk verifikasi dan pembaruan kata sandi akun pegawai.
            </span>
          </div>
        </div>

        <div className="pt-1 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] py-2 px-4 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer"
          >
            Kembali ke halaman masuk
          </button>
        </div>
      </div>
    </div>
  );
};
