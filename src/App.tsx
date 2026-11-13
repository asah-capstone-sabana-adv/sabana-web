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
        currentUser={currentUser}
        onLogin={(user) => setCurrentUser(user)}
        onLogout={handleLogout}
      />
    );
  }

  // Otherwise show the Split-Screen Login Screen
  return (
    <div className="min-h-screen w-full bg-[#f8fafc] flex flex-col justify-center items-center p-0 md:p-4 lg:p-6 text-[#27272a] font-sans">
      
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 z-50">
          <div className="flex items-center gap-2 bg-[#185c47] text-white px-4 py-2.5 rounded-[8px] shadow-[0_24px_80px_#16382725] text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 text-[#e9f2ed]" />
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      {/* Floating View Switcher to jump straight to the Dashboard */}
      <div className="fixed top-3 right-3 z-40">
        <button
          onClick={() => setCurrentView('dashboard')}
          className="px-3.5 py-1.5 rounded-[7px] bg-[#185c47] hover:brightness-95 text-white text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
        >
          <LayoutDashboard className="w-3.5 h-3.5 text-white" />
          <span>Lihat Dashboard</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-[1340px] min-h-screen lg:min-h-[760px] bg-white lg:rounded-[11px] border border-[#e9ebed] overflow-hidden flex flex-col lg:flex-row">
        
        {/* PANEL KIRI: Visual & Branding (Desktop Only) */}
        <div className="hidden lg:flex w-full lg:w-[58%] xl:w-[60%] bg-[#f8fafc] lg:border-r border-[#e9ebed] p-8 lg:p-10 flex-col justify-between relative">
          <div className="flex items-center justify-between">
            <SabanaLogo variant="default" showSubtitle={true} />
            <span className="px-3 py-1 rounded-[7px] bg-[#e9f2ed] text-[#185c47] text-xs font-semibold">
              Sistem Manajemen Rental
            </span>
          </div>

          <div className="my-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-3xl lg:text-[34px] font-bold text-[#27272a] tracking-[-1px] leading-[1.18]">
                  Kelola Bisnis Rental Outdoor{' '}
                  <span className="text-[#185c47]">Lebih Cepat</span> &amp; Terstruktur
                </h2>
                <p className="text-[13px] sm:text-sm text-[#8a9099] mt-3 leading-relaxed">
                  Platform manajemen rental untuk memantau pesanan, stok alat per kondisi, rekap harian, dan ekstraksi chat WhatsApp.
                </p>
              </div>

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
                  badge="Otomatis"
                />
                <FeatureItem
                  icon={Layers}
                  title="Kontrol Stok Real-time"
                  description="Pantau status alat: Ready, Kotor, Dicuci, hingga Rusak secara akurat antar shift."
                />
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-medium text-[#8a9099]">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#185c47]" />
                  <span>Data Inventaris Tersinkronisasi</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-[#185c47]" />
                  <span>Operasional Gudang Jombor</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center items-center">
              <PhoneMockup />
            </div>
          </div>

          <div className="pt-4 border-t border-[#e9ebed] flex flex-row items-center justify-between text-xs text-[#8a9099]">
            <span>&copy; {new Date().getFullYear()} Sabana Adventure</span>
            <span className="text-[#185c47] font-medium">Bantuan Operasional</span>
          </div>
        </div>

        {/* PANEL KANAN: Form Login */}
        <div className="w-full lg:w-[42%] xl:w-[40%] bg-white flex-1 flex flex-col justify-between relative">
          <LoginForm
            onSuccessLogin={handleLoginSuccess}
            onOpenForgotPassword={handleOpenForgot}
            onOpenSupport={() => setIsSupportOpen(true)}
          />

          <div className="lg:hidden px-4 pb-6 pt-2">
            <div className="h-20 bg-[#f8fafc] rounded-[11px] flex items-center justify-center gap-5 border border-[#e9ebed]">
              <img src="/assets/products/tenda.png" alt="Tenda Camping" className="h-12 w-12 object-contain" />
              <img src="/assets/products/carrier.png" alt="Carrier Gunung" className="h-12 w-12 object-contain" />
              <img src="/assets/products/sleeping_bag.png" alt="Sleeping Bag" className="h-12 w-12 object-contain" />
              <img src="/assets/products/matras.png" alt="Matras Gunung" className="h-12 w-12 object-contain" />
            </div>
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
        defaultEmail={forgotEmail}
      />
    </div>
  );
}
