import React, { useState, useEffect, Suspense, lazy } from 'react';
import { SabanaLogo } from './components/SabanaLogo';
import { PhoneMockup } from './components/PhoneMockup';
import { LoginForm } from './components/LoginForm';
import { SupportModal } from './components/SupportModal';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { Toaster } from './components/ui/sonner';
import { Badge } from './components/ui/badge';
import { toast } from 'sonner';
import { authApi } from './api';
import { readSession } from './utils/authSession';
import type { StaffUser } from './types/auth';

const StoreInventoryDashboard = lazy(() =>
  import('./components/dashboard/StoreInventoryDashboard').then((mod) => ({
    default: mod.StoreInventoryDashboard,
  }))
);

export default function App() {
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(
    () => readSession()?.user ?? null
  );

  const [currentView, setCurrentView] = useState<'dashboard' | 'login'>(() =>
    readSession()?.token ? 'dashboard' : 'login'
  );

  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotUsername, setForgotUsername] = useState('');

  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null);
      setCurrentView('login');
      toast.error('Sesi Anda telah berakhir. Silakan masuk kembali.');
    };

    window.addEventListener('sabana:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('sabana:unauthorized', handleUnauthorized);
    };
  }, []);

  const handleLoginSuccess = (user: StaffUser) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
    toast.success(`Selamat datang kembali, ${user.name}`);
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    setCurrentUser(null);
    setCurrentView('login');
    toast.info('Anda telah keluar dari dashboard');
  };

  const handleOpenForgot = (username: string) => {
    setForgotUsername(username);
    setIsForgotOpen(true);
  };

  if (currentView === 'dashboard' && currentUser) {
    return (
      <>
        <Toaster position="top-right" richColors />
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
      </>
    );
  }

  return (
    <div className="min-h-dvh w-full bg-background flex flex-col justify-center items-center p-0 lg:p-6 text-foreground font-sans">
      <Toaster position="top-right" richColors />

      <div className="w-full max-w-[1080px] min-h-dvh lg:min-h-[680px] bg-card border-0 lg:border lg:border-border lg:rounded-2xl lg:shadow-sm overflow-hidden flex flex-col lg:flex-row">
        {/* PANEL KIRI: Visual Ringkas (Desktop Only) */}
        <div className="hidden lg:flex w-full lg:w-[52%] bg-muted/60 border-r border-border p-8 flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <SabanaLogo variant="default" showSubtitle={false} />
            <Badge variant="outline" className="gap-1.5 bg-card/80 px-2.5 py-1 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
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

        {/* PANEL KANAN: Form Login Pegawai */}
        <div className="w-full lg:w-[48%] bg-card flex-1 flex flex-col justify-between relative">
          <LoginForm
            onSuccessLogin={handleLoginSuccess}
            onOpenForgotPassword={handleOpenForgot}
            onOpenSupport={() => setIsSupportOpen(true)}
          />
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
