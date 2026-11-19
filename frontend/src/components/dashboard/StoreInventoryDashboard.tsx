import React, { useState, useMemo, useEffect } from 'react';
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
  Zap,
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
} from 'lucide-react';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  applyThemePreference,
  readThemePreference,
  saveThemePreference,
  type ThemePreference,
} from '../../utils/theme';
import { SabanaLogo } from '../SabanaLogo';
import { FilterPanel } from './FilterPanel';
import { InventoryGrid } from './InventoryGrid';
import { DetailDrawer } from './DetailDrawer';
import { AddItemModal } from './AddItemModal';
import { CustomerCatalogModal } from '../catalog/CustomerCatalogModal';
import { OrderManagementModule } from './OrderManagementModule';
import { ReturnConditionModal } from './ReturnConditionModal';
import { MobileAppView } from '../mobile/MobileAppView';
import { QuickOrderWidget } from './QuickOrderWidget';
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
  const [themePref, setThemePref] = useState<ThemePreference>(() => readThemePreference());

  const handleSelectTheme = (nextTheme: ThemePreference) => {
    saveThemePreference(nextTheme);
    applyThemePreference(nextTheme);
    setThemePref(nextTheme);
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

  const applyUnifiedConditionUpdate = async (
    targetId: string,
    action: UnifiedConditionAction
  ) => {
    const current = detailedStocks.find((s) => s.id === targetId);
    if (!current) return;

    if (action === 'afkirKotor' || action === 'afkirRusak') {
      showToast(
        'error',
        'Aksi afkir belum tersedia sampai endpoint backend tersedia.'
      );
      return;
    }

    if (action === 'markDirtyToWash' && current.stockReady <= 0) {
      showToast('error', `Stok Ready ${current.name} kosong.`);
      return;
    }

    if (action === 'markDamagedToRepair' && current.stockReady <= 0) {
      showToast(
        'error',
        `Unit Ready ${current.name} kosong. Pindahkan ke Kotor atau perbaiki stok terlebih dahulu.`
      );
      return;
    }

    const apiTransitions: Partial<
      Record<
        UnifiedConditionAction,
        { from: 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI'; to: 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI' }
      >
    > = {
      markDirtyToWash: { from: 'READY', to: 'KOTOR' },
      markDamagedToRepair: { from: 'READY', to: 'RUSAK' },
      kotorToCuci: { from: 'KOTOR', to: 'DICUCI' },
      cuciToReady: { from: 'DICUCI', to: 'READY' },
      rusakToPerbaiki: { from: 'RUSAK', to: 'DIPERBAIKI' },
      perbaikiToReady: { from: 'DIPERBAIKI', to: 'READY' },
    };

    const transition = apiTransitions[action];
    if (transition) {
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
          `Status kondisi ${current.name} diperbarui & tersinkron ke seluruh modul.`
        );
      } catch (error) {
        showToast(
          'error',
          error instanceof Error ? error.message : 'Gagal memindahkan kondisi stok.'
        );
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
          `Booking ${orderId} tersimpan, tetapi serah terima gagal: ${
            error instanceof Error ? error.message : 'jaminan belum dicatat.'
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
      {isLoadingData && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/30">
          <div className="glass-modal rounded-[16px] px-5 py-4 flex items-center gap-3 text-[13px] font-medium text-[var(--sabana-ink)]">
            <Loader2 className="w-5 h-5 text-[#143d33] dark:text-[#5cc494] animate-spin shrink-0" />
            <span>Memuat data pesanan dan stok...</span>
          </div>
        </div>
      )}

      {dataError && !isLoadingData && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[90] flex items-center gap-3 rounded-full glass-crimson-tint px-4 py-2.5 text-xs font-medium text-[#b91c1c] dark:text-[#f87171] shadow-lg dark:shadow-none">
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
      <div className="hidden md:flex h-screen w-full sabana-glass-bg flex-col overflow-hidden antialiased text-[#171717] selection:bg-[#e9f2ed] selection:text-[#143d33]">
      
      {/* ===================================================================== */}
      {/* 1. HEADER ATAS (Design System Sabana Minimalist)                      */}
      {/* ===================================================================== */}
      <header className="h-[64px] glass-chrome border-b border-white/75 px-5 flex items-center justify-between z-30 shrink-0">
        <div className="flex items-center gap-4">
          <SabanaLogo
            showSubtitle={false}
            title={
              <>
                Sabana <span className="text-primary">Adventure</span>
              </>
            }
          />
          <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[#143d33]/12 text-[12px] text-[#78756e]">
            <span className="text-[11px] font-medium text-[#78756e]">Workspace</span>
            <span>/</span>
            <span className="font-semibold text-[#171717]">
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
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full border text-[12px] font-semibold ${
              toast.type === 'loading'
                ? 'bg-[#171717]/90 text-white border-white/15'
                : toast.type === 'success'
                ? 'bg-[#e9f2ed]/92 text-[#143d33] border-[#cde0d6]'
                : 'bg-[#fdf2f2]/92 text-[#b44646] border-[#f2cfcf]'
            }`}
          >
            {toast.type === 'loading' && <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />}
            {toast.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-[#143d33]" />}
            {toast.type === 'error' && <XCircle className="w-3.5 h-3.5 text-[#b44646]" />}
            <span>{toast.message}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          {/* Desktop Theme Switcher (shadcn DropdownMenu) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Pilih tema tampilan"
                title="Tema Tampilan"
              >
                {themePref === 'dark' ? (
                  <Moon className="size-4" />
                ) : themePref === 'system' ? (
                  <Monitor className="size-4" />
                ) : (
                  <Sun className="size-4" />
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Tema Tampilan</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleSelectTheme('light')}>
                <Sun className="size-4" />
                <span>Terang</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSelectTheme('dark')}>
                <Moon className="size-4" />
                <span>Gelap</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleSelectTheme('system')}>
                <Monitor className="size-4" />
                <span>Sistem</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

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

          <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-border">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-[12px] font-medium text-foreground">
              {currentUser?.name || 'Petugas Gudang'}
            </span>
          </div>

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
      {/* 2. BODY DENGAN SLIM SIDEBAR & 3-KOLOM (h-screen overflow-hidden)     */}
      {/* ===================================================================== */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* A. SIDEBAR NAVIGASI KIRI */}
        <aside className="w-16 glass-chrome border-r border-white/75 flex flex-col items-center justify-between py-4 z-20 shrink-0">
          <div className="flex flex-col items-center gap-4">
            {/* Menu Navigasi Modul (Urutan Opsi A: Overview -> Rekap -> Pesanan -> Tambah Pesanan -> Stok) */}
            <nav className="flex flex-col items-center gap-2" aria-label="Navigasi Modul Admin">
              {/* 1. MODUL C: Overview Stok & Business Insight (Default) */}
              <button
                onClick={() => {
                  setActiveModule('module-c');
                }}
                aria-label="Overview & Insight Stok"
                title="Overview & Insight Stok"
                className={`relative w-10 h-10 rounded-[10px] flex items-center justify-center transition-colors group cursor-pointer ${
                  activeModule === 'module-c'
                    ? 'glass-emerald-tint text-[#143d33] font-semibold'
                    : 'text-[#78756e] hover:text-[#171717] hover:bg-white/65'
                }`}
              >
                <BarChart3 className={`w-[18px] h-[18px] ${activeModule === 'module-c' ? 'text-[#143d33] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#171717]/90 border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Overview & Insight Stok
                </span>
              </button>

              {/* 2. MODUL B: Rekap Harian Operasional Toko */}
              <button
                onClick={() => {
                  setActiveModule('module-b');
                }}
                aria-label="Rekap Harian Operasional Toko"
                title="Rekap Harian Operasional Toko"
                className={`relative w-10 h-10 rounded-[10px] flex items-center justify-center transition-colors group cursor-pointer ${
                  activeModule === 'module-b'
                    ? 'glass-emerald-tint text-[#143d33] font-semibold'
                    : 'text-[#78756e] hover:text-[#171717] hover:bg-white/65'
                }`}
              >
                <Calendar className={`w-[18px] h-[18px] ${activeModule === 'module-b' ? 'text-[#143d33] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#171717]/90 border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Rekap Harian Toko
                </span>
              </button>

              {/* 3. MODUL ORDERS: Manajemen Pesanan & Status */}
              <button
                onClick={() => {
                  setActiveModule('orders');
                }}
                aria-label="Manajemen Pesanan & Status Transaksi"
                title="Manajemen Pesanan & Status Transaksi"
                className={`relative w-10 h-10 rounded-[10px] flex items-center justify-center transition-colors group cursor-pointer ${
                  activeModule === 'orders'
                    ? 'glass-emerald-tint text-[#143d33] font-semibold'
                    : 'text-[#78756e] hover:text-[#171717] hover:bg-white/65'
                }`}
              >
                <Package className={`w-[18px] h-[18px] ${activeModule === 'orders' ? 'text-[#143d33] stroke-[2.2]' : ''}`} />
                {allOrders.filter((o) => o.status === 'Diajukan' || o.status === 'Disiapkan').length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 text-[9px] font-semibold bg-[#b48a38] text-white rounded-full tabular-nums leading-none">
                    {allOrders.filter((o) => o.status === 'Diajukan' || o.status === 'Disiapkan').length}
                  </span>
                )}
                <span className="absolute left-14 px-3 py-1.5 bg-[#171717]/90 border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Manajemen Pesanan
                </span>
              </button>

              {/* 4. MODUL A: Tambah Pesanan (Chat WA AI & Walk-in) */}
              <button
                onClick={() => {
                  setIsQuickOrderWidgetOpen(false);
                  setActiveModule('module-a');
                }}
                aria-label="Tambah Pesanan"
                title="Tambah Pesanan"
                className={`relative w-10 h-10 rounded-[10px] flex items-center justify-center transition-colors group cursor-pointer ${
                  activeModule === 'module-a'
                    ? 'glass-emerald-tint text-[#143d33] font-semibold'
                    : 'text-[#78756e] hover:text-[#171717] hover:bg-white/65'
                }`}
              >
                <MessageSquarePlus className={`w-[18px] h-[18px] ${activeModule === 'module-a' ? 'text-[#143d33] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#171717]/90 border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Tambah Pesanan
                </span>
              </button>

              {/* 5. MODUL INVENTORY: Manajemen Stok Alat */}
              <button
                onClick={() => {
                  setActiveModule('inventory');
                }}
                aria-label="Manajemen Stok Alat & Inventory Toko"
                title="Manajemen Stok Alat & Inventory Toko"
                className={`relative w-10 h-10 rounded-[10px] flex items-center justify-center transition-colors group cursor-pointer ${
                  activeModule === 'inventory'
                    ? 'glass-emerald-tint text-[#143d33] font-semibold'
                    : 'text-[#78756e] hover:text-[#171717] hover:bg-white/65'
                }`}
              >
                <Layers className={`w-[18px] h-[18px] ${activeModule === 'inventory' ? 'text-[#143d33] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#171717]/90 border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Manajemen Stok Alat
                </span>
              </button>
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => showToast('success', 'Hotline Support Sabana: +62 812-3456-7890')}
              aria-label="Bantuan Operasional"
              title="Bantuan Operasional"
              className="w-9 h-9 rounded-full text-[#78756e] hover:text-[#171717] hover:bg-white/65 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Headphones className="w-4 h-4" />
            </button>
            <div className="pt-2 border-t border-[#143d33]/12 flex flex-col items-center">
              <div
                title={`${currentUser?.name || 'Admin Toko'} (${currentUser?.username || 'staff'})`}
                className="w-8 h-8 rounded-full glass-emerald-tint text-[#143d33] font-semibold text-[11px] flex items-center justify-center"
              >
                {(currentUser?.name || 'SA')
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            </div>
          </div>
        </aside>

        {/* 3-COLUMN CONTENT WORKSPACE (Split-Panel 3-Kolom) */}
        <main className="flex-1 p-3 sm:p-4 overflow-hidden flex flex-col lg:flex-row gap-4">
          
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
                onQuickAction={(action, item) => {
                  setSelectedEquipmentId(item.id);
                  if (action === 'maintenance') {
                    applyUnifiedConditionUpdate(item.id, 'markDirtyToWash');
                  } else {
                    showToast('success', `Aksi cepat "${action}" untuk ${item.name}`);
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
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-[#143d33]/10">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold text-[#171717] tracking-[-0.02em]">
                        Tambah Pesanan — Chat WA AI &amp; Walk-in
                      </h1>
                      <p className="text-[12px] text-[#78756e] mt-0.5">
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
                            className="px-3 py-1.5 text-[11px] rounded-[8px] glass-card hover:bg-[#e9f2ed]/85 hover:text-[#143d33] text-[#525866] font-medium transition-colors cursor-pointer whitespace-nowrap"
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
                      className={`px-4 py-2 text-[12px] font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer ${
                        activeTab === 'ai-extract'
                          ? 'bg-white/95 text-[#143d33]'
                          : 'text-[#78756e] hover:text-[#171717]'
                      }`}
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      <span>Ekstraksi Chat WA AI</span>
                    </button>

                    <button
                      role="tab"
                      aria-selected={activeTab === 'manual-walkin'}
                      onClick={() => setActiveTab('manual-walkin')}
                      className={`px-4 py-2 text-[12px] font-semibold rounded-full flex items-center gap-2 transition-colors cursor-pointer ${
                        activeTab === 'manual-walkin'
                          ? 'bg-white/95 text-[#143d33]'
                          : 'text-[#78756e] hover:text-[#171717]'
                      }`}
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Input Manual (Walk-in)</span>
                      {manualDraft.items.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#e9f2ed] text-[#143d33] text-[10px] font-semibold tabular-nums">
                          {manualDraft.items.length} item
                        </span>
                      )}
                    </button>
                  </div>

                  {/* ========================================================= */}
                  {/* TAB 1: EKSTRAKSI CHAT AI                                  */}
                  {/* ========================================================= */}
                  {activeTab === 'ai-extract' && (
                    <div className="space-y-4">
                      {/* Textarea Percakapan WA Pelanggan */}
                      <div className="space-y-2">
                        <label
                          htmlFor="wa-chat-input"
                          className="text-[12px] font-semibold text-[#171717] flex items-center justify-between"
                        >
                          <span className="flex items-center gap-1.5">
                            <MessageSquarePlus className="w-3.5 h-3.5 text-[#143d33]" />
                            <span>Tempel Percakapan WhatsApp Pelanggan</span>
                          </span>
                          <span className="text-[11px] text-[#78756e] font-normal">
                            Format chat santai & teks bebas didukung
                          </span>
                        </label>
                        <textarea
                          id="wa-chat-input"
                          rows={5}
                          value={rawChatInput}
                          onChange={(e) => setRawChatInput(e.target.value)}
                          placeholder="Tempel pesan WhatsApp dari pelanggan di sini (misal: 'Halo kak, mau sewa 1 tenda dome 4p dan 2 carrier atas nama Budi tgl 15-18 Nov...')"
                          className="w-full text-[13px] p-4 rounded-[14px] glass-input focus:outline-none focus:border-[#143d33] text-[#171717] leading-[1.5] focus:bg-white/95 transition-colors"
                        />
                        <div className="flex justify-end">
                          <button
                            onClick={handleRunAiExtract}
                            disabled={isAiProcessing}
                            className="px-5 min-h-[40px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 rounded-full text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
                          >
                            {isAiProcessing ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                <span>Sedang Mengekstrak Pesan dengan AI...</span>
                              </>
                            ) : (
                              <>
                                <MessageSquarePlus className="w-4 h-4 stroke-[1.5] text-white" />
                                <span>Ekstrak Chat dengan AI</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {/* TAMPILKAN SETELAH TOMBOL DIEKSTRAK (hasAiExtracted === true) */}
                      {hasAiExtracted ? (
                        <div className="space-y-4 pt-1">
                          {/* Form Draf Hasil Ekstraksi AI (Pre-filled) */}
                          <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#ece9e2] space-y-3">
                            <div className="flex items-center justify-between border-b border-[#ece9e2] pb-2">
                              <span className="text-[13px] font-semibold text-[#171717] flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-[#143d33]" />
                                <span>Draf Hasil Ekstraksi</span>
                              </span>
                              <span className="text-[11px] font-semibold text-[#143d33] bg-[#e9f2ed] px-2.5 py-0.5 rounded-full border border-[#cde0d6]">
                                Terisi Otomatis
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Nama Pelanggan
                                </label>
                                <input
                                  type="text"
                                  value={bookingDraft.customerName}
                                  onChange={(e) =>
                                    setBookingDraft({ ...bookingDraft, customerName: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] font-medium text-[#171717]"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Nomor WhatsApp
                                </label>
                                <input
                                  type="text"
                                  value={bookingDraft.customerPhone}
                                  onChange={(e) =>
                                    setBookingDraft({ ...bookingDraft, customerPhone: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Tanggal Ambil
                                </label>
                                <input
                                  type="date"
                                  value={bookingDraft.pickupDate}
                                  onChange={(e) =>
                                    setBookingDraft({ ...bookingDraft, pickupDate: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Tanggal Kembali
                                </label>
                                <input
                                  type="date"
                                  value={bookingDraft.returnDate}
                                  onChange={(e) =>
                                    setBookingDraft({ ...bookingDraft, returnDate: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Asal Kota / Wilayah <span className="text-[#b44646]">*</span>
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                                />
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Metode Pembayaran <span className="text-[#b44646]">*</span>
                                </label>
                                <select
                                  value={bookingDraft.paymentMethod || ''}
                                  onChange={(e) =>
                                    setBookingDraft({
                                      ...bookingDraft,
                                      paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                                >
                                  <option value="">Pilih metode pembayaran...</option>
                                  <option value="Tunai">Tunai</option>
                                  <option value="Transfer">Transfer</option>
                                  <option value="QRIS">QRIS</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                                >
                                  <option value="">Pilih saat serah terima...</option>
                                  <option value="KTP">KTP Asli</option>
                                  <option value="SIM">SIM A/C Asli</option>
                                  <option value="KTM">Kartu Mahasiswa (KTM)</option>
                                  <option value="Kartu Pelajar">Kartu Pelajar</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Catatan Tambahan Pelanggan
                                </label>
                                <input
                                  type="text"
                                  value={bookingDraft.notes || ''}
                                  onChange={(e) =>
                                    setBookingDraft({ ...bookingDraft, notes: e.target.value })
                                  }
                                  placeholder="Contoh: Pasak cadangan + gas canister tambahan"
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Tabel Item Rental Terdeteksi */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-semibold text-[#171717]">
                                Item Rental Terdeteksi ({bookingDraft.items.length} Barang)
                              </span>
                              <button
                                onClick={() => setIsManualAddOpen(true)}
                                className="px-3 py-1 rounded-full bg-[#e9f2ed] border border-[#cde0d6] text-[11px] font-semibold text-[#143d33] hover:bg-[#dcebe3] flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tambah Barang Manual</span>
                              </button>
                            </div>

                            <div className="border border-[#ece9e2] rounded-[14px] overflow-hidden">
                              <table className="w-full text-left text-[12px] border-collapse">
                                <thead>
                                  <tr className="bg-[#f8fafc] border-b border-[#ece9e2] text-[#78756e] font-semibold text-[11px]">
                                    <th className="py-2.5 px-3">Nama Alat</th>
                                    <th className="py-2.5 px-3">Tarif / Hari</th>
                                    <th className="py-2.5 px-3 text-center">Jumlah</th>
                                    <th className="py-2.5 px-3 text-right">Subtotal</th>
                                    <th className="py-2.5 px-3 text-center">Aksi</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#ece9e2]">
                                  {bookingDraft.items.map((it) => (
                                    <tr key={it.id} className="hover:bg-[#f8fafc]">
                                      <td className="py-2.5 px-3">
                                        <div className="font-semibold text-[#171717]">
                                          {it.name}
                                          {it.variant && (
                                            <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e9f2ed] text-[#143d33]">
                                              {it.variant}
                                            </span>
                                          )}
                                        </div>
                                        {it.warning && (
                                          <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#b48a38] bg-[#faf6eb] border border-[#eadcb7] px-2 py-0.5 rounded-full">
                                            {it.warning}
                                          </div>
                                        )}
                                      </td>
                                      <td className="py-2.5 px-3 text-[#525866] tabular-nums">
                                        {formatRupiah(it.pricePerDay)}
                                      </td>
                                      <td className="py-2.5 px-3 text-center">
                                        <div className="inline-flex items-center gap-1.5 border border-[#ece9e2] rounded-full p-0.5 bg-white">
                                          <button
                                            onClick={() => handleUpdateItemQty(it.id, -1)}
                                            aria-label={`Kurangi jumlah ${it.name}`}
                                            className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-semibold text-[#525866] cursor-pointer"
                                          >
                                            -
                                          </button>
                                          <span className="w-6 text-center font-semibold text-[#171717] tabular-nums">
                                            {it.qty}
                                          </span>
                                          <button
                                            onClick={() => handleUpdateItemQty(it.id, 1)}
                                            aria-label={`Tambah jumlah ${it.name}`}
                                            className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-semibold text-[#525866] cursor-pointer"
                                          >
                                            +
                                          </button>
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-semibold text-[#171717] tabular-nums">
                                        {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                                      </td>
                                      <td className="py-2.5 px-3 text-center">
                                        <button
                                          onClick={() => handleRemoveItem(it.id)}
                                          aria-label={`Hapus ${it.name}`}
                                          className="p-1.5 rounded-full text-[#78756e] hover:text-[#b44646] hover:bg-[#fdf2f2] transition-colors cursor-pointer"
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
                      ) : (
                        /* Placeholder panduan sebelum tombol ekstrak ditekan */
                        <div className="p-6 rounded-[14px] border border-dashed border-[#ece9e2] bg-[#f8fafc] text-center space-y-2">
                          <div className="w-10 h-10 rounded-full bg-[#e9f2ed] text-[#143d33] border border-[#cde0d6] flex items-center justify-center mx-auto">
                            <MessageSquarePlus className="w-4 h-4" />
                          </div>
                          <div className="text-[13px] font-semibold text-[#171717]">
                            Siap Mengekstrak Percakapan WhatsApp
                          </div>
                          <p className="text-[12px] text-[#78756e] max-w-md mx-auto">
                            Klik tombol <strong>"Ekstrak Chat dengan AI"</strong> di atas untuk mengidentifikasi nama pemesan, kontak, tanggal rental, serta peralatan outdoor yang diminta.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ========================================================= */}
                  {/* TAB 2: INPUT MANUAL (WALK-IN) - BLANK FORM                */}
                  {/* ========================================================= */}
                  {activeTab === 'manual-walkin' && (
                    <div className="space-y-4">
                      {/* Banner Instruksi Cepat Walk-in */}
                      <div className="p-3.5 bg-[#f8fafc] rounded-[14px] border border-[#ece9e2] flex items-center justify-between text-[12px] text-[#525866]">
                        <div className="flex items-center gap-2">
                          <PenLine className="w-4 h-4 text-[#143d33] shrink-0" />
                          <span className="font-medium">
                            Form Kasir Walk-in: Ketik langsung data pelanggan yang datang ke toko tanpa perantara chat.
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e9f2ed] text-[#143d33] border border-[#cde0d6] shrink-0">
                          Blank Form
                        </span>
                      </div>

                      {/* Form Blank Pesanan Walk-in */}
                      <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#ece9e2] space-y-3">
                        <div className="flex items-center justify-between border-b border-[#ece9e2] pb-2">
                          <span className="text-[13px] font-semibold text-[#171717] flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#143d33]" />
                            <span>Data Pelanggan Walk-in</span>
                          </span>
                          <span className="text-[11px] text-[#78756e]">
                            Wajib isi nama & nomor kontak
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12px]">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Nama Pelanggan <span className="text-[#b44646]">*</span>
                            </label>
                            <input
                              type="text"
                              value={manualDraft.customerName}
                              onChange={(e) =>
                                setManualDraft({ ...manualDraft, customerName: e.target.value })
                              }
                              placeholder="Ketik nama lengkap..."
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] font-medium text-[#171717] placeholder-[#a0a5ac]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Nomor WhatsApp / HP <span className="text-[#b44646]">*</span>
                            </label>
                            <input
                              type="text"
                              value={manualDraft.customerPhone}
                              onChange={(e) =>
                                setManualDraft({ ...manualDraft, customerPhone: e.target.value })
                              }
                              placeholder="0812-xxxx-xxxx"
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums placeholder-[#a0a5ac]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Tanggal Ambil (Hari ini)
                            </label>
                            <input
                              type="date"
                              value={manualDraft.pickupDate}
                              onChange={(e) =>
                                setManualDraft({ ...manualDraft, pickupDate: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Tanggal Kembali
                            </label>
                            <input
                              type="date"
                              value={manualDraft.returnDate}
                              onChange={(e) =>
                                setManualDraft({ ...manualDraft, returnDate: e.target.value })
                              }
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Asal Kota / Wilayah <span className="text-[#b44646]">*</span>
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] placeholder-[#a0a5ac]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Metode Pembayaran <span className="text-[#b44646]">*</span>
                            </label>
                            <select
                              value={manualDraft.paymentMethod || ''}
                              onChange={(e) =>
                                setManualDraft({
                                  ...manualDraft,
                                  paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                            >
                              <option value="">Pilih metode pembayaran...</option>
                              <option value="Tunai">Tunai</option>
                              <option value="Transfer">Transfer</option>
                              <option value="QRIS">QRIS</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                            >
                              <option value="">Pilih saat serah terima...</option>
                              <option value="KTP">KTP Asli</option>
                              <option value="SIM">SIM A / C Asli</option>
                              <option value="KTM">Kartu Tanda Mahasiswa (KTM)</option>
                              <option value="Kartu Pelajar">Kartu Pelajar</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Catatan Kasir / Gudang
                            </label>
                            <input
                              type="text"
                              value={manualDraft.notes || ''}
                              onChange={(e) =>
                                setManualDraft({ ...manualDraft, notes: e.target.value })
                              }
                              placeholder="Kondisi alat saat diserahkan, perlengkapan tambahan, dll."
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#ece9e2] bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] placeholder-[#a0a5ac]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Tabel Item Rental Walk-in */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-semibold text-[#171717]">
                            Daftar Peralatan Sewa ({manualDraft.items.length} Barang)
                          </span>
                          <button
                            onClick={() => setIsManualAddOpen(true)}
                            className="px-4 py-1.5 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white font-semibold text-[12px] flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Barang Manual</span>
                          </button>
                        </div>

                        {manualDraft.items.length === 0 ? (
                          <div className="p-8 rounded-[14px] border border-dashed border-[#ece9e2] bg-[#f8fafc] text-center space-y-2">
                            <div className="w-10 h-10 rounded-full bg-white border border-[#ece9e2] text-[#78756e] flex items-center justify-center mx-auto">
                              <Package className="w-4 h-4" />
                            </div>
                            <div className="text-[13px] font-semibold text-[#171717]">
                              Belum ada item rental dipilih
                            </div>
                            <p className="text-[12px] text-[#78756e]">
                              Klik tombol <strong>"Tambah Barang Manual"</strong> di atas untuk memilih tenda, carrier, atau alat masak dari inventaris toko.
                            </p>
                          </div>
                        ) : (
                          <div className="border border-[#ece9e2] rounded-[14px] overflow-hidden">
                            <table className="w-full text-left text-[12px] border-collapse">
                              <thead>
                                <tr className="bg-[#f8fafc] border-b border-[#ece9e2] text-[#78756e] font-semibold text-[11px]">
                                  <th className="py-2.5 px-3">Nama Alat</th>
                                  <th className="py-2.5 px-3">Tarif / Hari</th>
                                  <th className="py-2.5 px-3 text-center">Jumlah</th>
                                  <th className="py-2.5 px-3 text-right">Subtotal</th>
                                  <th className="py-2.5 px-3 text-center">Aksi</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#ece9e2]">
                                {manualDraft.items.map((it) => (
                                  <tr key={it.id} className="hover:bg-[#f8fafc]">
                                    <td className="py-2.5 px-3">
                                      <div className="font-semibold text-[#171717]">
                                        {it.name}
                                        {it.variant && (
                                          <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e9f2ed] text-[#143d33]">
                                            {it.variant}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-[#525866] tabular-nums">
                                      {formatRupiah(it.pricePerDay)}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <div className="inline-flex items-center gap-1.5 border border-[#ece9e2] rounded-full p-0.5 bg-white">
                                        <button
                                          onClick={() => handleUpdateItemQty(it.id, -1)}
                                          aria-label={`Kurangi jumlah ${it.name}`}
                                          className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-semibold text-[#525866] cursor-pointer"
                                        >
                                          -
                                        </button>
                                        <span className="w-6 text-center font-semibold text-[#171717] tabular-nums">
                                          {it.qty}
                                        </span>
                                        <button
                                          onClick={() => handleUpdateItemQty(it.id, 1)}
                                          aria-label={`Tambah jumlah ${it.name}`}
                                          className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-semibold text-[#525866] cursor-pointer"
                                        >
                                          +
                                        </button>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-semibold text-[#171717] tabular-nums">
                                      {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <button
                                        onClick={() => handleRemoveItem(it.id)}
                                        aria-label={`Hapus ${it.name}`}
                                        className="p-1.5 rounded-full text-[#78756e] hover:text-[#b44646] hover:bg-[#fdf2f2] transition-colors cursor-pointer"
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

                <div className="pt-3 border-t border-[#ece9e2] text-[11px] text-[#78756e] flex items-center justify-between">
                  <span>Modul Input Terintegrasi Sabana Adventure</span>
                  <span>Otomatis Sinkron ke Ringkasan Biaya</span>
                </div>
              </section>

              {/* Kolom Kanan (Ringkasan Draf & Kalkulasi Otomatis) */}
              <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[16px] p-6 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2.5 border-b border-[#143d33]/10">
                    <h2 className="font-display text-[16px] font-semibold text-[#171717] tracking-[-0.015em]">
                      Ringkasan Biaya & Konfirmasi
                    </h2>
                    <p className="text-[11px] text-[#78756e]">Kalkulasi otomatis berdasarkan hari kalender sewa</p>
                  </div>

                  {/* Customer Preview Card */}
                  <div className="p-3.5 rounded-[14px] glass-card space-y-2 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#171717]">
                        {currentDraft.customerName.trim() || (activeTab === 'manual-walkin' ? 'Pelanggan Walk-in (Belum Diisi)' : 'Menunggu Ekstraksi Chat')}
                      </span>
                      <span className="text-[11px] text-[#78756e] tabular-nums">
                        {currentDraft.customerPhone || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#525866] text-[11px]">
                      <span>Durasi Sewa:</span>
                      <span className="font-semibold text-[#143d33] tabular-nums">{rentalDays} Hari Kalender</span>
                    </div>
                    <div className="flex justify-between text-[#525866] text-[11px]">
                      <span>Jaminan:</span>
                      <span className="font-semibold text-[#171717]">
                        {currentDraft.guaranteeType || 'Dipilih saat serah terima'}
                      </span>
                    </div>
                  </div>

                  {/* Kalkulasi Rincian Biaya */}
                  <div className="p-4 rounded-[14px] glass-emerald-tint space-y-2.5 text-[12px]">
                    <div className="flex justify-between text-[#525866]">
                      <span>Subtotal Sewa ({rentalDays} Hari):</span>
                      <span className="font-semibold text-[#171717] tabular-nums">{formatRupiah(costs.subtotal)}</span>
                    </div>

                    {costs.discount > 0 && (
                      <div className="flex justify-between text-[#143d33]">
                        <span>Diskon Trip Panjang (&ge; 3 Hari):</span>
                        <span className="font-semibold tabular-nums">-{formatRupiah(costs.discount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-[#525866] text-[11px]">
                      <span>Biaya Deposit Kebersihan:</span>
                      <span className="tabular-nums">Rp0 (Bebas Biaya)</span>
                    </div>

                    <div className="pt-2 border-t border-[#cde0d6] flex justify-between items-center">
                      <span className="text-[13px] font-semibold text-[#171717]">Total Biaya Sewa:</span>
                      <span className="font-display font-semibold text-[#143d33] text-[18px] tabular-nums">
                        {formatRupiah(costs.total)}
                      </span>
                    </div>
                  </div>

                  {/* Peringatan Aturan Stok Sabana */}
                  <div className="p-3.5 glass-amber-tint rounded-[14px] text-[#b48a38] text-[11px] leading-[1.5] space-y-1">
                    <div className="font-semibold flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#b48a38] shrink-0" />
                      <span>Aturan Stok Sabana Adventure:</span>
                    </div>
                    <p>
                      Stok alat belum berkurang pada status <strong>Diajukan</strong>. Stok baru resmi terpotong saat dialihkan ke <strong>Disiapkan</strong> atau <strong>Diambil</strong>.
                    </p>
                  </div>
                </div>

                {/* Tombol Aksi Utama */}
                <div className="pt-4 border-t border-[#143d33]/10 space-y-2">
                  <button
                    onClick={handleConfirmDirect}
                    className="w-full min-h-[42px] px-4 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-white" />
                    <span>Konfirmasi Booking Direct (Walk-in)</span>
                  </button>

                  <button
                    onClick={handleSaveDraftBooking}
                    className="w-full min-h-[42px] px-4 rounded-[8px] glass-card hover:bg-white/85 text-[#171717] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Simpan Draf Booking</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#78756e]" />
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
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#143d33]/10">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold text-[#171717] tracking-[-0.02em]">
                        Rekap Harian Operasional Toko
                      </h1>
                      <p className="text-[12px] text-[#78756e]">
                        Dihitung otomatis dari pesanan &amp; kondisi stok gudang per tanggal terpilih.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-[8px] glass-card text-[12px] font-semibold text-[#171717]">
                        <Calendar className="w-3.5 h-3.5 text-[#78756e]" />
                        <input
                          type="date"
                          aria-label="Tanggal Rekap Harian"
                          value={selectedRecapDate}
                          onChange={(e) => setSelectedRecapDate(e.target.value)}
                          className="bg-transparent text-[12px] font-semibold text-[#171717] focus:outline-none cursor-pointer tabular-nums"
                        />
                      </div>

                      <button
                        onClick={() => window.print()}
                        title="Cetak Jadwal Operasional"
                        className="px-4 py-1.5 rounded-[8px] glass-card text-[#171717] hover:bg-white/85 text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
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
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        recapTab === 'disiapkan'
                          ? 'bg-white/95 text-[#143d33]'
                          : 'text-[#78756e] hover:text-[#171717]'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Perlu Disiapkan ({dailyRecap.disiapkan.length})</span>
                    </button>

                    <button
                      role="tab"
                      aria-selected={recapTab === 'ambil'}
                      onClick={() => setRecapTab('ambil')}
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        recapTab === 'ambil'
                          ? 'bg-white/95 text-[#143d33]'
                          : 'text-[#78756e] hover:text-[#171717]'
                      }`}
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>Jadwal Ambil ({dailyRecap.ambil.length})</span>
                    </button>

                    <button
                      role="tab"
                      aria-selected={recapTab === 'kembali'}
                      onClick={() => setRecapTab('kembali')}
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        recapTab === 'kembali'
                          ? 'bg-white text-[#143d33]'
                          : 'text-[#78756e] hover:text-[#171717]'
                      }`}
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Jadwal Kembali ({dailyRecap.kembali.length})</span>
                    </button>

                    <button
                      role="tab"
                      aria-selected={recapTab === 'terlambat'}
                      onClick={() => setRecapTab('terlambat')}
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        recapTab === 'terlambat'
                          ? 'bg-white text-[#b44646]'
                          : 'text-[#78756e] hover:text-[#b44646]'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Terlambat ({dailyRecap.terlambat.length})</span>
                    </button>
                  </div>

                  {/* List Pesanan Sesuai Tab Terpilih (Live dari allOrders) */}
                  <div className="space-y-3">
                    {filteredRecapList.length === 0 ? (
                      <div className="p-8 text-center rounded-[16px] border border-dashed border-[#143d33]/15 glass-card text-xs text-[#78756e]">
                        Tidak ada jadwal pesanan pada kategori ini untuk tanggal {selectedRecapDate}.
                      </div>
                    ) : (
                      filteredRecapList.map((ord) => (
                        <div
                          key={ord.id}
                          className="p-4 rounded-[14px] glass-card hover:bg-white/80 transition-colors space-y-3"
                        >
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <div className="flex items-center gap-2">
                              <span className="sabana-tag">
                                <span className="w-1.5 h-1.5 rounded-[8px] bg-[#143d33]" />
                                <span>{ord.receiptCode}</span>
                              </span>
                              <span className="font-semibold text-[#171717] text-[14px]">
                                {ord.customerName}
                              </span>
                              <span className="text-[11px] text-[#78756e] tabular-nums">
                                ({ord.customerPhone})
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-[#143d33] glass-emerald-tint px-2.5 py-0.5 rounded-full">
                                {ord.status}
                              </span>
                              <span className="text-[11px] font-semibold text-[#525866] bg-white/75 px-2.5 py-0.5 rounded-full border border-white/85 tabular-nums">
                                {ord.pickupDate} &ndash; {ord.returnDate}
                              </span>
                            </div>
                          </div>

                          {/* Items Checklist for Warehouse staff */}
                          <div className="p-3 bg-white/55 rounded-[10px] border border-white/80 text-[12px] space-y-1.5">
                            <div className="text-[11px] font-medium text-[#737373]">
                              Peralatan yang harus dicek pegawai gudang
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {ord.items.map((item) => {
                                const liveStock = detailedStocks.find((s) => s.id === item.equipmentId);
                                const readyNow = liveStock ? liveStock.stockReady : 0;
                                return (
                                  <div
                                    key={item.id}
                                    className="flex items-center justify-between gap-2 text-[#525866] bg-white/65 px-2.5 py-1.5 rounded-[8px] border border-white/85"
                                  >
                                    <span className="font-medium text-[#171717]">
                                      {item.qty}x {item.name}{item.variant ? ` (${item.variant})` : ''}
                                    </span>
                                    <span className="text-[10px] font-semibold text-[#143d33] tabular-nums">
                                      Ready: {readyNow}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[12px] pt-1 flex-wrap gap-2">
                            <div className="text-[#78756e] text-[11px]">
                              Jaminan: <strong className="text-[#171717]">{ord.guaranteeType || '-'}</strong>
                              {ord.notes ? ` • ${ord.notes}` : ''}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[#171717] tabular-nums mr-1">
                                {formatRupiah(ord.totalAmount)}
                              </span>
                              {ord.status === 'Diajukan' && (
                                <button
                                  type="button"
                                  onClick={() => void handleMobileUpdateOrderStatus(ord.id, 'Disiapkan')}
                                  className="px-2.5 py-1 rounded-[6px] bg-[#e9f2ed] text-[#143d33] border border-[#cde0d6] text-[11px] font-semibold hover:bg-[#dcebe3] cursor-pointer transition-colors"
                                >
                                  Siapkan
                                </button>
                              )}
                              {(ord.status === 'Diajukan' || ord.status === 'Disiapkan') && (
                                <button
                                  type="button"
                                  onClick={() => void handleMobileUpdateOrderStatus(ord.id, 'Diambil')}
                                  className="px-2.5 py-1 rounded-[6px] bg-[#143d33] text-white text-[11px] font-semibold hover:bg-[#0f3129] cursor-pointer transition-colors"
                                >
                                  Serah Terima
                                </button>
                              )}
                              {ord.status === 'Diambil' && (
                                <button
                                  type="button"
                                  onClick={() => setMobileInspectingOrder(ord)}
                                  className="px-2.5 py-1 rounded-[6px] bg-[#143d33] text-white text-[11px] font-semibold hover:bg-[#0f3129] cursor-pointer transition-colors"
                                >
                                  Cek Kembali
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setActiveModule('orders')}
                                className="text-[11px] font-semibold text-[#143d33] hover:underline cursor-pointer"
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

                <div className="pt-3 border-t border-[#143d33]/10 text-[11px] text-[#78756e] flex items-center justify-between">
                  <span>Rekap dihitung otomatis dari Manajemen Pesanan &amp; Stok Gudang</span>
                  <span>Petugas shift: {currentUser?.name || 'Budi Santoso'}</span>
                </div>
              </section>

              {/* Kolom Kanan (Metrik Ringkasan Harian Live) */}
              <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[16px] p-6 pb-20 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2.5 border-b border-[#143d33]/10">
                    <h2 className="font-display text-[16px] font-semibold text-[#171717] tracking-[-0.015em]">
                      Metrik Ringkasan Harian
                    </h2>
                    <p className="text-[11px] text-[#78756e]">Statistik operasional real-time</p>
                  </div>

                  {/* 3 Kartu Statistik Ringkasan Live */}
                  <div className="space-y-3">
                    <div className="p-4 rounded-[14px] glass-card">
                      <div className="text-[11px] font-semibold text-[#78756e]">
                        Pesanan Perlu Disiapkan / Ambil
                      </div>
                      <div className="font-display text-[26px] font-semibold text-[#171717] mt-1 tabular-nums">
                        {dailyRecap.totalPreparedOrders}{' '}
                        <span className="text-[12px] font-normal text-[#78756e]">Pesanan</span>
                      </div>
                      <div className="text-[11px] text-[#525866] mt-0.5 tabular-nums">
                        {dailyRecap.ambil.length} jadwal ambil &bull; {dailyRecap.terlambat.length} terlambat
                      </div>
                    </div>

                    <div className="p-4 rounded-[14px] glass-emerald-tint">
                      <div className="text-[11px] font-semibold text-[#143d33]">
                        Total Unit di Luar (Diambil)
                      </div>
                      <div className="font-display text-[26px] font-semibold text-[#143d33] mt-1 tabular-nums">
                        {dailyRecap.totalUnitsOut}{' '}
                        <span className="text-[12px] font-normal text-[#3d8967]">Unit Alat</span>
                      </div>
                      <div className="text-[11px] text-[#143d33] mt-0.5 tabular-nums">
                        {dailyRecap.kembali.length} transaksi aktif kembali &ge; {selectedRecapDate}
                      </div>
                    </div>

                    <div className="p-4 rounded-[14px] glass-amber-tint">
                      <div className="text-[11px] font-semibold text-[#b48a38]">
                        Unit Perlu Cuci / Servis
                      </div>
                      <div className="font-display text-[26px] font-semibold text-[#b48a38] mt-1 tabular-nums">
                        {dailyRecap.totalMaintenanceUnits}{' '}
                        <span className="text-[12px] font-normal">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#b48a38] mt-0.5 tabular-nums">
                        {dailyRecap.dirtyWashingUnits} Kotor/Dicuci + {dailyRecap.damagedRepairUnits} Rusak/Servis
                      </div>
                    </div>
                  </div>

                  {/* Checklist Instruksi Pegawai */}
                  <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#ece9e2] text-[12px] space-y-2">
                    <div className="font-semibold text-[#171717]">Instruksi Tim Gudang:</div>
                    <ul className="space-y-1.5 text-[11px] text-[#525866] list-disc list-inside leading-[1.5]">
                      <li>Pastikan semua flysheet tenda diangin-anginkan sebelum dilipat.</li>
                      <li>Tes nyala kompor dan kelengkapan seal karet tabung gas.</li>
                      <li>Periksa kartu identitas asli pelanggan sebelum serah terima.</li>
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#ece9e2]">
                  <button
                    onClick={() => setActiveModule('orders')}
                    className="w-full min-h-[42px] px-4 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Buka Antrean Pesanan</span>
                  </button>
                </div>
              </aside>
            </>
          )}

          {/* =================================================================== */}
          {/* CASE 3: MODUL C (OVERVIEW STOK & BUSINESS INSIGHT DS - DINAMIS)     */}
          {/* =================================================================== */}
          {activeModule === 'module-c' && (
            <>
              {/* Kolom Tengah (Master Data Produk & Insight Data Science) */}
              <section className="flex-1 glass-panel rounded-[16px] p-6 overflow-y-auto flex flex-col justify-between">
                <div className="space-y-5">
                  {/* Top Bar Modul C */}
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#143d33]/10">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold text-[#171717] tracking-[-0.02em]">
                        Overview Stok &amp; Business Insight
                      </h1>
                      <p className="text-[12px] text-[#78756e] mt-0.5">
                        Master data produk real-time per kondisi dan ringkasan pendapatan serta forecasting sewa.
                      </p>
                    </div>

                    <div className="text-[11px] text-[#78756e] font-medium px-3 py-1 rounded-[8px] glass-card">
                      Inventory Analytics
                    </div>
                  </div>

                  {/* 3 Metric Cards Ringkasan Stok Real-time (Live dari detailedStocks) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-[16px] glass-card">
                      <div className="text-[11px] font-semibold text-[#78756e]">
                        Total Aset Keseluruhan
                      </div>
                      <div className="font-display text-[26px] font-semibold text-[#171717] mt-1 tabular-nums">
                        {overview.totalAsset}{' '}
                        <span className="text-[12px] font-normal text-[#78756e]">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#525866] mt-0.5 tabular-nums">
                        {detailedStocks.length} Produk Aktif &bull; {overview.totalDiscarded} Afkir
                      </div>
                    </div>

                    <div className="p-4 rounded-[16px] glass-emerald-tint">
                      <div className="text-[11px] font-semibold text-[#143d33]">
                        Ready Siap Disewa
                      </div>
                      <div className="font-display text-[26px] font-semibold text-[#143d33] mt-1 tabular-nums">
                        {overview.totalReady}{' '}
                        <span className="text-[12px] font-normal text-[#3d8967]">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#143d33] mt-0.5 tabular-nums">
                        Tingkat ketersediaan {overview.availabilityRate}% &bull; {overview.totalPrepared} Disiapkan
                      </div>
                    </div>

                    <div className="p-4 rounded-[16px] glass-amber-tint">
                      <div className="text-[11px] font-semibold text-[#b48a38]">
                        Sedang Disewa (Diambil)
                      </div>
                      <div className="font-display text-[26px] font-semibold text-[#b48a38] mt-1 tabular-nums">
                        {overview.totalInUse}{' '}
                        <span className="text-[12px] font-normal">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#b48a38] mt-0.5 tabular-nums">
                        {overview.totalMaintenance} Unit dalam Kotor/Cuci/Rusak/Servis
                      </div>
                    </div>
                  </div>

                  {/* Business Insight: Pendapatan, Pengeluaran & Demand Forecasting (Diagram Page 3 & 5) */}
                  <div className="p-4 rounded-[18px] glass-card space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-[#143d33]" />
                          <h2 className="font-display text-[15px] font-semibold text-[#171717]">
                            Business Insight: Forecasting Sewa, Pendapatan &amp; Pengeluaran
                          </h2>
                        </div>
                        <p className="text-[11px] text-[#78756e] mt-0.5">
                          Ringkasan pendapatan pesanan aktif dan proyeksi lonjakan sewa akhir pekan.
                        </p>
                      </div>

                      <span className="text-[11px] font-semibold px-3 py-1 rounded-full glass-emerald-tint text-[#143d33]">
                        Analitik Data Science
                      </span>
                    </div>

                    {/* Pendapatan vs Pengeluaran (Diagram Hal. 3 & 5: sumber data pengeluaran belum ada) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-[14px] bg-white/75 border border-white/90">
                        <div className="text-[11px] font-semibold text-[#78756e]">
                          Pendapatan Sewa ({overview.activeOrderCount} Pesanan Aktif)
                        </div>
                        <div className="font-display text-[20px] font-semibold text-[#143d33] mt-0.5 tabular-nums">
                          {formatRupiah(overview.totalActiveRevenue)}
                        </div>
                        <div className="text-[11px] text-[#525866] mt-0.5 tabular-nums">
                          Lunas tercatat kasir: <strong>{formatRupiah(overview.recordedRevenue)}</strong>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-[14px] bg-white/55 border border-dashed border-[#143d33]/20">
                        <div className="text-[11px] font-semibold text-[#78756e]">
                          Pengeluaran Operasional
                        </div>
                        <div className="text-[14px] font-semibold text-[#b48a38] mt-1">
                          Belum Tersedia
                        </div>
                        <div className="text-[11px] text-[#78756e] mt-0.5">
                          {overview.expenseNote} (menunggu integrasi modul biaya / DS)
                        </div>
                      </div>
                    </div>

                    {/* Distribusi Kondisi Aset Gudang (Live dari detailedStocks) */}
                    <div className="pt-2 space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#525252]">Komposisi kondisi seluruh unit gudang</span>
                        <span className="font-mono text-[11px] font-medium text-[#143d33] tabular-nums">
                          {overview.availabilityRate}% siap sewa ({overview.totalReady}/{overview.totalAsset} unit)
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-[#f0f0ec] overflow-hidden flex">
                        <div
                          className="bg-[#143d33] h-full"
                          style={{ width: `${Math.round((overview.totalReady / Math.max(1, overview.totalAsset)) * 100)}%` }}
                        />
                        <div
                          className="bg-[#a16207] h-full"
                          style={{ width: `${Math.round(((overview.totalPrepared + overview.totalInUse) / Math.max(1, overview.totalAsset)) * 100)}%` }}
                        />
                        <div
                          className="bg-[#b91c1c] h-full"
                          style={{ width: `${Math.round((overview.totalMaintenance / Math.max(1, overview.totalAsset)) * 100)}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-[#525252] tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-[8px] bg-[#143d33] shrink-0" />
                          <span>Siap sewa: <strong className="text-[#171717]">{overview.totalReady} unit</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#a16207] shrink-0" />
                          <span>Disiapkan / disewa: <strong className="text-[#171717]">{overview.totalPrepared + overview.totalInUse} unit</strong></span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-[#b91c1c] shrink-0" />
                          <span>Cuci / servis: <strong className="text-[#171717]">{overview.totalMaintenance} unit</strong></span>
                        </div>
                      </div>
                    </div>

                    {/* Top 5 Produk Paling Sering Disewa (Parity dengan Mobile Beranda) */}
                    {topRentedItems.length > 0 && (
                      <div className="pt-3 border-t border-[#143d33]/10 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#525252]">Top 5 peralatan paling diminati</span>
                          <span className="text-[11px] text-[#78756e]">Berdasarkan frekuensi sewa</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                          {topRentedItems.map((item, idx) => {
                            const maxRent = Math.max(1, topRentedItems[0]?.totalRentedCount || 1);
                            const pct = Math.max(18, Math.round(((item.totalRentedCount || 0) / maxRent) * 100));
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedStockItemId(item.id)}
                                className="p-2.5 rounded-[10px] bg-white/70 hover:bg-white border border-white/85 text-left space-y-1.5 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between text-[10px] text-[#78756e] tabular-nums">
                                  <span>#{idx + 1}</span>
                                  <span className="font-semibold text-[#143d33]">{item.totalRentedCount || 0}x</span>
                                </div>
                                <div className="text-[11px] font-semibold text-[#171717] line-clamp-1">
                                  {item.name}
                                </div>
                                <div className="h-1.5 w-full rounded-full bg-[#f0f0ec] overflow-hidden">
                                  <div
                                    className={idx === 0 ? 'bg-[#143d33] h-full rounded-full' : 'bg-[#78756e]/55 h-full rounded-full'}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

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
                              <TableCell className="text-center font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                                {item.stockDirty + item.stockWashing}
                              </TableCell>
                              <TableCell className="text-center font-semibold text-destructive tabular-nums">
                                {item.stockDamaged + item.stockRepairing}
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="text-xs text-primary font-semibold hover:underline">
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

                <div className="pt-3 border-t border-[#143d33]/10 text-[11px] text-[#78756e]">
                  Data master stok terhubung langsung ke Katalog Pelanggan, Manajemen Pesanan, &amp; Inventaris.
                </div>
              </section>

              {/* Kolom Kanan (Kondisi Barang per Item & Alur Perpindahan Kondisi) */}
              {selectedStockItem && (
                <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[16px] p-6 pb-20 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-4">
                    <div className="pb-2.5 border-b border-[#143d33]/10">
                      <h2 className="font-display text-[16px] font-semibold text-[#171717] tracking-[-0.015em]">
                        Kondisi Barang &amp; Total Aset
                      </h2>
                      <p className="text-[11px] text-[#78756e]">
                        Alur cuci, perbaikan, afkir, dan tambah/kurangi total aset
                      </p>
                    </div>

                    {/* Selected Item Card */}
                    <div className="p-3.5 rounded-[14px] glass-card flex items-center gap-3">
                      <img
                        src={selectedStockItem.imageUrl || '/assets/products/tenda_catalog.jpg'}
                        alt={selectedStockItem.name}
                        className="w-16 h-16 rounded-[10px] object-cover bg-[#f4f4f1] border border-[#ece9e2] shrink-0"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = '/assets/products/tenda_catalog.jpg';
                        }}
                      />
                      <div className="space-y-0.5 min-w-0">
                        <div className="text-[14px] font-semibold text-[#171717] leading-snug line-clamp-2">
                          {selectedStockItem.name}
                        </div>
                        <div className="text-[11px] text-[#78756e] truncate">
                          {selectedStockItem.brand} &bull; {selectedStockItem.category}
                        </div>
                        <div className="text-[12px] font-semibold text-[#143d33] pt-0.5 tabular-nums">
                          {formatRupiah(selectedStockItem.rentalPricePerDay)}/hari
                          {selectedStockItem.price3Day ? ` · Paket 3hr ${formatRupiah(selectedStockItem.price3Day)}` : ''}
                        </div>
                      </div>
                    </div>

                    {/* Metrik 8 Kondisi Alat + Update Total Aset */}
                    <div className="p-3.5 rounded-[14px] glass-card space-y-2.5">
                      <div className="flex items-center justify-between text-[12px] font-semibold text-[#171717]">
                        <span>Metrik Kondisi Alat:</span>
                        <span className="text-[#143d33] tabular-nums">
                          Total Aset: {selectedStockItem.totalStock} Unit
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
                        <div className="p-1.5 rounded-[10px] glass-emerald-tint text-[#143d33] font-semibold">
                          Ready: {selectedStockItem.stockReady}
                        </div>
                        <div className="p-1.5 rounded-[10px] bg-white/75 text-[#171717] font-semibold border border-white/85">
                          Siap: {selectedStockItem.stockPrepared}
                        </div>
                        <div className="p-1.5 rounded-[10px] bg-white/75 text-[#3d8967] font-semibold border border-white/85">
                          Ambil: {selectedStockItem.stockInUse}
                        </div>
                        <div className="p-1.5 rounded-[10px] glass-amber-tint text-[#b48a38] font-semibold">
                          Kotor: {selectedStockItem.stockDirty}
                        </div>
                        <div className="p-1.5 rounded-[10px] bg-white/75 text-[#525866] font-semibold border border-white/85">
                          Cuci: {selectedStockItem.stockWashing}
                        </div>
                        <div className="p-1.5 rounded-[10px] glass-crimson-tint text-[#b44646] font-semibold">
                          Rusak: {selectedStockItem.stockDamaged}
                        </div>
                        <div className="p-1.5 rounded-[10px] glass-amber-tint text-[#b48a38] font-semibold">
                          Servis: {selectedStockItem.stockRepairing}
                        </div>
                        <div className="p-1.5 rounded-[10px] bg-[#f4f5f6]/75 text-[#78756e] font-semibold border border-white/80">
                          Afkir: {selectedStockItem.stockDiscarded || 0}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#ece9e2] flex items-center justify-between">
                        <span className="text-[11px] font-medium text-[#525866]">
                          Tambah / Kurangi Total Aset
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustTotalAsset(selectedStockItem.id, -1)}
                            disabled={selectedStockItem.stockReady === 0}
                            className="px-3 py-1 rounded-full border border-[#ece9e2] bg-white hover:bg-[#fdf2f2] hover:text-[#b44646] text-xs font-semibold disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            -1 Unit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustTotalAsset(selectedStockItem.id, 1)}
                            className="px-3 py-1 rounded-full border border-[#cde0d6] bg-[#e9f2ed] hover:brightness-95 text-[#143d33] text-xs font-semibold cursor-pointer transition-colors"
                          >
                            +1 Unit
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Panel Kontrol Perpindahan Kondisi oleh Pegawai */}
                    <div className="space-y-2.5">
                      <div className="text-[12px] font-semibold text-[#171717] flex items-center justify-between">
                        <span>Alur Penanganan Cuci &amp; Servis:</span>
                        <span className="text-[11px] text-[#78756e] font-medium">Gudang</span>
                      </div>

                      {/* Alur 1: Cuci */}
                      <div className="p-3 rounded-[14px] glass-amber-tint space-y-2">
                        <div className="text-[11px] font-semibold text-[#b48a38] flex items-center gap-1.5">
                          <RotateCw className="w-3.5 h-3.5 text-[#b48a38]" />
                          <span>Alur Cuci: Kotor &rarr; Dicuci &rarr; Ready</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleStockFlowTransition('kotorToCuci')}
                            disabled={selectedStockItem.stockDirty === 0}
                            className="py-1.5 px-2.5 bg-white/80 hover:bg-white text-[#b48a38] border border-[#eadcb7] text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Kotor &rarr; Dicuci
                          </button>
                          <button
                            onClick={() => handleStockFlowTransition('cuciToReady')}
                            disabled={selectedStockItem.stockWashing === 0}
                            className="py-1.5 px-2.5 bg-[#143d33] hover:bg-[#0f3129] text-white text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Dicuci &rarr; Ready
                          </button>
                        </div>
                      </div>

                      {/* Alur 2: Servis */}
                      <div className="p-3 rounded-[14px] glass-crimson-tint space-y-2">
                        <div className="text-[11px] font-semibold text-[#b44646] flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5 text-[#b44646]" />
                          <span>Alur Perbaikan: Rusak &rarr; Diperbaiki &rarr; Ready</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleStockFlowTransition('rusakToPerbaiki')}
                            disabled={selectedStockItem.stockDamaged === 0}
                            className="py-1.5 px-2.5 bg-white/80 hover:bg-white text-[#b44646] border border-[#f2cfcf] text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Rusak &rarr; Diperbaiki
                          </button>
                          <button
                            onClick={() => handleStockFlowTransition('perbaikiToReady')}
                            disabled={selectedStockItem.stockRepairing === 0}
                            className="py-1.5 px-2.5 bg-[#143d33] hover:bg-[#0f3129] text-white text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Diperbaiki &rarr; Ready
                          </button>
                        </div>
                      </div>

                      {/* Alur 3: Afkir */}
                      <div className="p-3 rounded-[14px] glass-card space-y-2">
                        <div className="text-[11px] font-semibold text-[#525866] flex items-center gap-1.5">
                          <Trash2 className="w-3.5 h-3.5 text-[#78756e]" />
                          <span>Alur Afkir (Total Aset Berkurang)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled
                            title="Menunggu endpoint afkir backend"
                            className="py-1.5 px-2.5 bg-white/80 text-[#525866] border border-white/90 text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-not-allowed"
                          >
                            Afkir Kotor
                          </button>
                          <button
                            type="button"
                            disabled
                            title="Menunggu endpoint afkir backend"
                            className="py-1.5 px-2.5 bg-white/80 text-[#525866] border border-white/90 text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-not-allowed"
                          >
                            Afkir Rusak
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#143d33]/10">
                    <button
                      onClick={() => showToast('success', `Status kondisi ${selectedStockItem.name} tersinkronisasi di seluruh modul.`)}
                      className="w-full min-h-[42px] px-4 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4 text-white" />
                      <span>Sinkronkan Status Aset</span>
                    </button>
                  </div>
                </aside>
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35"
        >
          <div className="glass-modal rounded-[16px] max-w-md w-full p-6 space-y-3 max-h-[85vh] overflow-y-auto">
            <h3 id="manual-add-title" className="font-display text-[17px] font-semibold text-[#171717]">
              Pilih Peralatan dari Stok Gudang
            </h3>
            <p className="text-[12px] text-[#78756e]">
              Pilih peralatan outdoor dan varian (jika ada) berdasarkan stok Ready saat ini:
            </p>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#78756e] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={manualAddSearchQuery}
                onChange={(e) => setManualAddSearchQuery(e.target.value)}
                placeholder="Cari nama alat, kategori, atau merek..."
                aria-label="Cari alat di modal pilih peralatan"
                className="w-full pl-9 pr-3 py-2 rounded-[10px] glass-input text-[12px] text-[#171717] placeholder-[#78756e] focus:outline-none focus:border-[#143d33]"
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
                        <div className="font-semibold text-xs text-[#171717]">{stockItem.name}</div>
                        <div className="text-[11px] text-[#78756e] tabular-nums">
                          {formatRupiah(stockItem.rentalPricePerDay)}/hari &bull; Ready:{' '}
                          <strong className={stockItem.stockReady > 0 ? 'text-[#143d33]' : 'text-[#b44646]'}>
                            {stockItem.stockReady} unit
                          </strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={stockItem.stockReady === 0}
                        onClick={() => handleAddManualItem(stockItem, activeVar)}
                        className="px-3.5 py-1.5 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] disabled:bg-[#ece9e2] disabled:text-[#a0a5ac] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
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
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border cursor-pointer ${
                              activeVar === v
                                ? 'bg-[#e9f2ed] text-[#143d33] border-[#143d33]'
                                : 'bg-white/70 text-[#525866] border-white/85'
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
                className="px-4 py-2 text-[12px] font-semibold text-[#171717] glass-card hover:bg-white/85 rounded-full cursor-pointer"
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
    </>
  );
};
