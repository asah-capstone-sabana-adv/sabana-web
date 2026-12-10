import React, { useEffect, useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Check,
  AlertCircle,
  Loader2,
  ShoppingBag,
} from 'lucide-react';
import { validateLoginForm, type LoginFormErrors } from '../utils/rentalAuth';
import { authApi } from '../api';
import { API_BASE_URL } from '../api/client';
import { isMockAuth } from '../api/env';
import type { StaffUser } from '../types/auth';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

interface LoginFormProps {
  step?: 'welcome' | 'login';
  introPhase?: 'holding' | 'entering' | 'done';
  onChangeStep?: (next: 'welcome' | 'login') => void;
  onSuccessLogin: (user: StaffUser) => void;
  onOpenForgotPassword: (username: string) => void;
  onOpenSupport: () => void;
  onOpenCatalog?: () => void;
}

const SabanaMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 1024 1024"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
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
);

export const LoginForm: React.FC<LoginFormProps> = ({
  step = 'login',
  introPhase = 'done',
  onChangeStep,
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

  if (step === 'welcome') {
    const isIntroHolding = introPhase === 'holding';
    const isLogoSettled = introPhase === 'done';

    return (
      <div className="w-full max-w-[400px] mx-auto px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.75rem,env(safe-area-inset-bottom))] flex flex-col justify-between min-h-[100lvh] lg:min-h-0 lg:h-full text-[#F6F4F1]">
        {/* Top Minimal Emblem + Wordmark (receives pixel-accurate FLIP handoff from SplashIntro) */}
        <div className="flex flex-col items-center pt-2 gap-2.5">
          <div
            data-sabana-welcome-logo="emblem"
            className={`w-12 h-12 rounded-[15px] bg-[#141414]/65 backdrop-blur-md border border-white/18 shadow-[0_12px_28px_rgba(0,0,0,0.35)] flex items-center justify-center transition-opacity ease-out motion-reduce:transition-none ${
              isLogoSettled
                ? 'opacity-100 duration-150'
                : isIntroHolding
                  ? 'opacity-0 duration-0'
                  : 'opacity-100 duration-[180ms] delay-[540ms]'
            }`}
          >
            <SabanaMark className="w-7 h-7" />
          </div>
          <div
            className={`inline-flex items-baseline gap-1.5 uppercase text-[13px] tracking-[0.06em] leading-none drop-shadow-[0_2px_8px_rgba(0,0,0,0.45)] transition-[opacity,transform] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:transform-none ${
              isIntroHolding ? 'opacity-0 translate-y-2' : 'opacity-100 translate-y-0 delay-[260ms]'
            }`}
          >
            <span className="font-sabana-brand font-normal text-[#F6F4F1]">SABANA</span>
            <span className="font-sabana-subtitle font-bold text-[#F6F4F1]/85">ADVENTURE</span>
          </div>
        </div>

        {/* Bottom Minimalist Welcome Block (rises smoothly after logo begins gliding) */}
        <div
          className={`mt-auto pt-12 pb-1 flex flex-col items-center text-center transition-[opacity,transform] duration-[640ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-opacity motion-reduce:delay-0 motion-reduce:transform-none ${
            isIntroHolding ? 'opacity-0 translate-y-5' : 'opacity-100 translate-y-0 delay-[120ms]'
          }`}
        >
          <h1 className="font-display text-[36px] sm:text-[38px] font-semibold tracking-[-0.03em] leading-[1.06] text-[#FFFFFF]">
            Selamat <span className="font-editorial italic font-normal">Datang</span>
          </h1>
          <p className="text-[14px] leading-relaxed text-[#F6F4F1]/72 mt-2 max-w-[290px]">
            Kelola sewa alat gunung, stok &amp; rekap harian dari satu tempat.
          </p>

          <div className="w-full mt-7 space-y-3">
            <button
              type="button"
              onClick={() => onChangeStep?.('login')}
              className="w-full h-[52px] rounded-full bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14] font-bold text-[14.5px] shadow-[0_12px_30px_rgba(0,0,0,0.4)] inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
            >
              <span>Masuk Pegawai</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {onOpenCatalog && (
              <button
                type="button"
                onClick={onOpenCatalog}
                className="w-full h-[52px] rounded-full bg-[#2E1F14]/82 hover:bg-[#3B281A]/90 backdrop-blur-md border border-[#E7E1CE]/22 text-[#F7F5EE] font-semibold text-[14px] inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4 text-[#E7E1CE]" />
                <span>Lihat Katalog Pelanggan</span>
              </button>
            )}
          </div>

          <p className="mt-6 text-[11px] leading-relaxed text-white/45">
            Sabana Adventure &middot; Jombor, Sleman, Yogyakarta
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[400px] mx-auto px-6 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] flex flex-col justify-between min-h-[100lvh] lg:min-h-0 lg:h-full text-[#F6F4F1]">
      {/* Top Bar */}
      <div className="flex items-center justify-between pt-1">
        {onChangeStep ? (
          <button
            type="button"
            onClick={() => onChangeStep('welcome')}
            aria-label="Kembali ke layar sambutan"
            className="w-10 h-10 rounded-full bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/25 text-[#FFFFFF] flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.35)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        ) : (
          <div className="w-10" aria-hidden="true" />
        )}

        <div className="inline-flex items-center gap-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
          <SabanaMark className="w-5 h-5" />
          <span className="font-sabana-brand text-[11.5px] uppercase tracking-[0.06em] text-[#F6F4F1]/90">
            SABANA
          </span>
        </div>
      </div>

      {/* Main Minimalist Dark Form */}
      <div className="my-auto py-6">
        <div className="mb-6">
          <h1 className="font-display text-[32px] font-semibold tracking-[-0.03em] leading-tight text-[#FFFFFF]">
            Masuk <span className="font-editorial italic font-normal">Pegawai</span>
          </h1>
          <p className="text-[13.5px] text-[#F6F4F1]/70 mt-1.5">
            Kelola pesanan, stok &amp; rekap harian
          </p>
        </div>

        {/* Baris Akun Demo (khusus Mock Mode) */}
        {showDemoAccount && (
          <button
            type="button"
            onClick={handleFillDemo}
            className="w-full mb-5 px-3.5 py-2.5 rounded-[14px] bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/18 flex items-center justify-between text-xs text-[#F6F4F1] transition-colors cursor-pointer active:scale-[0.99]"
          >
            <span className="flex items-center gap-2 text-white/75">
              <KeyRound className="w-3.5 h-3.5 stroke-[1.5] text-[#FFFFFF] shrink-0" />
              <span>
                Demo: <strong className="font-mono font-medium text-[#FFFFFF]">admin1</strong>
              </span>
            </span>
            <span className="font-medium text-[#FFFFFF] flex items-center gap-1">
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
          <Alert
            variant="destructive"
            className="mb-5 rounded-[16px] bg-[#E63C3A]/20 border-[#E63C3A]/45 text-[#FFE4E4] backdrop-blur-md [&>svg]:text-[#FCA5A5]"
          >
            <AlertCircle />
            <AlertTitle className="text-xs text-[#FFFFFF]">Gagal Masuk</AlertTitle>
            <AlertDescription className="text-[#FFE4E4]/90">{apiError}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ colorScheme: 'dark' }} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-username" className="text-[12.5px] font-medium text-[#F6F4F1]/85">
              Email atau Username
            </Label>
            <div className="relative">
              <User className="z-10 w-4 h-4 text-white/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="sabana-dark-input pl-10 h-12 rounded-[16px] border-white/18 bg-white/10 focus:bg-white/16 focus:border-white/50 focus-visible:ring-0 backdrop-blur-md text-[#FFFFFF] placeholder:text-white/45 text-[14px]"
              />
            </div>
            {errors.username && (
              <p className="text-xs text-[#FCA5A5]">{errors.username}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password" className="text-[12.5px] font-medium text-[#F6F4F1]/85">
              Kata Sandi
            </Label>
            <div className="relative">
              <Lock className="z-10 w-4 h-4 text-white/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="sabana-dark-input pl-10 pr-11 h-12 rounded-[16px] border-white/18 bg-white/10 focus:bg-white/16 focus:border-white/50 focus-visible:ring-0 backdrop-blur-md text-[#FFFFFF] placeholder:text-white/45 text-[14px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="z-10 absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-full text-white/80 hover:text-white focus:outline-none cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-[#FCA5A5]">{errors.password}</p>
            )}
          </div>

          <div className="flex items-center justify-between pt-0.5">
            <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="sr-only peer"
              />
              <span
                aria-hidden="true"
                className={`w-[18px] h-[18px] rounded-[5px] border-[1.5px] flex items-center justify-center shrink-0 transition-all peer-focus-visible:ring-2 peer-focus-visible:ring-[#E7E1CE] peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-black/40 ${
                  rememberMe
                    ? 'bg-[#E7E1CE] border-[#E7E1CE] text-[#09110F] shadow-[0_2px_8px_rgba(0,0,0,0.35)]'
                    : 'bg-black/35 border-white/75 backdrop-blur-sm'
                }`}
              >
                {rememberMe && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </span>
              <span className="text-[13px] font-medium text-[#F6F4F1]/95">Ingat sesi</span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(username)}
              className="text-[13px] font-semibold text-[#FFFFFF] hover:underline transition-colors cursor-pointer min-h-[36px] flex items-center"
            >
              Lupa sandi?
            </button>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-[52px] rounded-full bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14] font-bold text-[14.5px] shadow-[0_12px_30px_rgba(0,0,0,0.4)] inline-flex items-center justify-center gap-2 disabled:opacity-60 active:scale-[0.99] transition-all cursor-pointer"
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
            </button>
          </div>
        </form>
      </div>

      {/* Bottom Support Link */}
      <div className="pt-4 border-t border-white/15 flex items-center justify-center gap-1.5 text-xs text-[#F6F4F1]/70">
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
  );
};
