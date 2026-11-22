import React, { useEffect, useState } from 'react';
import { User, Lock, Eye, EyeOff, ArrowRight, KeyRound, Check, AlertCircle, Loader2, Sun, Moon, ShoppingBag } from 'lucide-react';
import { SabanaLogo } from './SabanaLogo';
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
import {
  applyThemePreference,
  getSystemPrefersDark,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
} from '../utils/theme';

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
  const [isDark, setIsDark] = useState(
    () => resolveTheme(readThemePreference(), getSystemPrefersDark()) === 'dark'
  );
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

  const toggleQuickTheme = () => {
    const next = isDark ? 'light' : 'dark';
    saveThemePreference(next);
    applyThemePreference(next);
    setIsDark(next === 'dark');
  };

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
      <div className="flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={toggleQuickTheme}
          aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
          title={isDark ? 'Mode Terang' : 'Mode Gelap'}
        >
          {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
      </div>

      <div className="my-auto">
        <div className="mb-6 text-center flex flex-col items-center">
          <SabanaLogo layout="stacked" showSubtitle={false} />
          <p className="text-[13px] text-muted-foreground mt-1.5">
            Masuk Pegawai Toko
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
            <Label htmlFor="login-username">Email atau Username</Label>
            <div className="relative">
              <User className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="pl-9 h-10"
              />
            </div>
            {errors.username && (
              <p className="text-xs text-destructive">{errors.username}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password">Kata Sandi</Label>
            <div className="relative">
              <Lock className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
                className="pl-9 pr-10 h-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus:outline-none cursor-pointer"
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
                className="w-4 h-4 rounded-[4px] border-border accent-primary cursor-pointer"
              />
              <span className="text-[13px] text-muted-foreground">
                Ingat sesi
              </span>
            </label>

            <button
              type="button"
              onClick={() => onOpenForgotPassword(username)}
              className="text-[13px] font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline transition-colors cursor-pointer min-h-[36px] flex items-center"
            >
              Lupa sandi?
            </button>
          </div>

          <div className="pt-1 flex flex-col gap-2">
            <Button
              type="submit"
              size="lg"
              disabled={isLoading}
              className="w-full"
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
                className="w-full gap-2 border-border/80 hover:bg-accent/60"
              >
                <ShoppingBag className="size-4 text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
                <span>Buka Katalog Pelanggan</span>
              </Button>
            )}
          </div>
        </form>
      </div>

      <div>
        <Separator className="mb-4" />
        <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
          <span>Kendala akses?</span>
          <button
            type="button"
            onClick={onOpenSupport}
            className="font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer"
          >
            Hubungi Bantuan
          </button>
        </div>
      </div>
    </div>
  );
};
