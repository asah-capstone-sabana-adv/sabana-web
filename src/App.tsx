import React, { useState } from 'react';
import {
  CalendarCheck,
  Sparkles,
  Layers,
  ArrowRight,
  ShieldCheck,
  Compass,
  CheckCircle2,
  LayoutDashboard,
} from 'lucide-react';
import { SabanaLogo } from './components/SabanaLogo';
import { FeatureItem } from './components/FeatureItem';
import { PhoneMockup } from './components/PhoneMockup';
import { LoginForm } from './components/LoginForm';
import { SupportModal } from './components/SupportModal';
import { ForgotPasswordModal } from './components/ForgotPasswordModal';
import { StoreInventoryDashboard } from './components/dashboard/StoreInventoryDashboard';

export default function App() {
  // Current view state: 'dashboard' (default 3-column store inventory) or 'login'
  const [currentView, setCurrentView] = useState<'dashboard' | 'login'>('dashboard');

  const [currentUser, setCurrentUser] = useState<{
    email: string;
    name: string;
    role: string;
  } | null>({
    email: 'admin@sabanaoutdoor.id',
    name: 'Budi Santoso',
    role: 'Super Admin (Owner)',
  });

  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const handleLoginSuccess = (user: { email: string; name: string; role: string }) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
    setToastMessage(`Selamat datang kembali, ${user.name}!`);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setCurrentView('login');
    setToastMessage('Anda telah berhasil keluar dari dashboard.');
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleOpenForgot = (email: string) => {
    setForgotEmail(email);
    setIsForgotOpen(true);
  };

  // If viewing the 3-Column Store Inventory Dashboard
  if (currentView === 'dashboard') {
    return (
      <StoreInventoryDashboard
        onSwitchToLogin={() => setCurrentView('login')}
      />
    );
  }

  // Otherwise show the Split-Screen Login Screen
  return (
    <div className="min-h-screen w-full bg-slate-50 flex flex-col justify-center items-center p-0 md:p-4 lg:p-6 text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-900">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 z-50 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2 bg-emerald-900 text-white px-4 py-2.5 rounded-xl shadow-lg border border-emerald-700 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Floating View Switcher to jump straight to the 3-Column Dashboard */}
      <div className="fixed top-3 right-3 z-40">
        <button
          onClick={() => setCurrentView('dashboard')}
          className="px-3.5 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all"
        >
          <LayoutDashboard className="w-3.5 h-3.5 text-emerald-400" />
          <span>Lihat Dashboard 3-Kolom</span>
        </button>
      </div>

      {/* Main Container: Split-Screen Card (60% Left Desktop, 40% Right Desktop) */}
      <div className="w-full max-w-[1340px] min-h-screen md:min-h-[720px] lg:min-h-[760px] bg-white md:rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-200/70 overflow-hidden flex flex-col-reverse lg:flex-row">
        
        {/* ========================================================= */}
        {/* PANEL KIRI: Visual & Branding (60% Lebar Desktop)        */}
        {/* ========================================================= */}
        <div className="w-full lg:w-[58%] xl:w-[60%] bg-gradient-to-br from-emerald-50/90 via-teal-50/50 to-emerald-100/50 border-t lg:border-t-0 lg:border-r border-emerald-200/60 p-6 sm:p-8 lg:p-10 flex flex-col justify-between relative overflow-hidden">
          
          {/* Subtle Topographic / Nature Pattern Overlay */}
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#047857_1px,transparent_1px)] [background-size:16px_16px]" />

          {/* Top Header: Sabana Adventure Logo (visible on desktop) */}
          <div className="relative z-10 hidden lg:flex items-center justify-between">
            <SabanaLogo variant="default" showSubtitle={true} />
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100/80 text-emerald-800 border border-emerald-200 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              <span>Portal Admin v2.4</span>
            </div>
          </div>

          {/* Center Content: Main Headline, Features, and Phone Mockup */}
          <div className="relative z-10 my-4 lg:my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            {/* Left Col inside panel: Headline & 3 Key Value Props (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-3xl lg:text-[38px] font-extrabold text-slate-900 tracking-tight leading-[1.18]">
                  Kelola Bisnis Rental Outdoor{' '}
                  <span className="text-emerald-700 underline decoration-emerald-300 decoration-wavy decoration-2">
                    Lebih Cepat
                  </span>{' '}
                  & Otomatis
                </h2>
                <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
                  Platform manajemen rental all-in-one untuk memantau pesanan, stok alat, rekap harian, dan ekstraksi chat WhatsApp berbasis AI.
                </p>
              </div>

              {/* 3 Poin Keunggulan Fitur */}
              <div className="space-y-4 pt-1">
                <FeatureItem
                  icon={CalendarCheck}
                  title="Kelola Pesanan Mudah"
                  description="Pantau pesanan masuk, booking, disiapkan, hingga pengembalian dengan alur terstruktur."
                />
                <FeatureItem
                  icon={Sparkles}
                  title="Ekstraksi Chat WA AI"
                  description="Ubah pesan WhatsApp pelanggan jadi draf pesanan instan tanpa input manual berulang."
                  badge="AI Powered"
                />
                <FeatureItem
                  icon={Layers}
                  title="Kontrol Stok Real-time"
                  description="Pantau status alat: Ready, Kotor, Dicuci, hingga Rusak secara akurat antar shift."
                />
              </div>

              {/* Trust Indicators / Badges */}
              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Data Inventaris Aman</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-emerald-600" />
                  <span>Dipercaya 120+ Rental Se-Indonesia</span>
                </div>
              </div>
            </div>

            {/* Right Col inside panel: Smartphone Mockup on 3D Green Podium (5 cols) */}
            <div className="lg:col-span-5 flex justify-center items-center">
              <PhoneMockup />
            </div>
          </div>

          {/* Bottom Left Note */}
          <div className="relative z-10 pt-4 border-t border-emerald-200/50 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 gap-2">
            <span>&copy; {new Date().getFullYear()} Sabana Adventure &bull; Solusi Digital Rental Outdoor</span>
            <div className="flex items-center gap-3">
              <span className="text-emerald-700 font-medium">Bantuan Operasional 24/7</span>
            </div>
          </div>
        </div>

        {/* ========================================================= */}
        {/* PANEL KANAN: Form Login (40% Lebar Desktop)               */}
        {/* ========================================================= */}
        <div className="w-full lg:w-[42%] xl:w-[40%] bg-white flex flex-col justify-center relative">
          <LoginForm
            onSuccessLogin={handleLoginSuccess}
            onOpenForgotPassword={handleOpenForgot}
            onOpenSupport={() => setIsSupportOpen(true)}
          />
        </div>

      </div>

      {/* Support Dialog Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />

      {/* Forgot Password Dialog Modal */}
      <ForgotPasswordModal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        defaultEmail={forgotEmail}
      />
    </div>
  );
}
