import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles, Check, AlertCircle } from 'lucide-react';
import { SabanaLogo } from './SabanaLogo';
import { validateLoginForm, type LoginFormErrors } from '../utils/rentalAuth';
import { authApi } from '../api';
import type { StaffUser } from '../types/auth';
import { MountainHero } from './MountainHero';

interface LoginFormProps {
  onSuccessLogin: (user: StaffUser) => void;
  onOpenForgotPassword: (email: string) => void;
  onOpenSupport: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccessLogin,
  onOpenForgotPassword,
  onOpenSupport,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [demoApplied, setDemoApplied] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const validation = validateLoginForm(email, password);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsLoading(true);

    try {
      const result = await authApi.login({
        email: email.trim(),
        password,
      });
      onSuccessLogin(result.user);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat masuk. Silakan coba lagi.';
      setApiError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = () => {
    setEmail('admin@sabanaoutdoor.id');
    setPassword('sabana2026!');
    setDemoApplied(true);
    setErrors({});
    setApiError(null);
    setTimeout(() => setDemoApplied(false), 3000);
  };

  return (
    <div className="w-full h-full min-h-screen lg:min-h-0 bg-[#0d2119] text-white flex flex-col justify-between relative overflow-hidden">
      {/* 1. Header Visual Pegunungan Berkabut (Gaya Pathfinders x Sabana) */}
      <div className="relative w-full h-[200px] sm:h-[220px] lg:h-[190px] shrink-0">
        <MountainHero className="h-full" />

        {/* Overlay Logo & Badge Toko */}
        <div className="absolute top-5 left-5 right-5 flex items-center justify-between z-10">
          <SabanaLogo variant="light" showSubtitle={false} />
          <span className="text-[11px] font-semibold text-[#e9f2ed] px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 shadow-xs">
            Operasional Jombor
          </span>
        </div>

        {/* Judul Hero di Atas Lembah */}
        <div className="absolute bottom-3 left-6 right-6 z-10">
          <div className="text-[11px] font-semibold tracking-wider text-[#98d4b8] uppercase">
            Portal Pegawai Toko
          </div>
          <h1 className="font-display text-2xl sm:text-[28px] font-bold text-white tracking-tight leading-tight mt-0.5">
            Selamat Datang Kembali!
          </h1>
          <p className="text-[12px] text-white/75 mt-1 leading-normal">
            Masuk untuk mengelola rental &amp; inventaris outdoor.
          </p>
        </div>
      </div>

      {/* 2. Badan Form Login (Frosted Glass Translucent Sesuai Referensi) */}
      <div className="flex-1 px-6 pt-4 pb-6 flex flex-col justify-between max-w-[440px] mx-auto w-full z-10">
        <div>
          {/* Banner Pesan Error API */}
          {apiError && (
            <div className="mb-4 p-3 rounded-[12px] bg-[#b44646]/25 border border-[#b44646]/50 flex items-start gap-2.5 text-[#ffcaca] animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#ff8f8f]" />
              <div className="text-xs font-medium leading-relaxed">{apiError}</div>
            </div>
          )}

          {/* Form Login Utama */}
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {/* Input Email / Username */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="block text-[12px] font-medium text-white/85"
              >
                Email atau Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/60">
                  <Mail className="w-4 h-4" />
                </div>
                <input
                  id="login-email"
                  name="email"
                  type="text"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    if (apiError) setApiError(null);
                  }}
                  placeholder="admin@sabanaoutdoor.id"
                  className={`w-full min-h-[46px] text-[14px] pl-10 pr-4 py-2.5 rounded-[12px] bg-white/10 hover:bg-white/[0.14] focus:bg-white/[0.18] border border-white/20 text-white placeholder:text-white/40 transition-all focus:outline-none focus:border-[#98d4b8] focus:ring-2 focus:ring-[#98d4b8]/20 ${
                    errors.email ? 'border-[#ff8f8f] bg-[#b44646]/20' : ''
                  }`}
                />
              </div>
              {errors.email && (
                <p className="text-xs text-[#ff8f8f] font-medium mt-1 pl-1">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Input Kata Sandi */}
            <div className="space-y-1.5">
              <label
                htmlFor="login-password"
                className="block text-[12px] font-medium text-white/85"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-white/60">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                    if (apiError) setApiError(null);
                  }}
                  placeholder="Masukkan kata sandi"
                  className={`w-full min-h-[46px] text-[14px] pl-10 pr-11 py-2.5 rounded-[12px] bg-white/10 hover:bg-white/[0.14] focus:bg-white/[0.18] border border-white/20 text-white placeholder:text-white/40 transition-all focus:outline-none focus:border-[#98d4b8] focus:ring-2 focus:ring-[#98d4b8]/20 ${
                    errors.password ? 'border-[#ff8f8f] bg-[#b44646]/20' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  className="min-h-[44px] min-w-[40px] absolute inset-y-0 right-0 flex items-center justify-center text-white/60 hover:text-white focus:outline-none cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#ff8f8f] font-medium mt-1 pl-1">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Checkbox Ingat Sesi & Lupa Password */}
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded-[4px] border-white/30 bg-white/10 accent-[#3d8967] cursor-pointer"
                />
                <span className="text-[13px] text-white/85">Ingat sesi saya</span>
              </label>

              <button
                type="button"
                onClick={() => onOpenForgotPassword(email)}
                className="text-[13px] font-medium text-[#98d4b8] hover:text-white hover:underline transition-colors cursor-pointer min-h-[44px] flex items-center"
              >
                Lupa password?
              </button>
            </div>

            {/* Tombol Masuk Primer (Pill Style Mirip Referensi PATHFINDERS) */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full min-h-[48px] py-3 px-6 rounded-full bg-[#e9f2ed] hover:bg-white text-[#12382b] font-bold text-[15px] flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer shadow-[0_8px_20px_rgba(0,0,0,0.3)] active:scale-[0.98] disabled:opacity-60"
              >
                {isLoading ? (
                  <span>Memverifikasi Akses...</span>
                ) : (
                  <>
                    <span>Masuk ke Dashboard</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Garis Pembatas / Divider */}
          <div className="relative my-6 flex items-center justify-center">
            <div className="w-full border-t border-white/15" />
            <span className="absolute bg-[#0d2119] px-3 text-[11px] font-medium text-white/50 uppercase tracking-wider">
              Akses Cepat Pengujian
            </span>
          </div>

          {/* Tombol Demo Akun Instan (Pill Style) */}
          <button
            type="button"
            onClick={handleFillDemo}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] border border-white/20 text-white/90 text-xs font-medium flex items-center justify-between transition-all cursor-pointer group active:scale-[0.99]"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#98d4b8]" />
              <span>Demo Pegawai: admin@sabanaoutdoor.id</span>
            </span>
            <span className="text-[#98d4b8] group-hover:text-white font-semibold flex items-center gap-1">
              {demoApplied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#98d4b8]" /> Terisi!
                </>
              ) : (
                'Isi Otomatis →'
              )}
            </span>
          </button>
        </div>

        {/* 3. Footer Bantuan */}
        <div className="mt-8 pt-4 border-t border-white/10 text-center space-y-1">
          <p className="text-xs text-white/70">
            Mengalami kendala akun?{' '}
            <button
              type="button"
              onClick={onOpenSupport}
              className="font-semibold text-[#98d4b8] hover:underline cursor-pointer"
            >
              Hubungi Bantuan
            </button>
          </p>
          <p className="text-[11px] text-white/40">
            Sabana Adventure Jombor &bull; Sleman, D.I. Yogyakarta
          </p>
        </div>
      </div>
    </div>
  );
};
