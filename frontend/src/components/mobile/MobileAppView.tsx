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
  SlidersHorizontal,
  X,
  ReceiptText,
} from 'lucide-react';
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
  const [berandaSection, setBerandaSection] = useState<'overview' | 'rekap'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [stockStatusFilter, setStockStatusFilter] = useState<'all' | 'ready' | 'inUse' | 'maintenance'>('all');
  const [stockSortBy, setStockSortBy] = useState<'default' | 'price-asc' | 'price-desc' | 'ready-desc'>('default');
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);
  const [isReceiptCheckOpen, setIsReceiptCheckOpen] = useState(false);
  const [receiptCheckQuery, setReceiptCheckQuery] = useState('');
  const [orderFilter, setOrderFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [selectedRecapDate, setSelectedRecapDate] = useState(
    () => getDefaultRentalDates().pickupDate
  );
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');
  const [expandedStockId, setExpandedStockId] = useState<string | null>(null);

  // Bottom Sheet 2-Tab "Tambah Pesanan"
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [quickOrderInitialTab, setQuickOrderInitialTab] = useState<'ai-extract' | 'manual-walkin'>('ai-extract');

  // Mobile Profile Login State (when logged out)
  const [loginUsername, setLoginUsername] = useState(
    currentUser?.username || currentUser?.email || 'pegawai1'
  );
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
    const q = searchQuery.trim().toLowerCase();
    const list = equipmentList.filter((item) => {
      const matchSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchCategory =
        !selectedCategory || item.category === selectedCategory;
      const maintenanceCount =
        item.stockDirty +
        (item.stockWashing || 0) +
        item.stockDamaged +
        (item.stockRepairing || 0);
      const matchStatus =
        stockStatusFilter === 'all'
          ? true
          : stockStatusFilter === 'ready'
            ? item.stockReady > 0
            : stockStatusFilter === 'inUse'
              ? (item.stockPrepared || 0) + item.stockInUse > 0
              : maintenanceCount > 0;
      return matchSearch && matchCategory && matchStatus;
    });

    if (stockSortBy === 'price-asc') {
      return [...list].sort((a, b) => a.rentalPricePerDay - b.rentalPricePerDay);
    }
    if (stockSortBy === 'price-desc') {
      return [...list].sort((a, b) => b.rentalPricePerDay - a.rentalPricePerDay);
    }
    if (stockSortBy === 'ready-desc') {
      return [...list].sort((a, b) => b.stockReady - a.stockReady);
    }
    return list;
  }, [equipmentList, searchQuery, selectedCategory, stockStatusFilter, stockSortBy]);

  const showSearchBar = activeTab === 'pesanan' || activeTab === 'stok';

  const showFilterButton = activeTab === 'stok';

  const hasActiveFilter = stockStatusFilter !== 'all' || stockSortBy !== 'default';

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

  const searchPlaceholder =
    activeTab === 'beranda' && berandaSection === 'rekap'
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
    <div className="w-full min-h-screen bg-[#faf9f6] flex flex-col text-[#171717] text-[14px] leading-[1.45]">
      {/* ================================================================= */}
      {/* 1. CLEAN OAKORY-INSPIRED TOP BAR                                  */}
      {/* ================================================================= */}
      <header className="sticky top-0 z-30 h-[56px] bg-[#faf9f6]/95 border-b border-[#ece9e2] px-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/sabana.svg"
            alt=""
            aria-hidden="true"
            className="w-8 h-8 rounded-[10px] shrink-0"
          />
          <div className="flex flex-col leading-tight min-w-0">
            <span className="font-display text-[17px] font-semibold tracking-[-0.02em] text-[#171717] whitespace-nowrap truncate">
              Sabana <span className="text-[#143d33]">Adventure</span>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsReceiptCheckOpen(true)}
            aria-label="Cek Resi Pesanan"
            title="Cek Resi"
            className="h-9 px-3 rounded-full bg-white border border-[#ece9e2] text-[#143d33] hover:border-[#143d33]/40 flex items-center gap-1.5 text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <ReceiptText className="w-4 h-4 stroke-[1.7]" />
            <span>Cek Resi</span>
          </button>

          {!currentUser && (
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
              className="min-h-[36px] px-4 py-1 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer"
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
              className="w-9 h-9 rounded-full bg-white border border-[#ece9e2] text-[#78756e] hover:text-[#171717] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Monitor className="w-4 h-4 stroke-[1.6]" />
            </button>
          )}
        </div>
      </header>

      {/* Mobile Floating Toast Notification */}
      {toast && (
        <div className="fixed top-[58px] left-4 right-4 z-50 md:hidden pointer-events-none">
          <div
            role="status"
            className={`px-4 py-2.5 rounded-full border text-[12px] font-medium flex items-center gap-2 ${toast.type === 'loading'
              ? 'bg-[#171717]/90 text-white border-white/15'
              : toast.type === 'success'
                ? 'bg-[#e9f2ed]/92 text-[#143d33] border-[#cde0d6]'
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
      <main className="flex-1 pb-24 px-4 pt-3.5 space-y-4">
        {/* Search Pill + Filter Button Row (hanya pada tab berdaftar) */}
        {showSearchBar && (
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 stroke-[1.6] absolute left-4 top-1/2 -translate-y-1/2 text-[#78756e] pointer-events-none" />
              <input
                type="text"
                aria-label="Cari di dashboard mobile"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full min-h-[44px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:border-[#143d33]/30 text-[#171717] placeholder-[#78756e] text-[13px] pl-10 pr-9 py-2 rounded-full focus:outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Hapus pencarian"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#78756e] hover:text-[#171717] text-xs font-medium cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>
            {showFilterButton && (
              <button
                type="button"
                onClick={() => setIsFilterSheetOpen(true)}
                aria-label="Buka panel filter"
                aria-expanded={isFilterSheetOpen}
                className={`relative w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer ${hasActiveFilter
                  ? 'bg-[#143d33] text-white'
                  : 'bg-[#f3f1ec] hover:bg-[#e9e6df] text-[#171717]'
                  }`}
              >
                <SlidersHorizontal className="w-4 h-4 stroke-[1.6]" />
                {hasActiveFilter && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#fbbf24]" />
                )}
              </button>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 1: BERANDA (Overview + Rekap Harian per Diagram Sistem)     */}
        {/* =============================================================== */}
        {activeTab === 'beranda' && (
          <div className="space-y-4">
            {/* Segmented Pill: Overview | Rekap Harian */}
            <div
              role="tablist"
              aria-label="Sub-tampilan Beranda"
              className="grid grid-cols-2 p-1 rounded-full bg-[#f3f1ec] border border-[#ece9e2]"
            >
              <button
                type="button"
                role="tab"
                aria-selected={berandaSection === 'overview'}
                onClick={() => setBerandaSection('overview')}
                className={`min-h-[36px] px-3 rounded-full text-[12px] font-semibold transition-colors cursor-pointer ${berandaSection === 'overview'
                  ? 'bg-[#143d33] text-white'
                  : 'text-[#525252] hover:text-[#171717]'
                  }`}
              >
                Overview
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={berandaSection === 'rekap'}
                onClick={() => setBerandaSection('rekap')}
                className={`min-h-[36px] px-3 rounded-full text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${berandaSection === 'rekap'
                  ? 'bg-[#143d33] text-white'
                  : 'text-[#525252] hover:text-[#171717]'
                  }`}
              >
                <span>Rekap Harian</span>
                {(dailyRecap.totalPreparedOrders + dailyRecap.terlambat.length) > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums leading-none ${berandaSection === 'rekap'
                      ? 'bg-white text-[#143d33]'
                      : 'bg-[#143d33] text-white'
                      }`}
                  >
                    {dailyRecap.totalPreparedOrders + dailyRecap.terlambat.length}
                  </span>
                )}
              </button>
            </div>

            {berandaSection === 'overview' && (() => {
              const latestDraftOrder =
                orders.find((o) => o.status === 'Diajukan') || orders[0] || null;
              const quickCategories = [
                { label: 'Tenda', category: 'Tenda', icon: Tent },
                { label: 'Carrier', category: 'Carrier & Tas', icon: Compass },
                { label: 'Masak', category: 'Masak & Makan', icon: Flame },
                { label: 'Tidur', category: 'Alat Tidur', icon: Moon },
              ] as const;

              const activeTrackingOrder =
                orders.find((o) => o.status === 'Diambil' || o.status === 'Disiapkan' || o.status === 'Diajukan') ||
                orders[0] ||
                null;
              const trackingSteps = ['Diajukan', 'Disiapkan', 'Diambil', 'Dikembalikan'] as const;
              const activeStepIdx = activeTrackingOrder
                ? trackingSteps.indexOf(activeTrackingOrder.status as typeof trackingSteps[number])
                : -1;
              const topEquipment = [...equipmentList].sort(
                (a, b) => (b.totalRentedCount || 0) - (a.totalRentedCount || 0)
              )[0];

              return (
                <div className="space-y-4">
                  {/* 0. BUSINESS INSIGHT PINE CARD (Pendapatan, Forecasting, Pengeluaran + 2 Tombol Cepat) */}
                  <div className="bg-[#143d33] text-white rounded-[20px] p-4 space-y-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-medium text-white/75 flex items-center gap-1.5">
                          <TrendingUp className="w-3.5 h-3.5 text-[#86efac]" />
                          <span>Business Insight &middot; {overview.activeOrderCount} Order</span>
                        </div>
                        <div className="font-display text-[26px] font-semibold tracking-[-0.02em] text-white tabular-nums mt-0.5 leading-tight">
                          {formatRupiah(overview.totalActiveRevenue)}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-white/15 border border-white/20 text-[11px] font-medium text-white tabular-nums shrink-0">
                        Lunas {formatRupiah(overview.recordedRevenue)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/15 text-[11px]">
                      <div className="bg-white/10 rounded-[12px] px-3 py-2 min-w-0">
                        <div className="text-white/70">Forecasting Sewa</div>
                        <div className="font-semibold text-white truncate mt-0.5">
                          {topEquipment ? topEquipment.category : 'Tenda & Carrier'}
                        </div>
                        <div className="text-white/75 truncate">
                          {topEquipment ? topEquipment.name : 'Menunggu data'}
                        </div>
                      </div>
                      <div className="bg-white/10 rounded-[12px] px-3 py-2 min-w-0">
                        <div className="text-white/70">Pengeluaran Toko</div>
                        <div className="font-semibold text-white truncate mt-0.5">
                          Belum Tersedia
                        </div>
                        <div className="text-white/75 truncate">
                          Sumber data belum ada
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => openQuickOrder('ai-extract')}
                        className="min-h-[40px] px-3 py-2 rounded-full bg-white hover:bg-[#f3f1ec] text-[#143d33] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>Pesanan Baru</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsReceiptCheckOpen(true)}
                        className="min-h-[40px] px-3 py-2 rounded-full bg-white hover:bg-[#f3f1ec] text-[#143d33] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ReceiptText className="w-3.5 h-3.5" />
                        <span>Cek Resi</span>
                      </button>
                    </div>
                  </div>

                  {/* 0B. PESANAN BERJALAN (Nested Card + 4-Titik Stepper Referensi UI) */}
                  {activeTrackingOrder && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h2 className="text-[13px] font-semibold text-[#171717]">
                          Pesanan berjalan
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setOrderFilter('Semua');
                            setActiveTab('pesanan');
                          }}
                          className="text-[12px] font-semibold text-[#143d33] hover:underline cursor-pointer"
                        >
                          Lihat semua
                        </button>
                      </div>

                      <div className="bg-[#f3f1ec] border border-[#ece9e2] rounded-[16px] p-2.5">
                        <div className="bg-white rounded-[12px] p-3.5 space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-[11px] text-[#78756e]">Kode Resi</div>
                              <div className="font-mono text-[13px] font-semibold text-[#171717] tabular-nums">
                                {activeTrackingOrder.receiptCode}
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-full bg-[#e9f2ed] text-[#143d33] text-[11px] font-semibold shrink-0">
                              {activeTrackingOrder.status}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px] pt-1 border-t border-[#f0eee8]">
                            <div>
                              <div className="text-[#78756e]">Penyewa</div>
                              <div className="font-semibold text-[#171717] truncate">
                                {activeTrackingOrder.customerName}
                              </div>
                            </div>
                            <div className="text-right tabular-nums">
                              <div className="text-[#78756e]">Periode Sewa</div>
                              <div className="font-semibold text-[#171717]">
                                {activeTrackingOrder.pickupDate} &ndash; {activeTrackingOrder.returnDate}
                              </div>
                            </div>
                          </div>

                          {/* 4-Dot Horizontal Progress Stepper */}
                          <div className="pt-1">
                            <div className="flex items-center justify-between gap-1">
                              {trackingSteps.map((st, idx) => {
                                const done = activeStepIdx >= idx;
                                return (
                                  <React.Fragment key={st}>
                                    <div className="flex flex-col items-center gap-1 shrink-0">
                                      <div
                                        className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] border ${
                                          done
                                            ? 'bg-[#143d33] border-[#143d33] text-white'
                                            : 'bg-[#f3f1ec] border-[#ece9e2] text-[#78756e]'
                                        }`}
                                      >
                                        {done ? <CheckCircle2 className="w-3 h-3" /> : <span>{idx + 1}</span>}
                                      </div>
                                      <span
                                        className={`text-[11px] ${
                                          done ? 'font-semibold text-[#171717]' : 'text-[#78756e]'
                                        }`}
                                      >
                                        {st}
                                      </span>
                                    </div>
                                    {idx < trackingSteps.length - 1 && (
                                      <div
                                        className={`flex-1 h-[2px] mb-4 rounded-full ${
                                          activeStepIdx > idx ? 'bg-[#143d33]' : 'bg-[#ece9e2]'
                                        }`}
                                      />
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery(activeTrackingOrder.receiptCode);
                              setOrderFilter('Semua');
                              setActiveTab('pesanan');
                            }}
                            className="w-full min-h-[38px] px-4 py-1.5 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>Kelola Pesanan Ini</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 1. KATEGORI ALAT (4 Ikon Utama + Link 8 Kategori) */}
                  <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h2 className="text-[13px] font-semibold text-[#171717]">
                        Kategori alat
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory(null);
                          setActiveTab('stok');
                        }}
                        className="text-[12px] font-semibold text-[#143d33] hover:underline cursor-pointer"
                      >
                        8 kategori
                      </button>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {quickCategories.map((item) => {
                        const Icon = item.icon;
                        return (
                          <button
                            key={item.category}
                            type="button"
                            onClick={() => {
                              setSelectedCategory(item.category);
                              setActiveTab('stok');
                            }}
                            className="bg-white border border-[#ece9e2] hover:border-[#143d33]/35 rounded-[16px] py-2.5 px-1.5 flex flex-col items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <div className="w-9 h-9 rounded-[10px] bg-[#e9f2ed] text-[#143d33] flex items-center justify-center">
                              <Icon className="w-4 h-4 stroke-[1.7]" />
                            </div>
                            <span className="text-[11px] font-medium text-[#171717] truncate max-w-full">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* 3. KARTU HIGHLIGHT EKSTRAKSI CHAT WA */}
                  <div className="bg-white border border-[#ece9e2] rounded-[16px] p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-full bg-[#e9f2ed] text-[#143d33] text-[11px] font-semibold inline-flex items-center gap-1.5">
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        <span>Ekstraksi Chat WA</span>
                      </span>
                      <span className="text-[11px] text-[#78756e] tabular-nums">
                        #{latestDraftOrder ? latestDraftOrder.receiptCode : 'BARU'}
                      </span>
                    </div>

                    <p className="text-[12px] text-[#171717] leading-[1.45]">
                      {latestDraftOrder
                        ? `“Sewa ${latestDraftOrder.items
                          .slice(0, 2)
                          .map((i) => `${i.qty} ${i.name}`)
                          .join(' + ')} tgl ${latestDraftOrder.pickupDate} a.n. ${latestDraftOrder.customerName}”`
                        : '“Tempel pesan WhatsApp pelanggan untuk mengekstrak draf pesanan otomatis.”'}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-[11px] text-[#78756e]">
                        Status:{' '}
                        <strong className="font-semibold text-[#171717]">
                          {latestDraftOrder ? latestDraftOrder.status : 'Siap Ekstrak'}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (latestDraftOrder) {
                            setOrderFilter(
                              latestDraftOrder.status === 'Diajukan' ? 'Diajukan' : 'Semua'
                            );
                            setActiveTab('pesanan');
                          } else {
                            openQuickOrder('ai-extract');
                          }
                        }}
                        className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        {latestDraftOrder ? 'Periksa draf' : 'Buka Ekstraksi WA'}
                      </button>
                    </div>
                  </div>

                  {/* 4. KOMPOSISI STOK GUDANG (Mockup Style + Live Data) */}
                  <div className="bg-white border border-[#ece9e2] rounded-[16px] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13px] font-semibold text-[#171717]">
                        Komposisi stok gudang
                      </h3>
                      <span className="text-[12px] font-medium text-[#78756e] tabular-nums">
                        {overview.totalAsset} unit
                      </span>
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#f0f0ec] overflow-hidden flex">
                      <div
                        className="bg-[#143d33] h-full"
                        style={{
                          width: `${Math.round(
                            (overview.totalReady / Math.max(1, overview.totalAsset)) * 100
                          )}%`,
                        }}
                      />
                      <div
                        className="bg-[#b48a38] h-full"
                        style={{
                          width: `${Math.round(
                            ((overview.totalPrepared + overview.totalInUse) /
                              Math.max(1, overview.totalAsset)) *
                            100
                          )}%`,
                        }}
                      />
                      <div
                        className="bg-[#b91c1c] h-full"
                        style={{
                          width: `${Math.round(
                            (overview.totalMaintenance / Math.max(1, overview.totalAsset)) * 100
                          )}%`,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-[#525252] tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#143d33]" />
                        Ready: {overview.totalReady}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#b48a38]" />
                        Disewa: {overview.totalPrepared + overview.totalInUse}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#b91c1c]" />
                        Rawat: {overview.totalMaintenance}
                      </span>
                    </div>

                    {/* Rincian Master Data Produk sesuai Diagram Sistem */}
                    <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums pt-0.5">
                      <div className="py-1.5 px-1 rounded-[10px] bg-[#e9f2ed] text-[#143d33] font-semibold">
                        Ready {overview.totalReady}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[#fef7e6] text-[#9a6b16] font-medium">
                        Kotor {overview.totalDirty}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[#f3f1ec] text-[#525252] font-medium">
                        Dicuci {overview.totalWashing}
                      </div>
                      <div className="py-1.5 px-1 rounded-[10px] bg-[#fdf2f2] text-[#b44646] font-medium">
                        Rusak {overview.totalDamaged + overview.totalRepairing}
                      </div>
                    </div>

                    <div className="divide-y divide-[#f0eee8] pt-1">
                      {equipmentList.slice(0, 3).map((eq) => {
                        const showInUse = eq.stockInUse > 0 && eq.stockReady < 3;
                        return (
                          <div
                            key={eq.id}
                            className="py-2.5 flex items-center justify-between gap-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${showInUse ? 'bg-[#b48a38]' : 'bg-[#143d33]'
                                  }`}
                              />
                              <div className="min-w-0">
                                <div className="text-[12px] font-semibold text-[#171717] truncate">
                                  {eq.name}
                                </div>
                                <div className="text-[11px] text-[#78756e] truncate">
                                  {eq.category}
                                </div>
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-1 rounded-[8px] text-[11px] font-semibold tabular-nums shrink-0 ${showInUse
                                ? 'bg-[#fef7e6] text-[#9a6b16] border border-[#f3dfb6]'
                                : 'bg-[#e9f2ed] text-[#143d33] border border-[#cde0d6]'
                                }`}
                            >
                              {showInUse ? `Disewa: ${eq.stockInUse}` : `Siap: ${eq.stockReady}`}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(null);
                        setActiveTab('stok');
                      }}
                      className="w-full min-h-[38px] px-3 py-2 rounded-[12px] bg-[#faf9f6] hover:bg-[#f3f1ec] border border-[#ece9e2] text-[12px] font-medium text-[#143d33] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Inventaris Basecamp Jombor</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* =============================================================== */}
            {/* SUB-TAMPILAN 2: REKAP HARIAN OPERASIONAL TOKO                   */}
            {/* =============================================================== */}
            {berandaSection === 'rekap' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#171717]">
                      Rekap Harian Toko
                    </h2>
                    <p className="text-[12px] text-[#78756e]">Jadwal persiapan, ambil &amp; retur</p>
                  </div>
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] glass-card">
                    <Calendar className="w-3.5 h-3.5 text-[#143d33] shrink-0" />
                    <input
                      type="date"
                      aria-label="Pilih tanggal rekap harian"
                      value={selectedRecapDate}
                      onChange={(e) => setSelectedRecapDate(e.target.value)}
                      className="text-[12px] font-medium text-[#171717] bg-transparent focus:outline-none tabular-nums"
                    />
                  </div>
                </div>

                {/* 3 Metrik Ringkasan Harian */}
                <div className="grid grid-cols-3 gap-2 tabular-nums">
                  <div className="glass-card rounded-[12px] p-3">
                    <div className="text-[11px] text-[#78756e] font-medium">Siap/Ambil</div>
                    <div className="font-display text-[20px] font-semibold text-[#171717] mt-0.5">
                      {dailyRecap.totalPreparedOrders}
                    </div>
                    <div className="text-[11px] text-[#525866]">Pesanan</div>
                  </div>
                  <div className="glass-emerald-tint rounded-[12px] p-3">
                    <div className="text-[11px] text-[#143d33] font-medium">Unit di Luar</div>
                    <div className="font-display text-[20px] font-semibold text-[#143d33] mt-0.5">
                      {dailyRecap.totalUnitsOut}
                    </div>
                    <div className="text-[11px] text-[#3d8967]">Sedang Sewa</div>
                  </div>
                  <div className="glass-amber-tint rounded-[12px] p-3">
                    <div className="text-[11px] text-[#b48a38] font-medium">Cuci/Servis</div>
                    <div className="font-display text-[20px] font-semibold text-[#b48a38] mt-0.5">
                      {dailyRecap.totalMaintenanceUnits}
                    </div>
                    <div className="text-[11px] text-[#b48a38]">Unit Alat</div>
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
                            ? 'bg-[#fdf2f2] text-[#b91c1c] border border-[#f5d0d0] hover:bg-[#fbe6e6]'
                            : 'bg-[#f3f1ec] text-[#262626] hover:bg-[#e9e6df]'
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
                    <div className="bg-white border border-[#ece9e2] rounded-[16px] p-6 text-center text-[#78756e] text-[13px]">
                      Tidak ada jadwal pesanan pada kategori ini untuk tanggal {selectedRecapDate}.
                    </div>
                  ) : (
                    filteredRecapOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-white border border-[#ece9e2] rounded-[16px] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <span className="sabana-tag">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#143d33]" />
                              <span>{ord.receiptCode}</span>
                            </span>
                            <h4 className="font-display text-[15px] font-semibold text-[#171717] truncate mt-1">
                              {ord.customerName}
                            </h4>
                            <div className="text-[12px] text-[#78756e] tabular-nums">
                              {ord.customerPhone} &middot; Jaminan {ord.guaranteeType}
                            </div>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#f3f1ec] text-[11px] font-semibold text-[#143d33] shrink-0">
                            {ord.status}
                          </span>
                        </div>

                        {/* Checklist Barang Gudang */}
                        <div className="p-3 rounded-[14px] bg-[#f3f1ec] space-y-1.5">
                          <div className="text-[11px] font-medium text-[#78756e]">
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
                                <span className="font-medium text-[#171717] truncate">
                                  {item.qty}x {item.name}
                                  {item.variant ? ` (${item.variant})` : ''}
                                </span>
                                <span className="text-[11px] font-medium text-[#143d33] shrink-0 tabular-nums">
                                  Ready: {liveStock ? liveStock.stockReady : 0}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <span className="text-[14px] font-semibold text-[#171717] tabular-nums">
                            {formatRupiah(ord.totalAmount)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery(ord.receiptCode);
                              setOrderFilter('Semua');
                              setActiveTab('pesanan');
                            }}
                            className="min-h-[38px] px-4 py-1.5 rounded-full bg-transparent border border-[#143d33] text-[#143d33] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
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
                <div className="bg-white border border-[#ece9e2] rounded-[16px] p-4 text-[12px] text-[#525252] space-y-1">
                  <div className="font-semibold text-[#171717] flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-[#a16207]" />
                    <span>Checklist Serah Terima Gudang</span>
                  </div>
                  <p>
                    Pastikan tenda diangin-anginkan, tes nyala kompor/headlamp, dan tahan identitas asli
                    sebelum serah terima.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* TAB 3: PESANAN                                                  */}
        {/* =============================================================== */}
        {activeTab === 'pesanan' && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#171717]">
                  Manajemen Pesanan
                </h2>
                <p className="text-[12px] text-[#78756e]">Alur status &amp; serah terima alat</p>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#f3f1ec] text-[11px] font-semibold text-[#143d33] tabular-nums shrink-0">
                {filteredOrders.length} Pesanan
              </span>
            </div>

            {/* Status Filter Chips (Oakory Pill Bar) */}
            <div className="-mx-4 px-4 flex items-center gap-2 overflow-x-auto pb-1 text-[12px] font-medium scrollbar-none">
              {(
                [
                  'Semua',
                  'Diajukan',
                  'Disiapkan',
                  'Diambil',
                  'Dikembalikan',
                  'Batal',
                ] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setOrderFilter(st)}
                  className={`min-h-[36px] px-4 py-1.5 rounded-full whitespace-nowrap transition-colors shrink-0 cursor-pointer ${orderFilter === st
                    ? 'bg-[#143d33] text-white font-semibold'
                    : 'bg-[#f3f1ec] text-[#262626] hover:bg-[#e9e6df]'
                    }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {/* Indikator Pencarian / Filter Aktif di Pesanan */}
            {(searchQuery.trim() || orderFilter !== 'Semua') && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-[12px] bg-[#f3f1ec] text-[12px] text-[#525252]">
                <span className="truncate">
                  Menampilkan <strong className="font-semibold text-[#171717] tabular-nums">{filteredOrders.length}</strong> pesanan
                  {searchQuery.trim() ? ` untuk "${searchQuery.trim()}"` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setOrderFilter('Semua');
                  }}
                  className="text-[#143d33] font-semibold shrink-0 cursor-pointer hover:underline"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Orders List */}
            <div className="space-y-3">
              {filteredOrders.length === 0 ? (
                <div className="bg-white border border-[#ece9e2] rounded-[16px] p-6 text-center text-[#78756e] space-y-2.5">
                  <Package className="w-7 h-7 mx-auto opacity-50" />
                  <p className="text-[13px] font-medium">Tidak ada pesanan yang cocok.</p>
                  {(searchQuery.trim() || orderFilter !== 'Semua') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setOrderFilter('Semua');
                      }}
                      className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#f3f1ec] hover:bg-[#e9e6df] text-[#143d33] text-[12px] font-semibold cursor-pointer"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
              ) : (
                filteredOrders.map((ord) => {
                  const statusColorMap: Record<OrderStatus, string> = {
                    Diajukan: 'text-[#a16207]',
                    Disiapkan: 'text-[#143d33]',
                    Diambil: 'text-[#2d7a58]',
                    Dikembalikan: 'text-[#171717]',
                    Batal: 'text-[#b91c1c]',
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
                      className="bg-white border border-[#ece9e2] rounded-[16px] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <span className="sabana-tag">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#143d33]" />
                              <span>{ord.receiptCode}</span>
                            </span>
                            <span className="text-[#78756e]">&middot;</span>
                            <span className="text-[#78756e]">{sourceLabel}</span>
                          </div>
                          <h4 className="font-display text-[15px] font-semibold text-[#171717] mt-1 truncate">
                            {ord.customerName}
                          </h4>
                        </div>
                        <span
                          className={`text-[12px] font-semibold shrink-0 ${statusColorMap[ord.status]}`}
                        >
                          {ord.status}
                        </span>
                      </div>

                      <div className="bg-[#faf9f6] border border-[#ece9e2] rounded-[12px] p-3 text-[12px] space-y-1.5">
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[#78756e]">Periode</span>
                          <span className="font-medium text-[#171717]">
                            {ord.pickupDate} &ndash; {ord.returnDate}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-[#78756e]">Total &amp; Bayar</span>
                          <span className="font-semibold text-[#171717]">
                            {formatRupiah(ord.totalAmount)} &middot;{' '}
                            <span className={ord.paymentRecorded ? 'text-[#143d33]' : 'text-[#a16207]'}>
                              {ord.paymentRecorded ? 'Lunas' : 'Belum Lunas'}
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[#78756e]">Jaminan &amp; WA</span>
                          <span className="font-medium text-[#171717] tabular-nums">
                            {ord.guaranteeType || '-'} &middot; {ord.customerPhone}
                          </span>
                        </div>
                        <div className="pt-1.5 border-t border-[#ece9e2] text-[#171717] font-medium">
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
                              onClick={() => onUpdateOrderStatus(ord.id, 'Disiapkan')}
                              className="min-h-[44px] px-3.5 bg-[#e9f2ed] text-[#143d33] hover:bg-[#dcebe3] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
                            >
                              Siapkan
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                              className="flex-1 min-h-[44px] px-4 bg-[#143d33] hover:bg-[#0f3129] text-white text-[13px] font-medium py-2 rounded-full transition-colors shadow-none cursor-pointer"
                            >
                              Serah Terima
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Batal')}
                              className="min-h-[44px] px-4 bg-transparent border border-[#ece9e2] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#78756e] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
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
                              className="flex-1 min-h-[44px] px-4 bg-[#143d33] hover:bg-[#0f3129] text-white text-[13px] font-medium py-2 rounded-full transition-colors shadow-none cursor-pointer"
                            >
                              Serah Terima
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateOrderStatus(ord.id, 'Batal')}
                              className="min-h-[44px] px-4 bg-transparent border border-[#ece9e2] hover:bg-[#fdf2f2] hover:text-[#b44646] text-[#78756e] text-[13px] font-medium py-2 rounded-full transition-colors cursor-pointer"
                            >
                              Batalkan
                            </button>
                          </>
                        )}

                        {ord.status === 'Diambil' && (
                          <button
                            type="button"
                            onClick={() => onOpenReturnModal(ord)}
                            className="flex-1 min-h-[44px] px-4 glass-amber-tint text-[#b48a38] hover:brightness-95 text-[13px] font-medium py-2 rounded-full transition-colors flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <span>Inspeksi Pengembalian</span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        )}

                        {ord.status === 'Dikembalikan' && (
                          <div className="w-full text-center text-[12px] font-medium text-[#143d33] py-2 bg-white/55 border border-white/75 rounded-full">
                            Alat telah dikembalikan &amp; kondisi diperiksa
                          </div>
                        )}

                        {ord.status === 'Batal' && (
                          <div className="w-full text-center text-[12px] font-medium text-[#b44646] py-2 glass-crimson-tint rounded-full">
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
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[19px] font-semibold tracking-[-0.02em] text-[#171717]">
                  Manajemen Stok Alat
                </h2>
                <p className="text-[12px] text-[#78756e]">Pantau ketersediaan &amp; kondisi alat</p>
              </div>
              {onOpenAddModal && (
                <button
                  type="button"
                  onClick={onOpenAddModal}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white text-[12px] font-semibold flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Alat</span>
                </button>
              )}
            </div>

            {/* Category Pills (Semua 8 Kategori - Oakory Style) */}
            <div className="-mx-4 px-4 flex items-center gap-2 overflow-x-auto pb-1 text-[12px] font-medium scrollbar-none">
              {([null, 'Tenda', 'Alat Tidur', 'Carrier & Tas', 'Sepatu & Pakaian', 'Masak & Makan', 'Penerangan', 'Shelter & Camp', 'Furnitur & Aksesori'] as const).map(
                (cat) => (
                  <button
                    key={cat || 'all'}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`min-h-[36px] px-4 py-1.5 rounded-full whitespace-nowrap shrink-0 transition-colors cursor-pointer ${selectedCategory === cat
                      ? 'bg-[#143d33] text-white font-semibold'
                      : 'bg-[#f3f1ec] text-[#262626] hover:bg-[#e9e6df]'
                      }`}
                  >
                    {cat || 'Semua Kategori'}
                  </button>
                )
              )}
            </div>

            {/* Indikator Pencarian / Filter Aktif di Stok */}
            {(searchQuery.trim() || selectedCategory !== null || hasActiveFilter) && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-[12px] bg-[#f3f1ec] text-[12px] text-[#525252]">
                <span className="truncate">
                  Menampilkan <strong className="font-semibold text-[#171717] tabular-nums">{filteredEquipment.length}</strong> alat
                  {searchQuery.trim() ? ` untuk "${searchQuery.trim()}"` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory(null);
                    setStockStatusFilter('all');
                    setStockSortBy('default');
                  }}
                  className="text-[#143d33] font-semibold shrink-0 cursor-pointer hover:underline"
                >
                  Reset
                </button>
              </div>
            )}

            {/* Equipment Cards */}
            <div className="space-y-3">
              {filteredEquipment.length === 0 ? (
                <div className="bg-white border border-[#ece9e2] rounded-[16px] p-6 text-center text-[#78756e] space-y-2.5">
                  <Search className="w-7 h-7 mx-auto opacity-45" />
                  <p className="text-[13px] font-medium">
                    Tidak ada alat yang cocok dengan pencarian atau filter ini.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory(null);
                      setStockStatusFilter('all');
                      setStockSortBy('default');
                    }}
                    className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#f3f1ec] hover:bg-[#e9e6df] text-[#143d33] text-[12px] font-semibold cursor-pointer"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                filteredEquipment.map((eq) => {
                const isExpanded = expandedStockId === eq.id;
                return (
                  <div
                    key={eq.id}
                    className="bg-white border border-[#ece9e2] rounded-[16px] p-4 space-y-3"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-16 rounded-[14px] overflow-hidden bg-[#f3f1ec] border border-[#ece9e2] shrink-0">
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
                          <span className="text-[11px] text-[#78756e] truncate">
                            {eq.brand} &middot; {eq.category}
                          </span>
                          <span className="text-[13px] font-semibold text-[#171717] tabular-nums shrink-0">
                            {formatRupiah(eq.rentalPricePerDay)}
                            <span className="text-[11px] font-normal text-[#78756e]">/hr</span>
                          </span>
                        </div>
                        <h4 className="font-display text-[15px] font-semibold text-[#171717] truncate mt-0.5">
                          {eq.name}
                        </h4>
                        <div className="text-[11px] text-[#78756e] tabular-nums mt-0.5">
                          Total Aset: <strong className="text-[#171717]">{eq.totalStock} Unit</strong>
                        </div>
                      </div>
                    </div>

                    {/* Ringkasan Stok Minimalis */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px] tabular-nums">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2.5 py-1 rounded-full bg-[#e9f2ed] text-[#143d33] font-semibold">
                          Ready {eq.stockReady}
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#f3f1ec] text-[#525252] font-medium">
                          Sewa {(eq.stockPrepared || 0) + eq.stockInUse}
                        </span>
                        {eq.stockDirty + (eq.stockWashing || 0) > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-[#fef7e6] text-[#9a6b16] font-medium">
                            Cuci {eq.stockDirty + (eq.stockWashing || 0)}
                          </span>
                        )}
                        {eq.stockDamaged + (eq.stockRepairing || 0) > 0 && (
                          <span className="px-2.5 py-1 rounded-full bg-[#fdf2f2] text-[#b44646] font-medium">
                            Rusak {eq.stockDamaged + (eq.stockRepairing || 0)}
                          </span>
                        )}
                      </div>
                      <span className="text-[#78756e] font-medium">
                        Total {eq.totalStock}
                      </span>
                    </div>

                    {/* Toggle Kelola Detail Kondisi & Aset */}
                    <button
                      type="button"
                      onClick={() => setExpandedStockId(isExpanded ? null : eq.id)}
                      className="w-full min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#f8f7f4] hover:bg-[#f0eee8] border border-[#ece9e2] text-[12px] font-medium text-[#143d33] flex items-center justify-between cursor-pointer transition-colors"
                    >
                      <span>Kelola Stok &amp; Kondisi</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {/* Panel Laci Akordion Detail Kondisi & Total Aset */}
                    {isExpanded && (
                      <div className="p-3.5 rounded-[14px] bg-[#faf9f6] border border-[#ece9e2] space-y-3">
                        {/* 8 Kondisi Detail */}
                        <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] tabular-nums">
                          <div className="p-1.5 rounded-[8px] bg-[#e9f2ed] text-[#143d33] font-semibold">
                            Ready {eq.stockReady}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white border border-[#ece9e2] text-[#171717] font-medium">
                            Siap {eq.stockPrepared || 0}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white border border-[#ece9e2] text-[#171717] font-medium">
                            Ambil {eq.stockInUse}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white border border-[#ece9e2] text-[#9a6b16] font-medium">
                            Kotor {eq.stockDirty}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white border border-[#ece9e2] text-[#525252] font-medium">
                            Cuci {eq.stockWashing || 0}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white border border-[#ece9e2] text-[#b44646] font-medium">
                            Rusak {eq.stockDamaged}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-white border border-[#ece9e2] text-[#9a6b16] font-medium">
                            Servis {eq.stockRepairing || 0}
                          </div>
                          <div className="p-1.5 rounded-[8px] bg-[#f3f1ec] text-[#78756e] font-medium">
                            Afkir {eq.stockDiscarded || 0}
                          </div>
                        </div>

                        {/* Tambah / Kurangi Total Aset */}
                        {onAdjustTotalAsset && (
                          <div className="pt-2.5 border-t border-[#ece9e2] flex items-center justify-between">
                            <span className="text-[12px] font-medium text-[#171717]">
                              Total Aset (Ready): {eq.totalStock} Unit
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={eq.stockReady === 0}
                                onClick={() => onAdjustTotalAsset(eq.id, -1)}
                                className="min-h-[34px] px-3 py-1 rounded-full border border-[#ece9e2] bg-white text-[#b44646] text-[12px] font-medium disabled:opacity-40 cursor-pointer"
                              >
                                -1 Unit
                              </button>
                              <button
                                type="button"
                                onClick={() => onAdjustTotalAsset(eq.id, 1)}
                                className="min-h-[34px] px-3 py-1 rounded-full border border-[#cde0d6] bg-[#e9f2ed] text-[#143d33] text-[12px] font-medium cursor-pointer"
                              >
                                +1 Unit
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Alur Lengkap Cuci, Servis & Afkir */}
                        {onUpdateCondition && (
                          <div className="space-y-2 pt-2.5 border-t border-[#ece9e2]">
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
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#ece9e2] text-[#525866] disabled:opacity-40 cursor-pointer"
                              >
                                Kotor &rarr; Dicuci
                              </button>
                              <button
                                type="button"
                                disabled={(eq.stockWashing || 0) === 0}
                                onClick={() => onUpdateCondition(eq, 'cuciToReady')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#e9f2ed] border border-[#cde0d6] text-[#143d33] disabled:opacity-40 cursor-pointer"
                              >
                                Dicuci &rarr; Ready
                              </button>
                              <button
                                type="button"
                                disabled={eq.stockDamaged === 0}
                                onClick={() => onUpdateCondition(eq, 'rusakToPerbaiki')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#ece9e2] text-[#525866] disabled:opacity-40 cursor-pointer"
                              >
                                Rusak &rarr; Servis
                              </button>
                              <button
                                type="button"
                                disabled={(eq.stockRepairing || 0) === 0}
                                onClick={() => onUpdateCondition(eq, 'perbaikiToReady')}
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-[#e9f2ed] border border-[#cde0d6] text-[#143d33] disabled:opacity-40 cursor-pointer"
                              >
                                Servis &rarr; Ready
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5 text-[11px] font-medium">
                              <button
                                type="button"
                                disabled
                                title="Menunggu endpoint afkir backend"
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#ece9e2] text-[#78756e] flex items-center justify-center gap-1 disabled:opacity-40 cursor-not-allowed"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Afkir Kotor</span>
                              </button>
                              <button
                                type="button"
                                disabled
                                title="Menunggu endpoint afkir backend"
                                className="min-h-[38px] px-3 py-1.5 rounded-full bg-white border border-[#ece9e2] text-[#78756e] flex items-center justify-center gap-1 disabled:opacity-40 cursor-not-allowed"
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
                          className="min-h-[40px] py-1.5 px-2 rounded-full bg-white hover:bg-[#faf6eb] text-[#b48a38] border border-[#ece9e2] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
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
                          className="min-h-[40px] py-1.5 px-2 rounded-full bg-white hover:bg-[#fdf2f2] text-[#b44646] border border-[#ece9e2] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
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
                          className="min-h-[40px] py-1.5 px-2 rounded-full bg-[#e9f2ed] hover:bg-[#d8eae0] text-[#143d33] flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-40"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Siap Sewa</span>
                        </button>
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
        {/* TAB 5: PROFIL & LOGIN (Apple ID Grouped Settings Style)         */}
        {/* =============================================================== */}
        {activeTab === 'profil' && (
          <div>
            {currentUser ? (
              <div className="space-y-4">
                <div className="glass-card rounded-[14px] p-6 text-center">
                  <div className="w-16 h-16 rounded-full glass-emerald-tint text-[#143d33] flex items-center justify-center mx-auto">
                    <User className="w-7 h-7" />
                  </div>
                  <h3 className="font-display text-[19px] font-semibold tracking-[-0.015em] text-[#171717] mt-3 truncate">
                    {currentUser.name}
                  </h3>
                  <p className="text-[13px] text-[#78756e] truncate mt-0.5">
                    {currentUser.role} &middot; {currentUser.username || currentUser.email}
                  </p>
                  <div className="mt-4 pt-3.5 border-t border-white/80 flex items-center justify-between text-[12px] text-[#78756e]">
                    <span>Outlet: Gudang Jombor Sleman</span>
                    <span className="font-medium text-[#143d33]">Aktif</span>
                  </div>
                </div>

                <div className="glass-card rounded-[12px] divide-y divide-[#143d33]/8 overflow-hidden text-[14px]">
                  {onSwitchToDesktop && (
                    <button
                      type="button"
                      onClick={onSwitchToDesktop}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-white/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium text-[#171717]">
                        <Monitor className="w-4 h-4 text-[#143d33]" />
                        <span>Tampilan Desktop</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#78756e]" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onOpenCustomerCatalog}
                    className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-white/55 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 font-medium text-[#171717]">
                      <ShoppingBag className="w-4 h-4 text-[#143d33]" />
                      <span>Katalog Pelanggan &amp; Lacak Resi</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#78756e]" />
                  </button>

                  {onSwitchToLogin && (
                    <button
                      type="button"
                      onClick={onSwitchToLogin}
                      className="w-full min-h-[48px] px-4 py-3 text-left flex items-center justify-between hover:bg-white/55 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 font-medium text-[#171717]">
                        <Lock className="w-4 h-4 text-[#143d33]" />
                        <span>Halaman Login Portal</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[#78756e]" />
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
              <div className="glass-panel rounded-[14px] p-5 space-y-4">
                <div>
                  <h3 className="font-display text-[20px] font-semibold tracking-[-0.02em] text-[#171717]">
                    Masuk ke Sabana
                  </h3>
                  <p className="text-[13px] text-[#78756e] mt-1">
                    Kelola transaksi rental alat outdoor dengan cepat dan terstruktur.
                  </p>
                </div>

                {loginSuccessToast && (
                  <div className="glass-emerald-tint text-[#143d33] text-[12px] font-medium p-3 rounded-[12px] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Berhasil masuk ke akun admin.</span>
                  </div>
                )}

                <form onSubmit={handleMobileLogin} className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="mobile-username"
                      className="block text-[12px] font-medium text-[#525866] mb-1.5"
                    >
                      Username
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#78756e]" />
                      <input
                        id="mobile-username"
                        type="text"
                        required
                        value={loginUsername}
                        onChange={(e) => setLoginUsername(e.target.value)}
                        placeholder="Masukkan username Anda"
                        className="w-full text-[14px] pl-10 pr-3.5 py-2.5 glass-input rounded-[12px] focus:bg-white/95 focus:outline-none focus:border-[#143d33]"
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
                      <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#78756e]" />
                      <input
                        id="mobile-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Masukkan kata sandi"
                        className="w-full text-[14px] pl-10 pr-10 py-2.5 glass-input rounded-[12px] focus:bg-white/95 focus:outline-none focus:border-[#143d33]"
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#78756e] hover:text-[#171717]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[13px]">
                    <label className="flex items-center gap-2 cursor-pointer text-[#78756e]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="w-4 h-4 rounded-[5px] border-[#ece9e2] accent-[#143d33]"
                      />
                      <span>Ingat saya</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onSwitchToLogin?.()}
                      className="font-medium text-[#143d33] hover:underline cursor-pointer"
                    >
                      Lupa password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full min-h-[44px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 text-[15px] font-medium py-2.5 rounded-full transition-colors flex items-center justify-center gap-2 cursor-pointer"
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
      {/* 3. BOTTOM NAVIGATION BAR WITH CENTER CIRCULAR FAB (+)             */}
      {/* ================================================================= */}
      <nav
        aria-label="Navigasi Utama Mobile"
        className="fixed bottom-3 left-3 right-3 z-40 h-[62px] bg-white border border-[#ece9e2] rounded-full shadow-[0_8px_24px_rgba(23,23,23,0.08)]"
      >
        <div className="grid grid-cols-5 h-full px-1 max-w-[520px] mx-auto items-center">
          {[
            { id: 'beranda' as const, label: 'Beranda', icon: Tent },
            { id: 'pesanan' as const, label: 'Pesanan', icon: Package, badge: pendingCount },
          ].map(({ id, label, icon: Icon, badge }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center h-full transition-colors duration-100 cursor-pointer ${isActive ? 'text-[#143d33] font-semibold' : 'text-[#78756e] hover:text-[#171717]'
                  }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.6]'}`} />
                  {badge && badge > 0 ? (
                    <span className="absolute -top-1 -right-2 w-4 h-4 bg-[#143d33] text-white text-[11px] font-semibold rounded-full flex items-center justify-center tabular-nums">
                      {badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] mt-1 tracking-[0.1px] whitespace-nowrap">{label}</span>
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
              className="w-12 h-12 -mt-5 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white border-4 border-[#faf9f6] shadow-[0_6px_16px_rgba(20,61,51,0.28)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <Plus className="w-5 h-5 stroke-[2.2] text-white" />
            </button>
          </div>

          {[
            { id: 'stok' as const, label: 'Stok', icon: Layers },
            { id: 'profil' as const, label: 'Profil', icon: User },
          ].map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center h-full transition-colors duration-100 cursor-pointer ${isActive ? 'text-[#143d33] font-semibold' : 'text-[#78756e] hover:text-[#171717]'
                  }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.6]'}`} />
                <span className="text-[11px] mt-1 tracking-[0.1px] whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ================================================================= */}
      {/* 5. CONTEXTUAL FILTER BOTTOM SHEET                                 */}
      {/* ================================================================= */}
      {isFilterSheetOpen && activeTab === 'stok' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panel Filter Mobile"
          onClick={() => setIsFilterSheetOpen(false)}
          className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-black/35"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-h-[82vh] bg-white rounded-t-[24px] border-t border-[#ece9e2] flex flex-col overflow-hidden"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-[#e5e5e0]" />
            </div>

            <div className="px-5 py-3 border-b border-[#ece9e2] flex items-center justify-between">
              <div>
                <h3 className="font-display text-[16px] font-semibold text-[#171717]">
                  Filter &amp; Urutkan Stok
                </h3>
                <p className="text-[11px] text-[#78756e]">
                  Saring kondisi ketersediaan &amp; urutan alat
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsFilterSheetOpen(false)}
                aria-label="Tutup panel filter"
                className="w-8 h-8 rounded-full bg-[#f3f1ec] hover:bg-[#e9e6df] text-[#171717] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="space-y-2">
                <div className="text-[12px] font-semibold text-[#171717]">
                  Status Ketersediaan Stok
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'all', label: 'Semua' },
                      { id: 'ready', label: 'Ready / Tersedia' },
                      { id: 'inUse', label: 'Sedang Disewa' },
                      { id: 'maintenance', label: 'Perawatan (Cuci/Servis)' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStockStatusFilter(opt.id)}
                      className={`px-3.5 py-2 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${stockStatusFilter === opt.id
                        ? 'bg-[#143d33] text-white font-semibold'
                        : 'bg-[#f3f1ec] text-[#262626] hover:bg-[#e9e6df]'
                        }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[12px] font-semibold text-[#171717]">
                  Urutkan
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'default', label: 'Default' },
                      { id: 'ready-desc', label: 'Stok Ready Terbanyak' },
                      { id: 'price-asc', label: 'Tarif Terendah' },
                      { id: 'price-desc', label: 'Tarif Tertinggi' },
                    ] as const
                  ).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStockSortBy(s.id)}
                      className={`px-3.5 py-2 rounded-full text-[12px] font-medium transition-colors cursor-pointer ${stockSortBy === s.id
                        ? 'bg-[#143d33] text-white font-semibold'
                        : 'bg-[#f3f1ec] text-[#262626] hover:bg-[#e9e6df]'
                        }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-[#ece9e2] bg-[#faf9f6] flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setStockStatusFilter('all');
                  setStockSortBy('default');
                }}
                className="min-h-[42px] px-4 py-2 rounded-full bg-[#f3f1ec] hover:bg-[#e9e6df] text-[#171717] text-[13px] font-medium cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setIsFilterSheetOpen(false)}
                className="flex-1 min-h-[42px] px-4 py-2 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white text-[13px] font-semibold cursor-pointer"
              >
                Terapkan Filter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 5B. CEK RESI CEPAT BOTTOM SHEET                                   */}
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
            className="w-full max-h-[85vh] bg-white rounded-t-[24px] border-t border-[#ece9e2] flex flex-col overflow-hidden"
          >
            <div className="pt-2.5 pb-1 flex justify-center">
              <span className="w-10 h-1 rounded-full bg-[#e5e5e0]" />
            </div>

            <div className="px-5 py-3 border-b border-[#ece9e2] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-[10px] bg-[#e9f2ed] text-[#143d33] flex items-center justify-center shrink-0">
                  <ReceiptText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[16px] font-semibold text-[#171717] truncate">
                    Cek Resi Pesanan
                  </h3>
                  <p className="text-[11px] text-[#78756e] truncate">
                    Lacak cepat kode resi, nama penyewa, atau no. WA
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsReceiptCheckOpen(false)}
                aria-label="Tutup cek resi"
                className="w-8 h-8 rounded-full bg-[#f3f1ec] hover:bg-[#e9e6df] text-[#171717] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3 pb-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#78756e] pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  aria-label="Masukkan kode resi atau nama penyewa"
                  value={receiptCheckQuery}
                  onChange={(e) => setReceiptCheckQuery(e.target.value)}
                  placeholder="Contoh: SBN-2026... atau nama penyewa"
                  className="w-full min-h-[42px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:border-[#143d33]/35 rounded-full pl-10 pr-9 py-2 text-[13px] text-[#171717] placeholder-[#78756e] focus:outline-none"
                />
                {receiptCheckQuery && (
                  <button
                    type="button"
                    aria-label="Hapus kata kunci resi"
                    onClick={() => setReceiptCheckQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center text-[#78756e] hover:text-[#171717] text-xs cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5">
              {receiptCheckResults.length === 0 ? (
                <div className="bg-[#faf9f6] border border-[#ece9e2] rounded-[16px] p-5 text-center text-[12px] text-[#78756e]">
                  Resi atau nama penyewa tidak ditemukan.
                </div>
              ) : (
                receiptCheckResults.map((ord) => (
                  <div
                    key={ord.id}
                    className="bg-[#faf9f6] border border-[#ece9e2] rounded-[16px] p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="sabana-tag">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#143d33]" />
                          <span>{ord.receiptCode}</span>
                        </span>
                        <h4 className="font-display text-[14px] font-semibold text-[#171717] truncate mt-1">
                          {ord.customerName}
                        </h4>
                        <div className="text-[11px] text-[#78756e] tabular-nums">
                          Ambil {ord.pickupDate} &middot; Kembali {ord.returnDate}
                        </div>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#e9f2ed] text-[#143d33] text-[11px] font-semibold shrink-0">
                        {ord.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-[#525252] truncate">
                      {ord.items.map((it) => `${it.qty}x ${it.name}`).join(', ')}
                    </div>

                    <div className="flex items-center justify-between pt-1 border-t border-[#ece9e2]">
                      <span className="text-[13px] font-semibold text-[#171717] tabular-nums">
                        {formatRupiah(ord.totalAmount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery(ord.receiptCode);
                          setOrderFilter('Semua');
                          setActiveTab('pesanan');
                          setIsReceiptCheckOpen(false);
                        }}
                        className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#143d33] hover:bg-[#0f3129] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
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

      {/* ================================================================= */}
      {/* 6. MOBILE BOTTOM SHEET 2-TAB "TAMBAH PESANAN"                     */}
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
        onConfirmDirectWalkIn={async (draft, tab) => {
          const ok = onConfirmDirectWalkIn
            ? await onConfirmDirectWalkIn(draft, tab)
            : false;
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
