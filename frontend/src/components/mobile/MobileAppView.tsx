import React, { useState, useMemo, useEffect, useRef, useTransition } from 'react';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import {
  Tent,
  Compass,
  Moon,
  Search,
  Package,
  Layers,
  User,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  ShoppingBag,
  Plus,
  Calendar,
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
  FileText,
  FileSpreadsheet,
  Settings,
  Cookie,
  SlidersHorizontal,
  BookOpen,
  Image as ImageIcon,
  Upload,
  Link2,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  ADMIN_BG_PRESETS,
  readAdminBackground,
  saveAdminBackground,
  resetAdminBackground,
  resolveAdminBackgroundUrl,
  getAdminBackgroundLabel,
  isValidBackgroundUrl,
  compressImageFileToDataUrl,
  type AdminBackgroundConfig,
} from '../../utils/adminBackground';
import {
  isIosSafariUserAgent,
  isStandaloneDisplayMode,
  resetPwaInstallPromptPreference,
  subscribeInstallPrompt,
  triggerInstallPrompt,
} from '../../utils/pwa';
import { updateSessionUserName } from '../../utils/authSession';
import { sortOrdersByLatestActivity } from '../../utils/dashboardLogic';
import { APPLE_SPRING_DEFAULT, useDraggableSheet } from '../../utils/appleMotion';
import { authApi, dashboardApi, exportsApi, ordersApi, type DashboardSummaryDTO } from '../../api';
import { isMockOrders } from '../../api/env';
import type { DailyRecapDataDTO, OrderSummaryDTO } from '../../api/contracts';
import { toOrderSource, toOrderStatus } from '../../api/mappers';
import { DsBusinessInsightPanel } from '../dashboard/DsBusinessInsightPanel';
import { DsMonitoringDashboard } from '../dashboard/DsMonitoringDashboard';
import {
  stepOrderedTab,
  useHorizontalSwipe,
} from '../../utils/swipeNavigation';
import {
  applyStylePreset,
  isAppleIosPreset,
  isDarkStylePreset,
  isMountainGlassPreset,
  readStylePreset,
  saveStylePreset,
  toggleStyleDarkMode,
  type StylePreset,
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
import { type MobileSampleChatOption } from './MobileQuickOrderSheet';
const MobileQuickOrderSheet = React.lazy(() =>
  import('./MobileQuickOrderSheet').then((m) => ({ default: m.MobileQuickOrderSheet }))
);
// Preload chunk Asisten AI agar tap pertama FAB tidak menunggu unduh/parse (transisi tidak patah).
let staffAssistantPanelPromise: Promise<typeof import('../assistant/StaffAssistantPanel')> | null = null;
const preloadStaffAssistantPanel = () => {
  if (!staffAssistantPanelPromise) {
    staffAssistantPanelPromise = import('../assistant/StaffAssistantPanel');
  }
  return staffAssistantPanelPromise;
};
const StaffAssistantPanel = React.lazy(() =>
  preloadStaffAssistantPanel().then((m) => ({ default: m.StaffAssistantPanel }))
);
import { StockDistributionPieChart } from '../dashboard/StockDistributionPieChart';
import { Alert, AlertDescription, AlertTitle } from '../ui/alert';
import { MobilePageSkeleton } from './MobilePageSkeleton';
import type { ValidatedBookingDraft } from '../../utils/orderValidation';
import { StockActionPopup, type ActiveStockAnimState } from './StockActionPopup';
import {
  STOCK_ANIM_DURATION_MS,
  STOCK_ANIM_EASE,
  STOCK_TONE_TOKENS,
  formatStockTransitionTicket,
  getStockActionAnimSpec,
  isStockAnimActionKey,
  resolveStockAssetAnimAction,
  type ConditionLedgerLabel,
  type StockAnimActionKey,
  type StockCountSnapshot,
} from '../../utils/stockActionAnimation';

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
  isLoading?: boolean;
  sampleChats?: MobileSampleChatOption[];
  toast?: { type: 'success' | 'error' | 'loading'; message: string } | null;
  onShowToast?: (type: 'success' | 'error' | 'loading', message: string) => void;
  onUpdateOrderStatus: (orderId: string, newStatus: OrderStatus) => void;
  onOpenReturnModal: (order: OrderRecord) => void;
  onOpenCustomerCatalog: () => void;
  onOpenAddModal?: () => void;
  onUpdateCondition?: (
    item: OutdoorEquipment,
    action: MobileConditionAction
  ) => void | boolean | Promise<boolean>;
  onAdjustTotalAsset?: (targetId: string, delta: number) => void | boolean | Promise<boolean>;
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
    label: 'Contoh 1 · Rudi Hartono',
    text: `Nama: Rudi Hartono
Tanggal ambil: besok
1. Carrier 60L 2 buah
2. Hammock x1
3. 3x Matras`,
  },
  {
    label: 'Contoh 2 · Sari',
    text: `Nama: Sari
Tgl ambil: sabtu
- keril 60L 2x
- sb polar dua
- kompor portable`,
  },
  {
    label: 'Contoh 3 · Budi Santoso',
    text: `Atas nama: Budi Santoso
Tanggal ambil: 12/12/2026
1) flysheet (3x3) x1
2) headlamp 4 pcs
3) golok x1`,
  },
];

export const MobileAppView: React.FC<MobileAppViewProps> = ({
  orders,
  equipmentList,
  detailedStocks = [],
  isLoading = false,
  sampleChats = DEFAULT_MOBILE_SAMPLE_CHATS,
  toast,
  onShowToast,
  onUpdateOrderStatus,
  onOpenReturnModal,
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
  const prevTabRef = useRef<'beranda' | 'pesanan' | 'stok' | 'profil'>('beranda');
  const [isTabTransitioning, startTabTransition] = useTransition();
  const [optimisticNavTab, setOptimisticNavTab] = useState<'beranda' | 'pesanan' | 'stok' | 'profil' | null>(null);
  const displayNavTab = isTabTransitioning && optimisticNavTab ? optimisticNavTab : activeTab;

  const handleSelectBottomTab = (id: 'beranda' | 'pesanan' | 'stok' | 'profil') => {
    setOptimisticNavTab(id);
    setIsQuickOrderOpen(false);
    setBerandaReturnTab('beranda');
    if (id === 'beranda') {
      setBerandaTab('all');
    }
    startTabTransition(() => {
      setActiveTab(id);
    });
  };
  const [berandaTab, setBerandaTab] = useState<'all' | 'master' | 'insight' | 'rekap'>('all');
  const [berandaReturnTab, setBerandaReturnTab] = useState<'beranda' | 'pesanan' | 'stok'>('beranda');
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'xlsx' | null>(null);
  const [dsExportFeedback, setDsExportFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);

  const openBerandaSubTab = (
    sub: 'master' | 'insight' | 'rekap',
    fromTab: 'beranda' | 'pesanan' | 'stok' = 'beranda'
  ) => {
    setBerandaReturnTab(fromTab);
    setBerandaTab(sub);
    setActiveTab('beranda');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeBerandaSubTab = () => {
    const returnTarget = berandaReturnTab;
    setBerandaTab('all');
    setBerandaReturnTab('beranda');
    if (returnTarget !== 'beranda') {
      setActiveTab(returnTarget);
    }
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDownloadDsExport = async (format: 'pdf' | 'xlsx') => {
    if (exportingFormat !== null) return;
    setExportingFormat(format);
    setDsExportFeedback(null);
    try {
      const [res, exportModule] = await Promise.all([
        exportsApi.exportOrders(),
        import('../../utils/orderExport'),
      ]);
      const equipmentNameById = new Map<number, string>();
      equipmentList.forEach((eq) => {
        const numId = Number(eq.id);
        if (Number.isFinite(numId) && numId > 0) {
          equipmentNameById.set(numId, eq.name);
        }
      });
      const dateStamp = new Date().toISOString().slice(0, 10);
      if (format === 'pdf') {
        const blob = exportModule.createOrdersPdfBlob(res, { equipmentNameById });
        exportModule.triggerBlobDownload(blob, `sabana-laporan-pesanan-${dateStamp}.pdf`);
        setDsExportFeedback({
          kind: 'success',
          message: `Laporan PDF (${res.meta.total_records} pesanan) berhasil diunduh.`,
        });
      } else {
        const blob = exportModule.createOrdersExcelBlob(res, { equipmentNameById });
        exportModule.triggerBlobDownload(blob, `sabana-laporan-pesanan-${dateStamp}.xlsx`);
        setDsExportFeedback({
          kind: 'success',
          message: `File Excel (${res.meta.total_records} pesanan) berhasil diunduh.`,
        });
      }
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Gagal mengekspor data pesanan dari server.';
      setDsExportFeedback({ kind: 'error', message: msg });
    } finally {
      setExportingFormat(null);
    }
  };

  const MOBILE_PRIMARY_TABS = ['beranda', 'pesanan', 'stok', 'profil'] as const;
  const BERANDA_SUB_TABS = ['all', 'master', 'insight', 'rekap'] as const;
  const PESANAN_FILTERS = [
    'Semua',
    'Diajukan',
    'Disiapkan',
    'Diambil',
    'Dikembalikan',
    'Batal',
  ] as const;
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
      if (berandaTab !== 'all') {
        return;
      }
    }
    if (activeTab === 'pesanan') {
      const nextFilter = stepOrderedTab(PESANAN_FILTERS, orderFilter, 'next');
      if (nextFilter) setOrderFilter(nextFilter);
      return;
    }
    if (activeTab === 'stok') {
      if (expandedStockId) return;
      const nextCat = stepOrderedTab(STOK_CATEGORIES, selectedCategory, 'next');
      if (nextCat !== null) setSelectedCategory(nextCat);
      return;
    }
    const nextMain = stepOrderedTab(MOBILE_PRIMARY_TABS, activeTab, 'next');
    if (nextMain) {
      setActiveTab(nextMain);
      if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwipePrevTab = () => {
    if (activeTab === 'beranda') {
      if (berandaTab !== 'all') {
        closeBerandaSubTab();
        return;
      }
    }
    if (activeTab === 'pesanan') {
      const prevFilter = stepOrderedTab(PESANAN_FILTERS, orderFilter, 'prev');
      if (prevFilter) setOrderFilter(prevFilter);
      return;
    }
    if (activeTab === 'stok') {
      if (expandedStockId) {
        setExpandedStockId(null);
        setConfirmAfkir(null);
        setStockTransitionAnim(null);
        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const currentIdx = STOK_CATEGORIES.indexOf(
        selectedCategory as (typeof STOK_CATEGORIES)[number]
      );
      if (currentIdx > 0) {
        setSelectedCategory(STOK_CATEGORIES[currentIdx - 1]);
      }
      return;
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
  const orderFilterTabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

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
  const [orderDateRange, setOrderDateRange] = useState<'all' | 'today' | '7d' | '30d'>('all');
  const [orderSourceFilter, setOrderSourceFilter] = useState<
    'all' | 'customer-catalog' | 'chat-ai' | 'offline-walkin'
  >('all');
  const [isOrderFilterOpen, setIsOrderFilterOpen] = useState(false);
  const filterSheetDrag = useDraggableSheet({
    isOpen: isOrderFilterOpen,
    onClose: () => setIsOrderFilterOpen(false),
  });
  const [isStockFilterOpen, setIsStockFilterOpen] = useState(false);
  const stockFilterSheetDrag = useDraggableSheet({
    isOpen: isStockFilterOpen,
    onClose: () => setIsStockFilterOpen(false),
  });
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const guideSheetDrag = useDraggableSheet({
    isOpen: isGuideOpen,
    onClose: () => setIsGuideOpen(false),
  });
  const [pendingConfirmAction, setPendingConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);
  const ORDERS_PAGE_SIZE = 10;
  const [visibleOrderLimit, setVisibleOrderLimit] = useState(ORDERS_PAGE_SIZE);

  useEffect(() => {
    setVisibleOrderLimit(ORDERS_PAGE_SIZE);
  }, [orderFilter, orderSearchQuery, orderDateRange, orderSourceFilter]);

  useEffect(() => {
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(() => void preloadStaffAssistantPanel(), { timeout: 2500 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => void preloadStaffAssistantPanel(), 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (activeTab !== 'pesanan') return;
    const el = orderFilterTabRefs.current[orderFilter];
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [activeTab, orderFilter]);
  const [selectedRecapDate, setSelectedRecapDate] = useState(
    () => getDefaultRentalDates().pickupDate
  );
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');
  const [expandedStockId, setExpandedStockId] = useState<string | null>(null);
  const [confirmAfkir, setConfirmAfkir] = useState<'kotor' | 'rusak' | null>(null);
  const [pendingConditionAction, setPendingConditionAction] = useState<MobileConditionAction | null>(null);
  const [pendingAssetDelta, setPendingAssetDelta] = useState<1 | -1 | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());
  const [stockTransitionAnim, setStockTransitionAnim] = useState<
    (ActiveStockAnimState & { itemId: string }) | null
  >(null);
  const stockAnimSeqRef = useRef(0);
  const stockAnimTimerRef = useRef<number | null>(null);
  const [expandedOrderHistoryId, setExpandedOrderHistoryId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (stockAnimTimerRef.current !== null) {
        window.clearTimeout(stockAnimTimerRef.current);
      }
    };
  }, []);

  const snapshotStockCounts = (item: OutdoorEquipment): StockCountSnapshot => ({
    totalStock: item.totalStock,
    stockReady: item.stockReady,
    stockDirty: item.stockDirty,
    stockWashing: item.stockWashing || 0,
    stockDamaged: item.stockDamaged,
    stockRepairing: item.stockRepairing || 0,
    stockDiscarded: item.stockDiscarded || 0,
  });

  const fireStockTransitionAnim = (
    itemId: string,
    action: StockAnimActionKey,
    before: StockCountSnapshot
  ) => {
    if (stockAnimTimerRef.current !== null) {
      window.clearTimeout(stockAnimTimerRef.current);
    }
    stockAnimSeqRef.current += 1;
    setStockTransitionAnim({
      seq: stockAnimSeqRef.current,
      itemId,
      spec: getStockActionAnimSpec(action),
      ticket: formatStockTransitionTicket(action, before),
    });
    stockAnimTimerRef.current = window.setTimeout(() => {
      setStockTransitionAnim(null);
      stockAnimTimerRef.current = null;
    }, STOCK_ANIM_DURATION_MS);
  };

  const triggerStockConditionAction = async (
    item: OutdoorEquipment,
    action: MobileConditionAction
  ): Promise<boolean> => {
    if (!onUpdateCondition || pendingConditionAction || pendingAssetDelta !== null) return false;
    const before = snapshotStockCounts(item);
    setPendingConditionAction(action);
    try {
      const ok = await onUpdateCondition(item, action);
      if (ok === false) return false;
      if (isStockAnimActionKey(action)) {
        fireStockTransitionAnim(item.id, action, before);
      }
      return true;
    } finally {
      setPendingConditionAction(null);
    }
  };

  const triggerStockAssetAdjust = async (item: OutdoorEquipment, delta: 1 | -1) => {
    if (!onAdjustTotalAsset || pendingAssetDelta !== null || pendingConditionAction) return;
    const before = snapshotStockCounts(item);
    setPendingAssetDelta(delta);
    try {
      const ok = await onAdjustTotalAsset(item.id, delta);
      if (ok === false) return;
      fireStockTransitionAnim(item.id, resolveStockAssetAnimAction(delta), before);
    } finally {
      setPendingAssetDelta(null);
    }
  };

  // Bottom Sheet "Tambah Pesanan" & "Asisten AI Pegawai"
  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [isBgSheetOpen, setIsBgSheetOpen] = useState(false);
  const bgSheetDrag = useDraggableSheet({
    isOpen: isBgSheetOpen,
    onClose: () => setIsBgSheetOpen(false),
  });
  const [quickOrderResetSignal, setQuickOrderResetSignal] = useState(0);
  const [quickOrderInitialTab, setQuickOrderInitialTab] = useState<'ai-extract' | 'manual-walkin'>('ai-extract');
  const [quickOrderInitialChat, setQuickOrderInitialChat] = useState('');

  const mainSwipeHandlers = useHorizontalSwipe({
    onSwipeNext: handleSwipeNextTab,
    onSwipePrev: handleSwipePrevTab,
    enabled:
      !isQuickOrderOpen &&
      !isAssistantOpen &&
      !isReceiptCheckOpen &&
      !isOrderFilterOpen &&
      !isStockFilterOpen &&
      !isGuideOpen &&
      !isBgSheetOpen &&
      !pendingConfirmAction,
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
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [stylePreset, setStylePreset] = useState<StylePreset>(() => readStylePreset());
  const isAppleIos = isAppleIosPreset(stylePreset);
  const isAppleIosDark = stylePreset === 'apple-ios-dark';
  const isMountainGlass = isMountainGlassPreset(stylePreset);
  const isMountainGlassDark = stylePreset === 'mountain-glass-dark';
  const isCardy = isMountainGlass || isAppleIos;
  const isCardyDark = false;
  const isDarkPreset = isDarkStylePreset(stylePreset);
  const isModernDark = isMountainGlassDark || isAppleIosDark;
  const chartVariant: 'default' | 'cardy' | 'mountain-glass' | 'mountain-glass-dark' | 'apple-ios' | 'apple-ios-dark' =
    isAppleIos
      ? isAppleIosDark
        ? 'apple-ios-dark'
        : 'apple-ios'
      : isMountainGlass
        ? isMountainGlassDark
          ? 'mountain-glass-dark'
          : 'mountain-glass'
        : isCardy
          ? 'cardy'
          : 'default';

  // Admin Background Image Customization State
  const [adminBg, setAdminBg] = useState<AdminBackgroundConfig>(() => readAdminBackground());
  const [customBgUrlInput, setCustomBgUrlInput] = useState('');
  const [isUploadingBg, setIsUploadingBg] = useState(false);
  const bgFileInputRef = useRef<HTMLInputElement | null>(null);

  const activeBerandaBgUrl = useMemo(() => resolveAdminBackgroundUrl(adminBg), [adminBg]);
  const activeSageBgUrl = adminBg.applyToAllPages
    ? activeBerandaBgUrl
    : '/assets/sage-cream-bg.jpg';

  const updateAdminBg = (next: AdminBackgroundConfig, toastMsg?: string) => {
    const saved = saveAdminBackground(next);
    if (!saved) {
      onShowToast?.(
        'error',
        'Ukuran gambar terlalu besar untuk disimpan di browser. Pilih gambar lain yang lebih ringan.'
      );
      return;
    }
    setAdminBg(next);
    if (toastMsg) {
      onShowToast?.('success', toastMsg);
    }
  };

  const handleBgFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onShowToast?.('error', 'File harus berupa gambar (JPG, PNG, atau WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      onShowToast?.('error', 'Ukuran file gambar maksimal 10 MB.');
      return;
    }

    setIsUploadingBg(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 1280, 0.82);
      updateAdminBg(
        {
          presetId: 'custom-upload',
          customUrl: dataUrl,
          applyToAllPages: adminBg.applyToAllPages,
        },
        'Foto latar admin berhasil diterapkan.'
      );
    } catch (err) {
      onShowToast?.(
        'error',
        err instanceof Error ? err.message : 'Gagal memproses gambar dari perangkat.'
      );
    } finally {
      setIsUploadingBg(false);
    }
  };

  const handleApplyCustomBgUrl = () => {
    const trimmed = customBgUrlInput.trim();
    if (!trimmed || !(trimmed.startsWith('https://') || trimmed.startsWith('/assets/')) || !isValidBackgroundUrl(trimmed)) {
      onShowToast?.('error', 'Masukkan URL gambar valid diawali https:// atau /assets/.');
      return;
    }
    updateAdminBg(
      {
        presetId: 'custom-url',
        customUrl: trimmed,
        applyToAllPages: adminBg.applyToAllPages,
      },
      'URL gambar latar berhasil diterapkan.'
    );
    setCustomBgUrlInput('');
  };

  const handleSelectStyle = (next: StylePreset) => {
    saveStylePreset(next);
    applyStylePreset(next);
    setStylePreset(next);
  };

  const handleSaveProfileName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = profileNameDraft.trim();
    if (trimmed.length < 2 || !currentUser || isSavingProfile) return;

    setIsSavingProfile(true);
    try {
      const updatedUser = await authApi.updateProfile(trimmed);
      updateSessionUserName(updatedUser.name);
      onLogin?.({
        username: updatedUser.username || currentUser.username || currentUser.email || 'pegawai',
        name: updatedUser.name,
        role: currentUser.role,
      });
      setIsEditingProfile(false);
      setProfileSaveFeedback('Nama profil berhasil disimpan permanen');
      setTimeout(() => setProfileSaveFeedback(null), 3000);
    } catch (error) {
      onShowToast?.(
        'error',
        error instanceof Error ? error.message : 'Gagal menyimpan nama profil ke server.'
      );
    } finally {
      setIsSavingProfile(false);
    }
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

  const [serverRecapData, setServerRecapData] = useState<DailyRecapDataDTO | null>(null);
  const [masterTopItems, setMasterTopItems] = useState<DashboardSummaryDTO['alat_terlaris'] | null>(null);
  const [isLoadingMasterTop, setIsLoadingMasterTop] = useState(false);

  useEffect(() => {
    if (activeTab !== 'beranda' || berandaTab !== 'master') return;
    let cancelled = false;
    setIsLoadingMasterTop(true);
    dashboardApi
      .getSummary()
      .then((res) => {
        if (!cancelled) setMasterTopItems(res.data.alat_terlaris);
      })
      .catch(() => {
        if (!cancelled) setMasterTopItems((prev) => prev ?? []);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingMasterTop(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, berandaTab]);

  useEffect(() => {
    if (isMockOrders()) return;
    if (activeTab !== 'beranda' || berandaTab !== 'rekap') return;
    let cancelled = false;
    ordersApi
      .getDailyRecapData(selectedRecapDate)
      .then((res) => {
        if (!cancelled) setServerRecapData(res);
      })
      .catch(() => {
        // Fallback ke komputasi lokal jika endpoint rekap gagal diakses sementara
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab, berandaTab, selectedRecapDate, orders]);

  const dailyRecap = useMemo(() => {
    const localRecap = computeDailyRecap(orders, resolvedDetailedStocks, selectedRecapDate);
    if (!serverRecapData || serverRecapData.date !== selectedRecapDate) {
      return localRecap;
    }

    const ordersById = new Map(orders.map((ord) => [ord.id, ord]));
    const toRecapOrder = (summary: OrderSummaryDTO): OrderRecord => {
      const matched = ordersById.get(summary.id);
      if (matched) return matched;
      const pickupDate = String(summary.pickup_date || '').slice(0, 10);
      const returnDate = String(summary.return_date || '').slice(0, 10);
      const mappedStatus = toOrderStatus(summary.status);
      return {
        id: summary.id,
        receiptCode: summary.id,
        customerName: summary.customer_name,
        customerPhone: summary.customer_phone,
        customerOrigin: summary.customer_origin === 'JOGJA' ? 'Jogja' : 'Luar Jogja',
        pickupDate,
        returnDate,
        rentalDays: 1,
        paymentMethod: 'Tunai',
        items: [],
        totalAmount: summary.total_cost,
        status: mappedStatus,
        source: toOrderSource(summary.source),
        paymentRecorded: mappedStatus === 'Diambil' || mappedStatus === 'Dikembalikan',
        isOverdue: summary.is_overdue,
        createdAt: summary.created_at,
        updatedAt: summary.created_at,
      };
    };

    const disiapkan = (serverRecapData.groups?.disiapkan || []).map(toRecapOrder);
    const ambil = (serverRecapData.groups?.diambil || []).map(toRecapOrder);
    const kembali = (serverRecapData.groups?.dikembalikan || []).map(toRecapOrder);
    const terlambat = (serverRecapData.groups?.terlambat || []).map(toRecapOrder);

    return {
      ...localRecap,
      disiapkan,
      ambil,
      kembali,
      terlambat,
      totalPreparedOrders: disiapkan.length,
    };
  }, [orders, resolvedDetailedStocks, selectedRecapDate, serverRecapData]);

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

  const baseFilteredOrders = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();
    const now = new Date();
    const toIso = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const todayIso = toIso(now);
    const d7 = new Date(now);
    d7.setDate(now.getDate() - 7);
    const d7Iso = toIso(d7);
    const d30 = new Date(now);
    d30.setDate(now.getDate() - 30);
    const d30Iso = toIso(d30);

    return orders.filter((o) => {
      const matchesSearch =
        !q ||
        o.customerName.toLowerCase().includes(q) ||
        o.receiptCode.toLowerCase().includes(q);
      const matchesSource =
        orderSourceFilter === 'all' || o.source === orderSourceFilter;
      const matchesDate =
        orderDateRange === 'all'
          ? true
          : orderDateRange === 'today'
            ? o.pickupDate === todayIso || o.returnDate === todayIso
            : orderDateRange === '7d'
              ? o.pickupDate >= d7Iso
              : o.pickupDate >= d30Iso;
      return matchesSearch && matchesSource && matchesDate;
    });
  }, [orders, orderSearchQuery, orderDateRange, orderSourceFilter]);

  const filteredOrders = useMemo(() => {
    return sortOrdersByLatestActivity(
      baseFilteredOrders.filter(
        (o) => orderFilter === 'Semua' || o.status === orderFilter
      )
    );
  }, [baseFilteredOrders, orderFilter]);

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

  const pendingCount = orders.filter((o) => o.status === 'Diajukan').length;

  const openQuickOrder = (
    tab: 'ai-extract' | 'manual-walkin' = 'ai-extract',
    rawChat = ''
  ) => {
    setQuickOrderInitialTab(tab);
    setQuickOrderInitialChat(rawChat);
    setIsQuickOrderOpen(true);
  };

  const isCardyBeranda = isCardy && activeTab === 'beranda' && !isQuickOrderOpen;
  const isCardyProfil = isCardy && activeTab === 'profil' && !isQuickOrderOpen;
  const isCardySageScreen = isCardy && !isCardyBeranda && !isQuickOrderOpen;
  const isCardyQuickOrder = isCardy && isQuickOrderOpen;
  const isBrandHeader = !isQuickOrderOpen && (activeTab === 'beranda' || activeTab === 'profil');
  const isManagingStockDetail = activeTab === 'stok' && !isQuickOrderOpen && !!expandedStockId;
  const staffGreetingName = currentUser?.name || currentUser?.username || 'Admin';

  return (
    <div
      className={`min-h-dvh w-full flex justify-center ${isDarkPreset ? 'bg-[#070A09]' : 'bg-[#E9E7E1]'}`}
    >
      <div
        className={`relative w-full max-w-[430px] flex flex-col sm:shadow-[0_0_50px_rgba(0,0,0,0.22)] text-[var(--sabana-ink)] text-[14px] leading-[1.45] ${isAppleIos
          ? isAppleIosDark
            ? 'apple-ios-scope apple-ios-dark-scope '
            : 'apple-ios-scope '
          : isCardyDark
            ? 'cardy-dark-scope '
            : isMountainGlass
              ? isMountainGlassDark
                ? 'mountain-glass-scope mountain-glass-dark-scope '
                : 'mountain-glass-scope '
              : ''
          }${isCardyBeranda
            ? isAppleIos
              ? `h-dvh overflow-hidden sabana-page-${activeTab}`
              : isMountainGlass
                ? isMountainGlassDark
                  ? 'h-dvh overflow-hidden bg-[#071113]'
                  : 'h-dvh overflow-hidden bg-[#466163]'
                : isCardyDark
                  ? 'h-dvh overflow-hidden bg-[#0E110E]'
                  : 'h-dvh overflow-hidden bg-[#EAEFF3]'
            : isCardySageScreen
              ? isAppleIos
                ? `h-dvh overflow-hidden sabana-page-${activeTab}`
                : isMountainGlass
                  ? isMountainGlassDark
                    ? 'h-dvh overflow-hidden bg-[#071113]'
                    : 'h-dvh overflow-hidden bg-[#466163]'
                  : isCardyDark
                    ? 'h-dvh overflow-hidden bg-[#101310]'
                    : 'h-dvh overflow-hidden bg-[#D6DEC9]'
              : isCardyQuickOrder
                ? isAppleIos
                  ? isAppleIosDark
                    ? `h-dvh overflow-hidden sabana-page-${activeTab} text-[#F3FAF7]`
                    : `h-dvh overflow-hidden sabana-page-${activeTab} text-[#1A1B16]`
                  : isMountainGlass
                    ? isMountainGlassDark
                      ? 'h-dvh overflow-hidden mountain-glass-mesh-dark text-[#EEF6F5]'
                      : 'h-dvh overflow-hidden mountain-glass-mesh-light text-[#0D2423]'
                    : isCardyDark
                      ? 'h-dvh overflow-hidden bg-[#101310] text-[#F4F2EE]'
                      : 'h-dvh overflow-hidden bg-[#F5F3EE] text-[#141414]'
                : 'min-h-screen bg-[var(--sabana-bg)]'
          }`}
      >
        {/* Full-screen fixed background on Beranda (for non-Apple fallback themes) */}
        {isCardyBeranda && !isAppleIos && (
          <div
            aria-hidden="true"
            className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] -top-6 -bottom-24 min-h-[calc(100lvh+120px)] z-0 pointer-events-none"
          >
            {isAppleIos ? (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-300"
                  style={{ backgroundImage: `url("${activeBerandaBgUrl}")` }}
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-b ${isAppleIosDark
                    ? 'from-[#090E0C]/72 via-[#0B120F]/50 to-[#070B09]/80'
                    : 'from-[#0B1A15]/60 via-[#0B1A15]/12 to-[#F4F5F2]/18'
                    }`}
                />
              </>
            ) : isMountainGlass ? (
              <>
                <div
                  className={`absolute inset-0 ${isMountainGlassDark ? 'mountain-glass-mesh-dark' : 'mountain-glass-mesh-light'
                    }`}
                />
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-300"
                  style={{ backgroundImage: `url("${activeBerandaBgUrl}")` }}
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-b ${isMountainGlassDark
                    ? 'from-[#071113]/84 via-[#102327]/72 to-[#071113]/90'
                    : 'from-[#1A3032]/74 via-[#5E7B7D]/44 to-[#22393A]/58'
                    }`}
                />
              </>
            ) : (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-300"
                  style={{ backgroundImage: `url("${activeBerandaBgUrl}")` }}
                />
                <div
                  className={`absolute inset-0 bg-gradient-to-b ${isCardyDark
                    ? 'from-[#0C0F0C]/82 via-[#111510]/70 to-[#090B09]/92'
                    : adminBg.presetId !== 'savana'
                      ? 'from-[#F6F4F1]/68 via-[#F6F4F1]/25 to-[#141414]/25'
                      : 'from-[#F6F4F1]/40 via-transparent to-[#141414]/20'
                    }`}
                />
              </>
            )}
          </div>
        )}

        {/* Full-screen fixed background on Stok, Pesanan, and Pengaturan */}
        {isCardySageScreen && !isAppleIos && (
          <div
            aria-hidden="true"
            className="fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] -top-6 -bottom-24 min-h-[calc(100lvh+120px)] z-0 pointer-events-none"
          >
            {isAppleIos ? (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-300"
                  style={{ backgroundImage: `url("${activeSageBgUrl}")` }}
                />
                <div
                  className={`absolute inset-0 ${isAppleIosDark ? 'bg-[#0B0F0D]/82' : 'bg-[#F4F5F2]/55'
                    }`}
                />
              </>
            ) : isMountainGlass ? (
              <>
                <div
                  className={`absolute inset-0 ${isMountainGlassDark ? 'mountain-glass-mesh-dark' : 'mountain-glass-mesh-light'
                    }`}
                />
                {adminBg.applyToAllPages && (
                  <>
                    <div
                      className="absolute inset-0 bg-cover bg-center bg-no-repeat blur-xl scale-105 transition-[background-image] duration-300"
                      style={{ backgroundImage: `url("${activeSageBgUrl}")` }}
                    />
                    <div
                      className={`absolute inset-0 ${isMountainGlassDark ? 'bg-[#071113]/84' : 'bg-[#2C4446]/54'
                        }`}
                    />
                  </>
                )}
              </>
            ) : (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center bg-no-repeat transition-[background-image] duration-300"
                  style={{ backgroundImage: `url("${activeSageBgUrl}")` }}
                />
                <div
                  className={`absolute inset-0 ${isCardyDark
                    ? 'bg-[#101310]/88'
                    : adminBg.applyToAllPages
                      ? 'bg-[#F6F4F1]/48'
                      : 'bg-[#F6F4F1]/18'
                    }`}
                />
              </>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* 1. TOP BAR (Minimalist Greeting on Cardy Beranda; Brand Header on others) */}
        {/* ================================================================= */}
        {!isManagingStockDetail && (
          <header
            className={`pt-[max(0px,calc(env(safe-area-inset-top)-6px))] pb-1 min-h-[calc(42px+env(safe-area-inset-top))] px-4 w-full max-w-[430px] mx-auto flex items-center justify-between gap-2 shrink-0 relative z-30 ${isCardyBeranda
              ? 'bg-transparent'
              : isCardySageScreen
                ? isMountainGlass
                  ? 'bg-transparent border-b border-white/20'
                  : 'bg-transparent border-b border-black/8'
                : isCardyQuickOrder
                  ? isMountainGlass
                    ? isMountainGlassDark
                      ? 'bg-[#0B1C1E]/75 backdrop-blur-md border-b border-white/15'
                      : 'bg-white/20 backdrop-blur-md border-b border-white/35'
                    : 'bg-[#F5F3EE]/95 backdrop-blur-md border-b border-black/8'
                  : isCardyProfil || isCardy
                    ? 'bg-[#F6F4F1]/75 backdrop-blur-xl border-b border-black/8 sticky top-0'
                    : 'bg-[var(--sabana-bg)]/85 backdrop-blur-xl border-b border-[var(--sabana-border)] sticky top-0'
              }`}
          >
            {isCardyBeranda ? (
              isAppleIos ? (
                berandaTab === 'all' ? (
                  <div className="w-full flex flex-col pt-3 pb-1.5">
                    {/* Baris 1: Gaya Mira — Sapaan Newsreader kiri + 2 Tombol Ikon Bulat kanan */}
                    <div className="w-full flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src="/sabana-logo.svg"
                          alt="Sabana Adventure"
                          className={`w-9 h-9 rounded-full shrink-0 border shadow-2xs ${isAppleIosDark
                            ? 'border-white/15'
                            : 'border-black/[0.08]'
                            }`}
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-medium leading-none text-[var(--sabana-muted)]">
                            Selamat datang
                          </div>
                          <h1 className="font-editorial text-[21px] sm:text-[22px] font-medium tracking-[-0.01em] leading-tight truncate mt-0.5 text-[var(--sabana-ink)]">
                            {staffGreetingName}
                          </h1>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setBerandaTab('rekap')}
                          aria-label="Buka Rekap Harian"
                          title="Rekap Harian"
                          className={`apple-pressable relative w-9 h-9 rounded-full flex items-center justify-center border shadow-2xs transition-colors cursor-pointer ${isAppleIosDark
                            ? 'bg-[#141917] border-white/10 text-[#F5F4F1] hover:bg-[#1C2320]'
                            : 'bg-[#FFFFFF] border-black/[0.07] text-[#141414] hover:bg-[#FAF9F7]'
                            }`}
                        >
                          <Calendar className="w-4 h-4" />
                          {dailyRecap.terlambat.length > 0 && (
                            <span
                              aria-hidden="true"
                              className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#C22D2D]"
                            />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-2.5 pb-1.5">
                    <div className="flex justify-start">
                      <button
                        type="button"
                        onClick={closeBerandaSubTab}
                        className="apple-pressable inline-flex items-center gap-0.5 text-[13.5px] font-semibold text-[var(--sabana-primary)] hover:opacity-75 transition-opacity cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4 -ml-1" />
                        <span>
                          {berandaReturnTab === 'pesanan'
                            ? 'Pesanan'
                            : berandaReturnTab === 'stok'
                              ? 'Stok'
                              : 'Beranda'}
                        </span>
                      </button>
                    </div>
                    <div className="font-editorial text-[17px] font-medium tracking-[-0.01em] text-[var(--sabana-ink)] text-center truncate">
                      {berandaTab === 'master'
                        ? 'Master Stok'
                        : berandaTab === 'insight'
                          ? 'Insight Bisnis'
                          : 'Rekap Harian'}
                    </div>
                    <div aria-hidden="true" />
                  </div>
                )
              ) : (
                <div className="w-full flex flex-col">
                  {/* Baris 1: Logo Sabana Adventure di tengah atas */}
                  <div className={`w-full flex justify-center transition-[padding] duration-200 ${berandaTab === 'all' ? 'pt-4 pb-1.5' : 'pt-1.5 pb-1'}`}>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <img
                        src="/sabana-logo.svg"
                        alt="Sabana Adventure"
                        className="w-6 h-6 rounded-full shrink-0"
                      />
                      <div className="flex flex-col leading-none uppercase">
                        <span className={`font-sabana-brand text-[10.5px] font-normal tracking-tight ${isMountainGlass ? 'mg-on-backdrop' : 'text-[#141414]'}`}>
                          SABANA
                        </span>
                        <span className={`font-sabana-subtitle text-[8.5px] font-bold tracking-tight ${isMountainGlass ? 'mg-on-backdrop-muted' : 'text-[#57534E]'}`}>
                          ADVENTURE
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Baris 2: Sapaan besar rata tengah + Pintasan 1-Tap Asisten AI */}
                  <div className="w-full pt-2 pb-3 text-center flex flex-col items-center gap-2">
                    <h1 className={`font-display text-[28px] sm:text-[30px] leading-[1.1] font-medium tracking-[-0.03em] truncate ${isAppleIos ? 'text-[var(--sabana-muted)]' : isMountainGlass ? 'mg-on-backdrop' : 'text-[#57534E]'}`}>
                      Halo, <span className={`font-bold ${isAppleIos ? 'text-[var(--sabana-ink)]' : isMountainGlass ? 'mg-on-backdrop' : 'text-[#141414]'}`}>{staffGreetingName}</span>
                    </h1>
                    <button
                      type="button"
                      onClick={() => setIsAssistantOpen(true)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border transition-colors cursor-pointer active:scale-[0.98] ${isAppleIos
                        ? isAppleIosDark
                          ? 'bg-[#1C1C1E] border-white/12 text-[#FFFFFF] hover:bg-[#2C2C2E]'
                          : 'bg-[#FFFFFF] border-black/8 text-[#141414] hover:bg-[#FAF8F5] shadow-[0_2px_8px_rgba(20,20,20,0.04)]'
                        : isMountainGlass
                          ? isMountainGlassDark
                            ? 'bg-[#0F2426]/75 border-white/18 text-[#EAF4F2] hover:bg-[#173639]/85'
                            : 'bg-[#F0F8F7]/65 border-white/60 text-[#0D2423] hover:bg-[#FFFFFF]/80'
                          : isCardyDark
                            ? 'bg-white/10 border-white/15 text-[#F4F2EE] hover:bg-white/16'
                            : 'bg-white/75 border-black/10 text-[#141414] hover:bg-white shadow-xs'
                        }`}
                    >
                      <Sparkles className={`w-3 h-3 ${isAppleIos ? 'text-[var(--sabana-primary)]' : 'text-[#E63C3A]'}`} />
                      <span>Tanya Asisten AI</span>
                    </button>
                  </div>

                  {/* Sub-menu Beranda: tanpa tab kapsul di Overview, pakai tombol kembali saat masuk detail */}
                  {berandaTab !== 'all' && (
                    <div className="w-full pb-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={closeBerandaSubTab}
                        className={`inline-flex items-center gap-1 text-[13px] font-semibold cursor-pointer transition-opacity hover:opacity-75 ${isMountainGlass
                          ? 'mg-on-backdrop'
                          : 'text-[var(--sabana-primary)]'
                          }`}
                      >
                        <ChevronLeft className="w-4 h-4 -ml-1" />
                        <span>
                          {berandaReturnTab === 'pesanan'
                            ? 'Pesanan'
                            : berandaReturnTab === 'stok'
                              ? 'Stok'
                              : 'Beranda'}
                        </span>
                      </button>
                      <span className={`text-[12.5px] font-bold ${isMountainGlass ? 'mg-on-backdrop' : 'text-[#141414]'}`}>
                        {berandaTab === 'master'
                          ? 'Master Stok'
                          : berandaTab === 'insight'
                            ? 'Insight Bisnis'
                            : 'Rekap Harian'}
                      </span>
                    </div>
                  )}
                </div>
              )
            ) : isCardyProfil ? (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
                <div aria-hidden="true" />
                <h1 className={`font-editorial text-[22px] font-medium tracking-[-0.01em] truncate text-center ${isMountainGlass ? 'mg-on-backdrop' : 'text-[var(--sabana-ink)]'}`}>
                  Pengaturan
                </h1>
                <div className="flex justify-end">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${isMountainGlass
                    ? 'bg-white/20 backdrop-blur-md border border-white/35 mg-on-backdrop'
                    : isAppleIosDark
                      ? 'bg-[#1C1C1E] border border-white/10 text-[#8E8E93]'
                      : 'bg-[#EFEAE2] text-[#6E6A63]'
                    }`}>
                    v2.6
                  </span>
                </div>
              </div>
            ) : isBrandHeader ? (
              <>
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/sabana-logo.svg"
                    alt=""
                    aria-hidden="true"
                    className="w-8 h-8 rounded-full shrink-0"
                  />
                  <div className="flex items-baseline gap-1.5 min-w-0 uppercase truncate">
                    <span className="font-sabana-brand text-[16px] font-normal whitespace-nowrap text-[var(--sabana-ink)]">
                      SABANA
                    </span>
                    <span className="font-sabana-subtitle text-[15px] font-bold whitespace-nowrap text-[var(--sabana-muted)]">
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
                      className="relative w-9 h-9 rounded-full text-[12px] font-semibold flex items-center justify-center transition-colors cursor-pointer shrink-0 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)]"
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
                      className="min-h-[36px] px-4 py-1 rounded-full flex items-center gap-1.5 text-[12px] font-medium transition-colors cursor-pointer bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)]"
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
                      className="w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]"
                    >
                      <Monitor className="w-4 h-4 stroke-[1.6]" />
                    </button>
                  )}
                </div>
              </>
            ) : isQuickOrderOpen ? (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
                <div>
                  <button
                    type="button"
                    onClick={() => setIsQuickOrderOpen(false)}
                    aria-label="Kembali dari Tambah Pesanan"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${isCardy
                      ? 'bg-[#FFFFFF] border border-black/8 text-[#141414] hover:bg-[#FAF8F5] shadow-[0_2px_6px_rgba(0,0,0,0.04)]'
                      : 'bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)]'
                      }`}
                  >
                    <ArrowLeft className="w-4 h-4 stroke-[1.8]" />
                  </button>
                </div>
                <h1
                  className={`font-editorial text-[20px] font-medium tracking-[-0.01em] truncate text-center ${isMountainGlass
                    ? 'mg-on-backdrop'
                    : isCardy
                      ? 'text-[var(--sabana-ink)]'
                      : 'text-[var(--sabana-ink)]'
                    }`}
                >
                  Tambah Pesanan
                </h1>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setPendingConfirmAction({
                        title: 'Kosongkan Draf Pesanan?',
                        description:
                          'Seluruh teks chat AI dan isian form pesanan sementara akan dihapus.',
                        confirmLabel: 'Ya, Kosongkan',
                        onConfirm: () => setQuickOrderResetSignal((prev) => prev + 1),
                      })
                    }
                    aria-label="Kosongkan draf Tambah Pesanan"
                    title="Kosongkan draf"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${isCardy
                      ? 'bg-[#FFFFFF] border border-black/8 text-[#57534E] hover:text-[#E63C3A] shadow-[0_2px_6px_rgba(0,0,0,0.04)]'
                      : 'bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[#E63C3A]'
                      }`}
                  >
                    <Trash2 className="w-4 h-4 stroke-[1.75]" />
                  </button>
                </div>
              </div>
            ) : activeTab === 'pesanan' ? (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
                <div aria-hidden="true" />
                <h1 className={`font-editorial text-[22px] font-medium tracking-[-0.01em] truncate text-center ${isMountainGlass ? 'mg-on-backdrop' : 'text-[var(--sabana-ink)]'}`}>
                  Kelola Pesanan
                </h1>
                <div className="flex justify-end">
                  {!isAppleIos && (
                    <button
                      type="button"
                      onClick={() => openQuickOrder('ai-extract')}
                      aria-label="Catat Pesanan Baru"
                      title="Catat Pesanan"
                      className={`apple-pressable w-9 h-9 rounded-full flex items-center justify-center border transition-colors cursor-pointer shrink-0 ${isAppleIos
                        ? isAppleIosDark
                          ? 'bg-[#141917] border-white/12 text-[#F5F4F1] hover:bg-[#1C2320]'
                          : 'bg-[#FFFFFF] border-black/[0.08] text-[#141414] hover:bg-[#FAF9F7] shadow-2xs'
                        : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-ink)]'
                        }`}
                    >
                      <Plus className="w-4 h-4 stroke-[2.2]" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 w-full">
                <div aria-hidden="true" />
                <h1 className={`font-editorial text-[22px] font-medium tracking-[-0.01em] truncate text-center ${isMountainGlass ? 'mg-on-backdrop' : 'text-[var(--sabana-ink)]'}`}>
                  Kelola Stok
                </h1>
                <div aria-hidden="true" />
              </div>
            )}
          </header>
        )}

        {/* Floating Alert Toast Notification */}
        {toast && (
          <div
            className={`fixed inset-x-0 max-w-[406px] mx-auto z-[70] pointer-events-none ${isCardyBeranda
              ? 'top-[calc(10.5rem+env(safe-area-inset-top))]'
              : isManagingStockDetail
                ? 'top-[calc(1rem+env(safe-area-inset-top))]'
                : 'top-[calc(4.5rem+env(safe-area-inset-top))]'
              }`}
          >
            <Alert
              role="status"
              variant={
                toast.type === 'error'
                  ? 'destructive'
                  : toast.type === 'success'
                    ? 'success'
                    : 'default'
              }
              className={`rounded-[16px] shadow-[0_14px_34px_rgba(20,20,20,0.22)] backdrop-blur-xl font-medium ${toast.type === 'error'
                ? '!bg-[#FEF2F2]/96 !text-[#991B1B] !border-[#FCA5A5] [&>svg]:!text-[#DC2626]'
                : toast.type === 'success'
                  ? '!bg-[#ECFDF5]/96 !text-[#065F46] !border-[#6EE7B7] [&>svg]:!text-[#059669]'
                  : '!bg-[#141414]/95 !text-[#FFFFFF] !border-white/15 [&>svg]:!text-[#FF6B68]'
                }`}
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
        <motion.main
          {...mainSwipeHandlers}
          animate={
            prefersReducedMotion
              ? undefined
              : isOrderFilterOpen || isStockFilterOpen || isGuideOpen || isBgSheetOpen || Boolean(pendingConfirmAction)
                ? { scale: 0.965, opacity: 0.88 }
                : { scale: 1, opacity: 1 }
          }
          transition={APPLE_SPRING_DEFAULT}
          style={
            isCardyBeranda || isCardySageScreen || isCardyQuickOrder
              ? {
                WebkitMaskImage: 'linear-gradient(to bottom, transparent 0px, black 10px, black 100%)',
                maskImage: 'linear-gradient(to bottom, transparent 0px, black 10px, black 100%)',
              }
              : undefined
          }
          className={`relative z-10 flex-1 w-full max-w-[430px] mx-auto px-4 ${isQuickOrderOpen
            ? 'pb-[calc(1rem+env(safe-area-inset-bottom))]'
            : 'pb-[calc(5.5rem+env(safe-area-inset-bottom))]'
            } ${isCardyBeranda || isCardySageScreen || isCardyQuickOrder ? 'overflow-y-auto overflow-x-hidden scrollbar-none' : ''
            } ${isCardyBeranda
              ? 'pt-1'
              : isManagingStockDetail
                ? 'pt-[calc(0.5rem+env(safe-area-inset-top))]'
                : 'pt-2'
            }`}
        >
          <motion.div
            key={isQuickOrderOpen ? 'quick-order' : activeTab}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: (MOBILE_PRIMARY_TABS.indexOf(activeTab) >= MOBILE_PRIMARY_TABS.indexOf(prevTabRef.current) ? 1 : -1) * 20 }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={APPLE_SPRING_DEFAULT}
            onAnimationComplete={() => {
              prevTabRef.current = activeTab;
            }}
            className="space-y-4"
          >
            {isQuickOrderOpen ? (
              <React.Suspense
                fallback={
                  <div className="py-12 text-center text-xs font-medium opacity-75">
                    Memuat form pesanan...
                  </div>
                }
              >
                <MobileQuickOrderSheet
                  isOpen={isQuickOrderOpen}
                  initialTab={quickOrderInitialTab}
                  resetSignal={quickOrderResetSignal}
                  initialRawChat={quickOrderInitialChat}
                  isDark={isModernDark}
                  onClose={() => {
                    setIsQuickOrderOpen(false);
                    setQuickOrderInitialChat('');
                  }}
                  onOpenAssistant={() => setIsAssistantOpen(true)}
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
              </React.Suspense>
            ) : isLoading ? (
              <MobilePageSkeleton tab={activeTab} isDark={isAppleIosDark} />
            ) : (
              <>
                {/* =============================================================== */}
                {/* TAB 1: BERANDA (1 Halaman Penuh: Insight + Master Stok + Rekap) */}
                {/* =============================================================== */}
                {activeTab === 'beranda' && (() => {
                  const revenueByDate = new Map<
                    string,
                    { total: number; catalog: number; chatAi: number; walkin: number }
                  >();
                  orders
                    .filter((o) => o.status !== 'Batal')
                    .forEach((o) => {
                      const key = o.pickupDate || 'Lainnya';
                      const bucket = revenueByDate.get(key) || {
                        total: 0,
                        catalog: 0,
                        chatAi: 0,
                        walkin: 0,
                      };
                      bucket.total += o.totalAmount;
                      if (o.source === 'katalog-online') {
                        bucket.catalog += o.totalAmount;
                      } else if (o.source === 'chat-ai') {
                        bucket.chatAi += o.totalAmount;
                      } else {
                        bucket.walkin += o.totalAmount;
                      }
                      revenueByDate.set(key, bucket);
                    });
                  const trendEntries = Array.from(revenueByDate.entries())
                    .sort(([a], [b]) => a.localeCompare(b))
                    .slice(-7);

                  const stokDisewa = overview.totalPrepared + overview.totalInUse;
                  const stokRusak = overview.totalDamaged + overview.totalRepairing;
                  const maxMasterTopUnit = Math.max(
                    1,
                    ...(masterTopItems ?? []).map((item) => item.unit_disewa)
                  );
                  const masterTopItemsCard = (
                    <div
                      className={`rounded-[22px] border p-4 space-y-3 ${isAppleIos
                        ? isAppleIosDark
                          ? 'mira-ambient-card border-white/[0.08] shadow-[0_4px_16px_rgba(0,0,0,0.35)] text-[#F5F4F1]'
                          : 'mira-ambient-card border-black/[0.06] shadow-[0_2px_10px_rgba(20,20,20,0.04)] text-[#141414]'
                        : 'bg-[#F6F4F1]/82 backdrop-blur-md border-white/60 shadow-[0_8px_24px_rgba(0,0,0,0.08)] text-[#141414]'
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={
                            isAppleIos
                              ? 'font-editorial text-[17px] font-medium text-[var(--sabana-ink)]'
                              : 'text-[13.5px] font-bold text-[#141414]'
                          }
                        >
                          Alat Teratas
                        </span>
                        <span className="text-[10.5px] font-medium text-[var(--sabana-muted)]">
                          30 hari terakhir
                        </span>
                      </div>
                      {isLoadingMasterTop && masterTopItems === null ? (
                        <div className="space-y-2.5">
                          {[0, 1, 2].map((idx) => (
                            <div
                              key={idx}
                              className={`h-10 rounded-[12px] mira-skeleton ${isAppleIosDark ? 'mira-skeleton-dark' : ''}`}
                            />
                          ))}
                        </div>
                      ) : !masterTopItems || masterTopItems.length === 0 ? (
                        <p className="text-[11.5px] text-[var(--sabana-muted)]">
                          Belum ada alat disewa dalam 30 hari terakhir.
                        </p>
                      ) : (
                        <ol className="space-y-3">
                          {masterTopItems.map((item, idx) => {
                            const matchedActiveEq = equipmentList.find((eq) => eq.id === item.id_alat);
                            return (
                              <li key={item.id_alat}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (matchedActiveEq) {
                                      setExpandedStockId(item.id_alat);
                                      setActiveTab('stok');
                                    } else {
                                      onShowToast?.(
                                        'error',
                                        `${item.nama_alat} sedang berstatus nonaktif di daftar stok.`
                                      );
                                    }
                                  }}
                                  className="w-full text-left space-y-1.5 cursor-pointer hover:opacity-85 transition-opacity"
                                >
                                  <div className="flex items-baseline justify-between gap-2 text-[12px]">
                                    <span className="min-w-0 truncate text-[var(--sabana-ink)]">
                                      <span className="font-bold mr-2 text-[var(--sabana-muted)] tabular-nums">
                                        {idx + 1}
                                      </span>
                                      {item.nama_alat}
                                    </span>
                                    <span className="shrink-0 tabular-nums font-semibold text-[var(--sabana-ink)]">
                                      {item.unit_disewa} unit
                                    </span>
                                  </div>
                                  <div
                                    className={`h-1.5 rounded-full overflow-hidden ${isAppleIosDark ? 'bg-white/12' : 'bg-black/8'
                                      }`}
                                  >
                                    <div
                                      className="h-full rounded-full mira-bar-gradient"
                                      style={{ width: `${(item.unit_disewa / maxMasterTopUnit) * 100}%` }}
                                    />
                                  </div>
                                  <div className="text-[10.5px] text-[var(--sabana-muted)] tabular-nums truncate">
                                    {item.kategori} &middot; {item.jumlah_pesanan} pesanan &middot; {formatRupiah(item.pendapatan)}
                                    {!matchedActiveEq ? ' · Nonaktif' : ''}
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ol>
                      )}
                    </div>
                  );

                  const recapCount = dailyRecap.totalPreparedOrders + dailyRecap.terlambat.length;

                  return (
                    <div className="space-y-4">
                      {/* Sub-menu Beranda (untuk mode non-cardy; di mode cardy menyatu dengan header) */}
                      {!isCardyBeranda && (
                        <div
                          role="tablist"
                          aria-label="Sub-menu Beranda"
                          className="-mx-4 px-4 pr-5 pt-1 flex items-center justify-between gap-3.5 overflow-x-auto border-b border-[var(--sabana-border)] scrollbar-none snap-x"
                        >
                          {(
                            [
                              { id: 'all', label: 'Overview' },
                              { id: 'master', label: 'Master Stok' },
                              { id: 'insight', label: 'Insight Bisnis' },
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
                                className={`pb-2.5 text-[12.5px] whitespace-nowrap shrink-0 snap-start border-b-2 flex items-center gap-1.5 transition-colors cursor-pointer ${isActive
                                  ? isCardy
                                    ? 'border-[#E63C3A] text-[#141414] font-bold'
                                    : 'border-[var(--sabana-growth)] text-[var(--sabana-ink)] font-semibold'
                                  : isCardy
                                    ? 'border-transparent text-[#57534E] hover:text-[#141414] font-medium'
                                    : 'border-transparent text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)] font-medium'
                                  }`}
                              >
                                <span>{tab.label}</span>
                                {'count' in tab && (tab.count ?? 0) > 0 && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums leading-none ${isCardy
                                      ? 'bg-[#141414] text-[#FFFFFF]'
                                      : 'bg-[var(--sabana-primary-light)] text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                                      }`}
                                  >
                                    {tab.count}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div className="space-y-4">

                        {/* TAB OVERVIEW: TENANG & RINGKAS (Detail lengkap ada di tab Master Produk / Insight / Rekap Harian) */}
                        {berandaTab === 'all' && (() => {
                          const totalAssetSafe = Math.max(1, overview.totalAsset);
                          const pctReady = Math.round((overview.totalReady / totalAssetSafe) * 100);
                          const pctInUse = Math.round((stokDisewa / totalAssetSafe) * 100);
                          const pctMaint = Math.max(0, 100 - pctReady - pctInUse);
                          const maintenanceCount = overview.totalDirty + overview.totalWashing + stokRusak;

                          const lateIds = new Set(dailyRecap.terlambat.map((o) => o.id));
                          const runningOrdersAll = [
                            ...dailyRecap.terlambat.map((o) => ({ order: o, urgent: true })),
                            ...orders
                              .filter(
                                (o) =>
                                  !lateIds.has(o.id) &&
                                  (o.status === 'Diajukan' || o.status === 'Disiapkan' || o.status === 'Diambil')
                              )
                              .map((o) => ({ order: o, urgent: false })),
                          ];
                          const urgentRecapOrders = runningOrdersAll.slice(0, 5);

                          if (isAppleIos) {
                            const availPct = Math.min(100, Math.max(0, Math.round(overview.availabilityRate)));
                            const afterHeroSlotNode = (
                              <div className="space-y-3.5">
                                {/* 1. 4 QUICK ACTIONS GAYA MIRA */}
                                <div className="grid grid-cols-4 gap-2">
                                  <button
                                    type="button"
                                    aria-label="Catat Pesanan"
                                    title="Catat Pesanan"
                                    onClick={() => openQuickOrder('ai-extract')}
                                    className={`apple-pressable rounded-[18px] py-3 px-1.5 flex flex-col items-center justify-center gap-2 border cursor-pointer transition-colors ${isAppleIosDark
                                      ? 'bg-[#141917] border-white/[0.08] text-[#F5F4F1] hover:bg-[#1C2320]'
                                      : 'bg-[#FFFFFF] border-black/[0.06] text-[#141414] hover:bg-[#FAF9F7] shadow-[0_2px_8px_rgba(20,20,20,0.03)]'
                                      }`}
                                  >
                                    <Plus className="w-[21px] h-[21px] stroke-[1.85]" />
                                    <span className="text-[11.5px] font-semibold leading-none whitespace-nowrap">
                                      Catat
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    aria-label="Rekap Harian"
                                    title="Rekap Harian"
                                    onClick={() => setBerandaTab('rekap')}
                                    className={`apple-pressable relative rounded-[18px] py-3 px-1.5 flex flex-col items-center justify-center gap-2 border cursor-pointer transition-colors ${isAppleIosDark
                                      ? 'bg-[#141917] border-white/[0.08] text-[#F5F4F1] hover:bg-[#1C2320]'
                                      : 'bg-[#FFFFFF] border-black/[0.06] text-[#141414] hover:bg-[#FAF9F7] shadow-[0_2px_8px_rgba(20,20,20,0.03)]'
                                      }`}
                                  >
                                    <Calendar className="w-[21px] h-[21px] stroke-[1.85]" />
                                    <span className="text-[11.5px] font-semibold leading-none whitespace-nowrap">
                                      Rekap
                                    </span>
                                    {dailyRecap.terlambat.length > 0 && (
                                      <span className="absolute top-1.5 right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#C22D2D] text-white text-[9px] font-bold tabular-nums flex items-center justify-center">
                                        {dailyRecap.terlambat.length}
                                      </span>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    aria-label="Master Stok"
                                    title="Master Stok"
                                    onClick={() => setBerandaTab('master')}
                                    className={`apple-pressable rounded-[18px] py-3 px-1.5 flex flex-col items-center justify-center gap-2 border cursor-pointer transition-colors ${isAppleIosDark
                                      ? 'bg-[#141917] border-white/[0.08] text-[#F5F4F1] hover:bg-[#1C2320]'
                                      : 'bg-[#FFFFFF] border-black/[0.06] text-[#141414] hover:bg-[#FAF9F7] shadow-[0_2px_8px_rgba(20,20,20,0.03)]'
                                      }`}
                                  >
                                    <Package className="w-[21px] h-[21px] stroke-[1.85]" />
                                    <span className="text-[11.5px] font-semibold leading-none whitespace-nowrap">
                                      Master
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    aria-label="Insight Bisnis"
                                    title="Insight Bisnis"
                                    onClick={() => setBerandaTab('insight')}
                                    className={`apple-pressable rounded-[18px] py-3 px-1.5 flex flex-col items-center justify-center gap-2 border cursor-pointer transition-colors ${isAppleIosDark
                                      ? 'bg-[#141917] border-white/[0.08] text-[#F5F4F1] hover:bg-[#1C2320]'
                                      : 'bg-[#FFFFFF] border-black/[0.06] text-[#141414] hover:bg-[#FAF9F7] shadow-[0_2px_8px_rgba(20,20,20,0.03)]'
                                      }`}
                                  >
                                    <Sparkles className="w-[21px] h-[21px] stroke-[1.85]" />
                                    <span className="text-[11.5px] font-semibold leading-none whitespace-nowrap">
                                      Insight
                                    </span>
                                  </button>
                                </div>

                                {/* 2. KARTU REKOMENDASI EDITORIAL (Sabana menyarankan) */}
                                <DsBusinessInsightPanel
                                  compact
                                  cardy
                                  variant={chartVariant}
                                  mode="overview-recap"
                                  onOpenDetail={() => setBerandaTab('insight')}
                                />

                                {/* 3. BANNER PROGRES STOK BERSIH GAYA MIRA */}
                                <button
                                  type="button"
                                  onClick={() => setBerandaTab('master')}
                                  className={`apple-pressable w-full text-left rounded-[22px] mira-ambient-card border px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors ${isAppleIosDark
                                    ? 'border-white/[0.08] text-[#F5F4F1] shadow-[0_4px_16px_rgba(0,0,0,0.35)] hover:bg-[#1A211E]'
                                    : 'border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)] hover:bg-[#FFFFFF]'
                                    }`}
                                >
                                  <div className="min-w-0">
                                    <div className="text-[14px] font-semibold leading-tight">
                                      Ketersediaan Stok
                                    </div>
                                    <div
                                      className={`text-[11.5px] tabular-nums mt-0.5 truncate ${isAppleIosDark ? 'text-[#8E9893]' : 'text-[#6E6A63]'
                                        }`}
                                    >
                                      {overview.totalReady} dari {overview.totalAsset} unit siap &middot; {dailyRecap.totalPreparedOrders} siap/ambil
                                    </div>
                                  </div>
                                  <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                                    <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90" aria-hidden="true">
                                      <circle
                                        cx="24"
                                        cy="24"
                                        r="18"
                                        fill="none"
                                        stroke={isAppleIosDark ? 'rgba(231,225,206,0.16)' : 'rgba(102,101,51,0.15)'}
                                        strokeWidth="3.5"
                                      />
                                      <circle
                                        cx="24"
                                        cy="24"
                                        r="18"
                                        fill="none"
                                        stroke={isAppleIosDark ? '#9BA02A' : '#666533'}
                                        strokeWidth="3.5"
                                        strokeLinecap="round"
                                        pathLength={100}
                                        strokeDasharray="100"
                                        strokeDashoffset={100 - availPct}
                                      />
                                    </svg>
                                    <span
                                      className={`absolute text-[11px] font-bold tabular-nums ${isAppleIosDark ? 'text-[#E7E1CE]' : 'text-[#2E1F14]'
                                        }`}
                                    >
                                      {availPct}%
                                    </span>
                                  </div>
                                </button>
                              </div>
                            );

                            return (
                              <div className="pt-1.5 space-y-3.5">
                                <DsMonitoringDashboard
                                  variant={chartVariant === 'default' ? 'cardy' : chartVariant}
                                  onOpenStockMaster={() => setBerandaTab('master')}
                                  afterHeroSlot={afterHeroSlotNode}
                                />
                              </div>
                            );
                          }

                          if (isCardy) {
                            return (
                              <div className="pt-4 space-y-3.5 text-[#141414]">
                                {/* Baris 1: Bento 2 Kolom (Sesuai Referensi Warna) */}
                                <div className="grid grid-cols-2 gap-3.5 items-stretch">
                                  {/* Kiri: Warm Olive-Charcoal / Smoked Alpine Frosted Glass STOK SIAP + Dot-Matrix + 3 Pills */}
                                  <div
                                    className={`min-h-[272px] rounded-[26px] backdrop-blur-xl border p-4 flex flex-col justify-between ${isMountainGlass
                                      ? isMountainGlassDark
                                        ? 'bg-[#0A1C1F]/78 border-[#2DD4BF]/25 text-[#EEF6F5] mg-preserve-white-text shadow-[0_14px_34px_rgba(0,0,0,0.4)]'
                                        : 'bg-[#0D2625]/66 border-white/30 text-[#F4FAF9] mg-preserve-white-text shadow-[0_14px_32px_rgba(8,24,24,0.24)]'
                                      : 'bg-[#252420]/68 border-white/25 text-[#F6F4F1] shadow-[0_14px_32px_rgba(0,0,0,0.2)]'
                                      }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setBerandaTab('master')}
                                      className="text-left cursor-pointer group"
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#F6F4F1]">
                                          STOK SIAP
                                        </span>
                                        {/* Decorative 6x3 Dot-Matrix Grid */}
                                        <svg viewBox="0 0 36 18" className="w-8 h-4 text-white/35 shrink-0" aria-hidden="true">
                                          {[0, 1, 2].map((r) =>
                                            [0, 1, 2, 3, 4, 5].map((c) => (
                                              <circle
                                                key={`${r}-${c}`}
                                                cx={3 + c * 6}
                                                cy={3 + r * 6}
                                                r="1.3"
                                                fill="currentColor"
                                              />
                                            ))
                                          )}
                                        </svg>
                                      </div>
                                      <div className="font-dotmatrix text-[38px] font-bold tracking-[-0.02em] text-[#FFFFFF] leading-none mt-2.5 tabular-nums group-hover:text-[#E5E7EB] transition-colors">
                                        {overview.availabilityRate}%
                                      </div>
                                    </button>

                                    <div className="space-y-2 tabular-nums">
                                      <button
                                        type="button"
                                        onClick={() => setBerandaTab('master')}
                                        className="w-full rounded-full bg-[#111111]/92 hover:bg-[#111111] border border-white/10 px-3 py-2 flex items-center justify-center gap-2 text-[11.5px] font-semibold text-[#FFFFFF] transition-colors cursor-pointer"
                                      >
                                        <span className="w-4 h-4 rounded-full bg-[#FFFFFF] text-[#111111] flex items-center justify-center shrink-0">
                                          <CheckCircle2 className="w-3 h-3 stroke-[2.6]" />
                                        </span>
                                        <span className="truncate">Siap Sewa &middot; {overview.totalReady}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('stok')}
                                        className="w-full rounded-full bg-white/5 hover:bg-white/12 border border-white/28 px-3 py-2 flex items-center justify-center text-[11.5px] font-medium text-[#F6F4F1] transition-colors cursor-pointer"
                                      >
                                        <span className="truncate">Disewa &middot; {stokDisewa}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => setActiveTab('stok')}
                                        className="w-full rounded-full bg-white/5 hover:bg-white/12 border border-white/28 px-3 py-2 flex items-center justify-center text-[11.5px] font-medium text-[#F6F4F1] transition-colors cursor-pointer"
                                      >
                                        <span className="truncate">Cuci/Servis &middot; {maintenanceCount}</span>
                                      </button>
                                    </div>
                                  </div>

                                  {/* Kanan: 2 Stacked Frosted Cards */}
                                  <div className="flex flex-col gap-3.5 h-full">
                                    {/* Kanan Atas: Light-Top to Olive-Savannah / Frosted Alpine Card Insight Bisnis */}
                                    <button
                                      type="button"
                                      onClick={() => setBerandaTab('insight')}
                                      className={`flex-1 min-h-[129px] relative overflow-hidden text-left rounded-[26px] border p-4 flex flex-col justify-between cursor-pointer transition-all ${isMountainGlass
                                        ? isMountainGlassDark
                                          ? 'border-[#CEE8E5]/20 hover:border-[#CEE8E5]/38 shadow-[0_12px_28px_rgba(0,0,0,0.38)]'
                                          : 'border-white/54 hover:border-white/75 shadow-[0_12px_28px_rgba(10,30,29,0.16)]'
                                        : 'border-white/45 hover:border-white/70 shadow-[0_12px_28px_rgba(0,0,0,0.12)]'
                                        }`}
                                    >
                                      {!isMountainGlass && (
                                        <div
                                          aria-hidden="true"
                                          className="absolute inset-0 bg-cover bg-center scale-110 blur-[2px]"
                                          style={{ backgroundImage: `url("${activeBerandaBgUrl}")` }}
                                        />
                                      )}
                                      <div
                                        aria-hidden="true"
                                        className={`absolute inset-0 bg-gradient-to-b ${isMountainGlass
                                          ? isMountainGlassDark
                                            ? 'from-[#193539]/88 via-[#12272B]/84 to-[#091619]/95 backdrop-blur-xl'
                                            : 'from-[#EAF4F3]/56 via-[#4F7273]/58 to-[#0D2B2A]/88 backdrop-blur-xl'
                                          : isCardyDark
                                            ? 'from-[#1F251D]/84 via-[#181E16]/76 to-[#111610]/92'
                                            : 'from-[#EAE8E1]/82 via-[#B8B498]/45 to-[#4C5035]/80'
                                          }`}
                                      />
                                      <div className={`relative z-10 text-[12.5px] font-semibold ${isMountainGlass ? (isMountainGlassDark ? 'text-[#EEF6F5]' : 'text-[#0D2423]') : 'text-[#141414]'}`}>
                                        Pendapatan Hari Ini
                                      </div>
                                      {(() => {
                                        const pts =
                                          trendEntries.length === 0
                                            ? [
                                              { x: 2, y: 20 },
                                              { x: 118, y: 20 },
                                            ]
                                            : trendEntries.length === 1
                                              ? [
                                                { x: 2, y: 14 },
                                                { x: 118, y: 14 },
                                              ]
                                              : (() => {
                                                const vals = trendEntries.map(([, v]) => v.total);
                                                const minV = Math.min(...vals);
                                                const maxV = Math.max(...vals);
                                                const range = maxV - minV;
                                                return vals.map((v, i) => ({
                                                  x: 2 + (i / (vals.length - 1)) * 116,
                                                  y: range === 0 ? 14 : 22 - ((v - minV) / range) * 18,
                                                }));
                                              })();
                                        return (
                                          <svg viewBox="0 0 120 26" className="relative z-10 w-full h-[24px] my-0.5 overflow-visible drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]">
                                            <polyline
                                              points={pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}
                                              fill="none"
                                              stroke={isMountainGlassDark ? '#5EEAD4' : '#FFFFFF'}
                                              strokeWidth="2.4"
                                              strokeLinecap="round"
                                              strokeLinejoin="round"
                                            />
                                          </svg>
                                        );
                                      })()}
                                      <div className={`relative z-10 tabular-nums ${isMountainGlass ? 'mg-preserve-white-text' : ''}`}>
                                        <div className="font-display text-[18px] font-extrabold text-[#FFFFFF] leading-tight">
                                          {formatRupiah(overview.recordedRevenue)}
                                        </div>
                                        <div className="text-[11px] font-medium text-white/90 mt-0.5">
                                          Estimasi sewa hari ini
                                        </div>
                                      </div>
                                    </button>

                                    {/* Kanan Bawah: Warm Cream-Sand / Obsidian / Frosted Alpine Card Rekap Harian */}
                                    <button
                                      type="button"
                                      onClick={() => setBerandaTab('rekap')}
                                      className={`flex-1 min-h-[129px] text-left rounded-[26px] bg-gradient-to-br backdrop-blur-xl border p-4 flex flex-col justify-between cursor-pointer transition-all ${isMountainGlass
                                        ? isMountainGlassDark
                                          ? 'from-[#162D31]/74 via-[#112428]/70 to-[#0C1B1E]/78 hover:from-[#1B373C]/82 hover:to-[#102226]/84 border-[#CEE8E5]/18 text-[#EEF6F5] shadow-[0_12px_28px_rgba(0,0,0,0.38)]'
                                          : 'from-[#F4FAF9]/48 via-[#DCECEB]/34 to-[#C4DAD8]/42 hover:from-[#F4FAF9]/62 hover:to-[#C4DAD8]/56 border-white/54 text-[#0D2423] shadow-[0_10px_24px_rgba(10,30,29,0.12)]'
                                        : isCardyDark
                                          ? 'from-[#1D201C]/92 via-[#191C18]/90 to-[#141713]/92 hover:from-[#232722]/95 hover:to-[#1A1D19]/95 border-white/12 text-[#F4F2EE] shadow-[0_12px_28px_rgba(0,0,0,0.35)]'
                                          : 'from-[#F7F4EE]/86 via-[#EFE9DE]/80 to-[#E5DCCB]/86 hover:from-[#F7F4EE]/95 hover:to-[#E5DCCB]/95 border-white/75 text-[#141414] shadow-[0_10px_24px_rgba(20,20,20,0.08)]'
                                        }`}
                                    >
                                      <div className="flex items-center gap-2">
                                        <span
                                          className={`w-7 h-7 flex items-center justify-center shrink-0 ${isMountainGlass
                                            ? 'rounded-full mg-icon-badge'
                                            : `rounded-[9px] ${isCardyDark ? 'bg-white/10' : 'bg-[#E3DAC8]'}`
                                            }`}
                                        >
                                          <Package className="w-4 h-4 text-[#141414] stroke-[1.75]" />
                                        </span>
                                        <span className="text-[12.5px] font-semibold text-[#141414]">
                                          Rekap Harian
                                        </span>
                                      </div>
                                      <div className="tabular-nums space-y-0.5">
                                        <div className="flex items-baseline gap-1.5">
                                          <span className="font-display text-[18px] font-extrabold text-[#141414] leading-tight">
                                            {dailyRecap.totalPreparedOrders}
                                          </span>
                                          <span className="text-[13px] font-medium text-[#3F3E3B]">
                                            Siap/Ambil
                                          </span>
                                        </div>
                                        <div className="flex items-baseline gap-1.5">
                                          <span className="font-display text-[18px] font-extrabold text-[#141414] leading-tight">
                                            {dailyRecap.terlambat.length > 0
                                              ? dailyRecap.terlambat.length
                                              : dailyRecap.totalUnitsOut}
                                          </span>
                                          <span
                                            className={`text-[13px] font-medium ${dailyRecap.terlambat.length > 0 ? 'text-[#D93432]' : 'text-[#3F3E3B]'
                                              }`}
                                          >
                                            {dailyRecap.terlambat.length > 0 ? 'Terlambat' : 'di Luar'}
                                          </span>
                                        </div>
                                      </div>
                                    </button>
                                  </div>
                                </div>

                                <DsMonitoringDashboard
                                  variant={chartVariant === 'default' ? 'cardy' : chartVariant}
                                />

                                <DsBusinessInsightPanel
                                  compact
                                  cardy
                                  variant={chartVariant}
                                  mode="overview-recap"
                                  onOpenDetail={() => setBerandaTab('insight')}
                                />
                              </div>
                            );
                          }

                          return (
                            <div className="space-y-3">
                              {/* 1. MASTER STOK — BRIGHT SPOTLIGHT CARD (ala Hiking Explorer) */}
                              <div className="rounded-[22px] bg-[#F4F6F3] text-[#111B14] border border-[#D2DFD6] p-4 space-y-2.5 shadow-sm">
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-medium text-[#586B5E]">
                                      Master Stok Siap
                                    </div>
                                    <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                                      <span className="font-display text-[26px] font-semibold text-[#111B14] leading-none tracking-tight">
                                        {overview.availabilityRate}%
                                      </span>
                                      <span className="text-[11px] font-medium text-[#3D6F52] truncate">
                                        {overview.totalReady}/{overview.totalAsset} unit
                                      </span>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setBerandaTab('master')}
                                    aria-label="Buka Master Produk"
                                    className="w-9 h-9 rounded-full bg-[#111B14] hover:bg-[#3D6F52] text-[#F4F6F3] inline-flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                                  >
                                    <ChevronRight className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="h-1.5 w-full rounded-full bg-[#DDE7E0] overflow-hidden flex gap-0.5">
                                  {pctReady > 0 && (
                                    <div
                                      className="bg-[#3D6F52] h-full rounded-full transition-all"
                                      style={{ width: `${pctReady}%` }}
                                    />
                                  )}
                                  {pctInUse > 0 && (
                                    <div
                                      className="bg-[#8BB59B] h-full rounded-full transition-all"
                                      style={{ width: `${pctInUse}%` }}
                                    />
                                  )}
                                  {pctMaint > 0 && (
                                    <div
                                      className="bg-[#D49B35] h-full rounded-full transition-all"
                                      style={{ width: `${pctMaint}%` }}
                                    />
                                  )}
                                </div>

                                <div className="flex items-center gap-2.5 text-[11px] text-[#586B5E] tabular-nums">
                                  <span>Siap <strong className="font-semibold text-[#111B14]">{overview.totalReady}</strong></span>
                                  <span>&middot;</span>
                                  <span>Sewa <strong className="font-semibold text-[#111B14]">{stokDisewa}</strong></span>
                                  <span>&middot;</span>
                                  <span>Rawat <strong className="font-semibold text-[#B47B15]">{maintenanceCount}</strong></span>
                                </div>
                              </div>

                              {/* 2. BENTO 2-KOLOM: FRESH TRAIL GREEN (Insight) + CHARCOAL (Rekap) */}
                              <div className="grid grid-cols-2 gap-3">
                                <button
                                  type="button"
                                  onClick={() => setBerandaTab('insight')}
                                  className="text-left rounded-[22px] bg-[#3D6F52] hover:bg-[#356348] text-[#F4F6F3] p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors shadow-sm"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-medium text-[#D8ECE0]">
                                      Analitik Bisnis
                                    </span>
                                    <span className="w-6 h-6 rounded-full bg-white/15 inline-flex items-center justify-center shrink-0">
                                      <ChevronRight className="w-3.5 h-3.5 text-[#F4F6F3]" />
                                    </span>
                                  </div>

                                  <div className="min-w-0">
                                    <div className="font-display text-[17px] font-semibold text-[#F4F6F3] tabular-nums truncate">
                                      {formatRupiah(overview.totalActiveRevenue)}
                                    </div>
                                    <div className="text-[11px] text-[#D8ECE0] tabular-nums truncate mt-0.5">
                                      Lunas {formatRupiah(overview.recordedRevenue)}
                                    </div>
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => setBerandaTab('rekap')}
                                  className="text-left rounded-[22px] bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border)] p-4 flex flex-col justify-between gap-3 cursor-pointer transition-colors"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-medium text-[var(--sabana-muted)]">
                                      Rekap Harian
                                    </span>
                                    {dailyRecap.terlambat.length > 0 ? (
                                      <span className="px-1.5 py-0.5 rounded-full glass-crimson-tint text-[9px] font-semibold text-[var(--sabana-crimson)] tabular-nums">
                                        {dailyRecap.terlambat.length} telat
                                      </span>
                                    ) : (
                                      <span className="w-6 h-6 rounded-full bg-[var(--sabana-control-muted)] inline-flex items-center justify-center shrink-0">
                                        <ChevronRight className="w-3.5 h-3.5 text-[var(--sabana-ink-secondary)]" />
                                      </span>
                                    )}
                                  </div>

                                  <div className="min-w-0 tabular-nums">
                                    <div className="font-display text-[17px] font-semibold text-[var(--sabana-ink)] leading-snug">
                                      {dailyRecap.totalPreparedOrders}{' '}
                                      <span className="text-[11px] font-normal text-[var(--sabana-muted)]">siap/ambil</span>
                                    </div>
                                    <div className="text-[11px] text-[var(--sabana-muted)] truncate mt-0.5">
                                      {dailyRecap.totalUnitsOut} di luar &middot; {dailyRecap.kembali.length} retur
                                    </div>
                                  </div>
                                </button>
                              </div>

                              <DsMonitoringDashboard
                                variant={chartVariant === 'default' ? 'cardy' : chartVariant}
                              />

                              <DsBusinessInsightPanel
                                compact
                                variant={chartVariant}
                                mode="overview-recap"
                                onOpenDetail={() => setBerandaTab('insight')}
                              />

                              {/* 3. PESANAN BERJALAN — SOFT MINT ACTION CARD */}
                              <div className="rounded-[22px] bg-[#E6EFE8] text-[#111B14] border border-[#CFE0D4] p-4 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[12px] font-semibold text-[#111B14]">
                                    Pesanan Berjalan ({runningOrdersAll.length})
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab('pesanan')}
                                    className="text-[11px] font-semibold text-[#3D6F52] hover:underline cursor-pointer"
                                  >
                                    Semua &rarr;
                                  </button>
                                </div>

                                {urgentRecapOrders.length === 0 ? (
                                  <div className="py-1.5 text-[11px] text-[#4B6353] flex items-center justify-between">
                                    <span>Belum ada pesanan berjalan saat ini.</span>
                                    <button
                                      type="button"
                                      onClick={() => openQuickOrder('ai-extract')}
                                      className="px-2.5 py-1 rounded-full bg-[#111B14] text-[#F4F6F3] text-[10px] font-semibold cursor-pointer"
                                    >
                                      + Pesanan
                                    </button>
                                  </div>
                                ) : (
                                  <div className="divide-y divide-[#CFE0D4]">
                                    {urgentRecapOrders.map(({ order, urgent }) => (
                                      <button
                                        key={order.id}
                                        type="button"
                                        onClick={() => {
                                          setOrderSearchQuery(order.receiptCode);
                                          setOrderFilter('Semua');
                                          setActiveTab('pesanan');
                                        }}
                                        className="w-full py-2 first:pt-1 last:pb-0 flex items-center justify-between gap-2 text-left cursor-pointer hover:opacity-80 transition-opacity"
                                      >
                                        <div className="min-w-0">
                                          <div className="text-[12.5px] font-semibold text-[#111B14] truncate">
                                            {order.customerName}
                                          </div>
                                          <div className="text-[11px] text-[#4B6353] tabular-nums truncate">
                                            {order.receiptCode} &middot; {order.items.length} item
                                          </div>
                                        </div>
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${urgent
                                            ? 'bg-[#C22D2D] text-[#F4F6F3]'
                                            : 'bg-[#111B14] text-[#F4F6F3]'
                                            }`}
                                        >
                                          {urgent ? 'Terlambat' : order.status}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })()}

                        {/* 1. BUSINESS INSIGHT (Prediksi & Rekomendasi) */}
                        {berandaTab === 'insight' && (
                          <section className="pt-1 space-y-3.5">
                            {isAppleIos && (
                              <div className="sabana-hero-beranda rounded-[26px] p-4 text-[#FFFFFF] space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-medium text-white/80">
                                      Insight bisnis
                                    </div>
                                    <h2 className="font-editorial text-[24px] font-medium leading-tight tracking-[-0.01em] text-white mt-0.5">
                                      Prediksi &amp; Rekomendasi
                                    </h2>
                                    <p className="text-[11.5px] text-white/75 mt-0.5">
                                      Prediksi 4 minggu, rekap historis &amp; rekomendasi operasional.
                                    </p>
                                  </div>
                                  <span className="w-10 h-10 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                                    <Sparkles className="w-4.5 h-4.5 text-white" />
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center rounded-full bg-white/12 border border-white/18 px-2.5 py-1 text-[10.5px] font-semibold text-white/90">
                                    Model proyeksi
                                  </span>
                                  <span className="inline-flex items-center rounded-full bg-white/12 border border-white/18 px-2.5 py-1 text-[10.5px] font-semibold text-white/90">
                                    Rekomendasi operasional
                                  </span>
                                </div>
                              </div>
                            )}

                            <DsBusinessInsightPanel compact cardy={isCardy} variant={chartVariant} />

                            <div
                              className={`rounded-[24px] border p-4 space-y-3 ${isAppleIos
                                ? isAppleIosDark
                                  ? 'mira-ambient-card border-white/[0.08] text-[#F5F4F1] shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                                  : 'mira-ambient-card border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
                                : isMountainGlass
                                  ? isMountainGlassDark
                                    ? 'bg-[#0A1C1F]/78 border-[#2DD4BF]/25 text-[#EEF6F5] backdrop-blur-xl'
                                    : 'bg-white/65 border-white/65 text-[#0F2423] backdrop-blur-xl'
                                  : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-ink)]'
                                }`}
                            >
                              <div className="min-w-0">
                                <div className="font-editorial text-[17px] font-medium">
                                  Ekspor Laporan Pesanan
                                </div>
                                <p className="text-[11.5px] text-[var(--sabana-muted)] mt-0.5 leading-relaxed">
                                  Unduh ringkasan &amp; daftar pesanan anonim siap cetak (PDF) atau olah data (Excel).
                                </p>
                              </div>
                              <div className="grid grid-cols-2 gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadDsExport('pdf')}
                                  disabled={exportingFormat !== null}
                                  className={`apple-pressable inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full text-[11.5px] font-bold cursor-pointer transition-colors disabled:opacity-60 ${isAppleIos
                                    ? isAppleIosDark
                                      ? 'bg-[#F5F4F1] text-[#09110F] hover:opacity-90'
                                      : 'bg-[#141414] text-[#FFFFFF] hover:bg-[#2A2A2A]'
                                    : 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] hover:opacity-90'
                                    }`}
                                >
                                  {exportingFormat === 'pdf' ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <FileText className="w-3.5 h-3.5" />
                                  )}
                                  <span>{exportingFormat === 'pdf' ? 'Membuat PDF...' : 'Unduh PDF'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDownloadDsExport('xlsx')}
                                  disabled={exportingFormat !== null}
                                  className={`apple-pressable inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-full text-[11.5px] font-bold border cursor-pointer transition-colors disabled:opacity-60 ${isAppleIos
                                    ? isAppleIosDark
                                      ? 'bg-white/[0.08] text-[#F5F4F1] border-white/[0.12] hover:bg-white/[0.14]'
                                      : 'bg-[#F5F4F1] text-[#141414] border-black/[0.08] hover:bg-[#EAE7E0]'
                                    : 'bg-[var(--sabana-surface-soft)] text-[var(--sabana-ink)] border-[var(--sabana-border)] hover:opacity-90'
                                    }`}
                                >
                                  {exportingFormat === 'xlsx' ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  ) : (
                                    <FileSpreadsheet className="w-3.5 h-3.5" />
                                  )}
                                  <span>{exportingFormat === 'xlsx' ? 'Membuat Excel...' : 'Unduh Excel'}</span>
                                </button>
                              </div>
                              {dsExportFeedback && (
                                <div
                                  className={`text-[11px] font-medium px-3 py-2 rounded-xl ${dsExportFeedback.kind === 'success'
                                    ? 'bg-[var(--sabana-primary-light)] text-[var(--sabana-primary)]'
                                    : 'bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)]'
                                    }`}
                                >
                                  {dsExportFeedback.message}
                                </div>
                              )}
                            </div>
                          </section>
                        )}

                        {/* 2. MASTER DATA PRODUK */}
                        {berandaTab === 'master' && (
                          isAppleIos ? (
                            <section className="space-y-3.5 pt-1">
                              <div className="sabana-hero-stok rounded-[26px] p-4 text-[#FFFFFF] space-y-3">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-medium text-white/80">
                                      Master data
                                    </div>
                                    <h2 className="font-editorial text-[24px] font-medium leading-tight tracking-[-0.01em] text-white mt-0.5">
                                      Ringkasan Stok
                                    </h2>
                                    <p className="text-[11.5px] text-white/80 mt-0.5">
                                      {overview.totalAsset} unit aset &middot; {overview.totalReady} unit siap sewa
                                    </p>
                                  </div>
                                  <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                                    <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90" aria-hidden="true">
                                      <circle
                                        cx="24"
                                        cy="24"
                                        r="18"
                                        fill="none"
                                        stroke="rgba(231,225,206,0.28)"
                                        strokeWidth="3.5"
                                      />
                                      <circle
                                        cx="24"
                                        cy="24"
                                        r="18"
                                        fill="none"
                                        stroke="#E7E1CE"
                                        strokeWidth="3.5"
                                        strokeLinecap="round"
                                        pathLength={100}
                                        strokeDasharray="100"
                                        strokeDashoffset={100 - Math.min(100, Math.max(0, Math.round(overview.availabilityRate)))}
                                      />
                                    </svg>
                                    <span className="absolute text-[11px] font-bold tabular-nums text-[#E7E1CE]">
                                      {Math.min(100, Math.max(0, Math.round(overview.availabilityRate)))}%
                                    </span>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCategory(null);
                                    setActiveTab('stok');
                                  }}
                                  className="apple-pressable inline-flex items-center gap-1.5 rounded-full bg-white/14 border border-white/20 px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-white/20 transition-colors cursor-pointer"
                                >
                                  <span>Kelola semua stok</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <StockDistributionPieChart
                                ready={overview.totalReady}
                                inUse={stokDisewa}
                                dirty={overview.totalDirty}
                                washing={overview.totalWashing}
                                damaged={stokRusak}
                                totalAsset={overview.totalAsset}
                                availabilityRate={overview.availabilityRate}
                                compact
                                variant={chartVariant}
                                onDetailClick={() => {
                                  setSelectedCategory(null);
                                  setActiveTab('stok');
                                }}
                              />

                              {/* Ringkasan Kondisi 4 Kolom */}
                              <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
                                {[
                                  {
                                    label: 'Siap',
                                    val: overview.totalReady,
                                    cls: isAppleIosDark
                                      ? 'bg-[#34D399]/14 text-[#34D399]'
                                      : 'bg-[#1F7A72]/12 text-[#1F7A72]',
                                  },
                                  {
                                    label: 'Sewa',
                                    val: stokDisewa,
                                    cls: isAppleIosDark
                                      ? 'bg-[#E88A5A]/16 text-[#E88A5A]'
                                      : 'bg-[#D97745]/12 text-[#C25D2B]',
                                  },
                                  {
                                    label: 'Cuci',
                                    val: overview.totalDirty + overview.totalWashing,
                                    cls: isAppleIosDark
                                      ? 'bg-[#2C2C2E] text-[#EBEBF5]'
                                      : 'bg-[#EFEAE2] text-[#3C3C43]',
                                  },
                                  {
                                    label: 'Rusak',
                                    val: stokRusak,
                                    cls: 'bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)]',
                                  },
                                ].map((stat) => (
                                  <div
                                    key={stat.label}
                                    className={`rounded-[14px] py-2 px-1.5 ${stat.cls}`}
                                  >
                                    <div className="font-display text-[15px] font-extrabold leading-tight">
                                      {stat.val}
                                    </div>
                                    <div className="text-[10px] font-semibold mt-0.5 opacity-90">
                                      {stat.label}
                                    </div>
                                  </div>
                                ))}
                              </div>

                              {/* Alat Teratas (selaras dengan Alat Terlaris di Beranda) */}
                              {masterTopItemsCard}

                              {/* Daftar Master Alat */}
                              <div
                                className={`rounded-[24px] border divide-y ${isAppleIosDark
                                  ? 'mira-ambient-card border-white/[0.08] divide-white/8 shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                                  : 'mira-ambient-card border-black/[0.06] divide-black/6 shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
                                  }`}
                              >
                                <div className="px-4 py-3 flex items-center justify-between">
                                  <span className="font-editorial text-[16px] font-medium text-[var(--sabana-ink)]">
                                    Daftar Master Alat
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedCategory(null);
                                      setActiveTab('stok');
                                    }}
                                    className="text-[11.5px] font-semibold text-[var(--sabana-primary)] hover:underline cursor-pointer"
                                  >
                                    Semua &rarr;
                                  </button>
                                </div>

                                {equipmentList.slice(0, 6).map((eq) => {
                                  const outCount = (eq.stockPrepared || 0) + eq.stockInUse;
                                  const showInUse = outCount > 0 && eq.stockReady < 3;
                                  return (
                                    <button
                                      key={eq.id}
                                      type="button"
                                      onClick={() => {
                                        setExpandedStockId(eq.id);
                                        setActiveTab('stok');
                                      }}
                                      className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-85 transition-opacity"
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <span
                                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isAppleIosDark
                                            ? 'bg-[#2C2C2E] text-[#EBEBF5]'
                                            : 'bg-[#EFEAE2] text-[#141414]'
                                            }`}
                                        >
                                          <Layers className="w-4 h-4 stroke-[1.8]" />
                                        </span>
                                        <div className="min-w-0">
                                          <div className="text-[13.5px] font-semibold text-[var(--sabana-ink)] truncate">
                                            {eq.name}
                                          </div>
                                          <div className="text-[11px] text-[var(--sabana-muted)] truncate tabular-nums">
                                            {eq.category} &middot; Total {eq.totalStock}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums ${showInUse
                                            ? 'bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)]'
                                            : 'bg-[var(--sabana-primary-light)] text-[var(--sabana-primary)]'
                                            }`}
                                        >
                                          {showInUse ? `Disewa ${outCount}` : `Siap ${eq.stockReady}`}
                                        </span>
                                        <ChevronRight className="w-4 h-4 text-[var(--sabana-muted)]" />
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </section>
                          ) : isCardy ? (
                            <section className="space-y-4 text-[#000000]">
                              {/* Circular Donut Chart */}
                              <StockDistributionPieChart
                                ready={overview.totalReady}
                                inUse={stokDisewa}
                                dirty={overview.totalDirty}
                                washing={overview.totalWashing}
                                damaged={stokRusak}
                                totalAsset={overview.totalAsset}
                                availabilityRate={overview.availabilityRate}
                                compact
                                variant={chartVariant === 'default' ? 'cardy' : chartVariant}
                                onDetailClick={() => {
                                  setSelectedCategory(null);
                                  setActiveTab('stok');
                                }}
                              />

                              {/* Alat Teratas (selaras dengan Alat Terlaris di Beranda) */}
                              {masterTopItemsCard}

                              {/* Daftar Master Alat */}
                              <div className="rounded-[24px] bg-[#F6F4F1]/82 backdrop-blur-md border border-white/60 p-4 space-y-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.08)]">
                                <div className="flex items-center justify-between">
                                  <span className="text-[14px] font-bold text-[#141414]">
                                    Daftar Master Alat
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedCategory(null);
                                      setActiveTab('stok');
                                    }}
                                    className="text-[11px] font-semibold text-[#57534E] hover:text-[#141414] cursor-pointer"
                                  >
                                    Semua &or;
                                  </button>
                                </div>

                                <div className="space-y-2">
                                  {equipmentList.slice(0, 5).map((eq) => {
                                    const outCount = (eq.stockPrepared || 0) + eq.stockInUse;
                                    const showInUse = outCount > 0 && eq.stockReady < 3;
                                    return (
                                      <button
                                        key={eq.id}
                                        type="button"
                                        onClick={() => {
                                          setExpandedStockId(eq.id);
                                          setActiveTab('stok');
                                        }}
                                        className="w-full py-1.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:opacity-80 transition-opacity"
                                      >
                                        <div className="flex items-center gap-3 min-w-0">
                                          <span className="w-10 h-10 rounded-[12px] bg-[#141414] text-[#F6F4F1] flex items-center justify-center shrink-0">
                                            <Layers className="w-4 h-4" />
                                          </span>
                                          <div className="min-w-0">
                                            <div className="text-[13px] font-bold text-[#141414] truncate">
                                              {eq.name}
                                            </div>
                                            <div className="text-[11px] text-[#57534E] truncate">
                                              {eq.category} &middot; Total {eq.totalStock}
                                            </div>
                                          </div>
                                        </div>
                                        <span
                                          className={`text-[12.5px] font-bold tabular-nums shrink-0 ${showInUse ? 'text-[#E63C3A]' : 'text-[#141414]'
                                            }`}
                                        >
                                          {showInUse ? `Disewa: ${outCount}` : `Siap: ${eq.stockReady}`}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </section>
                          ) : (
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
                          )
                        )}

                        {/* 3. REKAP HARIAN OPERASIONAL TOKO (Mountain Trail 4-Surface Layout) */}
                        {berandaTab === 'rekap' && (() => {
                          const loadBars = Math.min(
                            10,
                            Math.max(
                              2,
                              dailyRecap.totalPreparedOrders +
                              dailyRecap.terlambat.length * 2 +
                              (dailyRecap.totalUnitsOut > 0 ? 2 : 0)
                            )
                          );
                          const loadLabel =
                            dailyRecap.terlambat.length > 0
                              ? `${dailyRecap.terlambat.length} Terlambat`
                              : dailyRecap.totalPreparedOrders >= 8
                                ? 'Beban Padat'
                                : dailyRecap.totalPreparedOrders >= 3
                                  ? 'Operasional Aktif'
                                  : 'Terkendali';
                          const barHeights = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
                          const parsedRecapDate = new Date(`${selectedRecapDate}T00:00:00`);
                          const safeRecapDate = Number.isNaN(parsedRecapDate.getTime())
                            ? new Date()
                            : parsedRecapDate;
                          const recapDateLabel = safeRecapDate.toLocaleDateString('id-ID', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                          });
                          const recapDayNum = safeRecapDate.getDate();
                          const recapMonthShort = safeRecapDate.toLocaleDateString('id-ID', {
                            month: 'short',
                          });

                          return (
                            <section className="space-y-3.5 pt-1">
                              {isAppleIos && (
                                <div className="sabana-hero-pesanan rounded-[26px] p-4 text-[#FFFFFF] space-y-3">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-medium text-white/80">
                                        Rekap harian
                                      </div>
                                      <h2 className="font-editorial text-[24px] font-medium leading-tight tracking-[-0.01em] text-white mt-0.5">
                                        Operasional Hari Ini
                                      </h2>
                                      <p className="text-[11.5px] text-white/75 mt-0.5">
                                        {recapDateLabel} &middot; {loadLabel}
                                      </p>
                                    </div>
                                    <div className="w-12 h-12 rounded-full bg-white/14 border border-white/20 flex flex-col items-center justify-center shrink-0">
                                      <span className="font-editorial text-[18px] font-medium leading-none tabular-nums">
                                        {recapDayNum}
                                      </span>
                                      <span className="text-[8.5px] font-semibold uppercase tracking-[0.08em] text-white/75 mt-0.5">
                                        {recapMonthShort}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}

                              {isCardy ? (() => {
                                const dayNamesId = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
                                const anchorDate = new Date(`${selectedRecapDate}T00:00:00`);
                                const safeAnchor = Number.isNaN(anchorDate.getTime()) ? new Date() : anchorDate;
                                const weekDays = Array.from({ length: 7 }, (_, offset) => {
                                  const d = new Date(safeAnchor);
                                  d.setDate(safeAnchor.getDate() + (offset - 3));
                                  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
                                    d.getDate()
                                  ).padStart(2, '0')}`;
                                  const hasLate = orders.some(
                                    (o) => o.returnDate === iso && o.status === 'Diambil' && iso < selectedRecapDate
                                  );
                                  const hasActivity = orders.some(
                                    (o) =>
                                      o.status !== 'Batal' &&
                                      (o.pickupDate === iso || o.returnDate === iso)
                                  );
                                  return {
                                    iso,
                                    dayLabel: dayNamesId[d.getDay()],
                                    dayNum: d.getDate(),
                                    isSelected: iso === selectedRecapDate,
                                    hasLate,
                                    hasActivity,
                                  };
                                });

                                return (
                                  <div className="space-y-3.5">
                                    {/* 7-Day Daily Strip Card */}
                                    <div
                                      className={`rounded-[24px] p-4 space-y-3 ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'mira-ambient-card border border-white/[0.08] text-[#FFFFFF] shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                                          : 'mira-ambient-card border border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
                                        : isMountainGlass
                                          ? 'bg-[#0A2221]/78 backdrop-blur-xl border border-white/22 mg-preserve-white-text shadow-[0_14px_30px_rgba(6,20,20,0.28)]'
                                          : 'bg-[#141414] text-[#FFFFFF] shadow-[0_14px_30px_rgba(20,20,20,0.16)]'
                                        }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span
                                          className={`font-editorial text-[16px] font-medium ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#D6D4CE]'
                                            }`}
                                        >
                                          Jadwal Mingguan
                                        </span>
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${dailyRecap.terlambat.length > 0
                                            ? isAppleIos
                                              ? 'bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)]'
                                              : 'bg-[#E63C3A] text-[#FFFFFF]'
                                            : isAppleIos
                                              ? 'bg-[var(--sabana-primary-light)] text-[var(--sabana-primary)]'
                                              : 'bg-white/15 text-[#FFFFFF]'
                                            }`}
                                        >
                                          {loadLabel}
                                        </span>
                                      </div>

                                      <div className="grid grid-cols-7 gap-1 text-center tabular-nums">
                                        {weekDays.map((day) => (
                                          <button
                                            key={day.iso}
                                            type="button"
                                            onClick={() => setSelectedRecapDate(day.iso)}
                                            className={`py-2 px-1 rounded-[14px] flex flex-col items-center justify-center transition-colors cursor-pointer ${day.isSelected
                                              ? isAppleIos
                                                ? isAppleIosDark
                                                  ? 'bg-[#F5F4F1] text-[#09110F]'
                                                  : 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)]'
                                                : 'bg-[#E63C3A] text-[#FFFFFF]'
                                              : isAppleIos
                                                ? isAppleIosDark
                                                  ? 'text-[#EBEBF5] hover:bg-white/8'
                                                  : 'text-[#141414] hover:bg-[#FAF8F5]'
                                                : 'text-[#D6D4CE] hover:bg-white/10'
                                              }`}
                                          >
                                            <span
                                              className={`text-[10px] ${day.isSelected
                                                ? isAppleIos && isAppleIosDark
                                                  ? 'text-[#141414]/80 font-semibold'
                                                  : 'text-white/90 font-semibold'
                                                : isAppleIos
                                                  ? 'text-[var(--sabana-muted)]'
                                                  : 'text-[#91908D]'
                                                }`}
                                            >
                                              {day.dayLabel}
                                            </span>
                                            <span className="font-display text-[14px] font-bold mt-0.5 leading-tight">
                                              {day.dayNum}
                                            </span>
                                            <span
                                              className={`w-1.5 h-1.5 rounded-full mt-1.5 ${day.isSelected
                                                ? isAppleIos && isAppleIosDark
                                                  ? 'bg-[#141414]'
                                                  : 'bg-[#FFFFFF]'
                                                : day.hasLate
                                                  ? 'bg-[#D9382E]'
                                                  : day.hasActivity
                                                    ? isAppleIos
                                                      ? 'bg-[var(--sabana-primary)]'
                                                      : 'bg-[#14B8A6]'
                                                    : isAppleIos
                                                      ? isAppleIosDark
                                                        ? 'bg-white/15'
                                                        : 'bg-black/10'
                                                      : 'bg-white/15'
                                                }`}
                                            />
                                          </button>
                                        ))}
                                      </div>
                                    </div>

                                    {/* 1-Row Operational Metrics */}
                                    <div
                                      className={`rounded-[20px] grid grid-cols-3 divide-x py-3 text-center tabular-nums ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'mira-ambient-card border border-white/[0.08] divide-white/8 shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                                          : 'mira-ambient-card border border-black/[0.06] divide-black/6 shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
                                        : 'bg-[#E4DED2] divide-black/8'
                                        }`}
                                    >
                                      <div className="px-2">
                                        <div className={`font-display text-[18px] font-extrabold leading-tight ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#141414]'}`}>
                                          {dailyRecap.totalPreparedOrders}
                                        </div>
                                        <div className={`text-[10.5px] font-medium mt-0.5 ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#6E6A63]'}`}>
                                          Siap/Ambil
                                        </div>
                                      </div>
                                      <div className="px-2">
                                        <div className={`font-display text-[18px] font-extrabold leading-tight ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#141414]'}`}>
                                          {dailyRecap.totalUnitsOut}
                                        </div>
                                        <div className={`text-[10.5px] font-medium mt-0.5 ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#6E6A63]'}`}>
                                          Unit di Luar
                                        </div>
                                      </div>
                                      <div className="px-2">
                                        <div
                                          className={`font-display text-[18px] font-extrabold leading-tight ${dailyRecap.totalMaintenanceUnits > 0
                                            ? isAppleIos
                                              ? 'text-[var(--sabana-crimson)]'
                                              : 'text-[#E63C3A]'
                                            : isAppleIos
                                              ? 'text-[var(--sabana-ink)]'
                                              : 'text-[#141414]'
                                            }`}
                                        >
                                          {dailyRecap.totalMaintenanceUnits}
                                        </div>
                                        <div className={`text-[10.5px] font-medium mt-0.5 ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#6E6A63]'}`}>
                                          Cuci/Servis
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })() : (
                                <>
                                  {/* Header + Pill Date Picker */}
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <h2 className="font-display text-[21px] font-bold tracking-[-0.02em] text-[var(--sabana-ink)] leading-tight">
                                        Rekap Harian
                                      </h2>
                                      <p className="text-[12px] text-[var(--sabana-muted)] mt-0.5">
                                        Jadwal persiapan, ambil &amp; retur
                                      </p>
                                    </div>
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] shrink-0">
                                      <Calendar className="w-3.5 h-3.5 text-[#3D6F52] dark:text-[#9FC6AE] shrink-0" />
                                      <input
                                        type="date"
                                        aria-label="Pilih tanggal rekap harian"
                                        value={selectedRecapDate}
                                        onChange={(e) => setSelectedRecapDate(e.target.value)}
                                        className="text-[12px] font-medium text-[var(--sabana-ink)] bg-transparent focus:outline-none tabular-nums"
                                      />
                                    </div>
                                  </div>

                                  {/* 2-Layer Combined Summary Card */}
                                  <div className="rounded-[22px] overflow-hidden border border-[var(--sabana-border)] bg-[var(--sabana-surface)]">
                                    <div className="bg-[#3D6F52] text-[#F4F6F3] px-4 py-3 flex items-center justify-between gap-3">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <Compass className="w-4 h-4 text-[#F4F6F3]/90 shrink-0" />
                                        <span className="text-[13px] font-semibold tracking-[-0.01em] truncate">
                                          {loadLabel}
                                        </span>
                                      </div>
                                      <div
                                        className="flex items-end gap-[4px] h-[18px] shrink-0"
                                        aria-label={`Tingkat beban operasional ${loadBars} dari 10`}
                                      >
                                        {barHeights.map((h, idx) => (
                                          <span
                                            key={idx}
                                            style={{ height: `${h}px` }}
                                            className={`w-[3.5px] rounded-full transition-colors ${idx < loadBars ? 'bg-[#F4F6F3]' : 'bg-[#F4F6F3]/25'
                                              }`}
                                          />
                                        ))}
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-3 divide-x divide-[var(--sabana-border)] py-3.5 text-center tabular-nums">
                                      <div className="px-2">
                                        <div className="font-display text-[19px] font-bold text-[var(--sabana-ink)] leading-tight">
                                          {dailyRecap.totalPreparedOrders}
                                        </div>
                                        <div className="text-[11px] font-medium text-[var(--sabana-muted)] mt-0.5">
                                          Siap/Ambil
                                        </div>
                                      </div>
                                      <div className="px-2">
                                        <div className="font-display text-[19px] font-bold text-[var(--sabana-ink)] leading-tight">
                                          {dailyRecap.totalUnitsOut}
                                        </div>
                                        <div className="text-[11px] font-medium text-[var(--sabana-muted)] mt-0.5">
                                          Unit di Luar
                                        </div>
                                      </div>
                                      <div className="px-2">
                                        <div
                                          className={`font-display text-[19px] font-bold leading-tight ${dailyRecap.totalMaintenanceUnits > 0
                                            ? 'text-[#F59E0B]'
                                            : 'text-[var(--sabana-ink)]'
                                            }`}
                                        >
                                          {dailyRecap.totalMaintenanceUnits}
                                        </div>
                                        <div className="text-[11px] font-medium text-[var(--sabana-muted)] mt-0.5">
                                          Cuci/Servis
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </>
                              )}

                              {/* Single-Row Horizontal Filter Pills */}
                              <div className="relative -mx-4">
                                <div className="px-4 pr-8 pb-0.5 flex items-center gap-2 overflow-x-auto scrollbar-none touch-pan-x text-[12px] font-medium">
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
                                        className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full text-center whitespace-nowrap tabular-nums transition-colors cursor-pointer ${isActive
                                          ? isAppleIos
                                            ? isLate
                                              ? 'bg-[#D9382E] text-[#FFFFFF] font-semibold'
                                              : isAppleIosDark
                                                ? 'bg-[#F5F4F1] text-[#09110F] font-semibold'
                                                : 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] font-semibold'
                                            : isMountainGlass
                                              ? isMountainGlassDark
                                                ? 'mg-preserve-white font-semibold'
                                                : 'mg-preserve-pine mg-preserve-white-text font-semibold'
                                              : isCardy
                                                ? 'bg-[#F95C4B] text-[#FFFFFF] font-semibold'
                                                : isLate
                                                  ? 'bg-[#C22D2D] text-[#F4F6F3] font-semibold'
                                                  : 'bg-[#F4F6F3] text-[#111B14] font-semibold'
                                          : isAppleIos
                                            ? isAppleIosDark
                                              ? 'bg-[#1C1C1E] border border-white/10 text-[#EBEBF5] hover:bg-[#2C2C2E]'
                                              : 'bg-[#FFFFFF] border border-black/[0.06] text-[#3C3C43] hover:bg-[#FAF9F7]'
                                            : isCardy
                                              ? 'bg-[#E4DED2] text-[#000000] hover:bg-[#DBD3C4]'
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
                                {isCardy && !isMountainGlass && !isAppleIos && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F6F4F1] to-transparent"
                                  />
                                )}
                              </div>

                              {/* Bright Spotlight Order Cards */}
                              <div className="space-y-3">
                                {filteredRecapOrders.length === 0 ? (
                                  <div className={`rounded-[24px] p-6 text-center text-[13px] border ${isAppleIos ? (isAppleIosDark ? 'mira-ambient-card border-white/[0.08] text-[#8E8E93]' : 'mira-ambient-card border-black/[0.06] text-[#6E6A63] shadow-[0_2px_10px_rgba(20,20,20,0.04)]') : isMountainGlass ? 'mg-data-card border-white/60 text-[#1E3B39] dark:text-[#B8D0CE]' : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-muted)]'}`}>
                                    Tidak ada jadwal pesanan pada kategori ini untuk tanggal {selectedRecapDate}.
                                  </div>
                                ) : (
                                  filteredRecapOrders.map((ord) => (
                                    <div
                                      key={ord.id}
                                      className={isAppleIos
                                        ? `rounded-[24px] p-4 space-y-3 border ${isAppleIosDark ? 'mira-ambient-card border-white/[0.08] text-[#FFFFFF] shadow-[0_4px_16px_rgba(0,0,0,0.35)]' : 'mira-ambient-card border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'}`
                                        : 'mg-data-card bg-[#F4F6F3] text-[#111B14] border border-[#D2DFD6] rounded-[22px] p-4 space-y-3'
                                      }
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                          <span
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums ${isAppleIos
                                              ? isAppleIosDark
                                                ? 'bg-[#2C2C2E] text-[#EBEBF5]'
                                                : 'bg-[#EFEAE2] text-[#141414]'
                                              : 'bg-[#E6EFE8] border border-[#CFE0D4] text-[#111B14]'
                                              }`}
                                          >
                                            <span className={`w-1.5 h-1.5 rounded-full ${isAppleIos ? 'bg-[var(--sabana-primary)]' : 'bg-[#3D6F52]'}`} />
                                            <span>{ord.receiptCode}</span>
                                          </span>
                                          <h4 className={`font-editorial text-[18px] font-medium truncate mt-1.5 leading-snug ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#111B14]'}`}>
                                            {ord.customerName}
                                          </h4>
                                          <div className={`text-[12px] tabular-nums ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#586B5E]'}`}>
                                            {ord.customerPhone}
                                            {ord.guaranteeType ? ` · Jaminan ${ord.guaranteeType}` : ''}
                                          </div>
                                        </div>
                                        <span
                                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${isAppleIos
                                            ? 'bg-[var(--sabana-primary-light)] text-[var(--sabana-primary)]'
                                            : 'bg-[#111B14]/[0.07] text-[#111B14]'
                                            }`}
                                        >
                                          {ord.status}
                                        </span>
                                      </div>

                                      {/* Checklist Barang Gudang */}
                                      <div
                                        className={`p-3 rounded-[14px] space-y-1.5 border ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'bg-[#2C2C2E] border-white/8'
                                            : 'bg-[#FAF8F5] border-black/6'
                                          : 'bg-[#E6EFE8] border-[#CFE0D4]'
                                          }`}
                                      >
                                        <div className={`text-[11px] font-semibold ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#4B6353]'}`}>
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
                                              <span className={`font-medium truncate ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#111B14]'}`}>
                                                {item.qty}x {item.name}
                                                {item.variant ? ` (${item.variant})` : ''}
                                              </span>
                                              <span className={`text-[11px] font-semibold shrink-0 tabular-nums ${isAppleIos ? 'text-[var(--sabana-primary)]' : 'text-[#2F5941]'}`}>
                                                Ready: {liveStock ? liveStock.stockReady : 0}
                                              </span>
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Footer: Total + Pill CTA */}
                                      <div className="flex items-center justify-between gap-2 pt-0.5">
                                        <div>
                                          <div className={`text-[10px] font-medium ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#586B5E]'}`}>
                                            Total Sewa
                                          </div>
                                          <span className={`font-display text-[16px] font-bold tabular-nums ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#111B14]'}`}>
                                            {formatRupiah(ord.totalAmount)}
                                          </span>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setOrderSearchQuery(ord.receiptCode);
                                            setOrderFilter('Semua');
                                            setActiveTab('pesanan');
                                          }}
                                          className={`apple-pressable min-h-[40px] pl-4 pr-1.5 py-1 rounded-full text-[12px] font-semibold inline-flex items-center gap-2.5 cursor-pointer transition-colors ${isAppleIos
                                            ? 'bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)]'
                                            : 'bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3]'
                                            }`}
                                        >
                                          <span>Kelola</span>
                                          <span
                                            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                                              ? isAppleIosDark
                                                ? 'bg-black/15 text-[#000000]'
                                                : 'bg-white/20 text-[#FFFFFF]'
                                              : 'bg-[#3D6F52] text-[#F4F6F3]'
                                              }`}
                                          >
                                            <ArrowRight className="w-3.5 h-3.5" />
                                          </span>
                                        </button>
                                      </div>
                                    </div>
                                  ))
                                )}
                              </div>

                              {/* Pengingat Singkat Gudang */}
                              <div
                                className={`rounded-[22px] p-3.5 flex items-start gap-3 border ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'mira-ambient-card border-white/[0.08] text-[#FFFFFF] shadow-[0_4px_16px_rgba(0,0,0,0.35)]'
                                    : 'mira-ambient-card border-black/[0.06] text-[#141414] shadow-[0_2px_10px_rgba(20,20,20,0.04)]'
                                  : 'bg-[#E6EFE8] border-[#CFE0D4] text-[#111B14]'
                                  }`}
                              >
                                <div
                                  className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${isAppleIos
                                    ? 'bg-[var(--sabana-amber-surface)] text-[var(--sabana-amber)]'
                                    : 'bg-[#D2E3D7] text-[#2F5941]'
                                    }`}
                                >
                                  <AlertTriangle className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 space-y-0.5">
                                  <div className={`text-[12.5px] font-bold ${isAppleIos ? 'text-[var(--sabana-ink)]' : 'text-[#111B14]'}`}>
                                    Checklist Serah Terima Gudang
                                  </div>
                                  <p className={`text-[11.5px] leading-relaxed ${isAppleIos ? 'text-[var(--sabana-muted)]' : 'text-[#4B6353]'}`}>
                                    Pastikan tenda diangin-anginkan, tes nyala kompor/headlamp, dan tahan
                                    identitas asli sebelum serah terima.
                                  </p>
                                </div>
                              </div>
                            </section>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })()}

                {/* =============================================================== */}
                {/* TAB 3: PESANAN (Mountain Trail 4-Surface Layout)                */}
                {/* =============================================================== */}
                {activeTab === 'pesanan' && (() => {
                  const diajukanCount = orders.filter((o) => o.status === 'Diajukan').length;
                  const disiapkanCount = orders.filter((o) => o.status === 'Disiapkan').length;
                  const diambilCount = orders.filter((o) => o.status === 'Diambil').length;
                  const batalCount = orders.filter((o) => o.status === 'Batal').length;
                  const activeOrderCount = diajukanCount + disiapkanCount + diambilCount;
                  const orderLoadBars = Math.min(10, Math.max(2, Math.ceil(activeOrderCount / 2) + 1));
                  const orderBarHeights = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];

                  return (
                    <div className="space-y-3.5">
                      {/* Hero Summary Card (Mira Emerald / Legacy Fallback) */}
                      {isAppleIos ? (
                        <div className="sabana-hero-pesanan rounded-[26px] p-4 text-[#FFFFFF] space-y-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h2 className="font-editorial text-[22px] font-medium leading-tight tracking-[-0.01em] text-white tabular-nums">
                                {activeOrderCount > 0 ? `${activeOrderCount} pesanan aktif` : 'Semua terkendali'}
                              </h2>
                              <p className="text-[11.5px] text-white/75 tabular-nums mt-0.5">
                                dari {orders.length} total pesanan
                              </p>
                            </div>
                            <span className="w-12 h-12 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                              <ShoppingBag className="w-5 h-5 text-white" />
                            </span>
                          </div>

                          {/* Inset 3-Metric + Load Bar Sheet */}
                          <div
                            className={`rounded-[20px] p-3.5 space-y-3 sabana-hero-inset-glass ${isAppleIosDark
                              ? 'text-[#F5F7F6]'
                              : 'text-[#141414]'
                              }`}
                          >
                            <div
                              className={`grid grid-cols-3 divide-x text-center tabular-nums ${isAppleIosDark ? 'divide-white/15' : 'divide-[#2E1F14]/12'
                                }`}
                            >
                              {(
                                [
                                  { id: 'Diajukan', label: 'Diajukan', count: diajukanCount },
                                  { id: 'Disiapkan', label: 'Disiapkan', count: disiapkanCount },
                                  { id: 'Diambil', label: 'Diambil', count: diambilCount },
                                ] as const
                              ).map((metric) => (
                                <div key={metric.id} className="px-2 py-0.5">
                                  <div className="font-display text-[20px] font-bold leading-tight">
                                    {metric.count}
                                  </div>
                                  <div
                                    className={`text-[11px] font-medium mt-0.5 ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'
                                      }`}
                                  >
                                    {metric.label}
                                  </div>
                                </div>
                              ))}
                            </div>

                            <div
                              className={`pt-2.5 border-t flex items-center justify-between gap-3 ${isAppleIosDark ? 'border-white/15' : 'border-[#2E1F14]/12'
                                }`}
                            >
                              <span
                                className={`text-[11px] font-medium ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'
                                  }`}
                              >
                                Beban antrean
                              </span>
                              <div
                                className="flex items-end gap-[4px] h-[18px] shrink-0"
                                aria-label={`Beban antrean pesanan ${orderLoadBars} dari 10`}
                              >
                                {orderBarHeights.map((h, idx) => {
                                  const isFilled = idx < orderLoadBars;
                                  const isPeak = idx === orderLoadBars - 1;
                                  return (
                                    <span
                                      key={idx}
                                      style={{ height: `${h}px` }}
                                      className={`w-[4px] rounded-full transition-colors ${isFilled
                                        ? isPeak
                                          ? 'bg-[#A86B3C]'
                                          : 'mira-bar-gradient'
                                        : isAppleIosDark
                                          ? 'bg-white/14'
                                          : 'bg-black/[0.08]'
                                        }`}
                                    />
                                  );
                                })}
                              </div>
                            </div>
                          </div>

                          {/* 3 Rounded Action Tiles (ala Mira Goal Card) */}
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setIsOrderFilterOpen(true)}
                              className={`apple-pressable relative rounded-[16px] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 border cursor-pointer transition-colors ${isAppleIosDark
                                ? 'bg-[#121E1B]/95 hover:bg-[#192925] text-[#F5F7F6] border-white/12'
                                : 'bg-[#FCFBF9] hover:bg-white text-[#141414] border-white/75 shadow-[0_4px_12px_rgba(13,43,42,0.12)]'
                                }`}
                            >
                              <SlidersHorizontal className="w-[19px] h-[19px] stroke-[1.9]" />
                              <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">Filter</span>
                              {(orderDateRange !== 'all' || orderSourceFilter !== 'all') && (
                                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#A86B3C]" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openBerandaSubTab('rekap', 'pesanan')}
                              className={`apple-pressable relative rounded-[16px] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 border cursor-pointer transition-colors ${isAppleIosDark
                                ? 'bg-[#121E1B]/95 hover:bg-[#192925] text-[#F5F7F6] border-white/12'
                                : 'bg-[#FCFBF9] hover:bg-white text-[#141414] border-white/75 shadow-[0_4px_12px_rgba(13,43,42,0.12)]'
                                }`}
                            >
                              <Calendar className="w-[19px] h-[19px] stroke-[1.9]" />
                              <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">Rekap Pesanan</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openQuickOrder('ai-extract')}
                              className={`apple-pressable relative rounded-[16px] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 border cursor-pointer transition-colors ${isAppleIosDark
                                ? 'bg-[#121E1B]/95 hover:bg-[#192925] text-[#F5F7F6] border-white/12'
                                : 'bg-[#FCFBF9] hover:bg-white text-[#141414] border-white/75 shadow-[0_4px_12px_rgba(13,43,42,0.12)]'
                                }`}
                            >
                              <Plus className="w-[19px] h-[19px] stroke-[2.1]" />
                              <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">Pesanan Baru</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          className={`rounded-[22px] overflow-hidden border ${isMountainGlass
                            ? 'border-white/50 bg-[#FFFFFF]/44 backdrop-blur-xl'
                            : isCardy
                              ? 'border-black/5 bg-[#E4DED2]'
                              : 'border-[var(--sabana-border)] bg-[var(--sabana-surface)]'
                            }`}
                        >
                          <div
                            className={`px-4 py-3 flex items-center justify-between gap-3 ${isMountainGlass
                              ? 'mg-preserve-pine mg-preserve-white-text'
                              : isCardy
                                ? 'bg-[#000000] text-[#F6F4F1]'
                                : 'bg-[#3D6F52] text-[#F4F6F3]'
                              }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {!isCardy && (
                                <ShoppingBag className="w-4 h-4 shrink-0 text-[#F4F6F3]/90" />
                              )}
                              <span className="text-[13px] font-semibold tracking-[-0.01em] truncate tabular-nums">
                                {activeOrderCount > 0 ? `${activeOrderCount} / ${orders.length} Pesanan Aktif` : 'Semua Terkendali'}
                              </span>
                            </div>
                            <div
                              className="flex items-end gap-[4px] h-[18px] shrink-0"
                              aria-label={`Beban antrean pesanan ${orderLoadBars} dari 10`}
                            >
                              {orderBarHeights.map((h, idx) => (
                                <span
                                  key={idx}
                                  style={{ height: `${h}px` }}
                                  className={`w-[3.5px] rounded-full transition-colors ${idx < orderLoadBars
                                    ? isMountainGlass
                                      ? 'bg-[#2DD4BF]'
                                      : isCardy
                                        ? 'bg-[#F95C4B]'
                                        : 'bg-[#F4F6F3]'
                                    : isCardy
                                      ? 'bg-white/20'
                                      : 'bg-[#F4F6F3]/25'
                                    }`}
                                />
                              ))}
                            </div>
                          </div>
                          <div
                            className={`grid grid-cols-3 divide-x py-3.5 text-center tabular-nums ${isCardy
                              ? 'divide-black/8'
                              : 'divide-[var(--sabana-border)]'
                              }`}
                          >
                            <div className="px-2">
                              <div className={`font-display text-[19px] font-bold leading-tight ${isCardy ? 'text-[#000000]' : 'text-[var(--sabana-ink)]'}`}>
                                {diajukanCount}
                              </div>
                              <div className={`text-[11px] font-medium mt-0.5 ${isCardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]'}`}>
                                Diajukan
                              </div>
                            </div>
                            <div className="px-2">
                              <div className={`font-display text-[19px] font-bold leading-tight ${isCardy ? 'text-[#000000]' : 'text-[var(--sabana-ink)]'}`}>
                                {disiapkanCount}
                              </div>
                              <div className={`text-[11px] font-medium mt-0.5 ${isCardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]'}`}>
                                Disiapkan
                              </div>
                            </div>
                            <div className="px-2">
                              <div className={`font-display text-[19px] font-bold leading-tight ${isCardy ? 'text-[#000000]' : 'text-[var(--sabana-ink)]'}`}>
                                {diambilCount}
                              </div>
                              <div className={`text-[11px] font-medium mt-0.5 ${isCardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]'}`}>
                                Diambil
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Pill Search Bar + 44px Round Filter Button */}
                      <div className="flex items-center gap-2">
                        <div className="relative flex-1">
                          <Search
                            className={`w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${isAppleIos
                              ? isAppleIosDark
                                ? 'text-[#8E9893]'
                                : 'text-[#6E6A63]'
                              : isCardy
                                ? 'text-[#57534E]'
                                : 'text-[var(--sabana-muted)]'
                              }`}
                          />
                          <input
                            type="text"
                            aria-label="Cari pesanan"
                            value={orderSearchQuery}
                            onChange={(e) => setOrderSearchQuery(e.target.value)}
                            placeholder="Cari nama penyewa atau kode resi..."
                            className={`w-full min-h-[44px] border text-[13px] pl-11 pr-10 py-2.5 rounded-full focus:outline-none transition-colors ${isAppleIos
                              ? isAppleIosDark
                                ? 'mira-ambient-card border-white/12 focus:border-[#34D399] text-[#F5F7F6] placeholder-[#8E9893]'
                                : 'mira-ambient-card border-black/[0.08] focus:border-[#1F7A72] text-[#141414] placeholder-[#6E6A63] shadow-[0_2px_8px_rgba(20,20,20,0.03)]'
                              : isCardy
                                ? 'bg-[#FFFFFF]/90 border-black/10 focus:bg-[#FFFFFF] focus:border-[#141414] text-[#141414] placeholder-[#57534E]'
                                : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:border-[#3D6F52] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]'
                              }`}
                          />
                          {orderSearchQuery.trim() && (
                            <button
                              type="button"
                              aria-label="Hapus pencarian pesanan"
                              onClick={() => setOrderSearchQuery('')}
                              className={`absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer ${isAppleIosDark
                                ? 'text-[#8E9893] hover:text-[#F5F7F6]'
                                : 'text-[#57534E] hover:text-[#141414]'
                                }`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        {!isAppleIos && (
                          <button
                            type="button"
                            onClick={() => setIsOrderFilterOpen(true)}
                            aria-label="Filter rentang waktu dan sumber pesanan"
                            aria-expanded={isOrderFilterOpen}
                            title="Filter Pesanan"
                            className={`relative w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer shadow-[0_4px_12px_rgba(20,20,20,0.12)] ${isAppleIos
                              ? isAppleIosDark
                                ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                                : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                              : isModernDark
                                ? 'cardy-dark-preserve-light hover:opacity-90'
                                : 'bg-[#000000] hover:bg-[#1E1E1E] text-[#F6F4F1]'
                              }`}
                          >
                            <SlidersHorizontal className="w-4 h-4 stroke-[2]" />
                            {(orderDateRange !== 'all' || orderSourceFilter !== 'all') && (
                              <span
                                className={`absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full ring-2 ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'bg-[#A86B3C] ring-[#09110F]'
                                    : 'bg-[#A86B3C] ring-[#F5F4F1]'
                                  : 'cardy-dark-preserve-badge bg-[#E63C3A] ring-[#F6F4F1] dark:ring-[#101310]'
                                  }`}
                              />
                            )}
                          </button>
                        )}
                      </div>

                      {/* Single-Row Horizontal Status Filter Pills */}
                      <div className="relative -mx-4">
                        <div className="px-4 pr-8 pb-0.5 flex items-center gap-2 overflow-x-auto scrollbar-none touch-pan-x text-[12px] font-medium">
                          {(
                            [
                              { id: 'Semua', label: `Semua (${baseFilteredOrders.length})` },
                              {
                                id: 'Diajukan',
                                label: `Diajukan (${baseFilteredOrders.filter((o) => o.status === 'Diajukan').length})`,
                              },
                              {
                                id: 'Disiapkan',
                                label: `Disiapkan (${baseFilteredOrders.filter((o) => o.status === 'Disiapkan').length})`,
                              },
                              {
                                id: 'Diambil',
                                label: `Diambil (${baseFilteredOrders.filter((o) => o.status === 'Diambil').length})`,
                              },
                              {
                                id: 'Dikembalikan',
                                label: `Kembali (${baseFilteredOrders.filter((o) => o.status === 'Dikembalikan').length})`,
                              },
                              {
                                id: 'Batal',
                                label: `Batal (${baseFilteredOrders.filter((o) => o.status === 'Batal').length})`,
                              },
                            ] as const
                          ).map((tab) => {
                            const isActive = orderFilter === tab.id;
                            const isBatal = tab.id === 'Batal';
                            return (
                              <button
                                key={tab.id}
                                ref={(el) => {
                                  orderFilterTabRefs.current[tab.id] = el;
                                }}
                                type="button"
                                onClick={() => setOrderFilter(tab.id)}
                                className={`shrink-0 min-h-[36px] px-3.5 py-1.5 rounded-full whitespace-nowrap tabular-nums transition-colors cursor-pointer ${isActive
                                  ? isAppleIos
                                    ? isBatal
                                      ? 'bg-[#B91C1C] text-[#FFFFFF] font-semibold'
                                      : isAppleIosDark
                                        ? 'bg-[#F5F4F1] text-[#09110F] font-semibold'
                                        : 'bg-[#141414] text-[#FFFFFF] font-semibold shadow-[0_4px_12px_rgba(20,20,20,0.14)]'
                                    : isMountainGlass
                                      ? isMountainGlassDark
                                        ? 'mg-preserve-white font-semibold'
                                        : 'mg-preserve-pine mg-preserve-white-text font-semibold'
                                      : isCardy
                                        ? 'bg-[#F95C4B] text-[#FFFFFF] font-semibold'
                                        : isBatal
                                          ? 'bg-[#C22D2D] text-[#F4F6F3] font-semibold'
                                          : 'bg-[#F4F6F3] text-[#111B14] font-semibold'
                                  : isAppleIos
                                    ? isAppleIosDark
                                      ? 'bg-[#131C19] text-[#C8D4CB] border border-white/10 hover:bg-[#1B2622]'
                                      : 'bg-[#FCFBF9] text-[#4A4843] border border-black/[0.07] hover:bg-white'
                                    : isCardy
                                      ? 'bg-[#E4DED2] text-[#000000] hover:bg-[#DBD3C4]'
                                      : isBatal && batalCount > 0
                                        ? 'glass-crimson-tint text-[var(--sabana-crimson)] hover:brightness-110'
                                        : 'bg-[var(--sabana-surface)] text-[var(--sabana-ink-secondary)] border border-[var(--sabana-border)] hover:bg-[var(--sabana-surface-muted)]'
                                  }`}
                              >
                                {tab.label}
                              </button>
                            );
                          })}
                        </div>
                        {isCardy && !isMountainGlass && (
                          <div
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l ${isAppleIos
                              ? isAppleIosDark
                                ? 'from-[#09110F] to-transparent'
                                : 'from-[#F5F4F1] to-transparent'
                              : 'from-[#F6F4F1] to-transparent'
                              }`}
                          />
                        )}
                      </div>

                      {/* Indikator Pencarian / Filter Aktif di Pesanan */}
                      {(() => {
                        const activeTags: string[] = [];
                        if (orderFilter !== 'Semua') activeTags.push(orderFilter);
                        if (orderDateRange !== 'all') {
                          activeTags.push(
                            orderDateRange === 'today'
                              ? 'Hari Ini'
                              : orderDateRange === '7d'
                                ? '7 Hari'
                                : '30 Hari'
                          );
                        }
                        if (orderSourceFilter !== 'all') {
                          activeTags.push(
                            orderSourceFilter === 'customer-catalog'
                              ? 'Katalog'
                              : orderSourceFilter === 'chat-ai'
                                ? 'Chat AI'
                                : 'Walk-in'
                          );
                        }
                        if (orderSearchQuery.trim()) {
                          activeTags.push(`"${orderSearchQuery.trim()}"`);
                        }
                        if (activeTags.length === 0) return null;

                        return (
                          <div
                            className={`flex items-center justify-between gap-2 px-3.5 py-2 rounded-full border text-[12px] ${isAppleIos
                              ? isAppleIosDark
                                ? 'mira-ambient-card border-white/10 text-[#C8D4CB]'
                                : 'mira-ambient-card border-black/[0.07] text-[#4A4843]'
                              : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]'
                              }`}
                          >
                            <span className="truncate">
                              Filter{' '}
                              <strong className="font-semibold text-[var(--sabana-ink)]">
                                {activeTags.join(' · ')}
                              </strong>{' '}
                              &mdash;{' '}
                              <strong className="font-semibold text-[var(--sabana-ink)] tabular-nums">
                                {filteredOrders.length}
                              </strong>{' '}
                              pesanan
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setOrderSearchQuery('');
                                setOrderFilter('Semua');
                                setOrderDateRange('all');
                                setOrderSourceFilter('all');
                              }}
                              className={`font-semibold shrink-0 cursor-pointer hover:underline ${isAppleIos
                                ? isAppleIosDark
                                  ? 'text-[#E0A370]'
                                  : 'text-[#A86B3C]'
                                : 'text-[#F95C4B]'
                                }`}
                            >
                              Reset
                            </button>
                          </div>
                        );
                      })()}

                      {/* Bright Spotlight Orders List */}
                      <div className="space-y-3">
                        {filteredOrders.length === 0 ? (
                          <div
                            className={`border rounded-[24px] p-6 text-center space-y-2.5 ${isAppleIos
                              ? isAppleIosDark
                                ? 'mira-ambient-card border-white/10 text-[#8E9893]'
                                : 'mira-ambient-card border-black/[0.07] text-[#6E6A63]'
                              : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-muted)]'
                              }`}
                          >
                            <Package className="w-7 h-7 mx-auto opacity-50" />
                            <p className="text-[13px] font-medium">Tidak ada pesanan yang cocok.</p>
                            {(orderSearchQuery.trim() ||
                              orderFilter !== 'Semua' ||
                              orderDateRange !== 'all' ||
                              orderSourceFilter !== 'all') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderSearchQuery('');
                                    setOrderFilter('Semua');
                                    setOrderDateRange('all');
                                    setOrderSourceFilter('all');
                                  }}
                                  className={`min-h-[36px] px-4 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${isAppleIos
                                    ? isAppleIosDark
                                      ? 'bg-[#F5F4F1] text-[#09110F]'
                                      : 'bg-[#141414] text-[#FFFFFF]'
                                    : 'bg-[#F4F6F3] text-[#111B14]'
                                    }`}
                                >
                                  Reset Filter
                                </button>
                              )}
                          </div>
                        ) : (
                          filteredOrders.slice(0, visibleOrderLimit).map((ord) => {
                            const statusBadgeMap: Record<OrderStatus, string> = isAppleIos
                              ? {
                                Diajukan: isAppleIosDark
                                  ? 'bg-[#5A402D]/28 text-[#E7E1CE] border border-[#5A402D]/45'
                                  : 'bg-[#5A402D]/14 text-[#5A402D] border border-[#5A402D]/25',
                                Disiapkan: isAppleIosDark
                                  ? 'bg-[#90A29E]/20 text-[#D5DFDC] border border-[#90A29E]/35'
                                  : 'bg-[#90A29E]/22 text-[#39423D] border border-[#90A29E]/35',
                                Diambil: 'bg-[#666533] text-[#FFFFFF]',
                                Dikembalikan: isAppleIosDark
                                  ? 'bg-[#666533]/24 text-[#E7E1CE] border border-[#666533]/40'
                                  : 'bg-[#ECE7DA] text-[#39423D] border border-[#A7A88D]/40',
                                Batal: isAppleIosDark
                                  ? 'bg-[#DC2626]/20 text-[#FCA5A5] border border-[#DC2626]/30'
                                  : 'bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]',
                              }
                              : {
                                Diajukan: 'bg-[#FEF3C7] text-[#92400E] border border-[#FDE68A]',
                                Disiapkan: 'bg-[#E6EFE8] text-[#2F5941] border border-[#CFE0D4]',
                                Diambil: 'bg-[#3D6F52] text-[#F4F6F3]',
                                Dikembalikan: 'bg-[#111B14]/[0.08] text-[#111B14]',
                                Batal: 'bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]',
                              };

                            const sourceLabel =
                              ord.source === 'chat-ai'
                                ? 'Chat AI'
                                : ord.source === 'offline-walkin'
                                  ? 'Offline Walk-in'
                                  : 'Katalog Online';

                            const cardMutedText = isAppleIos
                              ? isAppleIosDark
                                ? 'text-[#8E9893]'
                                : 'text-[#6E6A63]'
                              : isCardy
                                ? 'text-[#57534E]'
                                : 'text-[#4B6353]';

                            const cardInkText = isAppleIos
                              ? isAppleIosDark
                                ? 'text-[#F5F7F6]'
                                : 'text-[#141414]'
                              : isCardy
                                ? 'text-[#141414]'
                                : 'text-[#111B14]';

                            const innerDivider = isAppleIos
                              ? isAppleIosDark
                                ? 'border-white/10'
                                : 'border-black/[0.06]'
                              : isCardy
                                ? 'border-black/8'
                                : 'border-[#CFE0D4]';

                            return (
                              <div
                                key={ord.id}
                                className={`rounded-[24px] p-4 space-y-3 border ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'mira-ambient-card border-white/10 text-[#F5F7F6]'
                                    : 'mira-ambient-card border-black/[0.07] text-[#141414] shadow-[0_4px_16px_rgba(20,20,20,0.04)]'
                                  : isCardy
                                    ? 'mg-data-card bg-[#FFFFFF] text-[#141414] border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.06)]'
                                    : 'bg-[#F4F6F3] text-[#111B14] border-[#D2DFD6]'
                                  }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 text-[11px] flex-wrap">
                                      <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-semibold tabular-nums ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'mira-pill-gradient border-white/12 text-[#F5F7F6]'
                                            : 'mira-pill-gradient border-black/[0.06] text-[#141414]'
                                          : isCardy
                                            ? 'bg-[#EAE4D8] border-black/8 text-[#141414]'
                                            : 'bg-[#E6EFE8] border-[#CFE0D4] text-[#111B14]'
                                          }`}
                                      >
                                        <span
                                          className={`w-1.5 h-1.5 rounded-full ${isAppleIos
                                            ? isAppleIosDark
                                              ? 'bg-[#34D399]'
                                              : 'bg-[#1F7A72]'
                                            : isCardy
                                              ? 'bg-[#E63C3A]'
                                              : 'bg-[#3D6F52]'
                                            }`}
                                        />
                                        <span>{ord.receiptCode}</span>
                                      </span>
                                      <span className={cardMutedText}>&middot;</span>
                                      <span className={`font-medium ${cardMutedText}`}>{sourceLabel}</span>
                                    </div>
                                    <h4
                                      className={`${isAppleIos
                                        ? 'font-editorial text-[19px] font-medium tracking-[-0.01em]'
                                        : 'font-display text-[17px] font-bold'
                                        } mt-1.5 truncate leading-snug ${cardInkText}`}
                                    >
                                      {ord.customerName}
                                    </h4>
                                  </div>
                                  <span
                                    className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${statusBadgeMap[ord.status]}`}
                                  >
                                    {ord.status}
                                  </span>
                                </div>

                                {/* Inner Detail Block */}
                                <div
                                  className={`rounded-[16px] p-3 text-[12px] space-y-1.5 border ${isAppleIos
                                    ? isAppleIosDark
                                      ? 'bg-white/[0.04] border-white/[0.08]'
                                      : 'bg-[#F5F4F1]/85 border-black/[0.06]'
                                    : isCardy
                                      ? 'bg-[#F4F1EB] border-black/8'
                                      : 'bg-[#E6EFE8] border-[#CFE0D4]'
                                    }`}
                                >
                                  <div className="flex items-center justify-between gap-2 tabular-nums">
                                    <span className={cardMutedText}>Periode</span>
                                    <span className={`font-semibold ${cardInkText}`}>
                                      {ord.pickupDate} &ndash; {ord.returnDate}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 tabular-nums">
                                    <span className={cardMutedText}>Estimasi</span>
                                    <span className={`font-bold ${cardInkText}`}>
                                      {formatRupiah(ord.totalAmount)}
                                      {ord.paymentMethod && (
                                        <span className={`font-medium ${cardMutedText}`}>
                                          {' '}&middot; {ord.paymentMethod}
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={cardMutedText}>Kontak</span>
                                    <span className={`font-medium tabular-nums ${cardInkText}`}>
                                      {ord.customerPhone}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2">
                                    <span className={cardMutedText}>Jaminan</span>
                                    <span className={`font-medium ${cardInkText}`}>
                                      {ord.guaranteeType || 'Belum diserahkan'}
                                    </span>
                                  </div>
                                  <div className={`pt-2 border-t space-y-1 ${innerDivider}`}>
                                    <div className={`text-[11px] font-semibold ${cardMutedText}`}>Alat sewa</div>
                                    {ord.items.map((i) => (
                                      <div
                                        key={i.id}
                                        className={`flex items-baseline justify-between gap-2 ${cardInkText}`}
                                      >
                                        <span className="font-medium truncate">
                                          {i.qty}x {i.name}
                                        </span>
                                        {i.variant && (
                                          <span className={`text-[11px] shrink-0 ${cardMutedText}`}>
                                            {i.variant}
                                          </span>
                                        )}
                                      </div>
                                    ))}
                                  </div>

                                  {ord.statusHistory && ord.statusHistory.length > 0 && (
                                    <div className={`pt-2 border-t ${innerDivider}`}>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedOrderHistoryId(
                                            expandedOrderHistoryId === ord.id ? null : ord.id
                                          )
                                        }
                                        className={`w-full flex items-center justify-between text-[11px] font-semibold cursor-pointer py-0.5 ${isAppleIos
                                          ? cardInkText
                                          : isCardy
                                            ? 'text-[#141414]'
                                            : 'text-[#2F5941]'
                                          }`}
                                      >
                                        <span>Riwayat Status ({ord.statusHistory.length})</span>
                                        <ChevronDown
                                          className={`w-3.5 h-3.5 transition-transform ${expandedOrderHistoryId === ord.id ? 'rotate-180' : ''
                                            }`}
                                        />
                                      </button>
                                      {expandedOrderHistoryId === ord.id && (
                                        <div
                                          className={`mt-2 space-y-2 pl-2 border-l ${isAppleIos
                                            ? isAppleIosDark
                                              ? 'border-white/20'
                                              : 'border-[#1F7A72]/25'
                                            : isCardy
                                              ? 'border-[#141414]/25'
                                              : 'border-[#3D6F52]/35'
                                            }`}
                                        >
                                          {ord.statusHistory.map((entry, idx) => (
                                            <div key={`${ord.id}-hist-${idx}`} className="relative pl-2.5 text-[11px]">
                                              <span
                                                className={`absolute -left-[5px] top-1 w-2 h-2 rounded-full ${isAppleIos
                                                  ? isAppleIosDark
                                                    ? 'bg-[#34D399]'
                                                    : 'bg-[#1F7A72]'
                                                  : isCardy
                                                    ? 'bg-[#E63C3A]'
                                                    : 'bg-[#3D6F52]'
                                                  }`}
                                              />
                                              <div className="flex items-center justify-between gap-2">
                                                <span className={`font-semibold ${cardInkText}`}>
                                                  {entry.status}
                                                </span>
                                                <span className={`text-[10px] tabular-nums ${cardMutedText}`}>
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
                                              <div className={`text-[10px] ${cardMutedText}`}>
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

                                {/* Action Row (Mira / Legacy Pill Controls) */}
                                <div className="flex items-center gap-2 pt-0.5">
                                  {ord.status === 'Diajukan' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => onUpdateOrderStatus(ord.id, 'Disiapkan')}
                                        className={`min-h-[40px] px-3.5 rounded-full border text-[12px] font-semibold shrink-0 cursor-pointer transition-colors ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'bg-white/[0.08] hover:bg-white/[0.14] border-white/12 text-[#F5F7F6]'
                                            : 'bg-[#EFECE6] hover:bg-[#E5E0D6] border-black/[0.07] text-[#141414]'
                                          : isCardy
                                            ? 'bg-[#EAE4D8] hover:bg-[#DDD5C5] border-black/8 text-[#141414]'
                                            : 'bg-[#E6EFE8] hover:bg-[#D2E3D7] border-[#CFE0D4] text-[#111B14]'
                                          }`}
                                      >
                                        Siapkan
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onUpdateOrderStatus(ord.id, 'Diambil')}
                                        className={`flex-1 min-h-[40px] pl-4 pr-1.5 py-1 rounded-full text-[12px] font-semibold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                                            : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                          : isCardy
                                            ? 'bg-[#141414] hover:bg-[#222222] text-[#FFFFFF]'
                                            : 'bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3]'
                                          }`}
                                      >
                                        <span>Serah Terima</span>
                                        <span
                                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                                            ? 'bg-[#666533] text-[#FFFFFF]'
                                            : isCardy
                                              ? 'bg-[#E63C3A] text-[#FFFFFF]'
                                              : 'bg-[#3D6F52] text-[#F4F6F3]'
                                            }`}
                                        >
                                          <ArrowRight className="w-3.5 h-3.5" />
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPendingConfirmAction({
                                            title: 'Batalkan Pesanan?',
                                            description: `Pesanan #${ord.receiptCode} atas nama ${ord.customerName} akan dibatalkan dan tidak dapat dikembalikan ke status aktif.`,
                                            confirmLabel: 'Ya, Batalkan',
                                            onConfirm: () => onUpdateOrderStatus(ord.id, 'Batal'),
                                          })
                                        }
                                        className={`min-h-[40px] px-3.5 rounded-full border text-[12px] font-semibold shrink-0 cursor-pointer transition-colors ${isAppleIosDark
                                          ? 'bg-[#DC2626]/16 hover:bg-[#DC2626]/24 border-[#DC2626]/30 text-[#FCA5A5]'
                                          : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
                                          }`}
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
                                        className={`flex-1 min-h-[40px] pl-4 pr-1.5 py-1 rounded-full text-[12px] font-semibold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                                            : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                          : isCardy
                                            ? 'bg-[#141414] hover:bg-[#222222] text-[#FFFFFF]'
                                            : 'bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3]'
                                          }`}
                                      >
                                        <span>Serah Terima</span>
                                        <span
                                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                                            ? 'bg-[#666533] text-[#FFFFFF]'
                                            : isCardy
                                              ? 'bg-[#E63C3A] text-[#FFFFFF]'
                                              : 'bg-[#3D6F52] text-[#F4F6F3]'
                                            }`}
                                        >
                                          <ArrowRight className="w-3.5 h-3.5" />
                                        </span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPendingConfirmAction({
                                            title: 'Batalkan Pesanan?',
                                            description: `Pesanan #${ord.receiptCode} atas nama ${ord.customerName} akan dibatalkan dan tidak dapat dikembalikan ke status aktif.`,
                                            confirmLabel: 'Ya, Batalkan',
                                            onConfirm: () => onUpdateOrderStatus(ord.id, 'Batal'),
                                          })
                                        }
                                        className={`min-h-[40px] px-3.5 rounded-full border text-[12px] font-semibold shrink-0 cursor-pointer transition-colors ${isAppleIosDark
                                          ? 'bg-[#DC2626]/16 hover:bg-[#DC2626]/24 border-[#DC2626]/30 text-[#FCA5A5]'
                                          : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
                                          }`}
                                      >
                                        Batal
                                      </button>
                                    </>
                                  )}

                                  {ord.status === 'Diambil' && (
                                    <button
                                      type="button"
                                      onClick={() => onOpenReturnModal(ord)}
                                      className={`w-full min-h-[42px] pl-4 pr-1.5 py-1 rounded-full text-[12px] font-semibold inline-flex items-center justify-between gap-2 cursor-pointer transition-colors ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                                          : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                        : isCardy
                                          ? 'bg-[#141414] hover:bg-[#222222] text-[#FFFFFF]'
                                          : 'bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3]'
                                        }`}
                                    >
                                      <span>Inspeksi Pengembalian</span>
                                      <span
                                        className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                                          ? 'bg-[#5A402D] text-[#FFFFFF]'
                                          : isCardy
                                            ? 'bg-[#E63C3A] text-[#FFFFFF]'
                                            : 'bg-[#D97706] text-[#F4F6F3]'
                                          }`}
                                      >
                                        <ChevronRight className="w-4 h-4" />
                                      </span>
                                    </button>
                                  )}

                                  {ord.status === 'Dikembalikan' && (
                                    <div
                                      className={`w-full text-center text-[12px] font-semibold py-2 border rounded-full ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'text-[#E7E1CE] bg-[#666533]/22 border-[#666533]/35'
                                          : 'text-[#39423D] bg-[#90A29E]/20 border-[#90A29E]/35'
                                        : isCardy
                                          ? 'text-[#141414] bg-[#F4F1EB] border-black/8'
                                          : 'text-[#2F5941] bg-[#E6EFE8] border-[#CFE0D4]'
                                        }`}
                                    >
                                      Alat dikembalikan &amp; kondisi diperiksa
                                    </div>
                                  )}

                                  {ord.status === 'Batal' && (
                                    <div
                                      className={`w-full text-center text-[12px] font-semibold py-2 border rounded-full ${isAppleIosDark
                                        ? 'text-[#FCA5A5] bg-[#DC2626]/16 border-[#DC2626]/30'
                                        : 'text-[#B91C1C] bg-[#FEE2E2] border-[#FECACA]'
                                        }`}
                                    >
                                      Pesanan dibatalkan
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}

                        {/* Pagination Load More */}
                        {filteredOrders.length > visibleOrderLimit && (
                          <div className="pt-1 flex flex-col items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setVisibleOrderLimit((prev) => prev + ORDERS_PAGE_SIZE)}
                              className={`w-full min-h-[44px] px-4 py-2.5 rounded-full text-[12.5px] font-semibold transition-all active:scale-[0.99] cursor-pointer tabular-nums ${isAppleIos
                                ? isAppleIosDark
                                  ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                                  : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                                : isModernDark
                                  ? 'cardy-dark-preserve-light hover:opacity-90'
                                  : isCardy
                                    ? 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                                    : 'bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink)]'
                                }`}
                            >
                              Muat {Math.min(ORDERS_PAGE_SIZE, filteredOrders.length - visibleOrderLimit)} pesanan lagi
                            </button>
                            <span
                              className={`text-[11px] tabular-nums ${isAppleIos
                                ? isAppleIosDark
                                  ? 'text-[#8E9893]'
                                  : 'text-[#6E6A63]'
                                : isMountainGlass
                                  ? 'mg-on-backdrop-muted'
                                  : isCardyDark
                                    ? 'text-[#C8D4CB]'
                                    : isCardy
                                      ? 'text-[#57534E]'
                                      : 'text-[var(--sabana-muted)]'
                                }`}
                            >
                              Menampilkan {Math.min(visibleOrderLimit, filteredOrders.length)} dari {filteredOrders.length} pesanan
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* =============================================================== */}
                {/* TAB 4: STOK (Mountain Trail 4-Surface Layout)                   */}
                {/* =============================================================== */}
                {activeTab === 'stok' && (() => {
                  const totalReadyUnits = overview.totalReady;
                  const totalOutUnits = overview.totalPrepared + overview.totalInUse;
                  const totalCareUnits = overview.totalMaintenance;
                  const totalAssetUnits = overview.totalAsset;
                  const barUnitsTotal = Math.max(1, totalReadyUnits + totalOutUnits + totalCareUnits);
                  const readyPct = Math.min(100, Math.max(0, Math.round(overview.availabilityRate)));
                  const readyBars = Math.min(10, Math.max(1, Math.round((readyPct / 100) * 10)));
                  const stockBarHeights = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17];
                  const selectedStockItem = expandedStockId
                    ? equipmentList.find((s) => s.id === expandedStockId) || null
                    : null;

                  return (
                    <div className="space-y-3.5">
                      {!selectedStockItem && (
                        <>
                          {/* Hero Summary Card (Mira Terracotta Goal Card / Legacy Fallback) */}
                          {isAppleIos ? (
                            <div className="sabana-hero-stok rounded-[26px] p-4 text-[#FFFFFF] space-y-3.5">
                              <div className="flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <h2 className="font-editorial text-[22px] font-medium leading-tight tracking-[-0.01em] text-white">
                                    Kesiapan Stok
                                  </h2>
                                  <p className="text-[11.5px] text-white/80 tabular-nums mt-0.5">
                                    {totalReadyUnits} dari {totalAssetUnits} unit siap sewa
                                  </p>
                                </div>
                                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                                  <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90" aria-hidden="true">
                                    <circle
                                      cx="24"
                                      cy="24"
                                      r="18"
                                      fill="none"
                                      stroke="rgba(255,255,255,0.26)"
                                      strokeWidth="3.5"
                                    />
                                    <circle
                                      cx="24"
                                      cy="24"
                                      r="18"
                                      fill="none"
                                      stroke="#FFFFFF"
                                      strokeWidth="3.5"
                                      strokeLinecap="round"
                                      pathLength={100}
                                      strokeDasharray="100"
                                      strokeDashoffset={100 - readyPct}
                                    />
                                  </svg>
                                  <span className="absolute text-[11px] font-bold tabular-nums text-white">
                                    {readyPct}%
                                  </span>
                                </div>
                              </div>

                              {/* Inset 3-Metric + Proportion Bar Sheet */}
                              <div
                                className={`rounded-[20px] p-3.5 space-y-3 sabana-hero-inset-glass ${isAppleIosDark
                                  ? 'text-[#F5F7F6]'
                                  : 'text-[#141414]'
                                  }`}
                              >
                                <div
                                  className={`grid grid-cols-3 divide-x text-center tabular-nums ${isAppleIosDark ? 'divide-white/15' : 'divide-[#2E1F14]/12'
                                    }`}
                                >
                                  <div className="px-2">
                                    <div className="font-display text-[20px] font-bold leading-tight">
                                      {totalReadyUnits}
                                    </div>
                                    <div className={`text-[11px] font-medium mt-0.5 ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                                      Siap Sewa
                                    </div>
                                  </div>
                                  <div className="px-2">
                                    <div className="font-display text-[20px] font-bold leading-tight">
                                      {totalOutUnits}
                                    </div>
                                    <div className={`text-[11px] font-medium mt-0.5 ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                                      Di Luar
                                    </div>
                                  </div>
                                  <div className="px-2">
                                    <div
                                      className={`font-display text-[20px] font-bold leading-tight ${totalCareUnits > 0
                                        ? isAppleIosDark
                                          ? 'text-[#E0A370]'
                                          : 'text-[#A86B3C]'
                                        : ''
                                        }`}
                                    >
                                      {totalCareUnits}
                                    </div>
                                    <div className={`text-[11px] font-medium mt-0.5 ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                                      Perawatan
                                    </div>
                                  </div>
                                </div>

                                <div
                                  className={`h-1.5 rounded-full overflow-hidden flex ${isAppleIosDark ? 'bg-white/10' : 'bg-black/[0.07]'
                                    }`}
                                >
                                  {totalReadyUnits > 0 && (
                                    <div
                                      style={{ width: `${(totalReadyUnits / barUnitsTotal) * 100}%` }}
                                      className="mira-bar-gradient h-full"
                                    />
                                  )}
                                  {totalOutUnits > 0 && (
                                    <div
                                      style={{ width: `${(totalOutUnits / barUnitsTotal) * 100}%` }}
                                      className={`h-full ${isAppleIosDark ? 'bg-[#5EEAD4]' : 'bg-[#141414]'}`}
                                    />
                                  )}
                                  {totalCareUnits > 0 && (
                                    <div
                                      style={{ width: `${(totalCareUnits / barUnitsTotal) * 100}%` }}
                                      className="mira-bar-terracotta h-full"
                                    />
                                  )}
                                </div>
                              </div>

                              {/* 3 White Rounded Action Tiles (ala Mira Goal Card: Filter kiri, Master tengah, + Aksi kanan) */}
                              <div className="grid grid-cols-3 gap-2">
                                <button
                                  type="button"
                                  onClick={() => setIsStockFilterOpen(true)}
                                  className={`apple-pressable relative rounded-[16px] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 border cursor-pointer transition-colors ${isAppleIosDark
                                    ? 'bg-[#1B1612]/95 hover:bg-[#251E19] text-[#F5F7F6] border-white/12'
                                    : 'bg-[#FCFBF9] hover:bg-white text-[#141414] border-white/75 shadow-[0_4px_12px_rgba(92,48,18,0.16)]'
                                    }`}
                                >
                                  <SlidersHorizontal className="w-[19px] h-[19px] stroke-[1.9]" />
                                  <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">Filter</span>
                                  {selectedCategory !== null && (
                                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#A86B3C]" />
                                  )}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openBerandaSubTab('master', 'stok')}
                                  className={`apple-pressable rounded-[16px] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 border cursor-pointer transition-colors ${isAppleIosDark
                                    ? 'bg-[#1B1612]/95 hover:bg-[#251E19] text-[#F5F7F6] border-white/12'
                                    : 'bg-[#FCFBF9] hover:bg-white text-[#141414] border-white/75 shadow-[0_4px_12px_rgba(92,48,18,0.16)]'
                                    }`}
                                >
                                  <Layers className="w-[19px] h-[19px] stroke-[1.9]" />
                                  <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">Master Stok</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    if (onOpenAddModal) {
                                      onOpenAddModal();
                                    } else {
                                      setSelectedCategory(null);
                                    }
                                  }}
                                  className={`apple-pressable rounded-[16px] py-2.5 px-2 flex flex-col items-center justify-center gap-1.5 border cursor-pointer transition-colors ${isAppleIosDark
                                    ? 'bg-[#1B1612]/95 hover:bg-[#251E19] text-[#F5F7F6] border-white/12'
                                    : 'bg-[#FCFBF9] hover:bg-white text-[#141414] border-white/75 shadow-[0_4px_12px_rgba(92,48,18,0.16)]'
                                    }`}
                                >
                                  <Plus className="w-[19px] h-[19px] stroke-[2.1]" />
                                  <span className="text-[11px] font-semibold leading-tight text-center whitespace-nowrap">Stok Baru</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div
                              className={`rounded-[22px] overflow-hidden border ${isMountainGlass
                                ? 'border-white/50 bg-[#FFFFFF]/44 backdrop-blur-xl'
                                : isCardy
                                  ? 'border-black/5 bg-[#E4DED2]'
                                  : 'border-[var(--sabana-border)] bg-[var(--sabana-surface)]'
                                }`}
                            >
                              <div
                                className={`px-4 py-3 flex items-center justify-between gap-3 ${isMountainGlass
                                  ? 'mg-preserve-pine mg-preserve-white-text'
                                  : isCardy
                                    ? 'bg-[#000000] text-[#F6F4F1]'
                                    : 'bg-[#3D6F52] text-[#F4F6F3]'
                                  }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {!isCardy && (
                                    <Layers className="w-4 h-4 shrink-0 text-[#F4F6F3]/90" />
                                  )}
                                  <span className="text-[13px] font-semibold tracking-[-0.01em] truncate tabular-nums">
                                    Kesiapan Stok {readyPct}%
                                  </span>
                                </div>
                                <div
                                  className="flex items-end gap-[4px] h-[18px] shrink-0"
                                  aria-label={`Kesiapan stok ${readyBars} dari 10`}
                                >
                                  {stockBarHeights.map((h, idx) => (
                                    <span
                                      key={idx}
                                      style={{ height: `${h}px` }}
                                      className={`w-[3.5px] rounded-full transition-colors ${idx < readyBars
                                        ? isMountainGlass
                                          ? 'bg-[#2DD4BF]'
                                          : isCardy
                                            ? 'bg-[#F95C4B]'
                                            : 'bg-[#F4F6F3]'
                                        : isCardy
                                          ? 'bg-white/20'
                                          : 'bg-[#F4F6F3]/25'
                                        }`}
                                    />
                                  ))}
                                </div>
                              </div>
                              <div
                                className={`grid grid-cols-3 divide-x py-3.5 text-center tabular-nums ${isCardy
                                  ? 'divide-black/8'
                                  : 'divide-[var(--sabana-border)]'
                                  }`}
                              >
                                <div className="px-2">
                                  <div className={`font-display text-[19px] font-bold leading-tight ${isCardy ? 'text-[#000000]' : 'text-[var(--sabana-ink)]'}`}>
                                    {totalReadyUnits}
                                  </div>
                                  <div className={`text-[11px] font-medium mt-0.5 ${isCardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]'}`}>
                                    Siap Sewa
                                  </div>
                                </div>
                                <div className="px-2">
                                  <div className={`font-display text-[19px] font-bold leading-tight ${isCardy ? 'text-[#000000]' : 'text-[var(--sabana-ink)]'}`}>
                                    {totalOutUnits}
                                  </div>
                                  <div className={`text-[11px] font-medium mt-0.5 ${isCardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]'}`}>
                                    Di Luar
                                  </div>
                                </div>
                                <div className="px-2">
                                  <div
                                    className={`font-display text-[19px] font-bold leading-tight ${totalCareUnits > 0
                                      ? isCardy
                                        ? 'text-[#F95C4B]'
                                        : 'text-[#F59E0B]'
                                      : isCardy
                                        ? 'text-[#000000]'
                                        : 'text-[var(--sabana-ink)]'
                                      }`}
                                  >
                                    {totalCareUnits}
                                  </div>
                                  <div className={`text-[11px] font-medium mt-0.5 ${isCardy ? 'text-[#57534E]' : 'text-[var(--sabana-muted)]'}`}>
                                    Perawatan
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Pill Search Bar + 44px Round Add Button */}
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                              <Search
                                className={`w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'text-[#8E9893]'
                                    : 'text-[#6E6A63]'
                                  : isCardy
                                    ? 'text-[#57534E]'
                                    : 'text-[var(--sabana-muted)]'
                                  }`}
                              />
                              <input
                                type="text"
                                aria-label="Cari stok alat"
                                value={stockSearchQuery}
                                onChange={(e) => setStockSearchQuery(e.target.value)}
                                placeholder="Cari alat, merek, atau kategori..."
                                className={`w-full min-h-[44px] border text-[13px] pl-11 pr-10 py-2 rounded-full focus:outline-none transition-colors ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'mira-ambient-card border-white/12 focus:border-[#34D399] text-[#F5F7F6] placeholder-[#8E9893]'
                                    : 'mira-ambient-card border-black/[0.08] focus:border-[#1F7A72] text-[#141414] placeholder-[#6E6A63] shadow-[0_2px_8px_rgba(20,20,20,0.03)]'
                                  : isCardy
                                    ? 'bg-[#FFFFFF]/90 border-black/10 focus:bg-[#FFFFFF] focus:border-[#141414] text-[#141414] placeholder-[#57534E]'
                                    : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:border-[#3D6F52] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]'
                                  }`}
                              />
                              {stockSearchQuery.trim() && (
                                <button
                                  type="button"
                                  aria-label="Hapus pencarian stok"
                                  onClick={() => setStockSearchQuery('')}
                                  className={`absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${isAppleIosDark
                                    ? 'text-[#8E9893] hover:text-[#F5F7F6]'
                                    : 'text-[#57534E] hover:text-[#141414]'
                                    }`}
                                >
                                  <X className="w-4 h-4 stroke-[1.75]" />
                                </button>
                              )}
                            </div>
                            {onOpenAddModal && !isAppleIos && (
                              <button
                                type="button"
                                onClick={onOpenAddModal}
                                aria-label="Tambah Alat"
                                title="Tambah Alat"
                                className={`w-[44px] h-[44px] rounded-full flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer shadow-[0_4px_12px_rgba(20,20,20,0.12)] ${isModernDark
                                  ? 'cardy-dark-preserve-light hover:opacity-90'
                                  : isCardy
                                    ? 'bg-[#000000] hover:bg-[#1E1E1E] text-[#F6F4F1]'
                                    : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                                  }`}
                              >
                                <Plus className="w-4.5 h-4.5 stroke-[2.2]" />
                              </button>
                            )}
                          </div>

                          {/* Category Tabs */}
                          <div className="relative -mx-4">
                            <div
                              role="tablist"
                              aria-label="Kategori Stok Alat"
                              className="px-4 pr-8 pb-0.5 flex items-center gap-2 overflow-x-auto scrollbar-none touch-pan-x"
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
                                    className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-[12px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${isActive
                                      ? isAppleIos
                                        ? isAppleIosDark
                                          ? 'bg-[#F5F4F1] text-[#09110F] font-semibold'
                                          : 'bg-[#141414] text-[#FFFFFF] font-semibold shadow-[0_4px_12px_rgba(20,20,20,0.14)]'
                                        : isMountainGlass
                                          ? isMountainGlassDark
                                            ? 'mg-preserve-white font-semibold'
                                            : 'mg-preserve-pine mg-preserve-white-text font-semibold'
                                          : isCardy
                                            ? 'bg-[#F95C4B] text-[#FFFFFF] font-semibold'
                                            : 'bg-[#F4F6F3] text-[#111B14] font-semibold'
                                      : isAppleIos
                                        ? isAppleIosDark
                                          ? 'bg-[#131C19] text-[#C8D4CB] border border-white/10 hover:bg-[#1B2622] font-medium'
                                          : 'bg-[#FCFBF9] text-[#4A4843] border border-black/[0.07] hover:bg-white font-medium'
                                        : isCardy
                                          ? 'bg-[#E4DED2] text-[#000000] hover:bg-[#DBD3C4] font-medium'
                                          : 'bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] font-medium'
                                      }`}
                                  >
                                    {cat || 'Semua'}
                                  </button>
                                );
                              })}
                            </div>
                            {isCardy && !isMountainGlass && (
                              <div
                                aria-hidden="true"
                                className={`pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'from-[#09110F] to-transparent'
                                    : 'from-[#F5F4F1] to-transparent'
                                  : 'from-[#F6F4F1] to-transparent'
                                  }`}
                              />
                            )}
                          </div>

                          {/* Indikator Pencarian / Filter Aktif di Stok */}
                          {(stockSearchQuery.trim() || selectedCategory !== null) && (
                            <div
                              className={`flex items-center justify-between gap-2 px-3.5 py-2 rounded-full border text-[12px] ${isAppleIos
                                ? isAppleIosDark
                                  ? 'mira-ambient-card border-white/10 text-[#C8D4CB]'
                                  : 'mira-ambient-card border-black/[0.07] text-[#4A4843]'
                                : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-ink-secondary)]'
                                }`}
                            >
                              <span className="truncate">
                                Menampilkan <strong className="font-semibold text-[var(--sabana-ink)] tabular-nums">{filteredEquipment.length}</strong> alat
                                {stockSearchQuery.trim() ? ` untuk "${stockSearchQuery.trim()}"` : ''}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setStockSearchQuery('');
                                  setSelectedCategory(null);
                                }}
                                className={`font-semibold shrink-0 cursor-pointer hover:underline ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'text-[#E0A370]'
                                    : 'text-[#A86B3C]'
                                  : 'text-[#E63C3A]'
                                  }`}
                              >
                                Reset
                              </button>
                            </div>
                          )}
                        </>
                      )}

                      {/* Bright Spotlight Equipment Cards (Compact List -> Drill-Down Page) */}
                      {(() => {
                        if (selectedStockItem) {
                          const preparedQty = selectedStockItem.stockPrepared || 0;
                          const washingQty = selectedStockItem.stockWashing || 0;
                          const repairingQty = selectedStockItem.stockRepairing || 0;
                          const discardedQty = selectedStockItem.stockDiscarded || 0;
                          const dirtyTotal = selectedStockItem.stockDirty + washingQty;
                          const repairTotal = selectedStockItem.stockDamaged + repairingQty;
                          const inUseTotal = preparedQty + selectedStockItem.stockInUse;
                          const healthBase = Math.max(1, selectedStockItem.totalStock);
                          const pct = (val: number) => `${Math.min(100, Math.round((val / healthBase) * 100))}%`;

                          const activeItemAnim =
                            stockTransitionAnim && stockTransitionAnim.itemId === selectedStockItem.id
                              ? stockTransitionAnim
                              : null;
                          const activeToneTokens = activeItemAnim
                            ? STOCK_TONE_TOKENS[activeItemAnim.spec.tone]
                            : null;
                          const isAnyStockActionPending =
                            pendingConditionAction !== null || pendingAssetDelta !== null;

                          const frostedCardClass = isAppleIos
                            ? `rounded-[24px] mira-ambient-card border ${isAppleIosDark
                              ? 'border-white/10 text-[#F5F7F6] shadow-[0_10px_28px_rgba(0,0,0,0.28)]'
                              : 'border-black/[0.07] text-[#141414] shadow-[0_6px_20px_rgba(20,20,20,0.05)]'
                            }`
                            : isModernDark
                              ? 'rounded-[24px] bg-[#112428]/82 backdrop-blur-xl border border-white/12 text-[#EEF6F5] shadow-[0_10px_28px_rgba(0,0,0,0.28)]'
                              : isCardy
                                ? 'rounded-[24px] mg-data-card bg-[#FFFFFF]/88 backdrop-blur-xl border border-white/70 text-[#141414] shadow-[0_8px_24px_rgba(20,20,20,0.06)]'
                                : 'rounded-[24px] bg-[#F4F6F3] border border-[#D2DFD6] text-[#111B14]';

                          const hairline = isModernDark ? 'border-white/10' : 'border-black/[0.07]';
                          const dividerClass = isModernDark
                            ? 'divide-y divide-white/10'
                            : 'divide-y divide-black/[0.06]';
                          const mutedText = isAppleIos
                            ? isAppleIosDark
                              ? 'text-[#8E9893]'
                              : 'text-[#6E6A63]'
                            : isModernDark
                              ? 'text-[#9FB3AF]'
                              : isCardy
                                ? 'text-[#6E6A63]'
                                : 'text-[#586B5E]';

                          const ledgerCells: Array<{
                            label: ConditionLedgerLabel;
                            value: number;
                            dotColor: string;
                          }> = [
                              { label: 'Ready', value: selectedStockItem.stockReady, dotColor: '#0D9488' },
                              { label: 'Siap', value: preparedQty, dotColor: '#0284C7' },
                              { label: 'Ambil', value: selectedStockItem.stockInUse, dotColor: '#0284C7' },
                              { label: 'Afkir', value: discardedQty, dotColor: '#64748B' },
                              { label: 'Kotor', value: selectedStockItem.stockDirty, dotColor: '#D97706' },
                              { label: 'Cuci', value: washingQty, dotColor: '#0284C7' },
                              { label: 'Rusak', value: selectedStockItem.stockDamaged, dotColor: '#DC2626' },
                              { label: 'Servis', value: repairingQty, dotColor: '#D97706' },
                            ];

                          const pipelines: Array<{
                            id: 'cleaning' | 'repair';
                            title: string;
                            meta: string;
                            steps: Array<{
                              title: string;
                              sub: string;
                              disabled: boolean;
                              action: MobileConditionAction;
                              isPrimary?: boolean;
                            }>;
                          }> = [
                              {
                                id: 'cleaning',
                                title: 'Alur Kebersihan',
                                meta: dirtyTotal > 0 ? `${dirtyTotal} proses` : 'Bersih',
                                steps: [
                                  {
                                    title: 'Tandai Kotor',
                                    sub:
                                      selectedStockItem.stockReady > 0
                                        ? `${selectedStockItem.stockReady} ready`
                                        : 'Ready 0',
                                    disabled: selectedStockItem.stockReady === 0,
                                    action: 'markDirtyToWash',
                                  },
                                  {
                                    title: 'Mulai Cuci',
                                    sub: `${selectedStockItem.stockDirty} kotor`,
                                    disabled: selectedStockItem.stockDirty === 0,
                                    action: 'kotorToCuci',
                                  },
                                  {
                                    title: 'Siap Pakai',
                                    sub: `${washingQty} cuci`,
                                    disabled: washingQty === 0,
                                    action: 'cuciToReady',
                                    isPrimary: true,
                                  },
                                ],
                              },
                              {
                                id: 'repair',
                                title: 'Alur Perbaikan',
                                meta: repairTotal > 0 ? `${repairTotal} proses` : 'Normal',
                                steps: [
                                  {
                                    title: 'Tandai Rusak',
                                    sub:
                                      selectedStockItem.stockReady > 0
                                        ? `${selectedStockItem.stockReady} ready`
                                        : 'Ready 0',
                                    disabled: selectedStockItem.stockReady === 0,
                                    action: 'markDamagedToRepair',
                                  },
                                  {
                                    title: 'Mulai Servis',
                                    sub: `${selectedStockItem.stockDamaged} rusak`,
                                    disabled: selectedStockItem.stockDamaged === 0,
                                    action: 'rusakToPerbaiki',
                                  },
                                  {
                                    title: 'Siap Pakai',
                                    sub: `${repairingQty} servis`,
                                    disabled: repairingQty === 0,
                                    action: 'perbaikiToReady',
                                    isPrimary: true,
                                  },
                                ],
                              },
                            ];

                          return (
                            <div className="space-y-3">
                              <StockActionPopup
                                anim={activeItemAnim}
                                isDark={isModernDark}
                                reducedMotion={prefersReducedMotion}
                              />

                              {/* Back Header (serasi dengan halaman Master / Insight / Rekap) */}
                              {isAppleIos ? (
                                <div className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2 pt-1 pb-1">
                                  <div className="flex justify-start">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setExpandedStockId(null);
                                        setConfirmAfkir(null);
                                        setStockTransitionAnim(null);
                                      }}
                                      className="apple-pressable inline-flex items-center gap-0.5 text-[13.5px] font-semibold text-[var(--sabana-primary)] hover:opacity-75 transition-opacity cursor-pointer"
                                    >
                                      <ChevronLeft className="w-4 h-4 -ml-1" />
                                      <span>Stok</span>
                                    </button>
                                  </div>
                                  <div className="font-editorial text-[17px] font-medium tracking-[-0.01em] text-[var(--sabana-ink)] text-center truncate">
                                    Kelola Kondisi Stok
                                  </div>
                                  <div aria-hidden="true" />
                                </div>
                              ) : (
                                <div className="flex items-center justify-between gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExpandedStockId(null);
                                      setConfirmAfkir(null);
                                      setStockTransitionAnim(null);
                                    }}
                                    className={`min-h-[38px] pl-1.5 pr-3.5 py-1 rounded-full border text-[12px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors ${isMountainGlass
                                      ? isMountainGlassDark
                                        ? 'bg-[#112428]/72 hover:bg-[#173036] backdrop-blur-md border-[#CEE8E5]/18 text-[#EEF6F5]'
                                        : 'bg-white/70 hover:bg-white/90 backdrop-blur-md border-white/60 text-[#0D2423]'
                                      : 'bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-elevated)] border-[var(--sabana-border)] text-[var(--sabana-ink)]'
                                      }`}
                                  >
                                    <span
                                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isMountainGlass
                                        ? 'bg-[#0D2B2A] text-[#F4FAF9]'
                                        : isCardy
                                          ? 'bg-[#000000] text-[#F6F4F1]'
                                          : 'bg-[#3D6F52] text-[#F4F6F3]'
                                        }`}
                                    >
                                      <ArrowLeft className="w-3.5 h-3.5 stroke-[2.2]" />
                                    </span>
                                    <span>Kembali ke Stok</span>
                                  </button>
                                  <span
                                    className={`px-3 py-1 rounded-full border text-[11px] font-medium truncate ${isMountainGlass
                                      ? isMountainGlassDark
                                        ? 'bg-[#112428]/72 backdrop-blur-md border-[#CEE8E5]/18 text-[#CEE8E5]'
                                        : 'bg-white/70 backdrop-blur-md border-white/60 text-[#294644]'
                                      : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-muted)]'
                                      }`}
                                  >
                                    {selectedStockItem.category}
                                  </span>
                                </div>
                              )}

                              {/* Card 1: Info Alat + Proporsi + Ringkasan 4x2 Hairline */}
                              <div className={`${frostedCardClass} overflow-hidden`}>
                                <div className="p-4 space-y-3">
                                  <div className="flex items-center gap-3">
                                    <div
                                      className={`w-14 h-14 rounded-[14px] overflow-hidden border shrink-0 ${isModernDark
                                        ? 'bg-[#163136] border-white/10'
                                        : isCardy
                                          ? 'bg-[#E4DED2] border-black/5'
                                          : 'bg-[#E6EFE8] border-[#CFE0D4]'
                                        }`}
                                    >
                                      <img
                                        src={selectedStockItem.imageUrl}
                                        alt={selectedStockItem.name}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                          (e.currentTarget as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                                        }}
                                      />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className={`text-[11px] font-medium truncate tabular-nums ${mutedText}`}>
                                          {selectedStockItem.brand} &middot; Total {selectedStockItem.totalStock} unit
                                        </span>
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums shrink-0 ${selectedStockItem.stockReady > 0
                                            ? isAppleIos
                                              ? isAppleIosDark
                                                ? 'bg-[#34D399]/18 text-[#6EE7B7]'
                                                : 'bg-[#1F7A72]/12 text-[#135B54]'
                                              : isModernDark
                                                ? 'bg-[#2DD4BF]/20 text-[#5EEAD4]'
                                                : isMountainGlass
                                                  ? 'bg-[#0D2B2A] text-[#F4FAF9]'
                                                  : isCardy
                                                    ? 'bg-[#141414] text-[#F6F4F1]'
                                                    : 'bg-[#3D6F52] text-[#F4F6F3]'
                                            : isModernDark
                                              ? 'bg-[#F95C4B]/20 text-[#FCA5A5]'
                                              : 'bg-[#FEE2E2] text-[#B91C1C]'
                                            }`}
                                        >
                                          {selectedStockItem.stockReady > 0
                                            ? `Ready ${selectedStockItem.stockReady}`
                                            : 'Habis'}
                                        </span>
                                      </div>
                                      <h3
                                        className={`${isAppleIos
                                          ? 'font-editorial text-[19px] font-medium tracking-[-0.01em]'
                                          : 'font-display text-[15.5px] font-bold'
                                          } truncate mt-0.5 leading-snug`}
                                      >
                                        {selectedStockItem.name}
                                      </h3>
                                      <div className="text-[13px] font-bold tabular-nums mt-0.5">
                                        {formatRupiah(selectedStockItem.rentalPricePerDay)}
                                        <span className={`text-[11px] font-medium ${mutedText}`}>/hr</span>
                                      </div>
                                    </div>
                                  </div>

                                  {/* Quiet 4px stacked proportion bar */}
                                  <div className={`h-1.5 rounded-full overflow-hidden flex ${isModernDark ? 'bg-white/10' : 'bg-black/[0.07]'}`}>
                                    {selectedStockItem.stockReady > 0 && (
                                      <div
                                        style={{ width: pct(selectedStockItem.stockReady) }}
                                        className={`${isAppleIos ? 'mira-bar-gradient' : 'bg-[#0D9488]'} h-full`}
                                      />
                                    )}
                                    {inUseTotal > 0 && (
                                      <div
                                        style={{ width: pct(inUseTotal) }}
                                        className={`${isAppleIos ? (isAppleIosDark ? 'bg-[#5EEAD4]' : 'bg-[#141414]') : 'bg-[#0284C7]'} h-full`}
                                      />
                                    )}
                                    {dirtyTotal > 0 && (
                                      <div
                                        style={{ width: pct(dirtyTotal) }}
                                        className={`${isAppleIos ? 'bg-[#A86B3C]' : 'bg-[#D97706]'} h-full`}
                                      />
                                    )}
                                    {repairTotal > 0 && (
                                      <div style={{ width: pct(repairTotal) }} className="bg-[#DC2626] h-full" />
                                    )}
                                  </div>
                                </div>

                                {/* Unified 4x2 Hairline Ledger */}
                                <div className={`border-t ${hairline} grid grid-cols-4 tabular-nums`}>
                                  {ledgerCells.map((cell, idx) => {
                                    const isSource = activeItemAnim?.spec.sourceBox === cell.label;
                                    const isTarget = activeItemAnim?.spec.targetBox === cell.label;
                                    const isChangedCell = isSource || isTarget;

                                    const cellBg =
                                      isTarget && activeToneTokens
                                        ? isModernDark
                                          ? activeToneTokens.cellTintDark
                                          : activeToneTokens.cellTintLight
                                        : isSource
                                          ? isModernDark
                                            ? 'bg-white/[0.06]'
                                            : 'bg-black/[0.04]'
                                          : '';

                                    const borderRight = idx % 4 !== 3 ? `border-r ${hairline}` : '';
                                    const borderBottom = idx < 4 ? `border-b ${hairline}` : '';

                                    return (
                                      <div
                                        key={cell.label}
                                        className={`px-2.5 py-2 transition-colors ${borderRight} ${borderBottom} ${cellBg}`}
                                      >
                                        <div className="flex items-center gap-1.5">
                                          {cell.value > 0 && (
                                            <span
                                              className="w-[5px] h-[5px] rounded-full shrink-0"
                                              style={{ backgroundColor: cell.dotColor }}
                                            />
                                          )}
                                          <span className={`text-[11px] font-medium ${mutedText}`}>
                                            {cell.label}
                                          </span>
                                        </div>
                                        <div className="mt-0.5 flex items-baseline gap-1">
                                          <motion.span
                                            key={
                                              isChangedCell
                                                ? `${cell.label}-seq-${activeItemAnim?.seq}`
                                                : `${cell.label}-idle`
                                            }
                                            initial={
                                              isChangedCell
                                                ? prefersReducedMotion
                                                  ? { opacity: 0.45 }
                                                  : { opacity: 0.45, y: 4 }
                                                : false
                                            }
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{
                                              duration: prefersReducedMotion ? 0.16 : 0.26,
                                              ease: STOCK_ANIM_EASE,
                                            }}
                                            className={`text-[15px] font-semibold leading-tight ${cell.value > 0
                                              ? ''
                                              : isModernDark
                                                ? 'opacity-30'
                                                : 'opacity-35'
                                              }`}
                                          >
                                            {cell.value}
                                          </motion.span>
                                          {isTarget && activeToneTokens ? (
                                            <motion.span
                                              initial={{ opacity: 0 }}
                                              animate={{ opacity: 1 }}
                                              transition={{ duration: 0.2, ease: STOCK_ANIM_EASE }}
                                              className={`font-mono text-[11px] font-medium ${isModernDark
                                                ? activeToneTokens.deltaTextDark
                                                : activeToneTokens.deltaTextLight
                                                }`}
                                            >
                                              +1
                                            </motion.span>
                                          ) : isSource ? (
                                            <motion.span
                                              initial={{ opacity: 0 }}
                                              animate={{ opacity: 1 }}
                                              transition={{ duration: 0.2, ease: STOCK_ANIM_EASE }}
                                              className={`font-mono text-[11px] ${mutedText}`}
                                            >
                                              -1
                                            </motion.span>
                                          ) : null}
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Card 2: Kelola Unit (divide-y rows matching Pengaturan) */}
                              {(onAdjustTotalAsset || onUpdateCondition) && (
                                <div className={`${frostedCardClass} px-4 ${dividerClass}`}>
                                  {/* Row 1: Total Aset Gudang */}
                                  {onAdjustTotalAsset && (
                                    <div className="py-3.5 flex items-center justify-between gap-3">
                                      <div className="min-w-0">
                                        <div className="text-[14px] font-semibold leading-tight">
                                          Total Aset Gudang
                                        </div>
                                        <div className={`text-[11px] tabular-nums mt-0.5 ${mutedText}`}>
                                          {selectedStockItem.totalStock} unit tercatat
                                        </div>
                                      </div>
                                      <div
                                        className={`flex items-center gap-1 rounded-full p-1 border ${hairline} shrink-0 ${isModernDark
                                          ? 'bg-[#0B191C]'
                                          : isCardy
                                            ? 'bg-[#F5F2EC]'
                                            : 'bg-[#E6EFE8]'
                                          }`}
                                      >
                                        <button
                                          type="button"
                                          aria-label="Kurangi 1 total aset gudang"
                                          disabled={selectedStockItem.stockReady === 0 || isAnyStockActionPending}
                                          onClick={() => void triggerStockAssetAdjust(selectedStockItem, -1)}
                                          className={`w-8 h-8 rounded-full text-[12px] font-semibold disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center transition-colors ${isModernDark
                                            ? 'text-[#FCA5A5] hover:bg-white/10'
                                            : 'text-[#B91C1C] hover:bg-black/5'
                                            }`}
                                        >
                                          {pendingAssetDelta === -1 ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            '-1'
                                          )}
                                        </button>
                                        <motion.span
                                          key={
                                            activeItemAnim?.spec.key === 'assetIncrement' ||
                                              activeItemAnim?.spec.key === 'assetDecrement'
                                              ? `total-seq-${activeItemAnim.seq}`
                                              : 'total-idle'
                                          }
                                          initial={
                                            activeItemAnim?.spec.key === 'assetIncrement' ||
                                              activeItemAnim?.spec.key === 'assetDecrement'
                                              ? prefersReducedMotion
                                                ? { opacity: 0.45 }
                                                : { opacity: 0.45, y: 4 }
                                              : false
                                          }
                                          animate={{ opacity: 1, y: 0 }}
                                          transition={{
                                            duration: prefersReducedMotion ? 0.16 : 0.26,
                                            ease: STOCK_ANIM_EASE,
                                          }}
                                          className="text-[13px] font-bold px-2 tabular-nums"
                                        >
                                          {selectedStockItem.totalStock}
                                        </motion.span>
                                        <button
                                          type="button"
                                          aria-label="Tambah 1 total aset gudang"
                                          disabled={isAnyStockActionPending}
                                          onClick={() => void triggerStockAssetAdjust(selectedStockItem, 1)}
                                          className={`w-8 h-8 rounded-full text-[12px] font-semibold disabled:opacity-45 cursor-pointer flex items-center justify-center transition-colors ${isAppleIos
                                            ? isAppleIosDark
                                              ? 'bg-[#34D399] hover:bg-[#2BC08A] text-[#061A13]'
                                              : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                            : isMountainGlass
                                              ? 'bg-[#0D2B2A] hover:bg-[#133D3B] text-[#F4FAF9]'
                                              : isCardy
                                                ? 'bg-[#141414] hover:bg-[#222222] text-[#F6F4F1]'
                                                : 'bg-[#3D6F52] hover:bg-[#2F5941] text-[#F4F6F3]'
                                            }`}
                                        >
                                          {pendingAssetDelta === 1 ? (
                                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                          ) : (
                                            '+1'
                                          )}
                                        </button>
                                      </div>
                                    </div>
                                  )}

                                  {/* Row 2 & Row 3: Alur Kebersihan & Alur Perbaikan */}
                                  {onUpdateCondition &&
                                    pipelines.map((pipeline) => (
                                      <div key={pipeline.id} className="py-3.5 space-y-2.5">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[13px] font-semibold">{pipeline.title}</span>
                                          <span className={`font-mono text-[11px] tabular-nums ${mutedText}`}>
                                            {pipeline.meta}
                                          </span>
                                        </div>
                                        <div className="grid grid-cols-[1fr_auto_1fr_auto_1fr] items-center gap-1.5 tabular-nums">
                                          {pipeline.steps.map((step, idx) => {
                                            const isRunningStep = pendingConditionAction === step.action;
                                            const isStepDisabled = step.disabled || isAnyStockActionPending;
                                            const isArrowActive =
                                              activeItemAnim?.spec.pipelineFlow?.pipelineId === pipeline.id &&
                                              activeItemAnim.spec.pipelineFlow.arrowIndex === idx;

                                            const activeBtnClass = step.isPrimary
                                              ? isAppleIos
                                                ? isAppleIosDark
                                                  ? 'bg-[#34D399] hover:bg-[#2BC08A] border-[#34D399] text-[#061A13]'
                                                  : 'bg-[#141414] hover:bg-[#242424] border-[#141414] text-[#FFFFFF]'
                                                : isMountainGlass
                                                  ? 'bg-[#0D2B2A] hover:bg-[#133D3B] border-[#0D2B2A] text-[#F4FAF9]'
                                                  : isCardy
                                                    ? 'bg-[#141414] hover:bg-[#222222] border-[#141414] text-[#F6F4F1]'
                                                    : 'bg-[#3D6F52] hover:bg-[#2F5941] border-[#3D6F52] text-[#F4F6F3]'
                                              : isModernDark
                                                ? 'bg-white/[0.06] hover:bg-white/[0.11] border-white/12 text-[#EEF6F5]'
                                                : isAppleIos
                                                  ? 'bg-[#EFECE6] hover:bg-[#E5E0D6] border-black/[0.07] text-[#141414]'
                                                  : isCardy
                                                    ? 'bg-[#F5F2EC] hover:bg-[#EAE3D5] border-black/8 text-[#141414]'
                                                    : 'bg-[#E6EFE8] hover:bg-[#DAE7DD] border-[#CFE0D4] text-[#111B14]';

                                            const disabledBtnClass = isModernDark
                                              ? 'bg-white/[0.02] border-white/8 text-[#9FB3AF] opacity-40'
                                              : 'bg-black/[0.025] border-black/6 text-[#6E6A63] opacity-45';

                                            return (
                                              <React.Fragment key={step.title}>
                                                <button
                                                  type="button"
                                                  disabled={isStepDisabled}
                                                  onClick={() => void triggerStockConditionAction(selectedStockItem, step.action)}
                                                  className={`min-h-[46px] px-1.5 py-1.5 rounded-[12px] border flex flex-col items-center justify-center text-center transition-colors active:scale-[0.98] ${step.disabled
                                                    ? `${disabledBtnClass} cursor-not-allowed`
                                                    : isAnyStockActionPending
                                                      ? `${activeBtnClass} opacity-70 cursor-wait`
                                                      : `${activeBtnClass} cursor-pointer`
                                                    }`}
                                                >
                                                  <span className="text-[11px] font-semibold leading-tight">
                                                    {step.title}
                                                  </span>
                                                  {isRunningStep ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin mt-0.5" />
                                                  ) : (
                                                    <span className="font-mono text-[10px] opacity-70 leading-tight mt-0.5">
                                                      {step.sub}
                                                    </span>
                                                  )}
                                                </button>
                                                {idx < pipeline.steps.length - 1 && (
                                                  <motion.span
                                                    key={
                                                      isArrowActive
                                                        ? `arrow-${pipeline.id}-${idx}-${activeItemAnim?.seq}`
                                                        : `arrow-${pipeline.id}-${idx}-idle`
                                                    }
                                                    aria-hidden="true"
                                                    initial={false}
                                                    animate={
                                                      isArrowActive && !prefersReducedMotion
                                                        ? { x: [0, 3, 0] }
                                                        : { x: 0 }
                                                    }
                                                    transition={{ duration: 0.32, ease: STOCK_ANIM_EASE }}
                                                    className={`inline-flex shrink-0 transition-colors ${isArrowActive && activeToneTokens
                                                      ? activeToneTokens.arrowInk
                                                      : isModernDark
                                                        ? 'text-white/25'
                                                        : 'text-black/25'
                                                      }`}
                                                  >
                                                    <ArrowRight className="w-3.5 h-3.5" />
                                                  </motion.span>
                                                )}
                                              </React.Fragment>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    ))}

                                  {/* Row 4: Afkir Permanen */}
                                  {onUpdateCondition && (
                                    <div className="py-3.5 space-y-2">
                                      {confirmAfkir ? (
                                        <div
                                          className={`p-2.5 rounded-[14px] border flex items-center justify-between gap-2 text-[12px] ${isModernDark
                                            ? 'bg-[#450A0A]/45 border-[#DC2626]/35'
                                            : 'bg-[#FEF2F2] border-[#FECACA]'
                                            }`}
                                        >
                                          <span
                                            className={`font-medium ${isModernDark ? 'text-[#FCA5A5]' : 'text-[#B91C1C]'
                                              }`}
                                          >
                                            Hapus 1 unit {confirmAfkir} permanen
                                          </span>
                                          <div className="flex items-center gap-1.5 shrink-0">
                                            <button
                                              type="button"
                                              disabled={isAnyStockActionPending}
                                              onClick={() => setConfirmAfkir(null)}
                                              className={`px-3 py-1.5 rounded-full font-semibold cursor-pointer ${isModernDark
                                                ? 'bg-white/12 text-[#EEF6F5]'
                                                : 'bg-[#FFFFFF] text-[#141414]'
                                                }`}
                                            >
                                              Batal
                                            </button>
                                            <button
                                              type="button"
                                              disabled={isAnyStockActionPending}
                                              onClick={() => {
                                                const action =
                                                  confirmAfkir === 'kotor' ? 'afkirKotor' : 'afkirRusak';
                                                void (async () => {
                                                  const ok = await triggerStockConditionAction(
                                                    selectedStockItem,
                                                    action
                                                  );
                                                  if (ok) setConfirmAfkir(null);
                                                })();
                                              }}
                                              className="px-3 py-1.5 rounded-full bg-[#C22D2D] text-[#FFFFFF] font-semibold cursor-pointer inline-flex items-center gap-1"
                                            >
                                              {pendingConditionAction === 'afkirKotor' ||
                                                pendingConditionAction === 'afkirRusak' ? (
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                              ) : (
                                                'Hapus'
                                              )}
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <>
                                          <div className={`text-[12px] font-medium ${mutedText}`}>
                                            Afkir permanen
                                          </div>
                                          <div className="grid grid-cols-2 gap-2 text-[12px] font-semibold tabular-nums">
                                            <button
                                              type="button"
                                              disabled={selectedStockItem.stockDirty === 0 || isAnyStockActionPending}
                                              onClick={() => setConfirmAfkir('kotor')}
                                              className={`min-h-[38px] px-3 rounded-full border flex items-center justify-center gap-1.5 transition-colors ${selectedStockItem.stockDirty === 0
                                                ? `${isModernDark
                                                  ? 'bg-white/[0.02] border-white/8 text-[#9FB3AF] opacity-40'
                                                  : 'bg-black/[0.025] border-black/6 text-[#6E6A63] opacity-45'
                                                } cursor-not-allowed`
                                                : isModernDark
                                                  ? 'bg-white/[0.05] hover:bg-[#F95C4B]/18 border-white/12 text-[#FCA5A5] cursor-pointer'
                                                  : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C] cursor-pointer'
                                                }`}
                                            >
                                              <Trash2 className="w-3.5 h-3.5 stroke-[1.75] shrink-0" />
                                              <span>Afkir Kotor ({selectedStockItem.stockDirty})</span>
                                            </button>
                                            <button
                                              type="button"
                                              disabled={selectedStockItem.stockDamaged === 0 || isAnyStockActionPending}
                                              onClick={() => setConfirmAfkir('rusak')}
                                              className={`min-h-[38px] px-3 rounded-full border flex items-center justify-center gap-1.5 transition-colors ${selectedStockItem.stockDamaged === 0
                                                ? `${isModernDark
                                                  ? 'bg-white/[0.02] border-white/8 text-[#9FB3AF] opacity-40'
                                                  : 'bg-black/[0.025] border-black/6 text-[#6E6A63] opacity-45'
                                                } cursor-not-allowed`
                                                : isModernDark
                                                  ? 'bg-white/[0.05] hover:bg-[#F95C4B]/18 border-white/12 text-[#FCA5A5] cursor-pointer'
                                                  : 'bg-[#FEF2F2] hover:bg-[#FEE2E2] border-[#FECACA] text-[#B91C1C] cursor-pointer'
                                                }`}
                                            >
                                              <Trash2 className="w-3.5 h-3.5 stroke-[1.75] shrink-0" />
                                              <span>Afkir Rusak ({selectedStockItem.stockDamaged})</span>
                                            </button>
                                          </div>
                                        </>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-3">
                            {filteredEquipment.length === 0 ? (
                              <div
                                className={`border rounded-[24px] p-6 text-center space-y-3 ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'mira-ambient-card border-white/10 text-[#8E9893]'
                                    : 'mira-ambient-card border-black/[0.07] text-[#6E6A63]'
                                  : 'bg-[var(--sabana-surface)] border-[var(--sabana-border)] text-[var(--sabana-muted)]'
                                  }`}
                              >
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
                                  className={`min-h-[36px] px-4 py-1.5 rounded-full text-[12px] font-semibold cursor-pointer transition-colors ${isAppleIos
                                    ? isAppleIosDark
                                      ? 'bg-[#F5F4F1] text-[#09110F]'
                                      : 'bg-[#141414] text-[#FFFFFF]'
                                    : 'bg-[#F4F6F3] text-[#111B14]'
                                    }`}
                                >
                                  Reset filter
                                </button>
                              </div>
                            ) : (
                              filteredEquipment.map((eq) => {
                                const rentedCount = (eq.stockPrepared || 0) + eq.stockInUse;
                                const washCount = eq.stockDirty + (eq.stockWashing || 0);
                                const repairCount = eq.stockDamaged + (eq.stockRepairing || 0);
                                const careCount = washCount + repairCount;
                                const eqTotalSafe = Math.max(1, eq.totalStock);
                                const eqMutedText = isAppleIos
                                  ? isAppleIosDark
                                    ? 'text-[#8E9893]'
                                    : 'text-[#6E6A63]'
                                  : isCardy
                                    ? 'text-[#6E6A63]'
                                    : 'text-[#586B5E]';
                                const eqInkText = isAppleIos
                                  ? isAppleIosDark
                                    ? 'text-[#F5F7F6]'
                                    : 'text-[#141414]'
                                  : isCardy
                                    ? 'text-[#000000]'
                                    : 'text-[#111B14]';

                                return (
                                  <div
                                    key={eq.id}
                                    className={`rounded-[24px] p-4 transition-colors border ${isAppleIos
                                      ? isAppleIosDark
                                        ? 'mira-ambient-card border-white/10 text-[#F5F7F6]'
                                        : 'mira-ambient-card border-black/[0.07] text-[#141414] shadow-[0_4px_16px_rgba(20,20,20,0.04)]'
                                      : isCardy
                                        ? 'mg-data-card bg-[#FFFFFF] text-[#141414] border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.06)]'
                                        : 'bg-[#F4F6F3] text-[#111B14] border-[#D2DFD6]'
                                      }`}
                                  >
                                    {/* Top Row: Studio Photo + Title & Price */}
                                    <div className="flex items-center gap-3">
                                      <div
                                        className={`w-14 h-14 rounded-[16px] overflow-hidden border shrink-0 ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'bg-[#16221E] border-white/10'
                                            : 'bg-[#F5F4F1] border-black/[0.07]'
                                          : isCardy
                                            ? 'bg-[#E4DED2] border-black/5'
                                            : 'bg-[#E6EFE8] border-[#CFE0D4]'
                                          }`}
                                      >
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
                                          <span className={`text-[11px] font-medium truncate ${eqMutedText}`}>
                                            {eq.category}
                                          </span>
                                          <span className={`text-[13px] font-bold tabular-nums shrink-0 ${eqInkText}`}>
                                            {formatRupiah(eq.rentalPricePerDay)}
                                            <span className={`text-[11px] font-medium ${eqMutedText}`}>/hr</span>
                                          </span>
                                        </div>
                                        <h4
                                          className={`${isAppleIos
                                            ? 'font-editorial text-[17.5px] font-medium tracking-[-0.01em]'
                                            : 'font-display text-[15px] font-bold'
                                            } truncate mt-0.5 leading-snug ${eqInkText}`}
                                        >
                                          {eq.name}
                                        </h4>
                                        <div className={`text-[11px] truncate mt-0.5 tabular-nums ${eqMutedText}`}>
                                          {eq.brand} &middot; Total {eq.totalStock} unit
                                        </div>
                                      </div>
                                    </div>

                                    {isAppleIos && (
                                      <div
                                        className={`mt-3 h-1.5 rounded-full overflow-hidden flex ${isAppleIosDark ? 'bg-white/[0.08]' : 'bg-black/[0.06]'
                                          }`}
                                      >
                                        {eq.stockReady > 0 && (
                                          <div
                                            style={{ width: `${Math.min(100, (eq.stockReady / eqTotalSafe) * 100)}%` }}
                                            className="mira-bar-gradient h-full"
                                          />
                                        )}
                                        {rentedCount > 0 && (
                                          <div
                                            style={{ width: `${Math.min(100, (rentedCount / eqTotalSafe) * 100)}%` }}
                                            className={`h-full ${isAppleIosDark ? 'bg-[#5EEAD4]' : 'bg-[#141414]'}`}
                                          />
                                        )}
                                        {careCount > 0 && (
                                          <div
                                            style={{ width: `${Math.min(100, (careCount / eqTotalSafe) * 100)}%` }}
                                            className="mira-bar-terracotta h-full"
                                          />
                                        )}
                                      </div>
                                    )}

                                    {/* Bottom Row: Status Tags + Pill Kelola CTA */}
                                    <div
                                      className={`flex items-center justify-between gap-2 mt-3 pt-3 border-t ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'border-white/10'
                                          : 'border-black/[0.06]'
                                        : isCardy
                                          ? 'border-black/8'
                                          : 'border-[#D2DFD6]'
                                        }`}
                                    >
                                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums">
                                        <span
                                          className={`px-2.5 py-0.5 rounded-full font-semibold ${isAppleIos
                                            ? isAppleIosDark
                                              ? 'bg-[#34D399]/18 text-[#6EE7B7]'
                                              : 'bg-[#1F7A72]/12 text-[#135B54]'
                                            : isCardy
                                              ? 'bg-[#E4DED2] text-[#000000]'
                                              : 'bg-[#E6EFE8] border border-[#CFE0D4] text-[#2F5941]'
                                            }`}
                                        >
                                          Ready {eq.stockReady}
                                        </span>
                                        {rentedCount > 0 && (
                                          <span
                                            className={`px-2.5 py-0.5 rounded-full font-semibold ${isAppleIos
                                              ? isAppleIosDark
                                                ? 'bg-white/14 text-[#F5F7F6]'
                                                : 'bg-[#141414] text-[#FFFFFF]'
                                              : isCardy
                                                ? 'bg-[#000000] text-[#F6F4F1]'
                                                : 'bg-[#111B14]/[0.07] text-[#111B14]'
                                              }`}
                                          >
                                            Sewa {rentedCount}
                                          </span>
                                        )}
                                        {washCount > 0 && (
                                          <span
                                            className={`px-2.5 py-0.5 rounded-full font-semibold ${isAppleIos
                                              ? isAppleIosDark
                                                ? 'bg-[#A86B3C]/24 text-[#F2C39B]'
                                                : 'bg-[#A86B3C]/14 text-[#8A5026]'
                                              : 'bg-[#FEF3C7] text-[#92400E]'
                                              }`}
                                          >
                                            Cuci {washCount}
                                          </span>
                                        )}
                                        {repairCount > 0 && (
                                          <span
                                            className={`px-2.5 py-0.5 rounded-full font-semibold ${isAppleIos
                                              ? isAppleIosDark
                                                ? 'bg-[#DC2626]/20 text-[#FCA5A5]'
                                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                                              : isCardy
                                                ? 'bg-[#F95C4B]/15 text-[#F95C4B]'
                                                : 'bg-[#FEE2E2] text-[#B91C1C]'
                                              }`}
                                          >
                                            Rusak {repairCount}
                                          </span>
                                        )}
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() => setExpandedStockId(eq.id)}
                                        className={`min-h-[36px] pl-3.5 pr-1.5 py-1 rounded-full text-[12px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors shrink-0 ${isAppleIos
                                          ? isAppleIosDark
                                            ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                                            : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                          : isMountainGlass
                                            ? isMountainGlassDark
                                              ? 'mg-preserve-white hover:opacity-90'
                                              : 'mg-preserve-pine mg-preserve-white-text hover:brightness-110'
                                            : isCardy
                                              ? 'bg-[#000000] hover:bg-[#1A1A1A] text-[#F6F4F1]'
                                              : 'bg-[#111B14] hover:bg-[#1E2720] text-[#F4F6F3]'
                                          }`}
                                      >
                                        <span>Kelola</span>
                                        <span
                                          className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                                            ? 'bg-[#666533] text-[#FFFFFF]'
                                            : isMountainGlass
                                              ? isMountainGlassDark
                                                ? 'bg-[#2DD4BF] text-[#0A2221]'
                                                : 'bg-[#666533] text-[#FFFFFF]'
                                              : isCardy
                                                ? 'bg-[#F95C4B] text-[#FFFFFF]'
                                                : 'bg-[#3D6F52] text-[#F4F6F3]'
                                            }`}
                                        >
                                          <ArrowRight className="w-3.5 h-3.5 stroke-[2]" />
                                        </span>
                                      </button>
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  );
                })()}

                {/* =============================================================== */}
                {/* TAB 5: PROFIL & LOGIN (Gear Filters Fresh Trail Green Style)    */}
                {/* =============================================================== */}
                {activeTab === 'profil' && (
                  <div className="space-y-4">
                    {currentUser ? (
                      isCardy ? (() => {
                        const userInitials =
                          currentUser.name
                            .split(' ')
                            .map((part) => part[0])
                            .filter(Boolean)
                            .slice(0, 2)
                            .join('')
                            .toUpperCase() || 'SA';
                        const renderSettingIcon = (
                          icon: React.ReactNode,
                          tone: 'neutral' | 'terracotta' | 'danger' = 'neutral'
                        ) =>
                          isMountainGlass ? (
                            <span
                              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${tone === 'danger'
                                ? 'bg-[#E63C3A]/14 border border-[#E63C3A]/30 text-[#E63C3A]'
                                : 'mg-icon-badge'
                                }`}
                            >
                              {icon}
                            </span>
                          ) : isAppleIos ? (
                            <span
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${tone === 'danger'
                                ? 'bg-[var(--sabana-crimson-surface)] text-[var(--sabana-crimson)]'
                                : tone === 'terracotta'
                                  ? isAppleIosDark
                                    ? 'bg-[#A86B3C]/24 text-[#E0A370]'
                                    : 'bg-[#A86B3C]/14 text-[#A86B3C]'
                                  : isAppleIosDark
                                    ? 'bg-white/[0.08] text-[#F5F7F6]'
                                    : 'bg-[#EFECE6] text-[#141414]'
                                }`}
                            >
                              {icon}
                            </span>
                          ) : (
                            icon
                          );

                        return (
                          <div className="space-y-4 text-[var(--sabana-ink)]">
                            {/* Profile Header */}
                            {isMountainGlass ? (
                              <div className="rounded-[24px] bg-[#FFFFFF]/44 backdrop-blur-xl border border-white/54 p-4 space-y-3.5 shadow-[0_10px_28px_rgba(10,30,29,0.12)]">
                                <div className="flex items-center gap-3.5">
                                  <div className="relative w-[60px] h-[60px] rounded-full bg-[#0D2B2A] text-[#F4FAF9] font-display text-[20px] font-extrabold flex items-center justify-center shrink-0 shadow-sm">
                                    {userInitials}
                                    <span
                                      title="Aktif · Gudang Jombor"
                                      className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#2DD4BF] border-2 border-[#FFFFFF]"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <h3 className="font-display text-[18px] font-extrabold tracking-[-0.02em] text-[#141414] truncate">
                                      {currentUser.name}
                                    </h3>
                                    <p className="text-[12px] text-[#4A463F] font-medium truncate">
                                      {currentUser.role} &middot; {currentUser.username || currentUser.email}
                                    </p>
                                  </div>
                                </div>
                                <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                                  <div className="rounded-[14px] bg-[#E4DED2] border border-white/45 py-2 px-1.5">
                                    <div className="text-[#706F6C] text-[10px]">Peran</div>
                                    <div className="font-bold text-[#141414] truncate">{currentUser.role || 'Admin'}</div>
                                  </div>
                                  <div className="rounded-[14px] bg-[#E4DED2] border border-white/45 py-2 px-1.5">
                                    <div className="text-[#706F6C] text-[10px]">Gudang</div>
                                    <div className="font-bold text-[#141414] truncate">Jombor</div>
                                  </div>
                                  <div className="rounded-[14px] bg-[#E4DED2] border border-white/45 py-2 px-1.5">
                                    <div className="text-[#706F6C] text-[10px]">Status</div>
                                    <div className="font-bold text-[#1F7A72] dark:text-[#2DD4BF]">Aktif</div>
                                  </div>
                                </div>
                              </div>
                            ) : isAppleIos ? (
                              <div className="sabana-hero-profil rounded-[26px] p-4 text-[#FFFFFF] space-y-4">
                                <div className="flex items-center gap-3.5">
                                  <div className="relative w-[62px] h-[62px] rounded-full bg-[#E7E1CE] border border-white/40 font-editorial text-[24px] font-medium text-[#2E1F14] flex items-center justify-center shrink-0">
                                    {userInitials}
                                    <span
                                      title="Aktif · Gudang Jombor"
                                      className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full bg-[#9BA02A] border-2 border-[#39423D]"
                                    />
                                  </div>
                                  <div className="min-w-0">
                                    <h3 className="font-editorial text-[24px] font-medium leading-tight tracking-[-0.01em] text-white truncate">
                                      {currentUser.name}
                                    </h3>
                                    <p className="text-[12px] text-white/80 font-medium truncate mt-0.5">
                                      {currentUser.role} &middot; {currentUser.username || currentUser.email}
                                    </p>
                                  </div>
                                </div>

                                <div
                                  className={`rounded-[18px] p-3 grid grid-cols-3 divide-x text-center tabular-nums sabana-hero-inset-glass ${isAppleIosDark
                                    ? 'text-[#F5F7F6] divide-white/15'
                                    : 'text-[#141414] divide-[#2E1F14]/12'
                                    }`}
                                >
                                  <div className="px-2">
                                    <div className={`text-[10px] font-medium ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                                      Peran
                                    </div>
                                    <div className="text-[12.5px] font-bold truncate mt-0.5">
                                      {currentUser.role || 'Admin'}
                                    </div>
                                  </div>
                                  <div className="px-2">
                                    <div className={`text-[10px] font-medium ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                                      Gudang
                                    </div>
                                    <div className="text-[12.5px] font-bold truncate mt-0.5">
                                      Jombor
                                    </div>
                                  </div>
                                  <div className="px-2">
                                    <div className={`text-[10px] font-medium ${isAppleIosDark ? 'text-[#E7E1CE]/85' : 'text-[#2E1F14]/78'}`}>
                                      Mode
                                    </div>
                                    <div
                                      className={`text-[12.5px] font-bold truncate mt-0.5 ${isAppleIosDark ? 'text-[#C8CB74]' : 'text-[#39423D]'
                                        }`}
                                    >
                                      {isDarkPreset ? 'Gelap' : 'Terang'}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center text-center pt-2 pb-1">
                                <div className="relative w-[80px] h-[80px] rounded-full font-display text-[24px] font-extrabold flex items-center justify-center shadow-sm bg-[#141414] text-[#FFFFFF]">
                                  {userInitials}
                                  <span
                                    title="Aktif · Gudang Jombor"
                                    className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-[#14B8A6] border-[3px] border-[#F7F3EE]"
                                  />
                                </div>
                                <h3 className="font-display text-[21px] font-extrabold tracking-[-0.02em] text-[var(--sabana-ink)] mt-3">
                                  {currentUser.name}
                                </h3>
                                <p className="text-[12.5px] text-[var(--sabana-muted)] font-medium">
                                  {currentUser.role} &middot; {currentUser.username || currentUser.email}
                                </p>
                              </div>
                            )}

                            {profileSaveFeedback && (
                              <div
                                className={`px-3.5 py-2 rounded-full border text-[12px] font-medium flex items-center gap-2 ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'mira-ambient-card border-white/10 text-[#F5F7F6]'
                                    : 'mira-ambient-card border-black/[0.07] text-[#141414]'
                                  : 'bg-[#FFFFFF]/80 backdrop-blur-md border-white/60 text-[#141414]'
                                  }`}
                              >
                                <CheckCircle2
                                  className={`w-4 h-4 shrink-0 ${isAppleIosDark ? 'text-[#34D399]' : 'text-[#1F7A72]'
                                    }`}
                                />
                                <span>{profileSaveFeedback}</span>
                              </div>
                            )}

                            {isEditingProfile && (
                              <form
                                onSubmit={handleSaveProfileName}
                                className={`rounded-[22px] border p-4 space-y-3 ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'mira-ambient-card border-white/10 text-[#F5F7F6]'
                                    : 'mira-ambient-card border-black/[0.07] text-[#141414] shadow-[0_6px_18px_rgba(20,20,20,0.05)]'
                                  : 'bg-[#FFFFFF]/90 backdrop-blur-md border-black/10 shadow-[0_6px_18px_rgba(20,20,20,0.06)]'
                                  }`}
                              >
                                <label
                                  htmlFor="cardy-edit-profile-name"
                                  className={`block text-[12px] font-medium ${isAppleIosDark ? 'text-[#8E9893]' : 'text-[#706F6C]'
                                    }`}
                                >
                                  Nama tampilan
                                </label>
                                <input
                                  id="cardy-edit-profile-name"
                                  type="text"
                                  required
                                  minLength={2}
                                  maxLength={40}
                                  value={profileNameDraft}
                                  onChange={(e) => setProfileNameDraft(e.target.value)}
                                  placeholder="Nama pegawai..."
                                  className={`w-full px-3.5 py-2.5 text-[14px] rounded-[14px] border focus:outline-none focus:ring-2 ${isAppleIosDark
                                    ? 'bg-[#16221E] border-white/12 text-[#F5F7F6] placeholder-[#8E9893] focus:ring-[#34D399]/25'
                                    : 'bg-[#F5F4F1] border-black/10 text-[#141414] placeholder-[#6E6A63] focus:ring-[#1F7A72]/20'
                                    }`}
                                />
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setIsEditingProfile(false)}
                                    className={`px-3.5 py-2 rounded-full text-[12px] font-semibold cursor-pointer ${isAppleIosDark
                                      ? 'bg-white/10 hover:bg-white/16 text-[#F5F7F6]'
                                      : 'bg-[#EFECE6] hover:bg-[#E4DFD5] text-[#141414]'
                                      }`}
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={profileNameDraft.trim().length < 2}
                                    className={`px-4 py-2 rounded-full text-[12px] font-semibold disabled:opacity-40 cursor-pointer ${isAppleIosDark
                                      ? 'bg-[#34D399] hover:bg-[#2BC08A] text-[#061A13]'
                                      : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                      }`}
                                  >
                                    Simpan
                                  </button>
                                </div>
                              </form>
                            )}

                            {isAppleIos && (
                              <div className="px-1 text-[12.5px] font-editorial italic text-[var(--sabana-muted)]">
                                Preferensi &amp; operasional akun
                              </div>
                            )}

                            {/* Minimalist Profile Menu List (Clean Grouped Settings ala Mira / iOS) */}
                            <div
                              className={`rounded-[26px] border px-4 py-1 divide-y ${isAppleIos
                                ? isAppleIosDark
                                  ? 'mira-ambient-card border-white/10 divide-white/[0.08]'
                                  : 'mira-ambient-card border-black/[0.07] divide-black/[0.06] shadow-[0_4px_18px_rgba(20,20,20,0.04)]'
                                : 'bg-[#FFFFFF]/80 backdrop-blur-md border-white/70 shadow-[0_8px_24px_rgba(20,20,20,0.06)] divide-black/6'
                                }`}
                            >
                              {/* Edit Profil */}
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileNameDraft(currentUser.name);
                                  setIsEditingProfile((prev) => !prev);
                                }}
                                className="w-full flex items-center justify-between py-3 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-3.5">
                                  {renderSettingIcon(<Pencil className="w-[18px] h-[18px] stroke-[1.75]" />)}
                                  <span className="text-[15px] font-semibold text-[var(--sabana-ink)]">
                                    Edit Profil
                                  </span>
                                </div>
                                <ChevronRight className="w-4 h-4 text-[var(--sabana-muted)]" />
                              </button>

                              {/* Mode Layar — Sakelar Langsung Terang | Gelap */}
                              <div className="flex items-center justify-between py-3 gap-2">
                                <div className="flex items-center gap-3.5 min-w-0">
                                  {renderSettingIcon(
                                    isDarkPreset ? (
                                      <Moon className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />
                                    ) : (
                                      <Sun className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />
                                    ),
                                    'terracotta'
                                  )}
                                  <div className="min-w-0">
                                    <div className="text-[15px] font-semibold text-[var(--sabana-ink)]">
                                      Mode Layar
                                    </div>
                                    <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                      Sabana Clean &middot; {isDarkPreset ? 'Gelap' : 'Terang'}
                                    </div>
                                  </div>
                                </div>
                                <div
                                  role="group"
                                  aria-label="Pilih mode terang atau gelap"
                                  className={`p-0.5 rounded-full inline-flex items-center gap-0.5 shrink-0 border ${isAppleIosDark
                                    ? 'bg-[#1B2420] border-white/10'
                                    : 'bg-[#EFECE6] border-black/[0.07]'
                                    }`}
                                >
                                  <button
                                    type="button"
                                    aria-pressed={!isDarkPreset}
                                    onClick={() => handleSelectStyle('apple-ios')}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${!isDarkPreset
                                      ? 'bg-[#141414] text-[#FFFFFF] shadow-xs'
                                      : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                                      }`}
                                  >
                                    <Sun className="w-3 h-3" />
                                    <span>Terang</span>
                                  </button>
                                  <button
                                    type="button"
                                    aria-pressed={isDarkPreset}
                                    onClick={() => handleSelectStyle('apple-ios-dark')}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${isDarkPreset
                                      ? 'bg-[#34D399] text-[#061A13] shadow-xs'
                                      : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                                      }`}
                                  >
                                    <Moon className="w-3 h-3" />
                                    <span>Gelap</span>
                                  </button>
                                </div>
                              </div>

                              {/* Cookies & Penyimpanan Lokal */}
                              <div className="flex items-center justify-between py-3 gap-2">
                                <div className="flex items-center gap-3.5 min-w-0">
                                  {renderSettingIcon(<Cookie className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />)}
                                  <div className="min-w-0">
                                    <div className="text-[15px] font-semibold text-[var(--sabana-ink)]">
                                      Cookies &amp; Cache
                                    </div>
                                    <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                      Sesi login &amp; preferensi tampilan lokal
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOrderSearchQuery('');
                                    setOrderFilter('Semua');
                                    setStockSearchQuery('');
                                    setSelectedCategory(null);
                                    handleSelectStyle('apple-ios');
                                    setAdminBg(resetAdminBackground());
                                    resetPwaInstallPromptPreference();
                                    onShowToast?.('success', 'Preferensi lokal & filter berhasil direset.');
                                  }}
                                  className={`px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer shrink-0 transition-colors ${isAppleIosDark
                                    ? 'bg-white/10 hover:bg-white/16 text-[#F5F7F6]'
                                    : 'bg-[#EFECE6] hover:bg-[#E4DFD5] text-[#141414]'
                                    }`}
                                >
                                  Reset
                                </button>
                              </div>

                              {/* Panduan Pegawai (In-App Guide) */}
                              <button
                                type="button"
                                onClick={() => setIsGuideOpen(true)}
                                className="w-full flex items-center justify-between py-3 text-left cursor-pointer"
                              >
                                <div className="flex items-center gap-3.5 min-w-0">
                                  {renderSettingIcon(<BookOpen className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />)}
                                  <div className="min-w-0">
                                    <div className="text-[15px] font-semibold text-[var(--sabana-ink)]">
                                      Panduan Pegawai
                                    </div>
                                    <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                      Alur cepat catat pesanan, stok &amp; rekap
                                    </div>
                                  </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-[var(--sabana-muted)] shrink-0" />
                              </button>

                              {/* Mode Desktop */}
                              {onSwitchToDesktop && (
                                <button
                                  type="button"
                                  onClick={onSwitchToDesktop}
                                  className="w-full flex items-center justify-between py-3 text-left cursor-pointer"
                                >
                                  <div className="flex items-center gap-3.5">
                                    {renderSettingIcon(<Monitor className="w-[18px] h-[18px] stroke-[1.75]" />)}
                                    <span className="text-[15px] font-semibold text-[var(--sabana-ink)]">
                                      Mode Desktop
                                    </span>
                                  </div>
                                  <span
                                    aria-hidden="true"
                                    className="w-10 h-6 rounded-full bg-[var(--sabana-primary)] p-0.5 flex items-center justify-end shrink-0"
                                  >
                                    <span className="w-5 h-5 rounded-full bg-[#FFFFFF] shadow-xs" />
                                  </span>
                                </button>
                              )}

                              {/* 5. Aplikasi PWA */}
                              {(isStandalonePwa || canInstallPwa || isIosSafari) && (
                                <div className="flex items-center justify-between py-3 gap-2">
                                  <div className="flex items-center gap-3.5 min-w-0">
                                    {renderSettingIcon(<Download className="w-[18px] h-[18px] stroke-[1.75] shrink-0" />)}
                                    <div className="min-w-0">
                                      <div className="text-[15px] font-semibold text-[var(--sabana-ink)]">Aplikasi PWA</div>
                                      <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                        {isStandalonePwa
                                          ? 'Terpasang sebagai aplikasi'
                                          : canInstallPwa
                                            ? 'Pasang di layar utama'
                                            : 'Safari: Share lalu Add to Home'}
                                      </div>
                                    </div>
                                  </div>
                                  {canInstallPwa && !isStandalonePwa && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const outcome = await triggerInstallPrompt();
                                        if (outcome === 'accepted') {
                                          onShowToast?.('success', 'Sabana Adventure berhasil dipasang!');
                                        }
                                      }}
                                      className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold cursor-pointer shrink-0 ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'bg-[#34D399] hover:bg-[#2BC08A] text-[#061A13]'
                                          : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                                        : 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)]'
                                        }`}
                                    >
                                      Pasang
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* 6. Keluar */}
                              {onLogout && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingConfirmAction({
                                      title: 'Keluar dari Akun?',
                                      description:
                                        'Anda perlu masuk kembali untuk mengakses dashboard operasional Sabana Adventure.',
                                      confirmLabel: 'Ya, Keluar',
                                      onConfirm: () => onLogout(),
                                    })
                                  }
                                  className="w-full flex items-center justify-between py-3 text-left text-[var(--sabana-crimson)] cursor-pointer"
                                >
                                  <div className="flex items-center gap-3.5">
                                    {renderSettingIcon(<LogOut className="w-[18px] h-[18px] stroke-[1.75]" />, 'danger')}
                                    <span className="text-[15px] font-semibold">Keluar</span>
                                  </div>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })() : (
                        <div className="space-y-4">
                          {/* Hero Profil Pegawai (Non-Cardy) */}
                          <div className="rounded-[28px] p-5 space-y-5 shadow-[0_18px_38px_-14px_rgba(0,0,0,0.35)] bg-[#3D6F52] text-[#F4F6F3]">
                            {/* Top Bar: Outlet Status + Edit Circle */}
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${isCardy
                                  ? 'bg-[#F95C4B] text-[#FFFFFF]'
                                  : 'bg-white/15 border border-white/15 text-[#F4F6F3]'
                                  }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${isCardy ? 'bg-white' : 'bg-[#A8F0C6]'}`} />
                                <span>Aktif &middot; Gudang Jombor</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setProfileNameDraft(currentUser.name);
                                  setIsEditingProfile((prev) => !prev);
                                }}
                                aria-label={isEditingProfile ? 'Batal edit profil' : 'Edit nama profil'}
                                className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/15 text-[#F4F6F3] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                              >
                                {isEditingProfile ? (
                                  <X className="w-4 h-4 stroke-[2]" />
                                ) : (
                                  <Pencil className="w-3.5 h-3.5 stroke-[2]" />
                                )}
                              </button>
                            </div>

                            {/* Centered Stone Avatar + Name & Role */}
                            {isCardy ? (
                              <div className="flex flex-col items-center text-center py-1 space-y-2.5">
                                <div className="w-[72px] h-[72px] rounded-full bg-[#E4DED2] text-[#000000] font-display text-[22px] font-extrabold flex items-center justify-center shadow-sm">
                                  {currentUser.name
                                    .split(' ')
                                    .map((part) => part[0])
                                    .filter(Boolean)
                                    .slice(0, 2)
                                    .join('')
                                    .toUpperCase() || 'SA'}
                                </div>
                                <div className="space-y-0.5 min-w-0 max-w-full">
                                  <h3 className="font-display text-[22px] font-bold leading-tight tracking-[-0.02em] text-[#FFFFFF] truncate">
                                    {currentUser.name}
                                  </h3>
                                  <p className="text-[12.5px] font-medium text-[#9E9B95] truncate">
                                    {currentUser.role} &middot; {currentUser.username || currentUser.email}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <>
                                {/* Editorial Name & Role */}
                                <div className="space-y-1">
                                  <h3 className="font-display text-[26px] font-bold leading-[1.1] tracking-[-0.02em] text-[#F4F6F3] truncate">
                                    {currentUser.name}
                                  </h3>
                                  <p className="text-[13px] font-medium text-[#F4F6F3]/85 truncate">
                                    {currentUser.role} &middot; {currentUser.username || currentUser.email}
                                  </p>
                                </div>

                                {/* Centered Avatar + Translucent Side Circles */}
                                <div className="flex items-center justify-between gap-4 px-3 py-1">
                                  <div
                                    title="Role terverifikasi"
                                    className="w-12 h-12 rounded-full bg-white/15 border border-white/15 text-[#F4F6F3] flex items-center justify-center shrink-0"
                                  >
                                    <ShieldCheck className="w-5 h-5 stroke-[1.8]" />
                                  </div>

                                  <div className="flex flex-col items-center">
                                    <div className="w-20 h-20 rounded-full border-2 bg-[#111B14] border-white/25 text-[#F4F6F3] font-display text-[24px] font-bold flex items-center justify-center shadow-lg">
                                      {currentUser.name
                                        .split(' ')
                                        .map((part) => part[0])
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .join('')
                                        .toUpperCase() || 'SA'}
                                    </div>
                                    <span className="text-[11px] font-medium text-[#F4F6F3]/80 mt-1.5">
                                      Pegawai Sabana
                                    </span>
                                  </div>

                                  <div
                                    title="Sabana Adventure Basecamp"
                                    className="w-12 h-12 rounded-full bg-white/15 border border-white/15 text-[#F4F6F3] flex items-center justify-center shrink-0"
                                  >
                                    <Tent className="w-5 h-5 stroke-[1.8]" />
                                  </div>
                                </div>
                              </>
                            )}

                            {profileSaveFeedback && (
                              <div className="px-3.5 py-2 rounded-full bg-[#111B14]/35 border border-white/15 text-[12px] font-medium text-[#F4F6F3] flex items-center gap-2">
                                <CheckCircle2 className="w-4 h-4 text-[#A8F0C6] shrink-0" />
                                <span>{profileSaveFeedback}</span>
                              </div>
                            )}

                            {isEditingProfile && (
                              <form
                                onSubmit={handleSaveProfileName}
                                className="p-3.5 rounded-[18px] bg-[#111B14]/25 border border-white/15 space-y-3"
                              >
                                <div>
                                  <label
                                    htmlFor="edit-profile-name"
                                    className="block text-[11px] font-semibold text-[#F4F6F3]/85 mb-1.5"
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
                                    className="w-full min-h-[42px] px-4 py-2 rounded-full bg-white/15 border border-white/20 focus:border-[#F4F6F3] focus:outline-none text-[13px] text-[#F4F6F3] placeholder-[#F4F6F3]/60"
                                  />
                                  <p className="text-[11px] text-[#F4F6F3]/70 mt-1.5">
                                    Tersimpan di sesi perangkat dan langsung memperbarui avatar header
                                  </p>
                                </div>
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setIsEditingProfile(false)}
                                    className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-[12px] font-semibold text-[#F4F6F3] cursor-pointer transition-colors"
                                  >
                                    Batal
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={profileNameDraft.trim().length < 2}
                                    className="min-h-[36px] px-4 py-1.5 rounded-full bg-[#F4F6F3] hover:bg-[#E6EFE8] text-[#111B14] text-[12px] font-semibold disabled:opacity-40 cursor-pointer transition-colors"
                                  >
                                    Simpan
                                  </button>
                                </div>
                              </form>
                            )}

                            {/* Signature Bottom Pill CTA (Monitor | Tampilan Desktop | ›››) */}
                            {onSwitchToDesktop && (
                              <button
                                type="button"
                                onClick={onSwitchToDesktop}
                                className={`w-full min-h-[58px] p-1.5 rounded-full flex items-center justify-between gap-3 cursor-pointer transition-all shadow-[0_14px_28px_-10px_rgba(0,0,0,0.45)] ${isCardy
                                  ? 'bg-[#F6F4F1] hover:bg-[#E4DED2] text-[#000000]'
                                  : 'bg-[#111B14] hover:bg-[#19261D] text-[#F4F6F3]'
                                  }`}
                              >
                                <span
                                  className={`w-11 h-11 rounded-full text-[#FFFFFF] flex items-center justify-center shrink-0 ${isCardy ? 'bg-[#F95C4B]' : 'bg-[#3D6F52]'
                                    }`}
                                >
                                  <Monitor className="w-4 h-4 stroke-[2]" />
                                </span>
                                <span className="font-display text-[13.5px] font-semibold tracking-[-0.01em] truncate">
                                  Tampilan Desktop
                                </span>
                                <span className={`pr-4 flex items-center -space-x-1.5 shrink-0 ${isCardy ? 'text-[#6E6A63]' : 'text-[#F4F6F3]/75'}`}>
                                  <ChevronRight className="w-4 h-4 opacity-45" />
                                  <ChevronRight className="w-4 h-4 opacity-75" />
                                  <ChevronRight className="w-4 h-4" />
                                </span>
                              </button>
                            )}
                          </div>

                          {/* Pengaturan Tema & Cookies (Mode Gelap) */}
                          <div className="bg-[var(--sabana-surface)] text-[var(--sabana-ink)] border border-[var(--sabana-border)] rounded-[22px] px-4 py-1 divide-y divide-[var(--sabana-border)]">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isDarkPreset}
                              onClick={() =>
                                handleSelectStyle(toggleStyleDarkMode(stylePreset))
                              }
                              className="w-full flex items-center justify-between py-3 text-left cursor-pointer"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-8 h-8 rounded-full bg-[#3D6F52]/20 text-[#9FC6AE] flex items-center justify-center shrink-0">
                                  {isDarkPreset ? (
                                    <Moon className="w-4 h-4 stroke-[1.8]" />
                                  ) : (
                                    <Sun className="w-4 h-4 stroke-[1.8]" />
                                  )}
                                </span>
                                <div>
                                  <div className="text-[13.5px] font-bold text-[var(--sabana-ink)]">
                                    Tema Gelap
                                  </div>
                                  <div className="text-[11px] text-[var(--sabana-muted)]">
                                    {isDarkPreset
                                      ? 'Aktif · ketuk untuk kembali ke tema terang'
                                      : 'Nonaktif · ketuk untuk aktifkan tema gelap'}
                                  </div>
                                </div>
                              </div>
                              <span
                                aria-hidden="true"
                                className={`w-10 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${isDarkPreset
                                  ? 'bg-[#3D6F52] justify-end'
                                  : 'bg-white/20 justify-start'
                                  }`}
                              >
                                <span className="w-5 h-5 rounded-full bg-[#F4F6F3] shadow-xs" />
                              </span>
                            </button>

                            <div className="flex items-center justify-between py-3 gap-2">
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-8 h-8 rounded-full bg-white/10 text-[var(--sabana-ink)] flex items-center justify-center shrink-0">
                                  <Cookie className="w-4 h-4 stroke-[1.8]" />
                                </span>
                                <div className="min-w-0">
                                  <div className="text-[13.5px] font-bold text-[var(--sabana-ink)]">
                                    Cookies &amp; Cache
                                  </div>
                                  <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                    Sesi login &amp; preferensi tampilan lokal
                                  </div>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setOrderSearchQuery('');
                                  setOrderFilter('Semua');
                                  setStockSearchQuery('');
                                  setSelectedCategory(null);
                                  handleSelectStyle('mountain-glass');
                                  setAdminBg(resetAdminBackground());
                                  resetPwaInstallPromptPreference();
                                  onShowToast?.('success', 'Preferensi lokal & filter berhasil direset.');
                                }}
                                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/18 text-[var(--sabana-ink)] text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
                              >
                                Reset
                              </button>
                            </div>
                          </div>

                          {/* Aplikasi PWA */}
                          {(isStandalonePwa || canInstallPwa || isIosSafari) && (
                            <div
                              className={`rounded-[22px] overflow-hidden text-[13px] border ${isAppleIos
                                ? isAppleIosDark
                                  ? 'bg-[#141917] text-[#F5F7F6] border-white/[0.08]'
                                  : 'bg-[#FFFFFF] text-[#141414] border-black/8'
                                : isCardy
                                  ? 'bg-[#FFFFFF] text-[#000000] border-black/8'
                                  : 'bg-[#F4F6F3] text-[#111B14] border-[#D2DFD6]'
                                }`}
                            >
                              <div className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span
                                    className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isAppleIos
                                      ? isAppleIosDark
                                        ? 'bg-white/10 text-[#F5F7F6]'
                                        : 'bg-[#F5F4F1] text-[#141414]'
                                      : isCardy
                                        ? 'bg-[#E4DED2] text-[#000000]'
                                        : 'bg-[#E6EFE8] text-[#2F5941]'
                                      }`}
                                  >
                                    <Download className="w-4 h-4 stroke-[1.8]" />
                                  </span>
                                  <div className="min-w-0">
                                    <div
                                      className={`font-semibold ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'text-[#F5F7F6]'
                                          : 'text-[#141414]'
                                        : isCardy
                                          ? 'text-[#000000]'
                                          : 'text-[#111B14]'
                                        }`}
                                    >
                                      Aplikasi PWA
                                    </div>
                                    <div
                                      className={`text-[11px] truncate ${isAppleIos
                                        ? isAppleIosDark
                                          ? 'text-[#8E9893]'
                                          : 'text-[#6E6A63]'
                                        : isCardy
                                          ? 'text-[#6E6A63]'
                                          : 'text-[#586B5E]'
                                        }`}
                                    >
                                      {isStandalonePwa
                                        ? 'Terpasang sebagai aplikasi'
                                        : canInstallPwa
                                          ? 'Pasang di layar utama perangkat'
                                          : 'Safari: ketuk Share lalu Tambah ke Layar Utama'}
                                    </div>
                                  </div>
                                </div>
                                {canInstallPwa && !isStandalonePwa && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const outcome = await triggerInstallPrompt();
                                      if (outcome === 'accepted') {
                                        onShowToast?.('success', 'Sabana Adventure berhasil dipasang!');
                                      }
                                    }}
                                    className={`min-h-[34px] px-3.5 rounded-full text-xs font-semibold cursor-pointer transition-colors shrink-0 ${isAppleIos
                                      ? isAppleIosDark
                                        ? 'bg-[#F5F4F1] hover:opacity-90 text-[#09110F]'
                                        : 'bg-[#141414] hover:bg-[#2A2A2A] text-[#FFFFFF]'
                                      : isCardy
                                        ? 'bg-[#000000] hover:bg-[#F95C4B] text-[#FFFFFF]'
                                        : 'bg-[#111B14] hover:bg-[#3D6F52] text-[#F4F6F3]'
                                      }`}
                                  >
                                    Pasang
                                  </button>
                                )}
                              </div>
                            </div>
                          )}

                          {/* Aksi Keluar */}
                          {onLogout && (
                            <button
                              type="button"
                              onClick={onLogout}
                              className={`w-full min-h-[50px] px-4 py-3 rounded-full border flex items-center justify-between text-[13px] font-semibold transition-colors cursor-pointer ${isCardy
                                ? 'bg-[#FFFFFF] hover:bg-[#F95C4B]/10 border-black/8 text-[#F95C4B]'
                                : 'bg-[var(--sabana-surface)] hover:bg-[var(--sabana-crimson-surface)] border-[var(--sabana-border)] text-[var(--sabana-crimson)]'
                                }`}
                            >
                              <div className="flex items-center gap-3">
                                <LogOut className="w-4 h-4 stroke-[1.8]" />
                                <span>Keluar dari Akun</span>
                              </div>
                              <ChevronRight className="w-4 h-4 stroke-[1.8] opacity-65" />
                            </button>
                          )}
                        </div>
                      )
                    ) : isCardy ? (
                      <div className="py-4 space-y-5 text-[#141414]">
                        <div className="text-center space-y-1.5">
                          <div className="inline-flex w-12 h-12 rounded-[14px] bg-[#141414] text-[#FFFFFF] items-center justify-center relative mx-auto shadow-sm">
                            <Tent className="w-5 h-5" />
                            <span className="absolute -right-1 top-3 w-2.5 h-2.5 rounded-full bg-[#E63C3A] ring-2 ring-[#F6F4F1]" />
                          </div>
                          <h3 className="font-display text-[23px] font-extrabold tracking-[-0.025em] text-[#141414]">
                            Selamat Datang Kembali
                          </h3>
                          <p className="text-[12.5px] text-[#706F6C]">
                            Masuk ke akun pegawai Sabana Adventure
                          </p>
                        </div>

                        {loginSuccessToast && (
                          <div className="bg-[#E4DED2] text-[#141414] text-[12px] font-medium p-3 rounded-[14px] flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#14B8A6] shrink-0" />
                            <span>Berhasil masuk ke akun admin</span>
                          </div>
                        )}

                        <form onSubmit={handleMobileLogin} className="space-y-3.5">
                          <div className="relative">
                            <User className="w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 text-[#706F6C]" />
                            <input
                              id="mobile-username"
                              type="text"
                              required
                              value={loginUsername}
                              onChange={(e) => setLoginUsername(e.target.value)}
                              placeholder="Username pegawai"
                              className="w-full min-h-[48px] text-[14px] pl-11 pr-4 py-2.5 bg-transparent border border-black/25 rounded-[14px] focus:outline-none focus:border-[#141414] text-[#141414] placeholder-[#706F6C] transition-colors"
                            />
                          </div>

                          <div className="relative">
                            <Lock className="w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 text-[#706F6C]" />
                            <input
                              id="mobile-password"
                              type={showPassword ? 'text' : 'password'}
                              required
                              value={loginPassword}
                              onChange={(e) => setLoginPassword(e.target.value)}
                              placeholder="Kata sandi"
                              className="w-full min-h-[48px] text-[14px] pl-11 pr-11 py-2.5 bg-transparent border border-black/25 rounded-[14px] focus:outline-none focus:border-[#141414] text-[#141414] placeholder-[#706F6C] transition-colors"
                            />
                            <button
                              type="button"
                              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                              onClick={() => setShowPassword(!showPassword)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#706F6C] hover:text-[#141414] cursor-pointer"
                            >
                              {showPassword ? <EyeOff className="w-4 h-4 stroke-[1.75]" /> : <Eye className="w-4 h-4 stroke-[1.75]" />}
                            </button>
                          </div>

                          <div className="flex items-center justify-between text-[12px]">
                            <label className="flex items-center gap-2 cursor-pointer text-[#706F6C]">
                              <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="w-4 h-4 rounded-[4px] accent-[#E63C3A]"
                              />
                              <span>Ingat saya</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => onSwitchToLogin?.()}
                              className="font-semibold text-[#706F6C] hover:text-[#141414] cursor-pointer"
                            >
                              Lupa sandi?
                            </button>
                          </div>

                          <button
                            type="submit"
                            disabled={isLoggingIn}
                            className="w-full min-h-[50px] rounded-[14px] bg-[#E63C3A] hover:bg-[#D43331] disabled:opacity-60 text-[#FFFFFF] font-display text-[14px] font-bold tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_10px_22px_rgba(230,60,58,0.28)]"
                          >
                            <LogIn className="w-4 h-4 stroke-[2]" />
                            <span>{isLoggingIn ? 'Memproses...' : 'MASUK'}</span>
                          </button>
                        </form>
                      </div>
                    ) : (
                      <div className="rounded-[28px] p-5 space-y-5 shadow-[0_18px_38px_-14px_rgba(0,0,0,0.45)] bg-[#3D6F52] text-[#F4F6F3]">
                        <div>
                          <h3 className="font-display text-[24px] font-bold tracking-[-0.02em] text-[#F4F6F3]">
                            Masuk ke Sabana
                          </h3>
                          <p className="text-[12.5px] text-[#F4F6F3]/80 mt-1">
                            Kelola transaksi rental alat outdoor dengan cepat dan terstruktur
                          </p>
                        </div>

                        {loginSuccessToast && (
                          <div className="bg-[#111B14]/35 border border-white/15 text-[#F4F6F3] text-[12px] font-medium p-3 rounded-full flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-[#A8F0C6] shrink-0" />
                            <span>Berhasil masuk ke akun admin</span>
                          </div>
                        )}

                        <form onSubmit={handleMobileLogin} className="space-y-4">
                          <div>
                            <label
                              htmlFor="mobile-username"
                              className="block text-[12px] font-semibold text-[#F4F6F3]/90 mb-1.5"
                            >
                              Username
                            </label>
                            <div className="relative">
                              <User className="w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 text-[#F4F6F3]/75" />
                              <input
                                id="mobile-username"
                                type="text"
                                required
                                value={loginUsername}
                                onChange={(e) => setLoginUsername(e.target.value)}
                                placeholder="Username pegawai"
                                className="w-full min-h-[46px] text-[14px] pl-11 pr-4 py-2.5 bg-white/15 border border-white/20 rounded-full focus:bg-white/22 focus:outline-none focus:border-[#F4F6F3] text-[#F4F6F3] placeholder-[#F4F6F3]/65 transition-colors"
                              />
                            </div>
                          </div>

                          <div>
                            <label
                              htmlFor="mobile-password"
                              className="block text-[12px] font-semibold text-[#F4F6F3]/90 mb-1.5"
                            >
                              Kata Sandi
                            </label>
                            <div className="relative">
                              <Lock className="w-4 h-4 stroke-[1.75] absolute left-4 top-1/2 -translate-y-1/2 text-[#F4F6F3]/75" />
                              <input
                                id="mobile-password"
                                type={showPassword ? 'text' : 'password'}
                                required
                                value={loginPassword}
                                onChange={(e) => setLoginPassword(e.target.value)}
                                placeholder="Kata sandi"
                                className="w-full min-h-[46px] text-[14px] pl-11 pr-11 py-2.5 bg-white/15 border border-white/20 rounded-full focus:bg-white/22 focus:outline-none focus:border-[#F4F6F3] text-[#F4F6F3] placeholder-[#F4F6F3]/65 transition-colors"
                              />
                              <button
                                type="button"
                                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center text-[#F4F6F3]/75 hover:text-[#F4F6F3] cursor-pointer"
                              >
                                {showPassword ? <EyeOff className="w-4 h-4 stroke-[1.75]" /> : <Eye className="w-4 h-4 stroke-[1.75]" />}
                              </button>
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[12.5px]">
                            <label className="flex items-center gap-2 cursor-pointer text-[#F4F6F3]/85">
                              <input
                                type="checkbox"
                                checked={rememberMe}
                                onChange={(e) => setRememberMe(e.target.checked)}
                                className="w-4 h-4 rounded-[4px] accent-[#111B14]"
                              />
                              <span>Ingat saya</span>
                            </label>
                            <button
                              type="button"
                              onClick={() => onSwitchToLogin?.()}
                              className="font-semibold text-[#F4F6F3] hover:underline cursor-pointer"
                            >
                              Lupa sandi?
                            </button>
                          </div>

                          <button
                            type="submit"
                            disabled={isLoggingIn}
                            className="w-full min-h-[58px] p-1.5 rounded-full bg-[#111B14] hover:bg-[#19261D] disabled:opacity-60 text-[#F4F6F3] flex items-center justify-between gap-3 transition-all cursor-pointer shadow-[0_14px_28px_-10px_rgba(0,0,0,0.55)]"
                          >
                            <span className="w-11 h-11 rounded-full bg-[#3D6F52] text-[#F4F6F3] flex items-center justify-center shrink-0">
                              <LogIn className="w-4 h-4 stroke-[2]" />
                            </span>
                            <span className="font-display text-[14px] font-semibold">
                              {isLoggingIn ? 'Memproses...' : 'Masuk Sekarang'}
                            </span>
                            <span className="pr-4 flex items-center -space-x-1.5 text-[#F4F6F3]/75 shrink-0">
                              <ChevronRight className="w-4 h-4 opacity-45" />
                              <ChevronRight className="w-4 h-4 opacity-75" />
                              <ChevronRight className="w-4 h-4" />
                            </span>
                          </button>
                        </form>
                      </div>
                    )}

                    {/* Footer Copyright */}
                    <footer className="pt-2 pb-4 text-center space-y-0.5">
                      <div
                        className={`text-[11px] font-medium ${isMountainGlass
                          ? 'mg-on-backdrop'
                          : isCardyDark
                            ? 'text-[#D6DDD7]'
                            : 'text-[var(--sabana-muted)]'
                          }`}
                      >
                        Sabana Adventure &middot; Penyewaan Alat Outdoor Yogyakarta
                      </div>
                      <div
                        className={`text-[11px] tabular-nums ${isMountainGlass
                          ? 'mg-on-backdrop-muted'
                          : isCardyDark
                            ? 'text-[#A0ACA2]'
                            : 'text-[var(--sabana-muted)]/85'
                          }`}
                      >
                        &copy; 2026 Capstone Project Team A26-CS204
                      </div>
                    </footer>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </motion.main>

        {/* ================================================================= */}
        {/* 3. FLOATING BOTTOM NAVIGATION BAR                                 */}
        {/* ================================================================= */}
        {!isQuickOrderOpen && (
          <>
            {isCardy ? (
              <div className="fixed bottom-[max(1rem,calc(env(safe-area-inset-bottom)*0.5+0.25rem))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.5rem)] max-w-[406px] flex items-center gap-2.5">
                <LayoutGroup id="cardy-bottom-nav">
                  <nav
                    aria-label="Navigasi Utama Mobile"
                    className={`flex-1 h-[58px] rounded-full p-1.5 flex items-center justify-between gap-1 ${isAppleIos
                      ? 'sabana-liquid-nav'
                      : isMountainGlass
                        ? `mg-preserve-pine border backdrop-blur-xl ${isMountainGlassDark ? 'border-[#CEE8E5]/18' : 'border-white/16'} shadow-[0_16px_36px_rgba(6,20,20,0.4)]`
                        : 'bg-[#000000] shadow-[0_12px_32px_rgba(0,0,0,0.28)]'
                      }`}
                  >
                    {(
                      [
                        { id: 'beranda' as const, label: 'Beranda', icon: Tent },
                        { id: 'pesanan' as const, label: 'Pesanan', icon: Package, badge: pendingCount },
                        { id: 'stok' as const, label: 'Stok', icon: Layers },
                        { id: 'profil' as const, label: 'Pengaturan', icon: Settings },
                      ] as const
                    ).map(({ id, label, icon: Icon, badge }: { id: 'beranda' | 'pesanan' | 'stok' | 'profil'; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }) => {
                      const isActive = displayNavTab === id && !isQuickOrderOpen;
                      const activeTextColor = isAppleIos
                        ? isAppleIosDark
                          ? 'text-[#2E1F14]'
                          : 'text-[#FFFFFF]'
                        : isMountainGlass
                          ? 'text-[#0A2221]'
                          : isCardyDark
                            ? 'text-[#111111]'
                            : '';
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => handleSelectBottomTab(id)}
                          aria-label={label}
                          aria-current={isActive ? 'page' : undefined}
                          className={`apple-pressable relative z-10 h-[46px] rounded-full flex items-center justify-center cursor-pointer transition-colors duration-200 ${isActive
                            ? 'flex-[1.95] px-2.5 gap-1.5'
                            : isAppleIos
                              ? isAppleIosDark
                                ? 'flex-1 px-2 text-[#E7E1CE]/72 hover:text-[#FFFFFF]'
                                : 'flex-1 px-2 text-[#2E1F14]/72 hover:text-[#2E1F14]'
                              : 'flex-1 px-2 text-[#F6F4F1]/75 hover:text-[#F6F4F1]'
                            }`}
                        >
                          {isActive && (
                            <motion.span
                              layoutId="cardy-bottom-nav-pill"
                              style={{ borderRadius: 9999 }}
                              transition={APPLE_SPRING_DEFAULT}
                              className={`absolute inset-0 will-change-transform ${isAppleIos
                                ? 'sabana-liquid-pill'
                                : isMountainGlass
                                  ? 'mg-preserve-white'
                                  : isCardyDark
                                    ? 'cardy-dark-preserve-light'
                                    : 'bg-[#E4DED2]'
                                }`}
                            />
                          )}
                          <div
                            className={`relative z-10 flex items-center justify-center shrink-0 ${isActive ? activeTextColor : ''
                              }`}
                          >
                            <Icon className={`w-[18px] h-[18px] transition-transform duration-200 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                            {!isActive && badge && badge > 0 ? (
                              <span
                                className={`cardy-dark-preserve-badge mg-preserve-badge absolute -top-2 -right-2.5 min-w-[16px] h-[16px] px-1 bg-[#E63C3A] text-[#FFFFFF] text-[9px] leading-none font-bold rounded-full flex items-center justify-center tabular-nums ring-[1.5px] transition-colors duration-200 ${isAppleIos
                                  ? isAppleIosDark
                                    ? 'ring-[#18201D]/90'
                                    : 'ring-white/80'
                                  : isMountainGlass
                                    ? 'ring-[#0A2221]'
                                    : 'ring-[#000000]'
                                  }`}
                              >
                                {badge}
                              </span>
                            ) : null}
                          </div>
                          {isActive && (
                            <motion.span
                              initial={{ opacity: 0, scale: 0.94 }}
                              animate={{ opacity: 1, scale: 1 }}
                              transition={{ duration: 0.16, ease: 'easeOut' }}
                              className={`relative z-10 text-[12px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 ${activeTextColor}`}
                            >
                              <span>{label}</span>
                              {badge && badge > 0 ? (
                                <span className="cardy-dark-preserve-badge mg-preserve-badge min-w-[18px] h-[18px] px-1.5 bg-[#E63C3A] text-[#FFFFFF] text-[10px] leading-none font-bold rounded-full inline-flex items-center justify-center tabular-nums">
                                  {badge}
                                </span>
                              ) : null}
                            </motion.span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </LayoutGroup>

                <button
                  type="button"
                  onPointerDown={() => void preloadStaffAssistantPanel()}
                  onClick={() => setIsAssistantOpen(true)}
                  aria-label="Buka Asisten Sabana AI"
                  title="Asisten Sabana AI"
                  className={`group apple-pressable w-[58px] h-[58px] rounded-full flex items-center justify-center transition-[transform,filter] cursor-pointer shrink-0 ${isAppleIos
                    ? 'sabana-liquid-fab-dock p-[3.5px]'
                    : isMountainGlass
                      ? 'shadow-[0_12px_28px_rgba(6,20,20,0.36)]'
                      : 'shadow-[0_8px_20px_rgba(0,0,0,0.22)]'
                    }`}
                >
                  <span className="sabana-ai-fab-orb relative w-full h-full rounded-full flex items-center justify-center overflow-hidden transition-[filter] duration-200 group-hover:brightness-105">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[12%] left-[19%] w-[36%] h-[18%] rounded-full -rotate-[24deg]"
                      style={{
                        background: 'radial-gradient(ellipse, rgba(255,255,255,0.86) 0%, transparent 74%)',
                      }}
                    />
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className="relative z-10 w-[20px] h-[20px] drop-shadow-[0_1.5px_2.5px_rgba(4,20,19,0.48)] transition-transform duration-300 ease-out group-hover:scale-110"
                    >
                      <path
                        d="M11 5.6C11.38 10.45 13.05 12.12 17.9 12.5C13.05 12.88 11.38 14.55 11 19.4C10.62 14.55 8.95 12.88 4.1 12.5C8.95 12.12 10.62 10.45 11 5.6Z"
                        fill="#FFFFFF"
                      />
                      <path
                        d="M18.1 3.5C18.28 5.75 19.05 6.52 21.3 6.7C19.05 6.88 18.28 7.65 18.1 9.9C17.92 7.65 17.15 6.88 14.9 6.7C17.15 6.52 17.92 5.75 18.1 3.5Z"
                        fill="#FFFFFF"
                        fillOpacity="0.92"
                      />
                    </svg>
                  </span>
                </button>
              </div>
            ) : (
              <nav
                aria-label="Navigasi Utama Mobile"
                className="fixed bottom-[max(0.625rem,calc(env(safe-area-inset-bottom)*0.34))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-1.25rem)] max-w-[406px] rounded-full bg-[var(--sabana-surface)]/80 dark:bg-[#1E2720]/75 backdrop-blur-md border border-black/10 dark:border-white/14 shadow-[0_8px_24px_rgba(0,0,0,0.18)] ring-1 ring-inset ring-white/15"
              >
                <div className="grid grid-cols-5 h-[58px] px-2 items-center">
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
                        className={`relative flex flex-col items-center justify-center h-[46px] rounded-full transition-colors duration-150 cursor-pointer ${isActive
                          ? 'text-[var(--sabana-ink)]'
                          : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                          }`}
                      >
                        <div className="relative">
                          <Icon className={`w-5 h-5 transition-colors ${isActive ? 'stroke-[2]' : 'stroke-[1.6]'}`} />
                          {badge && badge > 0 ? (
                            <span className="absolute -top-1 -right-2 w-4 h-4 bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
                              {badge}
                            </span>
                          ) : null}
                        </div>
                        <span className={`text-[10.5px] mt-0.5 whitespace-nowrap ${isActive ? 'font-bold' : 'font-normal'}`}>
                          {label}
                        </span>
                      </button>
                    );
                  })}

                  {/* Center Circular FAB (Asisten Sabana AI) */}
                  <div className="flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setIsAssistantOpen(true)}
                      aria-label="Buka Asisten Sabana AI"
                      title="Asisten Sabana AI"
                      className="w-11 h-11 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] shadow-md flex items-center justify-center active:scale-95 transition-[transform,background-color] cursor-pointer"
                    >
                      <Sparkles className="w-5 h-5 stroke-[2] text-[var(--sabana-on-primary)]" />
                    </button>
                  </div>

                  {[
                    { id: 'stok' as const, label: 'Stok', icon: Layers },
                    { id: 'profil' as const, label: 'Pengaturan', icon: Settings },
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
                        className={`relative flex flex-col items-center justify-center h-[46px] rounded-full transition-colors duration-150 cursor-pointer ${isActive
                          ? 'text-[var(--sabana-ink)]'
                          : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                          }`}
                      >
                        <div className="relative">
                          <Icon className={`w-5 h-5 transition-colors ${isActive ? 'stroke-[2]' : 'stroke-[1.6]'}`} />
                        </div>
                        <span className={`text-[10.5px] mt-0.5 whitespace-nowrap ${isActive ? 'font-bold' : 'font-normal'}`}>
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
          </>
        )}

        {/* ================================================================= */}
        {/* 4B. FILTER PESANAN BOTTOM SHEET                                   */}
        {/* ================================================================= */}
        <AnimatePresence>
          {isOrderFilterOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filter Pesanan"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsOrderFilterOpen(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={APPLE_SPRING_DEFAULT}
                style={{ y: filterSheetDrag.y, touchAction: 'none' }}
                onPointerDown={filterSheetDrag.handlePointerDown}
                onPointerMove={filterSheetDrag.handlePointerMove}
                onPointerUp={filterSheetDrag.handlePointerUp}
                onPointerCancel={filterSheetDrag.handlePointerCancel}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[430px] rounded-t-[28px] border-t px-5 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-5 shadow-[0_-16px_40px_rgba(0,0,0,0.22)] ${isMountainGlass ? 'mg-sheet-surface ' : ''}${isAppleIos
                  ? isAppleIosDark
                    ? 'mira-ambient-card border-white/12 text-[#F5F7F6]'
                    : 'mira-ambient-card border-black/[0.08] text-[#141414]'
                  : isModernDark
                    ? 'bg-[#181B18] border-white/12 text-[#F4F2EE]'
                    : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
                  }`}
              >
                <div className="flex justify-center py-1 cursor-grab active:cursor-grabbing">
                  <span className={`w-10 h-1 rounded-full ${isModernDark ? 'bg-white/20' : 'bg-black/15'}`} />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3
                    className={`${isAppleIos
                      ? 'font-editorial text-[20px] font-medium tracking-[-0.01em]'
                      : 'font-display text-[17px] font-extrabold tracking-[-0.02em]'
                      }`}
                  >
                    Filter Pesanan
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsOrderFilterOpen(false)}
                    aria-label="Tutup filter pesanan"
                    className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${isAppleIos
                      ? isAppleIosDark
                        ? 'bg-white/10 hover:bg-white/16 text-[#F5F7F6]'
                        : 'bg-[#EFECE6] hover:bg-[#E4DFD5] text-[#141414]'
                      : isModernDark
                        ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                        : 'bg-[#F4F1EB] hover:bg-[#E4DED2] text-[#141414]'
                      }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Ringkasan Aktivitas Histogram (ala Filter Sheet Mira / iOS) */}
                <div
                  className={`rounded-[20px] border p-3.5 space-y-2.5 ${isAppleIos
                    ? isAppleIosDark
                      ? 'bg-white/[0.04] border-white/10'
                      : 'bg-[#F5F4F1]/85 border-black/[0.06]'
                    : isModernDark
                      ? 'bg-white/5 border-white/10'
                      : 'bg-[#FAF8F5] border-black/7'
                    }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[12.5px] font-bold">
                      <span
                        className={`w-7 h-7 rounded-full flex items-center justify-center ${isAppleIos
                          ? isAppleIosDark
                            ? 'mira-pill-gradient text-[#F5F7F6]'
                            : 'mira-pill-gradient text-[#141414]'
                          : isModernDark
                            ? 'bg-white/10 text-[#EBEBF5]'
                            : 'bg-[#EFEAE2] text-[#141414]'
                          }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 stroke-[1.85]" />
                      </span>
                      Hasil Terfilter
                    </span>
                    <span
                      className={`text-[12.5px] font-bold tabular-nums ${isAppleIos
                        ? isAppleIosDark
                          ? 'text-[#34D399]'
                          : 'text-[#1F7A72]'
                        : 'text-[var(--sabana-primary)]'
                        }`}
                    >
                      {filteredOrders.length} / {orders.length} pesanan
                    </span>
                  </div>
                  <div className="flex items-end gap-[4px] h-[28px] px-0.5" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, idx) => {
                      const ratio = orders.length > 0 ? filteredOrders.length / orders.length : 1;
                      const activeCutoff = Math.max(2, Math.round(ratio * 18));
                      const barHeights = [10, 14, 18, 12, 22, 16, 26, 20, 24, 15, 21, 28, 18, 13, 19, 14, 11, 16];
                      const isFilled = idx < activeCutoff;
                      const isPeakBar = idx === activeCutoff - 1;
                      return (
                        <span
                          key={idx}
                          style={{ height: `${barHeights[idx % barHeights.length]}px` }}
                          className={`flex-1 rounded-full transition-colors ${isFilled
                            ? isAppleIos
                              ? isPeakBar
                                ? 'bg-[#A86B3C]'
                                : 'mira-bar-gradient'
                              : isModernDark
                                ? 'bg-[#EBEBF5]'
                                : 'bg-[#141414]'
                            : isModernDark
                              ? 'bg-white/12'
                              : 'bg-black/10'
                            }`}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Rentang Waktu — Grouped Row */}
                <div className="space-y-2">
                  <div className={`flex items-center gap-2 text-[12px] font-semibold ${isAppleIosDark ? 'text-[#8E9893]' : isModernDark ? 'text-[#A8A49B]' : 'text-[#57534E]'}`}>
                    <Calendar className="w-3.5 h-3.5 stroke-[1.9]" />
                    <span>Rentang waktu</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'all', label: 'Semua' },
                        { id: 'today', label: 'Hari Ini' },
                        { id: '7d', label: '7 Hari' },
                        { id: '30d', label: '30 Hari' },
                      ] as const
                    ).map((opt) => {
                      const active = orderDateRange === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setOrderDateRange(opt.id)}
                          className={`min-h-[38px] px-2 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer truncate ${active
                            ? isAppleIos
                              ? isAppleIosDark
                                ? 'bg-[#F5F4F1] text-[#09110F]'
                                : 'bg-[#141414] text-[#FFFFFF]'
                              : isModernDark
                                ? 'cardy-dark-preserve-light'
                                : 'bg-[#141414] text-[#FFFFFF]'
                            : isAppleIos
                              ? isAppleIosDark
                                ? 'bg-white/[0.08] text-[#D0D7D4] hover:bg-white/[0.14]'
                                : 'bg-[#EFECE6] text-[#141414] hover:bg-[#E5E0D6]'
                              : isModernDark
                                ? 'bg-white/8 text-[#D4D0C7] hover:bg-white/14'
                                : 'bg-[#F4F1EB] text-[#141414] hover:bg-[#E4DED2]'
                            }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Sumber Pesanan — Grouped Row */}
                <div className="space-y-2">
                  <div className={`flex items-center gap-2 text-[12px] font-semibold ${isAppleIosDark ? 'text-[#8E9893]' : isModernDark ? 'text-[#A8A49B]' : 'text-[#57534E]'}`}>
                    <Compass className="w-3.5 h-3.5 stroke-[1.9]" />
                    <span>Sumber pesanan</span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'all', label: 'Semua' },
                        { id: 'customer-catalog', label: 'Katalog' },
                        { id: 'chat-ai', label: 'Chat AI' },
                        { id: 'offline-walkin', label: 'Walk-in' },
                      ] as const
                    ).map((opt) => {
                      const active = orderSourceFilter === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setOrderSourceFilter(opt.id)}
                          className={`min-h-[38px] px-2 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer truncate ${active
                            ? isAppleIos
                              ? isAppleIosDark
                                ? 'bg-[#F5F4F1] text-[#09110F]'
                                : 'bg-[#141414] text-[#FFFFFF]'
                              : isModernDark
                                ? 'cardy-dark-preserve-light'
                                : 'bg-[#141414] text-[#FFFFFF]'
                            : isAppleIos
                              ? isAppleIosDark
                                ? 'bg-white/[0.08] text-[#D0D7D4] hover:bg-white/[0.14]'
                                : 'bg-[#EFECE6] text-[#141414] hover:bg-[#E5E0D6]'
                              : isModernDark
                                ? 'bg-white/8 text-[#D4D0C7] hover:bg-white/14'
                                : 'bg-[#F4F1EB] text-[#141414] hover:bg-[#E4DED2]'
                            }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Action Bar (Primary Pill + Reset Link ala Image 6) */}
                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsOrderFilterOpen(false)}
                    className={`apple-pressable w-full min-h-[46px] px-5 rounded-full text-[13.5px] font-bold cursor-pointer transition-colors tabular-nums ${isAppleIos
                      ? isAppleIosDark
                        ? 'bg-[#F5F4F1] hover:bg-white text-[#09110F] shadow-sm'
                        : 'bg-[#141414] hover:bg-[#242424] text-[#FFFFFF] shadow-sm'
                      : isModernDark
                        ? 'cardy-dark-preserve-light hover:opacity-90'
                        : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                      }`}
                  >
                    Lihat Hasil ({filteredOrders.length} pesanan)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOrderDateRange('all');
                      setOrderSourceFilter('all');
                    }}
                    className={`w-full py-1.5 text-center text-[12.5px] font-semibold hover:underline cursor-pointer ${isAppleIos
                      ? isAppleIosDark
                        ? 'text-[#E0A370]'
                        : 'text-[#A86B3C]'
                      : 'text-[var(--sabana-primary)]'
                      }`}
                  >
                    Reset Filter{(orderDateRange !== 'all' || orderSourceFilter !== 'all') ? ' (aktif)' : ''}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================================= */}
        {/* 4B. FILTER STOK BOTTOM SHEET                                      */}
        {/* ================================================================= */}
        <AnimatePresence>
          {isStockFilterOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Filter Stok"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsStockFilterOpen(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={APPLE_SPRING_DEFAULT}
                style={{ y: stockFilterSheetDrag.y, touchAction: 'none' }}
                onPointerDown={stockFilterSheetDrag.handlePointerDown}
                onPointerMove={stockFilterSheetDrag.handlePointerMove}
                onPointerUp={stockFilterSheetDrag.handlePointerUp}
                onPointerCancel={stockFilterSheetDrag.handlePointerCancel}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[430px] rounded-t-[28px] border-t px-5 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-5 shadow-[0_-16px_40px_rgba(0,0,0,0.22)] ${isMountainGlass ? 'mg-sheet-surface ' : ''}${isAppleIos
                  ? isAppleIosDark
                    ? 'mira-ambient-card border-white/12 text-[#F5F7F6]'
                    : 'mira-ambient-card border-black/[0.08] text-[#141414]'
                  : isModernDark
                    ? 'bg-[#181B18] border-white/12 text-[#F4F2EE]'
                    : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
                  }`}
              >
                <div className="flex justify-center py-1 cursor-grab active:cursor-grabbing">
                  <span className={`w-10 h-1 rounded-full ${isModernDark ? 'bg-white/20' : 'bg-black/15'}`} />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <h3
                    className={`${isAppleIos
                      ? 'font-editorial text-[20px] font-medium tracking-[-0.01em]'
                      : 'font-display text-[17px] font-extrabold tracking-[-0.02em]'
                      }`}
                  >
                    Filter Stok
                  </h3>
                  <button
                    type="button"
                    onClick={() => setIsStockFilterOpen(false)}
                    aria-label="Tutup filter stok"
                    className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors ${isAppleIos
                      ? isAppleIosDark
                        ? 'bg-white/10 hover:bg-white/16 text-[#F5F7F6]'
                        : 'bg-[#EFECE6] hover:bg-[#E4DFD5] text-[#141414]'
                      : isModernDark
                        ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                        : 'bg-[#F4F1EB] hover:bg-[#E4DED2] text-[#141414]'
                      }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-2">
                  <div className={`flex items-center gap-2 text-[12px] font-semibold ${isAppleIosDark ? 'text-[#8E9893]' : isModernDark ? 'text-[#A8A49B]' : 'text-[#57534E]'}`}>
                    <Layers className="w-3.5 h-3.5 stroke-[1.9]" />
                    <span>Kategori alat</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {STOK_CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat;
                      return (
                        <button
                          key={cat || 'all'}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedCategory(cat)}
                          className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all cursor-pointer ${active
                            ? isAppleIos
                              ? isAppleIosDark
                                ? 'bg-[#F5F4F1] text-[#09110F]'
                                : 'bg-[#141414] text-[#FFFFFF]'
                              : isModernDark
                                ? 'cardy-dark-preserve-light'
                                : 'bg-[#141414] text-[#FFFFFF]'
                            : isAppleIos
                              ? isAppleIosDark
                                ? 'bg-white/[0.08] text-[#D0D7D4] hover:bg-white/[0.14]'
                                : 'bg-[#EFECE6] text-[#141414] hover:bg-[#E5E0D6]'
                              : isModernDark
                                ? 'bg-white/8 text-[#D4D0C7] hover:bg-white/14'
                                : 'bg-[#F4F1EB] text-[#141414] hover:bg-[#E4DED2]'
                            }`}
                        >
                          {cat || 'Semua'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsStockFilterOpen(false)}
                    className={`apple-pressable w-full min-h-[46px] px-5 rounded-full text-[13.5px] font-bold cursor-pointer transition-colors tabular-nums ${isAppleIos
                      ? isAppleIosDark
                        ? 'bg-[#F5F4F1] hover:bg-white text-[#09110F] shadow-sm'
                        : 'bg-[#141414] hover:bg-[#242424] text-[#FFFFFF] shadow-sm'
                      : isModernDark
                        ? 'cardy-dark-preserve-light hover:opacity-90'
                        : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                      }`}
                  >
                    Lihat Hasil ({filteredEquipment.length} alat)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={`w-full py-1.5 text-center text-[12.5px] font-semibold hover:underline cursor-pointer ${isAppleIos
                      ? isAppleIosDark
                        ? 'text-[#E0A370]'
                        : 'text-[#A86B3C]'
                      : 'text-[var(--sabana-primary)]'
                      }`}
                  >
                    Reset Filter{selectedCategory !== null ? ' (aktif)' : ''}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================================= */}
        {/* 4C. PANDUAN PEGAWAI BOTTOM SHEET (IN-APP GUIDE)                   */}
        {/* ================================================================= */}
        <AnimatePresence>
          {isGuideOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Panduan Pegawai Sabana Adventure"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsGuideOpen(false)}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={APPLE_SPRING_DEFAULT}
                style={{ y: guideSheetDrag.y }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[430px] max-h-[85vh] overflow-y-auto rounded-t-[28px] border-t px-5 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-[0_-16px_40px_rgba(0,0,0,0.22)] ${isMountainGlass ? 'mg-sheet-surface ' : ''}${isAppleIos
                  ? isAppleIosDark
                    ? 'mira-ambient-card border-white/12 text-[#F5F7F6]'
                    : 'mira-ambient-card border-black/[0.08] text-[#141414]'
                  : isModernDark
                    ? 'bg-[#181B18] border-white/12 text-[#F4F2EE]'
                    : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
                  }`}
              >
                <div
                  style={{ touchAction: 'none' }}
                  onPointerDown={guideSheetDrag.handlePointerDown}
                  onPointerMove={guideSheetDrag.handlePointerMove}
                  onPointerUp={guideSheetDrag.handlePointerUp}
                  onPointerCancel={guideSheetDrag.handlePointerCancel}
                  className="space-y-3 cursor-grab active:cursor-grabbing"
                >
                  <div className="flex justify-center py-1">
                    <span className={`w-10 h-1 rounded-full ${isModernDark ? 'bg-white/20' : 'bg-black/15'}`} />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3
                        className={`${isAppleIos
                          ? 'font-editorial text-[20px] font-medium tracking-[-0.01em]'
                          : 'font-display text-[17px] font-extrabold tracking-[-0.02em]'
                          }`}
                      >
                        Panduan Cepat Pegawai
                      </h3>
                      <p className={`text-[11.5px] mt-0.5 ${isAppleIosDark ? 'text-[#8E9893]' : isModernDark ? 'text-[#A8A49B]' : 'text-[#57534E]'}`}>
                        Alur operasional harian Sabana Adventure Jombor
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsGuideOpen(false)}
                      aria-label="Tutup panduan pegawai"
                      className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${isAppleIos
                        ? isAppleIosDark
                          ? 'bg-white/10 hover:bg-white/16 text-[#F5F7F6]'
                          : 'bg-[#EFECE6] hover:bg-[#E4DFD5] text-[#141414]'
                        : isModernDark
                          ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                          : 'bg-[#F4F1EB] hover:bg-[#E4DED2] text-[#141414]'
                        }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {(
                    [
                      {
                        step: '01',
                        title: 'Catat Pesanan (Chat WA AI atau Walk-in)',
                        desc: 'Ketuk Pesanan Baru (ikon + di tab Pesanan) atau kartu Catat Pesanan dari Chat WA di Asisten. Tempel chat WhatsApp agar AI menyusun draf otomatis, periksa kelengkapan (tanggal kembali, wilayah, metode bayar), lalu simpan. Tombol bintang membuka Asisten untuk tanya stok/harga. Jika layanan AI sedang sibuk, pakai tab Kasir Walk-in.',
                      },
                      {
                        step: '02',
                        title: 'Update Status & Catat Jaminan',
                        desc: 'Di tab Pesanan, proses pesanan berurutan: Diajukan → Disiapkan → Diambil (catat jenis jaminan KTP/SIM/KTM tanpa foto) → Dikembalikan (catat kondisi Kotor/Rusak/Ready). Pembatalan hanya berlaku sebelum alat diambil.',
                      },
                      {
                        step: '03',
                        title: 'Pantau Rekap Harian & Stok Alat',
                        desc: 'Buka Beranda → Rekap Harian untuk cek barang yang perlu disiapkan, sedang di luar, kembali hari ini, atau terlambat. Kelola tambah/ubah/perawatan alat di tab Stok.',
                      },
                      {
                        step: '04',
                        title: 'Baca Prediksi 4 Minggu (Data Science)',
                        desc: 'Ketuk kartu PREDIKSI 4 MINGGU di Overview atau buka tab Insight Bisnis untuk melihat proyeksi unit sewa, estimasi pendapatan, rekap historis, dan saran stok operasional.',
                      },
                    ] as const
                  ).map((item) => (
                    <div
                      key={item.step}
                      className={`rounded-[18px] p-3.5 border flex items-start gap-3 ${isAppleIos
                        ? isAppleIosDark
                          ? 'bg-white/[0.04] border-white/10'
                          : 'bg-[#F5F4F1]/85 border-black/[0.06]'
                        : isModernDark
                          ? 'bg-[#222622] border-white/10'
                          : 'bg-[#F6F4F1] border-black/6'
                        }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-full text-[11px] font-bold tabular-nums flex items-center justify-center shrink-0 mt-0.5 ${isAppleIos
                          ? isAppleIosDark
                            ? 'mira-pill-gradient text-[#F5F7F6] border border-white/10'
                            : 'mira-pill-gradient text-[#141414] border border-black/[0.06]'
                          : isModernDark
                            ? 'cardy-dark-preserve-light'
                            : 'bg-[#141414] text-[#FFFFFF]'
                          }`}
                      >
                        {item.step}
                      </span>
                      <div className="min-w-0 space-y-1">
                        <div className="text-[13px] font-bold leading-snug">{item.title}</div>
                        <p className={`text-[11.5px] leading-relaxed ${isAppleIosDark ? 'text-[#8E9893]' : isModernDark ? 'text-[#B2ADA3]' : 'text-[#57534E]'}`}>
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsGuideOpen(false)}
                  className={`apple-pressable w-full min-h-[44px] rounded-full text-[13px] font-bold cursor-pointer transition-colors ${isAppleIos
                    ? isAppleIosDark
                      ? 'bg-[#E7E1CE] hover:bg-[#EFEBE0] text-[#2E1F14]'
                      : 'bg-[#2E1F14] hover:bg-[#3B281A] text-[#F7F5EE]'
                    : isModernDark
                      ? 'cardy-dark-preserve-light hover:opacity-90'
                      : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                    }`}
                >
                  Mengerti
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================================= */}
        {/* 4C2. GAMBAR LATAR ADMIN PICKER BOTTOM SHEET                       */}
        {/* ================================================================= */}
        <AnimatePresence>
          {isBgSheetOpen && (
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Pilih Gambar Latar Admin"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsBgSheetOpen(false)}
              className="fixed inset-0 z-[75] flex items-end justify-center bg-black/50 backdrop-blur-[2px]"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={APPLE_SPRING_DEFAULT}
                style={{ y: bgSheetDrag.y }}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[430px] max-h-[86dvh] overflow-y-auto rounded-t-[28px] border-t px-5 pt-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-[0_-16px_40px_rgba(0,0,0,0.25)] ${isMountainGlass ? 'mg-sheet-surface ' : ''}${isModernDark
                  ? 'bg-[#181B18] border-white/12 text-[#F4F2EE]'
                  : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
                  }`}
              >
                <div
                  style={{ touchAction: 'none' }}
                  onPointerDown={bgSheetDrag.handlePointerDown}
                  onPointerMove={bgSheetDrag.handlePointerMove}
                  onPointerUp={bgSheetDrag.handlePointerUp}
                  onPointerCancel={bgSheetDrag.handlePointerCancel}
                  className="space-y-3 cursor-grab active:cursor-grabbing"
                >
                  <div className="flex justify-center py-1">
                    <span className={`w-10 h-1 rounded-full ${isModernDark ? 'bg-white/20' : 'bg-black/15'}`} />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-[17px] font-extrabold tracking-[-0.02em]">
                        Gambar Latar Admin
                      </h3>
                      <p className={`text-[11.5px] mt-0.5 ${isModernDark ? 'text-[#A8A49B]' : 'text-[#57534E]'}`}>
                        Pilih preset atau unggah foto sendiri
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsBgSheetOpen(false)}
                      aria-label="Tutup pengaturan gambar latar"
                      className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer transition-colors shrink-0 ${isModernDark
                        ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                        : 'bg-[#F4F1EB] hover:bg-[#E4DED2] text-[#141414]'
                        }`}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Built-In Preset Grid */}
                <div className="grid grid-cols-3 gap-2.5">
                  {ADMIN_BG_PRESETS.map((preset) => {
                    const isSelected = adminBg.presetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          updateAdminBg(
                            {
                              presetId: preset.id,
                              applyToAllPages: adminBg.applyToAllPages,
                            },
                            `Latar diubah ke ${preset.label}.`
                          )
                        }
                        className={`relative h-20 rounded-[14px] overflow-hidden bg-cover bg-center text-left cursor-pointer transition-all ${isSelected
                          ? `ring-2 ring-[#F95C4B] ring-offset-2 ${isModernDark ? 'ring-offset-[#181B18]' : 'ring-offset-[#FFFFFF]'}`
                          : 'border border-black/10 hover:opacity-95'
                          }`}
                        style={{ backgroundImage: `url("${preset.url}")` }}
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
                        />
                        {isSelected && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#F95C4B] text-[#FFFFFF] flex items-center justify-center shadow-xs">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <span className="relative z-10 h-full flex items-end p-2 text-[11px] font-semibold text-[#FFFFFF] leading-tight">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Scope Toggle: Beranda saja vs Semua halaman */}
                <button
                  type="button"
                  role="switch"
                  aria-checked={adminBg.applyToAllPages}
                  onClick={() =>
                    updateAdminBg({
                      ...adminBg,
                      applyToAllPages: !adminBg.applyToAllPages,
                    })
                  }
                  className={`w-full rounded-[18px] px-4 py-3 border flex items-center justify-between gap-3 text-left cursor-pointer ${isModernDark
                    ? 'bg-[#222622] border-white/10'
                    : 'bg-[#F6F4F1] border-black/8'
                    }`}
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold">
                      Terapkan ke semua halaman
                    </div>
                    <div className={`text-[11px] truncate ${isModernDark ? 'text-[#A8A49B]' : 'text-[#57534E]'}`}>
                      Beranda, Pesanan, Stok &amp; Pengaturan
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`w-10 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${adminBg.applyToAllPages
                      ? 'bg-[#14B8A6] justify-end'
                      : isModernDark
                        ? 'bg-white/20 justify-start'
                        : 'bg-[#D6D1C7] justify-start'
                      }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-[#FFFFFF] shadow-xs" />
                  </span>
                </button>

                {/* Upload Custom Photo from Device */}
                <div className="space-y-2.5">
                  <input
                    ref={bgFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBgFileChange}
                    className="hidden"
                    aria-label="Unggah gambar latar dari perangkat"
                  />
                  <button
                    type="button"
                    disabled={isUploadingBg}
                    onClick={() => bgFileInputRef.current?.click()}
                    className={`w-full min-h-[42px] px-4 rounded-[16px] border text-[13px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60 ${isModernDark
                      ? 'bg-[#222622] hover:bg-[#2A2F2A] border-white/12 text-[#F4F2EE]'
                      : 'bg-[#F4F1EB] hover:bg-[#E4DED2] border-black/10 text-[#141414]'
                      }`}
                  >
                    {isUploadingBg ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Memproses foto...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Unggah Foto dari Perangkat</span>
                      </>
                    )}
                  </button>

                  {/* Custom Image URL */}
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1 min-w-0">
                      <Link2
                        className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${isModernDark ? 'text-[#A8A49B]' : 'text-[#706F6C]'
                          }`}
                      />
                      <input
                        type="url"
                        value={customBgUrlInput}
                        onChange={(e) => setCustomBgUrlInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyCustomBgUrl();
                          }
                        }}
                        placeholder="https://... (URL gambar)"
                        aria-label="Masukkan URL gambar latar"
                        className={`w-full min-h-[40px] pl-8 pr-3 rounded-[14px] border text-[12px] focus:outline-none ${isModernDark
                          ? 'bg-[#222622] border-white/12 text-[#F4F2EE] placeholder:text-[#8E8A80]'
                          : 'bg-[#F6F4F1] border-black/10 text-[#141414] placeholder:text-[#706F6C]'
                          }`}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleApplyCustomBgUrl}
                      className="min-h-[40px] px-4 rounded-[14px] bg-[#F95C4B] hover:bg-[#E54D3D] text-[#FFFFFF] text-[12px] font-bold cursor-pointer shrink-0 transition-colors"
                    >
                      Pakai
                    </button>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAdminBg(resetAdminBackground());
                      setCustomBgUrlInput('');
                      onShowToast?.('success', 'Gambar latar dikembalikan ke Pegunungan default.');
                    }}
                    className={`min-h-[44px] px-4 rounded-full text-[13px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${isModernDark
                      ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                      : 'bg-[#E4DED2] hover:bg-[#DBD3C4] text-[#141414]'
                      }`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset Default</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsBgSheetOpen(false)}
                    className={`apple-pressable min-h-[44px] px-4 rounded-full text-[13px] font-bold cursor-pointer transition-colors ${isModernDark
                      ? 'cardy-dark-preserve-light hover:opacity-90'
                      : 'bg-[#141414] hover:bg-[#262626] text-[#FFFFFF]'
                      }`}
                  >
                    Selesai
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================================= */}
        {/* 4D. MODAL KONFIRMASI AKSI SENSITIF (BATAL / HAPUS / KELUAR)       */}
        {/* ================================================================= */}
        <AnimatePresence>
          {pendingConfirmAction && (
            <motion.div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="confirm-action-title"
              aria-describedby="confirm-action-desc"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setPendingConfirmAction(null)}
              className="fixed inset-0 z-[60] flex items-center justify-center p-5 bg-black/60 backdrop-blur-xs"
            >
              <motion.div
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={APPLE_SPRING_DEFAULT}
                onClick={(e) => e.stopPropagation()}
                className={`w-full max-w-[360px] rounded-[26px] border p-5 space-y-4 shadow-[0_20px_48px_rgba(0,0,0,0.32)] ${isMountainGlass ? 'mg-sheet-surface ' : ''}${isModernDark
                  ? 'bg-[#1A1D1A] border-white/12 text-[#F4F2EE]'
                  : 'bg-[#FFFFFF] border-black/10 text-[#141414]'
                  }`}
              >
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#E63C3A]/14 text-[#E63C3A] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h3
                      id="confirm-action-title"
                      className="font-display text-[16px] font-extrabold tracking-[-0.015em] leading-snug"
                    >
                      {pendingConfirmAction.title}
                    </h3>
                    <p
                      id="confirm-action-desc"
                      className={`text-[12.5px] leading-relaxed ${isModernDark ? 'text-[#B2ADA3]' : 'text-[#57534E]'
                        }`}
                    >
                      {pendingConfirmAction.description}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setPendingConfirmAction(null)}
                    className={`min-h-[42px] px-4 rounded-full text-[13px] font-semibold cursor-pointer transition-colors ${isModernDark
                      ? 'bg-white/10 hover:bg-white/16 text-[#F4F2EE]'
                      : 'bg-[#E4DED2] hover:bg-[#DBD3C4] text-[#141414]'
                      }`}
                  >
                    Tidak
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const action = pendingConfirmAction.onConfirm;
                      setPendingConfirmAction(null);
                      action();
                    }}
                    className="apple-pressable min-h-[42px] px-4 rounded-full bg-[#E63C3A] hover:bg-[#D12E2C] text-[#FFFFFF] text-[13px] font-bold cursor-pointer transition-colors"
                  >
                    {pendingConfirmAction.confirmLabel}
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ================================================================= */}
        {/* 5. CEK RESI CEPAT BOTTOM SHEET                                    */}
        {/* ================================================================= */}
        {isReceiptCheckOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Cek Resi Pesanan Mobile"
            onClick={() => setIsReceiptCheckOpen(false)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] max-h-[85vh] bg-[var(--sabana-surface-elevated)] rounded-t-[24px] border-t border-[var(--sabana-border-strong)] flex flex-col overflow-hidden"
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
        <AnimatePresence>
          {isAssistantOpen && (
            <React.Suspense key="staff-assistant" fallback={null}>
              <StaffAssistantPanel
                isOpen={isAssistantOpen}
                onClose={() => setIsAssistantOpen(false)}
                mode="mobile-sheet"
                stocks={detailedStocks}
                orders={orders}
                staffName={staffGreetingName}
                isMountainGlass={isMountainGlass}
                isDark={isModernDark}
                onNavigateTab={(target) => {
                  setIsAssistantOpen(false);
                  setIsQuickOrderOpen(false);
                  if (target === 'pesanan') setActiveTab('pesanan');
                  else if (target === 'stok') setActiveTab('stok');
                  else {
                    setActiveTab('beranda');
                    setBerandaTab('rekap');
                  }
                }}
                onOpenQuickOrder={(rawChat) => {
                  setIsAssistantOpen(false);
                  openQuickOrder('ai-extract', rawChat);
                }}
              />
            </React.Suspense>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
