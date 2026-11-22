import React, { useState } from 'react';
import { X, User, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';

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
  const [username, setUsername] = useState(defaultUsername);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Masukkan username akun pegawai Anda');
      return;
    }
    setError('');
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 1000);
  };

  const handleReset = () => {
    setIsSuccess(false);
    setUsername('');
    setError('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="forgot-password-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
    >
      <div className="glass-modal rounded-[16px] max-w-md w-full p-6 relative text-[var(--sabana-ink)]">
        <button
          onClick={handleReset}
          aria-label="Tutup dialog reset kata sandi"
          className="absolute top-4 right-4 p-2 text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] rounded-[8px] hover:bg-[var(--sabana-surface-muted)] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 stroke-[1.5]" />
        </button>

        {isSuccess ? (
          <div className="text-center py-3">
            <div className="w-12 h-12 glass-emerald-tint text-[#1E3A2E] dark:text-[#C7CBB8] rounded-[10px] flex items-center justify-center mx-auto mb-3">
              <CheckCircle className="w-6 h-6 stroke-[1.5]" />
            </div>
            <h2 className="font-display text-lg font-semibold text-[var(--sabana-ink)] mb-1.5">Permintaan Reset Dicatat</h2>
            <p className="text-xs text-[var(--sabana-ink-secondary)] mb-5 leading-relaxed">
              Permintaan reset kata sandi untuk username{' '}
              <strong className="text-[var(--sabana-ink)] font-mono">{username}</strong> telah dicatat. Hubungi kepala toko untuk verifikasi.
            </p>
            <button
              onClick={handleReset}
              className="w-full min-h-[40px] py-2 px-4 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] rounded-[8px] text-xs font-medium transition-colors cursor-pointer"
            >
              Kembali ke Halaman Login
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-[10px] glass-emerald-tint text-[#1E3A2E] dark:text-[#C7CBB8] flex items-center justify-center">
                <User className="w-5 h-5 stroke-[1.5]" />
              </div>
              <div>
                <h2 id="forgot-password-title" className="font-display text-lg font-semibold text-[var(--sabana-ink)]">
                  Reset Kata Sandi
                </h2>
                <p className="text-xs text-[var(--sabana-muted)]">
                  Masukkan username pegawai untuk meminta pengaturan ulang akses
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-username" className="block text-xs font-medium text-[var(--sabana-ink)] mb-1.5">
                  Username pegawai
                </label>
                <div className="relative">
                  <User className="w-4 h-4 stroke-[1.5] absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sabana-muted)]" />
                  <input
                    id="reset-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="pegawai1"
                    className="w-full text-sm pl-10 pr-4 py-2 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary)] text-[var(--sabana-ink)] placeholder:text-[var(--sabana-muted)]"
                  />
                </div>
                {error && <p className="text-xs text-[var(--sabana-crimson)] mt-1.5 font-medium">{error}</p>}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[38px] px-4 py-2 text-xs font-medium text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] hover:bg-[var(--sabana-surface-muted)] rounded-[8px] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[38px] px-4 py-2 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-60 text-[var(--sabana-on-primary)] text-xs font-medium rounded-[8px] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <span>Kirim Permintaan</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.5]" />
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
