import React, { useState, useEffect, Suspense, lazy } from 'react';
import { SabanaLogo } from './components/SabanaLogo';
import { SplashIntro } from './components/SplashIntro';
import { PhoneMockup } from './components/PhoneMockup';
import { LoginForm } from './components/LoginForm';
import { SupportModal } from './components/SupportModal';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { PwaInstallPromptSheet } from './components/PwaInstallPromptSheet';
import { Toaster } from './components/ui/sonner';
import { Badge } from './components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from './components/ui/alert';
import { Button } from './components/ui/button';
import { WifiOff, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from './api';
import { readSession } from './utils/authSession';
import { applyServiceWorkerUpdate, isChunkLoadError } from './utils/pwa';
import { applyStylePreset, saveStylePreset } from './utils/theme';
import { resetAdminBackground } from './utils/adminBackground';
import type { StaffUser } from './types/auth';

function lazyWithChunkRecovery<T extends React.ComponentType<any>>(
  loader: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    try {
      return await loader();
    } catch (error) {
      if (typeof window !== 'undefined' && isChunkLoadError(error)) {
        const key = 'sabana_chunk_reload_once';
        if (!window.sessionStorage.getItem(key)) {
          window.sessionStorage.setItem(key, '1');
          window.location.reload();
        }
      }
      throw error;
    }
  });
}

const StoreInventoryDashboard = lazyWithChunkRecovery(() =>
  import('./components/dashboard/StoreInventoryDashboard').then((mod) => ({
    default: mod.StoreInventoryDashboard,
  }))
);

const CustomerCatalogPage = lazyWithChunkRecovery(() =>
  import('./components/catalog/CustomerCatalogPage').then((mod) => ({
    default: mod.CustomerCatalogPage,
  }))
);

function isCatalogPath(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  return (
    path === '/katalog' ||
    path === '/catalog' ||
    path.startsWith('/katalog/') ||
    path.startsWith('/catalog/')
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(
    () => readSession()?.user ?? null
  );

  const [currentView, setCurrentView] = useState<'dashboard' | 'login' | 'catalog'>(() => {
    if (isCatalogPath()) return 'catalog';
    return readSession()?.token ? 'dashboard' : 'login';
  });

  const [authStep, setAuthStep] = useState<'welcome' | 'login'>('welcome');
  const [welcomeIntroPhase, setWelcomeIntroPhase] = useState<'holding' | 'entering' | 'done'>(() => {
    if (typeof window === 'undefined') return 'done';
    try {
      return window.sessionStorage.getItem('sabana_intro_seen') === '1' ? 'done' : 'holding';
    } catch {
      return 'done';
    }
  });
  const [showPostLoginInstall, setShowPostLoginInstall] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotUsername, setForgotUsername] = useState('');
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [swUpdateReg, setSwUpdateReg] = useState<ServiceWorkerRegistration | null>(null);
  const [isServerRecovering, setIsServerRecovering] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    const handleSwUpdate = (event: Event) => {
      const custom = event as CustomEvent<ServiceWorkerRegistration>;
      if (custom.detail) setSwUpdateReg(custom.detail);
    };
    const handleServerRecovering = () => setIsServerRecovering(true);
    const handleServerRecovered = () => setIsServerRecovering(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('sabana:sw-update', handleSwUpdate);
    window.addEventListener('sabana:server-recovering', handleServerRecovering);
    window.addEventListener('sabana:server-recovered', handleServerRecovered);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('sabana:sw-update', handleSwUpdate);
      window.removeEventListener('sabana:server-recovering', handleServerRecovering);
      window.removeEventListener('sabana:server-recovered', handleServerRecovered);
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (isCatalogPath()) {
        setCurrentView('catalog');
      } else if (readSession()?.token) {
        setCurrentView('dashboard');
      } else {
        setCurrentView('login');
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const resetToDefaultWinterTheme = () => {
    saveStylePreset('apple-ios-dark');
    applyStylePreset('apple-ios-dark');
    resetAdminBackground();
  };

  useEffect(() => {
    const handleUnauthorized = () => {
      resetToDefaultWinterTheme();
      setShowPostLoginInstall(false);
      setCurrentUser(null);
      setAuthStep('login');
      setCurrentView('login');
      toast.error('Sesi Anda telah berakhir. Silakan masuk kembali.');
    };

    window.addEventListener('sabana:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('sabana:unauthorized', handleUnauthorized);
    };
  }, []);

  // Login selalu tampil gelap agar panel visual & form konsisten saat boot tanpa sesi.
  useEffect(() => {
    if (currentView === 'login') {
      applyStylePreset('apple-ios-dark');
    }
  }, [currentView]);

  // Snap iOS PWA viewport back to y=0 after Face ID / Autofill dismisses
  useEffect(() => {
    if (currentView !== 'login' || typeof window === 'undefined') return;

    let rafId = 0;
    const restoreViewportTop = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      rafId = window.requestAnimationFrame(() => {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
          return;
        }
        if (window.scrollY !== 0) {
          window.scrollTo(0, 0);
        }
      });
    };

    const vv = window.visualViewport;
    vv?.addEventListener('resize', restoreViewportTop);
    vv?.addEventListener('scroll', restoreViewportTop);
    window.addEventListener('focusout', restoreViewportTop);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      vv?.removeEventListener('resize', restoreViewportTop);
      vv?.removeEventListener('scroll', restoreViewportTop);
      window.removeEventListener('focusout', restoreViewportTop);
    };
  }, [currentView]);

  const handleLoginSuccess = (user: StaffUser) => {
    resetToDefaultWinterTheme();
    setShowPostLoginInstall(true);
    setCurrentUser(user);
    setCurrentView('dashboard');
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    toast.success(`Selamat datang kembali, ${user.name}`);
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch { }
    resetToDefaultWinterTheme();
    setShowPostLoginInstall(false);
    setCurrentUser(null);
    setAuthStep('login');
    setCurrentView('login');
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    toast.info('Anda telah keluar dari dashboard');
  };

  const handleOpenForgot = (username: string) => {
    setForgotUsername(username);
    setIsForgotOpen(true);
  };

  const navigateToCatalog = () => {
    if (window.location.pathname !== '/katalog') {
      window.history.pushState(null, '', '/katalog');
    }
    setCurrentView('catalog');
  };

  const navigateToLogin = () => {
    if (window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
    setAuthStep('login');
    setCurrentView('login');
  };

  const pwaBanner = (isOffline || swUpdateReg || isServerRecovering) && (
    <div className="fixed top-[calc(0.75rem+env(safe-area-inset-top))] left-4 right-4 z-50 md:left-auto md:right-4 md:max-w-sm space-y-2">
      {isOffline ? (
        <Alert variant="destructive" className="shadow-lg backdrop-blur-md">
          <WifiOff />
          <AlertTitle className="text-xs">Koneksi Terputus</AlertTitle>
          <AlertDescription>
            Anda sedang offline. Perubahan stok &amp; pesanan butuh koneksi internet.
          </AlertDescription>
        </Alert>
      ) : isServerRecovering ? (
        <Alert className="shadow-lg backdrop-blur-md">
          <RefreshCw className="animate-spin text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
          <AlertTitle className="text-xs">Menghubungkan Ulang ke Server</AlertTitle>
          <AlertDescription>
            Server sedang pembaruan singkat. Data Anda tetap aman, mencoba ulang otomatis...
          </AlertDescription>
        </Alert>
      ) : swUpdateReg ? (
        <Alert className="shadow-lg backdrop-blur-md flex items-center justify-between gap-3">
          <RefreshCw className="text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
          <div className="col-start-2 flex-1 min-w-0">
            <AlertTitle className="text-xs">Pembaruan Tersedia</AlertTitle>
            <AlertDescription>Versi terbaru Sabana Adventure siap dipakai.</AlertDescription>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => applyServiceWorkerUpdate(swUpdateReg)}
            className="shrink-0 text-xs"
          >
            Muat Ulang
          </Button>
        </Alert>
      ) : null}
    </div>
  );

  if (currentView === 'catalog') {
    return (
      <>
        <SplashIntro />
        <Toaster position="top-right" richColors />
        {pwaBanner}
        <Suspense
          fallback={
            <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
              Memuat katalog Sabana Adventure...
            </div>
          }
        >
          <CustomerCatalogPage onNavigateToLogin={navigateToLogin} />
        </Suspense>
      </>
    );
  }

  if (currentView === 'dashboard' && currentUser) {
    return (
      <>
        <SplashIntro />
        <Toaster position="top-right" richColors />
        {pwaBanner}
        <Suspense
          fallback={
            <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted-foreground">
              Memuat dashboard Sabana Adventure...
            </div>
          }
        >
          <StoreInventoryDashboard
            onSwitchToLogin={handleLogout}
            currentUser={{
              username: currentUser.username,
              name: currentUser.name,
              role: 'Pegawai Toko',
            }}
            onLogin={(user) => {
              setCurrentUser({
                id: 'usr-jombor-01',
                username: user.username ?? user.email ?? 'pegawai',
                name: user.name,
                role: 'staff',
              });
            }}
            onLogout={handleLogout}
          />
        </Suspense>
        <PwaInstallPromptSheet
          justLoggedIn={showPostLoginInstall}
          onDismissSession={() => setShowPostLoginInstall(false)}
          onInstalled={() => {
            setShowPostLoginInstall(false);
            toast.success('Sabana Adventure berhasil dipasang di perangkat Anda!');
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-[100lvh] w-full bg-[#090B0A] lg:bg-background flex flex-col justify-center items-center p-0 lg:p-6 text-foreground font-sans">
      <SplashIntro
        transitionMode={authStep === 'welcome' ? 'welcome-glide' : 'fade'}
        onStartExit={() => setWelcomeIntroPhase('entering')}
        onComplete={() => setWelcomeIntroPhase('done')}
      />
      <Toaster position="top-right" richColors />
      {pwaBanner}

      <div className="w-full max-w-[1080px] min-h-[100lvh] lg:min-h-[680px] bg-card border-0 lg:border lg:border-border lg:rounded-2xl lg:shadow-sm overflow-hidden flex flex-col lg:flex-row">
        {/* PANEL KIRI: Visual Ringkas (Desktop Only) */}
        <div className="hidden lg:flex w-full lg:w-[52%] mira-page-canvas border-r border-border p-8 flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <SabanaLogo variant="default" showSubtitle={false} />
            <Badge variant="outline" className="gap-1.5 bg-card/80 px-2.5 py-1 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
              <span>Jombor, Sleman</span>
            </Badge>
          </div>

          <div className="my-auto flex flex-col items-center py-4">
            <PhoneMockup />
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Sabana Adventure</span>
            <span className="font-mono text-[11px]">A26-CS204</span>
          </div>
        </div>

        {/* PANEL KANAN: Welcome Interaktif & Form Login Minimalis Gelap */}
        <div className="w-full lg:w-[48%] bg-[#090B0A] flex-1 flex flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 bottom-[calc(-1*max(env(safe-area-inset-bottom,0px),96px))] min-h-[calc(100lvh+96px)] lg:absolute lg:inset-0 lg:bottom-0 lg:min-h-0 z-0"
          >
            <div
              className={`auth-photo absolute inset-0 bg-cover bg-center bg-no-repeat transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${authStep === 'welcome' ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'
                }`}
              style={{ backgroundImage: "url('/assets/welcome-bg.jpg')" }}
            />
            <div
              className={`auth-photo absolute inset-0 bg-cover bg-center bg-no-repeat transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${authStep === 'login' ? 'opacity-100 scale-100' : 'opacity-0 scale-[1.03]'
                }`}
              style={{ backgroundImage: "url('/assets/login-bg.jpg')" }}
            />
            <div
              className={`absolute inset-0 auth-overlay-welcome transition-opacity duration-500 ${authStep === 'welcome' ? 'opacity-100' : 'opacity-0'}`}
            />
            <div
              className={`absolute inset-0 auth-overlay-login transition-opacity duration-500 ${authStep === 'login' ? 'opacity-100' : 'opacity-0'}`}
            />
          </div>
          <div className="relative z-10 flex-1 flex flex-col justify-between">
            <LoginForm
              step={authStep}
              introPhase={welcomeIntroPhase}
              onChangeStep={setAuthStep}
              onSuccessLogin={handleLoginSuccess}
              onOpenForgotPassword={handleOpenForgot}
              onOpenSupport={() => setIsSupportOpen(true)}
              onOpenCatalog={navigateToCatalog}
            />
          </div>
        </div>
      </div>

      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />

      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        defaultUsername={forgotUsername}
      />
    </div>
  );
}
