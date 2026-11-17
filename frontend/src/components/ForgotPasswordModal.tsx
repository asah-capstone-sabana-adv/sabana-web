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
      setError('Masukkan username akun Sabana Admin Anda');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#163827]/35 backdrop-blur-md"
    >
      <div className="glass-modal rounded-[24px] max-w-md w-full p-6 relative">
        <button
          onClick={handleReset}
          aria-label="Tutup dialog reset kata sandi"
          className="absolute top-4 right-4 p-2 text-[#8a9099] hover:text-[#27272a] rounded-full hover:bg-white/70 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="text-center py-4">
            <div className="w-14 h-14 glass-emerald-tint text-[#185c47] rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-8 h-8" />
            </div>
            <h2 className="font-display text-xl font-semibold text-[#27272a] mb-2">Permintaan Reset Dicatat</h2>
            <p className="text-sm text-[#525866] mb-6">
              Permintaan reset kata sandi untuk username{' '}
              <strong className="text-[#185c47]">{username}</strong> telah dicatat. Hubungi admin toko untuk verifikasi.
            </p>
            <button
              onClick={handleReset}
              className="w-full min-h-[42px] py-2.5 px-5 bg-[#185c47] hover:bg-[#134938] text-white rounded-full font-semibold transition-colors cursor-pointer"
            >
              Kembali ke Halaman Login
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 id="forgot-password-title" className="font-display text-lg font-semibold text-[#27272a]">
                  Lupa Kata Sandi?
                </h2>
                <p className="text-xs text-[#8a9099]">
                  Masukkan username terdaftar untuk meminta reset akses admin.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="reset-username" className="block text-xs font-semibold text-[#525866] mb-1.5">
                  Username Admin
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a9099]" />
                  <input
                    id="reset-username"
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (error) setError('');
                    }}
                    placeholder="pegawai1"
                    className="w-full text-sm pl-10 pr-4 py-2.5 rounded-[12px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[#27272a] placeholder-[#8a9099]"
                  />
                </div>
                {error && <p className="text-xs text-[#b44646] mt-1.5 font-medium">{error}</p>}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleReset}
                  className="min-h-[40px] px-4 py-2 text-sm font-medium text-[#525866] hover:text-[#27272a] hover:bg-white/70 rounded-full transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[40px] px-5 py-2 bg-[#185c47] hover:bg-[#134938] disabled:opacity-60 text-white text-sm font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <>
                      <span>Kirim Tautan</span>
                      <ArrowRight className="w-4 h-4" />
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
