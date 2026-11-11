import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, ArrowRight, Loader2, Sparkles, Check } from 'lucide-react';
import { SabanaLogo } from './SabanaLogo';
import { validateLoginForm, type LoginFormErrors } from '../utils/rentalAuth';

interface LoginFormProps {
  onSuccessLogin: (user: { email: string; role: string; name: string }) => void;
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
  const [demoRoleApplied, setDemoRoleApplied] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const validation = validateLoginForm(email, password);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsLoading(true);

    // Simulate login API call with realistic latency
    setTimeout(() => {
      setIsLoading(false);
      onSuccessLogin({
        email: email.trim(),
        name: email.includes('admin') ? 'Budi Santoso' : 'Rian Outdoor Staff',
        role: email.includes('admin') ? 'Super Admin (Owner)' : 'Staff Operasional & Gudang',
      });
    }, 900);
  };

  const handleFillDemo = (type: 'admin' | 'staff') => {
    if (type === 'admin') {
      setEmail('admin@sabanaoutdoor.id');
      setPassword('sabana2026!');
      setDemoRoleApplied('Super Admin');
    } else {
      setEmail('gudang@sabanaoutdoor.id');
      setPassword('gudang2026!');
      setDemoRoleApplied('Staff Gudang');
    }
    setErrors({});
    setTimeout(() => setDemoRoleApplied(null), 2500);
  };

  return (
    <div className="w-full max-w-[440px] mx-auto py-8 px-4 sm:px-6 flex flex-col justify-between h-full">
      {/* Top Header / Branding on Right Form */}
      <div>
        <div className="mb-6">
          <SabanaLogo variant="default" showSubtitle={false} className="mb-4" />
          <div className="text-[11px] font-bold tracking-widest text-emerald-700 uppercase">
            Dashboard Login
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            Selamat Datang Kembali
          </h1>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            Masuk untuk mengelola operasional dan transaksi rental outdoor Anda.
          </p>
        </div>

        {/* Demo Fast Fill Pill Bar (Makes testing instantaneous & delightful) */}
        <div className="mb-6 p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold text-emerald-900 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Demo Akun Instan
            </span>
            {demoRoleApplied && (
              <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                <Check className="w-3 h-3" /> {demoRoleApplied} terisi
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleFillDemo('admin')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white hover:bg-emerald-100/60 text-slate-700 hover:text-emerald-900 border border-emerald-200 shadow-2xs transition-all text-left flex items-center justify-between"
            >
              <span>👑 Super Admin</span>
              <span className="text-[10px] text-emerald-600">&rarr;</span>
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('staff')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-white hover:bg-emerald-100/60 text-slate-700 hover:text-emerald-900 border border-emerald-200 shadow-2xs transition-all text-left flex items-center justify-between"
            >
              <span>📦 Staff Gudang</span>
              <span className="text-[10px] text-emerald-600">&rarr;</span>
            </button>
          </div>
        </div>

        {/* Main Login Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {/* Email / Username Input */}
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5"
            >
              Email / Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                  if (errors.email) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="Masukkan email atau username Anda"
                className={`w-full text-sm pl-10 pr-4 py-3 rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 transition-colors shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent ${
                  errors.email
                    ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-rose-600 font-medium mt-1.5 pl-1">
                {errors.email}
              </p>
            )}
          </div>

          {/* Password Input */}
          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-1.5"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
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
                  if (errors.password) {
                    setErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                placeholder="Masukkan kata sandi"
                className={`w-full text-sm pl-10 pr-11 py-3 rounded-xl border bg-white text-slate-900 placeholder:text-slate-400 transition-colors shadow-2xs focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-transparent ${
                  errors.password
                    ? 'border-rose-400 ring-1 ring-rose-200 bg-rose-50/20'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-rose-600 font-medium mt-1.5 pl-1">
                {errors.password}
              </p>
            )}
          </div>

          {/* Remember me checkbox & Forgot Password */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-600 cursor-pointer accent-emerald-700"
              />
              <span className="text-xs sm:text-sm text-slate-600 font-medium">
                Ingat saya di perangkat ini
              </span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(email)}
              className="text-xs sm:text-sm font-semibold text-emerald-700 hover:text-emerald-800 hover:underline transition-colors"
            >
              Lupa password?
            </button>
          </div>

          {/* Large CTA Button */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-md shadow-emerald-900/15 hover:shadow-lg transition-all duration-200 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sabana Admin</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Footer Support Contact & Security Assurance */}
      <div className="mt-8 pt-6 border-t border-slate-100 text-center space-y-2">
        <p className="text-xs text-slate-500">
          Mengalami kendala?{' '}
          <button
            type="button"
            onClick={onOpenSupport}
            className="font-bold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
          >
            Hubungi Bantuan Support
          </button>
        </p>
        <p className="text-[11px] text-slate-400">
          Sistem Terenkripsi &bull; Sabana Adventure Rental Platform v2.4
        </p>
      </div>
    </div>
  );
};
