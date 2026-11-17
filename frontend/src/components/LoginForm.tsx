import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight, Sparkles, Check, AlertCircle } from 'lucide-react';
import { SabanaLogo } from './SabanaLogo';
import { validateLoginForm, type LoginFormErrors } from '../utils/rentalAuth';
import { authApi, isMockMode } from '../api';
import type { StaffUser } from '../types/auth';
import { Button } from './common/Button';
import { Input } from './common/Input';

interface LoginFormProps {
  onSuccessLogin: (user: StaffUser) => void;
  onOpenForgotPassword: (username: string) => void;
  onOpenSupport: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccessLogin,
  onOpenForgotPassword,
  onOpenSupport,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [demoApplied, setDemoApplied] = useState(false);
  const showDemoAccount = isMockMode();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setApiError(null);

    const validation = validateLoginForm(username, password);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsLoading(true);

    try {
      const result = await authApi.login({
        username: username.trim(),
        password,
        rememberMe,
      });
      onSuccessLogin(result.user);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat masuk. Silakan coba lagi.';
      setApiError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFillDemo = () => {
    setUsername('pegawai1');
    setPassword('sabana2026!');
    setDemoApplied(true);
    setErrors({});
    setApiError(null);
    setTimeout(() => setDemoApplied(false), 3000);
  };

  return (
    <div className="w-full max-w-[440px] mx-auto pt-10 pb-6 lg:py-8 px-4 sm:px-6 flex flex-col justify-between h-full">
      <div>
        <div className="mb-6">
          <SabanaLogo variant="default" showSubtitle={false} className="mb-5" />
          <div className="text-[12px] font-semibold text-[#185c47] tracking-wider uppercase">
            Sabana Admin Portal
          </div>
          <h1 className="font-display text-[27px] font-bold text-[#27272a] tracking-tight mt-1 leading-[1.2]">
            Masuk Pegawai Toko
          </h1>
          <p className="text-[13px] text-[#525866] mt-2 leading-[1.5]">
            Akses dashboard operasional sewa alat camping Sabana Adventure Jombor.
          </p>
        </div>

        {/* Demo Akun Instan Pegawai (hanya mode mock / lokal) */}
        {showDemoAccount && (
          <div className="mb-6 p-3.5 rounded-[14px] bg-[#e9f2ed]/70 border border-[#185c47]/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-semibold text-[#185c47] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#185c47]" />
                Akun Demo Pegawai
              </span>
              {demoApplied && (
                <span className="text-[11px] font-medium text-[#185c47] flex items-center gap-1">
                  <Check className="w-3 h-3" /> Kredensial terisi
                </span>
              )}
            </div>
            <p className="text-xs text-[#525866] mb-2.5">
              Gunakan akun demo untuk menguji alur operasional toko:
            </p>
            <button
              type="button"
              onClick={handleFillDemo}
              className="w-full min-h-[44px] px-4 py-2 text-[12px] font-medium rounded-[8px] bg-white hover:bg-[#f8fafc] border border-[#e9ebed] text-[#27272a] hover:text-[#185c47] transition-all flex items-center justify-between cursor-pointer shadow-xs active:scale-[0.99]"
            >
              <span>pegawai1</span>
              <span className="text-[12px] font-semibold text-[#185c47]">Isi Otomatis &rarr;</span>
            </button>
          </div>
        )}

        {/* Banner Pesan Error API */}
        {apiError && (
          <div className="mb-5 p-3.5 rounded-[10px] bg-[#fdf2f2] border border-[#b44646]/30 flex items-start gap-2.5 text-[#b44646]">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="text-xs font-medium leading-relaxed">{apiError}</div>
          </div>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="login-username"
            name="username"
            type="text"
            label="Username"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
              if (apiError) setApiError(null);
            }}
            placeholder="Masukkan username pegawai"
            error={errors.username}
            leftIcon={<User className="w-4 h-4" />}
          />

          <Input
            id="login-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            label="Kata Sandi"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
              if (apiError) setApiError(null);
            }}
            placeholder="Masukkan kata sandi"
            error={errors.password}
            leftIcon={<Lock className="w-4 h-4" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="min-h-[44px] min-w-[36px] flex items-center justify-center text-[#525866] hover:text-[#27272a] focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            }
          />

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[44px]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded-[4px] border-[#e9ebed] accent-[#185c47] cursor-pointer"
              />
              <span className="text-[13px] text-[#525866]">
                Ingat sesi saya
              </span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(username)}
              className="text-[13px] font-medium text-[#185c47] hover:underline transition-colors cursor-pointer min-h-[44px] flex items-center"
            >
              Lupa password?
            </button>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              Masuk ke Dashboard
            </Button>
          </div>
        </form>
      </div>

      <div className="mt-8 pt-5 border-t border-[#e9ebed] text-center space-y-1.5">
        <p className="text-xs text-[#525866]">
          Mengalami kendala akun?{' '}
          <button
            type="button"
            onClick={onOpenSupport}
            className="font-semibold text-[#185c47] hover:underline cursor-pointer"
          >
            Hubungi Bantuan
          </button>
        </p>
        <p className="text-[11px] text-[#8a9099]">
          Sabana Adventure &bull; Operasional Jombor
        </p>
      </div>
    </div>
  );
};
