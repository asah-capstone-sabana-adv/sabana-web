import React, { useEffect, useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight, KeyRound, Check, AlertCircle, Loader2, ShoppingBag } from 'lucide-react';
import { validateLoginForm, type LoginFormErrors } from '../utils/rentalAuth';
import { authApi } from '../api';
import { API_BASE_URL } from '../api/client';
import { isMockAuth } from '../api/env';
import type { StaffUser } from '../types/auth';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Separator } from './ui/separator';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

interface LoginFormProps {
  onSuccessLogin: (user: StaffUser) => void;
  onOpenForgotPassword: (username: string) => void;
  onOpenSupport: () => void;
  onOpenCatalog?: () => void;
}

export const LoginForm: React.FC<LoginFormProps> = ({
  onSuccessLogin,
  onOpenForgotPassword,
  onOpenSupport,
  onOpenCatalog,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [apiError, setApiError] = useState<string | null>(null);
  const [demoApplied, setDemoApplied] = useState(false);
  const showDemoAccount = isMockAuth();

  // Hangatkan backend Render secara senyap saat halaman login dibuka agar login tidak kena cold-start timeout
  useEffect(() => {
    if (showDemoAccount || typeof fetch !== 'function') return;
    const controller = new AbortController();
    void fetch(`${API_BASE_URL}/public/items`, {
      method: 'GET',
      signal: controller.signal,
    }).catch(() => undefined);
    return () => controller.abort();
  }, [showDemoAccount]);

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
    setUsername('admin1');
    setPassword('sabana2026!');
    setDemoApplied(true);
    setErrors({});
    setApiError(null);
    setTimeout(() => setDemoApplied(false), 2500);
  };

  return (
    <div className="w-full max-w-[380px] mx-auto py-8 px-5 sm:px-6 flex flex-col justify-between min-h-dvh lg:min-h-0 lg:h-full">
      <div />

      <div className="my-auto w-full flex flex-col items-center">
        <div className="mb-5 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-[18px] bg-[#141414]/75 backdrop-blur-md border border-white/20 shadow-[0_12px_28px_rgba(0,0,0,0.32)] flex items-center justify-center mb-3">
            <svg
              viewBox="0 0 1024 1024"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-9 h-9"
              role="img"
              aria-label="Sabana Adventure"
            >
              <path
                d="M527.271 160C528.858 161.711 533.614 170.026 535.104 172.531L550.428 198.209L618.184 311.464C611.177 325.108 598.69 345.139 590.712 358.525L540.47 442.63L539.939 443.257C537.754 442.031 459.717 306.216 450.902 291.147C455.785 280.799 467.821 261.762 474.063 250.96C491.517 220.441 509.25 190.119 527.271 160Z"
                fill="#F6F4F1"
              />
              <path
                d="M168 543.497C234.572 434.171 300.622 324.465 366.146 214.383C372.15 223.034 381.6 240.299 387.215 249.899L430.076 323.432L489.345 425.223C497.677 439.677 509.117 458.114 516.489 472.624C509.676 483.351 502.929 495.732 496.092 506.836C492.442 501.273 489.734 496.819 486.41 491.031C456.271 443.521 426.554 394.671 396.116 347.548L323.547 468.916C315.27 483.015 306.924 497.066 298.511 511.068C297.152 513.337 290.266 525.192 289.182 526.463L279.131 543.356L168 543.497Z"
                fill="#F6F4F1"
              />
              <path
                d="M516.694 538.042C529.093 519.52 541.523 498.146 553.436 479.051L641.047 337.717L666.422 296.82C668.828 292.913 678.099 275.532 681.333 275.042L682.701 277.132C724.031 345.311 765.013 413.728 805.654 482.379L838.422 536.987C843.378 545.207 851.399 557.645 855.571 565.977H747.695C730.428 538.793 711.328 506.517 695.062 479.051C681.874 460.366 665.721 428.628 652.663 410.305C619.677 463.046 577.151 528.225 544.314 580.917C535.143 568.541 525.331 551.201 516.694 538.042Z"
                fill="#F6F4F1"
              />
              <path
                d="M168 798C171.8 792.812 176.697 783.5 180.316 777.627C186.972 766.839 193.603 755.924 200.021 744.969L245.688 668.219C295.04 583.581 345.127 499.464 395.944 415.882C438.816 483.011 481.123 552.338 523.12 620.217L512.105 638.368C510.222 641.807 508.219 645.159 506.112 648.432L448.93 744.829C446.219 749.412 430.915 776.869 427.843 780.128C425.047 785.456 420.614 792.486 417.53 798H168Z"
                fill="#E4DED2"
              />
              <path
                d="M652.534 469.569C654.308 471.492 666.186 492.967 668.216 496.549L703.309 558.059C749.027 637.607 794.283 717.53 839.071 797.831L659.66 797.878H460.771C465.253 791.379 648.434 477.098 652.534 469.569L524.071 705.052L611.789 544.165C611.789 544.165 638.848 493.661 652.534 469.569Z"
                fill="#E4DED2"
              />
            </svg>
          </div>
          <div className="inline-flex items-baseline gap-1.5 uppercase text-[19px] leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
            <span className="font-sabana-brand font-normal text-[#F6F4F1]">SABANA</span>
            <span className="font-sabana-subtitle font-bold text-[#F6F4F1]/90">ADVENTURE</span>
          </div>
        </div>

        <div className="w-full rounded-[28px] bg-white/78 backdrop-blur-xl border border-white/60 shadow-[0_20px_48px_rgba(0,0,0,0.32)] p-6">
          <div className="mb-5 text-center">
            <h1 className="font-display text-[22px] font-semibold tracking-[-0.02em] text-[#1C1812]">
              Masuk Pegawai
            </h1>
            <p className="text-[13px] text-[#5A4E3F] mt-1">
              Kelola pesanan, stok &amp; rekap harian
            </p>
          </div>

        {/* Baris Akun Demo (khusus Mock Mode) */}
        {showDemoAccount && (
          <button
            type="button"
            onClick={handleFillDemo}
            className="w-full mb-5 px-3 py-2 rounded-lg bg-muted/70 hover:bg-accent border border-border hover:border-primary/30 flex items-center justify-between text-xs transition-colors cursor-pointer active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              <KeyRound className="w-3.5 h-3.5 stroke-[1.5] text-[var(--sabana-growth)] dark:text-[#C7CBB8] shrink-0" />
              <span>
                Demo: <strong className="font-mono font-medium text-foreground">admin1</strong>
              </span>
            </span>
            <span className="font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center gap-1">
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

        {/* Banner Pesan Error API (shadcn Alert) */}
        {apiError && (
          <Alert variant="destructive" className="mb-4">
            <AlertCircle />
            <AlertTitle className="text-xs">Gagal Masuk</AlertTitle>
            <AlertDescription>{apiError}</AlertDescription>
          </Alert>
        )}

        {/* Form Login */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-username" className="text-[#2C251B] font-semibold">Email atau Username</Label>
            <div className="relative">
              <User className="z-10 w-4 h-4 text-[#6B5D4C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errors.username) setErrors((prev) => ({ ...prev, username: undefined }));
                  if (apiError) setApiError(null);
                }}
                placeholder="Masukkan email atau username"
                aria-invalid={!!errors.username}
                className="pl-9 h-11 rounded-[14px] border-[#3B3022]/15 bg-white/65 focus:bg-white/85 backdrop-blur-md text-[#1C1812] placeholder:text-[#786B59]"
              />
            </div>
            {errors.username && (
              <p className="text-xs text-destructive">{errors.username}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password" className="text-[#2C251B] font-semibold">Kata Sandi</Label>
            <div className="relative">
              <Lock className="z-10 w-4 h-4 text-[#6B5D4C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <Input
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
                aria-invalid={!!errors.password}
                className="pl-9 pr-10 h-11 rounded-[14px] border-[#3B3022]/15 bg-white/65 focus:bg-white/85 backdrop-blur-md text-[#1C1812] placeholder:text-[#786B59]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="z-10 absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-[#6B5D4C] hover:text-[#1C1812] focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded-[4px] border-[#3B3022]/30 accent-[#E63C3A] cursor-pointer"
              />
              <span className="text-[13px] text-[#4E4335]">
                Ingat sesi
              </span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(username)}
              className="text-[13px] font-semibold text-[#2A2218] hover:underline transition-colors cursor-pointer min-h-[36px] flex items-center"
            >
              Lupa sandi?
            </button>
          </div>

          <div className="pt-1 flex flex-col gap-2.5">
            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="w-full h-12 rounded-[14px] bg-[#E63C3A] hover:bg-[#D43331] text-[#FFFFFF] font-semibold shadow-[0_6px_16px_rgba(20,20,20,0.14)]"
            >
              {isLoading ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <>
                  <span>Masuk</span>
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>

            {onOpenCatalog && (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={onOpenCatalog}
                className="w-full h-11 rounded-[14px] gap-2 border-[#3B3022]/15 bg-white/60 hover:bg-white/80 backdrop-blur-md text-[#1C1812]"
              >
                <ShoppingBag className="size-4 text-[#E63C3A]" />
                <span>Buka Katalog Pelanggan</span>
              </Button>
            )}
          </div>
        </form>
        </div>
      </div>

      <div>
        <Separator className="mb-4 bg-white/20" />
        <div className="flex items-center justify-center gap-1.5 text-xs text-[#F6F4F1]/85 drop-shadow-[0_1px_4px_rgba(0,0,0,0.45)]">
          <span>Kendala akses?</span>
          <button
            type="button"
            onClick={onOpenSupport}
            className="font-semibold text-[#FFFFFF] hover:underline cursor-pointer"
          >
            Hubungi Bantuan
          </button>
        </div>
      </div>
    </div>
  );
};
