import React, { useState, useMemo, useEffect } from 'react';
import {
  Tent,
  Compass,
  Flame,
  Moon,
  Search,
  Package,
  PackagePlus,
  Layers,
  User,
  CheckCircle2,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  ShoppingBag,
  Plus,
  Wrench,
  RotateCw,
  Calendar,
  TrendingUp,
  MessageSquarePlus,
  Sun,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  XCircle,
  Loader2,
  X,
  ReceiptText,
  Pencil,
} from 'lucide-react';
import { updateSessionUserName } from '../../utils/authSession';
import {
  type ThemePreference,
  readThemePreference,
  saveThemePreference,
  applyThemePreference,
  subscribeSystemTheme,
} from '../../utils/theme';
import {
  type OrderRecord,
  type OrderStatus,
  type DetailedStockItem,
  computeDailyRecap,
  computeInventoryOverview,
} from '../../utils/systemDiagramLogic';
import { type OutdoorEquipment } from '../../utils/inventoryLogic';
import { getDefaultRentalDates } from '../../utils/dashboardLogic';
import { formatRupiah } from '../../utils/rentalAuth';
import {
  MobileQuickOrderSheet,
  type MobileSampleChatOption,
} from './MobileQuickOrderSheet';
import type { ValidatedBookingDraft } from '../../utils/orderValidation';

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
  onConfirmDirectWalkIn?: (
    draft: ValidatedBookingDraft,
    tab: 'ai-extract' | 'manual-walkin'
  ) => boolean | Promise<boolean>;
  onSwitchToDesktop?: () => void;
  onSwitchToLogin?: () => void;
  currentUser?: { username?: string; email?: string; name: string; role: string } | null;
  onLogin?: (user: { username?: string; email?: string; name: string; role: string }) => void;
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
  const [activeTab, setActiveTab] = useState<'beranda' | 'pesanan' | 'stok' | 'profil'>('beranda');
  const [berandaTab, setBerandaTab] = useState<'all' | 'master' | 'insight' | 'rekap'>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isReceiptCheckOpen, setIsReceiptCheckOpen] = useState(false);
  const [receiptCheckQuery, setReceiptCheckQuery] = useState('');
  const [orderFilter, setOrderFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [selectedRecapDate, setSelectedRecapDate] = useState(
    () => getDefaultRentalDates().pickupDate
  );
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');
  const [expandedStockId, setExpandedStockId] = useState<string | null>(null);
  const [expandedOrderHistoryId, setExpandedOrderHistoryId] = useState<string | null>(null);

  // Bottom Sheet 2-Tab "Tambah Pesanan"
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [quickOrderInitialTab, setQuickOrderInitialTab] = useState<'ai-extract' | 'manual-walkin'>('ai-extract');

  // Mobile Profile Login State (when logged out)
  const [loginUsername, setLoginUsername] = useState(
    currentUser?.username || currentUser?.email || 'admin1'
  );
  const [loginPassword, setLoginPassword] = useState('sabana2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginSuccessToast, setLoginSuccessToast] = useState(false);

  // Mobile Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState(currentUser?.name || '');
  const [profileSaveFeedback, setProfileSaveFeedback] = useState<string | null>(null);
  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    readThemePreference()
  );

  useEffect(() => {
    applyThemePreference(themePreference);
    saveThemePreference(themePreference);
    if (themePreference !== 'system') return;
    return subscribeSystemTheme(() => {
      applyThemePreference('system');
    });
  }, [themePreference]);

  const handleSaveProfileName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = profileNameDraft.trim();
    if (trimmed.length < 2 || !currentUser) return;

    updateSessionUserName(trimmed);
    onLogin?.({
      username: currentUser.username || currentUser.email || 'pegawai',
      name: trimmed,
      role: currentUser.role,
    });
    setIsEditingProfile(false);
    setProfileSaveFeedback('Nama profil diperbarui di sesi perangkat');
    setTimeout(() => setProfileSaveFeedback(null), 3000);
  };

  const handleMobileLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setTimeout(() => {
      setIsLoggingIn(false);
      if (onLogin) {
        onLogin({
          username: loginUsername,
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
    const q = stockSearchQuery.trim().toLowerCase();
    return equipmentList.filter((item) => {
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchCategory =
        !selectedCategory || item.category === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [equipmentList, stockSearchQuery, selectedCategory]);

  const filteredOrders = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const matchesStatus = orderFilter === 'Semua' || o.status === orderFilter;
      const matchesSearch =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.receiptCode.toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [orders, orderFilter, orderSearchQuery]);

  const filteredRecapOrders = useMemo(
    () => dailyRecap[recapTab],
    [dailyRecap, recapTab]
  );

  const receiptCheckResults = useMemo(() => {
    const q = receiptCheckQuery.trim().toLowerCase();
    if (!q) return orders.slice(0, 5);
    return orders.filter(
      (o) =>
        o.receiptCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q)
    );
  }, [orders, receiptCheckQuery]);

  const pendingCount = orders.filter((o) => o.status === 'Diajukan' || o.status === 'Disiapkan').length;

  const openQuickOrder = (tab: 'ai-extract' | 'manual-walkin' = 'ai-extract') => {
    setQuickOrderInitialTab(tab);
    setIsQuickOrderOpen(true);
  };

  const isBerandaHero = activeTab === 'beranda' && !isQuickOrderOpen;
  const isBrandHeader = !isQuickOrderOpen && (activeTab === 'beranda' || activeTab === 'profil');

  return (
    <div className="relative w-full min-h-screen bg-[var(--sabana-bg)] flex flex-col text-[var(--sabana-ink)] text-[14px] leading-[1.45]">
      {/* ================================================================= */}
      {/* 1. TOP BAR (Brand Header only on Beranda & Profil; Page Title on others) */}
      {/* ================================================================= */}
      <header
        className={`h-[56px] px-4 flex items-center justify-between gap-2 ${isBerandaHero
          ? 'fixed top-0 left-0 right-0 z-20 bg-transparent border-transparent'
          : 'sticky top-0 z-30 bg-[var(--sabana-bg)]/95 border-b border-[var(--sabana-border)]'
          }`}
      >
        {isBrandHeader ? (
          <>
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/sabana-logo.svg"
                alt=""
                aria-hidden="true"
                className={`w-8 h-8 rounded-full shrink-0 ${isBerandaHero ? 'ring-1 ring-white/25' : ''
                  }`}
              />
              <div className="flex items-baseline gap-1.5 min-w-0 uppercase truncate">
                <span
                  className={`font-sabana-brand text-[16px] font-normal whitespace-nowrap ${isBerandaHero ? 'text-[#f3efe6]' : 'text-[var(--sabana-ink)]'
                    }`}
                >
                  SABANA
                </span>
                <span
                  className={`font-sabana-subtitle text-[15px] font-bold whitespace-nowrap ${isBerandaHero ? 'text-[#c9b08e]' : 'text-[#8b6f47]'
                    }`}
                >
                  ADVENTURE
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('profil')}
                  aria-label={`Profil aktif: ${currentUser.name || currentUser.username}`}
                  title={currentUser.name || currentUser.username}
                  className={`relative w-9 h-9 rounded-full text-[12px] font-semibold flex items-center justify-center transition-colors cursor-pointer shrink-0 ${isBerandaHero
                    ? 'bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface)] text-[#143d33] dark:text-[#5cc494] shadow-sm'
                    : 'bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white'
                    }`}
                >
                  {(currentUser.name || currentUser.username || 'A')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('') || 'A'}
                  <span
                    className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#2d7a58] border-2 ${isBerandaHero ? 'border-[#1a2420]' : 'border-[#faf9f6]'
                      }`}
                  />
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
                  className={`min-h-[36px] px-4 py-1 rounded-full flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer ${isBerandaHero
                    ? 'bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface)] text-[#143d33] dark:text-[#5cc494]'
                    : 'bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white'
                    }`}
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
                  className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${isBerandaHero
                    ? 'bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface)] text-[var(--sabana-ink)]'
                    : 'bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                    }`}
                >
                  <Monitor className="w-4 h-4 stroke-[1.6]" />
                </button>
              )}
            </div>
          </>
        ) : isQuickOrderOpen ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[var(--sabana-ink)] truncate">
                Tambah Pesanan
              </h1>
            </div>
            <button
              type="button"
              onClick={() => setIsQuickOrderOpen(false)}
              aria-label="Tutup Tambah Pesanan"
              className="w-9 h-9 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4 stroke-[1.6]" />
            </button>
          </>
        ) : activeTab === 'pesanan' ? (
          <>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[var(--sabana-ink)] truncate">
                Kelola Pesanan
              </h1>
              <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] text-[11px] font-medium text-[var(--sabana-muted)] tabular-nums shrink-0">
                {filteredOrders.length}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-baseline gap-2 min-w-0">
              <h1 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[var(--sabana-ink)] truncate">
                Kelola Stock
              </h1>
              <span className="text-[12px] font-medium text-[var(--sabana-muted)] tabular-nums shrink-0">
                {filteredEquipment.length} alat
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  aria-label="Tambah Alat"
                  title="Tambah Alat"
                  className="group relative w-9 h-9 rounded-[10px] bg-[var(--sabana-primary-light)] hover:bg-[#dcebe3] dark:hover:bg-[#2d7a58]/30 text-[#143d33] dark:text-[#5cc494] border border-[#cde0d6] dark:border-[#2d7a58]/40 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4 stroke-[1.75]" />
                  <span className="pointer-events-none absolute right-0 top-full mt-2 z-50 whitespace-nowrap rounded-[8px] bg-[#171717] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Tambah Alat
                  </span>
                </button>
              )}
            </div>
          </>
        )}
      </header>

      {/* Mobile Floating Toast Notification */}
      {toast && (
        <div className="fixed top-[58px] left-4 right-4 z-50 md:hidden pointer-events-none">
          <div
            role="status"
            className={`px-4 py-2.5 rounded-full border text-[12px] font-medium flex items-center gap-2 ${toast.type === 'loading'
              ? 'bg-[#171717] dark:bg-[#222624] text-white border-white/15'
              : toast.type === 'success'
                ? 'bg-[#e9f2ed] dark:bg-[#192822] text-[#143d33] dark:text-[#5cc494] border-[#cde0d6] dark:border-[#2d7a58]/40'
                : 'bg-[#fdf2f2] dark:bg-[#2a1919] text-[#b91c1c] dark:text-[#f87171] border-[#f2cfcf] dark:border-[#b91c1c]/40'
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
      <main className={`flex-1 pb-24 px-4 space-y-4 ${isBerandaHero ? 'pt-0' : 'pt-3.5'}`}>
        {isQuickOrderOpen ? (
          <MobileQuickOrderSheet
            isOpen={isQuickOrderOpen}
            initialTab={quickOrderInitialTab}
            onClose={() => setIsQuickOrderOpen(false)}
            detailedStocks={resolvedDetailedStocks}
            sampleChats={sampleChats}
            onSaveBookingOrder={(newOrder) => {
              onCreateOrderFromAI?.(newOrder);
              setIsQuickOrderOpen(false);
              setActiveTab('pesanan');
            }}
            onConfirmDirectWalkIn={async (draft, tab) => {
              const ok = onConfirmDirectWalkIn
                ? await onConfirmDirectWalkIn(draft, tab)
                : false;
              if (ok) {
                setIsQuickOrderOpen(false);
                setActiveTab('pesanan');
              }
              return ok;
            }}
            onShowToast={onShowToast}
          />
        ) : (
          <>
        {/* =============================================================== */}
        {/* TAB 1: BERANDA (1 Halaman Penuh: Insight + Master Stok + Rekap) */}
        {/* =============================================================== */}
        {activeTab === 'beranda' && (() => {
          const topEquipment = [...equipmentList].sort(
            (a, b) => (b.totalRentedCount || 0) - (a.totalRentedCount || 0)
          )[0];

          const revenueByDate = new Map<string, number>();
          orders
            .filter((o) => o.status !== 'Batal')
            .forEach((o) => {
              const key = o.pickupDate || 'Lainnya';
              revenueByDate.set(key, (revenueByDate.get(key) || 0) + o.totalAmount);
            });
          const trendEntries = Array.from(revenueByDate.entries())
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-7);
          const maxTrendValue = Math.max(1, ...trendEntries.map(([, val]) => val));

          const totalSafe = Math.max(1, overview.totalAsset);
          const stokReady = overview.totalReady;
          const stokDisewa = overview.totalPrepared + overview.totalInUse;
          const stokKotorCuci = overview.totalDirty + overview.totalWashing;
          const stokRusak = overview.totalDamaged + overview.totalRepairing;
          const donutRadius = 34;
          const donutCirc = 2 * Math.PI * donutRadius;
          const segReady = (stokReady / totalSafe) * donutCirc;
          const segDisewa = (stokDisewa / totalSafe) * donutCirc;
          const segKotor = (stokKotorCuci / totalSafe) * donutCirc;
          const segRusak = (stokRusak / totalSafe) * donutCirc;

          const recapCount = dailyRecap.totalPreparedOrders + dailyRecap.terlambat.length;

          return (
            <div className="-mx-4">
              {/* Full-bleed Sticky Hero Banner (diam di atas saat discroll, tertutupi sheet) */}
              <div className="sticky top-0 z-10 h-[220px] w-full bg-[#1a2420] overflow-hidden">
                <img
                  src="/assets/hero-beranda.jpg"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/20 to-black/75" />
                <div className="relative z-10 h-full flex flex-col justify-end px-5 pb-12">
                  <h1 className="font-display text-[24px] leading-[1.16] font-medium tracking-[-0.02em] text-white max-w-[240px]">
                    Alat Terawat,
                    <br />
                    Sewa Terkendali
                  </h1>
                </div>
              </div>

              {/* Overlapping Rounded Sheet (menutupi Header & Hero saat scroll ke bawah) */}
              <div className="relative z-30 -mt-5 rounded-t-[24px] bg-[var(--sabana-bg)] px-4 space-y-4 shadow-[0_-8px_24px_rgba(0,0,0,0.16)]">
                {/* Sticky Horizontal Tab Bar (Overview | Master Produk | Insight | Rekap Harian) */}
                <div
                  role="tablist"
                  aria-label="Sub-menu Beranda"
                  className="sticky top-0 z-30 -mx-4 px-4 pt-4 bg-[var(--sabana-bg)] rounded-t-[24px] flex items-center gap-5 overflow-x-auto border-b border-[var(--sabana-border)] scrollbar-none"
                >
                  {(
                    [
                      { id: 'all', label: 'Overview' },
                      { id: 'master', label: 'Master Produk' },
                      { id: 'insight', label: 'Insight' },
                      { id: 'rekap', label: 'Rekap Harian', count: recapCount },
                    ] as const
                  ).map((tab) => {
                    const isActive = berandaTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setBerandaTab(tab.id)}
                        className={`pb-2.5 text-[13px] whitespace-nowrap shrink-0 border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${isActive
                          ? 'border-[#143d33] text-[var(--sabana-ink)] font-semibold'
                          : 'border-transparent text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] font-medium'
                          }`}
                      >
                        <span>{tab.label}</span>
                        {'count' in tab && (tab.count ?? 0) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-[6px] text-[11px] font-semibold tabular-nums leading-none bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494]">
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* TAB OVERVIEW: RINGKASAN + DIAGRAM (Master Data + Insight + Rekap Harian) */}
                {berandaTab === 'all' && (() => {
                  const totalRecapCount = Math.max(
                    1,
                    dailyRecap.disiapkan.length +
                    dailyRecap.ambil.length +
                    dailyRecap.kembali.length +
                    dailyRecap.terlambat.length
                  );
                  return (
                    <div className="space-y-3">
                      {/* Ringkasan 1: Master Data Produk + Donut Diagram */}
                      <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-[10px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] flex items-center justify-center shrink-0">
                              <Layers className="w-4 h-4 stroke-[1.7]" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-[14px] font-semibold text-[var(--sabana-ink)] truncate">
                                Master Data Produk
                              </h3>
                              <p className="text-[11px] text-[var(--sabana-muted)] tabular-nums truncate">
                                {overview.totalAsset} total aset &middot; {overview.availabilityRate}% siap sewa
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setBerandaTab('master')}
                            className="px-2.5 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[11px] font-semibold text-[#143d33] dark:text-[#5cc494] inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                          >
                            <span>Detail</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3.5">
                          <div className="relative w-[76px] h-[76px] shrink-0">
                            <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90">
                              <circle cx="48" cy="48" r={donutRadius} fill="none" stroke="#f3f1ec" strokeWidth="14" />
                              <circle
                                cx="48"
                                cy="48"
                                r={donutRadius}
                                fill="none"
                                stroke="#143d33"
                                strokeWidth="14"
                                strokeDasharray={`${segReady} ${donutCirc}`}
                                strokeDashoffset={0}
                              />
                              <circle
                                cx="48"
                                cy="48"
                                r={donutRadius}
                                fill="none"
                                stroke="#a16207"
                                strokeWidth="14"
                                strokeDasharray={`${segDisewa} ${donutCirc}`}
                                strokeDashoffset={-segReady}
                              />
                              <circle
                                cx="48"
                                cy="48"
                                r={donutRadius}
                                fill="none"
                                stroke="#78756e"
                                strokeWidth="14"
                                strokeDasharray={`${segKotor} ${donutCirc}`}
                                strokeDashoffset={-(segReady + segDisewa)}
                              />
                              <circle
                                cx="48"
                                cy="48"
                                r={donutRadius}
                                fill="none"
                                stroke="#b91c1c"
                                strokeWidth="14"
                                strokeDasharray={`${segRusak} ${donutCirc}`}
                                strokeDashoffset={-(segReady + segDisewa + segKotor)}
                              />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                              <span className="text-[11px] font-semibold text-[var(--sabana-ink)] tabular-nums leading-none">
                                {overview.availabilityRate}%
                              </span>
                              <span className="text-[11px] text-[var(--sabana-muted)] leading-tight">
                                Ready
                              </span>
                            </div>
                          </div>

                          <div className="flex-1 grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
                            <div className="py-1.5 px-2 rounded-[8px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] font-semibold">
                              Ready {overview.totalReady}
                            </div>
                            <div className="py-1.5 px-2 rounded-[8px] bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24] font-medium">
                              Kotor {overview.totalDirty}
                            </div>
                            <div className="py-1.5 px-2 rounded-[8px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] font-medium">
                              Dicuci {overview.totalWashing}
                            </div>
                            <div className="py-1.5 px-2 rounded-[8px] bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] font-medium">
                              Rusak {stokRusak}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Ringkasan 2: Business Insight + Bar Chart Tren */}
                      <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-[10px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] flex items-center justify-center shrink-0">
                              <TrendingUp className="w-4 h-4 stroke-[1.7]" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-[14px] font-semibold text-[var(--sabana-ink)] truncate">
                                Business Insight
                              </h3>
                              <p className="text-[11px] text-[var(--sabana-muted)] tabular-nums truncate">
                                {overview.activeOrderCount} order aktif &middot; Lunas {formatRupiah(overview.recordedRevenue)}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setBerandaTab('insight')}
                            className="px-2.5 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[11px] font-semibold text-[#143d33] dark:text-[#5cc494] inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                          >
                            <span>Detail</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[11px]">
                          <div className="p-2.5 rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] min-w-0">
                            <div className="text-[var(--sabana-muted)]">Pendapatan Aktif</div>
                            <div className="font-semibold text-[#143d33] dark:text-[#5cc494] text-[14px] tabular-nums mt-0.5">
                              {formatRupiah(overview.totalActiveRevenue)}
                            </div>
                          </div>
                          <div className="p-2.5 rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] min-w-0">
                            <div className="text-[var(--sabana-muted)]">Forecasting</div>
                            <div className="font-semibold text-[var(--sabana-ink)] truncate mt-0.5">
                              {topEquipment ? topEquipment.category : 'Tenda & Carrier'}
                            </div>
                          </div>
                        </div>

                        {trendEntries.length > 0 && (
                          <div className="h-[74px] flex items-end justify-between gap-2 px-1 border-b border-[var(--sabana-border)] pb-1">
                            {trendEntries.map(([dateStr, val]) => {
                              const heightPct = Math.max(16, Math.round((val / maxTrendValue) * 100));
                              const isMax = val === maxTrendValue;
                              const shortLabel = dateStr.length >= 10 ? dateStr.slice(5).replace('-', '/') : dateStr;
                              return (
                                <div
                                  key={dateStr}
                                  className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0"
                                >
                                  <div className="w-full max-w-[20px] flex-1 flex items-end">
                                    <div
                                      title={`${dateStr}: ${formatRupiah(val)}`}
                                      className={`w-full rounded-t-[5px] ${isMax ? 'bg-[#143d33]' : 'bg-[#d9e5df] dark:bg-[#2a312e]'
                                        }`}
                                      style={{ height: `${heightPct}%` }}
                                    />
                                  </div>
                                  <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums truncate max-w-full leading-none">
                                    {shortLabel}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Ringkasan 3: Rekap Harian + Diagram Proporsi Jadwal */}
                      <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-9 h-9 rounded-[10px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] flex items-center justify-center shrink-0">
                              <Calendar className="w-4 h-4 stroke-[1.7]" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-[14px] font-semibold text-[var(--sabana-ink)] truncate">
                                Rekap Harian Toko
                              </h3>
                              <p className="text-[11px] text-[var(--sabana-muted)] tabular-nums truncate">
                                Tanggal {selectedRecapDate} &middot; {dailyRecap.terlambat.length} terlambat
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setBerandaTab('rekap')}
                            className="px-2.5 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[11px] font-semibold text-[#143d33] dark:text-[#5cc494] inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                          >
                            <span>Detail</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-center text-[11px] tabular-nums">
                          <div className="p-2 rounded-[10px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)]">
                            <div className="text-[var(--sabana-muted)]">Siap/Ambil</div>
                            <div className="font-semibold text-[var(--sabana-ink)] text-[14px] mt-0.5">
                              {dailyRecap.totalPreparedOrders}
                            </div>
                          </div>
                          <div className="p-2 rounded-[10px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494]">
                            <div>Di Luar</div>
                            <div className="font-semibold text-[14px] mt-0.5">
                              {dailyRecap.totalUnitsOut}
                            </div>
                          </div>
                          <div className="p-2 rounded-[10px] bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24]">
                            <div>Terlambat</div>
                            <div className="font-semibold text-[14px] mt-0.5">
                              {dailyRecap.terlambat.length}
                            </div>
                          </div>
                        </div>

                        {/* Diagram Proporsi 4 Jadwal Rekap */}
                        <div className="space-y-1.5">
                          <div className="h-2 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden flex">
                            <div
                              className="bg-[#143d33] h-full"
                              style={{ width: `${Math.round((dailyRecap.disiapkan.length / totalRecapCount) * 100)}%` }}
                            />
                            <div
                              className="bg-[#2d7a58] h-full"
                              style={{ width: `${Math.round((dailyRecap.ambil.length / totalRecapCount) * 100)}%` }}
                            />
                            <div
                              className="bg-[#78756e] h-full"
                              style={{ width: `${Math.round((dailyRecap.kembali.length / totalRecapCount) * 100)}%` }}
                            />
                            <div
                              className="bg-[#b91c1c] h-full"
                              style={{ width: `${Math.round((dailyRecap.terlambat.length / totalRecapCount) * 100)}%` }}
                            />
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-[var(--sabana-muted)] tabular-nums">
                            <span>Siap {dailyRecap.disiapkan.length}</span>
                            <span>Ambil {dailyRecap.ambil.length}</span>
                            <span>Kembali {dailyRecap.kembali.length}</span>
                            <span className={dailyRecap.terlambat.length > 0 ? 'text-[#b91c1c] dark:text-[#f87171] font-semibold' : ''}>
                              Telat {dailyRecap.terlambat.length}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* 1. BUSINESS INSIGHT (Detail) */}
                {berandaTab === 'insight' && (
                  <section className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h2 className="text-[13px] font-semibold text-[var(--sabana-ink)]">
                          Business Insight
                        </h2>
                        <div className="text-[11px] text-[var(--sabana-muted)]">
                          Pendapatan Sewa Aktif
                        </div>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span className="font-display text-[24px] font-semibold tracking-[-0.02em] text-[var(--sabana-ink)] tabular-nums">
                            {formatRupiah(overview.totalActiveRevenue)}
                          </span>
                          <span className="text-[11px] font-semibold text-[#143d33] dark:text-[#5cc494] tabular-nums">
                            {overview.availabilityRate}% siap
                          </span>
                        </div>
                      </div>
                      <div className="text-right text-[11px] text-[var(--sabana-muted)] tabular-nums shrink-0">
                        <div>{overview.activeOrderCount} Order</div>
                        <div className="font-medium text-[#143d33] dark:text-[#5cc494]">
                          Lunas {formatRupiah(overview.recordedRevenue)}
                        </div>
                      </div>
                    </div>

                    {trendEntries.length === 0 ? (
                      <div className="h-[110px] rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] flex items-center justify-center text-[12px] text-[var(--sabana-muted)]">
                        Belum ada transaksi sewa aktif
                      </div>
                    ) : (
                      <div className="pt-1">
                        <div className="h-[116px] flex items-end justify-between gap-2 px-1 border-b border-[var(--sabana-border)] pb-1">
                          {trendEntries.map(([dateStr, val]) => {
                            const heightPct = Math.max(14, Math.round((val / maxTrendValue) * 100));
                            const isMax = val === maxTrendValue;
                            const shortLabel = dateStr.length >= 10 ? dateStr.slice(5).replace('-', '/') : dateStr;
                            return (
                              <div
                                key={dateStr}
                                className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                              >
                                <div className="w-full max-w-[24px] flex-1 flex items-end">
                                  <div
                                    title={`${dateStr}: ${formatRupiah(val)}`}
                                    className={`w-full rounded-t-[6px] transition-colors ${isMax ? 'bg-[#143d33]' : 'bg-[#d9e5df] dark:bg-[#2a312e]'
                                      }`}
                                    style={{ height: `${heightPct}%` }}
                                  />
                                </div>
                                <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums truncate max-w-full">
                                  {shortLabel}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                      <div className="p-2.5 rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] min-w-0">
                        <div className="text-[var(--sabana-muted)]">Forecasting Sewa</div>
                        <div className="font-semibold text-[#143d33] dark:text-[#5cc494] truncate mt-0.5">
                          {topEquipment ? topEquipment.category : 'Tenda & Carrier'}
                        </div>
                        <div className="text-[var(--sabana-muted)] truncate">
                          {topEquipment ? topEquipment.name : 'Menunggu data'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] min-w-0">
                        <div className="text-[var(--sabana-muted)]">Pengeluaran</div>
                        <div className="font-semibold text-[var(--sabana-ink)] truncate mt-0.5">
                          Belum Tersedia
                        </div>
                        <div className="text-[var(--sabana-muted)] truncate">
                          Sumber data belum ada
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* 2. MASTER DATA PRODUK (Donut + Rincian Kondisi per Diagram Sistem) */}
                {berandaTab === 'master' && (
                  <section className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-[14px] font-semibold text-[var(--sabana-ink)]">
                          Master Data Produk
                        </h3>
                        <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                          Total aset: <strong className="font-semibold text-[var(--sabana-ink)]">{overview.totalAsset} unit</strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory(null);
                          setActiveTab('stok');
                        }}
                        className="text-[12px] font-semibold text-[#143d33] dark:text-[#5cc494] hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Kelola Stok</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="relative w-[88px] h-[88px] shrink-0">
                        <svg viewBox="0 0 96 96" className="w-full h-full -rotate-90">
                          <circle cx="48" cy="48" r={donutRadius} fill="none" stroke="#f3f1ec" strokeWidth="14" />
                          <circle
                            cx="48"
                            cy="48"
                            r={donutRadius}
                            fill="none"
                            stroke="#143d33"
                            strokeWidth="14"
                            strokeDasharray={`${segReady} ${donutCirc}`}
                            strokeDashoffset={0}
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={donutRadius}
                            fill="none"
                            stroke="#a16207"
                            strokeWidth="14"
                            strokeDasharray={`${segDisewa} ${donutCirc}`}
                            strokeDashoffset={-segReady}
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={donutRadius}
                            fill="none"
                            stroke="#78756e"
                            strokeWidth="14"
                            strokeDasharray={`${segKotor} ${donutCirc}`}
                            strokeDashoffset={-(segReady + segDisewa)}
                          />
                          <circle
                            cx="48"
                            cy="48"
                            r={donutRadius}
                            fill="none"
                            stroke="#b91c1c"
                            strokeWidth="14"
                            strokeDasharray={`${segRusak} ${donutCirc}`}
                            strokeDashoffset={-(segReady + segDisewa + segKotor)}
                          />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                          <span className="text-[12px] font-semibold text-[var(--sabana-ink)] tabular-nums leading-none">
                            {overview.availabilityRate}%
                          </span>
                          <span className="text-[11px] text-[var(--sabana-muted)] leading-tight">
                            Ready
                          </span>
                        </div>
                      </div>

                      <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-2 text-[11px] tabular-nums">
                        <div>
                          <div className="flex items-center gap-1.5 text-[var(--sabana-muted)]">
                            <span className="w-2 h-2 rounded-full bg-[#143d33] shrink-0" />
                            <span>Ready</span>
                          </div>
                          <div className="font-semibold text-[var(--sabana-ink)] pl-3.5">{stokReady} unit</div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-[var(--sabana-muted)]">
                            <span className="w-2 h-2 rounded-full bg-[#a16207] shrink-0" />
                            <span>Disewa</span>
                          </div>
                          <div className="font-semibold text-[var(--sabana-ink)] pl-3.5">{stokDisewa} unit</div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-[var(--sabana-muted)]">
                            <span className="w-2 h-2 rounded-full bg-[#78756e] shrink-0" />
                            <span>Kotor/Cuci</span>
                          </div>
                          <div className="font-semibold text-[var(--sabana-ink)] pl-3.5">{stokKotorCuci} unit</div>
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5 text-[var(--sabana-muted)]">
                            <span className="w-2 h-2 rounded-full bg-[#b91c1c] shrink-0" />
                            <span>Rusak</span>
                          </div>
                          <div className="font-semibold text-[var(--sabana-ink)] pl-3.5">{stokRusak} unit</div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums pt-0.5">
                      <div className="py-1.5 px-1 rounded-[10px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] font-semibold">
                        Ready {overview.totalReady}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24] font-medium">
                        Kotor {overview.totalDirty}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] font-medium">
                        Dicuci {overview.totalWashing}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] font-medium">
                        Rusak {stokRusak}
                      </div>
                    </div>

                    {/* Daftar Ringkas Stok Alat di Master Produk Detail */}
                    <div className="divide-y divide-[#f0eee8] pt-1">
                      {equipmentList.slice(0, 5).map((eq) => {
                        const showInUse = eq.stockInUse > 0 && eq.stockReady < 3;
                        return (
                          <div
                            key={eq.id}
                            className="py-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold text-[var(--sabana-ink)] truncate">
                                {eq.name}
                              </div>
                              <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                {eq.category} &middot; Total {eq.totalStock}
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold tabular-nums shrink-0 ${showInUse
                                ? 'bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24] border border-[#f3dfb6]'
                                : 'bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] border border-[#cde0d6] dark:border-[#2d7a58]/40'
                                }`}
                            >
                              {showInUse ? `Disewa: ${eq.stockInUse}` : `Siap: ${eq.stockReady}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* 3. REKAP HARIAN OPERASIONAL TOKO (Sesuai Diagram Sistem) */}
                {berandaTab === 'rekap' && (
                  <section className="space-y-3.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-[17px] font-semibold text-[var(--sabana-ink)]">
                          Rekap Harian Toko
                        </h2>
                        <p className="text-[12px] text-[var(--sabana-muted)]">Jadwal persiapan, ambil &amp; retur</p>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)]">
                        <Calendar className="w-3.5 h-3.5 text-[#143d33] dark:text-[#5cc494] shrink-0" />
                        <input
                          type="date"
                          aria-label="Pilih tanggal rekap harian"
                          value={selectedRecapDate}
                          onChange={(e) => setSelectedRecapDate(e.target.value)}
                          className="text-[12px] font-medium text-[var(--sabana-ink)] bg-transparent focus:outline-none tabular-nums"
                        />
                      </div>
                    </div>

                    {/* 3 Metrik Ringkasan Harian */}
                    <div className="grid grid-cols-3 gap-2 tabular-nums">
                      <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[12px] p-3">
                        <div className="text-[11px] text-[var(--sabana-muted)] font-medium">Siap/Ambil</div>
                        <div className="font-display text-[20px] font-semibold text-[var(--sabana-ink)] mt-0.5">
                          {dailyRecap.totalPreparedOrders}
                        </div>
                        <div className="text-[11px] text-[var(--sabana-ink-secondary)]">Pesanan</div>
                      </div>
                      <div className="bg-[var(--sabana-primary-light)] border border-[#cde0d6] dark:border-[#2d7a58]/40 rounded-[12px] p-3">
                        <div className="text-[11px] text-[#143d33] dark:text-[#5cc494] font-medium">Unit di Luar</div>
                        <div className="font-display text-[20px] font-semibold text-[#143d33] dark:text-[#5cc494] mt-0.5">
                          {dailyRecap.totalUnitsOut}
                        </div>
                        <div className="text-[11px] text-[#3d8967] dark:text-[#5cc494]">Sedang Sewa</div>
                      </div>
                      <div className="bg-[var(--sabana-amber-surface)] border border-[#e7d4a5] rounded-[12px] p-3">
                        <div className="text-[11px] text-[#a16207] dark:text-[#fbbf24] font-medium">Cuci/Servis</div>
                        <div className="font-display text-[20px] font-semibold text-[#a16207] dark:text-[#fbbf24] mt-0.5">
                          {dailyRecap.totalMaintenanceUnits}
                        </div>
                        <div className="text-[11px] text-[#a16207] dark:text-[#fbbf24]">Unit Alat</div>
                      </div>
                    </div>

                    {/* 4 Sub-Tab Jadwal Operasional (Grid 2x2 agar tidak kepotong/geser saat diklik) */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] font-medium">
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
                            className={`min-h-[38px] px-3 py-1.5 rounded-full text-center whitespace-nowrap tabular-nums transition-colors cursor-pointer ${isActive
                              ? isLate
                                ? 'bg-[#b91c1c] text-white font-semibold'
                                : 'bg-[#143d33] text-white font-semibold'
                              : isLate && dailyRecap.terlambat.length > 0
                                ? 'bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] border border-[#f5d0d0] dark:border-[#f87171]/30 hover:bg-[#fbe6e6] dark:hover:bg-[#b91c1c]/25'
                                : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface)]'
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
                        <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-6 text-center text-[var(--sabana-muted)] text-[13px]">
                          Tidak ada jadwal pesanan pada kategori ini untuk tanggal {selectedRecapDate}.
                        </div>
                      ) : (
                        filteredRecapOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <span className="sabana-tag">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#143d33]" />
                                  <span>{ord.receiptCode}</span>
                                </span>
                                <h4 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)] truncate mt-1">
                                  {ord.customerName}
                                </h4>
                                <div className="text-[12px] text-[var(--sabana-muted)] tabular-nums">
                                  {ord.customerPhone} &middot; Jaminan {ord.guaranteeType}
                                </div>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-[var(--sabana-surface-muted)] text-[11px] font-semibold text-[#143d33] dark:text-[#5cc494] shrink-0">
                                {ord.status}
                              </span>
                            </div>

                            {/* Checklist Barang Gudang */}
                            <div className="p-3 rounded-[12px] bg-[var(--sabana-surface-muted)] space-y-1.5">
                              <div className="text-[11px] font-medium text-[var(--sabana-muted)]">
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
                                    <span className="font-medium text-[var(--sabana-ink)] truncate">
                                      {item.qty}x {item.name}
                                      {item.variant ? ` (${item.variant})` : ''}
                                    </span>
                                    <span className="text-[11px] font-medium text-[#143d33] dark:text-[#5cc494] shrink-0 tabular-nums">
                                      Ready: {liveStock ? liveStock.stockReady : 0}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[14px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                                {formatRupiah(ord.totalAmount)}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setOrderSearchQuery(ord.receiptCode);
                                  setOrderFilter('Semua');
                                  setActiveTab('pesanan');
                                }}
                                className="min-h-[38px] px-4 py-1.5 rounded-full bg-transparent border border-[#143d33] text-[#143d33] dark:text-[#5cc494] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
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
                    <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 text-[12px] text-[var(--sabana-ink-secondary)] space-y-1">
                      <div className="font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                        <AlertTriangle className="w-4 h-4 text-[#a16207] dark:text-[#fbbf24]" />
                        <span>Checklist Serah Terima Gudang</span>
                      </div>
                      <p>
                        Pastikan tenda diangin-anginkan, tes nyala kompor/headlamp, dan tahan identitas asli
                        sebelum serah terima.
                      </p>
                    </div>
                  </section>
                )}
              </div>
            </div>
          );
        })()}

        {/* =============================================================== */}
        {/* TAB 3: PESANAN                                                  */}
        {/* =============================================================== */}
        {activeTab === 'pesanan' && (
          <div className="space-y-3.5">
            <div className="relative">
              <Search className="w-4 h-4 stroke-[1.6] absolute left-4 top-1/2 -translate-y-1/2 text-[var(--sabana-muted)] pointer-events-none" />
              <input
                type="text"
                aria-label="Cari pesanan"
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder="Cari nama penyewa atau kode resi"
                className="w-full min-h-[44px] bg-[var(--sabana-surface-muted)] border border-transparent focus:bg-[var(--sabana-surface)] focus:border-[#143d33]/35 text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-[13px] pl-11 pr-10 py-2.5 rounded-full focus:outline-none transition-colors"
              />
              {orderSearchQuery.trim() && (
                <button
                  type="button"
                  aria-label="Hapus pencarian pesanan"
                  onClick={() => setOrderSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Status Filter Stepper (Serupa Stepper 4-Tahap Pesanan Berjalan) */}
            {(() => {
              const lifecycleSteps = ['Diajukan', 'Disiapkan', 'Diambil', 'Dikembalikan'] as const;
              const selectedStepIdx = lifecycleSteps.indexOf(
                orderFilter as typeof lifecycleSteps[number]
              );
              const batalCount = orders.filter((o) => o.status === 'Batal').length;

              return (
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setOrderFilter('Semua')}
                      className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer tabular-nums ${orderFilter === 'Semua'
                        ? 'bg-[#143d33] text-white'
                        : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] hover:bg-[var(--sabana-surface-muted)]'
                        }`}
                    >
                      Semua ({orders.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setOrderFilter(orderFilter === 'Batal' ? 'Semua' : 'Batal')}
                      className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer tabular-nums ${orderFilter === 'Batal'
                        ? 'bg-[#b91c1c] text-white'
                        : 'bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] border border-[#f2cfcf] hover:bg-[#fde8e8]'
                        }`}
                    >
                      Batal ({batalCount})
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    {lifecycleSteps.map((st, idx) => {
                      const isActive = orderFilter === st;
                      const count = orders.filter((o) => o.status === st).length;
                      return (
                        <React.Fragment key={st}>
                          <button
                            type="button"
                            onClick={() => setOrderFilter(isActive ? 'Semua' : st)}
                            aria-pressed={isActive}
                            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                          >
                            <div
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] border transition-colors ${isActive
                                ? 'bg-[#143d33] border-[#143d33] text-white font-semibold'
                                : 'bg-[var(--sabana-surface-muted)] border-[var(--sabana-border)] text-[var(--sabana-muted)] group-hover:border-[#143d33]/40'
                                }`}
                            >
                              {isActive ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <span className="tabular-nums">{idx + 1}</span>
                              )}
                            </div>
                            <span
                              className={`text-[11px] leading-tight ${isActive ? 'font-semibold text-[#143d33] dark:text-[#5cc494]' : 'text-[var(--sabana-ink-secondary)]'
                                }`}
                            >
                              {st}
                            </span>
                            <span className="text-[11px] leading-none text-[var(--sabana-muted)] tabular-nums">
                              ({count})
                            </span>
                          </button>

                          {idx < lifecycleSteps.length - 1 && (
                            <div
                              className={`flex-1 h-[2px] mb-7 rounded-full transition-colors ${selectedStepIdx > idx ? 'bg-[#143d33]' : 'bg-[var(--sabana-border)]'
                                }`}
                            />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Indikator Pencarian / Filter Aktif di Pesanan */}
            {(orderSearchQuery.trim() || orderFilter !== 'Semua') && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-[12px] bg-[var(--sabana-surface-muted)] text-[12px] text-[var(--sabana-ink-secondary)]">
                <span className="truncate">
                  Menampilkan <strong className="font-semibold text-[var(--sabana-ink)] tabular-nums">{filteredOrders.length}</strong> pesanan
                  {orderSearchQuery.trim() ? ` untuk "${orderSearchQuery.trim()}"` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOrderSearchQuery('');
                    setOrderFilter('Semua');
                  }}
                  className="text-[#143d33] dark:text-[#5cc494] font-semibold shrink-0 cursor-pointer hover:underline"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Orders List */}
            <div className="space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-6 text-center text-[var(--sabana-muted)] space-y-2.5">
                  <Package className="w-7 h-7 mx-auto opacity-50" />
                  <p className="text-[13px] font-medium">Tidak ada pesanan yang cocok.</p>
                  {(orderSearchQuery.trim() || orderFilter !== 'Semua') && (
                    <button
                      type="button"
                      onClick={() => {
                        setOrderSearchQuery('');
                        setOrderFilter('Semua');
                      }}
                      className="min-h-[36px] px-4 py-1.5 rounded-full bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[#143d33] dark:text-[#5cc494] text-[12px] font-semibold cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              ) : (
                filteredOrders.map((ord) => {
                  const statusColorMap: Record<OrderStatus, string> = {
                    Diajukan: 'bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24]',
                    Disiapkan: 'bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494]',
                    Diambil: 'bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494]',
                    Dikembalikan: 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)]',
                    Batal: 'bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171]',
                  };

                  const sourceLabel =
                    ord.source === 'chat-ai'
                      ? 'Chat AI'
                      : ord.source === 'offline-walkin'
                        ? 'Offline Walk-in'
                        : 'Katalog Online';

                  return (
                    <div
                      key={ord.id}
                      className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="sabana-tag">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#143d33]" />
                              <span>{ord.receiptCode}</span>
                            </span>
                            <span className="text-[var(--sabana-muted)]">&middot;</span>
                            <span className="text-[var(--sabana-muted)]">{sourceLabel}</span>
                          </div>
                          <h4 className="font-display text-[15px] font-medium text-[var(--sabana-ink)] mt-1.5 truncate">
                            {ord.customerName}
                          </h4>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-[6px] text-[11px] font-semibold shrink-0 ${statusColorMap[ord.status]}`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="bg-[var(--sabana-bg)] border border-[var(--sabana-border)] rounded-[12px] p-3 text-[12px] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[var(--sabana-muted)]">Periode</span>
                          <span className="font-medium text-[var(--sabana-ink)]">
                            {ord.pickupDate} &ndash; {ord.returnDate}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[var(--sabana-muted)]">Total</span>
                          <span className="font-semibold text-[var(--sabana-ink)]">
                            {formatRupiah(ord.totalAmount)}{' '}
                            <span
                              className={`font-medium ${ord.paymentRecorded ? 'text-[#143d33] dark:text-[#5cc494]' : 'text-[#a16207] dark:text-[#fbbf24]'
                                }`}
                            >
                              &middot; {ord.paymentRecorded ? 'Lunas' : 'Belum lunas'}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--sabana-muted)]">Kontak</span>
                          <span className="font-medium text-[var(--sabana-ink)] tabular-nums">
                            {ord.customerPhone}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[var(--sabana-muted)]">Jaminan</span>
                          <span className="font-medium text-[var(--sabana-ink)]">
                            {ord.guaranteeType || 'Belum diserahkan'}
                          </span>
                        </div>
                        <div className="pt-2 border-t border-[var(--sabana-border)] space-y-1">
                          <div className="text-[11px] text-[var(--sabana-muted)]">Alat sewa</div>
                          {ord.items.map((i) => (
                            <div
                              key={i.id}
                              className="flex items-baseline justify-between gap-2 text-[var(--sabana-ink)]"
                            >
                              <span className="font-medium truncate">
                                {i.qty}x {i.name}
                              </span>
                              {i.variant && (
                                <span className="text-[11px] text-[var(--sabana-muted)] shrink-0">
                                  {i.variant}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>

                        {ord.statusHistory && ord.statusHistory.length > 0 && (
                          <div className="pt-2 border-t border-[var(--sabana-border)]">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedOrderHistoryId(
                                  expandedOrderHistoryId === ord.id ? null : ord.id
                                )
                              }
                              className="w-full flex items-center justify-between text-[11px] font-medium text-[#143d33] dark:text-[#5cc494] cursor-pointer py-0.5"
                            >
                              <span>Riwayat Status ({ord.statusHistory.length})</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  expandedOrderHistoryId === ord.id ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {expandedOrderHistoryId === ord.id && (
                              <div className="mt-2 space-y-2 pl-2 border-l border-[#d8d3c8]">
                                {ord.statusHistory.map((entry, idx) => (
                                  <div key={`${ord.id}-hist-${idx}`} className="relative pl-2.5 text-[11px]">
                                    <span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[#143d33]" />
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-semibold text-[var(--sabana-ink)]">
                                        {entry.status}
                                      </span>
                                      <span className="text-[10px] text-[var(--sabana-muted)] tabular-nums">
                                        {entry.changedAt
                                          ? new Date(entry.changedAt).toLocaleString('id-ID', {
                                              day: '2-digit',
                                              month: 'short',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                            })
                                          : '-'}
                                      </span>
                                    </div>
                                    <div className="text-[10px] text-[var(--sabana-ink-secondary)]">
                                      Oleh {entry.changedBy}
                                      {entry.note ? ` · ${entry.note}` : ''}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        {ord.status === 'Diajukan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Disiapkan')}
                              className="min-h-[40px] px-3.5 bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] hover:bg-[#dcebe3] dark:hover:bg-[#2d7a58]/30 text-[12px] font-semibold rounded-[10px] transition-colors cursor-pointer shrink-0"
                            >
                              Siapkan
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 min-h-[40px] px-4 bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white text-[12px] font-semibold rounded-[10px] transition-colors cursor-pointer"
                            >
                              Serah Terima
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Batal')}
                              className="min-h-[40px] px-3 bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-crimson-surface)] hover:text-[#b91c1c] dark:text-[#f87171] text-[var(--sabana-muted)] text-[12px] font-medium rounded-[10px] transition-colors cursor-pointer shrink-0"
                            >
                              Batal
                            </button>
                          </>
                        )}

                        {ord.status === 'Disiapkan' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 min-h-[40px] px-4 bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white text-[12px] font-semibold rounded-[10px] transition-colors cursor-pointer"
                            >
                              Serah Terima
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Batal')}
                              className="min-h-[40px] px-3.5 bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-crimson-surface)] hover:text-[#b91c1c] dark:text-[#f87171] text-[var(--sabana-muted)] text-[12px] font-medium rounded-[10px] transition-colors cursor-pointer shrink-0"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <button
                            type="button"
                            onClick={() => onOpenReturnModal(ord)}
                            className="w-full min-h-[40px] px-4 bg-[var(--sabana-amber-surface)] border border-[#e7d4a5] text-[#a16207] dark:text-[#fbbf24] hover:bg-[#f5ecd3] text-[12px] font-semibold rounded-[10px] transition-colors flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>Inspeksi Pengembalian</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        )}

                        {ord.status === 'Dikembalikan' && (
                          <div className="w-full text-center text-[12px] font-medium text-[var(--sabana-ink-secondary)] py-2 bg-[var(--sabana-surface-muted)] rounded-[10px]">
                            Alat dikembalikan &amp; kondisi diperiksa
                          </div>
                        )}

                        {ord.status === 'Batal' && (
                          <div className="w-full text-center text-[12px] font-medium text-[#b91c1c] dark:text-[#f87171] py-2 bg-[var(--sabana-crimson-surface)] border border-[#f2cfcf] rounded-full">
                            Pesanan dibatalkan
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
          <div className="space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 text-[var(--sabana-muted)] pointer-events-none" />
              <input
                type="text"
                aria-label="Cari stok alat"
                value={stockSearchQuery}
                onChange={(e) => setStockSearchQuery(e.target.value)}
                placeholder="Cari alat, merek, atau kategori"
                className="w-full min-h-[44px] bg-[var(--sabana-surface-muted)] border border-transparent focus:bg-[var(--sabana-surface)] focus:border-[#143d33]/30 text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-[13px] pl-11 pr-10 py-2 rounded-full focus:outline-none transition-colors"
              />
              {stockSearchQuery.trim() && (
                <button
                  type="button"
                  aria-label="Hapus pencarian stok"
                  onClick={() => setStockSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] cursor-pointer transition-colors"
                >
                  <X className="w-4 h-4 stroke-[1.75]" />
                </button>
              )}
            </div>

            {/* Category Tabs (Text-only underline tabs matching Beranda) */}
            <div className="-mx-4 px-4 flex items-center gap-5 overflow-x-auto border-b border-[var(--sabana-border)] scrollbar-none">
              {([null, 'Tenda', 'Alat Tidur', 'Carrier & Tas', 'Sepatu & Pakaian', 'Masak & Makan', 'Penerangan', 'Shelter & Camp', 'Furnitur & Aksesori'] as const).map(
                (cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat || 'all'}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`pb-2.5 text-[13px] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${isActive
                        ? 'border-[#143d33] text-[var(--sabana-ink)] font-medium'
                        : 'border-transparent text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] font-normal'
                        }`}
                    >
                      {cat || 'Semua'}
                    </button>
                  );
                }
              )}
            </div>

            {/* Indikator Pencarian / Filter Aktif di Stok */}
            {(stockSearchQuery.trim() || selectedCategory !== null) && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] text-[12px] text-[var(--sabana-ink-secondary)]">
                <span className="truncate">
                  Menampilkan <strong className="font-medium text-[var(--sabana-ink)] tabular-nums">{filteredEquipment.length}</strong> alat
                  {stockSearchQuery.trim() ? ` untuk "${stockSearchQuery.trim()}"` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStockSearchQuery('');
                    setSelectedCategory(null);
                  }}
                  className="text-[#143d33] dark:text-[#5cc494] font-medium shrink-0 cursor-pointer hover:underline"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Equipment Cards */}
            <div className="space-y-3">
              {filteredEquipment.length === 0 ? (
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-6 text-center text-[var(--sabana-muted)] space-y-3">
                  <Search className="w-6 h-6 mx-auto opacity-45 stroke-[1.75]" />
                  <p className="text-[13px] font-normal">
                    Tidak ada alat yang cocok dengan pencarian atau kategori ini
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStockSearchQuery('');
                      setSelectedCategory(null);
                    }}
                    className="min-h-[36px] px-4 py-1.5 rounded-[10px] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[#143d33] dark:text-[#5cc494] text-[12px] font-medium cursor-pointer transition-colors"
                  >
                    Reset filter
                  </button>
                </div>
              ) : (
                filteredEquipment.map((eq) => {
                  const isExpanded = expandedStockId === eq.id;
                  const rentedCount = (eq.stockPrepared || 0) + eq.stockInUse;
                  const washCount = eq.stockDirty + (eq.stockWashing || 0);
                  const repairCount = eq.stockDamaged + (eq.stockRepairing || 0);

                  return (
                    <div
                      key={eq.id}
                      className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 transition-colors"
                    >
                      {/* Top Row: Studio Photo + Title & Price */}
                      <div className="flex items-center gap-3">
                        <div className="w-14 h-14 rounded-[10px] overflow-hidden bg-[#f3efe6] dark:bg-[#e5dfd3] border border-[var(--sabana-border)] shrink-0">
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
                            <span className="text-[11px] text-[var(--sabana-muted)] truncate">
                              {eq.category}
                            </span>
                            <span className="text-[13px] font-semibold text-[var(--sabana-ink)] tabular-nums shrink-0">
                              {formatRupiah(eq.rentalPricePerDay)}
                              <span className="text-[11px] font-normal text-[var(--sabana-muted)]">/hr</span>
                            </span>
                          </div>
                          <h4 className="font-display text-[15px] font-medium text-[var(--sabana-ink)] truncate mt-0.5">
                            {eq.name}
                          </h4>
                          <div className="text-[11px] text-[var(--sabana-muted)] truncate mt-0.5 tabular-nums">
                            {eq.brand} &middot; Total {eq.totalStock} unit
                          </div>
                        </div>
                      </div>

                      {/* Bottom Row: Quiet Tabular Status Tags + Kelola Control */}
                      <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-[var(--sabana-border)]">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                          <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] font-semibold">
                            Ready {eq.stockReady}
                          </span>
                          {rentedCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] font-medium">
                              Sewa {rentedCount}
                            </span>
                          )}
                          {washCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24] font-medium">
                              Cuci {washCount}
                            </span>
                          )}
                          {repairCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] font-medium">
                              Rusak {repairCount}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedStockId(isExpanded ? null : eq.id)}
                          className={`min-h-[32px] px-3 py-1 rounded-[8px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                            isExpanded
                              ? 'bg-[#143d33] text-white'
                              : 'bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[#143d33] dark:text-[#5cc494] border border-[var(--sabana-border)]'
                          }`}
                        >
                          <span>{isExpanded ? 'Tutup' : 'Kelola'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5 stroke-[1.75]" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5 stroke-[1.75]" />
                          )}
                        </button>
                      </div>

                      {/* Panel Laci Akordion Detail Kondisi & Aset */}
                      {isExpanded && (
                        <div className="mt-3 p-3 rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] space-y-3">
                          {/* Ringkasan 8 Kondisi */}
                          <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494]">
                              <div className="text-[11px] opacity-80">Ready</div>
                              <div className="text-[12px] font-semibold">{eq.stockReady}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink)]">
                              <div className="text-[11px] text-[var(--sabana-muted)]">Siap</div>
                              <div className="text-[12px] font-medium">{eq.stockPrepared || 0}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink)]">
                              <div className="text-[11px] text-[var(--sabana-muted)]">Ambil</div>
                              <div className="text-[12px] font-medium">{eq.stockInUse}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[#a16207] dark:text-[#fbbf24]">
                              <div className="text-[11px] opacity-85">Kotor</div>
                              <div className="text-[12px] font-medium">{eq.stockDirty}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]">
                              <div className="text-[11px] text-[var(--sabana-muted)]">Cuci</div>
                              <div className="text-[12px] font-medium">{eq.stockWashing || 0}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[#b91c1c] dark:text-[#f87171]">
                              <div className="text-[11px] opacity-85">Rusak</div>
                              <div className="text-[12px] font-medium">{eq.stockDamaged}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[#a16207] dark:text-[#fbbf24]">
                              <div className="text-[11px] opacity-85">Servis</div>
                              <div className="text-[12px] font-medium">{eq.stockRepairing || 0}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)]">
                              <div className="text-[11px]">Afkir</div>
                              <div className="text-[12px] font-medium">{eq.stockDiscarded || 0}</div>
                            </div>
                          </div>

                          {/* Stepper Total Aset */}
                          {onAdjustTotalAsset && (
                            <div className="flex items-center justify-between pt-3 border-t border-[var(--sabana-border)]">
                              <div>
                                <div className="text-[12px] font-medium text-[var(--sabana-ink)]">
                                  Total Aset Gudang
                                </div>
                                <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                                  {eq.totalStock} unit tercatat
                                </div>
                              </div>
                              <div className="flex items-center gap-1 bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[8px] p-1">
                                <button
                                  type="button"
                                  disabled={eq.stockReady === 0}
                                  onClick={() => onAdjustTotalAsset(eq.id, -1)}
                                  className="min-h-[28px] px-2.5 rounded-[6px] text-[#b91c1c] dark:text-[#f87171] hover:bg-[var(--sabana-crimson-surface)] text-[12px] font-medium disabled:opacity-35 cursor-pointer transition-colors"
                                >
                                  -1
                                </button>
                                <span className="text-[12px] font-semibold text-[var(--sabana-ink)] px-2 tabular-nums">
                                  {eq.totalStock}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onAdjustTotalAsset(eq.id, 1)}
                                  className="min-h-[28px] px-2.5 rounded-[6px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] hover:bg-[#d8eae0] dark:hover:bg-[#2d7a58]/30 text-[12px] font-medium cursor-pointer transition-colors"
                                >
                                  +1
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Alur Perawatan & Afkir (Pipeline Tanpa Duplikasi) */}
                          {onUpdateCondition && (
                            <div className="space-y-3 pt-3 border-t border-[var(--sabana-border)]">
                              <div className="space-y-1.5">
                                <div className="text-[11px] font-medium text-[var(--sabana-muted)]">
                                  Alur Kebersihan
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
                                  <button
                                    type="button"
                                    disabled={eq.stockReady === 0}
                                    onClick={() => onUpdateCondition(eq, 'markDirtyToWash')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-amber-surface)] text-[#a16207] dark:text-[#fbbf24] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    + Kotor
                                  </button>
                                  <button
                                    type="button"
                                    disabled={eq.stockDirty === 0}
                                    onClick={() => onUpdateCondition(eq, 'kotorToCuci')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Dicuci
                                  </button>
                                  <button
                                    type="button"
                                    disabled={(eq.stockWashing || 0) === 0}
                                    onClick={() => onUpdateCondition(eq, 'cuciToReady')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-primary-light)] border border-[#cde0d6] dark:border-[#2d7a58]/40 text-[#143d33] dark:text-[#5cc494] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Ready
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                <div className="text-[11px] font-medium text-[var(--sabana-muted)]">
                                  Alur Perbaikan
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-[11px] font-medium">
                                  <button
                                    type="button"
                                    disabled={eq.stockReady + eq.stockDirty === 0}
                                    onClick={() => onUpdateCondition(eq, 'markDamagedToRepair')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    + Rusak
                                  </button>
                                  <button
                                    type="button"
                                    disabled={eq.stockDamaged === 0}
                                    onClick={() => onUpdateCondition(eq, 'rusakToPerbaiki')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Servis
                                  </button>
                                  <button
                                    type="button"
                                    disabled={(eq.stockRepairing || 0) === 0}
                                    onClick={() => onUpdateCondition(eq, 'perbaikiToReady')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-primary-light)] border border-[#cde0d6] dark:border-[#2d7a58]/40 text-[#143d33] dark:text-[#5cc494] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Ready
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-medium">
                                <button
                                  type="button"
                                  disabled
                                  title="Menunggu endpoint afkir backend"
                                  className="min-h-[32px] px-2.5 rounded-[8px] bg-[var(--sabana-surface)] border border-dashed border-[var(--sabana-border)] text-[var(--sabana-muted)] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-not-allowed"
                                >
                                  <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
                                  <span>Afkir Kotor</span>
                                </button>
                                <button
                                  type="button"
                                  disabled
                                  title="Menunggu endpoint afkir backend"
                                  className="min-h-[32px] px-2.5 rounded-[8px] bg-[var(--sabana-surface)] border border-dashed border-[var(--sabana-border)] text-[var(--sabana-muted)] flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-not-allowed"
                                >
                                  <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
                                  <span>Afkir Rusak</span>
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 5: PROFIL & LOGIN                                           */}
        {/* =============================================================== */}
        {activeTab === 'profil' && (
          <div className="space-y-4">
            {currentUser ? (
              <div className="space-y-4">
                {/* Kartu Identitas Pegawai */}
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-full bg-[var(--sabana-primary-light)] border border-[#cde0d6] dark:border-[#2d7a58]/40 text-[#143d33] dark:text-[#5cc494] font-display text-[18px] font-semibold flex items-center justify-center shrink-0">
                      {currentUser.name
                        .split(' ')
                        .map((part) => part[0])
                        .filter(Boolean)
                        .slice(0, 2)
                        .join('')
                        .toUpperCase() || 'SA'}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-display text-[17px] font-semibold text-[var(--sabana-ink)] truncate">
                        {currentUser.name}
                      </h3>
                      <p className="text-[12px] text-[var(--sabana-muted)] truncate mt-0.5">
                        {currentUser.role} &middot; {currentUser.username || currentUser.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileNameDraft(currentUser.name);
                        setIsEditingProfile((prev) => !prev);
                      }}
                      className="min-h-[32px] px-3 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[12px] font-medium text-[#143d33] dark:text-[#5cc494] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[1.75]" />
                      <span>{isEditingProfile ? 'Batal' : 'Edit'}</span>
                    </button>
                  </div>

                  {profileSaveFeedback && (
                    <div className="px-3 py-2 rounded-[8px] bg-[var(--sabana-primary-light)] border border-[#cde0d6] dark:border-[#2d7a58]/40 text-[12px] font-medium text-[#143d33] dark:text-[#5cc494] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 stroke-[1.75] shrink-0" />
                      <span>{profileSaveFeedback}</span>
                    </div>
                  )}

                  {isEditingProfile && (
                    <form
                      onSubmit={handleSaveProfileName}
                      className="p-3 rounded-[12px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] space-y-3"
                    >
                      <div>
                        <label
                          htmlFor="edit-profile-name"
                          className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)] mb-1"
                        >
                          Nama tampilan
                        </label>
                        <input
                          id="edit-profile-name"
                          type="text"
                          required
                          minLength={2}
                          value={profileNameDraft}
                          onChange={(e) => setProfileNameDraft(e.target.value)}
                          placeholder="Nama pegawai"
                          className="w-full min-h-[40px] px-3 py-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] focus:border-[#143d33] focus:outline-none text-[13px] text-[var(--sabana-ink)]"
                        />
                        <p className="text-[11px] text-[var(--sabana-muted)] mt-1">
                          Tersimpan di sesi perangkat dan langsung memperbarui avatar header
                        </p>
                      </div>
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingProfile(false)}
                          className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[12px] font-medium text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                        >
                          Batal
                        </button>
                        <button
                          type="submit"
                          disabled={profileNameDraft.trim().length < 2}
                          className="min-h-[36px] px-4 py-1.5 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white text-[12px] font-medium disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          Simpan
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="pt-3 border-t border-[var(--sabana-border)] flex items-center justify-between text-[12px]">
                    <span className="text-[var(--sabana-muted)]">Outlet: <strong className="font-medium text-[var(--sabana-ink)]">Gudang Jombor Sleman</strong></span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#143d33] dark:text-[#5cc494]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#2d7a58]" />
                      <span>Aktif</span>
                    </span>
                  </div>
                </div>

                {/* Preferensi Tampilan */}
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] divide-y divide-[var(--sabana-border)] overflow-hidden text-[13px]">
                  <div className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 font-medium text-[var(--sabana-ink)]">
                      <Moon className="w-4 h-4 stroke-[1.75] text-[#143d33] dark:text-[#5cc494]" />
                      <span>Tema Tampilan</span>
                    </div>
                    <div
                      role="group"
                      aria-label="Pilih tema tampilan"
                      className="inline-flex items-center p-0.5 rounded-[8px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]"
                    >
                      {([
                        { id: 'light' as const, label: 'Terang' },
                        { id: 'dark' as const, label: 'Gelap' },
                        { id: 'system' as const, label: 'Sistem' },
                      ]).map((opt) => {
                        const active = themePreference === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setThemePreference(opt.id)}
                            aria-pressed={active}
                            className={`px-2.5 py-1 rounded-[6px] text-[11px] font-medium transition-colors cursor-pointer ${
                              active
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {onSwitchToDesktop && (
                    <button
                      type="button"
                      onClick={onSwitchToDesktop}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-[var(--sabana-bg)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium text-[var(--sabana-ink)]">
                        <Monitor className="w-4 h-4 stroke-[1.75] text-[#143d33] dark:text-[#5cc494]" />
                        <span>Tampilan Desktop</span>
                      </div>
                      <ChevronRight className="w-4 h-4 stroke-[1.75] text-[var(--sabana-muted)]" />
                    </button>
                  )}
                </div>

                {/* Aksi Keluar (Terpisah dari menu preferensi) */}
                {onLogout && (
                  <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] overflow-hidden text-[13px]">
                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-[var(--sabana-crimson-surface)] text-[#b91c1c] dark:text-[#f87171] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium">
                        <LogOut className="w-4 h-4 stroke-[1.75]" />
                        <span>Keluar dari Akun</span>
                      </div>
                      <ChevronRight className="w-4 h-4 stroke-[1.75] opacity-60" />
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-5 space-y-4">
                <div>
                  <h3 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[var(--sabana-ink)]">
                    Masuk ke Sabana
                  </h3>
                  <p className="text-[13px] text-[var(--sabana-muted)] mt-1">
                    Kelola transaksi rental alat outdoor dengan cepat dan terstruktur
                  </p>
                </div>

                {loginSuccessToast && (
                  <div className="bg-[var(--sabana-primary-light)] border border-[#cde0d6] dark:border-[#2d7a58]/40 text-[#143d33] dark:text-[#5cc494] text-[12px] font-medium p-3 rounded-[10px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 stroke-[1.75] shrink-0" />
                    <span>Berhasil masuk ke akun admin</span>
                  </div>
                )}

                <form onSubmit={handleMobileLogin} className="space-y-4">
                  <div>
                    <label
                      htmlFor="mobile-username"
                      className="block text-[12px] font-medium text-[var(--sabana-ink-secondary)] mb-1.5"
                    >
                      Username
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 stroke-[1.75] absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sabana-muted)]" />
                      <input
                        id="mobile-username"
                        type="text"
                        required
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        placeholder="Username pegawai"
                        className="w-full min-h-[44px] text-[14px] pl-10 pr-3.5 py-2.5 bg-[var(--sabana-bg)] border border-[var(--sabana-border)] rounded-[10px] focus:bg-[var(--sabana-surface)] focus:outline-none focus:border-[#143d33] transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="mobile-password"
                      className="block text-[12px] font-medium text-[var(--sabana-ink-secondary)] mb-1.5"
                    >
                      Kata Sandi
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 stroke-[1.75] absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sabana-muted)]" />
                      <input
                        id="mobile-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Kata sandi"
                        className="w-full min-h-[44px] text-[14px] pl-10 pr-10 py-2.5 bg-[var(--sabana-bg)] border border-[var(--sabana-border)] rounded-[10px] focus:bg-[var(--sabana-surface)] focus:outline-none focus:border-[#143d33] transition-colors"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4 stroke-[1.75]" /> : <Eye className="w-4 h-4 stroke-[1.75]" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[13px]">
                    <label className="flex items-center gap-2 cursor-pointer text-[var(--sabana-muted)]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded-[4px] border-[var(--sabana-border)] accent-[#143d33]"
                      />
                      <span>Ingat saya</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onSwitchToLogin?.()}
                      className="font-medium text-[#143d33] dark:text-[#5cc494] hover:underline cursor-pointer"
                    >
                      Lupa sandi?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full min-h-[44px] bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white text-[14px] font-medium py-2.5 rounded-[10px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{isLoggingIn ? 'Memproses...' : 'Masuk'}</span>
                    {!isLoggingIn && <ArrowRight className="w-4 h-4 stroke-[1.75]" />}
                  </button>
                </form>
              </div>
            )}

            {/* Footer Copyright */}
            <footer className="pt-2 pb-4 text-center space-y-0.5">
              <div className="text-[11px] font-medium text-[var(--sabana-muted)]">
                Sabana Adventure &middot; Penyewaan Alat Outdoor Yogyakarta
              </div>
              <div className="text-[11px] text-[var(--sabana-muted)]/80 tabular-nums">
                &copy; 2026 Capstone Project Team A26-CS204
              </div>
            </footer>
          </div>
        )}
          </>
        )}
      </main>

      {/* ================================================================= */}
      {/* 3. BOTTOM NAVIGATION BAR WITH CENTER CIRCULAR FAB (+)             */}
      {/* ================================================================= */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="fixed bottom-3 left-3 right-3 z-40 h-[62px] rounded-full glass3d"
      >
        <div className="grid grid-cols-5 h-full px-1 max-w-[520px] mx-auto items-center">
          {[
            { id: 'beranda' as const, label: 'Beranda', icon: Tent },
            { id: 'pesanan' as const, label: 'Pesanan', icon: Package, badge: pendingCount },
          ].map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id && !isQuickOrderOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setIsQuickOrderOpen(false);
                  setActiveTab(id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center h-[50px] mx-0.5 rounded-full transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-black/[0.07] dark:bg-white/[0.12] text-[#143d33] dark:text-[#5cc494] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_8px_rgba(0,0,0,0.22)]'
                    : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.6]'}`} />
                  {badge && badge > 0 ? (
                    <span className="absolute -top-1 -right-2 w-4 h-4 bg-[#143d33] dark:bg-[#2d7a58] text-white text-[11px] font-semibold rounded-full flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] mt-0.5 tracking-[0.1px] whitespace-nowrap">{label}</span>
              </button>
            );
          })}

          {/* Center Circular FAB (+) */}
          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => openQuickOrder('ai-extract')}
              aria-label="Tambah Pesanan"
              title="Tambah Pesanan"
              className="w-12 h-12 -mt-5 rounded-full bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white border-4 border-[var(--sabana-bg)] shadow-sm dark:shadow-none flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.2] text-white" />
            </button>
          </div>

          {[
            { id: 'stok' as const, label: 'Stok', icon: Layers },
            { id: 'profil' as const, label: 'Profil', icon: User },
          ].map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id && !isQuickOrderOpen;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setIsQuickOrderOpen(false);
                  setActiveTab(id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center h-[50px] mx-0.5 rounded-full transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-black/[0.07] dark:bg-white/[0.12] text-[#143d33] dark:text-[#5cc494] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.75)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_8px_rgba(0,0,0,0.22)]'
                    : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.6]'}`} />
                </div>
                <span className="text-[11px] mt-0.5 tracking-[0.1px] whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* 5. CEK RESI CEPAT BOTTOM SHEET                                    */}
      {/* ================================================================= */}
      {isReceiptCheckOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cek Resi Pesanan Mobile"
          onClick={() => setIsReceiptCheckOpen(false)}
          className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-black/35"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85vh] bg-[var(--sabana-surface)] rounded-t-[24px] border-t border-[var(--sabana-border)] flex flex-col overflow-hidden"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-[#e5e5e0]" />
            </div>

            <div className="px-5 py-3 border-b border-[var(--sabana-border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] flex items-center justify-center shrink-0">
                  <ReceiptText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[16px] font-semibold text-[var(--sabana-ink)] truncate">
                    Cek Resi Pesanan
                  </h3>
                  <p className="text-[11px] text-[var(--sabana-muted)] truncate">
                    Lacak cepat kode resi, nama penyewa, atau no. WA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReceiptCheckOpen(false)}
                aria-label="Tutup cek resi"
                className="w-8 h-8 rounded-full bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3 pb-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sabana-muted)] pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  aria-label="Masukkan kode resi atau nama penyewa"
                  value={receiptCheckQuery}
                  onChange={(e) => setReceiptCheckQuery(e.target.value)}
                  placeholder="Contoh: SBN-2026... atau nama penyewa"
                  className="w-full min-h-[42px] bg-[var(--sabana-surface-muted)] border border-transparent focus:bg-[var(--sabana-surface)] focus:border-[#143d33]/35 rounded-full pl-10 pr-9 py-2 text-[13px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] focus:outline-none"
                />
                {receiptCheckQuery && (
                  <button
                    type="button"
                    aria-label="Hapus kata kunci resi"
                    onClick={() => setReceiptCheckQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5">
              {receiptCheckResults.length === 0 ? (
                <div className="bg-[var(--sabana-bg)] border border-[var(--sabana-border)] rounded-[16px] p-5 text-center text-[12px] text-[var(--sabana-muted)]">
                  Resi atau nama penyewa tidak ditemukan.
                </div>
              ) : (
                receiptCheckResults.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-[var(--sabana-bg)] border border-[var(--sabana-border)] rounded-[16px] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="sabana-tag">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#143d33]" />
                          <span>{ord.receiptCode}</span>
                        </span>
                        <h4 className="font-display text-[14px] font-semibold text-[var(--sabana-ink)] truncate mt-1">
                          {ord.customerName}
                        </h4>
                        <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                          Ambil {ord.pickupDate} &middot; Kembali {ord.returnDate}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[var(--sabana-primary-light)] text-[#143d33] dark:text-[#5cc494] text-[11px] font-semibold shrink-0">
                        {ord.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-[var(--sabana-ink-secondary)] truncate">
                      {ord.items.map((it) => `${it.qty}x ${it.name}`).join(', ')}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-[var(--sabana-border)]">
                      <span className="text-[13px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                        {formatRupiah(ord.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderSearchQuery(ord.receiptCode);
                          setOrderFilter('Semua');
                          setActiveTab('pesanan');
                          setIsReceiptCheckOpen(false);
                        }}
                        className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#143d33] hover:bg-[#0f3129] dark:bg-[#236b52] dark:hover:bg-[#2d7a58] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>Kelola Pesanan</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
