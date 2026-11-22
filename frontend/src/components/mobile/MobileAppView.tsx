import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Download,
} from 'lucide-react';
import {
  isIosSafariUserAgent,
  isStandaloneDisplayMode,
  subscribeInstallPrompt,
  triggerInstallPrompt,
} from '../../utils/pwa';
import { updateSessionUserName } from '../../utils/authSession';
import {
  stepOrderedTab,
  useHorizontalSwipe,
} from '../../utils/swipeNavigation';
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
import { HERO_SLIDES } from '../../utils/heroSlides';
import {
  MobileQuickOrderSheet,
  type MobileSampleChatOption,
} from './MobileQuickOrderSheet';
import { StockDistributionPieChart } from '../dashboard/StockDistributionPieChart';
import { RevenueInsightBarChart } from '../dashboard/RevenueInsightBarChart';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { Button } from '../ui/button';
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
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setHeroSlideIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const MOBILE_PRIMARY_TABS = ['beranda', 'pesanan', 'stok', 'profil'] as const;
  const BERANDA_SUB_TABS = ['all', 'master', 'insight', 'rekap'] as const;
  const STOK_CATEGORIES = [
    null,
    'Tenda',
    'Alat Tidur',
    'Carrier & Tas',
    'Sepatu & Pakaian',
    'Masak & Makan',
    'Penerangan',
    'Shelter & Camp',
    'Furnitur & Aksesori',
  ] as const;

  const handleSwipeNextTab = () => {
    if (activeTab === 'beranda') {
      const nextSub = stepOrderedTab(BERANDA_SUB_TABS, berandaTab, 'next');
      if (nextSub) {
        setBerandaTab(nextSub);
        return;
      }
    }
    if (activeTab === 'stok') {
      const nextCat = stepOrderedTab(STOK_CATEGORIES, selectedCategory, 'next');
      if (nextCat !== null) {
        setSelectedCategory(nextCat);
        return;
      }
    }
    const nextMain = stepOrderedTab(MOBILE_PRIMARY_TABS, activeTab, 'next');
    if (nextMain) {
      setActiveTab(nextMain);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwipePrevTab = () => {
    if (activeTab === 'beranda') {
      const prevSub = stepOrderedTab(BERANDA_SUB_TABS, berandaTab, 'prev');
      if (prevSub) {
        setBerandaTab(prevSub);
        return;
      }
    }
    if (activeTab === 'stok') {
      const currentIdx = STOK_CATEGORIES.indexOf(
        selectedCategory as (typeof STOK_CATEGORIES)[number]
      );
      if (currentIdx > 0) {
        setSelectedCategory(STOK_CATEGORIES[currentIdx - 1]);
        return;
      }
    }
    const prevMain = stepOrderedTab(MOBILE_PRIMARY_TABS, activeTab, 'prev');
    if (prevMain) {
      setActiveTab(prevMain);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const stockCategoryTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    if (activeTab !== 'stok') return;
    const key = selectedCategory || 'all';
    const el = stockCategoryTabRefs.current[key];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTab, selectedCategory]);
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

  const mainSwipeHandlers = useHorizontalSwipe({
    onSwipeNext: handleSwipeNextTab,
    onSwipePrev: handleSwipePrevTab,
    enabled: !isQuickOrderOpen && !isReceiptCheckOpen,
  });

  // Mobile Profile Login State (when logged out)
  const [loginUsername, setLoginUsername] = useState(
    currentUser?.username || currentUser?.email || 'admin1'
  );
  const [loginPassword, setLoginPassword] = useState('sabana2026!');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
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

  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const isStandalonePwa = useMemo(() => isStandaloneDisplayMode(), []);
  const isIosSafari = useMemo(
    () => (typeof navigator !== 'undefined' ? isIosSafariUserAgent(navigator.userAgent) : false),
    []
  );

  useEffect(() => subscribeInstallPrompt(setCanInstallPwa), []);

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
        className={`pt-[env(safe-area-inset-top)] min-h-[calc(56px+env(safe-area-inset-top))] px-4 flex items-center justify-between gap-2 ${isBerandaHero
          ? 'fixed top-0 left-0 right-0 z-20 bg-transparent border-transparent'
          : 'sticky top-0 z-30 bg-[var(--sabana-bg)]/85 backdrop-blur-xl border-b border-[var(--sabana-border)]'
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
                  className={`font-sabana-brand text-[16px] font-normal whitespace-nowrap ${isBerandaHero ? 'text-[#F5F6F2]' : 'text-[var(--sabana-ink)]'
                    }`}
                >
                  SABANA
                </span>
                <span
                  className={`font-sabana-subtitle text-[15px] font-bold whitespace-nowrap ${isBerandaHero ? 'text-[#C7CBB8]' : 'text-[var(--sabana-muted)]'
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
                    ? 'bg-[var(--sabana-surface)]/85 backdrop-blur-md border border-[var(--sabana-border)] text-[var(--sabana-ink)] shadow-sm'
                    : 'bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)]'
                    }`}
                >
                  {(currentUser.name || currentUser.username || 'A')
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() || '')
                    .join('') || 'A'}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--sabana-growth)] border-2 border-[var(--sabana-bg)]" />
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
                    ? 'bg-[var(--sabana-surface)]/85 backdrop-blur-md border border-[var(--sabana-border)] text-[var(--sabana-ink)]'
                    : 'bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)]'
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
                    ? 'bg-[var(--sabana-surface)]/85 backdrop-blur-md border border-[var(--sabana-border)] text-[var(--sabana-ink)]'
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
              <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[11px] font-medium text-[var(--sabana-muted)] tabular-nums shrink-0">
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
                  className="group relative w-9 h-9 rounded-[10px] glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4 stroke-[1.75]" />
                  <span className="pointer-events-none absolute right-0 top-full mt-2 z-50 whitespace-nowrap rounded-[8px] bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--sabana-ink)] opacity-0 shadow-sm transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                    Tambah Alat
                  </span>
                </button>
              )}
            </div>
          </>
        )}
      </header>

      {/* Mobile Floating Alert Toast Notification */}
      {toast && (
        <div className="fixed top-[calc(58px+env(safe-area-inset-top))] left-4 right-4 z-50 md:hidden pointer-events-none">
          <Alert
            role="status"
            variant={
              toast.type === 'error'
                ? 'destructive'
                : toast.type === 'success'
                ? 'success'
                : 'default'
            }
            className="shadow-lg backdrop-blur-md"
          >
            {toast.type === 'loading' && <Loader2 className="animate-spin" />}
            {toast.type === 'success' && <CheckCircle2 />}
            {toast.type === 'error' && <XCircle />}
            <AlertTitle className="text-xs">
              {toast.type === 'loading'
                ? 'Memproses'
                : toast.type === 'success'
                ? 'Berhasil'
                : 'Terjadi Kendala'}
            </AlertTitle>
            <AlertDescription>{toast.message}</AlertDescription>
          </Alert>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. MAIN WORKSPACE CONTENT                                         */}
      {/* ================================================================= */}
      <main
        {...mainSwipeHandlers}
        className={`flex-1 pb-[calc(5.25rem+env(safe-area-inset-bottom))] px-4 space-y-4 ${isBerandaHero ? 'pt-0' : 'pt-3.5'}`}
      >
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

          const stokDisewa = overview.totalPrepared + overview.totalInUse;
          const stokRusak = overview.totalDamaged + overview.totalRepairing;

          const recapCount = dailyRecap.totalPreparedOrders + dailyRecap.terlambat.length;

          return (
            <div className="-mx-4">
              {/* Full-bleed Sticky Hero Auto-Slide Banner (diam di atas saat discroll, tertutupi sheet) */}
              <div className="sticky top-0 z-10 h-[calc(220px+env(safe-area-inset-top))] w-full bg-[#080D0A] overflow-hidden">
                {HERO_SLIDES.map((slide, idx) => (
                  <img
                    key={slide.id}
                    src={slide.src}
                    alt={slide.alt}
                    aria-hidden={idx !== heroSlideIndex}
                    className={`absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-700 saturate-[0.62] contrast-[0.85] brightness-[0.84] ${
                      idx === heroSlideIndex ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
                <div className="absolute inset-0 bg-[#0B120E]/20" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/25 to-[#080D0A]/88" />
                <div className="relative z-10 h-full flex items-end justify-between gap-3 px-5 pb-12">
                  <div className="min-w-0">
                    <span className="inline-block text-[10px] font-semibold tracking-wider uppercase text-[#C7CBB8] mb-1">
                      {HERO_SLIDES[heroSlideIndex].eyebrow}
                    </span>
                    <h1 className="font-display text-[22px] leading-[1.16] font-medium tracking-[-0.02em] text-[#F5F6F2] max-w-[245px]">
                      {HERO_SLIDES[heroSlideIndex].headline}
                    </h1>
                  </div>
                  <div className="flex items-center gap-1.5 pb-1 shrink-0" role="tablist" aria-label="Slide Hero Beranda">
                    {HERO_SLIDES.map((slide, idx) => (
                      <button
                        key={slide.id}
                        type="button"
                        aria-label={`Tampilkan slide ${idx + 1}: ${slide.eyebrow}`}
                        aria-selected={idx === heroSlideIndex}
                        onClick={() => setHeroSlideIndex(idx)}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === heroSlideIndex
                            ? 'w-4 bg-[#C7CBB8]'
                            : 'w-1.5 bg-white/40 hover:bg-white/70'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Overlapping Rounded Sheet (menutupi Header & Hero saat scroll ke bawah) */}
              <div className="relative z-30 -mt-5 rounded-t-[24px] bg-[var(--sabana-bg)] px-4 space-y-4 shadow-[0_-8px_24px_rgba(0,0,0,0.28)]">
                {/* Sticky Horizontal Tab Bar (Overview | Master Produk | Insight | Rekap Harian) */}
                <div
                  role="tablist"
                  aria-label="Sub-menu Beranda"
                  className="sticky top-0 z-30 -mx-4 px-4 pt-4 bg-[var(--sabana-bg)]/90 backdrop-blur-xl rounded-t-[24px] flex items-center gap-5 overflow-x-auto border-b border-[var(--sabana-border)] scrollbar-none"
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
                          ? 'border-[var(--sabana-growth)] text-[var(--sabana-ink)] font-semibold'
                          : 'border-transparent text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] font-medium'
                          }`}
                      >
                        <span>{tab.label}</span>
                        {'count' in tab && (tab.count ?? 0) > 0 && (
                          <span className="px-1.5 py-0.5 rounded-[6px] text-[11px] font-semibold tabular-nums leading-none bg-[var(--sabana-primary-light)] text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                            {tab.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* TAB OVERVIEW: COMPACT BENTO COMMAND CENTER (Master + Insight + Rekap langsung terlihat) */}
                {berandaTab === 'all' && (() => {
                  const totalAssetSafe = Math.max(1, overview.totalAsset);
                  const pctReady = Math.round((overview.totalReady / totalAssetSafe) * 100);
                  const pctInUse = Math.round((stokDisewa / totalAssetSafe) * 100);
                  const pctMaint = Math.max(0, 100 - pctReady - pctInUse);
                  const maintenanceCount = overview.totalDirty + overview.totalWashing + stokRusak;

                  const totalRecapCount = Math.max(
                    1,
                    dailyRecap.disiapkan.length +
                      dailyRecap.ambil.length +
                      dailyRecap.kembali.length +
                      dailyRecap.terlambat.length
                  );
                  const maxTrendVal = Math.max(1, ...trendEntries.map(([, val]) => val));
                  const urgentRecapOrders = [
                    ...dailyRecap.terlambat.map((o) => ({ order: o, urgent: true })),
                    ...dailyRecap.disiapkan.map((o) => ({ order: o, urgent: false })),
                  ].slice(0, 2);

                  return (
                    <div className="space-y-3">
                      {/* 1. MASTER STOK COMPACT BAR (Beda dengan Pie Chart di tab Master Produk) */}
                      <div className="rounded-[16px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 h-7 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center justify-center shrink-0">
                              <Layers className="w-3.5 h-3.5 stroke-[1.8]" />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[11px] font-medium text-[var(--sabana-muted)] leading-none">
                                Master Stok Alat
                              </div>
                              <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                                <span className="font-display text-[19px] font-semibold text-[var(--sabana-ink)] leading-none">
                                  {overview.availabilityRate}%
                                </span>
                                <span className="text-[11px] text-[var(--sabana-ink-secondary)] truncate">
                                  siap ({overview.totalReady}/{overview.totalAsset} unit)
                                </span>
                              </div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setBerandaTab('master')}
                            className="px-2.5 py-1 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[11px] font-semibold text-[var(--sabana-ink)] inline-flex items-center gap-0.5 shrink-0 cursor-pointer transition-colors"
                          >
                            <span>Master</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Segmented Proportional Bar */}
                        <div className="h-2 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden flex gap-0.5">
                          {pctReady > 0 && (
                            <div
                              className="bg-[var(--sabana-growth)] h-full rounded-full transition-all"
                              style={{ width: `${pctReady}%` }}
                            />
                          )}
                          {pctInUse > 0 && (
                            <div
                              className="bg-[var(--sabana-primary)] h-full rounded-full transition-all"
                              style={{ width: `${pctInUse}%` }}
                            />
                          )}
                          {pctMaint > 0 && (
                            <div
                              className="bg-[var(--sabana-amber)] h-full rounded-full transition-all"
                              style={{ width: `${pctMaint}%` }}
                            />
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums">
                          <div className="px-2 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] flex items-center justify-between">
                            <span className="text-[var(--sabana-muted)] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                              Siap
                            </span>
                            <span className="font-semibold text-[var(--sabana-ink)]">{overview.totalReady}</span>
                          </div>
                          <div className="px-2 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] flex items-center justify-between">
                            <span className="text-[var(--sabana-muted)] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-primary)]" />
                              Sewa
                            </span>
                            <span className="font-semibold text-[var(--sabana-ink)]">{stokDisewa}</span>
                          </div>
                          <div className="px-2 py-1 rounded-[8px] bg-[var(--sabana-surface-muted)] flex items-center justify-between">
                            <span className="text-[var(--sabana-muted)] flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-amber)]" />
                              Rawat
                            </span>
                            <span className="font-semibold text-[var(--sabana-amber)]">{maintenanceCount}</span>
                          </div>
                        </div>
                      </div>

                      {/* 2. BENTO 2-KOLOM: INSIGHT + REKAP HARIAN (Langsung terlihat di layar awal) */}
                      <div className="grid grid-cols-2 gap-2.5">
                        {/* Bento A: Business Insight */}
                        <button
                          type="button"
                          onClick={() => setBerandaTab('insight')}
                          className="text-left rounded-[16px] bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border)] p-3.5 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center gap-1">
                              <TrendingUp className="w-3.5 h-3.5 shrink-0" />
                              <span>Insight</span>
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-[var(--sabana-muted)] shrink-0" />
                          </div>

                          <div className="min-w-0">
                            <div className="font-display text-[16px] font-semibold text-[var(--sabana-ink)] tabular-nums truncate">
                              {formatRupiah(overview.totalActiveRevenue)}
                            </div>
                            <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums truncate mt-0.5">
                              Lunas {formatRupiah(overview.recordedRevenue)}
                            </div>
                          </div>

                          {/* Micro Sparkline 7 Hari */}
                          <div className="w-full h-7 flex items-end gap-1 pt-1" aria-hidden="true">
                            {trendEntries.length === 0 ? (
                              <div className="w-full h-1.5 rounded-full bg-[var(--sabana-surface-muted)] my-auto" />
                            ) : (
                              trendEntries.map(([dateKey, val], idx) => {
                                const hPct = Math.max(20, Math.round((val / maxTrendVal) * 100));
                                const isLast = idx === trendEntries.length - 1;
                                return (
                                  <div
                                    key={dateKey}
                                    className={`flex-1 min-w-[4px] rounded-t-[3px] ${
                                      isLast ? 'bg-[var(--sabana-growth)]' : 'bg-[var(--sabana-ink-secondary)]/45'
                                    }`}
                                    style={{ height: `${hPct}%` }}
                                  />
                                );
                              })
                            )}
                          </div>

                          <div className="text-[10px] text-[var(--sabana-ink-secondary)] truncate border-t border-[var(--sabana-border)] pt-1.5">
                            Top: <strong className="font-semibold text-[var(--sabana-ink)]">{topEquipment ? topEquipment.category : 'Tenda'}</strong>
                          </div>
                        </button>

                        {/* Bento B: Rekap Harian */}
                        <button
                          type="button"
                          onClick={() => setBerandaTab('rekap')}
                          className="text-left rounded-[16px] bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border)] p-3.5 flex flex-col justify-between gap-2.5 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-semibold text-[var(--sabana-ink-secondary)] flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 text-[var(--sabana-growth)] shrink-0" />
                              <span>Rekap</span>
                            </span>
                            {dailyRecap.terlambat.length > 0 ? (
                              <span className="px-1.5 py-0.5 rounded-full glass-crimson-tint text-[9px] font-semibold text-[var(--sabana-crimson)] tabular-nums">
                                {dailyRecap.terlambat.length} telat
                              </span>
                            ) : (
                              <ChevronRight className="w-3.5 h-3.5 text-[var(--sabana-muted)] shrink-0" />
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-1.5 tabular-nums">
                            <div className="p-1.5 rounded-[8px] bg-[var(--sabana-surface-muted)]">
                              <div className="text-[10px] text-[var(--sabana-muted)] leading-none">Siap/Ambil</div>
                              <div className="font-display text-[15px] font-semibold text-[var(--sabana-ink)] mt-1 leading-none">
                                {dailyRecap.totalPreparedOrders}
                              </div>
                            </div>
                            <div className="p-1.5 rounded-[8px] glass-emerald-tint">
                              <div className="text-[10px] text-[var(--sabana-growth)] dark:text-[#C7CBB8] leading-none">Di Luar</div>
                              <div className="font-display text-[15px] font-semibold text-[var(--sabana-ink)] mt-1 leading-none">
                                {dailyRecap.totalUnitsOut}
                              </div>
                            </div>
                          </div>

                          {/* Mini Progress Jadwal */}
                          <div className="space-y-1">
                            <div className="h-1.5 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden flex">
                              <div
                                className="bg-[var(--sabana-growth)] h-full"
                                style={{ width: `${Math.round((dailyRecap.disiapkan.length / totalRecapCount) * 100)}%` }}
                              />
                              <div
                                className="bg-[var(--sabana-primary)] h-full"
                                style={{ width: `${Math.round((dailyRecap.ambil.length / totalRecapCount) * 100)}%` }}
                              />
                              <div
                                className="bg-[var(--sabana-muted)] h-full"
                                style={{ width: `${Math.round((dailyRecap.kembali.length / totalRecapCount) * 100)}%` }}
                              />
                              <div
                                className="bg-[var(--sabana-crimson)] h-full"
                                style={{ width: `${Math.round((dailyRecap.terlambat.length / totalRecapCount) * 100)}%` }}
                              />
                            </div>
                            <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums truncate">
                              {selectedRecapDate} &middot; {dailyRecap.kembali.length} retur
                            </div>
                          </div>
                        </button>
                      </div>

                      {/* 3. ANTREAN AKTIF HARI INI (Direct Jump ke Pesanan / Rekap) */}
                      <div className="rounded-[16px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-semibold text-[var(--sabana-ink)]">
                            Antrean Operasional ({dailyRecap.disiapkan.length + dailyRecap.terlambat.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveTab('pesanan')}
                            className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer"
                          >
                            Semua Pesanan &rarr;
                          </button>
                        </div>

                        {urgentRecapOrders.length === 0 ? (
                          <div className="py-2 px-3 rounded-[10px] bg-[var(--sabana-surface-muted)] text-[11px] text-[var(--sabana-muted)] flex items-center justify-between">
                            <span>Semua jadwal hari ini terkendali.</span>
                            <button
                              type="button"
                              onClick={() => openQuickOrder('ai-extract')}
                              className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold cursor-pointer"
                            >
                              + Pesanan
                            </button>
                          </div>
                        ) : (
                          <div className="divide-y divide-[var(--sabana-border)]">
                            {urgentRecapOrders.map(({ order, urgent }) => (
                              <button
                                key={order.id}
                                type="button"
                                onClick={() => {
                                  setOrderSearchQuery(order.receiptCode);
                                  setOrderFilter('Semua');
                                  setActiveTab('pesanan');
                                }}
                                className="w-full py-2 first:pt-1 last:pb-0.5 flex items-center justify-between gap-2 text-left cursor-pointer hover:opacity-85 transition-opacity"
                              >
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[10px] font-mono font-semibold text-[var(--sabana-ink-secondary)]">
                                      {order.receiptCode}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded-[5px] text-[9px] font-semibold ${
                                        urgent
                                          ? 'glass-crimson-tint text-[var(--sabana-crimson)]'
                                          : 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                                      }`}
                                    >
                                      {urgent ? 'Terlambat' : order.status}
                                    </span>
                                  </div>
                                  <div className="text-[12px] font-medium text-[var(--sabana-ink)] truncate mt-0.5">
                                    {order.customerName} &middot; {order.items.length} item
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div className="text-[11px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                                    {formatRupiah(order.totalAmount)}
                                  </div>
                                  <div className="text-[10px] text-[var(--sabana-muted)] tabular-nums">
                                    {order.pickupDate}
                                  </div>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* 1. BUSINESS INSIGHT (Detail) */}
                {berandaTab === 'insight' && (
                  <section className="space-y-3">
                    <RevenueInsightBarChart
                      trendEntries={trendEntries}
                      totalActiveRevenue={overview.totalActiveRevenue}
                      recordedRevenue={overview.recordedRevenue}
                      activeOrderCount={overview.activeOrderCount}
                      topCategoryLabel={topEquipment ? `${topEquipment.category} · ${topEquipment.name}` : 'Tenda & Carrier'}
                      compact
                    />

                    <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2.5 rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] min-w-0">
                        <div className="text-[var(--sabana-muted)]">Forecasting Sewa</div>
                        <div className="font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] truncate mt-0.5">
                          {topEquipment ? topEquipment.category : 'Tenda & Carrier'}
                        </div>
                        <div className="text-[var(--sabana-muted)] truncate">
                          {topEquipment ? topEquipment.name : 'Menunggu data'}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] min-w-0">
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
                  <section className="space-y-3">
                    <StockDistributionPieChart
                      ready={overview.totalReady}
                      inUse={stokDisewa}
                      dirty={overview.totalDirty}
                      washing={overview.totalWashing}
                      damaged={stokRusak}
                      totalAsset={overview.totalAsset}
                      availabilityRate={overview.availabilityRate}
                      compact
                      onDetailClick={() => {
                        setSelectedCategory(null);
                        setActiveTab('stok');
                      }}
                    />

                    <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums pt-0.5">
                      <div className="py-1.5 px-1 rounded-[10px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold">
                        Ready {overview.totalReady}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] glass-amber-tint text-[var(--sabana-amber)] font-medium">
                        Kotor {overview.totalDirty}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] font-medium">
                        Dicuci {overview.totalWashing}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] glass-crimson-tint text-[var(--sabana-crimson)] font-medium">
                        Rusak {stokRusak}
                      </div>
                    </div>

                    {/* Daftar Ringkas Stok Alat di Master Produk Detail */}
                    <div className="divide-y divide-[var(--sabana-border)] pt-1">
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
                                ? 'glass-amber-tint text-[var(--sabana-amber)]'
                                : 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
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
                        <Calendar className="w-3.5 h-3.5 text-[var(--sabana-growth)] dark:text-[#C7CBB8] shrink-0" />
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
                      <div className="glass-emerald-tint rounded-[12px] p-3">
                        <div className="text-[11px] text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-medium">Unit di Luar</div>
                        <div className="font-display text-[20px] font-semibold text-[var(--sabana-ink)] mt-0.5">
                          {dailyRecap.totalUnitsOut}
                        </div>
                        <div className="text-[11px] text-[var(--sabana-growth)] dark:text-[#C7CBB8]">Sedang Sewa</div>
                      </div>
                      <div className="glass-amber-tint rounded-[12px] p-3">
                        <div className="text-[11px] text-[var(--sabana-amber)] font-medium">Cuci/Servis</div>
                        <div className="font-display text-[20px] font-semibold text-[var(--sabana-amber)] mt-0.5">
                          {dailyRecap.totalMaintenanceUnits}
                        </div>
                        <div className="text-[11px] text-[var(--sabana-amber)]">Unit Alat</div>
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
                                ? 'bg-[#B91C1C] text-[#F5F6F2] font-semibold'
                                : 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] font-semibold'
                              : isLate && dailyRecap.terlambat.length > 0
                                ? 'glass-crimson-tint text-[var(--sabana-crimson)] hover:brightness-110'
                                : 'bg-[var(--sabana-surface)] text-[var(--sabana-ink-secondary)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-muted)]'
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
                                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                                  <span>{ord.receiptCode}</span>
                                </span>
                                <h4 className="font-display text-[15px] font-semibold text-[var(--sabana-ink)] truncate mt-1">
                                  {ord.customerName}
                                </h4>
                                <div className="text-[12px] text-[var(--sabana-muted)] tabular-nums">
                                  {ord.customerPhone} &middot; Jaminan {ord.guaranteeType}
                                </div>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] shrink-0">
                                {ord.status}
                              </span>
                            </div>

                            {/* Checklist Barang Gudang */}
                            <div className="p-3 rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] space-y-1.5">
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
                                    <span className="text-[11px] font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] shrink-0 tabular-nums">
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
                                className="min-h-[38px] px-4 py-1.5 rounded-full bg-transparent hover:bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] text-[12px] font-medium flex items-center gap-1 cursor-pointer transition-colors"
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
                        <AlertTriangle className="w-4 h-4 text-[var(--sabana-amber)]" />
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
                className="w-full min-h-[44px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:border-[var(--sabana-primary-hover)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-[13px] pl-11 pr-10 py-2.5 rounded-full focus:outline-none transition-colors"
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
                        ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)]'
                        : 'bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)]'
                        }`}
                    >
                      Semua ({orders.length})
                    </button>

                    <button
                      type="button"
                      onClick={() => setOrderFilter(orderFilter === 'Batal' ? 'Semua' : 'Batal')}
                      className={`min-h-[32px] px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer tabular-nums ${orderFilter === 'Batal'
                        ? 'bg-[#B91C1C] text-[#F5F6F2]'
                        : 'glass-crimson-tint text-[var(--sabana-crimson)] hover:brightness-110'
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
                                ? 'bg-[var(--sabana-primary)] border-[var(--sabana-primary)] text-[var(--sabana-on-primary)] font-semibold'
                                : 'bg-[var(--sabana-surface-muted)] border-[var(--sabana-border)] text-[var(--sabana-muted)] group-hover:border-[var(--sabana-primary-hover)]'
                                }`}
                            >
                              {isActive ? (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              ) : (
                                <span className="tabular-nums">{idx + 1}</span>
                              )}
                            </div>
                            <span
                              className={`text-[11px] leading-tight ${isActive ? 'font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]' : 'text-[var(--sabana-ink-secondary)]'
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
                              className={`flex-1 h-[2px] mb-7 rounded-full transition-colors ${selectedStepIdx > idx ? 'bg-[var(--sabana-primary)]' : 'bg-[var(--sabana-border)]'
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
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[12px] text-[var(--sabana-ink-secondary)]">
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
                  className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold shrink-0 cursor-pointer hover:underline"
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
                      className="min-h-[36px] px-4 py-1.5 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] text-[12px] font-semibold cursor-pointer transition-colors"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              ) : (
                filteredOrders.map((ord) => {
                  const statusColorMap: Record<OrderStatus, string> = {
                    Diajukan: 'glass-amber-tint text-[var(--sabana-amber)]',
                    Disiapkan: 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]',
                    Diambil: 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]',
                    Dikembalikan: 'bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]',
                    Batal: 'glass-crimson-tint text-[var(--sabana-crimson)]',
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
                              <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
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

                      <div className="bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[12px] p-3 text-[12px] space-y-1.5">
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
                              className={`font-medium ${ord.paymentRecorded ? 'text-[var(--sabana-growth)]' : 'text-[var(--sabana-amber)]'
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
                              className="w-full flex items-center justify-between text-[11px] font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] cursor-pointer py-0.5"
                            >
                              <span>Riwayat Status ({ord.statusHistory.length})</span>
                              <ChevronDown
                                className={`w-3.5 h-3.5 transition-transform ${
                                  expandedOrderHistoryId === ord.id ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                            {expandedOrderHistoryId === ord.id && (
                              <div className="mt-2 space-y-2 pl-2 border-l border-[var(--sabana-border-strong)]">
                                {ord.statusHistory.map((entry, idx) => (
                                  <div key={`${ord.id}-hist-${idx}`} className="relative pl-2.5 text-[11px]">
                                    <span className="absolute -left-[5px] top-1 w-2 h-2 rounded-full bg-[var(--sabana-growth)]" />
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
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Disiapkan')}
                              className="h-10 rounded-xl px-3.5 text-xs font-semibold shrink-0"
                            >
                              Siapkan
                            </Button>
                            <Button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 h-10 rounded-xl px-4 text-xs font-semibold"
                            >
                              Serah Terima
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Batal')}
                              className="h-10 rounded-xl px-3.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 shrink-0"
                            >
                              Batal
                            </Button>
                          </>
                        )}

                        {ord.status === 'Disiapkan' && (
                          <>
                            <Button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 h-10 rounded-xl px-4 text-xs font-semibold"
                            >
                              Serah Terima
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Batal')}
                              className="h-10 rounded-xl px-3.5 text-xs font-medium text-muted-foreground hover:text-destructive hover:border-destructive/40 hover:bg-destructive/10 shrink-0"
                            >
                              Batal
                            </Button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenReturnModal(ord)}
                            className="w-full h-10 rounded-xl px-4 text-xs font-semibold border-[var(--sabana-amber)]/35 bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)] hover:brightness-110"
                          >
                            <span>Inspeksi Pengembalian</span>
                            <ChevronRight className="size-4" />
                          </Button>
                        )}

                        {ord.status === 'Dikembalikan' && (
                          <div className="w-full text-center text-xs font-medium text-muted-foreground py-2 bg-muted rounded-xl">
                            Alat dikembalikan &amp; kondisi diperiksa
                          </div>
                        )}

                        {ord.status === 'Batal' && (
                          <div className="w-full text-center text-xs font-medium text-destructive py-2 bg-destructive/10 border border-destructive/25 rounded-xl">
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
                className="w-full min-h-[44px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:border-[var(--sabana-primary-hover)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] text-[13px] pl-11 pr-10 py-2 rounded-full focus:outline-none transition-colors"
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

            {/* Category Tabs (Text-only underline tabs matching Beranda + swipe-synced) */}
            <div
              role="tablist"
              aria-label="Kategori Stok Alat"
              className="-mx-4 px-4 flex items-center gap-5 overflow-x-auto border-b border-[var(--sabana-border)] scrollbar-none touch-pan-x"
            >
              {STOK_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat;
                const tabKey = cat || 'all';
                return (
                  <button
                    key={tabKey}
                    ref={(el) => {
                      stockCategoryTabRefs.current[tabKey] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setSelectedCategory(cat)}
                    className={`pb-2.5 text-[13px] whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${isActive
                      ? 'border-[var(--sabana-growth)] text-[var(--sabana-ink)] font-medium'
                      : 'border-transparent text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] font-normal'
                      }`}
                  >
                    {cat || 'Semua'}
                  </button>
                );
              })}
            </div>

            {/* Indikator Pencarian / Filter Aktif di Stok */}
            {(stockSearchQuery.trim() || selectedCategory !== null) && (
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[12px] text-[var(--sabana-ink-secondary)]">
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
                  className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-medium shrink-0 cursor-pointer hover:underline"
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
                    className="min-h-[36px] px-4 py-1.5 rounded-[10px] bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] text-[12px] font-medium cursor-pointer transition-colors"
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
                        <div className="w-14 h-14 rounded-[10px] overflow-hidden bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] shrink-0">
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
                          <span className="px-2 py-0.5 rounded-[6px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold">
                            Ready {eq.stockReady}
                          </span>
                          {rentedCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[6px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] font-medium">
                              Sewa {rentedCount}
                            </span>
                          )}
                          {washCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[6px] glass-amber-tint text-[var(--sabana-amber)] font-medium">
                              Cuci {washCount}
                            </span>
                          )}
                          {repairCount > 0 && (
                            <span className="px-2 py-0.5 rounded-[6px] glass-crimson-tint text-[var(--sabana-crimson)] font-medium">
                              Rusak {repairCount}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setExpandedStockId(isExpanded ? null : eq.id)}
                          className={`min-h-[32px] px-3 py-1 rounded-[8px] text-[12px] font-medium flex items-center gap-1.5 cursor-pointer transition-colors shrink-0 ${
                            isExpanded
                              ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)]'
                              : 'bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] border border-[var(--sabana-border)]'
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
                        <div className="mt-3 p-3 rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] space-y-3">
                          {/* Ringkasan 8 Kondisi */}
                          <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                            <div className="py-1.5 px-1 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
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
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-amber)]">
                              <div className="text-[11px] opacity-85">Kotor</div>
                              <div className="text-[12px] font-medium">{eq.stockDirty}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]">
                              <div className="text-[11px] text-[var(--sabana-muted)]">Cuci</div>
                              <div className="text-[12px] font-medium">{eq.stockWashing || 0}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-crimson)]">
                              <div className="text-[11px] opacity-85">Rusak</div>
                              <div className="text-[12px] font-medium">{eq.stockDamaged}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-amber)]">
                              <div className="text-[11px] opacity-85">Servis</div>
                              <div className="text-[12px] font-medium">{eq.stockRepairing || 0}</div>
                            </div>
                            <div className="py-1.5 px-1 rounded-[8px] bg-[var(--sabana-bg)] border border-[var(--sabana-border)] text-[var(--sabana-muted)]">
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
                                  className="min-h-[28px] px-2.5 rounded-[6px] text-[var(--sabana-crimson)] hover:bg-[var(--sabana-crimson-surface)] text-[12px] font-medium disabled:opacity-35 cursor-pointer transition-colors"
                                >
                                  -1
                                </button>
                                <span className="text-[12px] font-semibold text-[var(--sabana-ink)] px-2 tabular-nums">
                                  {eq.totalStock}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onAdjustTotalAsset(eq.id, 1)}
                                  className="min-h-[28px] px-2.5 rounded-[6px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:bg-[var(--sabana-surface-accent)] text-[12px] font-medium cursor-pointer transition-colors"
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
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    + Kotor
                                  </button>
                                  <button
                                    type="button"
                                    disabled={eq.stockDirty === 0}
                                    onClick={() => onUpdateCondition(eq, 'kotorToCuci')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink-secondary)] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Dicuci
                                  </button>
                                  <button
                                    type="button"
                                    disabled={(eq.stockWashing || 0) === 0}
                                    onClick={() => onUpdateCondition(eq, 'cuciToReady')}
                                    className="min-h-[36px] px-2 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] disabled:opacity-35 cursor-pointer transition-colors"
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
                                    disabled={eq.stockReady === 0}
                                    onClick={() => onUpdateCondition(eq, 'markDamagedToRepair')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    + Rusak
                                  </button>
                                  <button
                                    type="button"
                                    disabled={eq.stockDamaged === 0}
                                    onClick={() => onUpdateCondition(eq, 'rusakToPerbaiki')}
                                    className="min-h-[36px] px-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink-secondary)] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Servis
                                  </button>
                                  <button
                                    type="button"
                                    disabled={(eq.stockRepairing || 0) === 0}
                                    onClick={() => onUpdateCondition(eq, 'perbaikiToReady')}
                                    className="min-h-[36px] px-2 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] disabled:opacity-35 cursor-pointer transition-colors"
                                  >
                                    Ready
                                  </button>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-medium">
                                <button
                                  type="button"
                                  disabled={eq.stockDirty === 0}
                                  onClick={() => onUpdateCondition(eq, 'afkirKotor')}
                                  className="min-h-[32px] px-2.5 rounded-[8px] bg-[var(--sabana-surface)] hover:bg-[var(--sabana-crimson-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-crimson)] flex items-center justify-center gap-1.5 disabled:opacity-35 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
                                  <span>Hapus Unit Kotor</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={eq.stockDamaged === 0}
                                  onClick={() => onUpdateCondition(eq, 'afkirRusak')}
                                  className="min-h-[32px] px-2.5 rounded-[8px] bg-[var(--sabana-surface)] hover:bg-[var(--sabana-crimson-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-crimson)] flex items-center justify-center gap-1.5 disabled:opacity-35 cursor-pointer transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5 stroke-[1.75]" />
                                  <span>Hapus Unit Rusak</span>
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
                    <div className="w-14 h-14 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-display text-[18px] font-semibold flex items-center justify-center shrink-0">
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
                      className="min-h-[32px] px-3 py-1 rounded-[8px] bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[12px] font-medium text-[var(--sabana-ink)] flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5 stroke-[1.75]" />
                      <span>{isEditingProfile ? 'Batal' : 'Edit'}</span>
                    </button>
                  </div>

                  {profileSaveFeedback && (
                    <div className="px-3 py-2 rounded-[8px] glass-emerald-tint text-[12px] font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 stroke-[1.75] shrink-0" />
                      <span>{profileSaveFeedback}</span>
                    </div>
                  )}

                  {isEditingProfile && (
                    <form
                      onSubmit={handleSaveProfileName}
                      className="p-3 rounded-[12px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] space-y-3"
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
                          className="w-full min-h-[40px] px-3 py-2 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border-strong)] focus:border-[var(--sabana-primary-hover)] focus:outline-none text-[13px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]"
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
                          className="min-h-[36px] px-4 py-1.5 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[12px] font-medium disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          Simpan
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="pt-3 border-t border-[var(--sabana-border)] flex items-center justify-between text-[12px]">
                    <span className="text-[var(--sabana-muted)]">Outlet: <strong className="font-medium text-[var(--sabana-ink)]">Gudang Jombor Sleman</strong></span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                      <span>Aktif</span>
                    </span>
                  </div>
                </div>

                {/* Preferensi Tampilan */}
                <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] divide-y divide-[var(--sabana-border)] overflow-hidden text-[13px]">
                  <div className="px-4 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 font-medium text-[var(--sabana-ink)]">
                      <Moon className="w-4 h-4 stroke-[1.75] text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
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
                                ? 'bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {(isStandalonePwa || canInstallPwa || isIosSafari) && (
                    <div className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <Download className="w-4 h-4 stroke-[1.75] text-[var(--sabana-growth)] dark:text-[#C7CBB8] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-[var(--sabana-ink)]">Aplikasi PWA</div>
                          <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                            {isStandalonePwa
                              ? 'Terpasang sebagai aplikasi'
                              : canInstallPwa
                              ? 'Pasang di layar utama perangkat'
                              : 'Safari: ketuk Share lalu Tambah ke Layar Utama'}
                          </div>
                        </div>
                      </div>
                      {canInstallPwa && !isStandalonePwa && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={async () => {
                            const outcome = await triggerInstallPrompt();
                            if (outcome === 'accepted') {
                              onShowToast?.('success', 'Sabana Adventure berhasil dipasang!');
                            }
                          }}
                          className="shrink-0 text-xs"
                        >
                          Pasang
                        </Button>
                      )}
                    </div>
                  )}

                  {onSwitchToDesktop && (
                    <button
                      type="button"
                      onClick={onSwitchToDesktop}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-[var(--sabana-surface-muted)] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium text-[var(--sabana-ink)]">
                        <Monitor className="w-4 h-4 stroke-[1.75] text-[var(--sabana-growth)] dark:text-[#C7CBB8]" />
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
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)] transition-colors cursor-pointer"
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
                  <div className="glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[12px] font-medium p-3 rounded-[10px] flex items-center gap-2">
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
                        className="w-full min-h-[44px] text-[14px] pl-10 pr-3.5 py-2.5 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[10px] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] transition-colors"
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
                        className="w-full min-h-[44px] text-[14px] pl-10 pr-10 py-2.5 bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[10px] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] transition-colors"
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
                        className="w-4 h-4 rounded-[4px] border-[var(--sabana-border)] accent-[var(--sabana-primary)]"
                      />
                      <span>Ingat saya</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onSwitchToLogin?.()}
                      className="font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer"
                    >
                      Lupa sandi?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full min-h-[44px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[14px] font-medium py-2.5 rounded-[10px] transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
        className="fixed bottom-0 inset-x-0 z-40 pb-[env(safe-area-inset-bottom)] bg-[var(--sabana-surface)]/88 backdrop-blur-xl border-t border-[var(--sabana-border)] shadow-[0_-4px_20px_rgba(0,0,0,0.2)]"
      >
        <div className="grid grid-cols-5 h-[58px] px-1.5 max-w-[560px] mx-auto items-center">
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
                className={`relative flex flex-col items-center justify-center h-[46px] mx-0.5 rounded-[14px] transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-black/[0.06] dark:bg-[var(--sabana-surface-accent)]/85 text-[var(--sabana-primary)] dark:text-[#C7CBB8] font-semibold'
                    : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.6]'}`} />
                  {badge && badge > 0 ? (
                    <span className="absolute -top-1 -right-2 w-4 h-4 bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] text-[11px] font-semibold rounded-full flex items-center justify-center tabular-nums">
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
              className="w-11 h-11 -mt-3 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border-[3px] border-[var(--sabana-bg)] shadow-sm dark:shadow-none flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.2] text-[var(--sabana-on-primary)]" />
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
                className={`relative flex flex-col items-center justify-center h-[46px] mx-0.5 rounded-[14px] transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-black/[0.06] dark:bg-[var(--sabana-surface-accent)]/85 text-[var(--sabana-primary)] dark:text-[#C7CBB8] font-semibold'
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
          className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-black/65 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[85vh] bg-[var(--sabana-surface-elevated)] rounded-t-[24px] border-t border-[var(--sabana-border-strong)] flex flex-col overflow-hidden"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-[var(--sabana-border-strong)]" />
            </div>

            <div className="px-5 py-3 border-b border-[var(--sabana-border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[10px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center justify-center shrink-0">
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
                className="w-8 h-8 rounded-full bg-[var(--sabana-control-muted)] hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-ink)] flex items-center justify-center cursor-pointer shrink-0 transition-colors"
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
                  className="w-full min-h-[42px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface)] focus:border-[var(--sabana-primary-hover)] rounded-full pl-10 pr-9 py-2 text-[13px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] focus:outline-none transition-colors"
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
                <div className="bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] rounded-[16px] p-5 text-center text-[12px] text-[var(--sabana-muted)]">
                  Resi atau nama penyewa tidak ditemukan.
                </div>
              ) : (
                receiptCheckResults.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="sabana-tag">
                          <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                          <span>{ord.receiptCode}</span>
                        </span>
                        <h4 className="font-display text-[14px] font-semibold text-[var(--sabana-ink)] truncate mt-1">
                          {ord.customerName}
                        </h4>
                        <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                          Ambil {ord.pickupDate} &middot; Kembali {ord.returnDate}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[11px] font-semibold shrink-0">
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
                        className="min-h-[34px] px-3.5 py-1 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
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
