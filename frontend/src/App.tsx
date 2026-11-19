import React, { useState, useEffect, Suspense, lazy } from 'react';
import { SabanaLogo } from './components/SabanaLogo';
import { PhoneMockup } from './components/PhoneMockup';
import { LoginForm } from './components/LoginForm';
import { SupportModal } from './components/SupportModal';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { Toast, type ToastType } from './components/common/Toast';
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
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  useEffect(() => {
    const handleUnauthorized = () => {
      setCurrentUser(null);
      setCurrentView('login');
      setToast({
        message: 'Sesi Anda telah berakhir. Silakan masuk kembali.',
        type: 'error',
      });
    };

    window.addEventListener('sabana:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('sabana:unauthorized', handleUnauthorized);
    };
  }, []);

  const handleLoginSuccess = (user: StaffUser) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
    setToast({
      message: `Selamat datang kembali, ${user.name}`,
      type: 'success',
    });
  };

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    setCurrentUser(null);
    setCurrentView('login');
    setToast({
      message: 'Anda telah keluar dari dashboard',
      type: 'info',
    });
  };

  const handleOpenForgot = (username: string) => {
    setForgotUsername(username);
    setIsForgotOpen(true);
  };

  if (currentView === 'dashboard' && currentUser) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen bg-[#faf9f6] flex items-center justify-center text-sm text-[#78756e]">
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
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#f6f6f3] flex flex-col justify-center items-center p-0 lg:p-6 text-[#171717] font-sans">
      <Toast
        message={toast?.message || null}
        type={toast?.type}
        onClose={() => setToast(null)}
      />

      <div className="w-full max-w-[1080px] min-h-dvh lg:min-h-[680px] bg-white border-0 lg:border lg:border-[#e5e5e0] lg:rounded-[16px] lg:shadow-[0_1px_2px_rgba(0,0,0,0.03)] overflow-hidden flex flex-col lg:flex-row">
        {/* PANEL KIRI: Visual Ringkas (Desktop Only) */}
        <div className="hidden lg:flex w-full lg:w-[52%] bg-[#f6f6f3] border-r border-[#e5e5e0] p-8 flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <SabanaLogo variant="default" showSubtitle={false} />
            <span className="sabana-tag">
              <span className="w-1.5 h-1.5 rounded-full bg-[#185c47]" />
              <span>Jombor, Sleman</span>
            </span>
          </div>

          <div className="my-auto flex flex-col items-center py-4">
            <PhoneMockup />
          </div>

          <div className="flex items-center justify-between text-xs text-[#737373]">
            <span>Sabana Adventure</span>
            <span className="font-mono text-[11px] text-[#525252]">A26-CS204</span>
          </div>
        </div>

        {/* PANEL KANAN: Form Login Pegawai */}
        <div className="w-full lg:w-[48%] bg-white flex-1 flex flex-col justify-between relative">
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
