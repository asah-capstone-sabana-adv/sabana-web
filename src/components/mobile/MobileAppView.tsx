import React, { useState, useMemo } from 'react';
import {
  Tent,
  Compass,
  Flame,
  Moon,
  Search,
  Package,
  Layers,
  User,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Mail,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  ShoppingBag,
  Plus,
  Wrench,
  RotateCw,
  Mountain,
  Calendar,
  TrendingUp,
  MessageSquarePlus,
  Sun,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  XCircle,
  Loader2,
} from 'lucide-react';
import {
  type OrderRecord,
  type OrderStatus,
  type DetailedStockItem,
  computeDailyRecap,
  computeInventoryOverview,
} from '../../utils/systemDiagramLogic';
import { type OutdoorEquipment } from '../../utils/inventoryLogic';
import { formatRupiah } from '../../utils/rentalAuth';
import {
  MobileQuickOrderSheet,
  type MobileSampleChatOption,
  type MobileWalkInPayload,
} from './MobileQuickOrderSheet';

type MobileConditionAction =
  | 'markDirtyToWash'
  | 'markDamagedToRepair'
  | 'markCleanToReady'
  | 'kotorToCuci'
  | 'cuciToReady'
  | 'rusakToPerbaiki'
  | 'perbaikiToReady'
  | 'afkirKotor'
  | 'afkirRusak';

interface MobileAppViewProps {
  orders: OrderRecord[];
  equipmentList: OutdoorEquipment[];
  detailedStocks?: DetailedStockItem[];
  sampleChats?: MobileSampleChatOption[];
  toast?: { type: 'success' | 'error' | 'loading'; message: string } | null;
  onShowToast?: (type: 'success' | 'error' | 'loading', message: string) => void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onOpenReturnModal: (order: OrderRecord) => void;
  onOpenCustomerCatalog: () => void;
  onOpenAddModal?: () => void;
  onUpdateCondition?: (item: OutdoorEquipment, action: MobileConditionAction) => void;
  onAdjustTotalAsset?: (targetId: string, delta: number) => void;
  onCreateOrderFromAI?: (order: OrderRecord) => void;
  onConfirmDirectWalkIn?: (payload: MobileWalkInPayload) => boolean;
  onSwitchToDesktop?: () => void;
  onSwitchToLogin?: () => void;
  currentUser?: { email: string; name: string; role: string } | null;
  onLogin?: (user: { email: string; name: string; role: string }) => void;
  onLogout?: () => void;
}

const DEFAULT_MOBILE_SAMPLE_CHATS: MobileSampleChatOption[] = [
  {
    label: 'Trip Gunung Prau (3 Orang)',
    text: `Halo admin Sabana Adventure, saya mau sewa alat outdoor atas nama Fajar Pratama (081298765432).
Rencana trip tanggal 12 November 2026 sampai 14 November 2026.
Barang yang mau disewa:
- 1x Tenda Borneo 4 Person
- 2x Carrier Deuter Aircontact 60L
- 2x Matras Foil Alumunium
Tolong siapkan pasak cadangan ya mas. Makasih.`,
  },
  {
    label: 'Family Camping (Paket Santai)',
    text: `Selamat siang kak Sabana, mau booking sewa camping an Rania Wijaya, WA 081388992211.
Ambil tgl 15 Nov, kembali 17 Nov.
Perlu:
- 1x Tenda Dome Arpenaz 4.2
- 1x Kompor Ultralight Windproof
- 1x Nesting Cooking Set DS-308
Jaminan KTP asli ya kak.`,
  },
  {
    label: 'Walk-in Dadakan (2 Hari)',
    text: `Pelanggan walk-in datang langsung ke kasir toko.
Nama: Dimas Setiawan (085712345678).
Sewa 1 Tenda Dome + 2 Sleeping Bag dacron untuk 2 hari. Jaminan SIM A.`,
  },
];

export const MobileAppView: React.FC<MobileAppViewProps> = ({
  orders,
  equipmentList,
  detailedStocks = [],
  sampleChats = DEFAULT_MOBILE_SAMPLE_CHATS,
  toast,
  onShowToast,
  onUpdateOrderStatus,
  onOpenReturnModal,
  onOpenCustomerCatalog,
  onOpenAddModal,
  onUpdateCondition,
  onAdjustTotalAsset,
  onCreateOrderFromAI,
  onConfirmDirectWalkIn,
  onSwitchToDesktop,
  onSwitchToLogin,
  currentUser,
  onLogin,
  onLogout,
}) => {
  const [activeTab, setActiveTab] = useState<'beranda' | 'rekap' | 'pesanan' | 'stok' | 'profil'>('beranda');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [selectedRecapDate, setSelectedRecapDate] = useState('2026-11-12');
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');
  const [expandedStockId, setExpandedStockId] = useState<string | null>(null);

  // Bottom Sheet 2-Tab "Tambah Pesanan"
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [quickOrderInitialTab, setQuickOrderInitialTab] = useState<'ai-extract' | 'manual-walkin'>('ai-extract');

  // Mobile Profile Login State (when logged out)
  const [loginEmail, setLoginEmail] = useState(currentUser?.email || 'admin@sabanaoutdoor.id');
  const [loginPassword, setLoginPassword] = useState('sabana2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginSuccessToast, setLoginSuccessToast] = useState(false);

  const handleMobileLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setTimeout(() => {
      setIsLoggingIn(false);
      if (onLogin) {
        onLogin({
          email: loginEmail,
          name: 'Budi Santoso',
          role: 'Admin Gudang',
        });
      }
      setLoginSuccessToast(true);
      setTimeout(() => setLoginSuccessToast(false), 3000);
    }, 500);
  };

  // Fallback DetailedStockItem list if detailedStocks prop not supplied
  const resolvedDetailedStocks: DetailedStockItem[] = useMemo(() => {
    if (detailedStocks.length > 0) return detailedStocks;
    return equipmentList.map((eq) => ({
      id: eq.id,
      name: eq.name,
      category: eq.category,
      brand: eq.brand,
      rentalPricePerDay: eq.rentalPricePerDay,
      totalStock: eq.totalStock,
      stockReady: eq.stockReady,
      stockPrepared: eq.stockPrepared || 0,
      stockInUse: eq.stockInUse,
      stockDirty: eq.stockDirty,
      stockWashing: eq.stockWashing || 0,
      stockDamaged: eq.stockDamaged,
      stockRepairing: eq.stockRepairing || 0,
      stockDiscarded: eq.stockDiscarded || 0,
      variants: eq.variants,
      badge: eq.badge,
      rating: eq.rating,
      totalRentedCount: eq.totalRentedCount,
      specifications: eq.specifications,
      description: eq.description,
      imageUrl: eq.imageUrl,
    }));
  }, [detailedStocks, equipmentList]);

  const overview = useMemo(
    () => computeInventoryOverview(resolvedDetailedStocks, orders),
    [resolvedDetailedStocks, orders]
  );

  const dailyRecap = useMemo(
    () => computeDailyRecap(orders, resolvedDetailedStocks, selectedRecapDate),
    [orders, resolvedDetailedStocks, selectedRecapDate]
  );

  const filteredEquipment = useMemo(() => {
    return equipmentList.filter((item) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchCategory =
        !selectedCategory ||
        (selectedCategory === 'Tenda' && item.category.includes('Tenda')) ||
        (selectedCategory === 'Carrier' && item.category.includes('Carrier')) ||
        (selectedCategory === 'Cooking' && item.category.includes('Masak')) ||
        (selectedCategory === 'Sleeping' && item.category.includes('Sleeping')) ||
        (selectedCategory === 'Lighting' && item.category.includes('Lighting')) ||
        (selectedCategory === 'Aksesoris' && item.category.includes('Aksesoris'));
      return matchSearch && matchCategory;
    });
  }, [equipmentList, searchQuery, selectedCategory]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = orderFilter === 'Semua' || o.status === orderFilter;
      const matchesSearch =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.receiptCode.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderFilter, searchQuery]);

  const filteredRecapOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = dailyRecap[recapTab];
    if (!q) return list;
    return list.filter(
      (o) =>
        o.customerName.toLowerCase().includes(q) ||
        o.receiptCode.toLowerCase().includes(q)
    );
  }, [dailyRecap, recapTab, searchQuery]);

  const pendingCount = orders.filter((o) => o.status === 'Diajukan').length;

  const searchPlaceholder =
    activeTab === 'rekap'
      ? 'Cari jadwal nama atau kode resi...'
      : activeTab === 'pesanan'
      ? 'Cari nama penyewa atau kode resi...'
      : activeTab === 'stok'
      ? 'Cari nama alat, merek, atau kategori...'
      : 'Cari tenda, carrier, atau alat...';

  const openQuickOrder = (tab: 'ai-extract' | 'manual-walkin' = 'ai-extract') => {
    setQuickOrderInitialTab(tab);
    setIsQuickOrderOpen(true);
  };

  return (
    <div className="w-full min-h-screen sabana-glass-bg flex flex-col text-[#27272a] text-[14px] leading-[1.45]">
      {/* ================================================================= */}
      {/* 1. FROSTED APPLE TOP BAR (52px - Bersih & Minimalis)              */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 h-[52px] glass-chrome border-b border-white/75 px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-full bg-[#185c47] text-white flex items-center justify-center shrink-0 shadow-[0_4px_12px_rgba(24,92,71,0.28)]">
            <Mountain className="w-3.5 h-3.5 stroke-[2.2]" />
          </div>
          <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#27272a] whitespace-nowrap truncate">
            Sabana <span className="text-[#185c47]">Adventure</span>
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {currentUser ? (
            <button
              type="button"
              onClick={() => {
                if (onLogout) {
                  onLogout();
                } else {
                  onSwitchToLogin?.();
                }
              }}
              aria-label="Logout Admin"
              className="min-h-[34px] px-3.5 py-1 rounded-full glass-crimson-tint hover:brightness-95 text-[#b44646] flex items-center gap-1.5 text-[12px] font-medium transition-all cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">Keluar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (onSwitchToLogin) {
                  onSwitchToLogin();
                } else {
                  setActiveTab('profil');
                }
              }}
              aria-label="Login Admin"
              className="min-h-[34px] px-4 py-1 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 flex items-center gap-1.5 text-[12px] font-medium transition-colors shadow-[0_6px_16px_rgba(24,92,71,0.24)] cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span className="whitespace-nowrap">Login</span>
            </button>
          )}
          {onSwitchToDesktop && (
            <button
              type="button"
              onClick={onSwitchToDesktop}
              aria-label="Tampilan Desktop"
              className="w-9 h-9 rounded-full glass-card text-[#8a9099] hover:text-[#27272a] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Monitor className="w-4 h-4" />
            </button>
          )}
        </div>
      </header>

      {/* Mobile Floating Toast Notification */}
      {toast && (
        <div className="fixed top-[58px] left-4 right-4 z-50 md:hidden pointer-events-none">
          <div
            role="status"
            className={`px-4 py-2.5 rounded-full border backdrop-blur-xl text-[12px] font-medium flex items-center gap-2 shadow-[0_12px_28px_rgba(24,92,71,0.16)] ${
              toast.type === 'loading'
                ? 'bg-[#27272a]/90 text-white border-white/15'
                : toast.type === 'success'
                ? 'bg-[#e9f2ed]/92 text-[#185c47] border-[#cde0d6]'
                : 'bg-[#fdf2f2]/92 text-[#b44646] border-[#f2cfcf]'
            }`}
          >
            {toast.type === 'loading' && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {toast.type === 'error' && <XCircle className="w-4 h-4 shrink-0" />}
            <span className="leading-snug truncate">{toast.message}</span>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. MAIN WORKSPACE CONTENT                                         */}
      {/* ================================================================= */}
      <main className="flex-1 pb-28 px-4 pt-3.5 space-y-5">
        {/* Contextual iOS Search Pill (Disembunyikan pada Tab Profil) */}
        {activeTab !== 'profil' && (
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a9099] pointer-events-none" />
            <input
              type="text"
              aria-label="Cari di dashboard mobile"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full min-h-[42px] glass-input focus:bg-white/95 text-[#27272a] placeholder-[#8a9099] text-[14px] pl-10 pr-10 py-2 rounded-full focus:border-[#185c47] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[#8a9099] hover:text-[#27272a] text-xs font-medium cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 1: BERANDA (Apple Editorial Hero + Insight + Kategori)      */}
        {/* =============================================================== */}
        {activeTab === 'beranda' && (
          <div className="space-y-5">
            {/* 1. POSISI TERATAS: Apple Editorial Card Katalog Pelanggan & Cek Resi */}
            <div className="w-full glass-hero text-white rounded-[22px] p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="text-[12px] font-medium text-white/80">
                    Portal Layanan Pelanggan
                  </div>
                  <h2 className="font-display text-[20px] font-semibold tracking-[-0.02em] leading-[1.2] text-white">
                    Katalog Pelanggan &amp; Cek Resi
                  </h2>
                  <p className="text-[13px] text-white/85 leading-[1.4]">
                    Form booking online dan lacak status resi penyewa secara langsung.
                  </p>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-5 h-5 text-white" />
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenCustomerCatalog}
                className="min-h-[42px] px-5 py-2 rounded-full bg-white/95 hover:bg-white text-[#185c47] text-[13px] font-semibold inline-flex items-center gap-1.5 transition-colors shadow-[0_6px_16px_rgba(0,0,0,0.12)] cursor-pointer"
              >
                <span>Buka Katalog &amp; Resi</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* 2. OVERVIEW STOK & BUSINESS INSIGHT (Live dari sistem) */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#27272a]">
                  Overview Stok &amp; Pendapatan
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('rekap')}
                  className="text-[13px] font-medium text-[#185c47] flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Rekap Hari Ini</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* 2-Kolom Metrik Utama */}
              <div className="grid grid-cols-2 gap-3">
                <div className="glass-card rounded-[18px] p-4">
                  <div className="text-[12px] font-medium text-[#8a9099]">
                    Total Aset &amp; Ready
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#27272a]">
                      {overview.totalAsset}
                    </span>
                    <span className="text-[12px] font-medium text-[#185c47]">
                      ({overview.totalReady} Ready)
                    </span>
                  </div>
                  <div className="text-[12px] text-[#8a9099] mt-1 tabular-nums">
                    Tersedia {overview.availabilityRate}% &middot; {overview.totalPrepared} Siap
                  </div>
                </div>

                <div className="glass-amber-tint rounded-[18px] p-4">
                  <div className="text-[12px] font-medium text-[#b48a38]">
                    Sedang Disewa
                  </div>
                  <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#b48a38]">
                      {overview.totalInUse}
                    </span>
                    <span className="text-[12px] font-medium text-[#b48a38]">Unit</span>
                  </div>
                  <div className="text-[12px] text-[#b48a38] mt-1 tabular-nums">
                    {overview.totalMaintenance} Cuci / Servis
                  </div>
                </div>
              </div>

              {/* Pendapatan & Mini Forecasting Mingguan */}
              <div className="glass-card rounded-[18px] p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[12px] font-medium text-[#8a9099] flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-[#185c47]" />
                      <span>Pendapatan Sewa Aktif ({overview.activeOrderCount} Order)</span>
                    </div>
                    <div className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[#185c47] mt-1 tabular-nums">
                      {formatRupiah(overview.totalActiveRevenue)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#8a9099]">Lunas Kasir</div>
                    <div className="text-[13px] font-semibold text-[#27272a] tabular-nums mt-0.5">
                      {formatRupiah(overview.recordedRevenue)}
                    </div>
                  </div>
                </div>

                {/* Mini Bar Forecasting Akhir Pekan */}
                <div className="pt-3 border-t border-[#e9ebed] space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-[#8a9099]">
                    <span className="font-medium text-[#525866]">Forecasting Sewa Mingguan</span>
                    <span>Puncak: Sab 100%</span>
                  </div>
                  <div className="grid grid-cols-6 gap-2 items-end h-14 pt-1">
                    {[
                      { label: 'Sen', pct: 65, tone: 'bg-[#e9f2ed] text-[#185c47]', h: 'h-7' },
                      { label: 'Kam', pct: 58, tone: 'bg-[#e9f2ed] text-[#185c47]', h: 'h-6' },
                      { label: 'Jum', pct: 96, tone: 'bg-[#185c47] text-white', h: 'h-10' },
                      { label: 'Sab', pct: 100, tone: 'bg-[#185c47] text-white', h: 'h-12' },
                      { label: 'Min', pct: 74, tone: 'bg-[#8bb69c] text-white', h: 'h-8' },
                      { label: 'Prj', pct: 70, tone: 'bg-[#8bb69c] text-white', h: 'h-8' },
                    ].map((bar) => (
                      <div key={bar.label} className="flex flex-col items-center gap-1">
                        <div
                          className={`w-full ${bar.tone} ${bar.h} rounded-t-[8px] flex items-end justify-center pb-0.5 text-[9px] font-semibold tabular-nums`}
                        >
                          {bar.pct}%
                        </div>
                        <span className="text-[10px] text-[#8a9099]">{bar.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 3. KATALOG ALAT (6 KATEGORI PILL LENGKAP) */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#27272a]">
                  Kategori Peralatan
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(null);
                    setActiveTab('stok');
                  }}
                  className="text-[#185c47] text-[13px] font-medium flex items-center gap-0.5 cursor-pointer hover:underline"
                >
                  <span>Kelola stok</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                {[
                  { key: 'Tenda', icon: Tent },
                  { key: 'Carrier', icon: Compass },
                  { key: 'Cooking', icon: Flame },
                  { key: 'Sleeping', icon: Moon },
                  { key: 'Lighting', icon: Sun },
                  { key: 'Aksesoris', icon: ShieldCheck },
                ].map(({ key, icon: Icon }) => {
                  const active = selectedCategory === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSelectedCategory(active ? null : key)}
                      className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-full border transition-all cursor-pointer min-h-[42px] ${
                        active
                          ? 'bg-[#185c47]/92 border-white/25 text-white shadow-[0_6px_16px_rgba(24,92,71,0.22)]'
                          : 'glass-card text-[#27272a] hover:bg-white/80'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 stroke-[2] shrink-0 ${active ? 'text-white' : 'text-[#185c47]'}`} />
                      <span className="text-[12px] font-medium truncate">{key}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. STATUS STOK REAL-TIME */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-semibold tracking-[-0.015em] text-[#27272a]">
                  Status Stok Real-Time
                  {selectedCategory ? ` · ${selectedCategory}` : ''}
                </h2>
                {selectedCategory ? (
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className="text-[13px] font-medium text-[#185c47] cursor-pointer"
                  >
                    Reset
                  </button>
                ) : (
                  <span className="text-[#8a9099] text-[12px]">Gudang Utama</span>
                )}
              </div>

              <div className="glass-card rounded-[18px] divide-y divide-[#185c47]/8 overflow-hidden">
                {(selectedCategory || searchQuery.trim()
                  ? filteredEquipment
                  : filteredEquipment.slice(0, 5)
                ).map((item, idx) => {
                  const showInUse = !selectedCategory && idx === 1 && item.stockInUse > 0;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setExpandedStockId(item.id);
                        setActiveTab('stok');
                      }}
                      className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-white/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-[10px] overflow-hidden bg-white/70 border border-white/80 shrink-0">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                            }}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[#27272a] leading-tight truncate">
                            {item.name}
                          </div>
                          <div className="text-[12px] text-[#8a9099] mt-0.5 truncate tabular-nums">
                            {item.brand} &middot; {formatRupiah(item.rentalPricePerDay)}/hr
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
                        {showInUse ? (
                          <span className="text-[12px] font-semibold text-[#b48a38]">
                            Disewa {item.stockInUse}
                          </span>
                        ) : (
                          <span className="text-[12px] font-semibold text-[#185c47]">
                            Ready {item.stockReady}
                          </span>
                        )}
                        <ChevronRight className="w-4 h-4 text-[#c2c7ce]" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 2: REKAP HARIAN OPERASIONAL TOKO                            */}
        {/* =============================================================== */}
        {activeTab === 'rekap' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#27272a]">
                  Rekap Harian Toko
                </h2>
                <p className="text-[12px] text-[#8a9099]">Jadwal persiapan, ambil &amp; retur</p>
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full glass-card">
                <Calendar className="w-3.5 h-3.5 text-[#185c47] shrink-0" />
                <input
                  type="date"
                  aria-label="Pilih tanggal rekap harian"
                  value={selectedRecapDate}
                  onChange={(e) => setSelectedRecapDate(e.target.value)}
                  className="text-[12px] font-medium text-[#27272a] bg-transparent focus:outline-none tabular-nums"
                />
              </div>
            </div>

            {/* 3 Metrik Ringkasan Harian */}
            <div className="grid grid-cols-3 gap-2 tabular-nums">
              <div className="glass-card rounded-[16px] p-3">
                <div className="text-[11px] text-[#8a9099] font-medium">Siap/Ambil</div>
                <div className="font-display text-[20px] font-semibold text-[#27272a] mt-0.5">
                  {dailyRecap.totalPreparedOrders}
                </div>
                <div className="text-[11px] text-[#525866]">Pesanan</div>
              </div>
              <div className="glass-emerald-tint rounded-[16px] p-3">
                <div className="text-[11px] text-[#185c47] font-medium">Unit di Luar</div>
                <div className="font-display text-[20px] font-semibold text-[#185c47] mt-0.5">
                  {dailyRecap.totalUnitsOut}
                </div>
                <div className="text-[11px] text-[#3d8967]">Sedang Sewa</div>
              </div>
              <div className="glass-amber-tint rounded-[16px] p-3">
                <div className="text-[11px] text-[#b48a38] font-medium">Cuci/Servis</div>
                <div className="font-display text-[20px] font-semibold text-[#b48a38] mt-0.5">
                  {dailyRecap.totalMaintenanceUnits}
                </div>
                <div className="text-[11px] text-[#b48a38]">Unit Alat</div>
              </div>
            </div>

            {/* 4 Sub-Tab Jadwal Operasional (Apple Pill Tabs) */}
            <div className="-mx-4 px-4 flex items-center gap-1.5 overflow-x-auto pb-1 text-[12px] font-medium scrollbar-none">
              {(
                [
                  { id: 'disiapkan', label: `Disiapkan (${dailyRecap.disiapkan.length})` },
                  { id: 'ambil', label: `Ambil (${dailyRecap.ambil.length})` },
                  { id: 'kembali', label: `Kembali (${dailyRecap.kembali.length})` },
                  { id: 'terlambat', label: `Terlambat (${dailyRecap.terlambat.length})` },
                ] as const
              ).map((tab) => {
                const isActive = recapTab === tab.id;
                const isLate = tab.id === 'terlambat';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRecapTab(tab.id)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      isActive
                        ? isLate
                          ? 'bg-[#b44646]/92 text-white border border-white/25'
                          : 'bg-[#185c47]/92 text-white border border-white/25 shadow-[0_6px_14px_rgba(24,92,71,0.22)]'
                        : 'glass-card text-[#525866]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Daftar Jadwal Operasional */}
            <div className="space-y-3">
              {filteredRecapOrders.length === 0 ? (
                <div className="glass-card rounded-[18px] p-6 text-center border-dashed text-[#8a9099] text-[13px]">
                  Tidak ada jadwal pesanan pada kategori ini untuk tanggal {selectedRecapDate}.
                </div>
              ) : (
                filteredRecapOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="glass-card rounded-[18px] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono font-semibold text-[#185c47] tabular-nums">
                          {ord.receiptCode}
                        </span>
                        <h4 className="font-display text-[15px] font-semibold text-[#27272a] truncate mt-0.5">
                          {ord.customerName}
                        </h4>
                        <div className="text-[12px] text-[#8a9099] tabular-nums">
                          {ord.customerPhone} &middot; Jaminan {ord.guaranteeType}
                        </div>
                      </div>
                      <span className="text-[12px] font-semibold text-[#185c47] shrink-0">
                        {ord.status}
                      </span>
                    </div>

                    {/* Checklist Barang Gudang */}
                    <div className="p-3 rounded-[12px] bg-white/55 border border-white/75 space-y-1.5">
                      <div className="text-[11px] font-medium text-[#8a9099]">
                        Checklist Alat Gudang
                      </div>
                      {ord.items.map((item) => {
                        const liveStock = resolvedDetailedStocks.find(
                          (s) => s.id === item.equipmentId
                        );
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between text-[12px] gap-2"
                          >
                            <span className="font-medium text-[#27272a] truncate">
                              {item.qty}x {item.name}
                              {item.variant ? ` (${item.variant})` : ''}
                            </span>
                            <span className="text-[11px] font-medium text-[#185c47] shrink-0 tabular-nums">
                              Ready: {liveStock ? liveStock.stockReady : 0}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[14px] font-semibold text-[#27272a] tabular-nums">
                        {formatRupiah(ord.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('pesanan')}
                        className="min-h-[38px] px-4 py-1.5 rounded-full bg-transparent border border-[#185c47] text-[#185c47] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <span>Kelola Pesanan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Pengingat Singkat Gudang */}
            <div className="glass-card rounded-[18px] p-4 text-[12px] text-[#525866] space-y-1">
              <div className="font-semibold text-[#27272a] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#b48a38]" />
                <span>Checklist Serah Terima Gudang</span>
              </div>
              <p>
                Pastikan tenda diangin-anginkan, tes nyala kompor/headlamp, dan tahan identitas asli
                sebelum serah terima.
              </p>
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: PESANAN                                                  */}
        {/* =============================================================== */}
        {activeTab === 'pesanan' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#27272a]">
                  Manajemen Pesanan
                </h2>
                <p className="text-[12px] text-[#8a9099]">Alur status &amp; serah terima alat</p>
              </div>
              <button
                type="button"
                onClick={() => openQuickOrder('ai-extract')}
                className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/25 text-[12px] font-medium flex items-center gap-1.5 transition-colors shadow-[0_8px_18px_rgba(24,92,71,0.22)] cursor-pointer shrink-0"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Tambah Pesanan</span>
              </button>
            </div>

            {/* Status Filter Chips (Apple Pill Bar) */}
            <div className="-mx-4 px-4 flex items-center gap-1.5 overflow-x-auto pb-1 text-[12px] font-medium scrollbar-none">
              {(
                [
                  'Semua',
                  'Diajukan',
                  'Booking',
                  'Disiapkan',
                  'Diambil',
                  'Dikembalikan',
                  'Dibatalkan',
                  'Ditolak',
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`min-h-[36px] px-3.5 py-1.5 rounded-full whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                    orderFilter === st
                      ? 'bg-[#185c47]/92 text-white border border-white/25 shadow-[0_6px_14px_rgba(24,92,71,0.22)]'
                      : 'glass-card text-[#525866] hover:text-[#27272a]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Orders List */}
            <div className="space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="glass-card rounded-[18px] p-6 text-center text-[#8a9099]">
                  <Package className="w-7 h-7 mx-auto mb-2 opacity-50" />
                  <p className="text-[13px] font-medium">Tidak ada pesanan pada status ini.</p>
                </div>
              ) : (
                filteredOrders.map((ord) => {
                  const statusColorMap: Record<OrderStatus, string> = {
                    Diajukan: 'text-[#b48a38]',
                    Booking: 'text-[#185c47]',
                    Disiapkan: 'text-[#27272a]',
                    Diambil: 'text-[#3d8967]',
                    Dikembalikan: 'text-[#87919b]',
                    Dibatalkan: 'text-[#b44646]',
                    Ditolak: 'text-[#b44646]',
                  };

                  const sourceLabel =
                    ord.source === 'whatsapp-ai'
                      ? 'WhatsApp AI'
                      : ord.source === 'walk-in'
                      ? 'Kasir Walk-in'
                      : 'Katalog Online';

                  return (
                    <div
                      key={ord.id}
                      className="glass-card rounded-[18px] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="font-mono font-semibold text-[#185c47] tabular-nums">
                              {ord.receiptCode}
                            </span>
                            <span className="text-[#8a9099]">&middot;</span>
                            <span className="text-[#8a9099]">{sourceLabel}</span>
                          </div>
                          <h4 className="font-display text-[15px] font-semibold text-[#27272a] mt-0.5 truncate">
                            {ord.customerName}
                          </h4>
                        </div>
                        <span
                          className={`text-[12px] font-semibold shrink-0 ${statusColorMap[ord.status]}`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="text-[12px] text-[#8a9099] space-y-1 pt-2.5 border-t border-[#e9ebed]">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span>
                            {ord.pickupDate} &ndash; {ord.returnDate}
                          </span>
                          <span className="font-semibold text-[#27272a]">
                            {formatRupiah(ord.totalAmount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>
                            Jaminan: {ord.guaranteeType} &middot;{' '}
                            {ord.paymentRecorded ? 'Lunas' : 'Belum Lunas'}
                          </span>
                          <span className="tabular-nums">{ord.customerPhone}</span>
                        </div>
                        <div className="text-[#27272a] font-medium pt-0.5">
                          {ord.items
                            .map((i) => `${i.name}${i.variant ? ` [${i.variant}]` : ''} (${i.qty}x)`)
                            .join(', ')}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 pt-1 flex-wrap">
                        {ord.status === 'Diajukan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Booking')}
                              className="flex-1 min-h-[44px] px-4 bg-[#185c47] hover:bg-[#134938] text-white text-[13px] font-medium py-2 rounded-full transition-colors shadow-none cursor-pointer"
                            >
                              Terima Booking
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Ditolak')}
                              className="min-h-[44px] px-4 bg-transparent border border-[#e9ebed] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#8a9099] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
                            >
                              Tolak
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="min-h-[44px] px-4 bg-transparent border border-[#e9ebed] hover:bg-[#f8fafc] text-[#525866] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
                            >
                              Batal
                            </button>
                          </>
                        )}

                        {ord.status === 'Booking' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Disiapkan')}
                              className="flex-1 min-h-[44px] px-4 bg-[#185c47] hover:bg-[#134938] text-white text-[13px] font-medium py-2 rounded-full transition-colors shadow-none cursor-pointer"
                            >
                              Siapkan Alat
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="min-h-[44px] px-4 bg-transparent border border-[#e9ebed] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#8a9099] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {ord.status === 'Disiapkan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 min-h-[44px] px-4 bg-[#185c47] hover:bg-[#134938] text-white text-[13px] font-medium py-2 rounded-full transition-colors shadow-none cursor-pointer"
                            >
                              Serah Terima &amp; Catat Bayar
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Dibatalkan')}
                              className="min-h-[44px] px-4 bg-transparent border border-[#e9ebed] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#8a9099] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <button
                            type="button"
                            onClick={() => onOpenReturnModal(ord)}
                            className="flex-1 min-h-[44px] px-4 glass-amber-tint text-[#b48a38] hover:brightness-95 text-[13px] font-medium py-2 rounded-full transition-all flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>Inspeksi Pengembalian</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        )}

                        {ord.status === 'Dikembalikan' && (
                          <div className="w-full text-center text-[12px] font-medium text-[#87919b] py-2 bg-white/55 border border-white/75 rounded-full">
                            Transaksi selesai &amp; kondisi diperiksa
                          </div>
                        )}

                        {(ord.status === 'Dibatalkan' || ord.status === 'Ditolak') && (
                          <div className="w-full text-center text-[12px] font-medium text-[#b44646] py-2 glass-crimson-tint rounded-full">
                            Pesanan {ord.status}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 4: STOK (8 Kondisi + Tambah/Kurangi Aset + Afkir)           */}
        {/* =============================================================== */}
        {activeTab === 'stok' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#27272a]">
                  Manajemen Stok Alat
                </h2>
                <p className="text-[12px] text-[#8a9099]">8 kondisi, total aset &amp; afkir</p>
              </div>
              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="min-h-[40px] px-4 py-1.5 rounded-full bg-[#185c47]/92 hover:bg-[#134938] border border-white/25 text-white text-[12px] font-medium flex items-center gap-1 transition-colors shadow-[0_8px_18px_rgba(24,92,71,0.22)] cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Alat</span>
                </button>
              )}
            </div>

            {/* Category Pills (Semua 6 Kategori) */}
            <div className="-mx-4 px-4 flex items-center gap-1.5 overflow-x-auto pb-1 text-[12px] font-medium scrollbar-none">
              {([null, 'Tenda', 'Carrier', 'Cooking', 'Sleeping', 'Lighting', 'Aksesoris'] as const).map(
                (cat) => (
                  <button
                    key={cat || 'all'}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[36px] px-3.5 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#185c47]/92 text-white border border-white/25 shadow-[0_6px_14px_rgba(24,92,71,0.22)]'
                        : 'glass-card text-[#525866]'
                    }`}
                  >
                    {cat || 'Semua Kategori'}
                  </button>
                )
              )}
            </div>

            {/* Equipment Cards */}
            <div className="space-y-3">
              {filteredEquipment.map((eq) => {
                const isExpanded = expandedStockId === eq.id;
                return (
                  <div
                    key={eq.id}
                    className="glass-card rounded-[18px] p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-[12px] overflow-hidden bg-white/70 border border-white/85 shrink-0">
                        <img
                          src={eq.imageUrl}
                          alt={eq.name}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                          }}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#8a9099] truncate">
                            {eq.brand} &middot; {eq.category}
                          </span>
                          <span className="text-[13px] font-semibold text-[#27272a] tabular-nums shrink-0">
                            {formatRupiah(eq.rentalPricePerDay)}
                            <span className="text-[11px] font-normal text-[#8a9099]">/hr</span>
                          </span>
                        </div>
                        <h4 className="font-display text-[15px] font-semibold text-[#27272a] truncate mt-0.5">
                          {eq.name}
                        </h4>
                        <div className="text-[11px] text-[#8a9099] tabular-nums mt-0.5">
                          Total Aset: <strong className="text-[#27272a]">{eq.totalStock} Unit</strong>
                        </div>
                      </div>
                    </div>

                    {/* Ringkasan 4 Kondisi Utama */}
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums">
                      <div className="glass-emerald-tint text-[#185c47] p-2 rounded-[10px] font-medium">
                        <div>Ready</div>
                        <div className="text-[13px] font-semibold">{eq.stockReady}</div>
                      </div>
                      <div className="bg-white/60 border border-white/80 text-[#27272a] p-2 rounded-[10px] font-medium">
                        <div>Siap/Sewa</div>
                        <div className="text-[13px] font-semibold">
                          {(eq.stockPrepared || 0) + eq.stockInUse}
                        </div>
                      </div>
                      <div className="glass-amber-tint text-[#b48a38] p-2 rounded-[10px] font-medium">
                        <div>Kotor/Cuci</div>
                        <div className="text-[13px] font-semibold">
                          {eq.stockDirty + (eq.stockWashing || 0)}
                        </div>
                      </div>
                      <div className="glass-crimson-tint text-[#b44646] p-2 rounded-[10px] font-medium">
                        <div>Rusak/Servis</div>
                        <div className="text-[13px] font-semibold">
                          {eq.stockDamaged + (eq.stockRepairing || 0)}
                        </div>
                      </div>
                    </div>

                    {/* Toggle Kelola Detail 8 Kondisi, Total Aset & Afkir */}
                    <button
                      type="button"
                      onClick={() => setExpandedStockId(isExpanded ? null : eq.id)}
                      className="w-full min-h-[40px] px-4 py-1.5 rounded-full bg-white/55 hover:bg-[#e9f2ed]/75 border border-white/80 text-[12px] font-medium text-[#185c47] flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span>Kelola 8 Kondisi, Total Aset &amp; Afkir</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {/* Panel Laci Akordion Detail Kondisi & Total Aset */}
                    {isExpanded && (
                      <div className="p-3.5 rounded-[16px] bg-white/50 backdrop-blur-md border border-white/80 space-y-3">
                        {/* 8 Kondisi Detail */}
                        <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
                          <div className="p-1.5 rounded-[8px] glass-emerald-tint text-[#185c47] font-semibold">
                            Ready: {eq.stockReady}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white/75 border border-white/85 text-[#27272a] font-semibold">
                            Siap: {eq.stockPrepared || 0}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white/75 border border-white/85 text-[#3d8967] font-semibold">
                            Ambil: {eq.stockInUse}
                          </div>
                          <div className="p-1.5 rounded-[8px] glass-amber-tint text-[#b48a38] font-semibold">
                            Kotor: {eq.stockDirty}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white/75 border border-white/85 text-[#525866] font-semibold">
                            Cuci: {eq.stockWashing || 0}
                          </div>
                          <div className="p-1.5 rounded-[8px] glass-crimson-tint text-[#b44646] font-semibold">
                            Rusak: {eq.stockDamaged}
                          </div>
                          <div className="p-1.5 rounded-[8px] glass-amber-tint text-[#b48a38] font-semibold">
                            Servis: {eq.stockRepairing || 0}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-[#f4f5f6]/75 border border-white/80 text-[#8a9099] font-semibold">
                            Afkir: {eq.stockDiscarded || 0}
                          </div>
                        </div>

                        {/* Tambah / Kurangi Total Aset */}
                        {onAdjustTotalAsset && (
                          <div className="pt-2.5 border-t border-[#e9ebed] flex items-center justify-between">
                            <span className="text-[12px] font-medium text-[#27272a]">
                              Total Aset (Ready): {eq.totalStock} Unit
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={eq.stockReady === 0}
                                onClick={() => onAdjustTotalAsset(eq.id, -1)}
                                className="min-h-[34px] px-3 py-1 rounded-full border border-[#e9ebed] bg-white text-[#b44646] text-[12px] font-medium disabled:opacity-40 cursor-pointer"
                              >
                                -1 Unit
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustTotalAsset(eq.id, 1)}
                                className="min-h-[34px] px-3 py-1 rounded-full border border-[#cde0d6] bg-[#e9f2ed] text-[#185c47] text-[12px] font-medium cursor-pointer"
                              >
                                +1 Unit
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Alur Lengkap Cuci, Servis & Afkir */}
                        {onUpdateCondition && (
                          <div className="space-y-2 pt-2.5 border-t border-[#e9ebed]">
                            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-medium">
                              <button
                                type="button"
                                disabled={eq.stockReady === 0}
                                onClick={() => onUpdateCondition(eq, 'markDirtyToWash')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#faf6eb] border border-[#eadcb7] text-[#b48a38] disabled:opacity-40 cursor-pointer"
                              >
                                Ready &rarr; Kotor
                              </button>
                              <button
                                type="button"
                                disabled={eq.stockReady + eq.stockDirty === 0}
                                onClick={() => onUpdateCondition(eq, 'markDamagedToRepair')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#fdf2f2] border border-[#f2cfcf] text-[#b44646] disabled:opacity-40 cursor-pointer"
                              >
                                Tandai Rusak
                              </button>
                              <button
                                type="button"
                                disabled={eq.stockDirty === 0}
                                onClick={() => onUpdateCondition(eq, 'kotorToCuci')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#e9ebed] text-[#525866] disabled:opacity-40 cursor-pointer"
                              >
                                Kotor &rarr; Dicuci
                              </button>
                              <button
                                type="button"
                                disabled={(eq.stockWashing || 0) === 0}
                                onClick={() => onUpdateCondition(eq, 'cuciToReady')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#e9f2ed] border border-[#cde0d6] text-[#185c47] disabled:opacity-40 cursor-pointer"
                              >
                                Dicuci &rarr; Ready
                              </button>
                              <button
                                type="button"
                                disabled={eq.stockDamaged === 0}
                                onClick={() => onUpdateCondition(eq, 'rusakToPerbaiki')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#e9ebed] text-[#525866] disabled:opacity-40 cursor-pointer"
                              >
                                Rusak &rarr; Servis
                              </button>
                              <button
                                type="button"
                                disabled={(eq.stockRepairing || 0) === 0}
                                onClick={() => onUpdateCondition(eq, 'perbaikiToReady')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#e9f2ed] border border-[#cde0d6] text-[#185c47] disabled:opacity-40 cursor-pointer"
                              >
                                Servis &rarr; Ready
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-medium">
                              <button
                                type="button"
                                disabled={eq.stockDirty === 0}
                                onClick={() => onUpdateCondition(eq, 'afkirKotor')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#e9ebed] text-[#8a9099] flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Afkir Kotor</span>
                              </button>
                              <button
                                type="button"
                                disabled={eq.stockDamaged === 0}
                                onClick={() => onUpdateCondition(eq, 'afkirRusak')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#e9ebed] text-[#8a9099] flex items-center justify-center gap-1 disabled:opacity-40 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Afkir Rusak</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Quick Warehouse Actions Bar */}
                    {onUpdateCondition && (
                      <div className="grid grid-cols-3 gap-2 text-[12px] font-medium">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCondition(eq, eq.stockDirty > 0 ? 'kotorToCuci' : 'markDirtyToWash')
                          }
                          disabled={eq.stockDirty === 0 && eq.stockReady === 0}
                          className="min-h-[40px] py-1.5 px-2 rounded-full bg-white hover:bg-[#faf6eb] text-[#b48a38] border border-[#e9ebed] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
                        >
                          <RotateCw className="w-3.5 h-3.5" />
                          <span>{eq.stockDirty > 0 ? 'Cuci' : 'Kotor'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCondition(
                              eq,
                              eq.stockDamaged > 0 ? 'rusakToPerbaiki' : 'markDamagedToRepair'
                            )
                          }
                          disabled={eq.stockDamaged === 0 && eq.stockReady + eq.stockDirty === 0}
                          className="min-h-[40px] py-1.5 px-2 rounded-full bg-white hover:bg-[#fdf2f2] text-[#b44646] border border-[#e9ebed] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>Servis</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCondition(
                              eq,
                              (eq.stockWashing || 0) > 0
                                ? 'cuciToReady'
                                : (eq.stockRepairing || 0) > 0
                                ? 'perbaikiToReady'
                                : 'markCleanToReady'
                            )
                          }
                          disabled={
                            (eq.stockWashing || 0) +
                              (eq.stockRepairing || 0) +
                              eq.stockDirty +
                              eq.stockDamaged ===
                            0
                          }
                          className="min-h-[40px] py-1.5 px-2 rounded-full bg-[#e9f2ed] hover:bg-[#d8eae0] text-[#185c47] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Siap Sewa</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 5: PROFIL & LOGIN (Apple ID Grouped Settings Style)         */}
        {/* =============================================================== */}
        {activeTab === 'profil' && (
          <div>
            {currentUser ? (
              <div className="space-y-4">
                <div className="glass-card rounded-[20px] p-6 text-center">
                  <div className="w-16 h-16 rounded-full glass-emerald-tint text-[#185c47] flex items-center justify-center mx-auto">
                    <User className="w-7 h-7" />
                  </div>
                  <h3 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[#27272a] mt-3 truncate">
                    {currentUser.name}
                  </h3>
                  <p className="text-[13px] text-[#8a9099] truncate mt-0.5">
                    {currentUser.role} &middot; {currentUser.email}
                  </p>
                  <div className="mt-4 pt-3.5 border-t border-white/80 flex items-center justify-between text-[12px] text-[#8a9099]">
                    <span>Outlet: Gudang Jombor Sleman</span>
                    <span className="font-medium text-[#185c47]">Aktif</span>
                  </div>
                </div>

                <div className="glass-card rounded-[18px] divide-y divide-[#185c47]/8 overflow-hidden text-[14px]">
                  {onSwitchToDesktop && (
                    <button
                      type="button"
                      onClick={onSwitchToDesktop}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-white/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium text-[#27272a]">
                        <Monitor className="w-4 h-4 text-[#185c47]" />
                        <span>Tampilan Desktop</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8a9099]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenCustomerCatalog}
                    className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-white/55 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 font-medium text-[#27272a]">
                      <ShoppingBag className="w-4 h-4 text-[#185c47]" />
                      <span>Katalog Pelanggan &amp; Lacak Resi</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8a9099]" />
                  </button>

                  {onSwitchToLogin && (
                    <button
                      type="button"
                      onClick={onSwitchToLogin}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-white/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium text-[#27272a]">
                        <Lock className="w-4 h-4 text-[#185c47]" />
                        <span>Halaman Login Portal</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#8a9099]" />
                    </button>
                  )}

                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-[#fdf2f2]/80 text-[#b44646] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium">
                        <LogOut className="w-4 h-4" />
                        <span>Keluar dari Akun</span>
                      </div>
                      <ChevronRight className="w-4 h-4 opacity-60" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-panel rounded-[22px] p-5 space-y-4">
                <div>
                  <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#27272a]">
                    Masuk ke Sabana
                  </h3>
                  <p className="text-[13px] text-[#8a9099] mt-1">
                    Kelola transaksi rental alat outdoor dengan cepat dan terstruktur.
                  </p>
                </div>

                {loginSuccessToast && (
                  <div className="glass-emerald-tint text-[#185c47] text-[12px] font-medium p-3 rounded-[12px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Berhasil masuk ke akun admin.</span>
                  </div>
                )}

                <form onSubmit={handleMobileLogin} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="mobile-email"
                      className="block text-[12px] font-medium text-[#525866] mb-1.5"
                    >
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a9099]" />
                      <input
                        id="mobile-email"
                        type="email"
                        required
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        placeholder="Masukkan email Anda"
                        className="w-full text-[14px] pl-10 pr-3.5 py-2.5 glass-input rounded-[12px] focus:bg-white/95 focus:outline-none focus:border-[#185c47]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="mobile-password"
                      className="block text-[12px] font-medium text-[#525866] mb-1.5"
                    >
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a9099]" />
                      <input
                        id="mobile-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full text-[14px] pl-10 pr-10 py-2.5 glass-input rounded-[12px] focus:bg-white/95 focus:outline-none focus:border-[#185c47]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#8a9099] hover:text-[#27272a]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[13px]">
                    <label className="flex items-center gap-2 cursor-pointer text-[#8a9099]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded-[5px] border-[#e9ebed] accent-[#185c47]"
                      />
                      <span>Ingat saya</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onSwitchToLogin?.()}
                      className="font-medium text-[#185c47] hover:underline cursor-pointer"
                    >
                      Lupa password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full min-h-[44px] bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 text-[15px] font-medium py-2.5 rounded-full transition-colors shadow-[0_10px_24px_rgba(24,92,71,0.28)] flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isLoggingIn ? 'Memproses...' : 'Masuk ke Sabana Admin'}</span>
                    {!isLoggingIn && <ArrowRight className="w-4 h-4" />}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ================================================================= */}
      {/* 3. FLOATING FAB "TAMBAH PESANAN" (Zona Ibu Jari)                  */}
      {/* ================================================================= */}
      {activeTab !== 'profil' && (
        <button
          type="button"
          onClick={() => openQuickOrder('ai-extract')}
          aria-label="Tambah Pesanan"
          title="Tambah Pesanan"
          className="fixed bottom-[76px] right-4 z-30 w-12 h-12 rounded-full bg-[#185c47]/92 hover:bg-[#134938] backdrop-blur-xl border border-white/25 text-white shadow-[0_12px_28px_rgba(24,92,71,0.32)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
        >
          <MessageSquarePlus className="w-5 h-5 text-white" />
        </button>
      )}

      {/* ================================================================= */}
      {/* 4. FROSTED 5-TAB BOTTOM NAVIGATION BAR (62px)                     */}
      {/* ================================================================= */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="fixed bottom-0 left-0 right-0 z-40 h-[62px] glass-chrome border-t border-white/75"
      >
        <div className="grid grid-cols-5 h-full px-1 max-w-[520px] mx-auto">
          {[
            { id: 'beranda', label: 'Beranda', icon: Tent },
            { id: 'rekap', label: 'Rekap', icon: Calendar },
            { id: 'pesanan', label: 'Pesanan', icon: Package, badge: pendingCount },
            { id: 'stok', label: 'Stok', icon: Layers },
            { id: 'profil', label: 'Profil', icon: User },
          ].map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id as typeof activeTab)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center transition-colors duration-100 cursor-pointer ${
                  isActive ? 'text-[#185c47] font-semibold' : 'text-[#8a9099] hover:text-[#27272a]'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.7]'}`} />
                  {badge && badge > 0 ? (
                    <span className="absolute -top-1 -right-2 w-4 h-4 bg-[#b48a38] text-white text-[9px] font-bold rounded-full flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] mt-1 tracking-[0.1px] whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* 5. MOBILE BOTTOM SHEET 2-TAB "TAMBAH PESANAN"                     */}
      {/* ================================================================= */}
      <MobileQuickOrderSheet
        isOpen={isQuickOrderOpen}
        initialTab={quickOrderInitialTab}
        onClose={() => setIsQuickOrderOpen(false)}
        detailedStocks={resolvedDetailedStocks}
        sampleChats={sampleChats}
        onSaveBookingOrder={(newOrder) => {
          onCreateOrderFromAI?.(newOrder);
          setActiveTab('pesanan');
        }}
        onConfirmDirectWalkIn={(payload) => {
          const ok = onConfirmDirectWalkIn ? onConfirmDirectWalkIn(payload) : false;
          if (ok) {
            setActiveTab('pesanan');
          }
          return ok;
        }}
        onShowToast={onShowToast}
      />
    </div>
  );
};
