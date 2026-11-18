import React, { useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight, KeyRound, Check, AlertCircle } from 'lucide-react';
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
      const msg = err instanceof Error ? err.message : 'Gagal masuk. Periksa kembali akun Anda.';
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
    setTimeout(() => setDemoApplied(false), 2500);
  };

  return (
    <div className="w-full max-w-[380px] mx-auto py-8 px-5 sm:px-6 flex flex-col justify-between min-h-dvh lg:min-h-0 lg:h-full">
      <div className="my-auto">
        <div className="mb-6 text-center flex flex-col items-center">
          <SabanaLogo layout="stacked" showSubtitle={false} />
          <p className="text-[13px] text-[#737373] mt-1.5">
            Masuk Pegawai Toko
          </p>
        </div>

        {/* Baris Akun Demo Ringkas */}
        {showDemoAccount && (
          <button
            type="button"
            onClick={handleFillDemo}
            className="w-full mb-5 px-3 py-2 rounded-[8px] bg-[#f6f6f3] hover:bg-[#edf4f0] border border-[#e5e5e0] hover:border-[#185c47]/25 flex items-center justify-between text-xs transition-colors cursor-pointer active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-[#525252]">
              <KeyRound className="w-3.5 h-3.5 stroke-[1.5] text-[#185c47] shrink-0" />
              <span>
                Demo: <strong className="font-mono font-medium text-[#171717]">pegawai1</strong>
              </span>
            </span>
            <span className="font-medium text-[#185c47] flex items-center gap-1">
              {demoApplied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Terisi</span>
                </>
              ) : (
                <span>Isi otomatis &rarr;</span>
              )}
            </span>
          </button>
        )}

        {/* Banner Pesan Error API */}
        {apiError && (
          <div className="mb-4 p-3 rounded-[8px] bg-[#fef2f2] border border-[#b91c1c]/25 flex items-start gap-2 text-[#b91c1c]">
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
            placeholder="Username"
            error={errors.username}
            leftIcon={<User className="w-4 h-4 stroke-[1.5]" />}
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
            placeholder="Kata sandi"
            error={errors.password}
            leftIcon={<Lock className="w-4 h-4 stroke-[1.5]" />}
            rightIcon={
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="min-h-[40px] min-w-[36px] flex items-center justify-center text-[#737373] hover:text-[#171717] focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4 stroke-[1.5]" /> : <Eye className="w-4 h-4 stroke-[1.5]" />}
              </button>
            }
          />

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded-[4px] border-[#e5e5e0] accent-[#185c47] cursor-pointer"
              />
              <span className="text-[13px] text-[#525252]">
                Ingat sesi
              </span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(username)}
              className="text-[13px] font-medium text-[#185c47] hover:underline transition-colors cursor-pointer min-h-[36px] flex items-center"
            >
              Lupa sandi?
            </button>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              rightIcon={<ArrowRight className="w-4 h-4 stroke-[1.5]" />}
              className="w-full"
            >
              Masuk
            </Button>
          </div>
        </form>
      </div>

      <div className="pt-4 border-t border-[#e5e5e0] flex items-center justify-center gap-1.5 text-xs text-[#737373]">
        <span>Kendala akses?</span>
        <button
          type="button"
          onClick={onOpenSupport}
          className="font-medium text-[#185c47] hover:underline cursor-pointer"
        >
          Hubungi Bantuan
        </button>
      </div>
    </div>
  );
};
