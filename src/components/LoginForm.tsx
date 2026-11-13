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
    <div className="w-full max-w-[440px] mx-auto pt-14 pb-6 lg:py-8 px-4 sm:px-6 flex flex-col justify-between h-full">
      <div>
        <div className="mb-6">
          <SabanaLogo variant="default" showSubtitle={false} className="mb-4" />
          <div className="text-[10px] font-semibold tracking-[1.5px] text-[#185c47] uppercase">
            Dashboard Login
          </div>
          <h1 className="text-[27px] font-bold text-[#27272a] tracking-[-1px] mt-1 leading-tight">
            Selamat Datang Kembali
          </h1>
          <p className="text-[13px] text-[#8a9099] mt-2 leading-relaxed">
            Masuk untuk mengelola operasional dan transaksi rental outdoor Anda.
          </p>
        </div>

        {/* Demo Akun Instan */}
        <div className="mb-6 p-3 rounded-[11px] bg-[#f8fafc] border border-[#e9ebed]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold text-[#27272a] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#185c47]" />
              Demo Akun Instan
            </span>
            {demoRoleApplied && (
              <span className="text-[10px] font-semibold text-[#185c47] bg-[#e9f2ed] px-2 py-0.5 rounded-[6px] flex items-center gap-1">
                <Check className="w-3 h-3" /> {demoRoleApplied} terisi
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleFillDemo('admin')}
              className="px-3 py-1.5 text-xs font-medium rounded-[7px] bg-white hover:bg-[#e9f2ed] text-[#27272a] hover:text-[#185c47] border border-[#e9ebed] transition-colors text-left flex items-center justify-between cursor-pointer"
            >
              <span>Super Admin</span>
              <span className="text-[10px] text-[#185c47]">&rarr;</span>
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo('staff')}
              className="px-3 py-1.5 text-xs font-medium rounded-[7px] bg-white hover:bg-[#e9f2ed] text-[#27272a] hover:text-[#185c47] border border-[#e9ebed] transition-colors text-left flex items-center justify-between cursor-pointer"
            >
              <span>Staff Gudang</span>
              <span className="text-[10px] text-[#185c47]">&rarr;</span>
            </button>
          </div>
        </div>

        {/* Main Login Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-[11px] font-semibold text-[#27272a] uppercase tracking-[0.8px] mb-1.5"
            >
              Email / Username
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8a9099]">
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
                className={`w-full text-[13px] pl-10 pr-4 py-2.5 rounded-[8px] border bg-white text-[#27272a] placeholder:text-[#8a9099] transition-colors focus:outline-none focus:border-[#185c47] ${
                  errors.email ? 'border-[#b44646] bg-[#fdf2f2]' : 'border-[#e9ebed]'
                }`}
              />
            </div>
            {errors.email && (
              <p className="text-xs text-[#b44646] font-medium mt-1.5 pl-1">{errors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-[11px] font-semibold text-[#27272a] uppercase tracking-[0.8px] mb-1.5"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#8a9099]">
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
                className={`w-full text-[13px] pl-10 pr-11 py-2.5 rounded-[8px] border bg-white text-[#27272a] placeholder:text-[#8a9099] transition-colors focus:outline-none focus:border-[#185c47] ${
                  errors.password ? 'border-[#b44646] bg-[#fdf2f2]' : 'border-[#e9ebed]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[#8a9099] hover:text-[#27272a] focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-[#b44646] font-medium mt-1.5 pl-1">{errors.password}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded-[4px] border-[#e9ebed] accent-[#185c47] cursor-pointer"
              />
              <span className="text-xs text-[#8a9099] font-medium">
                Ingat saya di perangkat ini
              </span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(email)}
              className="text-xs font-semibold text-[#185c47] hover:underline transition-colors cursor-pointer"
            >
              Lupa password?
            </button>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-6 rounded-[7px] bg-[#185c47] hover:brightness-95 text-white font-semibold text-[13px] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-75"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi Akses...</span>
                </>
              ) : (
                <>
                  <span>Masuk ke Sabana Admin</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      <div className="mt-8 pt-5 border-t border-[#e9ebed] text-center space-y-1.5">
        <p className="text-xs text-[#8a9099]">
          Mengalami kendala?{' '}
          <button
            type="button"
            onClick={onOpenSupport}
            className="font-semibold text-[#185c47] hover:underline cursor-pointer"
          >
            Hubungi Bantuan Support
          </button>
        </p>
        <p className="text-[11px] text-[#a0a5ac]">
          Sabana Adventure Rental Management
        </p>
      </div>
    </div>
  );
};
