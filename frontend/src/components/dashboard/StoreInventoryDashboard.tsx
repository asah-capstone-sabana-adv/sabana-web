import React, { useState, useMemo } from 'react';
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
  Sparkles,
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
} from 'lucide-react';
import { SabanaLogo } from '../SabanaLogo';
import headlampImg from '../../assets/images/headlamp_outdoor_1794581515693.jpg';
import trekkingPoleImg from '../../assets/images/trekking_pole_1794581515836.jpg';
import kacamataImg from '../../assets/images/kacamata_gunung_1794581517411.jpg';
import nestingImg from '../../assets/images/nesting_cookset_1794581516879.jpg';
import jaketImg from '../../assets/images/jaket_gunung_1794581517853.jpg';
import matrasImg from '../../assets/images/matras_camping_1794582035946.jpg';
import { FilterPanel } from './FilterPanel';
import { InventoryGrid } from './InventoryGrid';
import { DetailDrawer } from './DetailDrawer';
import { AddItemModal } from './AddItemModal';
import { CustomerCatalogModal } from '../catalog/CustomerCatalogModal';
import { OrderManagementModule } from './OrderManagementModule';
import { ReturnConditionModal } from './ReturnConditionModal';
import { MobileAppView } from '../mobile/MobileAppView';
import type { MobileWalkInPayload } from '../mobile/MobileQuickOrderSheet';
import { QuickOrderWidget } from './QuickOrderWidget';
import {
  type DetailedStockItem,
  type OrderRecord,
  type OrderStatus,
  type OrderItem,
  type ReturnConditionBreakdown,
  createWalkInDirectOrder,
  transitionEquipmentCondition,
  executeOrderTransition,
  adjustTotalStockAsset,
  toOutdoorEquipmentList,
  computeDailyRecap,
  computeInventoryOverview,
} from '../../utils/systemDiagramLogic';
import {
  type OutdoorEquipment,
  type InventoryFilterState,
  filterEquipmentList,
} from '../../utils/inventoryLogic';
import {
  calculateRentalDays,
  calculateRentalCosts,
  parseWhatsAppChatAI,
  type RentItem,
  type BookingDraft,
} from '../../utils/dashboardLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface StoreInventoryDashboardProps {
  onSwitchToLogin?: () => void;
  currentUser?: { email: string; name: string; role: string } | null;
  onLogin?: (user: { email: string; name: string; role: string }) => void;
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

// Initial Detailed Stocks — Single Source of Truth (Page 3 & 5: Ready + Prepared + InUse + Dirty + Washing + Damaged + Repairing = Total)
const INITIAL_DETAILED_STOCKS: DetailedStockItem[] = [
  {
    id: 'eq-1',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda Domes',
    brand: 'Consina',
    rentalPricePerDay: 45000,
    totalStock: 10,
    stockReady: 7,
    stockPrepared: 1,
    stockInUse: 1,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Hijau Forest - 4P', 'Oranye Ekspedisi - 4P'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 340,
    specifications: {
      capacity: '4 Orang',
      weight: '3.4 kg',
      material: '190T Polyester PU 3000mm',
      waterproof: '3000 mm Flysheet',
    },
    description: 'Tenda dome ekspedisi dengan double layer dan vestibule luas untuk menyimpan ransel atau memasak saat hujan badai.',
    imageUrl: '/assets/products/tenda_catalog.jpg',
  },
  {
    id: 'eq-2',
    name: 'Carrier Deuter Aircontact 60+10L',
    category: 'Carrier & Tas',
    brand: 'Deuter',
    rentalPricePerDay: 50000,
    totalStock: 8,
    stockReady: 4,
    stockPrepared: 0,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 1,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['60+10L - Navy', '60+10L - Hitam'],
    badge: 'Diskon',
    rating: 4.9,
    totalRentedCount: 420,
    specifications: {
      capacity: '60 + 10 Liter',
      weight: '2.1 kg',
      material: 'High-Tenacity Polytex 600D',
    },
    description: 'Ransel carrier ergonomis dengan sistem sirkulasi udara Aircontact untuk kenyamanan punggung saat mendaki jalur terjal.',
    imageUrl: '/assets/products/carrier_catalog.jpg',
  },
  {
    id: 'eq-3',
    name: 'Kompor Ultralight Windproof',
    category: 'Alat Masak & Kompor',
    brand: 'Naturehike',
    rentalPricePerDay: 15000,
    totalStock: 15,
    stockReady: 11,
    stockPrepared: 1,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    badge: 'Populer',
    rating: 4.7,
    totalRentedCount: 280,
    specifications: {
      weight: '280 gram',
      material: 'Stainless Steel & Copper Alloy',
    },
    description: 'Kompor gas mini lipat dengan windshield lotus tahan terpaan angin gunung. Efisien dan hemat bahan bakar tabung kaleng.',
    imageUrl: '/assets/products/kompor_catalog.jpg',
  },
  {
    id: 'eq-4',
    name: 'Sleeping Bag Dacron Polar Bulu',
    category: 'Sleeping Bag & Matras',
    brand: 'Eiger',
    rentalPricePerDay: 20000,
    totalStock: 20,
    stockReady: 14,
    stockPrepared: 1,
    stockInUse: 3,
    stockDirty: 1,
    stockWashing: 1,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Size M - Hijau', 'Size L - Abu-abu'],
    badge: 'Ready',
    rating: 4.8,
    totalRentedCount: 510,
    specifications: {
      weight: '950 gram',
      material: 'Outer Ripstop, Inner Polar Fleece',
    },
    description: 'Kantong tidur hangat dengan lapisan polar fleece halus yang menjaga suhu tubuh tetap nyaman pada suhu 5-15 derajat Celcius.',
    imageUrl: '/assets/products/sleeping_bag_catalog.jpg',
  },
  {
    id: 'eq-5',
    name: 'Matras Camping Alumunium Foil & Foam',
    category: 'Sleeping Bag & Matras',
    brand: 'Naturehike',
    rentalPricePerDay: 10000,
    totalStock: 25,
    stockReady: 18,
    stockPrepared: 0,
    stockInUse: 5,
    stockDirty: 2,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['180x60cm', '200x100cm'],
    badge: 'Ready',
    rating: 4.6,
    totalRentedCount: 390,
    specifications: {
      weight: '350 gram',
      material: 'IXPE Foam + Thermal Reflector Foil',
    },
    description: 'Matras gulung isolasi termal anti dingin tanah gunung. Ringan, tahan air, dan mudah dikaitkan di bagian bawah carrier.',
    imageUrl: matrasImg,
  },
  {
    id: 'eq-6',
    name: 'Lampu Tenda Camping Retro LED',
    category: 'Penerangan / Lighting',
    brand: 'Naturehike',
    rentalPricePerDay: 18000,
    totalStock: 12,
    stockReady: 9,
    stockPrepared: 0,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Olive Green', 'Warm Bronze'],
    badge: 'Favorit',
    rating: 4.8,
    totalRentedCount: 230,
    specifications: {
      weight: '260 gram',
      material: 'ABS Plastic & Iron Cage',
    },
    description: 'Lentera gantung retro vintage dengan baterai rechargeable Type-C, pencahayaan warm white 360 derajat yang estetik.',
    imageUrl: '/assets/products/lampu.jpg',
  },
  {
    id: 'eq-7',
    name: 'Headlamp LED Waterproof 400 Lumens',
    category: 'Penerangan / Lighting',
    brand: 'Naturehike',
    rentalPricePerDay: 15000,
    totalStock: 16,
    stockReady: 13,
    stockPrepared: 1,
    stockInUse: 2,
    stockDirty: 0,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Hitam - 400 Lumens', 'Olive - 400 Lumens'],
    badge: 'Populer',
    rating: 4.9,
    totalRentedCount: 315,
    specifications: {
      weight: '75 gram',
      material: 'ABS Polycarbonate IPX6 + Elastic Strap',
    },
    description: 'Senter kepala tahan air IPX6 dengan 4 mode cahaya (High, Medium, Strobe, Red Light) dan baterai rechargeable Type-C.',
    imageUrl: headlampImg,
  },
  {
    id: 'eq-8',
    name: 'Trekking Pole Carbon Ultralight (Sepasang)',
    category: 'Aksesoris Pendakian',
    brand: 'Eiger',
    rentalPricePerDay: 20000,
    totalStock: 14,
    stockReady: 11,
    stockPrepared: 0,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['110-135cm - Hitam', '110-135cm - Olive'],
    badge: 'Favorit',
    rating: 4.8,
    totalRentedCount: 270,
    specifications: {
      weight: '420 gram / pasang',
      material: 'Carbon Alloy 7075 + Cork EVA Grip',
    },
    description: 'Sepasang tongkat gunung lipat teleskopik quick-lock yang meringankan beban lutut saat jalur tanjakan dan turunan curam.',
    imageUrl: trekkingPoleImg,
  },
  {
    id: 'eq-9',
    name: 'Kacamata Gunung UV400 Polarized',
    category: 'Aksesoris Pendakian',
    brand: 'Consina',
    rentalPricePerDay: 12000,
    totalStock: 12,
    stockReady: 10,
    stockPrepared: 0,
    stockInUse: 1,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Matte Olive - Smoke', 'Matte Black - Amber'],
    badge: 'Ready',
    rating: 4.7,
    totalRentedCount: 165,
    specifications: {
      weight: '38 gram',
      material: 'TR90 Frame + Polarized UV400 Side Shield',
    },
    description: 'Kacamata summit dengan pelindung angin samping yang melindungi mata dari silau matahari puncak, debu vulkanik, dan angin kencang.',
    imageUrl: kacamataImg,
  },
  {
    id: 'eq-10',
    name: 'Nesting Cooking Set Aluminum 3-in-1',
    category: 'Alat Masak & Kompor',
    brand: 'Consina',
    rentalPricePerDay: 20000,
    totalStock: 14,
    stockReady: 10,
    stockPrepared: 1,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Set 2-3 Orang', 'Set 4-5 Orang'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 345,
    specifications: {
      capacity: '2 - 4 Orang',
      weight: '620 gram',
      material: 'Hard-Anodized Aluminum Alloy',
    },
    description: 'Set alat masak nesting ringkas berisi panci utama, wajan penggorengan, dan tutup anti lengket dengan gagang lipat tahan panas.',
    imageUrl: nestingImg,
  },
  {
    id: 'eq-11',
    name: 'Jaket Gunung Waterproof Shell 3L',
    category: 'Aksesoris Pendakian',
    brand: 'Arei',
    rentalPricePerDay: 35000,
    totalStock: 10,
    stockReady: 7,
    stockPrepared: 0,
    stockInUse: 2,
    stockDirty: 0,
    stockWashing: 1,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: ['Size M - Olive', 'Size L - Olive', 'Size XL - Olive'],
    badge: 'Ready',
    rating: 4.9,
    totalRentedCount: 195,
    specifications: {
      weight: '520 gram',
      material: '3-Layer Taslan Ripstop Seam-Sealed',
      waterproof: '10000 mm',
    },
    description: 'Jaket outdoor windproof dan waterproof dengan jahitan full seam-seal untuk menghadapi hujan deras dan angin dingin di ketinggian.',
    imageUrl: jaketImg,
  },
];

// Initial Orders representing all 3 sources (Katalog, WhatsApp AI, Walk-in) per Diagram Page 3 & 4
const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'ord-101',
    receiptCode: 'SB-RES-2045',
    customerName: 'Anisa Larasati',
    customerPhone: '0813-9988-7711',
    customerOrigin: 'Sleman, DIY',
    pickupDate: '2026-11-15',
    returnDate: '2026-11-17',
    guaranteeType: 'KTP',
    items: [
      { id: 'i-1', equipmentId: 'eq-1', name: 'Tenda Borneo 4 Person', qty: 1, pricePerDay: 45000 },
      { id: 'i-2', equipmentId: 'eq-3', name: 'Kompor Ultralight Windproof', qty: 1, pricePerDay: 15000 },
    ],
    status: 'Diajukan',
    source: 'katalog',
    totalAmount: 120000,
    paymentRecorded: false,
    notes: 'Pengajuan via katalog pelanggan online. Menunggu review pegawai.',
    createdAt: '2026-11-12T08:30:00Z',
  },
  {
    id: 'ord-102',
    receiptCode: 'SB-RES-2041',
    customerName: 'Fajar Pratama',
    customerPhone: '0812-9876-5432',
    customerOrigin: 'Kota Yogyakarta',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [
      { id: 'i-3', equipmentId: 'eq-1', name: 'Tenda Borneo 4 Person', qty: 1, pricePerDay: 45000 },
      { id: 'i-4', equipmentId: 'eq-2', name: 'Carrier Deuter Aircontact 60+10L', qty: 2, pricePerDay: 50000 },
    ],
    status: 'Booking',
    source: 'whatsapp-ai',
    totalAmount: 290000,
    paymentRecorded: false,
    notes: 'Hasil konfirmasi draf ekstraksi chat WhatsApp. Ambil siang ini.',
    createdAt: '2026-11-12T09:15:00Z',
  },
  {
    id: 'ord-103',
    receiptCode: 'SB-RES-2038',
    customerName: 'Rangga Prawira',
    customerPhone: '0812-4455-6677',
    customerOrigin: 'Bantul',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'SIM',
    items: [
      { id: 'i-5', equipmentId: 'eq-4', name: 'Sleeping Bag Dacron Polar Bulu', qty: 1, pricePerDay: 20000 },
      { id: 'i-6', equipmentId: 'eq-3', name: 'Kompor Ultralight Windproof', qty: 1, pricePerDay: 15000 },
    ],
    status: 'Disiapkan',
    source: 'whatsapp-ai',
    totalAmount: 70000,
    paymentRecorded: false,
    notes: 'Barang sudah disisihkan di keranjang packing gudang.',
    createdAt: '2026-11-11T14:20:00Z',
  },
  {
    id: 'ord-104',
    receiptCode: 'SB-WKN-8012',
    customerName: 'Dimas Setiawan (Walk-in)',
    customerPhone: '0857-1234-5678',
    customerOrigin: 'Mlati, Sleman',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [
      { id: 'i-7', equipmentId: 'eq-2', name: 'Carrier Deuter Aircontact 60+10L', qty: 1, pricePerDay: 50000 },
      { id: 'i-8', equipmentId: 'eq-4', name: 'Sleeping Bag Dacron Polar Bulu', qty: 2, pricePerDay: 20000 },
    ],
    status: 'Diambil',
    source: 'walk-in',
    totalAmount: 180000,
    paymentRecorded: true,
    notes: 'Pelanggan walk-in datang langsung ke kasir toko. KTP asli ditahan.',
    createdAt: '2026-11-12T10:00:00Z',
  },
  {
    id: 'ord-105',
    receiptCode: 'SB-RES-2029',
    customerName: 'Bagus Mahardika',
    customerPhone: '0819-2233-8899',
    customerOrigin: 'Kulon Progo',
    pickupDate: '2026-11-09',
    returnDate: '2026-11-11',
    guaranteeType: 'KTP',
    items: [
      { id: 'i-9', equipmentId: 'eq-1', name: 'Tenda Borneo 4 Person', qty: 1, pricePerDay: 45000 },
    ],
    status: 'Dikembalikan',
    source: 'katalog',
    totalAmount: 90000,
    paymentRecorded: true,
    notes: 'Pengembalian selesai. Flysheet kotor perlu dicuci.',
    returnConditions: [
      { equipmentId: 'eq-1', name: 'Tenda Borneo 4 Person', totalQty: 1, goodQty: 0, dirtyQty: 1, damagedQty: 0 },
    ],
    createdAt: '2026-11-09T08:00:00Z',
  },
];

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

  // Mobile Return Inspection Modal State
  const [mobileInspectingOrder, setMobileInspectingOrder] = useState<OrderRecord | null>(null);

  // System Diagram Core States (Shared across orders, stock, recap, and overview)
  const [allOrders, setAllOrders] = useState<OrderRecord[]>(INITIAL_ORDERS);
  const [detailedStocks, setDetailedStocks] = useState<DetailedStockItem[]>(INITIAL_DETAILED_STOCKS);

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

  // =========================================================================
  // STATE: MANAJEMEN STOK ALAT & INVENTORY TOKO (SINGLE SOURCE OF TRUTH)
  // =========================================================================
  const equipmentList = useMemo(
    () => toOutdoorEquipmentList(detailedStocks),
    [detailedStocks]
  );
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string>(INITIAL_DETAILED_STOCKS[0].id);
  const selectedEquipment = useMemo(
    () => equipmentList.find((e) => e.id === selectedEquipmentId) || equipmentList[0] || null,
    [equipmentList, selectedEquipmentId]
  );
  const [selectedInventoryDate, setSelectedInventoryDate] = useState('10 Juli 2026');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [inventoryFilters, setInventoryFilters] = useState<InventoryFilterState>({
    categories: [],
    conditions: [],
    priceRange: [10000, 100000],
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
      priceRange: [10000, 100000],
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

  const applyUnifiedConditionUpdate = (
    targetId: string,
    action: UnifiedConditionAction
  ) => {
    const current = detailedStocks.find((s) => s.id === targetId);
    if (!current) return;

    let updated: DetailedStockItem = { ...current };
    if (action === 'markDirtyToWash') {
      if (updated.stockReady > 0) {
        updated.stockReady -= 1;
        updated.stockDirty += 1;
      } else {
        showToast('error', `Stok Ready ${updated.name} kosong.`);
        return;
      }
    } else if (action === 'markDamagedToRepair') {
      if (updated.stockReady > 0) {
        updated.stockReady -= 1;
        updated.stockDamaged += 1;
      } else if (updated.stockDirty > 0) {
        updated.stockDirty -= 1;
        updated.stockDamaged += 1;
      } else {
        showToast('error', `Tidak ada unit Ready/Kotor pada ${updated.name}.`);
        return;
      }
    } else if (action === 'markCleanToReady') {
      if (updated.stockWashing > 0) {
        updated = transitionEquipmentCondition(updated, 'cuciToReady');
      } else if (updated.stockRepairing > 0) {
        updated = transitionEquipmentCondition(updated, 'perbaikiToReady');
      } else if (updated.stockDirty > 0) {
        updated.stockDirty -= 1;
        updated.stockReady += 1;
      } else if (updated.stockDamaged > 0) {
        updated.stockDamaged -= 1;
        updated.stockReady += 1;
      } else {
        showToast('error', `Tidak ada unit perawatan pada ${updated.name}.`);
        return;
      }
    } else {
      updated = transitionEquipmentCondition(updated, action);
    }

    setDetailedStocks((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    showToast('success', `Status kondisi ${updated.name} diperbarui & tersinkron ke seluruh modul.`);
  };

  const handleUpdateCondition = (action: UnifiedConditionAction) => {
    if (!selectedEquipment) return;
    applyUnifiedConditionUpdate(selectedEquipment.id, action);
  };

  const handleAdjustTotalAsset = (targetId: string, delta: number) => {
    const target = detailedStocks.find((s) => s.id === targetId);
    if (!target) return;
    const res = adjustTotalStockAsset(target, delta);
    if (!res.success) {
      showToast('error', res.error || 'Gagal memperbarui total aset.');
      return;
    }
    setDetailedStocks((prev) => prev.map((s) => (s.id === targetId ? res.item : s)));
    showToast(
      'success',
      `Total aset ${res.item.name} diperbarui menjadi ${res.item.totalStock} unit.`
    );
  };

  const handleSaveInventoryChanges = () => {
    showToast('success', 'Perubahan stok tersinkronisasi di seluruh modul Sabana!');
  };

  const handleAddNewItem = (newItem: DetailedStockItem) => {
    setDetailedStocks((prev) => [newItem, ...prev]);
    setSelectedEquipmentId(newItem.id);
    setSelectedStockItemId(newItem.id);
    showToast('success', `Item "${newItem.name}" didaftarkan ke master stok, Katalog, & Walk-in.`);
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
  const [manualSelectedVariants, setManualSelectedVariants] = useState<Record<string, string>>({});

  // Pre-filled AI Draft state
  const [bookingDraft, setBookingDraft] = useState<BookingDraft>(() =>
    parseWhatsAppChatAI(SAMPLE_CHATS[0].text)
  );

  // Blank Form state for Walk-in manual input
  const [manualDraft, setManualDraft] = useState<BookingDraft>({
    customerName: '',
    customerPhone: '',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [],
    notes: '',
  });

  // Current active draft based on activeTab
  const currentDraft = activeTab === 'ai-extract' ? bookingDraft : manualDraft;

  const rentalDays = useMemo(() => {
    return calculateRentalDays(currentDraft.pickupDate, currentDraft.returnDate);
  }, [currentDraft.pickupDate, currentDraft.returnDate]);

  const costs = useMemo(() => {
    return calculateRentalCosts(currentDraft.items, rentalDays);
  }, [currentDraft.items, rentalDays]);

  const handleRunAiExtract = () => {
    if (!rawChatInput.trim()) {
      showToast('error', 'Masukkan atau tempel percakapan WhatsApp terlebih dahulu.');
      return;
    }

    setIsAiProcessing(true);
    showToast('loading', 'AI sedang menganalisis entitas pesan WhatsApp...');

    setTimeout(() => {
      setIsAiProcessing(false);
      const parsed = parseWhatsAppChatAI(rawChatInput);
      // Sync live stock availability into parsed draft
      const syncedItems = parsed.items.map((it) => {
        const realStock = detailedStocks.find((s) => s.id === it.equipmentId);
        return realStock
          ? {
              ...it,
              name: realStock.name,
              pricePerDay: realStock.rentalPricePerDay,
              availableStock: realStock.stockReady,
            }
          : it;
      });
      setBookingDraft({ ...parsed, items: syncedItems });
      setOriginalAiChatText(rawChatInput);
      setHasAiExtracted(true);
      showToast('success', 'Ekstraksi Chat WA berhasil! Periksa & koreksi draf sebelum disimpan.');
    }, 550);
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

  const resolveEquipmentId = (it: RentItem): string => {
    if (it.equipmentId && detailedStocks.some((s) => s.id === it.equipmentId)) {
      return it.equipmentId;
    }
    const matched = detailedStocks.find((s) =>
      s.name.toLowerCase().includes(it.name.toLowerCase().split(' ')[0])
    );
    return matched ? matched.id : detailedStocks[0]?.id || 'eq-1';
  };

  const handleSaveDraftBooking = () => {
    if (currentDraft.items.length === 0) {
      showToast('error', 'Pilih minimal 1 item alat rental terlebih dahulu.');
      return;
    }

    const name = currentDraft.customerName.trim() || (activeTab === 'manual-walkin' ? 'Pelanggan Walk-in' : 'Pelanggan WA');
    const orderItems: OrderItem[] = currentDraft.items.map((it) => ({
      id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      equipmentId: resolveEquipmentId(it),
      name: it.name,
      variant: it.variant,
      qty: it.qty,
      pricePerDay: it.pricePerDay,
    }));

    const receiptCode = `SB-RES-${Math.floor(1000 + Math.random() * 9000)}`;
    const savedOrder: OrderRecord = {
      id: `ord-${Date.now()}`,
      receiptCode,
      customerName: name,
      customerPhone: currentDraft.customerPhone.trim() || '0812-9876-5432',
      pickupDate: currentDraft.pickupDate,
      returnDate: currentDraft.returnDate,
      guaranteeType: currentDraft.guaranteeType,
      items: orderItems,
      status: 'Booking',
      source: activeTab === 'ai-extract' ? 'whatsapp-ai' : 'walk-in',
      totalAmount: costs.total,
      paymentRecorded: false,
      originalAiDraftText: activeTab === 'ai-extract' ? originalAiChatText : undefined,
      notes: currentDraft.notes || 'Draf tersimpan dari input kasir/AI.',
      createdAt: new Date().toISOString(),
    };

    setAllOrders((prev) => [savedOrder, ...prev]);
    if (activeTab === 'manual-walkin') {
      setManualDraft({
        customerName: '',
        customerPhone: '',
        pickupDate: '2026-11-12',
        returnDate: '2026-11-14',
        guaranteeType: 'KTP',
        items: [],
        notes: '',
      });
    }
    setIsQuickOrderWidgetOpen(false);
    showToast(
      'success',
      `Pesanan #${receiptCode} atas nama ${name} disimpan sebagai 'Booking' (Stok aman).`
    );
  };

  const handleConfirmDirect = () => {
    if (activeTab === 'manual-walkin' && !manualDraft.customerName.trim()) {
      showToast('error', 'Masukkan nama pelanggan walk-in terlebih dahulu.');
      return;
    }
    if (currentDraft.items.length === 0) {
      showToast('error', 'Pilih minimal 1 item alat rental.');
      return;
    }

    const orderItems: OrderItem[] = currentDraft.items.map((it) => ({
      id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      equipmentId: resolveEquipmentId(it),
      name: it.name,
      variant: it.variant,
      qty: it.qty,
      pricePerDay: it.pricePerDay,
    }));

    const result = createWalkInDirectOrder(
      {
        customerName: currentDraft.customerName.trim() || 'Pelanggan Walk-in',
        customerPhone: currentDraft.customerPhone.trim() || '0812-9876-5432',
        pickupDate: currentDraft.pickupDate,
        returnDate: currentDraft.returnDate,
        guaranteeType: currentDraft.guaranteeType,
        items: orderItems,
        totalAmount: costs.total,
        notes: currentDraft.notes || 'Transaksi walk-in langsung di kasir toko.',
      },
      detailedStocks
    );

    if (!result.success || !result.order) {
      showToast('error', result.error || 'Gagal memproses Walk-in langsung.');
      return;
    }

    setAllOrders((prev) => [result.order!, ...prev]);
    setDetailedStocks(result.stockItems);
    if (activeTab === 'manual-walkin') {
      setManualDraft({
        customerName: '',
        customerPhone: '',
        pickupDate: '2026-11-12',
        returnDate: '2026-11-14',
        guaranteeType: 'KTP',
        items: [],
        notes: '',
      });
    }
    setIsQuickOrderWidgetOpen(false);

    showToast(
      'success',
      `Transaksi Walk-in berhasil. Resi #${result.order.receiptCode} berstatus 'Diambil' (Stok Ready ➔ Diambil).`
    );
  };

  const handleResetActiveTabDraft = () => {
    if (activeTab === 'ai-extract') {
      setRawChatInput('');
      setHasAiExtracted(false);
      setBookingDraft({
        customerName: '',
        customerPhone: '',
        pickupDate: '2026-11-12',
        returnDate: '2026-11-14',
        guaranteeType: 'KTP',
        items: [],
        notes: '',
      });
      showToast('success', 'Draf Ekstraksi WA AI dikosongkan.');
    } else {
      setManualDraft({
        customerName: '',
        customerPhone: '',
        pickupDate: '2026-11-12',
        returnDate: '2026-11-14',
        guaranteeType: 'KTP',
        items: [],
        notes: '',
      });
      showToast('success', 'Form Kasir Walk-in direset.');
    }
  };

  // =========================================================================
  // STATE: MODUL B (Rekap Harian Operasional Toko - Dinamis dari Orders & Stok)
  // =========================================================================
  const [selectedRecapDate, setSelectedRecapDate] = useState('2026-11-12');
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');

  const dailyRecap = useMemo(
    () => computeDailyRecap(allOrders, detailedStocks, selectedRecapDate),
    [allOrders, detailedStocks, selectedRecapDate]
  );

  const filteredRecapList = dailyRecap[recapTab];

  // =========================================================================
  // STATE: MODUL C (Overview Stok & Business Insight - Dinamis dari detailedStocks)
  // =========================================================================
  const [selectedStockItemId, setSelectedStockItemId] = useState<string>(INITIAL_DETAILED_STOCKS[0].id);

  const selectedStockItem = useMemo(
    () => detailedStocks.find((s) => s.id === selectedStockItemId) || detailedStocks[0],
    [detailedStocks, selectedStockItemId]
  );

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

  // Mobile handlers sharing exact business logic from systemDiagramLogic
  const handleMobileUpdateOrderStatus = (orderId: string, targetStatus: OrderStatus) => {
    const order = allOrders.find((o) => o.id === orderId);
    if (!order) return;

    if (targetStatus === 'Dikembalikan') {
      setMobileInspectingOrder(order);
      return;
    }

    const result = executeOrderTransition(order, targetStatus, detailedStocks);
    if (!result.success) {
      showToast('error', result.error || 'Gagal mengubah status pesanan.');
      return;
    }

    setAllOrders((prev) => prev.map((o) => (o.id === result.order.id ? result.order : o)));
    setDetailedStocks(result.stockItems);
    showToast('success', `Status pesanan ${order.receiptCode} diperbarui menjadi ${targetStatus}.`);
  };

  const handleMobileConfirmReturnBreakdown = (
    orderId: string,
    breakdown: ReturnConditionBreakdown[]
  ) => {
    const targetOrder = allOrders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    const result = executeOrderTransition(
      targetOrder,
      'Dikembalikan',
      detailedStocks,
      breakdown
    );

    if (!result.success) {
      showToast('error', result.error || 'Gagal memproses pengembalian barang.');
      return;
    }

    setAllOrders((prev) => prev.map((o) => (o.id === result.order.id ? result.order : o)));
    setDetailedStocks(result.stockItems);
    showToast('success', `Pengembalian ${targetOrder.receiptCode} selesai! Stok diperbarui.`);
  };

  const handleMobileUpdateCondition = (
    item: OutdoorEquipment,
    action: UnifiedConditionAction
  ) => {
    applyUnifiedConditionUpdate(item.id, action);
  };

  const handleMobileConfirmDirectWalkIn = (payload: MobileWalkInPayload): boolean => {
    const result = createWalkInDirectOrder(payload, detailedStocks);
    if (!result.success || !result.order) {
      showToast('error', result.error || 'Gagal memproses transaksi Walk-in.');
      return false;
    }

    setAllOrders((prev) => [result.order!, ...prev]);
    setDetailedStocks(result.stockItems);
    showToast(
      'success',
      `Transaksi Walk-in #${result.order.receiptCode} atas nama ${result.order.customerName} berhasil (Stok Ready ➔ Diambil).`
    );
    return true;
  };

  return (
    <>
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
              `Pesanan #${newOrder.receiptCode} atas nama ${newOrder.customerName} disimpan sebagai Booking.`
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
      <div className="hidden md:flex h-screen w-full sabana-glass-bg flex-col overflow-hidden antialiased text-[#27272a] selection:bg-[#e9f2ed] selection:text-[#185c47]">
      
      {/* ===================================================================== */}
      {/* 1. HEADER ATAS (Design System Sabana Minimalist)                      */}
      {/* ===================================================================== */}
      <header className="h-[64px] glass-chrome border-b border-white/75 px-5 flex items-center justify-between z-30 shrink-0">
        <div className="flex items-center gap-4">
          <SabanaLogo
            showSubtitle={false}
            title={
              <>
                Sabana <span className="text-[#185c47]">Adventure</span>
              </>
            }
          />
          <div className="hidden lg:flex items-center gap-2 pl-4 border-l border-[#185c47]/12 text-[12px] text-[#8a9099]">
            <span className="text-[11px] font-medium text-[#8a9099]">Workspace</span>
            <span>/</span>
            <span className="font-semibold text-[#27272a]">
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
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full border backdrop-blur-xl text-[12px] font-semibold shadow-[0_10px_28px_rgba(24,92,71,0.16)] ${
              toast.type === 'loading'
                ? 'bg-[#27272a]/90 text-white border-white/15'
                : toast.type === 'success'
                ? 'bg-[#e9f2ed]/92 text-[#185c47] border-[#cde0d6]'
                : 'bg-[#fdf2f2]/92 text-[#b44646] border-[#f2cfcf]'
            }`}
          >
            {toast.type === 'loading' && <Loader2 className="w-3.5 h-3.5 animate-spin text-white" />}
            {toast.type === 'success' && <CheckCircle2 className="w-3.5 h-3.5 text-[#185c47]" />}
            {toast.type === 'error' && <XCircle className="w-3.5 h-3.5 text-[#b44646]" />}
            <span>{toast.message}</span>
          </div>
        )}

        <div className="flex items-center gap-2.5">
          {/* Button Buka Katalog Pelanggan & Cek Resi */}
          <button
            onClick={() => setIsCustomerCatalogOpen(true)}
            className="px-4 min-h-[38px] rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 text-[12px] font-semibold flex items-center gap-1.5 transition-colors shadow-[0_8px_18px_rgba(24,92,71,0.24)] cursor-pointer"
          >
            <ShoppingBag className="w-3.5 h-3.5 text-white" />
            <span className="hidden sm:inline">Katalog Pelanggan & Cek Resi</span>
            <span className="sm:hidden">Katalog</span>
          </button>

          {onSwitchToLogin && (
            <button
              onClick={onSwitchToLogin}
              className="px-4 min-h-[38px] rounded-full glass-card hover:bg-white/85 text-[12px] font-semibold text-[#27272a] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5 text-[#185c47]" />
              <span>Login Screen</span>
            </button>
          )}

          <div className="hidden sm:flex items-center pl-3 border-l border-[#185c47]/12">
            <span className="text-[12px] font-medium text-[#525866]">Gudang Siap Operasional</span>
          </div>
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
                  showToast('success', 'Beralih ke Modul Overview Stok & Business Insight.');
                }}
                aria-label="Overview & Insight Stok"
                title="Overview & Insight Stok"
                className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all group cursor-pointer ${
                  activeModule === 'module-c'
                    ? 'glass-emerald-tint text-[#185c47] font-semibold'
                    : 'text-[#8a9099] hover:text-[#27272a] hover:bg-white/65'
                }`}
              >
                <BarChart3 className={`w-[18px] h-[18px] ${activeModule === 'module-c' ? 'text-[#185c47] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#27272a]/90 backdrop-blur-md border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Overview & Insight Stok
                </span>
              </button>

              {/* 2. MODUL B: Rekap Harian Operasional Toko */}
              <button
                onClick={() => {
                  setActiveModule('module-b');
                  showToast('success', 'Beralih ke Modul Rekap Harian Operasional Toko.');
                }}
                aria-label="Rekap Harian Operasional Toko"
                title="Rekap Harian Operasional Toko"
                className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all group cursor-pointer ${
                  activeModule === 'module-b'
                    ? 'glass-emerald-tint text-[#185c47] font-semibold'
                    : 'text-[#8a9099] hover:text-[#27272a] hover:bg-white/65'
                }`}
              >
                <Calendar className={`w-[18px] h-[18px] ${activeModule === 'module-b' ? 'text-[#185c47] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#27272a]/90 backdrop-blur-md border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Rekap Harian Toko
                </span>
              </button>

              {/* 3. MODUL ORDERS: Manajemen Pesanan & Status */}
              <button
                onClick={() => {
                  setActiveModule('orders');
                  showToast('success', 'Beralih ke Manajemen Pesanan & Status Transaksi.');
                }}
                aria-label="Manajemen Pesanan & Status Transaksi"
                title="Manajemen Pesanan & Status Transaksi"
                className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all group cursor-pointer ${
                  activeModule === 'orders'
                    ? 'glass-emerald-tint text-[#185c47] font-semibold'
                    : 'text-[#8a9099] hover:text-[#27272a] hover:bg-white/65'
                }`}
              >
                <Package className={`w-[18px] h-[18px] ${activeModule === 'orders' ? 'text-[#185c47] stroke-[2.2]' : ''}`} />
                {allOrders.filter((o) => o.status === 'Diajukan').length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 px-1.5 py-0.5 text-[9px] font-bold bg-[#b48a38] text-white rounded-full tabular-nums leading-none">
                    {allOrders.filter((o) => o.status === 'Diajukan').length}
                  </span>
                )}
                <span className="absolute left-14 px-3 py-1.5 bg-[#27272a]/90 backdrop-blur-md border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Manajemen Pesanan
                </span>
              </button>

              {/* 4. MODUL A: Tambah Pesanan (Chat WA AI & Walk-in) */}
              <button
                onClick={() => {
                  setIsQuickOrderWidgetOpen(false);
                  setActiveModule('module-a');
                  showToast('success', 'Beralih ke Modul Tambah Pesanan (Chat WA AI & Walk-in).');
                }}
                aria-label="Tambah Pesanan"
                title="Tambah Pesanan"
                className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all group cursor-pointer ${
                  activeModule === 'module-a'
                    ? 'glass-emerald-tint text-[#185c47] font-semibold'
                    : 'text-[#8a9099] hover:text-[#27272a] hover:bg-white/65'
                }`}
              >
                <MessageSquarePlus className={`w-[18px] h-[18px] ${activeModule === 'module-a' ? 'text-[#185c47] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#27272a]/90 backdrop-blur-md border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
                  Tambah Pesanan
                </span>
              </button>

              {/* 5. MODUL INVENTORY: Manajemen Stok Alat */}
              <button
                onClick={() => {
                  setActiveModule('inventory');
                  showToast('success', 'Beralih ke Manajemen Stok Alat & Inventory Toko.');
                }}
                aria-label="Manajemen Stok Alat & Inventory Toko"
                title="Manajemen Stok Alat & Inventory Toko"
                className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-all group cursor-pointer ${
                  activeModule === 'inventory'
                    ? 'glass-emerald-tint text-[#185c47] font-semibold'
                    : 'text-[#8a9099] hover:text-[#27272a] hover:bg-white/65'
                }`}
              >
                <Layers className={`w-[18px] h-[18px] ${activeModule === 'inventory' ? 'text-[#185c47] stroke-[2.2]' : ''}`} />
                <span className="absolute left-14 px-3 py-1.5 bg-[#27272a]/90 backdrop-blur-md border border-white/15 text-white text-[11px] font-medium rounded-full whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50">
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
              className="w-9 h-9 rounded-full text-[#8a9099] hover:text-[#27272a] hover:bg-white/65 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Headphones className="w-4 h-4" />
            </button>
            <div className="pt-2 border-t border-[#185c47]/12 flex flex-col items-center">
              <div
                title="Admin Toko"
                className="w-8 h-8 rounded-full glass-emerald-tint text-[#185c47] font-bold text-[11px] flex items-center justify-center"
              >
                SA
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
              stockItems={detailedStocks}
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
              <section className="flex-1 glass-panel rounded-[22px] p-6 overflow-y-auto flex flex-col justify-between">
                <div className="space-y-4">
                  
                  {/* Top Bar Modul A */}
                  <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3.5 border-b border-[#185c47]/10">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold text-[#27272a] tracking-[-0.02em]">
                        Tambah Pesanan — Chat WA AI &amp; Walk-in
                      </h1>
                      <p className="text-[12px] text-[#8a9099] mt-0.5">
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
                            className="px-3 py-1.5 text-[11px] rounded-full glass-card hover:bg-[#e9f2ed]/85 hover:text-[#185c47] text-[#525866] font-medium transition-colors cursor-pointer whitespace-nowrap"
                          >
                            {sc.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* 2-TAB SWITCHER MODERN (Tab 1: AI Chat vs Tab 2: Manual Walk-in) */}
                  <div role="tablist" className="inline-flex p-1 rounded-full glass-segmented gap-1">
                    <button
                      role="tab"
                      aria-selected={activeTab === 'ai-extract'}
                      onClick={() => setActiveTab('ai-extract')}
                      className={`px-4 py-2 text-[12px] font-semibold rounded-full flex items-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'ai-extract'
                          ? 'bg-white/95 text-[#185c47] shadow-[0_2px_10px_rgba(24,92,71,0.08)]'
                          : 'text-[#8a9099] hover:text-[#27272a]'
                      }`}
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      <span>Ekstraksi Chat WA AI</span>
                    </button>

                    <button
                      role="tab"
                      aria-selected={activeTab === 'manual-walkin'}
                      onClick={() => setActiveTab('manual-walkin')}
                      className={`px-4 py-2 text-[12px] font-semibold rounded-full flex items-center gap-2 transition-all cursor-pointer ${
                        activeTab === 'manual-walkin'
                          ? 'bg-white/95 text-[#185c47] shadow-[0_2px_10px_rgba(24,92,71,0.08)]'
                          : 'text-[#8a9099] hover:text-[#27272a]'
                      }`}
                    >
                      <PenLine className="w-3.5 h-3.5" />
                      <span>Input Manual (Walk-in)</span>
                      {manualDraft.items.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#e9f2ed] text-[#185c47] text-[10px] font-semibold tabular-nums">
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
                          className="text-[12px] font-semibold text-[#27272a] flex items-center justify-between"
                        >
                          <span className="flex items-center gap-1.5">
                            <MessageSquarePlus className="w-3.5 h-3.5 text-[#185c47]" />
                            <span>Tempel Percakapan WhatsApp Pelanggan</span>
                          </span>
                          <span className="text-[11px] text-[#8a9099] font-normal">
                            Format chat santai & teks bebas didukung
                          </span>
                        </label>
                        <textarea
                          id="wa-chat-input"
                          rows={5}
                          value={rawChatInput}
                          onChange={(e) => setRawChatInput(e.target.value)}
                          placeholder="Tempel pesan WhatsApp dari pelanggan di sini (misal: 'Halo kak, mau sewa 1 tenda dome 4p dan 2 carrier atas nama Budi tgl 15-18 Nov...')"
                          className="w-full text-[13px] p-4 rounded-[14px] glass-input focus:outline-none focus:border-[#185c47] text-[#27272a] leading-[1.5] focus:bg-white/95 transition-colors"
                        />
                        <div className="flex justify-end">
                          <button
                            onClick={handleRunAiExtract}
                            disabled={isAiProcessing}
                            className="px-5 min-h-[40px] bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 rounded-full text-[13px] font-semibold flex items-center gap-2 transition-colors shadow-[0_8px_18px_rgba(24,92,71,0.22)] cursor-pointer disabled:opacity-50"
                          >
                            {isAiProcessing ? (
                              <>
                                <Loader2 className="w-4 h-4 animate-spin text-white" />
                                <span>Sedang Mengekstrak Pesan dengan AI...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-4 h-4 text-white" />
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
                          <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#e9ebed] space-y-3">
                            <div className="flex items-center justify-between border-b border-[#e9ebed] pb-2">
                              <span className="text-[13px] font-semibold text-[#27272a] flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-[#185c47]" />
                                <span>Draf Hasil Ekstraksi</span>
                              </span>
                              <span className="text-[11px] font-semibold text-[#185c47] bg-[#e9f2ed] px-2.5 py-0.5 rounded-full border border-[#cde0d6]">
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] font-medium text-[#27272a]"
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
                                />
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                              <div>
                                <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                                  Jenis Jaminan Identitas
                                </label>
                                <select
                                  value={bookingDraft.guaranteeType}
                                  onChange={(e) =>
                                    setBookingDraft({
                                      ...bookingDraft,
                                      guaranteeType: e.target.value as any,
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a]"
                                >
                                  <option value="KTP">KTP Asli (Wajib Ditahan)</option>
                                  <option value="SIM">SIM A/C Asli</option>
                                  <option value="Kartu Mahasiswa">Kartu Mahasiswa (KTM)</option>
                                  <option value="Paspor">Paspor WNA/Wisatawan</option>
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
                                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a]"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Tabel Item Rental Terdeteksi */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[12px] font-semibold text-[#27272a]">
                                Item Rental Terdeteksi ({bookingDraft.items.length} Barang)
                              </span>
                              <button
                                onClick={() => setIsManualAddOpen(true)}
                                className="px-3 py-1 rounded-full bg-[#e9f2ed] border border-[#cde0d6] text-[11px] font-semibold text-[#185c47] hover:bg-[#dcebe3] flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Tambah Barang Manual</span>
                              </button>
                            </div>

                            <div className="border border-[#e9ebed] rounded-[14px] overflow-hidden">
                              <table className="w-full text-left text-[12px] border-collapse">
                                <thead>
                                  <tr className="bg-[#f8fafc] border-b border-[#e9ebed] text-[#8a9099] font-semibold text-[11px]">
                                    <th className="py-2.5 px-3">Nama Alat</th>
                                    <th className="py-2.5 px-3">Tarif / Hari</th>
                                    <th className="py-2.5 px-3 text-center">Jumlah</th>
                                    <th className="py-2.5 px-3 text-right">Subtotal</th>
                                    <th className="py-2.5 px-3 text-center">Aksi</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#e9ebed]">
                                  {bookingDraft.items.map((it) => (
                                    <tr key={it.id} className="hover:bg-[#f8fafc]">
                                      <td className="py-2.5 px-3">
                                        <div className="font-semibold text-[#27272a]">
                                          {it.name}
                                          {it.variant && (
                                            <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e9f2ed] text-[#185c47]">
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
                                        <div className="inline-flex items-center gap-1.5 border border-[#e9ebed] rounded-full p-0.5 bg-white">
                                          <button
                                            onClick={() => handleUpdateItemQty(it.id, -1)}
                                            aria-label={`Kurangi jumlah ${it.name}`}
                                            className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-bold text-[#525866] cursor-pointer"
                                          >
                                            -
                                          </button>
                                          <span className="w-6 text-center font-bold text-[#27272a] tabular-nums">
                                            {it.qty}
                                          </span>
                                          <button
                                            onClick={() => handleUpdateItemQty(it.id, 1)}
                                            aria-label={`Tambah jumlah ${it.name}`}
                                            className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-bold text-[#525866] cursor-pointer"
                                          >
                                            +
                                          </button>
                                        </div>
                                      </td>
                                      <td className="py-2.5 px-3 text-right font-semibold text-[#27272a] tabular-nums">
                                        {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                                      </td>
                                      <td className="py-2.5 px-3 text-center">
                                        <button
                                          onClick={() => handleRemoveItem(it.id)}
                                          aria-label={`Hapus ${it.name}`}
                                          className="p-1.5 rounded-full text-[#8a9099] hover:text-[#b44646] hover:bg-[#fdf2f2] transition-colors cursor-pointer"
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
                        <div className="p-6 rounded-[14px] border border-dashed border-[#e9ebed] bg-[#f8fafc] text-center space-y-2">
                          <div className="w-10 h-10 rounded-full bg-[#e9f2ed] text-[#185c47] border border-[#cde0d6] flex items-center justify-center mx-auto">
                            <MessageSquarePlus className="w-4 h-4" />
                          </div>
                          <div className="text-[13px] font-semibold text-[#27272a]">
                            Siap Mengekstrak Percakapan WhatsApp
                          </div>
                          <p className="text-[12px] text-[#8a9099] max-w-md mx-auto">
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
                      <div className="p-3.5 bg-[#f8fafc] rounded-[14px] border border-[#e9ebed] flex items-center justify-between text-[12px] text-[#525866]">
                        <div className="flex items-center gap-2">
                          <PenLine className="w-4 h-4 text-[#185c47] shrink-0" />
                          <span className="font-medium">
                            Form Kasir Walk-in: Ketik langsung data pelanggan yang datang ke toko tanpa perantara chat.
                          </span>
                        </div>
                        <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#e9f2ed] text-[#185c47] border border-[#cde0d6] shrink-0">
                          Blank Form
                        </span>
                      </div>

                      {/* Form Blank Pesanan Walk-in */}
                      <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#e9ebed] space-y-3">
                        <div className="flex items-center justify-between border-b border-[#e9ebed] pb-2">
                          <span className="text-[13px] font-semibold text-[#27272a] flex items-center gap-1.5">
                            <User className="w-3.5 h-3.5 text-[#185c47]" />
                            <span>Data Pelanggan Walk-in</span>
                          </span>
                          <span className="text-[11px] text-[#8a9099]">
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] font-medium text-[#27272a] placeholder-[#a0a5ac]"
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums placeholder-[#a0a5ac]"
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-semibold text-[#525866] mb-1">
                              Jaminan Fisik Ditahan
                            </label>
                            <select
                              value={manualDraft.guaranteeType}
                              onChange={(e) =>
                                setManualDraft({
                                  ...manualDraft,
                                  guaranteeType: e.target.value as any,
                                })
                              }
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a]"
                            >
                              <option value="KTP">KTP Asli (Sangat Disarankan)</option>
                              <option value="SIM">SIM A / C Asli</option>
                              <option value="Kartu Mahasiswa">Kartu Tanda Mahasiswa (KTM)</option>
                              <option value="Paspor">Paspor Asli</option>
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
                              className="w-full px-2.5 py-1.5 rounded-[8px] border border-[#e9ebed] bg-white focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] placeholder-[#a0a5ac]"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Tabel Item Rental Walk-in */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-semibold text-[#27272a]">
                            Daftar Peralatan Sewa ({manualDraft.items.length} Barang)
                          </span>
                          <button
                            onClick={() => setIsManualAddOpen(true)}
                            className="px-4 py-1.5 rounded-full bg-[#185c47] hover:bg-[#134938] text-white font-semibold text-[12px] flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Barang Manual</span>
                          </button>
                        </div>

                        {manualDraft.items.length === 0 ? (
                          <div className="p-8 rounded-[14px] border border-dashed border-[#e9ebed] bg-[#f8fafc] text-center space-y-2">
                            <div className="w-10 h-10 rounded-full bg-white border border-[#e9ebed] text-[#8a9099] flex items-center justify-center mx-auto">
                              <Package className="w-4 h-4" />
                            </div>
                            <div className="text-[13px] font-semibold text-[#27272a]">
                              Belum ada item rental dipilih
                            </div>
                            <p className="text-[12px] text-[#8a9099]">
                              Klik tombol <strong>"Tambah Barang Manual"</strong> di atas untuk memilih tenda, carrier, atau alat masak dari inventaris toko.
                            </p>
                          </div>
                        ) : (
                          <div className="border border-[#e9ebed] rounded-[14px] overflow-hidden">
                            <table className="w-full text-left text-[12px] border-collapse">
                              <thead>
                                <tr className="bg-[#f8fafc] border-b border-[#e9ebed] text-[#8a9099] font-semibold text-[11px]">
                                  <th className="py-2.5 px-3">Nama Alat</th>
                                  <th className="py-2.5 px-3">Tarif / Hari</th>
                                  <th className="py-2.5 px-3 text-center">Jumlah</th>
                                  <th className="py-2.5 px-3 text-right">Subtotal</th>
                                  <th className="py-2.5 px-3 text-center">Aksi</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-[#e9ebed]">
                                {manualDraft.items.map((it) => (
                                  <tr key={it.id} className="hover:bg-[#f8fafc]">
                                    <td className="py-2.5 px-3">
                                      <div className="font-semibold text-[#27272a]">
                                        {it.name}
                                        {it.variant && (
                                          <span className="ml-1.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#e9f2ed] text-[#185c47]">
                                            {it.variant}
                                          </span>
                                        )}
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-[#525866] tabular-nums">
                                      {formatRupiah(it.pricePerDay)}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <div className="inline-flex items-center gap-1.5 border border-[#e9ebed] rounded-full p-0.5 bg-white">
                                        <button
                                          onClick={() => handleUpdateItemQty(it.id, -1)}
                                          aria-label={`Kurangi jumlah ${it.name}`}
                                          className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-bold text-[#525866] cursor-pointer"
                                        >
                                          -
                                        </button>
                                        <span className="w-6 text-center font-bold text-[#27272a] tabular-nums">
                                          {it.qty}
                                        </span>
                                        <button
                                          onClick={() => handleUpdateItemQty(it.id, 1)}
                                          aria-label={`Tambah jumlah ${it.name}`}
                                          className="w-5 h-5 rounded-full hover:bg-[#f8fafc] flex items-center justify-center font-bold text-[#525866] cursor-pointer"
                                        >
                                          +
                                        </button>
                                      </div>
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-semibold text-[#27272a] tabular-nums">
                                      {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                                    </td>
                                    <td className="py-2.5 px-3 text-center">
                                      <button
                                        onClick={() => handleRemoveItem(it.id)}
                                        aria-label={`Hapus ${it.name}`}
                                        className="p-1.5 rounded-full text-[#8a9099] hover:text-[#b44646] hover:bg-[#fdf2f2] transition-colors cursor-pointer"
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

                <div className="pt-3 border-t border-[#e9ebed] text-[11px] text-[#8a9099] flex items-center justify-between">
                  <span>Modul Input Terintegrasi Sabana Adventure</span>
                  <span>Otomatis Sinkron ke Ringkasan Biaya</span>
                </div>
              </section>

              {/* Kolom Kanan (Ringkasan Draf & Kalkulasi Otomatis) */}
              <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[22px] p-6 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2.5 border-b border-[#185c47]/10">
                    <h2 className="font-display text-[16px] font-semibold text-[#27272a] tracking-[-0.015em]">
                      Ringkasan Biaya & Konfirmasi
                    </h2>
                    <p className="text-[11px] text-[#8a9099]">Kalkulasi otomatis berdasarkan hari kalender sewa</p>
                  </div>

                  {/* Customer Preview Card */}
                  <div className="p-3.5 rounded-[14px] glass-card space-y-2 text-[12px]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#27272a]">
                        {currentDraft.customerName.trim() || (activeTab === 'manual-walkin' ? 'Pelanggan Walk-in (Belum Diisi)' : 'Menunggu Ekstraksi Chat')}
                      </span>
                      <span className="text-[11px] text-[#8a9099] tabular-nums">
                        {currentDraft.customerPhone || '-'}
                      </span>
                    </div>
                    <div className="flex justify-between text-[#525866] text-[11px]">
                      <span>Durasi Sewa:</span>
                      <span className="font-semibold text-[#185c47] tabular-nums">{rentalDays} Hari Kalender</span>
                    </div>
                    <div className="flex justify-between text-[#525866] text-[11px]">
                      <span>Jaminan:</span>
                      <span className="font-semibold text-[#27272a]">{currentDraft.guaranteeType} (Wajib)</span>
                    </div>
                  </div>

                  {/* Kalkulasi Rincian Biaya */}
                  <div className="p-4 rounded-[14px] glass-emerald-tint space-y-2.5 text-[12px]">
                    <div className="flex justify-between text-[#525866]">
                      <span>Subtotal Sewa ({rentalDays} Hari):</span>
                      <span className="font-semibold text-[#27272a] tabular-nums">{formatRupiah(costs.subtotal)}</span>
                    </div>

                    {costs.discount > 0 && (
                      <div className="flex justify-between text-[#185c47]">
                        <span>Diskon Trip Panjang (&ge; 3 Hari):</span>
                        <span className="font-semibold tabular-nums">-{formatRupiah(costs.discount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-[#525866] text-[11px]">
                      <span>Biaya Deposit Kebersihan:</span>
                      <span className="tabular-nums">Rp 0 (Bebas Biaya)</span>
                    </div>

                    <div className="pt-2 border-t border-[#cde0d6] flex justify-between items-center">
                      <span className="text-[13px] font-bold text-[#27272a]">Total Biaya Sewa:</span>
                      <span className="font-display font-bold text-[#185c47] text-[18px] tabular-nums">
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
                      Stok alat belum berkurang pada status <strong>Booking</strong>. Stok baru resmi terpotong saat dialihkan ke <strong>Disiapkan</strong> atau <strong>Diambil</strong>.
                    </p>
                  </div>
                </div>

                {/* Tombol Aksi Utama */}
                <div className="pt-4 border-t border-[#185c47]/10 space-y-2">
                  <button
                    onClick={handleConfirmDirect}
                    className="w-full min-h-[42px] px-4 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 font-semibold text-[13px] flex items-center justify-center gap-2 transition-colors shadow-[0_8px_20px_rgba(24,92,71,0.24)] cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-white" />
                    <span>Konfirmasi Booking Direct (Walk-in)</span>
                  </button>

                  <button
                    onClick={handleSaveDraftBooking}
                    className="w-full min-h-[42px] px-4 rounded-full glass-card hover:bg-white/85 text-[#27272a] font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Simpan Draf Booking</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#8a9099]" />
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
              <section className="flex-1 glass-panel rounded-[22px] p-6 overflow-y-auto flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Header Modul B */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-[#185c47]/10">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold text-[#27272a] tracking-[-0.02em]">
                        Rekap Harian Operasional Toko
                      </h1>
                      <p className="text-[12px] text-[#8a9099]">
                        Dihitung otomatis dari pesanan &amp; kondisi stok gudang per tanggal terpilih.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full glass-card text-[12px] font-semibold text-[#27272a]">
                        <Calendar className="w-3.5 h-3.5 text-[#8a9099]" />
                        <input
                          type="date"
                          aria-label="Tanggal Rekap Harian"
                          value={selectedRecapDate}
                          onChange={(e) => setSelectedRecapDate(e.target.value)}
                          className="bg-transparent text-[12px] font-semibold text-[#27272a] focus:outline-none cursor-pointer tabular-nums"
                        />
                      </div>

                      <button
                        onClick={() => window.print()}
                        title="Cetak Jadwal Operasional"
                        className="px-4 py-1.5 rounded-full glass-card text-[#27272a] hover:bg-white/85 text-[12px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak</span>
                      </button>
                    </div>
                  </div>

                  {/* Tab Kategori: Perlu Disiapkan, Pengambilan, Pengembalian, Terlambat */}
                  <div role="tablist" className="inline-flex p-1 rounded-full glass-segmented gap-1 overflow-x-auto text-[12px]">
                    <button
                      role="tab"
                      aria-selected={recapTab === 'disiapkan'}
                      onClick={() => setRecapTab('disiapkan')}
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        recapTab === 'disiapkan'
                          ? 'bg-white/95 text-[#185c47] shadow-[0_2px_10px_rgba(24,92,71,0.08)]'
                          : 'text-[#8a9099] hover:text-[#27272a]'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Perlu Disiapkan ({dailyRecap.disiapkan.length})</span>
                    </button>

                    <button
                      role="tab"
                      aria-selected={recapTab === 'ambil'}
                      onClick={() => setRecapTab('ambil')}
                      className={`px-3.5 py-1.5 rounded-full font-semibold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        recapTab === 'ambil'
                          ? 'bg-white/95 text-[#185c47] shadow-[0_2px_10px_rgba(24,92,71,0.08)]'
                          : 'text-[#8a9099] hover:text-[#27272a]'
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
                          ? 'bg-white text-[#185c47]'
                          : 'text-[#8a9099] hover:text-[#27272a]'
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
                          : 'text-[#8a9099] hover:text-[#b44646]'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Terlambat ({dailyRecap.terlambat.length})</span>
                    </button>
                  </div>

                  {/* List Pesanan Sesuai Tab Terpilih (Live dari allOrders) */}
                  <div className="space-y-3">
                    {filteredRecapList.length === 0 ? (
                      <div className="p-8 text-center rounded-[16px] border border-dashed border-[#185c47]/15 glass-card text-xs text-[#8a9099]">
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
                              <span className="font-mono font-semibold text-[#185c47] text-[12px] tabular-nums">
                                {ord.receiptCode}
                              </span>
                              <span className="font-semibold text-[#27272a] text-[14px]">
                                {ord.customerName}
                              </span>
                              <span className="text-[11px] text-[#8a9099] tabular-nums">
                                ({ord.customerPhone})
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-semibold text-[#185c47] glass-emerald-tint px-2.5 py-0.5 rounded-full">
                                {ord.status}
                              </span>
                              <span className="text-[11px] font-semibold text-[#525866] bg-white/75 px-2.5 py-0.5 rounded-full border border-white/85 tabular-nums">
                                {ord.pickupDate} &ndash; {ord.returnDate}
                              </span>
                            </div>
                          </div>

                          {/* Items Checklist for Warehouse staff */}
                          <div className="p-3 bg-white/55 rounded-[10px] border border-white/80 text-[12px] space-y-1.5">
                            <div className="text-[10px] uppercase tracking-[1.4px] font-semibold text-[#8a9099]">
                              Peralatan yang Harus Dicek Pegawai Gudang:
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
                                    <span className="font-medium text-[#27272a]">
                                      {item.qty}x {item.name}{item.variant ? ` (${item.variant})` : ''}
                                    </span>
                                    <span className="text-[10px] font-semibold text-[#185c47] tabular-nums">
                                      Ready: {readyNow}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[12px] pt-1">
                            <div className="text-[#8a9099] text-[11px]">
                              Jaminan: <strong className="text-[#27272a]">{ord.guaranteeType}</strong>
                              {ord.notes ? ` • ${ord.notes}` : ''}
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-bold text-[#27272a] tabular-nums">
                                {formatRupiah(ord.totalAmount)}
                              </span>
                              <button
                                type="button"
                                onClick={() => setActiveModule('orders')}
                                className="text-[11px] font-semibold text-[#185c47] hover:underline cursor-pointer"
                              >
                                Kelola di Pesanan &rarr;
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#185c47]/10 text-[11px] text-[#8a9099] flex items-center justify-between">
                  <span>Rekap dihitung otomatis dari Manajemen Pesanan &amp; Stok Gudang</span>
                  <span>Petugas shift: {currentUser?.name || 'Budi Santoso'}</span>
                </div>
              </section>

              {/* Kolom Kanan (Metrik Ringkasan Harian Live) */}
              <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[22px] p-6 pb-20 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2.5 border-b border-[#185c47]/10">
                    <h2 className="font-display text-[16px] font-semibold text-[#27272a] tracking-[-0.015em]">
                      Metrik Ringkasan Harian
                    </h2>
                    <p className="text-[11px] text-[#8a9099]">Statistik operasional real-time</p>
                  </div>

                  {/* 3 Kartu Statistik Ringkasan Live */}
                  <div className="space-y-3">
                    <div className="p-4 rounded-[14px] glass-card">
                      <div className="text-[11px] font-semibold text-[#8a9099]">
                        Pesanan Perlu Disiapkan / Ambil
                      </div>
                      <div className="font-display text-[26px] font-bold text-[#27272a] mt-1 tabular-nums">
                        {dailyRecap.totalPreparedOrders}{' '}
                        <span className="text-[12px] font-normal text-[#8a9099]">Pesanan</span>
                      </div>
                      <div className="text-[11px] text-[#525866] mt-0.5 tabular-nums">
                        {dailyRecap.ambil.length} jadwal ambil &bull; {dailyRecap.terlambat.length} terlambat
                      </div>
                    </div>

                    <div className="p-4 rounded-[14px] glass-emerald-tint">
                      <div className="text-[11px] font-semibold text-[#185c47]">
                        Total Unit di Luar (Diambil)
                      </div>
                      <div className="font-display text-[26px] font-bold text-[#185c47] mt-1 tabular-nums">
                        {dailyRecap.totalUnitsOut}{' '}
                        <span className="text-[12px] font-normal text-[#3d8967]">Unit Alat</span>
                      </div>
                      <div className="text-[11px] text-[#185c47] mt-0.5 tabular-nums">
                        {dailyRecap.kembali.length} transaksi aktif kembali &ge; {selectedRecapDate}
                      </div>
                    </div>

                    <div className="p-4 rounded-[14px] glass-amber-tint">
                      <div className="text-[11px] font-semibold text-[#b48a38]">
                        Unit Perlu Cuci / Servis
                      </div>
                      <div className="font-display text-[26px] font-bold text-[#b48a38] mt-1 tabular-nums">
                        {dailyRecap.totalMaintenanceUnits}{' '}
                        <span className="text-[12px] font-normal">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#b48a38] mt-0.5 tabular-nums">
                        {dailyRecap.dirtyWashingUnits} Kotor/Dicuci + {dailyRecap.damagedRepairUnits} Rusak/Servis
                      </div>
                    </div>
                  </div>

                  {/* Checklist Instruksi Pegawai */}
                  <div className="p-4 rounded-[14px] bg-[#f8fafc] border border-[#e9ebed] text-[12px] space-y-2">
                    <div className="font-semibold text-[#27272a]">Instruksi Tim Gudang:</div>
                    <ul className="space-y-1.5 text-[11px] text-[#525866] list-disc list-inside leading-[1.5]">
                      <li>Pastikan semua flysheet tenda diangin-anginkan sebelum dilipat.</li>
                      <li>Tes nyala kompor dan kelengkapan seal karet tabung gas.</li>
                      <li>Periksa kartu identitas asli pelanggan sebelum serah terima.</li>
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#e9ebed]">
                  <button
                    onClick={() => setActiveModule('orders')}
                    className="w-full min-h-[42px] px-4 rounded-full bg-[#185c47] hover:bg-[#134938] text-white font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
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
              <section className="flex-1 glass-panel rounded-[22px] p-6 overflow-y-auto flex flex-col justify-between">
                <div className="space-y-5">
                  {/* Top Bar Modul C */}
                  <div className="flex items-center justify-between pb-3.5 border-b border-[#185c47]/10">
                    <div>
                      <h1 className="font-display text-[22px] font-semibold text-[#27272a] tracking-[-0.02em]">
                        Overview Stok &amp; Business Insight
                      </h1>
                      <p className="text-[12px] text-[#8a9099] mt-0.5">
                        Master data produk real-time per kondisi dan ringkasan pendapatan serta forecasting sewa.
                      </p>
                    </div>

                    <div className="text-[11px] text-[#8a9099] font-medium px-3 py-1 rounded-full glass-card">
                      Inventory Analytics
                    </div>
                  </div>

                  {/* 3 Metric Cards Ringkasan Stok Real-time (Live dari detailedStocks) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-[16px] glass-card">
                      <div className="text-[11px] font-semibold text-[#8a9099]">
                        Total Aset Keseluruhan
                      </div>
                      <div className="font-display text-[26px] font-bold text-[#27272a] mt-1 tabular-nums">
                        {overview.totalAsset}{' '}
                        <span className="text-[12px] font-normal text-[#8a9099]">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#525866] mt-0.5 tabular-nums">
                        {detailedStocks.length} Produk Aktif &bull; {overview.totalDiscarded} Afkir
                      </div>
                    </div>

                    <div className="p-4 rounded-[16px] glass-emerald-tint">
                      <div className="text-[11px] font-semibold text-[#185c47]">
                        Ready Siap Disewa
                      </div>
                      <div className="font-display text-[26px] font-bold text-[#185c47] mt-1 tabular-nums">
                        {overview.totalReady}{' '}
                        <span className="text-[12px] font-normal text-[#3d8967]">Unit</span>
                      </div>
                      <div className="text-[11px] text-[#185c47] mt-0.5 tabular-nums">
                        Tingkat ketersediaan {overview.availabilityRate}% &bull; {overview.totalPrepared} Disiapkan
                      </div>
                    </div>

                    <div className="p-4 rounded-[16px] glass-amber-tint">
                      <div className="text-[11px] font-semibold text-[#b48a38]">
                        Sedang Disewa (Diambil)
                      </div>
                      <div className="font-display text-[26px] font-bold text-[#b48a38] mt-1 tabular-nums">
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
                          <TrendingUp className="w-4 h-4 text-[#185c47]" />
                          <h2 className="font-display text-[15px] font-semibold text-[#27272a]">
                            Business Insight: Forecasting Sewa, Pendapatan &amp; Pengeluaran
                          </h2>
                        </div>
                        <p className="text-[11px] text-[#8a9099] mt-0.5">
                          Ringkasan pendapatan pesanan aktif dan proyeksi lonjakan sewa akhir pekan.
                        </p>
                      </div>

                      <span className="text-[11px] font-semibold px-3 py-1 rounded-full glass-emerald-tint text-[#185c47]">
                        Analitik Data Science
                      </span>
                    </div>

                    {/* Pendapatan vs Pengeluaran (Diagram Hal. 3 & 5: sumber data pengeluaran belum ada) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3.5 rounded-[14px] bg-white/75 border border-white/90">
                        <div className="text-[11px] font-semibold text-[#8a9099]">
                          Pendapatan Sewa ({overview.activeOrderCount} Pesanan Aktif)
                        </div>
                        <div className="font-display text-[20px] font-bold text-[#185c47] mt-0.5 tabular-nums">
                          {formatRupiah(overview.totalActiveRevenue)}
                        </div>
                        <div className="text-[11px] text-[#525866] mt-0.5 tabular-nums">
                          Lunas tercatat kasir: <strong>{formatRupiah(overview.recordedRevenue)}</strong>
                        </div>
                      </div>

                      <div className="p-3.5 rounded-[14px] bg-white/55 border border-dashed border-[#185c47]/20">
                        <div className="text-[11px] font-semibold text-[#8a9099]">
                          Pengeluaran Operasional
                        </div>
                        <div className="text-[14px] font-semibold text-[#b48a38] mt-1">
                          Belum Tersedia
                        </div>
                        <div className="text-[11px] text-[#8a9099] mt-0.5">
                          {overview.expenseNote} (menunggu integrasi modul biaya / DS)
                        </div>
                      </div>
                    </div>

                    {/* Visual Bar Chart */}
                    <div className="grid grid-cols-6 gap-2.5 pt-2 items-end h-28 border-b border-[#e9ebed] pb-2">
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-[#cde0d6] rounded-t-[6px] h-14 flex items-end justify-center text-[10px] pb-1 font-semibold text-[#185c47] tabular-nums">
                          65%
                        </div>
                        <span className="text-[10px] text-[#8a9099]">Sen-Rab</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-[#cde0d6] rounded-t-[6px] h-12 flex items-end justify-center text-[10px] pb-1 font-semibold text-[#185c47] tabular-nums">
                          58%
                        </div>
                        <span className="text-[10px] text-[#8a9099]">Kamis</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-[#185c47] rounded-t-[6px] h-20 flex items-end justify-center text-[10px] pb-1 font-bold text-white tabular-nums">
                          96%
                        </div>
                        <span className="text-[10px] text-[#185c47] font-semibold">Jumat</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-[#185c47] rounded-t-[6px] h-24 flex items-end justify-center text-[10px] pb-1 font-bold text-white tabular-nums">
                          100%
                        </div>
                        <span className="text-[10px] text-[#185c47] font-semibold">Sabtu</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-[#8bb69c] rounded-t-[6px] h-16 flex items-end justify-center text-[10px] pb-1 font-semibold text-white tabular-nums">
                          74%
                        </div>
                        <span className="text-[10px] text-[#8a9099]">Minggu</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-[#8bb69c] rounded-t-[6px] h-15 flex items-end justify-center text-[10px] pb-1 font-semibold text-white tabular-nums">
                          70%
                        </div>
                        <span className="text-[10px] text-[#8a9099]">Proyeksi</span>
                      </div>
                    </div>
                  </div>

                  {/* Tabel Master Data Stok per Kategori (Live dari detailedStocks) */}
                  <div className="space-y-2">
                    <span className="text-[12px] font-semibold text-[#27272a]">
                      Master Data Produk (Klik item untuk kelola kondisi &amp; total aset):
                    </span>
                    <div className="glass-card rounded-[14px] overflow-hidden overflow-x-auto">
                      <table className="w-full text-left text-[12px] border-collapse">
                        <thead>
                          <tr className="bg-white/60 border-b border-[#185c47]/10 text-[#8a9099] font-semibold uppercase text-[10px] tracking-[1.2px]">
                            <th className="py-2.5 px-3">Nama Alat</th>
                            <th className="py-2.5 px-3 text-center">Total</th>
                            <th className="py-2.5 px-3 text-center">Ready</th>
                            <th className="py-2.5 px-3 text-center">Siap/Ambil</th>
                            <th className="py-2.5 px-3 text-center">Kotor/Cuci</th>
                            <th className="py-2.5 px-3 text-center">Rusak/Servis</th>
                            <th className="py-2.5 px-3 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#185c47]/8">
                          {detailedStocks.map((item) => (
                            <tr
                              key={item.id}
                              onClick={() => setSelectedStockItemId(item.id)}
                              className={`cursor-pointer transition-colors ${
                                selectedStockItem?.id === item.id
                                  ? 'bg-[#e9f2ed]/80 font-semibold'
                                  : 'hover:bg-white/60'
                              }`}
                            >
                              <td className="py-2.5 px-3">
                                <div className="text-[#27272a]">{item.name}</div>
                                <div className="text-[10px] text-[#8a9099] font-normal">
                                  {item.brand} &bull; {item.category}
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#27272a] tabular-nums">
                                {item.totalStock}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#185c47] tabular-nums">
                                {item.stockReady}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#525866] tabular-nums">
                                {item.stockPrepared + item.stockInUse}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#b48a38] tabular-nums">
                                {item.stockDirty + item.stockWashing}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-[#b44646] tabular-nums">
                                {item.stockDamaged + item.stockRepairing}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <span className="text-[11px] text-[#185c47] font-semibold hover:underline">
                                  Kelola &rarr;
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#185c47]/10 text-[11px] text-[#8a9099]">
                  Data master stok terhubung langsung ke Katalog Pelanggan, Manajemen Pesanan, &amp; Inventaris.
                </div>
              </section>

              {/* Kolom Kanan (Kondisi Barang per Item & Alur Perpindahan Kondisi) */}
              {selectedStockItem && (
                <aside className="w-full lg:w-80 xl:w-96 glass-panel rounded-[22px] p-6 pb-20 flex flex-col justify-between overflow-y-auto">
                  <div className="space-y-4">
                    <div className="pb-2.5 border-b border-[#185c47]/10">
                      <h2 className="font-display text-[16px] font-semibold text-[#27272a] tracking-[-0.015em]">
                        Kondisi Barang &amp; Total Aset
                      </h2>
                      <p className="text-[11px] text-[#8a9099]">
                        Alur cuci, perbaikan, afkir, dan tambah/kurangi total aset
                      </p>
                    </div>

                    {/* Selected Item Card */}
                    <div className="p-3.5 rounded-[14px] glass-card space-y-1">
                      <div className="text-[14px] font-bold text-[#27272a]">{selectedStockItem.name}</div>
                      <div className="text-[12px] text-[#8a9099]">
                        {selectedStockItem.brand} &bull; {selectedStockItem.category}
                      </div>
                      <div className="text-[12px] font-bold text-[#185c47] pt-1 tabular-nums">
                        {formatRupiah(selectedStockItem.rentalPricePerDay)}/hari
                      </div>
                    </div>

                    {/* Metrik 8 Kondisi Alat + Update Total Aset */}
                    <div className="p-3.5 rounded-[14px] glass-card space-y-2.5">
                      <div className="flex items-center justify-between text-[12px] font-semibold text-[#27272a]">
                        <span>Metrik Kondisi Alat:</span>
                        <span className="text-[#185c47] tabular-nums">
                          Total Aset: {selectedStockItem.totalStock} Unit
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-1.5 text-center text-[10px] tabular-nums">
                        <div className="p-1.5 rounded-[10px] glass-emerald-tint text-[#185c47] font-semibold">
                          Ready: {selectedStockItem.stockReady}
                        </div>
                        <div className="p-1.5 rounded-[10px] bg-white/75 text-[#27272a] font-semibold border border-white/85">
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
                        <div className="p-1.5 rounded-[10px] bg-[#f4f5f6]/75 text-[#8a9099] font-semibold border border-white/80">
                          Afkir: {selectedStockItem.stockDiscarded || 0}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#e9ebed] flex items-center justify-between">
                        <span className="text-[11px] font-medium text-[#525866]">
                          Tambah / Kurangi Total Aset
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleAdjustTotalAsset(selectedStockItem.id, -1)}
                            disabled={selectedStockItem.stockReady === 0}
                            className="px-3 py-1 rounded-full border border-[#e9ebed] bg-white hover:bg-[#fdf2f2] hover:text-[#b44646] text-xs font-bold disabled:opacity-40 cursor-pointer transition-colors"
                          >
                            -1 Unit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustTotalAsset(selectedStockItem.id, 1)}
                            className="px-3 py-1 rounded-full border border-[#cde0d6] bg-[#e9f2ed] hover:brightness-95 text-[#185c47] text-xs font-bold cursor-pointer transition-all"
                          >
                            +1 Unit
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Panel Kontrol Perpindahan Kondisi oleh Pegawai */}
                    <div className="space-y-2.5">
                      <div className="text-[12px] font-semibold text-[#27272a] flex items-center justify-between">
                        <span>Alur Penanganan Cuci &amp; Servis:</span>
                        <span className="text-[11px] text-[#8a9099] font-medium">Gudang</span>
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
                            className="py-1.5 px-2.5 bg-[#185c47]/92 hover:bg-[#134938] text-white text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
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
                            className="py-1.5 px-2.5 bg-[#185c47]/92 hover:bg-[#134938] text-white text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Diperbaiki &rarr; Ready
                          </button>
                        </div>
                      </div>

                      {/* Alur 3: Afkir */}
                      <div className="p-3 rounded-[14px] glass-card space-y-2">
                        <div className="text-[11px] font-semibold text-[#525866] flex items-center gap-1.5">
                          <Trash2 className="w-3.5 h-3.5 text-[#8a9099]" />
                          <span>Alur Afkir (Total Aset Berkurang)</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleStockFlowTransition('afkirKotor')}
                            disabled={selectedStockItem.stockDirty === 0}
                            className="py-1.5 px-2.5 bg-white/80 hover:bg-white text-[#525866] border border-white/90 text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Afkir Kotor
                          </button>
                          <button
                            onClick={() => handleStockFlowTransition('afkirRusak')}
                            disabled={selectedStockItem.stockDamaged === 0}
                            className="py-1.5 px-2.5 bg-white/80 hover:bg-white text-[#525866] border border-white/90 text-[11px] font-semibold rounded-full transition-colors disabled:opacity-40 cursor-pointer"
                          >
                            Afkir Rusak
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#185c47]/10">
                    <button
                      onClick={() => showToast('success', `Status kondisi ${selectedStockItem.name} tersinkronisasi di seluruh modul.`)}
                      className="w-full min-h-[42px] px-4 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 font-semibold text-[13px] flex items-center justify-center gap-1.5 transition-colors shadow-[0_8px_20px_rgba(24,92,71,0.24)] cursor-pointer"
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
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#163827]/35 backdrop-blur-md"
        >
          <div className="glass-modal rounded-[24px] max-w-md w-full p-6 space-y-3 max-h-[85vh] overflow-y-auto">
            <h3 id="manual-add-title" className="font-display text-[17px] font-semibold text-[#27272a]">
              Pilih Peralatan dari Stok Gudang
            </h3>
            <p className="text-[12px] text-[#8a9099]">
              Pilih peralatan outdoor dan varian (jika ada) berdasarkan stok Ready saat ini:
            </p>
            <div className="space-y-2.5 pt-1">
              {detailedStocks.map((stockItem) => {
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
                        <div className="font-semibold text-xs text-[#27272a]">{stockItem.name}</div>
                        <div className="text-[11px] text-[#8a9099] tabular-nums">
                          {formatRupiah(stockItem.rentalPricePerDay)}/hari &bull; Ready:{' '}
                          <strong className={stockItem.stockReady > 0 ? 'text-[#185c47]' : 'text-[#b44646]'}>
                            {stockItem.stockReady} unit
                          </strong>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={stockItem.stockReady === 0}
                        onClick={() => handleAddManualItem(stockItem, activeVar)}
                        className="px-3.5 py-1.5 rounded-full bg-[#185c47]/92 hover:bg-[#134938] disabled:bg-[#e9ebed] disabled:text-[#a0a5ac] text-white text-[11px] font-semibold shrink-0 cursor-pointer"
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
                                ? 'bg-[#e9f2ed] text-[#185c47] border-[#185c47]'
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
                className="px-4 py-2 text-[12px] font-semibold text-[#27272a] glass-card hover:bg-white/85 rounded-full cursor-pointer"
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
          showToast('success', `Pengajuan booking #${newOrder.receiptCode} berhasil diajukan dan masuk ke Manajemen Pesanan!`);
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
    </>
  );
};
