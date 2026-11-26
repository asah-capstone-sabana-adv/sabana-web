import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Package,
  MessageSquarePlus,
  Calendar,
  BarChart3,
  Layers,
  Settings,
  Headphones,
  LogOut,
  Tent,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Printer,
  RotateCw,
  Plus,
  Trash2,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  User,
  Phone,
  FileText,
  Search,
  Check,
  Flame,
  Moon,
  Compass,
  Wrench,
  Maximize2,
  LogIn,
  SlidersHorizontal,
  ChevronRight,
  XCircle,
  HelpCircle,
  Loader2,
  ShoppingBag,
  PenLine,
  Sun,
  Monitor,
  Download,
  Pencil,
  Folder,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Badge, StatusDot } from '../ui/badge';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { Input, InputGroup } from '../ui/input';
import { Kbd } from '../ui/kbd';
import {
  Sidebar,
  SidebarCount,
  SidebarFolder,
  SidebarFooter,
  SidebarHeader,
  SidebarItem,
  SidebarMeter,
  SidebarRail,
  SidebarRailItem,
  SidebarSection,
} from '../ui/sidebar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input as ShadcnInput } from '../ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../ui/table';
import { SabanaLogo } from '../SabanaLogo';
import {
  applyStylePreset,
  readStylePreset,
  saveStylePreset,
  type StylePreset,
} from '../../utils/theme';
import { FilterPanel } from './FilterPanel';
import { InventoryGrid } from './InventoryGrid';
import { DetailDrawer } from './DetailDrawer';
import { AddItemModal } from './AddItemModal';
import { CustomerCatalogModal } from '../catalog/CustomerCatalogModal';
import { OrderManagementModule } from './OrderManagementModule';
import { ReturnConditionModal } from './ReturnConditionModal';
import { MobileAppView } from '../mobile/MobileAppView';
import { QuickOrderWidget } from './QuickOrderWidget';
import { StockDistributionPieChart } from './StockDistributionPieChart';
import { RevenueInsightBarChart } from './RevenueInsightBarChart';
import { DsBusinessInsightPanel } from './DsBusinessInsightPanel';
import { updateSessionUserName } from '../../utils/authSession';
import {
  isStandaloneDisplayMode,
  subscribeInstallPrompt,
  triggerInstallPrompt,
} from '../../utils/pwa';
import {
  CollateralHandoverModal,
  type CollateralHandoverPayload,
} from '../common/CollateralHandoverModal';
import {
  type DetailedStockItem,
  type OrderRecord,
  type OrderStatus,
  type ReturnConditionBreakdown,
  adjustTotalStockAsset,
  toOutdoorEquipmentList,
  computeDailyRecap,
  computeInventoryOverview,
} from '../../utils/systemDiagramLogic';
import {
  type OutdoorEquipment,
  type InventoryFilterState,
  filterEquipmentList,
  syncDetailedStocksWithOrders,
} from '../../utils/inventoryLogic';
import {
  calculateRentalDays,
  calculateRentalCosts,
  getDefaultRentalDates,
  type RentItem,
  type BookingDraft,
} from '../../utils/dashboardLogic';
import {
  createEmptyBookingDraft,
  resolveChatItemStock,
  toCreateOrderPayload,
  validateOrderDraft,
  type ValidatedBookingDraft,
} from '../../utils/orderValidation';
import { formatRupiah } from '../../utils/rentalAuth';
import { ordersApi } from '../../api/orders';
import { inventoryApi } from '../../api/inventory';
import { chatApi } from '../../api/chat';

interface StoreInventoryDashboardProps {
  onSwitchToLogin?: () => void;
  currentUser?: { username?: string; email?: string; name: string; role: string } | null;
  onLogin?: (user: { username?: string; email?: string; name: string; role: string }) => void;
  onLogout?: () => void;
}

// Sample predefined WhatsApp chats for instant testing
const SAMPLE_CHATS = [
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

type PendingHandover =
  | {
    kind: 'order';
    order: OrderRecord;
    channel: 'desktop' | 'mobile';
  }
  | {
    kind: 'direct';
    draft: ValidatedBookingDraft;
    tab: 'ai-extract' | 'manual-walkin';
    channel: 'desktop' | 'mobile';
    createdOrderId?: string;
    resolve?: (success: boolean) => void;
  };

export const StoreInventoryDashboard: React.FC<StoreInventoryDashboardProps> = ({
  onSwitchToLogin,
  currentUser,
  onLogin,
  onLogout,
}) => {
  // Navigation Modules (Opsi A): 'module-c' (Overview - Default), 'module-b' (Rekap Harian), 'orders' (Manajemen Pesanan), 'module-a' (Tambah Pesanan), 'inventory' (Manajemen Stok Alat)
  const [activeModule, setActiveModule] = useState<'orders' | 'inventory' | 'module-a' | 'module-b' | 'module-c'>('module-c');
  const [isQuickOrderWidgetOpen, setIsQuickOrderWidgetOpen] = useState(false);

  // Customer Catalog Portal Modal State (Diagram Page 1 & 2)
  const [isCustomerCatalogOpen, setIsCustomerCatalogOpen] = useState(false);
  const [stylePreset, setStylePreset] = useState<StylePreset>(() => readStylePreset());
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileNameDraft, setProfileNameDraft] = useState('');
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState('');
  const sidebarSearchRef = useRef<HTMLInputElement | null>(null);
  const [canInstallPwa, setCanInstallPwa] = useState(false);
  const isStandalonePwa = useMemo(() => isStandaloneDisplayMode(), []);

  useEffect(() => subscribeInstallPrompt(setCanInstallPwa), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        sidebarSearchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleSaveDesktopProfileName = (e: React.FormEvent) => {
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
    showToast('success', 'Nama profil diperbarui di sesi perangkat.');
  };

  // Mobile Return Inspection Modal State
  const [mobileInspectingOrder, setMobileInspectingOrder] = useState<OrderRecord | null>(null);

  // Shared collateral handover modal for order pickup and direct walk-in
  const [pendingHandover, setPendingHandover] = useState<PendingHandover | null>(null);

  // System Diagram Core States (Shared across orders, stock, recap, and overview)
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [detailedStocks, setDetailedStocks] = useState<DetailedStockItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  // Global Toast Feedback State (Fitur 8: Berhasil, Gagal/Error Kuota AI, Loading)
  const [toast, setToast] = useState<{
    type: 'success' | 'error' | 'loading';
    message: string;
  } | null>(null);

  const showToast = (type: 'success' | 'error' | 'loading', message: string, duration = 3500) => {
    setToast({ type, message });
    if (type !== 'loading') {
      setTimeout(() => setToast(null), duration);
    }
  };

  async function refreshDashboardData(options?: { silent?: boolean }) {
    if (!options?.silent) {
      setIsLoadingData(true);
    }
    try {
      const [orders, stocks] = await Promise.all([
        ordersApi.getOrders(),
        inventoryApi.getDetailedStocks(),
      ]);
      setAllOrders(orders);
      setDetailedStocks(syncDetailedStocksWithOrders(stocks, orders));
      setSelectedEquipmentId((current) =>
        stocks.some((stock) => stock.id === current) ? current : stocks[0]?.id || ''
      );
      setSelectedStockItemId((current) =>
        stocks.some((stock) => stock.id === current) ? current : stocks[0]?.id || ''
      );
      setDataError(null);
    } catch (error) {
      setDataError(
        error instanceof Error ? error.message : 'Gagal memuat data dashboard.'
      );
    } finally {
      if (!options?.silent) {
        setIsLoadingData(false);
      }
    }
  }

  useEffect(() => {
    void refreshDashboardData();
  }, []);

  // =========================================================================
  // STATE: MANAJEMEN STOK ALAT & INVENTORY TOKO (SINGLE SOURCE OF TRUTH)
  // =========================================================================
  const equipmentList = useMemo(
    () => toOutdoorEquipmentList(detailedStocks),
    [detailedStocks]
  );
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>('');
  const selectedEquipment = useMemo(
    () => equipmentList.find((e) => e.id === selectedEquipmentId) || equipmentList[0] || null,
    [equipmentList, selectedEquipmentId]
  );
  const [selectedInventoryDate, setSelectedInventoryDate] = useState('10 Juli 2026');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [inventoryFilters, setInventoryFilters] = useState<InventoryFilterState>({
    categories: [],
    conditions: [],
    priceRange: [0, 100000],
    brands: [],
    searchQuery: '',
    quickTab: 'all',
  });

  const filteredEquipment = useMemo(() => {
    return filterEquipmentList(equipmentList, inventoryFilters);
  }, [equipmentList, inventoryFilters]);

  const handleResetFilters = () => {
    setInventoryFilters({
      categories: [],
      conditions: [],
      priceRange: [0, 100000],
      brands: [],
      searchQuery: '',
      quickTab: 'all',
    });
    showToast('success', 'Filter inventaris berhasil direset.');
  };

  type UnifiedConditionAction =
    | 'markDirtyToWash'
    | 'markDamagedToRepair'
    | 'markCleanToReady'
    | 'kotorToCuci'
    | 'cuciToReady'
    | 'rusakToPerbaiki'
    | 'perbaikiToReady'
    | 'afkirKotor'
    | 'afkirRusak';

  const isConditionUpdatingRef = useRef(false);

  const applyUnifiedConditionUpdate = async (
    targetId: string,
    action: UnifiedConditionAction
  ) => {
    if (isConditionUpdatingRef.current) return;
    const current = detailedStocks.find((s) => s.id === targetId);
    if (!current) return;

    if (action === 'afkirKotor' && current.stockDirty <= 0) {
      showToast('error', `Stok Kotor ${current.name} kosong.`);
      return;
    }

    if (action === 'afkirRusak' && current.stockDamaged <= 0) {
      showToast('error', `Stok Rusak ${current.name} kosong.`);
      return;
    }

    if (action === 'markDirtyToWash' && current.stockReady <= 0) {
      showToast('error', `Stok Ready ${current.name} kosong.`);
      return;
    }

    if (action === 'markDamagedToRepair' && current.stockReady <= 0) {
      showToast(
        'error',
        `Unit Ready ${current.name} kosong.`
      );
      return;
    }

    const apiTransitions: Partial<
      Record<
        UnifiedConditionAction,
        {
          from: 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI';
          to: 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI' | 'AFKIR';
        }
      >
    > = {
      markDirtyToWash: { from: 'READY', to: 'KOTOR' },
      markDamagedToRepair: { from: 'READY', to: 'RUSAK' },
      kotorToCuci: { from: 'KOTOR', to: 'DICUCI' },
      cuciToReady: { from: 'DICUCI', to: 'READY' },
      rusakToPerbaiki: { from: 'RUSAK', to: 'DIPERBAIKI' },
      perbaikiToReady: { from: 'DIPERBAIKI', to: 'READY' },
      afkirKotor: { from: 'KOTOR', to: 'AFKIR' },
      afkirRusak: { from: 'RUSAK', to: 'AFKIR' },
    };

    const transition = apiTransitions[action];
    if (transition) {
      isConditionUpdatingRef.current = true;
      try {
        await inventoryApi.transitionCondition(
          targetId,
          transition.from,
          transition.to,
          1
        );
        await refreshDashboardData({ silent: true });
        showToast(
          'success',
          transition.to === 'AFKIR'
            ? `1 unit ${current.name} dihapus dari total stok.`
            : `Status kondisi ${current.name} diperbarui & tersinkron ke seluruh modul.`
        );
      } catch (error) {
        showToast(
          'error',
          error instanceof Error ? error.message : 'Gagal memindahkan kondisi stok.'
        );
      } finally {
        isConditionUpdatingRef.current = false;
      }
      return;
    }

    if (action === 'markCleanToReady') {
      const steps: Array<
        [
          'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI',
          'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI'
        ]
      > =
        current.stockWashing > 0
          ? [['DICUCI', 'READY']]
          : current.stockRepairing > 0
            ? [['DIPERBAIKI', 'READY']]
            : current.stockDirty > 0
              ? [
                ['KOTOR', 'DICUCI'],
                ['DICUCI', 'READY'],
              ]
              : current.stockDamaged > 0
                ? [
                  ['RUSAK', 'DIPERBAIKI'],
                  ['DIPERBAIKI', 'READY'],
                ]
                : [];

      if (steps.length === 0) {
        showToast('error', `Tidak ada unit perawatan pada ${current.name}.`);
        return;
      }

      isConditionUpdatingRef.current = true;
      try {
        for (const [from, to] of steps) {
          await inventoryApi.transitionCondition(targetId, from, to, 1);
        }
        await refreshDashboardData({ silent: true });
        showToast(
          'success',
          `Unit ${current.name} dipindahkan kembali ke Ready.`
        );
      } catch (error) {
        showToast(
          'error',
          error instanceof Error ? error.message : 'Gagal memindahkan kondisi stok.'
        );
      } finally {
        isConditionUpdatingRef.current = false;
      }
    }
  };

  const handleUpdateCondition = (action: UnifiedConditionAction) => {
    if (!selectedEquipment) return;
    applyUnifiedConditionUpdate(selectedEquipment.id, action);
  };

  const handleAdjustTotalAsset = async (targetId: string, delta: number) => {
    const target = detailedStocks.find((s) => s.id === targetId);
    if (!target) return;
    const res = adjustTotalStockAsset(target, delta);
    if (!res.success) {
      showToast('error', res.error || 'Gagal memperbarui total aset.');
      return;
    }
    try {
      await inventoryApi.updateItem(targetId, {
        total_stock: res.item.totalStock,
      });
      await refreshDashboardData({ silent: true });
      showToast(
        'success',
        `Total aset ${res.item.name} diperbarui menjadi ${res.item.totalStock} unit.`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal memperbarui total aset.'
      );
    }
  };

  const handleSaveInventoryChanges = () => {
    showToast('success', 'Perubahan stok tersinkronisasi di seluruh modul Sabana');
  };

  const handleAddNewItem = async (newItem: DetailedStockItem) => {
    try {
      const created = await inventoryApi.createItem({
        name: newItem.name,
        category: newItem.category,
        capacity: newItem.specifications?.capacity,
        total_stock: newItem.totalStock,
        price_per_day: newItem.rentalPricePerDay,
        price_3day: newItem.price3Day,
      });
      await refreshDashboardData({ silent: true });
      setSelectedEquipmentId(created.item_id);
      setSelectedStockItemId(created.item_id);
      showToast(
        'success',
        `Item "${created.name}" didaftarkan ke master stok, Katalog, & Walk-in.`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal menambah item baru.'
      );
    }
  };

  // =========================================================================
  // STATE: MODUL A (Ekstraksi Chat WA AI & Pesanan Walk-in)
  // =========================================================================
  // Tab Switcher state as requested: 'ai-extract' (Default) vs 'manual-walkin'
  const [activeTab, setActiveTab] = useState<'ai-extract' | 'manual-walkin'>('ai-extract');
  const [hasAiExtracted, setHasAiExtracted] = useState(false);
  const [rawChatInput, setRawChatInput] = useState(SAMPLE_CHATS[0].text);
  const [originalAiChatText, setOriginalAiChatText] = useState<string>(SAMPLE_CHATS[0].text);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const desktopAiTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = desktopAiTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [rawChatInput, activeTab, activeModule]);
  const [isManualAddOpen, setIsManualAddOpen] = useState(false);
  const [manualAddSearchQuery, setManualAddSearchQuery] = useState('');
  const [manualSelectedVariants, setManualSelectedVariants] = useState<Record<string, string>>({});

  // AI draft state starts empty; fields are filled only from a real extraction.
  const [bookingDraft, setBookingDraft] = useState<BookingDraft>(() =>
    createEmptyBookingDraft()
  );

  // Blank Form state for Walk-in manual input
  const [manualDraft, setManualDraft] = useState<BookingDraft>(() =>
    createEmptyBookingDraft()
  );

  // Current active draft based on activeTab
  const currentDraft = activeTab === 'ai-extract' ? bookingDraft : manualDraft;

  const rentalDays = useMemo(() => {
    return calculateRentalDays(currentDraft.pickupDate, currentDraft.returnDate);
  }, [currentDraft.pickupDate, currentDraft.returnDate]);

  const costs = useMemo(() => {
    return calculateRentalCosts(currentDraft.items, rentalDays);
  }, [currentDraft.items, rentalDays]);

  const handleRunAiExtract = async () => {
    if (!rawChatInput.trim()) {
      showToast('error', 'Masukkan atau tempel percakapan WhatsApp terlebih dahulu.');
      return;
    }

    setIsAiProcessing(true);
    showToast('loading', 'AI sedang menganalisis entitas pesan WhatsApp...');

    try {
      const parsed = await chatApi.extractChat(rawChatInput);
      const defaultDates = getDefaultRentalDates();
      const syncedItems: RentItem[] = parsed.items.map((item, index) => {
        const realStock = resolveChatItemStock(item, detailedStocks);

        return {
          id: `ai-${Date.now()}-${index}`,
          equipmentId: realStock?.id,
          variant: item.size,
          name: realStock?.name || item.matchedName || item.rawName,
          qty: Math.max(1, item.qty),
          pricePerDay: realStock?.rentalPricePerDay || 0,
          availableStock: realStock?.stockReady || 0,
          warning: realStock
            ? item.needsReview ||
              parsed.confidence === 'low' ||
              (item.confidence !== undefined && item.confidence < 0.5)
              ? `Perlu dicek: ${item.rawName}`
              : undefined
            : `Belum cocok dengan stok: ${item.rawName}. Pilih ulang atau hapus item ini.`,
        };
      });

      setBookingDraft({
        customerName: parsed.customerName || '',
        customerPhone: parsed.customerPhone || '',
        customerOrigin: parsed.customerOrigin || '',
        pickupDate: parsed.pickupDate || defaultDates.pickupDate,
        returnDate: parsed.returnDate || defaultDates.returnDate,
        paymentMethod: undefined,
        guaranteeType: undefined,
        items: syncedItems,
        notes: parsed.notes || '',
      });
      setOriginalAiChatText(rawChatInput);
      setHasAiExtracted(true);
      showToast('success', 'Ekstraksi Chat WA berhasil. Periksa draf sebelum disimpan');
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal mengekstrak chat WhatsApp.'
      );
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleUpdateItemQty = (id: string, delta: number) => {
    const updateFn = (prev: BookingDraft) => ({
      ...prev,
      items: prev.items.map((it) => {
        if (it.id === id) {
          const newQty = Math.max(1, it.qty + delta);
          return { ...it, qty: newQty };
        }
        return it;
      }),
    });

    if (activeTab === 'ai-extract') {
      setBookingDraft(updateFn);
    } else {
      setManualDraft(updateFn);
    }
  };

  const handleRemoveItem = (id: string) => {
    const removeFn = (prev: BookingDraft) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    });

    if (activeTab === 'ai-extract') {
      setBookingDraft(removeFn);
    } else {
      setManualDraft(removeFn);
    }
    showToast('success', 'Item berhasil dihapus dari draf.');
  };

  const handleAddManualItem = (stockItem: DetailedStockItem, variant?: string) => {
    if (stockItem.stockReady <= 0) {
      showToast('error', `Stok Ready ${stockItem.name} sedang kosong.`);
      return;
    }

    const newItem: RentItem = {
      id: `man-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      equipmentId: stockItem.id,
      variant,
      name: stockItem.name,
      qty: 1,
      pricePerDay: stockItem.rentalPricePerDay,
      availableStock: stockItem.stockReady,
    };

    if (activeTab === 'ai-extract') {
      setBookingDraft((prev) => ({
        ...prev,
        items: [...prev.items, newItem],
      }));
    } else {
      setManualDraft((prev) => ({
        ...prev,
        items: [...prev.items, newItem],
      }));
    }
    setIsManualAddOpen(false);
    showToast('success', `Item "${stockItem.name}${variant ? ` (${variant})` : ''}" ditambahkan ke draf.`);
  };

  const showValidationErrors = (errors: string[]) => {
    showToast(
      'error',
      errors.length > 0
        ? errors.slice(0, 2).join(' ')
        : 'Data pesanan belum lengkap.'
    );
  };

  const handleSaveDraftBooking = async () => {
    const validation = validateOrderDraft(currentDraft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return;
    }

    const source: 'chat-ai' | 'offline-walkin' =
      activeTab === 'ai-extract' ? 'chat-ai' : 'offline-walkin';

    try {
      const savedOrder = await ordersApi.createOrder(
        toCreateOrderPayload(validation.data, {
          source,
          fallbackNotes:
            activeTab === 'ai-extract'
              ? 'Draf hasil ekstraksi chat WhatsApp.'
              : 'Booking walk-in dari kasir.',
        })
      );

      setAllOrders((prev) => [savedOrder, ...prev]);
      await refreshDashboardData({ silent: true });

      if (activeTab === 'manual-walkin') {
        setManualDraft(createEmptyBookingDraft());
      }
      setIsQuickOrderWidgetOpen(false);
      showToast(
        'success',
        `Pesanan #${savedOrder.receiptCode} atas nama ${validation.data.customerName} disimpan sebagai 'Diajukan' (Stok aman)`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal menyimpan booking.'
      );
    }
  };

  const handleConfirmDirect = () => {
    const validation = validateOrderDraft(currentDraft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return;
    }

    setPendingHandover({
      kind: 'direct',
      draft: validation.data,
      tab: activeTab,
      channel: 'desktop',
    });
  };

  const handleResetActiveTabDraft = () => {
    if (activeTab === 'ai-extract') {
      setRawChatInput('');
      setHasAiExtracted(false);
      setBookingDraft(createEmptyBookingDraft());
      showToast('success', 'Draf Ekstraksi WA AI dikosongkan.');
    } else {
      setManualDraft(createEmptyBookingDraft());
      showToast('success', 'Form Kasir Walk-in direset.');
    }
  };

  const closeHandoverModal = () => {
    if (pendingHandover?.kind === 'direct') {
      pendingHandover.resolve?.(false);
    }
    setPendingHandover(null);
  };

  const handleConfirmHandover = async (
    payload: CollateralHandoverPayload
  ): Promise<boolean> => {
    const pending = pendingHandover;
    if (!pending) return false;

    if (pending.kind === 'order') {
      try {
        const updated = await ordersApi.updateOrderStatus(pending.order.id, {
          status: 'Diambil',
          guaranteeType: payload.guaranteeType,
          note: payload.note,
        });
        setAllOrders((prev) =>
          prev.map((order) => (order.id === updated.id ? updated : order))
        );
        await refreshDashboardData({ silent: true });
        setPendingHandover(null);
        showToast(
          'success',
          `Serah terima ${pending.order.receiptCode} selesai. Jaminan ${payload.guaranteeType} dicatat.`
        );
        return true;
      } catch (error) {
        showToast(
          'error',
          error instanceof Error
            ? error.message
            : 'Gagal mencatat serah terima.'
        );
        return false;
      }
    }

    let orderId = pending.createdOrderId;

    try {
      if (!orderId) {
        const orderPayload = toCreateOrderPayload(pending.draft, {
          source: pending.tab === 'ai-extract' ? 'chat-ai' : 'offline-walkin',
          fallbackNotes:
            pending.channel === 'mobile'
              ? 'Transaksi langsung via kasir mobile.'
              : 'Transaksi langsung di kasir toko.',
        });
        const created = await ordersApi.createOrder(orderPayload);
        orderId = created.id;
        setPendingHandover({ ...pending, createdOrderId: orderId });
      }

      try {
        await ordersApi.updateOrderStatus(orderId, {
          status: 'Diambil',
          guaranteeType: payload.guaranteeType,
          note: payload.note,
        });
      } catch (error) {
        await refreshDashboardData({ silent: true });
        showToast(
          'error',
          `Booking ${orderId} tersimpan, tetapi serah terima gagal: ${error instanceof Error ? error.message : 'jaminan belum dicatat.'
          } Ulangi konfirmasi jaminan.`
        );
        return false;
      }

      await refreshDashboardData({ silent: true });
      if (pending.channel === 'desktop') {
        if (pending.tab === 'manual-walkin') {
          setManualDraft(createEmptyBookingDraft());
        }
        setIsQuickOrderWidgetOpen(false);
      }
      setPendingHandover(null);
      pending.resolve?.(true);
      showToast(
        'success',
        `Transaksi Walk-in ${orderId} atas nama ${pending.draft.customerName} berhasil (Booking ➔ Diambil).`
      );
      return true;
    } catch (error) {
      await refreshDashboardData({ silent: true });
      showToast(
        'error',
        error instanceof Error
          ? error.message
          : 'Gagal memproses transaksi Walk-in.'
      );
      return false;
    }
  };

  // =========================================================================
  // STATE: MODUL B (Rekap Harian Operasional Toko - Dinamis dari Orders & Stok)
  // =========================================================================
  const [selectedRecapDate, setSelectedRecapDate] = useState(
    () => getDefaultRentalDates().pickupDate
  );
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');

  const dailyRecap = useMemo(
    () => computeDailyRecap(allOrders, detailedStocks, selectedRecapDate),
    [allOrders, detailedStocks, selectedRecapDate]
  );

  const filteredRecapList = dailyRecap[recapTab];

  // =========================================================================
  // STATE: MODUL C (Overview Stok & Business Insight - Dinamis dari detailedStocks)
  // =========================================================================
  const [selectedStockItemId, setSelectedStockItemId] = useState<string>('');
  const [overviewSearchQuery, setOverviewSearchQuery] = useState('');
  const [overviewCategory, setOverviewCategory] = useState('Semua');

  const selectedStockItem = useMemo(
    () => detailedStocks.find((s) => s.id === selectedStockItemId) || detailedStocks[0],
    [detailedStocks, selectedStockItemId]
  );

  const filteredOverviewStocks = useMemo(() => {
    const q = overviewSearchQuery.trim().toLowerCase();
    return detailedStocks.filter((item) => {
      if (overviewCategory !== 'Semua' && item.category !== overviewCategory) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q)
      );
    });
  }, [detailedStocks, overviewSearchQuery, overviewCategory]);

  const topRentedItems = useMemo(() => {
    return [...detailedStocks]
      .sort((a, b) => (b.totalRentedCount || 0) - (a.totalRentedCount || 0))
      .slice(0, 5);
  }, [detailedStocks]);

  const overview = useMemo(
    () => computeInventoryOverview(detailedStocks, allOrders),
    [detailedStocks, allOrders]
  );

  // Alur kondisi stok sesuai diagram sistem (langsung mengubah detailedStocks):
  const handleStockFlowTransition = (
    action: 'kotorToCuci' | 'cuciToReady' | 'rusakToPerbaiki' | 'perbaikiToReady' | 'afkirKotor' | 'afkirRusak'
  ) => {
    if (!selectedStockItem) return;
    applyUnifiedConditionUpdate(selectedStockItem.id, action);
  };

  const handleMobileUpdateOrderStatus = async (
    orderId: string,
    targetStatus: OrderStatus
  ) => {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;

    if (targetStatus === 'Dikembalikan') {
      setMobileInspectingOrder(order);
      return;
    }

    if (targetStatus === 'Diambil') {
      setPendingHandover({ kind: 'order', order, channel: 'mobile' });
      return;
    }

    try {
      await ordersApi.updateOrderStatus(orderId, {
        status: targetStatus,
      });
      await refreshDashboardData({ silent: true });
      showToast(
        'success',
        `Status pesanan ${order.receiptCode} diperbarui menjadi ${targetStatus}.`
      );
    } catch (error) {
      showToast(
        'error',
        error instanceof Error ? error.message : 'Gagal mengubah status pesanan.'
      );
    }
  };

  const handleMobileConfirmReturnBreakdown = async (
    orderId: string,
    breakdown: ReturnConditionBreakdown[]
  ): Promise<boolean> => {
    const targetOrder = allOrders.find((o) => o.id === orderId);
    if (!targetOrder) return false;

    let statusRecorded = targetOrder.status === 'Dikembalikan';

    try {
      if (!statusRecorded) {
        const returned = await ordersApi.updateOrderStatus(orderId, {
          status: 'Dikembalikan',
        });
        statusRecorded = true;
        setAllOrders((prev) =>
          prev.map((order) => (order.id === returned.id ? returned : order))
        );
      }

      await ordersApi.addConditionRecords(orderId, breakdown);
      await refreshDashboardData({ silent: true });
      setAllOrders((prev) =>
        prev.map((order) =>
          order.id === orderId ? { ...order, returnConditions: breakdown } : order
        )
      );
      showToast(
        'success',
        `Pengembalian ${targetOrder.receiptCode} selesai. Stok diperbarui`
      );
      return true;
    } catch (error) {
      await refreshDashboardData({ silent: true });
      showToast(
        'error',
        statusRecorded
          ? `Status ${targetOrder.receiptCode} sudah Dikembalikan, tetapi rincian kondisi gagal disimpan. Ulangi penyimpanan kondisi.`
          : error instanceof Error
            ? error.message
            : 'Gagal memproses pengembalian barang.'
      );
      return false;
    }
  };

  const handleMobileUpdateCondition = (
    item: OutdoorEquipment,
    action: UnifiedConditionAction
  ) => {
    applyUnifiedConditionUpdate(item.id, action);
  };

  const handleMobileConfirmDirectWalkIn = (
    draft: ValidatedBookingDraft,
    tab: 'ai-extract' | 'manual-walkin' = 'manual-walkin'
  ): Promise<boolean> => {
    const validation = validateOrderDraft(draft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return Promise.resolve(false);
    }

    return new Promise<boolean>((resolve) => {
      setPendingHandover({
        kind: 'direct',
        draft: validation.data as ValidatedBookingDraft,
        tab,
        channel: 'mobile',
        resolve,
      });
    });
  };

  return (
    <>
      {dataError && !isLoadingData && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-3 rounded-full glass-crimson-tint px-4 py-2.5 text-xs font-medium text-[var(--sabana-crimson)] shadow-lg dark:shadow-none">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="max-w-[70vw] truncate">{dataError}</span>
          <button
            type="button"
            onClick={() => void refreshDashboardData()}
            className="underline font-semibold cursor-pointer"
          >
            Coba lagi
          </button>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MOBILE RESPONSIVE VIEW (< md): Bottom Navigation App Layout           */}
      {/* ===================================================================== */}
      <div className="md:hidden min-h-screen w-full sabana-glass-bg">
        <MobileAppView
          orders={allOrders}
          equipmentList={equipmentList}
          detailedStocks={detailedStocks}
          isLoading={isLoadingData}
          sampleChats={SAMPLE_CHATS}
          toast={toast}
          onShowToast={showToast}
          onUpdateOrderStatus={handleMobileUpdateOrderStatus}
          onOpenReturnModal={(ord) => setMobileInspectingOrder(ord)}
          onOpenCustomerCatalog={() => setIsCustomerCatalogOpen(true)}
          onOpenAddModal={() => setIsAddModalOpen(true)}
          onUpdateCondition={handleMobileUpdateCondition}
          onAdjustTotalAsset={handleAdjustTotalAsset}
          onCreateOrderFromAI={(newOrder) => {
            setAllOrders((prev) => [newOrder, ...prev]);
            showToast(
              'success',
              `Pesanan #${newOrder.receiptCode} atas nama ${newOrder.customerName} disimpan sebagai Diajukan`
            );
          }}
          onConfirmDirectWalkIn={handleMobileConfirmDirectWalkIn}
          onSwitchToLogin={onSwitchToLogin}
          currentUser={currentUser}
          onLogin={onLogin}
          onLogout={onLogout}
        />
      </div>

      {/* ===================================================================== */}
      {/* DESKTOP VIEW (>= md): 3-Column Store Inventory Dashboard              */}
      {/* ===================================================================== */}
      <div className="hidden md:flex h-screen w-full sabana-glass-bg flex-col overflow-hidden antialiased text-[var(--sabana-ink)] selection:bg-[var(--sabana-primary-light)] selection:text-[var(--sabana-ink)]">

        {/* ===================================================================== */}
        {/* 1. HEADER ATAS (Apple HIG Vibrancy Chrome)                            */}
        {/* ===================================================================== */}
        <header className="h-[64px] glass-chrome border-b border-[var(--sabana-border)] px-5 flex items-center justify-between z-30 shrink-0">
          <div className="flex items-center gap-4">
            <SabanaLogo
              showSubtitle={false}
              title={
                <>
                  Sabana <span className="text-[var(--sabana-growth)] dark:text-[#C7CBB8]">Adventure</span>
                </>
              }
            />
            <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[var(--sabana-border)] text-[12px] text-[var(--sabana-muted)]">
              <span className="text-[11px] font-medium text-[var(--sabana-muted)]">Workspace</span>
              <span>/</span>
              <span className="font-semibold text-[var(--sabana-ink)]">
                {activeModule === 'orders'
                  ? 'Manajemen Pesanan'
                  : activeModule === 'inventory'
                    ? 'Inventaris & Stok'
                    : activeModule === 'module-a'
                      ? 'Tambah Pesanan'
                      : activeModule === 'module-b'
                        ? 'Rekap Harian Toko'
                        : 'Overview & Insight Stok'}
              </span>
            </div>
          </div>

          {/* Global Toast Notification Container */}
          {toast && (
            <div
              role="status"
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-[12px] font-semibold ${toast.type === 'loading'
                  ? 'bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)] border-[var(--sabana-border-strong)]'
                  : toast.type === 'success'
                    ? 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                    : 'glass-crimson-tint text-[var(--sabana-crimson)]'
                }`}
            >
              {toast.type === 'loading' && <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--sabana-growth)]" />}
              {toast.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />}
              {toast.type === 'error' && <XCircle className="w-3.5 h-3.5 text-[var(--sabana-crimson)]" />}
              <span>{toast.message}</span>
            </div>
          )}

          <div className="flex items-center gap-2.5">
            {/* Button Buka Katalog Pelanggan & Cek Resi */}
            <Button
              type="button"
              onClick={() => setIsCustomerCatalogOpen(true)}
              className="text-xs font-semibold"
            >
              <ShoppingBag className="size-3.5" />
              <span className="hidden sm:inline">Katalog Pelanggan & Cek Resi</span>
              <span className="sm:hidden">Katalog</span>
            </Button>

            <button
              type="button"
              onClick={() => {
                setProfileNameDraft(currentUser?.name || '');
                setIsEditingProfile(false);
                setIsProfileModalOpen(true);
              }}
              title="Profil Pegawai & Pengaturan"
              className="hidden sm:flex items-center gap-2 pl-3 pr-2.5 py-1.5 rounded-full border border-transparent hover:border-border hover:bg-muted/60 transition-colors cursor-pointer"
            >
              <span className="w-2 h-2 rounded-full bg-[var(--sabana-growth)]" />
              <span className="text-[12px] font-medium text-foreground">
                {currentUser?.name || 'Petugas Gudang'}
              </span>
            </button>

            {(onLogout || onSwitchToLogin) && (
              <Button
                type="button"
                variant="outline"
                onClick={onLogout || onSwitchToLogin}
                aria-label="Keluar dari dashboard"
                title="Keluar dari dashboard"
                className="text-xs font-semibold hover:text-destructive hover:border-destructive/40"
              >
                <LogOut className="size-3.5" />
                <span>Keluar</span>
              </Button>
            )}
          </div>
        </header>

        {/* ===================================================================== */}
        {/* 2. BODY DENGAN DUAL-RAIL + WORKSPACE SIDEBAR & 3-KOLOM                */}
        {/* ===================================================================== */}
        <div className="flex-1 flex overflow-hidden p-2.5 sm:p-3 gap-3 bg-[var(--sabana-bg)]">
          {/* A1. SLIM ICON RAIL + 24H METER (xl+ & compact md..lg fallback) */}
          {(() => {
            const pendingOrdersCount = allOrders.filter(
              (o) => o.status === 'Diajukan' || o.status === 'Disiapkan'
            ).length;
            const activeInUseCount = allOrders.filter((o) => o.status === 'Diambil').length;
            const overdueCount = allOrders.filter(
              (o) => o.isOverdue && o.status === 'Diambil'
            ).length;
            const maintenanceTotal = detailedStocks.reduce(
              (acc, s) => acc + s.stockDirty + (s.stockWashing || 0) + s.stockDamaged + (s.stockRepairing || 0),
              0
            );
            const readyTotal = detailedStocks.reduce((acc, s) => acc + s.stockReady, 0);
            const meterLevels = detailedStocks
              .slice(0, 12)
              .map((s) => Math.max(1, s.stockReady + s.stockInUse));
            const categoryCounts = Array.from(
              detailedStocks.reduce((map, item) => {
                map.set(item.category, (map.get(item.category) || 0) + 1);
                return map;
              }, new Map<string, number>())
            );
            const userInitials = (currentUser?.name || 'SA')
              .split(' ')
              .map((part) => part[0])
              .filter(Boolean)
              .slice(0, 2)
              .join('')
              .toUpperCase();

            return (
              <>
                <div className="hidden xl:flex flex-col gap-3 shrink-0">
                  <SidebarRail aria-label="Navigasi Cepat">
                    <SidebarRailItem
                      label="Sabana Home (Overview)"
                      onClick={() => setActiveModule('module-c')}
                      className="bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] hover:bg-[var(--sabana-primary-hover)]"
                    >
                      <span className="font-display text-[13px] font-bold">S</span>
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Overview & Insight"
                      active={activeModule === 'module-c'}
                      onClick={() => setActiveModule('module-c')}
                    >
                      <BarChart3 />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Rekap Harian Toko"
                      active={activeModule === 'module-b'}
                      onClick={() => setActiveModule('module-b')}
                    >
                      <Calendar />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label={`Manajemen Pesanan (${pendingOrdersCount} antrean)`}
                      active={activeModule === 'orders'}
                      dot={pendingOrdersCount > 0}
                      onClick={() => setActiveModule('orders')}
                    >
                      <Package />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Tambah Pesanan (AI & Walk-in)"
                      active={activeModule === 'module-a'}
                      onClick={() => {
                        setIsQuickOrderWidgetOpen(false);
                        setActiveModule('module-a');
                      }}
                    >
                      <MessageSquarePlus />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Inventaris & Stok"
                      active={activeModule === 'inventory'}
                      onClick={() => setActiveModule('inventory')}
                    >
                      <Layers />
                    </SidebarRailItem>
                  </SidebarRail>

                  <SidebarMeter
                    label="Ready"
                    total={readyTotal}
                    levels={meterLevels.length > 0 ? meterLevels : [4, 6, 8, 5, 7, 9]}
                  />

                  <SidebarRail aria-label="Preferensi" className="mt-auto">
                    <SidebarRailItem
                      label="Profil & Pengaturan"
                      onClick={() => {
                        setProfileNameDraft(currentUser?.name || '');
                        setIsEditingProfile(false);
                        setIsProfileModalOpen(true);
                      }}
                    >
                      <SlidersHorizontal />
                    </SidebarRailItem>
                  </SidebarRail>
                </div>

                {/* Compact Rail fallback untuk md..lg saat Sidebar 240px disembunyikan */}
                <div className="flex lg:hidden flex-col gap-3 shrink-0">
                  <SidebarRail aria-label="Navigasi Modul Admin">
                    <SidebarRailItem
                      label="Overview & Insight"
                      active={activeModule === 'module-c'}
                      onClick={() => setActiveModule('module-c')}
                    >
                      <BarChart3 />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Rekap Harian Toko"
                      active={activeModule === 'module-b'}
                      onClick={() => setActiveModule('module-b')}
                    >
                      <Calendar />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Manajemen Pesanan"
                      active={activeModule === 'orders'}
                      dot={pendingOrdersCount > 0}
                      onClick={() => setActiveModule('orders')}
                    >
                      <Package />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Tambah Pesanan"
                      active={activeModule === 'module-a'}
                      onClick={() => {
                        setIsQuickOrderWidgetOpen(false);
                        setActiveModule('module-a');
                      }}
                    >
                      <MessageSquarePlus />
                    </SidebarRailItem>
                    <SidebarRailItem
                      label="Inventaris & Stok"
                      active={activeModule === 'inventory'}
                      onClick={() => setActiveModule('inventory')}
                    >
                      <Layers />
                    </SidebarRailItem>
                  </SidebarRail>
                </div>

                {/* A2. EXPANDED WORKSPACE SIDEBAR (lg+) */}
                <Sidebar className="hidden lg:flex">
                  <SidebarHeader>
                    <span className="grid size-9 shrink-0 place-content-center rounded-xl bg-[var(--sabana-primary)] font-display text-sm font-bold text-[var(--sabana-on-primary)]">
                      S
                    </span>
                    <div className="min-w-0 leading-tight">
                      <div className="truncate text-sm font-semibold">Sabana Adv</div>
                      <div className="truncate text-[11px] text-muted-foreground">
                        Jombor · Rental Ops
                      </div>
                    </div>
                  </SidebarHeader>

                  <InputGroup start={<Search />} end={<Kbd>⌘K</Kbd>}>
                    <Input
                      ref={sidebarSearchRef}
                      value={sidebarSearchQuery}
                      onChange={(e) => setSidebarSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && sidebarSearchQuery.trim()) {
                          setInventoryFilters((prev) => ({
                            ...prev,
                            searchQuery: sidebarSearchQuery.trim(),
                          }));
                          setActiveModule('inventory');
                        }
                      }}
                      placeholder="Cari alat..."
                      aria-label="Cari alat cepat"
                      className="h-8.5 bg-[var(--sabana-surface-muted)] text-xs"
                    />
                  </InputGroup>

                  <SidebarSection label="Workspace">
                    <SidebarItem
                      icon={<BarChart3 />}
                      active={activeModule === 'module-c'}
                      onClick={() => setActiveModule('module-c')}
                    >
                      Overview &amp; Insight
                    </SidebarItem>
                    <SidebarItem
                      icon={<Calendar />}
                      active={activeModule === 'module-b'}
                      onClick={() => setActiveModule('module-b')}
                    >
                      Rekap Harian
                    </SidebarItem>
                    <SidebarItem
                      icon={<Package />}
                      active={activeModule === 'orders'}
                      badge={
                        pendingOrdersCount > 0 ? (
                          <SidebarCount tone="highlight">{pendingOrdersCount}</SidebarCount>
                        ) : (
                          <SidebarCount>{allOrders.length}</SidebarCount>
                        )
                      }
                      onClick={() => setActiveModule('orders')}
                    >
                      Pesanan
                    </SidebarItem>
                    <SidebarItem
                      icon={<MessageSquarePlus />}
                      active={activeModule === 'module-a'}
                      onClick={() => {
                        setIsQuickOrderWidgetOpen(false);
                        setActiveModule('module-a');
                      }}
                    >
                      Tambah Pesanan
                    </SidebarItem>
                    <SidebarItem
                      icon={<Layers />}
                      active={activeModule === 'inventory'}
                      badge={<SidebarCount>{detailedStocks.length}</SidebarCount>}
                      onClick={() => setActiveModule('inventory')}
                    >
                      Inventaris &amp; Stok
                    </SidebarItem>
                  </SidebarSection>

                  <SidebarSection label="Live Status">
                    <SidebarItem
                      icon={<StatusDot className="mx-1 size-2" />}
                      badge={<SidebarCount>{readyTotal}</SidebarCount>}
                      onClick={() => {
                        setInventoryFilters((prev) => ({ ...prev, quickTab: 'ready' }));
                        setActiveModule('inventory');
                      }}
                    >
                      Unit Ready
                    </SidebarItem>
                    <SidebarItem
                      icon={<StatusDot tone="muted" className="mx-1 size-2" />}
                      badge={<SidebarCount>{activeInUseCount}</SidebarCount>}
                      onClick={() => setActiveModule('orders')}
                    >
                      Sedang Disewa
                    </SidebarItem>
                    <SidebarItem
                      icon={<StatusDot tone="warning" className="mx-1 size-2" />}
                      badge={<SidebarCount>{maintenanceTotal}</SidebarCount>}
                      onClick={() => {
                        setInventoryFilters((prev) => ({ ...prev, quickTab: 'maintenance' }));
                        setActiveModule('inventory');
                      }}
                    >
                      Perawatan
                    </SidebarItem>
                    {overdueCount > 0 && (
                      <SidebarItem
                        icon={<StatusDot tone="destructive" className="mx-1 size-2" />}
                        badge={<SidebarCount tone="highlight">{overdueCount}</SidebarCount>}
                        onClick={() => setActiveModule('orders')}
                      >
                        Terlambat
                      </SidebarItem>
                    )}
                  </SidebarSection>

                  <SidebarSection label="Kategori Alat">
                    <SidebarFolder
                      icon={<Folder />}
                      label="Semua Kategori"
                      badge={<SidebarCount>{detailedStocks.length}</SidebarCount>}
                      defaultOpen
                    >
                      {categoryCounts.map(([cat, count]) => (
                        <SidebarItem
                          key={cat}
                          size="sm"
                          badge={<SidebarCount>{count}</SidebarCount>}
                          onClick={() => {
                            setInventoryFilters((prev) => ({ ...prev, category: cat }));
                            setActiveModule('inventory');
                          }}
                        >
                          {cat}
                        </SidebarItem>
                      ))}
                    </SidebarFolder>
                  </SidebarSection>

                  <SidebarFooter>
                    <SidebarItem
                      icon={<Settings />}
                      onClick={() => {
                        setProfileNameDraft(currentUser?.name || '');
                        setIsEditingProfile(false);
                        setIsProfileModalOpen(true);
                      }}
                    >
                      Pengaturan &amp; PWA
                    </SidebarItem>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileNameDraft(currentUser?.name || '');
                        setIsEditingProfile(false);
                        setIsProfileModalOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[16px] bg-[var(--sabana-surface-muted)] p-2 text-left ring-1 ring-[var(--sabana-border)] hover:bg-[var(--sabana-surface-elevated)] transition-colors cursor-pointer"
                    >
                      <Avatar className="size-8">
                        <AvatarFallback>{userInitials}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 leading-tight">
                        <div className="truncate text-[12.5px] font-semibold text-foreground">
                          {currentUser?.name || 'Petugas Gudang'}
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {currentUser?.role || 'Admin Toko'}
                        </div>
                      </div>
                    </button>
                  </SidebarFooter>
                </Sidebar>
              </>
            );
          })()}

          {/* 3-COLUMN CONTENT WORKSPACE (Split-Panel 3-Kolom) */}
          <main className="flex-1 overflow-hidden flex flex-col lg:flex-row gap-3">
            {isLoadingData ? (
              <div className="flex-1 p-4 grid grid-cols-12 gap-4 overflow-hidden">
                <div className="col-span-3 rounded-[22px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-4 space-y-3">
                  <div className="h-5 w-28 rounded-full bg-white/10 animate-pulse" />
                  <div className="h-10 w-full rounded-full bg-white/10 animate-pulse" />
                  <div className="space-y-2 pt-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <div key={n} className="h-9 w-full rounded-full bg-white/8 animate-pulse" />
                    ))}
                  </div>
                </div>
                <div className="col-span-9 space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className={`h-24 rounded-[22px] p-4 animate-pulse ${n === 1 ? 'bg-[#3D6F52]/65' : 'bg-[var(--sabana-surface)] border border-[var(--sabana-border)]'
                          }`}
                      />
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="rounded-[22px] bg-[#F4F6F3]/95 border border-[#D2DFD6] p-4 space-y-3"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-[12px] bg-[#D2DFD6] animate-pulse shrink-0" />
                          <div className="flex-1 space-y-2">
                            <div className="h-3.5 w-3/4 rounded-full bg-[#D2DFD6] animate-pulse" />
                            <div className="h-3 w-1/2 rounded-full bg-[#E6EFE8] animate-pulse" />
                          </div>
                        </div>
                        <div className="h-7 w-full rounded-full bg-[#E6EFE8] animate-pulse" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* =================================================================== */}
                {/* CASE: MANAJEMEN PESANAN & STATUS (DIAGRAM SISTEM PAGE 3 & 4)        */}
                {/* =================================================================== */}
                {activeModule === 'orders' && (
                  <OrderManagementModule
                    orders={allOrders}
                    onUpdateOrders={setAllOrders}
                    onUpdateStocks={setDetailedStocks}
                    onShowToast={showToast}
                    onSwitchToModuleA={() => setActiveModule('module-a')}
                    onOpenCustomerCatalog={() => setIsCustomerCatalogOpen(true)}
                  />
                )}

                {/* =================================================================== */}
                {/* CASE 0: MANAJEMEN STOK ALAT & INVENTORY TOKO (STORE INVENTORY 3-KOLOM) */}
                {/* =================================================================== */}
                {activeModule === 'inventory' && (
                  <>
                    {/* Kolom 1 (Kiri): Filter Peralatan & Stok */}
                    <FilterPanel
                      items={equipmentList}
                      filters={inventoryFilters}
                      onUpdateFilters={setInventoryFilters}
                      onResetFilters={handleResetFilters}
                    />

                    {/* Kolom 2 (Tengah): Catalog / Inventory Grid (2-Kolom Cards) */}
                    <InventoryGrid
                      items={filteredEquipment}
                      allItems={equipmentList}
                      selectedItem={selectedEquipment}
                      onSelectItem={(item) => setSelectedEquipmentId(item.id)}
                      filters={inventoryFilters}
                      onUpdateFilters={setInventoryFilters}
                      onOpenAddModal={() => setIsAddModalOpen(true)}
                      onQuickAction={async (action, item) => {
                        setSelectedEquipmentId(item.id);
                        if (action === 'maintenance') {
                          applyUnifiedConditionUpdate(item.id, 'markDirtyToWash');
                        } else if (action === 'wash') {
                          if (item.stockDirty > 0) {
                            applyUnifiedConditionUpdate(item.id, 'kotorToCuci');
                          } else if ((item.stockWashing || 0) > 0) {
                            applyUnifiedConditionUpdate(item.id, 'cuciToReady');
                          } else {
                            applyUnifiedConditionUpdate(item.id, 'markDirtyToWash');
                          }
                        } else if (action === 'repair') {
                          if (item.stockDamaged > 0) {
                            applyUnifiedConditionUpdate(item.id, 'rusakToPerbaiki');
                          } else if ((item.stockRepairing || 0) > 0) {
                            applyUnifiedConditionUpdate(item.id, 'perbaikiToReady');
                          } else {
                            applyUnifiedConditionUpdate(item.id, 'markDamagedToRepair');
                          }
                        } else if (action === 'toggle-active') {
                          try {
                            const updated = await inventoryApi.toggleActive(item.id);
                            await refreshDashboardData({ silent: true });
                            showToast(
                              'success',
                              `${item.name} ${updated.isActive ? 'diaktifkan kembali' : 'dinonaktifkan dari katalog'}.`
                            );
                          } catch (error) {
                            showToast(
                              'error',
                              error instanceof Error ? error.message : 'Gagal mengubah status aktif alat.'
                            );
                          }
                        } else {
                          showToast('success', `Detail ${item.name} dibuka di panel kanan.`);
                        }
                      }}
                      onSyncNotify={() => showToast('success', 'Data stok tersinkronisasi di seluruh modul.')}
                      selectedDate={selectedInventoryDate}
                      onDateChange={setSelectedInventoryDate}
                    />

                    {/* Kolom 3 (Kanan): Detail Alat & Status Sewa */}
                    <DetailDrawer
                      item={selectedEquipment}
                      onUpdateCondition={handleUpdateCondition}
                      onAdjustTotalAsset={(delta) => {
                        if (selectedEquipment) handleAdjustTotalAsset(selectedEquipment.id, delta);
                      }}
                      onSaveChanges={handleSaveInventoryChanges}
                    />
                  </>
                )}

                {/* =================================================================== */}
                {/* CASE 1: MODUL A (EKSTRAKSI CHAT WA AI & WALK-IN)                    */}
                {/* =================================================================== */}
                {activeModule === 'module-a' && (
                  <>
                    {/* Kolom Tengah (Form Input & AI Perantara) */}
                    <section className="flex-1 glass-panel rounded-[16px] p-6 overflow-y-auto flex flex-col justify-between">
                      <div className="space-y-4">

                        {/* Top Bar Modul A */}
                        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-[var(--sabana-border)]">
                          <div>
                            <h1 className="font-display text-[22px] font-semibold text-[var(--sabana-ink)] tracking-[-0.02em]">
                              Tambah Pesanan — Chat WA AI &amp; Walk-in
                            </h1>
                            <p className="text-[12px] text-[var(--sabana-muted)] mt-0.5">
                              Pilih metode pemrosesan pesanan: otomatis dari chat WhatsApp pelanggan atau input langsung kasir walk-in.
                            </p>
                          </div>

                          {activeTab === 'ai-extract' && (
                            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                              {SAMPLE_CHATS.map((sc, i) => (
                                <button
                                  key={i}
                                  onClick={() => {
                                    setRawChatInput(sc.text);
                                    showToast('success', `Contoh percakapan "${sc.label}" dimuat.`);
                                  }}
                                  className="px-3 py-1.5 text-[11px] rounded-[8px] glass-card hover:bg-[var(--sabana-surface-accent)] hover:text-[var(--sabana-ink)] text-[var(--sabana-ink-secondary)] font-medium transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  {sc.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* 2-TAB SWITCHER MODERN (Tab 1: AI Chat vs Tab 2: Manual Walk-in) */}
                        <div role="tablist" className="inline-flex p-1 rounded-[8px] glass-segmented gap-1">
                          <button
                            role="tab"
                            aria-selected={activeTab === 'ai-extract'}
                            onClick={() => setActiveTab('ai-extract')}
                            className={`px-4 py-2 text-[12px] font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer ${activeTab === 'ai-extract'
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                              }`}
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            <span>Ekstraksi Chat WA AI</span>
                          </button>

                          <button
                            role="tab"
                            aria-selected={activeTab === 'manual-walkin'}
                            onClick={() => setActiveTab('manual-walkin')}
                            className={`px-4 py-2 text-[12px] font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer ${activeTab === 'manual-walkin'
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                              }`}
                          >
                            <PenLine className="w-3.5 h-3.5" />
                            <span>Input Manual (Walk-in)</span>
                            {manualDraft.items.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[10px] font-semibold tabular-nums">
                                {manualDraft.items.length} item
                              </span>
                            )}
                          </button>
                        </div>

                        {/* ========================================================= */}
                        {/* TAB 1: EKSTRAKSI CHAT AI (Futuristic LLM Chat Layout)     */}
                        {/* ========================================================= */}
                        {activeTab === 'ai-extract' && (
                          <div className="flex flex-col justify-between gap-4 min-h-[460px]">
                            {/* Thread Area */}
                            <div className="space-y-4">
                              {!hasAiExtracted && !isAiProcessing && (
                                <div className="sabana-ai-bubble-in p-8 rounded-[22px] bg-[#3D6F52] text-[#F4F6F3] text-center space-y-3 shadow-sm">
                                  <div className="w-11 h-11 rounded-full bg-[#F4F6F3] text-[#111B14] flex items-center justify-center mx-auto shadow-xs">
                                    <MessageSquarePlus className="w-5 h-5 stroke-[1.75]" />
                                  </div>
                                  <div className="space-y-1.5">
                                    <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/15 text-[11px] font-medium text-[#F4F6F3]">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#A8CBB3]" />
                                      <span>Sabana AI Extractor</span>
                                    </div>
                                    <div className="text-[15px] font-semibold text-[#F4F6F3]">
                                      Siap Mengekstrak Percakapan WhatsApp
                                    </div>
                                    <p className="text-[12px] text-[#D8ECE0] max-w-md mx-auto">
                                      Tempel chat pelanggan di kolom bawah seperti chat ke AI untuk mengisi nama, kontak, tanggal sewa, serta daftar alat secara otomatis.
                                    </p>
                                  </div>
                                </div>
                              )}

                              {(isAiProcessing || hasAiExtracted) && rawChatInput.trim() && (
                                <div className="sabana-ai-bubble-in ml-auto max-w-[78%] rounded-[18px] rounded-br-[4px] bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border-strong)] px-4 py-3 text-[12px] text-[var(--sabana-ink)] whitespace-pre-line leading-relaxed shadow-xs">
                                  {rawChatInput.trim()}
                                </div>
                              )}

                              {isAiProcessing && (
                                <div className="sabana-ai-bubble-in mr-auto max-w-[78%] rounded-[18px] rounded-bl-[4px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] p-4 space-y-2.5">
                                  <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                                    <span>Sabana AI sedang mengekstrak entitas &amp; mencocokkan stok...</span>
                                  </div>
                                  <div className="h-1.5 w-full rounded-full bg-[var(--sabana-surface)] overflow-hidden relative">
                                    <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#C7CBB8] to-transparent sabana-ai-scan-beam" />
                                  </div>
                                </div>
                              )}

                              {hasAiExtracted && !isAiProcessing && (
                                <div className="space-y-4 pt-1 sabana-ai-bubble-in">
                                  {/* Form Draf Hasil Ekstraksi AI (Pre-filled) */}
                                  <div className="p-4 rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] space-y-3">
                                    <div className="flex items-center justify-between border-b border-[var(--sabana-border)] pb-2">
                                      <span className="text-[13px] font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                                        <FileText className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                                        <span>Draf Hasil Ekstraksi</span>
                                      </span>
                                      <span className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] glass-emerald-tint px-2.5 py-0.5 rounded-full">
                                        Terisi Otomatis
                                      </span>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Nama Pelanggan
                                        </label>
                                        <input
                                          type="text"
                                          value={bookingDraft.customerName}
                                          onChange={(e) =>
                                            setBookingDraft({ ...bookingDraft, customerName: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] font-medium"
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Nomor WhatsApp
                                        </label>
                                        <input
                                          type="text"
                                          value={bookingDraft.customerPhone}
                                          onChange={(e) =>
                                            setBookingDraft({ ...bookingDraft, customerPhone: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Tanggal Ambil
                                        </label>
                                        <input
                                          type="date"
                                          value={bookingDraft.pickupDate}
                                          onChange={(e) =>
                                            setBookingDraft({ ...bookingDraft, pickupDate: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Tanggal Kembali
                                        </label>
                                        <input
                                          type="date"
                                          value={bookingDraft.returnDate}
                                          onChange={(e) =>
                                            setBookingDraft({ ...bookingDraft, returnDate: e.target.value })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                                        />
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Asal Kota / Wilayah <span className="text-[var(--sabana-crimson)]">*</span>
                                        </label>
                                        <input
                                          type="text"
                                          value={bookingDraft.customerOrigin || ''}
                                          onChange={(e) =>
                                            setBookingDraft({
                                              ...bookingDraft,
                                              customerOrigin: e.target.value,
                                            })
                                          }
                                          placeholder="Contoh: Sleman, Bantul, luar Jogja..."
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                        />
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Metode Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                                        </label>
                                        <select
                                          value={bookingDraft.paymentMethod || ''}
                                          onChange={(e) =>
                                            setBookingDraft({
                                              ...bookingDraft,
                                              paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                                            })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                        >
                                          <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih metode pembayaran...</option>
                                          <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                                          <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                                          <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                                        </select>
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Jenis Jaminan Identitas
                                        </label>
                                        <select
                                          value={bookingDraft.guaranteeType || ''}
                                          onChange={(e) =>
                                            setBookingDraft({
                                              ...bookingDraft,
                                              guaranteeType: (e.target.value || undefined) as BookingDraft['guaranteeType'],
                                            })
                                          }
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                        >
                                          <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih saat serah terima...</option>
                                          <option value="KTP" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTP Asli</option>
                                          <option value="SIM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">SIM A/C Asli</option>
                                          <option value="KTM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Mahasiswa (KTM)</option>
                                          <option value="Kartu Pelajar" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Pelajar</option>
                                        </select>
                                      </div>

                                      <div>
                                        <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                          Catatan Tambahan Pelanggan
                                        </label>
                                        <input
                                          type="text"
                                          value={bookingDraft.notes || ''}
                                          onChange={(e) =>
                                            setBookingDraft({ ...bookingDraft, notes: e.target.value })
                                          }
                                          placeholder="Contoh: Pasak cadangan + gas canister tambahan"
                                          className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                        />
                                      </div>
                                    </div>
                                  </div>

                                  {/* Tabel Item Rental Terdeteksi */}
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[12px] font-semibold text-[var(--sabana-ink)]">
                                        Item Rental Terdeteksi ({bookingDraft.items.length} Barang)
                                      </span>
                                      <button
                                        onClick={() => setIsManualAddOpen(true)}
                                        className="px-3 py-1 rounded-full glass-emerald-tint text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:bg-[var(--sabana-surface-accent)] flex items-center gap-1 cursor-pointer transition-colors"
                                      >
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Tambah Barang Manual</span>
                                      </button>
                                    </div>

                                    <div className="border border-[var(--sabana-border)] rounded-[14px] overflow-hidden">
                                      <table className="w-full text-left text-[12px] border-collapse">
                                        <thead>
                                          <tr className="bg-[var(--sabana-surface-muted)] border-b border-[var(--sabana-border)] text-[var(--sabana-muted)] font-semibold text-[11px]">
                                            <th className="py-2.5 px-3">Nama Alat</th>
                                            <th className="py-2.5 px-3">Tarif / Hari</th>
                                            <th className="py-2.5 px-3 text-center">Jumlah</th>
                                            <th className="py-2.5 px-3 text-right">Subtotal</th>
                                            <th className="py-2.5 px-3 text-center">Aksi</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-[var(--sabana-border)] bg-[var(--sabana-surface)]">
                                          {bookingDraft.items.map((it) => (
                                            <tr key={it.id} className="hover:bg-[var(--sabana-surface-muted)]/60">
                                              <td className="py-2.5 px-3">
                                                <div className="font-semibold text-[var(--sabana-ink)]">
                                                  {it.name}
                                                  {it.variant && (
                                                    <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                                                      {it.variant}
                                                    </span>
                                                  )}
                                                </div>
                                                {it.warning && (
                                                  <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--sabana-amber)] glass-amber-tint px-2 py-0.5 rounded-full">
                                                    {it.warning}
                                                  </div>
                                                )}
                                              </td>
                                              <td className="py-2.5 px-3 text-[var(--sabana-ink-secondary)] tabular-nums">
                                                {formatRupiah(it.pricePerDay)}
                                              </td>
                                              <td className="py-2.5 px-3 text-center">
                                                <div className="inline-flex items-center gap-1.5 border border-[var(--sabana-border)] rounded-full p-0.5 bg-[var(--sabana-surface-muted)]">
                                                  <button
                                                    onClick={() => handleUpdateItemQty(it.id, -1)}
                                                    aria-label={`Kurangi jumlah ${it.name}`}
                                                    className="w-5 h-5 rounded-full hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center font-semibold text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                                                  >
                                                    -
                                                  </button>
                                                  <span className="w-6 text-center font-semibold text-[var(--sabana-ink)] tabular-nums">
                                                    {it.qty}
                                                  </span>
                                                  <button
                                                    onClick={() => handleUpdateItemQty(it.id, 1)}
                                                    aria-label={`Tambah jumlah ${it.name}`}
                                                    className="w-5 h-5 rounded-full hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center font-semibold text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                                                  >
                                                    +
                                                  </button>
                                                </div>
                                              </td>
                                              <td className="py-2.5 px-3 text-right font-semibold text-[var(--sabana-ink)] tabular-nums">
                                                {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                                              </td>
                                              <td className="py-2.5 px-3 text-center">
                                                <button
                                                  onClick={() => handleRemoveItem(it.id)}
                                                  aria-label={`Hapus ${it.name}`}
                                                  className="p-1.5 rounded-full text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] hover:bg-[var(--sabana-crimson-surface)] transition-colors cursor-pointer"
                                                  title="Hapus Item"
                                                >
                                                  <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Bottom-Pinned LLM Chat Composer (Desktop) */}
                            <div className="shrink-0 pt-3 border-t border-[var(--sabana-border)] space-y-2">
                              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--sabana-muted)]">
                                <span>Tempel chat WhatsApp pelanggan lalu kirim ke Sabana AI</span>
                                <span className="hidden sm:inline">Ctrl + Enter untuk kirim</span>
                              </div>
                              <div className="flex items-end gap-2.5 p-2.5 rounded-[18px] bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] focus-within:border-[var(--sabana-primary)] focus-within:shadow-[0_0_0_3px_rgba(199,203,184,0.12)] transition-all">
                                <textarea
                                  ref={desktopAiTextareaRef}
                                  id="wa-chat-input"
                                  rows={2}
                                  value={rawChatInput}
                                  onChange={(e) => setRawChatInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !isAiProcessing) {
                                      e.preventDefault();
                                      void handleRunAiExtract();
                                    }
                                  }}
                                  placeholder="Tempel pesan WhatsApp dari pelanggan di sini (misal: 'Halo kak, mau sewa 1 tenda dome 4p dan 2 carrier atas nama Budi tgl 15-18 Nov...')"
                                  className="flex-1 bg-transparent px-2 py-1 text-[13px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] resize-none focus:outline-none leading-[1.45] max-h-[220px] overflow-y-auto transition-[height] duration-150"
                                />
                                <button
                                  type="button"
                                  onClick={handleRunAiExtract}
                                  disabled={isAiProcessing || !rawChatInput.trim()}
                                  aria-label="Ekstrak Chat dengan AI"
                                  className="h-10 px-4 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] rounded-full text-[12px] font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-45 shrink-0"
                                >
                                  {isAiProcessing ? (
                                    <>
                                      <Loader2 className="w-4 h-4 animate-spin text-[var(--sabana-on-primary)]" />
                                      <span>Memindai...</span>
                                    </>
                                  ) : (
                                    <>
                                      <MessageSquarePlus className="w-4 h-4 text-[var(--sabana-on-primary)]" />
                                      <span>Ekstrak AI</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* ========================================================= */}
                        {/* TAB 2: INPUT MANUAL (WALK-IN) - BLANK FORM                */}
                        {/* ========================================================= */}
                        {activeTab === 'manual-walkin' && (
                          <div className="space-y-4">
                            {/* Banner Instruksi Cepat Walk-in */}
                            <div className="p-3.5 bg-[var(--sabana-surface-muted)] rounded-[14px] border border-[var(--sabana-border)] flex items-center justify-between text-[12px] text-[var(--sabana-ink-secondary)]">
                              <div className="flex items-center gap-2">
                                <PenLine className="w-4 h-4 text-[var(--sabana-growth)] shrink-0" />
                                <span className="font-medium">
                                  Form Kasir Walk-in: Ketik langsung data pelanggan yang datang ke toko tanpa perantara chat.
                                </span>
                              </div>
                              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] shrink-0">
                                Blank Form
                              </span>
                            </div>

                            {/* Form Blank Pesanan Walk-in */}
                            <div className="p-4 rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] space-y-3">
                              <div className="flex items-center justify-between border-b border-[var(--sabana-border)] pb-2">
                                <span className="text-[13px] font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                                  <User className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                                  <span>Data Pelanggan Walk-in</span>
                                </span>
                                <span className="text-[11px] text-[var(--sabana-muted)]">
                                  Wajib isi nama & nomor kontak
                                </span>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Nama Pelanggan <span className="text-[var(--sabana-crimson)]">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={manualDraft.customerName}
                                    onChange={(e) =>
                                      setManualDraft({ ...manualDraft, customerName: e.target.value })
                                    }
                                    placeholder="Ketik nama lengkap..."
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] font-medium"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Nomor WhatsApp / HP <span className="text-[var(--sabana-crimson)]">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={manualDraft.customerPhone}
                                    onChange={(e) =>
                                      setManualDraft({ ...manualDraft, customerPhone: e.target.value })
                                    }
                                    placeholder="0812-xxxx-xxxx"
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Tanggal Ambil (Hari ini)
                                  </label>
                                  <input
                                    type="date"
                                    value={manualDraft.pickupDate}
                                    onChange={(e) =>
                                      setManualDraft({ ...manualDraft, pickupDate: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Tanggal Kembali
                                  </label>
                                  <input
                                    type="date"
                                    value={manualDraft.returnDate}
                                    onChange={(e) =>
                                      setManualDraft({ ...manualDraft, returnDate: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] tabular-nums"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Asal Kota / Wilayah <span className="text-[var(--sabana-crimson)]">*</span>
                                  </label>
                                  <input
                                    type="text"
                                    value={manualDraft.customerOrigin || ''}
                                    onChange={(e) =>
                                      setManualDraft({
                                        ...manualDraft,
                                        customerOrigin: e.target.value,
                                      })
                                    }
                                    placeholder="Contoh: Sleman, Bantul, luar Jogja..."
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                  />
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Metode Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
                                  </label>
                                  <select
                                    value={manualDraft.paymentMethod || ''}
                                    onChange={(e) =>
                                      setManualDraft({
                                        ...manualDraft,
                                        paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                  >
                                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih metode pembayaran...</option>
                                    <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                                    <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                                    <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Jaminan Fisik Ditahan
                                  </label>
                                  <select
                                    value={manualDraft.guaranteeType || ''}
                                    onChange={(e) =>
                                      setManualDraft({
                                        ...manualDraft,
                                        guaranteeType: (e.target.value || undefined) as BookingDraft['guaranteeType'],
                                      })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                  >
                                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih saat serah terima...</option>
                                    <option value="KTP" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTP Asli</option>
                                    <option value="SIM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">SIM A / C Asli</option>
                                    <option value="KTM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Tanda Mahasiswa (KTM)</option>
                                    <option value="Kartu Pelajar" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Pelajar</option>
                                  </select>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                                    Catatan Kasir / Gudang
                                  </label>
                                  <input
                                    type="text"
                                    value={manualDraft.notes || ''}
                                    onChange={(e) =>
                                      setManualDraft({ ...manualDraft, notes: e.target.value })
                                    }
                                    placeholder="Kondisi alat saat diserahkan, perlengkapan tambahan, dll."
                                    className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px]"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Tabel Item Rental Walk-in */}
                            <div className="space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[12px] font-semibold text-[var(--sabana-ink)]">
                                  Daftar Peralatan Sewa ({manualDraft.items.length} Barang)
                                </span>
                                <button
                                  onClick={() => setIsManualAddOpen(true)}
                                  className="px-4 py-1.5 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] font-semibold text-[12px] flex items-center gap-1.5 transition-colors cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Tambah Barang Manual</span>
                                </button>
                              </div>

                              {manualDraft.items.length === 0 ? (
                                <div className="p-8 rounded-[14px] border border-dashed border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] text-center space-y-2">
                                  <div className="w-10 h-10 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-muted)] flex items-center justify-center mx-auto">
                                    <Package className="w-4 h-4" />
                                  </div>
                                  <div className="text-[13px] font-semibold text-[var(--sabana-ink)]">
                                    Belum ada item rental dipilih
                                  </div>
                                  <p className="text-[12px] text-[var(--sabana-muted)]">
                                    Klik tombol <strong className="text-[var(--sabana-ink-secondary)]">"Tambah Barang Manual"</strong> di atas untuk memilih tenda, carrier, atau alat masak dari inventaris toko.
                                  </p>
                                </div>
                              ) : (
                                <div className="border border-[var(--sabana-border)] rounded-[14px] overflow-hidden">
                                  <table className="w-full text-left text-[12px] border-collapse">
                                    <thead>
                                      <tr className="bg-[var(--sabana-surface-muted)] border-b border-[var(--sabana-border)] text-[var(--sabana-muted)] font-semibold text-[11px]">
                                        <th className="py-2.5 px-3">Nama Alat</th>
                                        <th className="py-2.5 px-3">Tarif / Hari</th>
                                        <th className="py-2.5 px-3 text-center">Jumlah</th>
                                        <th className="py-2.5 px-3 text-right">Subtotal</th>
                                        <th className="py-2.5 px-3 text-center">Aksi</th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--sabana-border)] bg-[var(--sabana-surface)]">
                                      {manualDraft.items.map((it) => (
                                        <tr key={it.id} className="hover:bg-[var(--sabana-surface-muted)]/60">
                                          <td className="py-2.5 px-3">
                                            <div className="font-semibold text-[var(--sabana-ink)]">
                                              {it.name}
                                              {it.variant && (
                                                <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                                                  {it.variant}
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-3 text-[var(--sabana-ink-secondary)] tabular-nums">
                                            {formatRupiah(it.pricePerDay)}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <div className="inline-flex items-center gap-1.5 border border-[var(--sabana-border)] rounded-full p-0.5 bg-[var(--sabana-surface-muted)]">
                                              <button
                                                onClick={() => handleUpdateItemQty(it.id, -1)}
                                                aria-label={`Kurangi jumlah ${it.name}`}
                                                className="w-5 h-5 rounded-full hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center font-semibold text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                                              >
                                                -
                                              </button>
                                              <span className="w-6 text-center font-semibold text-[var(--sabana-ink)] tabular-nums">
                                                {it.qty}
                                              </span>
                                              <button
                                                onClick={() => handleUpdateItemQty(it.id, 1)}
                                                aria-label={`Tambah jumlah ${it.name}`}
                                                className="w-5 h-5 rounded-full hover:bg-[var(--sabana-surface-accent)] flex items-center justify-center font-semibold text-[var(--sabana-ink-secondary)] cursor-pointer transition-colors"
                                              >
                                                +
                                              </button>
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-3 text-right font-semibold text-[var(--sabana-ink)] tabular-nums">
                                            {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                                          </td>
                                          <td className="py-2.5 px-3 text-center">
                                            <button
                                              onClick={() => handleRemoveItem(it.id)}
                                              aria-label={`Hapus ${it.name}`}
                                              className="p-1.5 rounded-full text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] hover:bg-[var(--sabana-crimson-surface)] transition-colors cursor-pointer"
                                              title="Hapus Item"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                      </div>

                      <div className="pt-3 border-t border-[var(--sabana-border)] text-[11px] text-[var(--sabana-muted)] flex items-center justify-between">
                        <span>Modul Input Terintegrasi Sabana Adventure</span>
                        <span>Otomatis Sinkron ke Ringkasan Biaya</span>
                      </div>
                    </section>

                    {/* Kolom Kanan (Ringkasan Draf & Kalkulasi Otomatis) */}
                    <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[16px] p-6 flex flex-col justify-between overflow-y-auto">
                      <div className="space-y-4">
                        <div className="pb-2.5 border-b border-[var(--sabana-border)]">
                          <h2 className="font-display text-[16px] font-semibold text-[var(--sabana-ink)] tracking-[-0.015em]">
                            Ringkasan Biaya & Konfirmasi
                          </h2>
                          <p className="text-[11px] text-[var(--sabana-muted)]">Kalkulasi otomatis berdasarkan hari kalender sewa</p>
                        </div>

                        {/* Customer Preview Card */}
                        <div className="p-3.5 rounded-[14px] glass-card space-y-2 text-[12px]">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[var(--sabana-ink)]">
                              {currentDraft.customerName.trim() || (activeTab === 'manual-walkin' ? 'Pelanggan Walk-in (Belum Diisi)' : 'Menunggu Ekstraksi Chat')}
                            </span>
                            <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                              {currentDraft.customerPhone || '-'}
                            </span>
                          </div>
                          <div className="flex justify-between text-[var(--sabana-ink-secondary)] text-[11px]">
                            <span>Durasi Sewa:</span>
                            <span className="font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums">{rentalDays} Hari Kalender</span>
                          </div>
                          <div className="flex justify-between text-[var(--sabana-ink-secondary)] text-[11px]">
                            <span>Jaminan:</span>
                            <span className="font-semibold text-[var(--sabana-ink)]">
                              {currentDraft.guaranteeType || 'Dipilih saat serah terima'}
                            </span>
                          </div>
                        </div>

                        {/* Kalkulasi Rincian Biaya */}
                        <div className="p-4 rounded-[14px] glass-emerald-tint space-y-2.5 text-[12px]">
                          <div className="flex justify-between text-[var(--sabana-ink-secondary)]">
                            <span>Subtotal Sewa ({rentalDays} Hari):</span>
                            <span className="font-semibold text-[var(--sabana-ink)] tabular-nums">{formatRupiah(costs.subtotal)}</span>
                          </div>

                          {costs.discount > 0 && (
                            <div className="flex justify-between text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                              <span>Diskon Trip Panjang (&ge; 3 Hari):</span>
                              <span className="font-semibold tabular-nums">-{formatRupiah(costs.discount)}</span>
                            </div>
                          )}

                          <div className="flex justify-between text-[var(--sabana-ink-secondary)] text-[11px]">
                            <span>Biaya Deposit Kebersihan:</span>
                            <span className="tabular-nums">Rp0 (Bebas Biaya)</span>
                          </div>

                          <div className="pt-2 border-t border-[var(--sabana-border)] flex justify-between items-center">
                            <span className="text-[13px] font-semibold text-[var(--sabana-ink)]">Total Biaya Sewa:</span>
                            <span className="font-display font-semibold text-[var(--sabana-ink)] text-[18px] tabular-nums">
                              {formatRupiah(costs.total)}
                            </span>
                          </div>
                        </div>

                        {/* Peringatan Aturan Stok Sabana */}
                        <div className="p-3.5 glass-amber-tint rounded-[14px] text-[var(--sabana-amber)] text-[11px] leading-[1.5] space-y-1">
                          <div className="font-semibold flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 text-[var(--sabana-amber)] shrink-0" />
                            <span>Aturan Stok Sabana Adventure:</span>
                          </div>
                          <p>
                            Stok alat belum berkurang pada status <strong>Diajukan</strong>. Stok baru resmi terpotong saat dialihkan ke <strong>Disiapkan</strong> atau <strong>Diambil</strong>.
                          </p>
                        </div>
                      </div>

                      {/* Tombol Aksi Utama */}
                      <div className="pt-4 border-t border-[var(--sabana-border)] space-y-2">
                        <button
                          onClick={handleConfirmDirect}
                          className="w-full min-h-[42px] px-4 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[var(--sabana-on-primary)]" />
                          <span>Konfirmasi Booking Direct (Walk-in)</span>
                        </button>

                        <button
                          onClick={handleSaveDraftBooking}
                          className="w-full min-h-[42px] px-4 rounded-[8px] glass-card hover:bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>Simpan Draf Booking</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[var(--sabana-muted)]" />
                        </button>
                      </div>
                    </aside>
                  </>
                )}

                {/* =================================================================== */}
                {/* CASE 2: MODUL B (REKAP HARIAN OPERASIONAL TOKO - DINAMIS)           */}
                {/* =================================================================== */}
                {activeModule === 'module-b' && (
                  <>
                    {/* Kolom Tengah (Tabel Jadwal Operasional & Filter Tab) */}
                    <section className="flex-1 glass-panel rounded-[16px] p-6 overflow-y-auto flex flex-col justify-between">
                      <div className="space-y-4">
                        {/* Header Modul B */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[var(--sabana-border)]">
                          <div>
                            <h1 className="font-display text-[22px] font-semibold text-[var(--sabana-ink)] tracking-[-0.02em]">
                              Rekap Harian Operasional Toko
                            </h1>
                            <p className="text-[12px] text-[var(--sabana-muted)]">
                              Dihitung otomatis dari pesanan &amp; kondisi stok gudang per tanggal terpilih.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-[8px] glass-card text-[12px] font-semibold text-[var(--sabana-ink)]">
                              <Calendar className="w-3.5 h-3.5 text-[var(--sabana-muted)]" />
                              <input
                                type="date"
                                aria-label="Tanggal Rekap Harian"
                                value={selectedRecapDate}
                                onChange={(e) => setSelectedRecapDate(e.target.value)}
                                className="bg-transparent text-[12px] font-semibold text-[var(--sabana-ink)] focus:outline-none cursor-pointer tabular-nums"
                              />
                            </div>

                            <button
                              onClick={() => window.print()}
                              title="Cetak Jadwal Operasional"
                              className="px-4 py-1.5 rounded-[8px] glass-card text-[var(--sabana-ink)] hover:bg-[var(--sabana-surface-muted)] text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>Cetak</span>
                            </button>
                          </div>
                        </div>

                        {/* Tab Kategori: Perlu Disiapkan, Pengambilan, Pengembalian, Terlambat */}
                        <div role="tablist" className="inline-flex p-1 rounded-[8px] glass-segmented gap-1 overflow-x-auto text-[12px]">
                          <button
                            role="tab"
                            aria-selected={recapTab === 'disiapkan'}
                            onClick={() => setRecapTab('disiapkan')}
                            className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${recapTab === 'disiapkan'
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                              }`}
                          >
                            <Package className="w-3.5 h-3.5" />
                            <span>Perlu Disiapkan ({dailyRecap.disiapkan.length})</span>
                          </button>

                          <button
                            role="tab"
                            aria-selected={recapTab === 'ambil'}
                            onClick={() => setRecapTab('ambil')}
                            className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${recapTab === 'ambil'
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                              }`}
                          >
                            <User className="w-3.5 h-3.5" />
                            <span>Jadwal Ambil ({dailyRecap.ambil.length})</span>
                          </button>

                          <button
                            role="tab"
                            aria-selected={recapTab === 'kembali'}
                            onClick={() => setRecapTab('kembali')}
                            className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${recapTab === 'kembali'
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-ink)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-ink)]'
                              }`}
                          >
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>Jadwal Kembali ({dailyRecap.kembali.length})</span>
                          </button>

                          <button
                            role="tab"
                            aria-selected={recapTab === 'terlambat'}
                            onClick={() => setRecapTab('terlambat')}
                            className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${recapTab === 'terlambat'
                                ? 'bg-[var(--sabana-surface)] text-[var(--sabana-crimson)] shadow-xs'
                                : 'text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)]'
                              }`}
                          >
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Terlambat ({dailyRecap.terlambat.length})</span>
                          </button>
                        </div>

                        {/* List Pesanan Sesuai Tab Terpilih (Live dari allOrders) */}
                        <div className="space-y-3">
                          {filteredRecapList.length === 0 ? (
                            <div className="p-8 text-center rounded-[16px] border border-dashed border-[var(--sabana-border)] glass-card text-xs text-[var(--sabana-muted)]">
                              Tidak ada jadwal pesanan pada kategori ini untuk tanggal {selectedRecapDate}.
                            </div>
                          ) : (
                            filteredRecapList.map((ord) => (
                              <div
                                key={ord.id}
                                className="p-4 rounded-[14px] glass-card hover:border-[var(--sabana-border-strong)] transition-colors space-y-3"
                              >
                                <div className="flex items-center justify-between flex-wrap gap-2">
                                  <div className="flex items-center gap-2">
                                    <span className="sabana-tag">
                                      <span className="w-1.5 h-1.5 rounded-[8px] bg-[var(--sabana-growth)]" />
                                      <span>{ord.receiptCode}</span>
                                    </span>
                                    <span className="font-semibold text-[var(--sabana-ink)] text-[14px]">
                                      {ord.customerName}
                                    </span>
                                    <span className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                                      ({ord.customerPhone})
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] glass-emerald-tint px-2.5 py-0.5 rounded-full">
                                      {ord.status}
                                    </span>
                                    <span className="text-[11px] font-semibold text-[var(--sabana-ink-secondary)] bg-[var(--sabana-surface-muted)] px-2.5 py-0.5 rounded-full border border-[var(--sabana-border)] tabular-nums">
                                      {ord.pickupDate} &ndash; {ord.returnDate}
                                    </span>
                                  </div>
                                </div>

                                {/* Items Checklist for Warehouse staff */}
                                <div className="p-3 bg-[var(--sabana-surface-muted)] rounded-[10px] border border-[var(--sabana-border)] text-[12px] space-y-1.5">
                                  <div className="text-[11px] font-medium text-[var(--sabana-muted)]">
                                    Peralatan yang harus dicek pegawai gudang
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {ord.items.map((item) => {
                                      const liveStock = detailedStocks.find((s) => s.id === item.equipmentId);
                                      const readyNow = liveStock ? liveStock.stockReady : 0;
                                      return (
                                        <div
                                          key={item.id}
                                          className="flex items-center justify-between gap-2 text-[var(--sabana-ink-secondary)] bg-[var(--sabana-surface)] px-2.5 py-1.5 rounded-[8px] border border-[var(--sabana-border)]"
                                        >
                                          <span className="font-medium text-[var(--sabana-ink)]">
                                            {item.qty}x {item.name}{item.variant ? ` (${item.variant})` : ''}
                                          </span>
                                          <span className="text-[10px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums">
                                            Ready: {readyNow}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>

                                <div className="flex items-center justify-between text-[12px] pt-1 flex-wrap gap-2">
                                  <div className="text-[var(--sabana-muted)] text-[11px]">
                                    Jaminan: <strong className="text-[var(--sabana-ink)]">{ord.guaranteeType || '-'}</strong>
                                    {ord.notes ? ` • ${ord.notes}` : ''}
                                  </div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-semibold text-[var(--sabana-ink)] tabular-nums mr-1">
                                      {formatRupiah(ord.totalAmount)}
                                    </span>
                                    {ord.status === 'Diajukan' && (
                                      <button
                                        type="button"
                                        onClick={() => void handleMobileUpdateOrderStatus(ord.id, 'Disiapkan')}
                                        className="px-2.5 py-1 rounded-[6px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[11px] font-semibold hover:bg-[var(--sabana-surface-accent)] cursor-pointer transition-colors"
                                      >
                                        Siapkan
                                      </button>
                                    )}
                                    {(ord.status === 'Diajukan' || ord.status === 'Disiapkan') && (
                                      <button
                                        type="button"
                                        onClick={() => void handleMobileUpdateOrderStatus(ord.id, 'Diambil')}
                                        className="px-2.5 py-1 rounded-[6px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[11px] font-semibold cursor-pointer transition-colors"
                                      >
                                        Serah Terima
                                      </button>
                                    )}
                                    {ord.status === 'Diambil' && (
                                      <button
                                        type="button"
                                        onClick={() => setMobileInspectingOrder(ord)}
                                        className="px-2.5 py-1 rounded-[6px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[11px] font-semibold cursor-pointer transition-colors"
                                      >
                                        Cek Kembali
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => setActiveModule('orders')}
                                      className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer"
                                    >
                                      Detail &rarr;
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--sabana-border)] text-[11px] text-[var(--sabana-muted)] flex items-center justify-between">
                        <span>Rekap dihitung otomatis dari Manajemen Pesanan &amp; Stok Gudang</span>
                        <span>Petugas shift: {currentUser?.name || 'Budi Santoso'}</span>
                      </div>
                    </section>

                    {/* Kolom Kanan (Metrik Ringkasan Harian Live) */}
                    <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[16px] p-6 pb-20 flex flex-col justify-between overflow-y-auto">
                      <div className="space-y-4">
                        <div className="pb-2.5 border-b border-[var(--sabana-border)]">
                          <h2 className="font-display text-[16px] font-semibold text-[var(--sabana-ink)] tracking-[-0.015em]">
                            Metrik Ringkasan Harian
                          </h2>
                          <p className="text-[11px] text-[var(--sabana-muted)]">Statistik operasional real-time</p>
                        </div>

                        {/* 3 Kartu Statistik Ringkasan Live */}
                        <div className="space-y-3">
                          <div className="p-4 rounded-[14px] glass-card">
                            <div className="text-[11px] font-semibold text-[var(--sabana-muted)]">
                              Pesanan Perlu Disiapkan / Ambil
                            </div>
                            <div className="font-display text-[26px] font-semibold text-[var(--sabana-ink)] mt-1 tabular-nums">
                              {dailyRecap.totalPreparedOrders}{' '}
                              <span className="text-[12px] font-normal text-[var(--sabana-muted)]">Pesanan</span>
                            </div>
                            <div className="text-[11px] text-[var(--sabana-ink-secondary)] mt-0.5 tabular-nums">
                              {dailyRecap.ambil.length} jadwal ambil &bull; {dailyRecap.terlambat.length} terlambat
                            </div>
                          </div>

                          <div className="p-4 rounded-[14px] glass-emerald-tint">
                            <div className="text-[11px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                              Total Unit di Luar (Diambil)
                            </div>
                            <div className="font-display text-[26px] font-semibold text-[var(--sabana-ink)] mt-1 tabular-nums">
                              {dailyRecap.totalUnitsOut}{' '}
                              <span className="text-[12px] font-normal text-[var(--sabana-growth)]">Unit Alat</span>
                            </div>
                            <div className="text-[11px] text-[var(--sabana-ink-secondary)] mt-0.5 tabular-nums">
                              {dailyRecap.kembali.length} transaksi aktif kembali &ge; {selectedRecapDate}
                            </div>
                          </div>

                          <div className="p-4 rounded-[14px] glass-amber-tint">
                            <div className="text-[11px] font-semibold text-[var(--sabana-amber)]">
                              Unit Perlu Cuci / Servis
                            </div>
                            <div className="font-display text-[26px] font-semibold text-[var(--sabana-amber)] mt-1 tabular-nums">
                              {dailyRecap.totalMaintenanceUnits}{' '}
                              <span className="text-[12px] font-normal">Unit</span>
                            </div>
                            <div className="text-[11px] text-[var(--sabana-amber)] mt-0.5 tabular-nums">
                              {dailyRecap.dirtyWashingUnits} Kotor/Dicuci + {dailyRecap.damagedRepairUnits} Rusak/Servis
                            </div>
                          </div>
                        </div>

                        {/* Checklist Instruksi Pegawai */}
                        <div className="p-4 rounded-[14px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[12px] space-y-2">
                          <div className="font-semibold text-[var(--sabana-ink)]">Instruksi Tim Gudang:</div>
                          <ul className="space-y-1.5 text-[11px] text-[var(--sabana-ink-secondary)] list-disc list-inside leading-[1.5]">
                            <li>Pastikan semua flysheet tenda diangin-anginkan sebelum dilipat.</li>
                            <li>Tes nyala kompor dan kelengkapan seal karet tabung gas.</li>
                            <li>Periksa kartu identitas asli pelanggan sebelum serah terima.</li>
                          </ul>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--sabana-border)]">
                        <button
                          onClick={() => setActiveModule('orders')}
                          className="w-full min-h-[42px] px-4 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>Buka Antrean Pesanan</span>
                        </button>
                      </div>
                    </aside>
                  </>
                )}

                {/* =================================================================== */}
                {/* CASE 3: MODUL C (COMPACT COMMAND OVERVIEW: MASTER + INSIGHT + REKAP) */}
                {/* =================================================================== */}
                {activeModule === 'module-c' && (
                  <>
                    {/* Kolom Tengah (Compact Bento Command Center + Master Data Produk) */}
                    <section className="flex-1 glass-panel rounded-[16px] p-5 overflow-y-auto flex flex-col justify-between">
                      <div className="space-y-4">
                        {/* Top Bar Compact */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--sabana-border)]">
                          <div>
                            <h1 className="font-display text-[20px] font-semibold text-[var(--sabana-ink)] tracking-[-0.02em]">
                              Overview Operasional &amp; Insight
                            </h1>
                            <p className="text-[12px] text-[var(--sabana-muted)] mt-0.5">
                              Ringkasan langsung Master Stok, Business Insight, dan Rekap Harian dalam satu layar.
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setActiveModule('module-b')}
                              className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-ink)] transition-colors cursor-pointer"
                            >
                              Buka Rekap Harian &rarr;
                            </button>
                            <button
                              type="button"
                              onClick={() => setActiveModule('inventory')}
                              className="text-[11px] font-semibold px-3 py-1.5 rounded-full glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] transition-colors cursor-pointer"
                            >
                              Inventaris Lengkap
                            </button>
                          </div>
                        </div>

                        {/* COMPACT 3-PILLAR BENTO GRID (Master + Insight + Rekap Langsung Terlihat) */}
                        {(() => {
                          const totalAssetSafe = Math.max(1, overview.totalAsset);
                          const pctReady = Math.round((overview.totalReady / totalAssetSafe) * 100);
                          const pctInUse = Math.round(((overview.totalPrepared + overview.totalInUse) / totalAssetSafe) * 100);
                          const pctMaint = Math.max(0, 100 - pctReady - pctInUse);
                          return (
                            <div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
                              {/* Pillar 1: Master Stok — Bright Spotlight Card */}
                              <div className="p-4 rounded-[20px] bg-[#F4F6F3] text-[#111B14] border border-[#D2DFD6] flex flex-col justify-between gap-3 shadow-xs">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-[11px] font-semibold text-[#586B5E]">
                                      Master Stok ({detailedStocks.length} Produk)
                                    </div>
                                    <div className="flex items-baseline gap-1.5 mt-1 tabular-nums">
                                      <span className="font-display text-[26px] font-semibold text-[#111B14] leading-none">
                                        {overview.availabilityRate}%
                                      </span>
                                      <span className="text-[11px] text-[#3D6F52] font-semibold">
                                        Siap ({overview.totalReady}/{overview.totalAsset})
                                      </span>
                                    </div>
                                  </div>
                                  <span className="w-8 h-8 rounded-full bg-[#111B14] text-[#F4F6F3] flex items-center justify-center shrink-0">
                                    <Layers className="w-4 h-4" />
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  <div className="h-1.5 w-full rounded-full bg-[#DDE7E0] overflow-hidden flex gap-0.5">
                                    {pctReady > 0 && (
                                      <div className="bg-[#3D6F52] h-full rounded-full" style={{ width: `${pctReady}%` }} />
                                    )}
                                    {pctInUse > 0 && (
                                      <div className="bg-[#8BB59B] h-full rounded-full" style={{ width: `${pctInUse}%` }} />
                                    )}
                                    {pctMaint > 0 && (
                                      <div className="bg-[#D49B35] h-full rounded-full" style={{ width: `${pctMaint}%` }} />
                                    )}
                                  </div>
                                  <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums">
                                    <div className="px-2 py-1 rounded-[8px] bg-[#E6EFE8] flex items-center justify-between">
                                      <span className="text-[#586B5E]">Siap</span>
                                      <span className="font-semibold text-[#111B14]">{overview.totalReady}</span>
                                    </div>
                                    <div className="px-2 py-1 rounded-[8px] bg-[#E6EFE8] flex items-center justify-between">
                                      <span className="text-[#586B5E]">Sewa</span>
                                      <span className="font-semibold text-[#111B14]">{overview.totalInUse}</span>
                                    </div>
                                    <div className="px-2 py-1 rounded-[8px] bg-[#E6EFE8] flex items-center justify-between">
                                      <span className="text-[#586B5E]">Rawat</span>
                                      <span className="font-semibold text-[#B47B15]">{overview.totalMaintenance}</span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Pillar 2: Business Insight — Fresh Trail Green Card */}
                              <div className="p-4 rounded-[20px] bg-[#3D6F52] text-[#F4F6F3] flex flex-col justify-between gap-3 shadow-xs">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-[#D8ECE0]">
                                      Business Insight ({overview.activeOrderCount} Order Aktif)
                                    </div>
                                    <div className="font-display text-[22px] font-semibold text-[#F4F6F3] mt-1 tabular-nums truncate">
                                      {formatRupiah(overview.totalActiveRevenue)}
                                    </div>
                                  </div>
                                  <span className="w-8 h-8 rounded-full bg-white/15 text-[#F4F6F3] flex items-center justify-center shrink-0">
                                    <TrendingUp className="w-4 h-4" />
                                  </span>
                                </div>

                                <div className="space-y-1.5 text-[11px]">
                                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[10px] bg-black/15 tabular-nums">
                                    <span className="text-[#D8ECE0]">Lunas Kasir</span>
                                    <span className="font-semibold text-[#F4F6F3]">
                                      {formatRupiah(overview.recordedRevenue)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-[10px] bg-black/15 gap-2">
                                    <span className="text-[#D8ECE0] shrink-0">Terlaris</span>
                                    <span className="font-semibold text-[#F4F6F3] truncate">
                                      {topRentedItems[0]?.name || 'Menunggu data'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Pillar 3: Rekap Harian Live (Siap/Ambil, Di Luar, Terlambat) */}
                              <div className="p-4 rounded-[16px] glass-card flex flex-col justify-between gap-3">
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <div className="text-[11px] font-semibold text-[var(--sabana-muted)]">
                                      Rekap Harian ({selectedRecapDate})
                                    </div>
                                    <div className="flex items-baseline gap-2 mt-1 tabular-nums">
                                      <span className="font-display text-[24px] font-semibold text-[var(--sabana-ink)] leading-none">
                                        {dailyRecap.totalPreparedOrders}
                                      </span>
                                      <span className="text-[11px] text-[var(--sabana-ink-secondary)]">
                                        perlu disiapkan
                                      </span>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setActiveModule('module-b')}
                                    title="Buka Rekap Harian"
                                    className="w-8 h-8 rounded-[10px] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                                  >
                                    <Calendar className="w-4 h-4" />
                                  </button>
                                </div>

                                <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] tabular-nums">
                                  <div className="p-1.5 rounded-[8px] bg-[var(--sabana-surface-muted)]">
                                    <div className="text-[10px] text-[var(--sabana-muted)]">Ambil</div>
                                    <div className="font-semibold text-[var(--sabana-ink)]">{dailyRecap.ambil.length}</div>
                                  </div>
                                  <div className="p-1.5 rounded-[8px] glass-emerald-tint">
                                    <div className="text-[10px] text-[var(--sabana-growth)] dark:text-[#C7CBB8]">Di Luar</div>
                                    <div className="font-semibold text-[var(--sabana-ink)]">{dailyRecap.totalUnitsOut}</div>
                                  </div>
                                  <div className={`p-1.5 rounded-[8px] ${dailyRecap.terlambat.length > 0 ? 'glass-crimson-tint text-[var(--sabana-crimson)]' : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)]'}`}>
                                    <div className="text-[10px]">Telat</div>
                                    <div className="font-semibold">{dailyRecap.terlambat.length}</div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Top 5, Business Insight Chart & Distribusi Kondisi Ringkas */}
                        {(() => {
                          const revenueByDate = new Map<string, number>();
                          allOrders
                            .filter((o) => o.status !== 'Batal')
                            .forEach((o) => {
                              const key = o.pickupDate || 'Lainnya';
                              revenueByDate.set(key, (revenueByDate.get(key) || 0) + o.totalAmount);
                            });
                          const desktopTrendEntries = Array.from(revenueByDate.entries())
                            .sort(([a], [b]) => a.localeCompare(b))
                            .slice(-7);
                          const topCat = topRentedItems[0];

                          return (
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-stretch">
                              <div className="xl:col-span-6">
                                <RevenueInsightBarChart
                                  trendEntries={desktopTrendEntries}
                                  totalActiveRevenue={overview.totalActiveRevenue}
                                  recordedRevenue={overview.recordedRevenue}
                                  activeOrderCount={overview.activeOrderCount}
                                  topCategoryLabel={topCat ? `${topCat.category} · ${topCat.name}` : 'Tenda & Carrier'}
                                  compact
                                />
                              </div>

                              <div className="xl:col-span-6">
                                <StockDistributionPieChart
                                  ready={overview.totalReady}
                                  inUse={overview.totalPrepared + overview.totalInUse}
                                  dirty={overview.totalDirty}
                                  washing={overview.totalWashing}
                                  damaged={overview.totalDamaged + overview.totalRepairing}
                                  totalAsset={overview.totalAsset}
                                  availabilityRate={overview.availabilityRate}
                                  compact
                                />
                              </div>

                              <div className="xl:col-span-12">
                                <DsBusinessInsightPanel />
                              </div>

                              <div className="xl:col-span-12 p-4 rounded-[16px] glass-card flex flex-col justify-between gap-3">
                                <div className="flex items-center justify-between gap-2">
                                  <div>
                                    <h2 className="font-display text-[14px] font-semibold text-[var(--sabana-ink)]">
                                      Top 5 Peralatan Paling Diminati
                                    </h2>
                                    <p className="text-[11px] text-[var(--sabana-muted)]">
                                      Klik item untuk inspeksi kondisi &amp; aset di panel kanan
                                    </p>
                                  </div>
                                  <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                                    Live Demand
                                  </span>
                                </div>

                                <div className="space-y-2">
                                  {topRentedItems.map((item, idx) => {
                                    const maxRent = Math.max(1, topRentedItems[0]?.totalRentedCount || 1);
                                    const pct = Math.max(14, Math.round(((item.totalRentedCount || 0) / maxRent) * 100));
                                    const isSelected = selectedStockItem?.id === item.id;
                                    return (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => setSelectedStockItemId(item.id)}
                                        className={`w-full p-2 rounded-[10px] border text-left transition-colors cursor-pointer space-y-1 ${isSelected
                                            ? 'bg-[var(--sabana-surface-accent)] border-[var(--sabana-primary-hover)]/45'
                                            : 'bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-surface-elevated)] border-[var(--sabana-border)]'
                                          }`}
                                      >
                                        <div className="flex items-center justify-between gap-2 text-[11px]">
                                          <span className="font-semibold text-[var(--sabana-ink)] truncate">
                                            #{idx + 1} {item.name}
                                          </span>
                                          <span className="font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums shrink-0">
                                            {item.totalRentedCount || 0}x sewa &middot; Siap {item.stockReady}
                                          </span>
                                        </div>
                                        <div className="h-1.5 w-full rounded-full bg-[var(--sabana-bg)] overflow-hidden">
                                          <div
                                            className={idx === 0 ? 'bg-[var(--sabana-growth)] h-full rounded-full' : 'bg-[var(--sabana-primary)] h-full rounded-full'}
                                            style={{ width: `${pct}%` }}
                                          />
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>

                                <div className="pt-2 border-t border-[var(--sabana-border)] flex items-center justify-between text-[11px] text-[var(--sabana-muted)]">
                                  <span>Pengeluaran: {overview.expenseNote}</span>
                                  <button
                                    type="button"
                                    onClick={() => setActiveModule('orders')}
                                    className="font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] hover:underline cursor-pointer"
                                  >
                                    Kelola Pesanan &rarr;
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })()}

                        {/* Tabel Master Data Stok per Kategori (shadcn Table + Select + Input) */}
                        <div className="space-y-2.5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <span className="text-[12px] font-semibold text-foreground">
                              Master Data Produk ({filteredOverviewStocks.length} dari {detailedStocks.length} Alat — Klik untuk kelola):
                            </span>
                            <div className="flex items-center gap-2">
                              <div className="relative">
                                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <ShadcnInput
                                  type="text"
                                  value={overviewSearchQuery}
                                  onChange={(e) => setOverviewSearchQuery(e.target.value)}
                                  placeholder="Cari alat / merek..."
                                  aria-label="Cari Master Data Produk"
                                  className="pl-8 pr-3 h-8 text-xs w-44"
                                />
                              </div>
                              <Select value={overviewCategory} onValueChange={setOverviewCategory}>
                                <SelectTrigger
                                  aria-label="Filter Kategori Master Data"
                                  className="h-8 text-xs w-[160px]"
                                >
                                  <SelectValue placeholder="Semua Kategori" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="Semua">Semua Kategori</SelectItem>
                                  {Array.from(new Set(detailedStocks.map((s) => s.category))).map((cat) => (
                                    <SelectItem key={cat} value={cat}>
                                      {cat}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                          <div className="rounded-xl border border-border bg-card overflow-hidden max-h-[360px] overflow-y-auto">
                            <Table>
                              <TableHeader className="sticky top-0 z-10 bg-muted/90 backdrop-blur-xs">
                                <TableRow>
                                  <TableHead>Nama Alat</TableHead>
                                  <TableHead className="text-center">Total</TableHead>
                                  <TableHead className="text-center">Ready</TableHead>
                                  <TableHead className="text-center">Siap/Ambil</TableHead>
                                  <TableHead className="text-center">Kotor/Cuci</TableHead>
                                  <TableHead className="text-center">Rusak/Servis</TableHead>
                                  <TableHead className="text-right">Aksi</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {filteredOverviewStocks.map((item) => (
                                  <TableRow
                                    key={item.id}
                                    data-state={selectedStockItem?.id === item.id ? 'selected' : undefined}
                                    onClick={() => setSelectedStockItemId(item.id)}
                                    className="cursor-pointer"
                                  >
                                    <TableCell className="whitespace-normal">
                                      <div className="font-medium text-foreground">{item.name}</div>
                                      <div className="text-[11px] text-muted-foreground">
                                        {item.brand} &bull; {item.category} &bull; {formatRupiah(item.rentalPricePerDay)}/hr
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-center font-semibold tabular-nums">
                                      {item.totalStock}
                                    </TableCell>
                                    <TableCell className="text-center tabular-nums">
                                      <Badge variant={item.stockReady > 0 ? 'success' : 'destructive'}>
                                        {item.stockReady}
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-center font-medium text-muted-foreground tabular-nums">
                                      {item.stockPrepared + item.stockInUse}
                                    </TableCell>
                                    <TableCell className="text-center font-semibold text-[var(--sabana-amber)] tabular-nums">
                                      {item.stockDirty + item.stockWashing}
                                    </TableCell>
                                    <TableCell className="text-center font-semibold text-destructive tabular-nums">
                                      {item.stockDamaged + item.stockRepairing}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <span className="text-xs text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold hover:underline">
                                        Kelola &rarr;
                                      </span>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[var(--sabana-border)] text-[11px] text-[var(--sabana-muted)]">
                        Data master stok terhubung langsung ke Katalog Pelanggan, Manajemen Pesanan, &amp; Inventaris.
                      </div>
                    </section>

                    {/* Kolom Kanan (Kondisi Barang per Item & Alur Perpindahan Kondisi) */}
                    {selectedStockItem && (
                      <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[16px] p-6 pb-20 flex flex-col justify-between overflow-y-auto">
                        <div className="space-y-4">
                          <div className="pb-2.5 border-b border-[var(--sabana-border)]">
                            <h2 className="font-display text-[16px] font-semibold text-[var(--sabana-ink)] tracking-[-0.015em]">
                              Kondisi Barang &amp; Total Aset
                            </h2>
                            <p className="text-[11px] text-[var(--sabana-muted)]">
                              Alur cuci, perbaikan, afkir, dan tambah/kurangi total aset
                            </p>
                          </div>

                          {/* Selected Item Card */}
                          <div className="p-3.5 rounded-[14px] glass-card flex items-center gap-3">
                            <img
                              src={selectedStockItem.imageUrl || '/assets/products/tenda_catalog.jpg'}
                              alt={selectedStockItem.name}
                              className="w-16 h-16 rounded-[10px] object-cover bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] shrink-0"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                              }}
                            />
                            <div className="space-y-0.5 min-w-0">
                              <div className="text-[14px] font-semibold text-[var(--sabana-ink)] leading-snug line-clamp-2">
                                {selectedStockItem.name}
                              </div>
                              <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                                {selectedStockItem.brand} &bull; {selectedStockItem.category}
                              </div>
                              <div className="text-[12px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8] pt-0.5 tabular-nums">
                                {formatRupiah(selectedStockItem.rentalPricePerDay)}/hari
                                {selectedStockItem.price3Day ? ` · Paket 3hr ${formatRupiah(selectedStockItem.price3Day)}` : ''}
                              </div>
                            </div>
                          </div>

                          {/* Metrik 8 Kondisi Alat + Update Total Aset */}
                          <div className="p-3.5 rounded-[14px] glass-card space-y-2.5">
                            <div className="flex items-center justify-between text-[12px] font-semibold text-[var(--sabana-ink)]">
                              <span>Metrik Kondisi Alat:</span>
                              <span className="text-[var(--sabana-growth)] dark:text-[#C7CBB8] tabular-nums">
                                Total Aset: {selectedStockItem.totalStock} Unit
                              </span>
                            </div>

                            <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
                              <div className="p-1.5 rounded-[10px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] font-semibold">
                                Ready: {selectedStockItem.stockReady}
                              </div>
                              <div className="p-1.5 rounded-[10px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] font-semibold border border-[var(--sabana-border)]">
                                Siap: {selectedStockItem.stockPrepared}
                              </div>
                              <div className="p-1.5 rounded-[10px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-growth)] font-semibold border border-[var(--sabana-border)]">
                                Ambil: {selectedStockItem.stockInUse}
                              </div>
                              <div className="p-1.5 rounded-[10px] glass-amber-tint text-[var(--sabana-amber)] font-semibold">
                                Kotor: {selectedStockItem.stockDirty}
                              </div>
                              <div className="p-1.5 rounded-[10px] bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] font-semibold border border-[var(--sabana-border)]">
                                Cuci: {selectedStockItem.stockWashing}
                              </div>
                              <div className="p-1.5 rounded-[10px] glass-crimson-tint text-[var(--sabana-crimson)] font-semibold">
                                Rusak: {selectedStockItem.stockDamaged}
                              </div>
                              <div className="p-1.5 rounded-[10px] glass-amber-tint text-[var(--sabana-amber)] font-semibold">
                                Servis: {selectedStockItem.stockRepairing}
                              </div>
                              <div className="p-1.5 rounded-[10px] bg-[var(--sabana-bg)] text-[var(--sabana-muted)] font-semibold border border-[var(--sabana-border)]">
                                Afkir: {selectedStockItem.stockDiscarded || 0}
                              </div>
                            </div>

                            <div className="pt-2 border-t border-[var(--sabana-border)] flex items-center justify-between">
                              <span className="text-[11px] font-medium text-[var(--sabana-ink-secondary)]">
                                Tambah / Kurangi Total Aset
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustTotalAsset(selectedStockItem.id, -1)}
                                  disabled={selectedStockItem.stockReady === 0}
                                  className="px-3 py-1 rounded-full border border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] hover:bg-[var(--sabana-crimson-surface)] text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-crimson)] text-xs font-semibold disabled:opacity-40 cursor-pointer transition-colors"
                                >
                                  -1 Unit
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleAdjustTotalAsset(selectedStockItem.id, 1)}
                                  className="px-3 py-1 rounded-full glass-emerald-tint hover:bg-[var(--sabana-surface-accent)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-xs font-semibold cursor-pointer transition-colors"
                                >
                                  +1 Unit
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Panel Kontrol Perpindahan Kondisi oleh Pegawai */}
                          <div className="space-y-2.5">
                            <div className="text-[12px] font-semibold text-[var(--sabana-ink)] flex items-center justify-between">
                              <span>Alur Penanganan Cuci &amp; Servis:</span>
                              <span className="text-[11px] text-[var(--sabana-muted)] font-medium">Gudang</span>
                            </div>

                            {/* Alur 1: Cuci */}
                            <div className="p-3 rounded-[14px] glass-amber-tint space-y-2">
                              <div className="text-[11px] font-semibold text-[var(--sabana-amber)] flex items-center gap-1.5">
                                <RotateCw className="w-3.5 h-3.5 text-[var(--sabana-amber)]" />
                                <span>Alur Cuci: Kotor &rarr; Dicuci &rarr; Ready</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  onClick={() => handleStockFlowTransition('kotorToCuci')}
                                  disabled={selectedStockItem.stockDirty === 0}
                                  className="py-1.5 px-2.5 bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-elevated)] text-[var(--sabana-amber)] border border-[var(--sabana-amber)]/35 text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                  Kotor &rarr; Dicuci
                                </button>
                                <button
                                  onClick={() => handleStockFlowTransition('cuciToReady')}
                                  disabled={selectedStockItem.stockWashing === 0}
                                  className="py-1.5 px-2.5 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                  Dicuci &rarr; Ready
                                </button>
                              </div>
                            </div>

                            {/* Alur 2: Servis */}
                            <div className="p-3 rounded-[14px] glass-crimson-tint space-y-2">
                              <div className="text-[11px] font-semibold text-[var(--sabana-crimson)] flex items-center gap-1.5">
                                <Wrench className="w-3.5 h-3.5 text-[var(--sabana-crimson)]" />
                                <span>Alur Perbaikan: Rusak &rarr; Diperbaiki &rarr; Ready</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  onClick={() => handleStockFlowTransition('rusakToPerbaiki')}
                                  disabled={selectedStockItem.stockDamaged === 0}
                                  className="py-1.5 px-2.5 bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-elevated)] text-[var(--sabana-crimson)] border border-[var(--sabana-crimson)]/35 text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                  Rusak &rarr; Diperbaiki
                                </button>
                                <button
                                  onClick={() => handleStockFlowTransition('perbaikiToReady')}
                                  disabled={selectedStockItem.stockRepairing === 0}
                                  className="py-1.5 px-2.5 bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                                >
                                  Diperbaiki &rarr; Ready
                                </button>
                              </div>
                            </div>

                            {/* Alur 3: Afkir */}
                            <div className="p-3 rounded-[14px] glass-card space-y-2">
                              <div className="text-[11px] font-semibold text-[var(--sabana-ink-secondary)] flex items-center gap-1.5">
                                <Trash2 className="w-3.5 h-3.5 text-[var(--sabana-muted)]" />
                                <span>Alur Afkir (Total Aset Berkurang)</span>
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  disabled
                                  title="Menunggu endpoint afkir backend"
                                  className="py-1.5 px-2.5 bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)] border border-[var(--sabana-border)] text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-not-allowed"
                                >
                                  Afkir Kotor
                                </button>
                                <button
                                  type="button"
                                  disabled
                                  title="Menunggu endpoint afkir backend"
                                  className="py-1.5 px-2.5 bg-[var(--sabana-surface-muted)] text-[var(--sabana-muted)] border border-[var(--sabana-border)] text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-not-allowed"
                                >
                                  Afkir Rusak
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-[var(--sabana-border)]">
                          <button
                            onClick={() => showToast('success', `Status kondisi ${selectedStockItem.name} tersinkronisasi di seluruh modul.`)}
                            className="w-full min-h-[42px] px-4 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4 text-[var(--sabana-on-primary)]" />
                            <span>Sinkronkan Status Aset</span>
                          </button>
                        </div>
                      </aside>
                    )}
                  </>
                )}
              </>
            )}

          </main>
        </div>

        {/* Floating Quick Order Widget (FAB + Popup 2-Tab) */}
        {activeModule !== 'module-a' && (
          <QuickOrderWidget
            isOpen={isQuickOrderWidgetOpen}
            onToggleOpen={() => setIsQuickOrderWidgetOpen((prev) => !prev)}
            onClose={() => setIsQuickOrderWidgetOpen(false)}
            onExpandToFull={() => {
              setIsQuickOrderWidgetOpen(false);
              setActiveModule('module-a');
              showToast('success', 'Beralih ke tampilan penuh Tambah Pesanan.');
            }}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            sampleChats={SAMPLE_CHATS}
            rawChatInput={rawChatInput}
            onChangeRawChatInput={setRawChatInput}
            hasAiExtracted={hasAiExtracted}
            isAiProcessing={isAiProcessing}
            onRunAiExtract={handleRunAiExtract}
            onResetDraft={handleResetActiveTabDraft}
            bookingDraft={bookingDraft}
            onChangeBookingDraft={setBookingDraft}
            manualDraft={manualDraft}
            onChangeManualDraft={setManualDraft}
            rentalDays={rentalDays}
            costs={costs}
            detailedStocks={detailedStocks}
            onUpdateItemQty={handleUpdateItemQty}
            onRemoveItem={handleRemoveItem}
            onAddItem={handleAddManualItem}
            onSaveBookingDraft={handleSaveDraftBooking}
            onConfirmDirectWalkIn={handleConfirmDirect}
            onShowToast={showToast}
          />
        )}
      </div>

      {/* Manual Add Walk-in Modal for Module A (Live dari detailedStocks) */}
      {isManualAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="manual-add-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm"
        >
          <div className="glass-modal rounded-[16px] max-w-md w-full p-6 space-y-3 max-h-[85vh] overflow-y-auto">
            <h3 id="manual-add-title" className="font-display text-[17px] font-semibold text-[var(--sabana-ink)]">
              Pilih Peralatan dari Stok Gudang
            </h3>
            <p className="text-[12px] text-[var(--sabana-muted)]">
              Pilih peralatan outdoor dan varian (jika ada) berdasarkan stok Ready saat ini:
            </p>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--sabana-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualAddSearchQuery}
                onChange={(e) => setManualAddSearchQuery(e.target.value)}
                placeholder="Cari nama alat, kategori, atau merek..."
                aria-label="Cari alat di modal pilih peralatan"
                className="w-full pl-9 pr-3 py-2 rounded-[10px] glass-input text-[12px] focus:outline-none focus:border-[var(--sabana-primary-hover)]"
              />
            </div>
            <div className="space-y-2.5 pt-1">
              {detailedStocks
                .filter((stockItem) => {
                  const q = manualAddSearchQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    stockItem.name.toLowerCase().includes(q) ||
                    stockItem.category.toLowerCase().includes(q) ||
                    stockItem.brand.toLowerCase().includes(q)
                  );
                })
                .map((stockItem) => {
                  const activeVar =
                    stockItem.variants && stockItem.variants.length > 0
                      ? manualSelectedVariants[stockItem.id] || stockItem.variants[0]
                      : undefined;
                  return (
                    <div
                      key={stockItem.id}
                      className="p-3.5 rounded-[14px] glass-card space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-xs text-[var(--sabana-ink)]">{stockItem.name}</div>
                          <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                            {formatRupiah(stockItem.rentalPricePerDay)}/hari &bull; Ready:{' '}
                            <strong className={stockItem.stockReady > 0 ? 'text-[var(--sabana-growth)]' : 'text-[var(--sabana-crimson)]'}>
                              {stockItem.stockReady} unit
                            </strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={stockItem.stockReady === 0}
                          onClick={() => handleAddManualItem(stockItem, activeVar)}
                          className="px-3.5 py-1.5 rounded-[8px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:bg-[var(--sabana-control-muted)] disabled:text-[var(--sabana-muted)] text-[var(--sabana-on-primary)] text-[11px] font-semibold shrink-0 cursor-pointer transition-colors"
                        >
                          {stockItem.stockReady > 0 ? '+ Pilih' : 'Habis'}
                        </button>
                      </div>
                      {stockItem.variants && stockItem.variants.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {stockItem.variants.map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() =>
                                setManualSelectedVariants((prev) => ({
                                  ...prev,
                                  [stockItem.id]: v,
                                }))
                              }
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border cursor-pointer transition-colors ${activeVar === v
                                  ? 'glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] border-[var(--sabana-primary-hover)]'
                                  : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
                                }`}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsManualAddOpen(false)}
                className="px-4 py-2 text-[12px] font-semibold text-[var(--sabana-ink)] glass-card hover:bg-[var(--sabana-surface-muted)] rounded-full cursor-pointer transition-colors"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Tambah Item Inventaris Baru */}
      <AddItemModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddNewItem}
      />

      {/* Customer Catalog & Booking Receipt Portal Modal (Diagram Page 1 & 2) */}
      <CustomerCatalogModal
        isOpen={isCustomerCatalogOpen}
        onClose={() => setIsCustomerCatalogOpen(false)}
        stockItems={detailedStocks}
        allOrders={allOrders}
        onAddNewOrder={(newOrder) => {
          setAllOrders((prev) => [newOrder, ...prev]);
          void refreshDashboardData({ silent: true });
          showToast('success', `Pesanan #${newOrder.receiptCode} berhasil dibuat dan masuk ke Manajemen Pesanan`);
        }}
      />

      {/* Mobile Return Condition Inspection Modal */}
      {mobileInspectingOrder && (
        <ReturnConditionModal
          isOpen={Boolean(mobileInspectingOrder)}
          onClose={() => setMobileInspectingOrder(null)}
          order={mobileInspectingOrder}
          onConfirmReturn={handleMobileConfirmReturnBreakdown}
        />
      )}

      {/* Shared Collateral Handover Modal */}
      {pendingHandover && (
        <CollateralHandoverModal
          isOpen
          orderCode={
            pendingHandover.kind === 'direct'
              ? pendingHandover.createdOrderId
              : pendingHandover.order.receiptCode
          }
          customerName={
            pendingHandover.kind === 'direct'
              ? pendingHandover.draft.customerName
              : pendingHandover.order.customerName
          }
          initialGuarantee={
            pendingHandover.kind === 'direct'
              ? pendingHandover.draft.guaranteeType
              : pendingHandover.order.guaranteeType
          }
          onClose={closeHandoverModal}
          onConfirm={handleConfirmHandover}
        />
      )}

      {/* Desktop Profil Pegawai & Pengaturan Modal (Parity dengan Tab Profil Mobile) */}
      <Dialog open={isProfileModalOpen} onOpenChange={setIsProfileModalOpen}>
        <DialogContent className="sm:max-w-md bg-[var(--sabana-surface)] border-[var(--sabana-border)]">
          <DialogHeader>
            <DialogTitle className="font-display text-[17px]">Profil Pegawai &amp; Pengaturan</DialogTitle>
            <DialogDescription className="text-xs">
              Identitas akun sesi perangkat dan status aplikasi PWA.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-1">
            <div className="p-3.5 rounded-[18px] bg-[#F4F6F3] text-[#111B14] border border-[#D2DFD6] space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#3D6F52] text-[#F4F6F3] font-display text-[15px] font-semibold flex items-center justify-center shrink-0">
                  {(currentUser?.name || 'SA')
                    .split(' ')
                    .map((p) => p[0])
                    .filter(Boolean)
                    .slice(0, 2)
                    .join('')
                    .toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-[15px] font-semibold text-[#111B14] truncate">
                    {currentUser?.name || 'Petugas Gudang'}
                  </div>
                  <div className="text-[11px] text-[#586B5E] truncate">
                    {currentUser?.role || 'Staff'} &middot; {currentUser?.username || currentUser?.email || 'pegawai'}
                  </div>
                </div>
                {currentUser && (
                  <button
                    type="button"
                    onClick={() => {
                      setProfileNameDraft(currentUser.name);
                      setIsEditingProfile((prev) => !prev);
                    }}
                    className="min-h-[30px] px-3 py-1 rounded-full bg-[#111B14] hover:bg-[#3D6F52] text-[11px] font-medium text-[#F4F6F3] flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{isEditingProfile ? 'Batal' : 'Edit'}</span>
                  </button>
                )}
              </div>

              {isEditingProfile && (
                <form onSubmit={handleSaveDesktopProfileName} className="space-y-2 pt-2 border-t border-[var(--sabana-border)]">
                  <label htmlFor="desktop-profile-name" className="block text-[11px] font-medium text-[var(--sabana-ink-secondary)]">
                    Nama tampilan
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="desktop-profile-name"
                      type="text"
                      required
                      minLength={2}
                      value={profileNameDraft}
                      onChange={(e) => setProfileNameDraft(e.target.value)}
                      className="flex-1 min-h-[36px] px-3 py-1.5 rounded-[8px] bg-[var(--sabana-surface)] border border-[var(--sabana-border-strong)] text-xs text-[var(--sabana-ink)] focus:outline-none focus:border-[var(--sabana-primary-hover)]"
                    />
                    <Button type="submit" size="sm" disabled={profileNameDraft.trim().length < 2}>
                      Simpan
                    </Button>
                  </div>
                </form>
              )}

              <div className="pt-2 border-t border-[var(--sabana-border)] flex items-center justify-between text-[11px]">
                <span className="text-[var(--sabana-muted)]">
                  Outlet: <strong className="font-medium text-[var(--sabana-ink)]">Gudang Jombor Sleman</strong>
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)]" />
                  <span>Aktif</span>
                </span>
              </div>
            </div>

            <div className="rounded-[14px] border border-[var(--sabana-border)] p-3 space-y-2 text-xs">
              <div className="font-medium text-[var(--sabana-ink)]">Gaya Tampilan</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'hiking-dark' as const, label: 'Hiking Gelap' },
                    { id: 'cardy-light' as const, label: 'Cardy Paper' },
                    { id: 'forest-light' as const, label: 'Trail Terang' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      saveStylePreset(opt.id);
                      applyStylePreset(opt.id);
                      setStylePreset(opt.id);
                    }}
                    className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${stylePreset === opt.id
                        ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)]'
                        : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink)] hover:opacity-85'
                      }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {(isStandalonePwa || canInstallPwa) && (
              <div className="rounded-[14px] border border-[var(--sabana-border)] text-xs">
                <div className="p-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Download className="w-4 h-4 text-[var(--sabana-growth)] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--sabana-ink)]">Aplikasi PWA</div>
                      <div className="text-[11px] text-[var(--sabana-muted)] truncate">
                        {isStandalonePwa ? 'Terpasang sebagai aplikasi' : 'Pasang ke perangkat desktop'}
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
                          showToast('success', 'Sabana Adventure berhasil dipasang!');
                        }
                      }}
                    >
                      Pasang
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="text-center text-[10px] text-[var(--sabana-muted)] space-y-0.5">
              <div>Sabana Adventure &middot; Penyewaan Alat Outdoor Yogyakarta</div>
              <div>&copy; 2026 Capstone Project Team A26-CS204</div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
