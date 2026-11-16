import React, { useState, useEffect } from 'react';
import {
  CalendarCheck,
  Sparkles,
  Layers,
  ShieldCheck,
  Compass,
} from 'lucide-react';
import { SabanaLogo } from './components/SabanaLogo';
import { FeatureItem } from './components/FeatureItem';
import { PhoneMockup } from './components/PhoneMockup';
import { LoginForm } from './components/LoginForm';
import { SupportModal } from './components/SupportModal';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { StoreInventoryDashboard } from './components/dashboard/StoreInventoryDashboard';
import { Toast, type ToastType } from './components/common/Toast';
import { authApi } from './api';
import type { StaffUser } from './types/auth';

export default function App() {
  // Inisialisasi auth dari sesi localStorage jika ada
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(() => {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      const stored = localStorage.getItem('sabana_current_user');
      const token = localStorage.getItem('sabana_auth_token');
      if (stored && token) {
        try {
          return JSON.parse(stored);
        } catch {}
      }
    }
    return null;
  });

  const [currentView, setCurrentView] = useState<'dashboard' | 'login'>(() => {
    if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
      const token = localStorage.getItem('sabana_auth_token');
      if (token) return 'dashboard';
    }
    return 'login';
  });

  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  // Tangani event global 401 Unauthorized dari Axios interceptor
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
      message: `Selamat datang kembali, ${user.name}!`,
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
      message: 'Anda telah berhasil keluar dari dashboard.',
      type: 'info',
    });
  };

  const handleOpenForgot = (email: string) => {
    setForgotEmail(email);
    setIsForgotOpen(true);
  };

  // Jika sedang login dan berada di Dashboard
  if (currentView === 'dashboard' && currentUser) {
    return (
      <StoreInventoryDashboard
        onSwitchToLogin={handleLogout}
        currentUser={{
          email: currentUser.email,
          name: currentUser.name,
          role: 'Pegawai Toko',
        }}
        onLogin={(user) => {
          setCurrentUser({
            id: 'usr-jombor-01',
            email: user.email,
            name: user.name,
            role: 'staff',
          });
        }}
        onLogout={handleLogout}
      />
    );
  }

  // Tampilan Layar Login (Responsive: Mobile Adventure Theme x Desktop Split-Screen)
  return (
    <div className="min-h-screen w-full bg-[#071711] lg:bg-[#f8fafc] flex flex-col justify-center items-center p-0 md:p-4 lg:p-6 text-[#27272a] font-sans">
      {/* Toast Notifikasi Global */}
      <Toast
        message={toast?.message || null}
        type={toast?.type}
        onClose={() => setToast(null)}
      />

      {/* Main Container Split-Screen */}
      <div className="w-full max-w-[1340px] min-h-screen lg:min-h-[760px] bg-[#0d2119] lg:bg-white lg:border border-[#e9ebed] lg:rounded-[20px] shadow-sm overflow-hidden flex flex-col lg:flex-row">
        
        {/* PANEL KIRI: Visual & Branding (Desktop Only) */}
        <div className="hidden lg:flex w-full lg:w-[56%] xl:w-[58%] bg-[#e9f2ed]/40 border-r border-[#e9ebed] p-8 lg:p-11 flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <SabanaLogo variant="default" showSubtitle={true} />
            <span className="text-[12px] font-semibold text-[#185c47] px-3.5 py-1.5 rounded-full bg-white border border-[#185c47]/20">
              Operasional Jombor
            </span>
          </div>

          <div className="my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="font-display text-3xl lg:text-[34px] font-bold text-[#27272a] tracking-tight leading-[1.2]">
                  Kelola Rental Outdoor{' '}
                  <span className="text-[#185c47]">Cepat &amp; Praktis</span>
                </h2>
                <p className="text-[14px] text-[#525866] mt-3 leading-[1.5]">
                  Dashboard operasional pegawai toko untuk mengelola pesanan sewa, ketersediaan stok alat camping, dan draf otomatis chat WhatsApp.
                </p>
              </div>

              <div className="space-y-4 pt-1">
                <FeatureItem
                  icon={CalendarCheck}
                  title="Alur Pesanan Terstruktur"
                  description="Kelola 5 tahapan pesanan: Booking, Diambil, Dikembalikan, hingga Selesai."
                />
                <FeatureItem
                  icon={Sparkles}
                  title="Draf Chat WhatsApp"
                  description="Konversi pesan chat sewa pelanggan menjadi draf pesanan hanya dengan sekali klik."
                  badge="Otomatis"
                />
                <FeatureItem
                  icon={Layers}
                  title="Kontrol Stok Real-time"
                  description="Pantau total aset dan alat yang sedang disewa secara akurat antar shift pegawai."
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4 text-[13px] font-medium text-[#525866]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#185c47]" />
                  <span>Sistem Inventaris Jombor</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-[#185c47]" />
                  <span>Sleman, D.I. Yogyakarta</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center items-center">
              <PhoneMockup />
            </div>
          </div>

          <div className="pt-4 border-t border-[#e9ebed] flex flex-row items-center justify-between text-xs text-[#525866]">
            <span>&copy; {new Date().getFullYear()} Sabana Adventure</span>
            <span className="text-[#185c47] font-medium">Tim A26-CS204</span>
          </div>
        </div>

        {/* PANEL KANAN: Form Login Pegawai (Mobile Immersive & Desktop Form) */}
        <div className="w-full lg:w-[44%] xl:w-[42%] bg-[#0d2119] flex-1 flex flex-col justify-between relative">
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
        defaultEmail={forgotEmail}
      />
    </div>
  );
}
