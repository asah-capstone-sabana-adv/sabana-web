import React, { useState, useMemo } from 'react';
import {
  Package,
  Bot,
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
} from 'lucide-react';
import { FilterPanel } from './FilterPanel';
import { InventoryGrid } from './InventoryGrid';
import { DetailDrawer } from './DetailDrawer';
import { AddItemModal } from './AddItemModal';
import {
  type OutdoorEquipment,
  type InventoryFilterState,
  filterEquipmentList,
  transitionStockCondition,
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
}

// 6 Realistic Outdoor Equipment Products with High-Quality Studio Photography
const INITIAL_EQUIPMENT: OutdoorEquipment[] = [
  {
    id: 'eq-1',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda Domes',
    brand: 'Consina',
    rentalPricePerDay: 45000,
    totalStock: 10,
    stockReady: 8,
    stockInUse: 1,
    stockDirty: 1,
    stockDamaged: 0,
    badge: 'Populer',
    imageUrl: '/assets/products/tenda_catalog.jpg',
    rating: 4.8,
    totalRentedCount: 340,
    specifications: {
      capacity: '4 Orang',
      weight: '3.4 kg',
      material: '190T Polyester PU 3000mm',
      waterproof: '3000 mm Flysheet',
    },
    description: 'Tenda dome ekspedisi dengan double layer dan vestibule luas untuk menyimpan ransel atau memasak saat hujan badai.',
  },
  {
    id: 'eq-2',
    name: 'Carrier Deuter Aircontact 60+10L',
    category: 'Carrier & Tas',
    brand: 'Deuter',
    rentalPricePerDay: 50000,
    totalStock: 8,
    stockReady: 4,
    stockInUse: 2,
    stockDirty: 1,
    stockDamaged: 1,
    badge: 'Diskon',
    imageUrl: '/assets/products/carrier_catalog.jpg',
    rating: 4.9,
    totalRentedCount: 420,
    specifications: {
      capacity: '60 + 10 Liter',
      weight: '2.1 kg',
      material: 'High-Tenacity Polytex 600D',
    },
    description: 'Ransel carrier ergonomis dengan sistem sirkulasi udara Aircontact untuk kenyamanan punggung saat mendaki jalur terjal.',
  },
  {
    id: 'eq-3',
    name: 'Kompor Ultralight Windproof',
    category: 'Alat Masak & Kompor',
    brand: 'Naturehike',
    rentalPricePerDay: 15000,
    totalStock: 15,
    stockReady: 12,
    stockInUse: 2,
    stockDirty: 1,
    stockDamaged: 0,
    badge: 'Populer',
    imageUrl: '/assets/products/kompor_catalog.jpg',
    rating: 4.7,
    totalRentedCount: 280,
    specifications: {
      weight: '280 gram',
      material: 'Stainless Steel & Copper Alloy',
    },
    description: 'Kompor gas mini lipat dengan windshield lotus tahan terpaan angin gunung. Efisien dan hemat bahan bakar tabung kaleng.',
  },
  {
    id: 'eq-4',
    name: 'Sleeping Bag Dacron Polar Bulu',
    category: 'Sleeping Bag & Matras',
    brand: 'Eiger',
    rentalPricePerDay: 20000,
    totalStock: 20,
    stockReady: 15,
    stockInUse: 3,
    stockDirty: 2,
    stockDamaged: 0,
    badge: 'Ready',
    imageUrl: '/assets/products/sleeping_bag_catalog.jpg',
    rating: 4.8,
    totalRentedCount: 510,
    specifications: {
      weight: '950 gram',
      material: 'Outer Ripstop, Inner Polar Fleece',
    },
    description: 'Kantong tidur hangat dengan lapisan polar fleece halus yang menjaga suhu tubuh tetap nyaman pada suhu 5-15 derajat Celcius.',
  },
  {
    id: 'eq-5',
    name: 'Matras Camping Alumunium Foil & Foam',
    category: 'Sleeping Bag & Matras',
    brand: 'Naturehike',
    rentalPricePerDay: 10000,
    totalStock: 25,
    stockReady: 18,
    stockInUse: 5,
    stockDirty: 2,
    stockDamaged: 0,
    badge: 'Ready',
    imageUrl: '/assets/products/sleeping_bag_catalog.jpg',
    rating: 4.6,
    totalRentedCount: 390,
    specifications: {
      weight: '350 gram',
      material: 'IXPE Foam + Thermal Reflector Foil',
    },
    description: 'Matras gulung isolasi termal anti dingin tanah gunung. Ringan, tahan air, dan mudah dikaitkan di bagian bawah carrier.',
  },
  {
    id: 'eq-6',
    name: 'Lampu Tenda Camping Retro LED',
    category: 'Penerangan / Lighting',
    brand: 'Naturehike',
    rentalPricePerDay: 18000,
    totalStock: 12,
    stockReady: 9,
    stockInUse: 2,
    stockDirty: 1,
    stockDamaged: 0,
    badge: 'Favorit',
    imageUrl: '/assets/products/kompor_catalog.jpg',
    rating: 4.8,
    totalRentedCount: 230,
    specifications: {
      weight: '260 gram',
      material: 'ABS Plastic & Iron Cage',
    },
    description: 'Lentera gantung retro vintage dengan baterai rechargeable Type-C, pencahayaan warm white 360 derajat yang estetik.',
  },
];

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

export const StoreInventoryDashboard: React.FC<StoreInventoryDashboardProps> = ({
  onSwitchToLogin,
}) => {
  // Navigation Modules: 'inventory' (Store Inventory 3-Column - Default!), 'module-a' (AI WA), 'module-b' (Rekap Harian), 'module-c' (Overview & DS)
  const [activeModule, setActiveModule] = useState<'inventory' | 'module-a' | 'module-b' | 'module-c'>('inventory');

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
  // STATE: MANAJEMEN STOK ALAT & INVENTORY TOKO (STORE INVENTORY 3-KOLOM)
  // =========================================================================
  const [equipmentList, setEquipmentList] = useState<OutdoorEquipment[]>(INITIAL_EQUIPMENT);
  const [selectedEquipment, setSelectedEquipment] = useState<OutdoorEquipment | null>(INITIAL_EQUIPMENT[0]);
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

  const handleUpdateCondition = (
    action: 'markDirtyToWash' | 'markDamagedToRepair' | 'markCleanToReady'
  ) => {
    if (!selectedEquipment) return;
    const updated = transitionStockCondition(selectedEquipment, action);
    setSelectedEquipment(updated);
    setEquipmentList((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    showToast('success', `Status kondisi ${updated.name} diperbarui.`);
  };

  const handleSaveInventoryChanges = () => {
    showToast('success', 'Perubahan stok berhasil disimpan ke database toko Sabana!');
  };

  const handleAddNewItem = (newItem: OutdoorEquipment) => {
    setEquipmentList((prev) => [newItem, ...prev]);
    setSelectedEquipment(newItem);
    showToast('success', `Item "${newItem.name}" berhasil didaftarkan ke inventaris.`);
  };

  // =========================================================================
  // STATE: MODUL A (Ekstraksi Chat WA AI & Pesanan Walk-in)
  // =========================================================================
  const [rawChatInput, setRawChatInput] = useState(SAMPLE_CHATS[0].text);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isManualAddOpen, setIsManualAddOpen] = useState(false);

  const [bookingDraft, setBookingDraft] = useState<BookingDraft>(() =>
    parseWhatsAppChatAI(SAMPLE_CHATS[0].text)
  );

  const rentalDays = useMemo(() => {
    return calculateRentalDays(bookingDraft.pickupDate, bookingDraft.returnDate);
  }, [bookingDraft.pickupDate, bookingDraft.returnDate]);

  const costs = useMemo(() => {
    return calculateRentalCosts(bookingDraft.items, rentalDays);
  }, [bookingDraft.items, rentalDays]);

  const handleRunAiExtract = () => {
    if (!rawChatInput.trim()) {
      showToast('error', 'Masukkan atau tempel percakapan WhatsApp terlebih dahulu.');
      return;
    }

    setIsAiProcessing(true);
    showToast('loading', 'AI Gemini sedang menganalisis entitas pesan WhatsApp...');

    setTimeout(() => {
      setIsAiProcessing(false);
      const parsed = parseWhatsAppChatAI(rawChatInput);
      setBookingDraft(parsed);
      showToast('success', 'Ekstraksi Chat WA berhasil! Draf pesanan siap dikonfirmasi.');
    }, 900);
  };

  const handleUpdateItemQty = (id: string, delta: number) => {
    setBookingDraft((prev) => ({
      ...prev,
      items: prev.items
        .map((it) => {
          if (it.id === id) {
            const newQty = Math.max(1, it.qty + delta);
            return { ...it, qty: newQty };
          }
          return it;
        }),
    }));
  };

  const handleRemoveItem = (id: string) => {
    setBookingDraft((prev) => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== id),
    }));
    showToast('success', 'Item berhasil dihapus dari draf.');
  };

  const handleAddManualItem = (name: string, price: number) => {
    const newItem: RentItem = {
      id: `man-${Date.now()}`,
      name,
      qty: 1,
      pricePerDay: price,
      availableStock: 10,
    };
    setBookingDraft((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));
    setIsManualAddOpen(false);
    showToast('success', `Item "${name}" berhasil ditambahkan ke draf walk-in.`);
  };

  const handleSaveDraftBooking = () => {
    showToast('success', `Draf booking #${Math.floor(1000 + Math.random() * 9000)} atas nama ${bookingDraft.customerName} disimpan.`);
  };

  const handleConfirmDirect = () => {
    showToast('success', `⚡ Booking Direct terkonfirmasi! Status stok dialihkan ke 'Diambil' (Walk-in).`);
  };

  // =========================================================================
  // STATE: MODUL B (Rekap Harian Operasional Toko - Fitur 5)
  // =========================================================================
  const [selectedRecapDate, setSelectedRecapDate] = useState('2026-11-10');
  const [recapTab, setRecapTab] = useState<'disiapkan' | 'ambil' | 'kembali' | 'terlambat'>('disiapkan');

  const [recapOrders, setRecapOrders] = useState([
    {
      id: 'SB-8021',
      customerName: 'Rangga Prawira',
      phone: '0812-4455-6677',
      category: 'disiapkan',
      scheduledTime: '13:00 WIB',
      items: [
        { name: 'Tenda Borneo 4P', qty: 1, readyInWarehouse: true },
        { name: 'Carrier Deuter 60L', qty: 2, readyInWarehouse: true },
        { name: 'Matras Foil', qty: 2, readyInWarehouse: true },
      ],
      total: 310000,
      guarantee: 'KTP Asli',
      note: 'Siap di rak packing A2',
    },
    {
      id: 'SB-8022',
      customerName: 'Anisa Larasati',
      phone: '0813-9988-7711',
      category: 'disiapkan',
      scheduledTime: '15:30 WIB',
      items: [
        { name: 'Kompor Ultralight', qty: 1, readyInWarehouse: true },
        { name: 'Nesting DS-308', qty: 1, readyInWarehouse: true },
        { name: 'Lampu Tenda LED', qty: 2, readyInWarehouse: false },
      ],
      total: 145000,
      guarantee: 'SIM A',
      note: 'Lampu sedang di-charge baterai',
    },
    {
      id: 'SB-8018',
      customerName: 'Bagus Pratama',
      phone: '0857-3322-1100',
      category: 'ambil',
      scheduledTime: '10:00 WIB (Hari ini)',
      items: [
        { name: 'Tenda Arpenaz 4.2', qty: 1, readyInWarehouse: true },
        { name: 'Sleeping Bag Polar', qty: 4, readyInWarehouse: true },
      ],
      total: 420000,
      guarantee: 'KTP Asli (Ditahan Kasir)',
      note: 'Pelanggan konfirmasi menuju toko',
    },
    {
      id: 'SB-8015',
      customerName: 'Reza Mahardika',
      phone: '0819-2233-8899',
      category: 'kembali',
      scheduledTime: '17:00 WIB (Hari ini)',
      items: [
        { name: 'Tenda Dome 4P', qty: 1, readyInWarehouse: true },
        { name: 'Kompor Windproof', qty: 1, readyInWarehouse: true },
      ],
      total: 210000,
      guarantee: 'KTP Asli',
      note: 'Periksa kebersihan flysheet dan kelengkapan pasak',
    },
    {
      id: 'SB-8009',
      customerName: 'Yoga Syahputra',
      phone: '0812-7788-9900',
      category: 'terlambat',
      scheduledTime: 'Kemarin 18:00 WIB (-18 Jam)',
      items: [
        { name: 'Carrier Eiger 65L', qty: 1, readyInWarehouse: false },
        { name: 'Tenda Great Outdoor 4P', qty: 1, readyInWarehouse: false },
      ],
      total: 390000,
      guarantee: 'KTP & SIM',
      note: 'Sudah di-WA reminder denda keterlambatan Rp 25.000/hari',
    },
  ]);

  const filteredRecapList = useMemo(() => {
    return recapOrders.filter((ord) => ord.category === recapTab);
  }, [recapOrders, recapTab]);

  // =========================================================================
  // STATE: MODUL C (Overview Stok & Business Insight DS - Fitur 7 & 12)
  // =========================================================================
  const [stockMaster, setStockMaster] = useState([
    {
      id: 'st-1',
      name: 'Tenda Borneo 4 Person',
      category: 'Tenda Domes',
      brand: 'Consina',
      totalAset: 10,
      ready: 7,
      kotor: 1,
      dicuci: 1,
      rusak: 1,
      diperbaiki: 0,
      diambil: 0,
      price: 45000,
      utilizationRate: '82%',
    },
    {
      id: 'st-2',
      name: 'Carrier Deuter Aircontact 60L',
      category: 'Carrier & Tas',
      brand: 'Deuter',
      totalAset: 8,
      ready: 4,
      kotor: 1,
      dicuci: 1,
      rusak: 0,
      diperbaiki: 1,
      diambil: 1,
      price: 50000,
      utilizationRate: '88%',
    },
    {
      id: 'st-3',
      name: 'Kompor Ultralight Windproof',
      category: 'Alat Masak',
      brand: 'Naturehike',
      totalAset: 15,
      ready: 11,
      kotor: 2,
      dicuci: 1,
      rusak: 1,
      diperbaiki: 0,
      diambil: 0,
      price: 15000,
      utilizationRate: '75%',
    },
    {
      id: 'st-4',
      name: 'Sleeping Bag Dacron Polar',
      category: 'Sleeping Bag',
      brand: 'Eiger',
      totalAset: 20,
      ready: 14,
      kotor: 3,
      dicuci: 2,
      rusak: 1,
      diperbaiki: 0,
      diambil: 0,
      price: 20000,
      utilizationRate: '91%',
    },
  ]);

  const [selectedStockItem, setSelectedStockItem] = useState(stockMaster[0]);

  // Alur kondisi stok sesuai diagram sistem:
  // Kotor -> Cuci -> Dicuci -> Selesai -> Ready
  // Rusak -> Perbaiki -> Diperbaiki -> Selesai -> Ready
  const handleStockFlowTransition = (
    action: 'kotorToCuci' | 'cuciToReady' | 'rusakToPerbaiki' | 'perbaikiToReady'
  ) => {
    const updated = { ...selectedStockItem };

    if (action === 'kotorToCuci') {
      if (updated.kotor > 0) {
        updated.kotor -= 1;
        updated.dicuci += 1;
        showToast('success', `1 unit ${updated.name}: Status berubah Kotor ➔ Dicuci`);
      } else {
        showToast('error', 'Tidak ada unit dengan status Kotor.');
      }
    } else if (action === 'cuciToReady') {
      if (updated.dicuci > 0) {
        updated.dicuci -= 1;
        updated.ready += 1;
        showToast('success', `1 unit ${updated.name}: Selesai Dicuci ➔ Ready Siap Sewa!`);
      } else {
        showToast('error', 'Tidak ada unit yang sedang Dicuci.');
      }
    } else if (action === 'rusakToPerbaiki') {
      if (updated.rusak > 0) {
        updated.rusak -= 1;
        updated.diperbaiki += 1;
        showToast('success', `1 unit ${updated.name}: Status berubah Rusak ➔ Diperbaiki`);
      } else {
        showToast('error', 'Tidak ada unit dengan status Rusak.');
      }
    } else if (action === 'perbaikiToReady') {
      if (updated.diperbaiki > 0) {
        updated.diperbaiki -= 1;
        updated.ready += 1;
        showToast('success', `1 unit ${updated.name}: Servis Selesai ➔ Ready Siap Sewa!`);
      } else {
        showToast('error', 'Tidak ada unit yang sedang Diperbaiki.');
      }
    }

    setSelectedStockItem(updated);
    setStockMaster((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  return (
    <div className="h-screen w-full bg-slate-100 flex flex-col overflow-hidden antialiased text-slate-800 font-sans selection:bg-emerald-100 selection:text-emerald-950">
      
      {/* ===================================================================== */}
      {/* 1. HEADER ATAS (Design System Sabana Theme)                          */}
      {/* ===================================================================== */}
      <header className="h-14 bg-white border-b border-slate-200/80 px-4 sm:px-6 flex items-center justify-between z-30 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-800 to-emerald-950 text-white flex items-center justify-center font-black shadow-xs">
            <Tent className="w-4 h-4 text-emerald-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-slate-900 tracking-tight">
                Sabana Adventure
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                Admin Panel 3-Column
              </span>
            </div>
            <p className="text-[10px] text-slate-400">Sistem Manajemen Rental Alat Outdoor & Camping</p>
          </div>
        </div>

        {/* Global Toast Notification Container */}
        {toast && (
          <div className="animate-in fade-in slide-in-from-top-2 duration-200 flex items-center gap-2 px-3.5 py-1.5 rounded-xl shadow-md text-xs font-semibold border">
            {toast.type === 'loading' && (
              <div className="flex items-center gap-2 bg-slate-900 text-white border-slate-800">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                <span>{toast.message}</span>
              </div>
            )}
            {toast.type === 'success' && (
              <div className="flex items-center gap-2 bg-emerald-900 text-white border-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>{toast.message}</span>
              </div>
            )}
            {toast.type === 'error' && (
              <div className="flex items-center gap-2 bg-rose-900 text-white border-rose-700">
                <XCircle className="w-3.5 h-3.5 text-rose-300" />
                <span>{toast.message}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center gap-3">
          {onSwitchToLogin && (
            <button
              onClick={onSwitchToLogin}
              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
            >
              <LogIn className="w-3.5 h-3.5 text-emerald-700" />
              <span>Login Screen</span>
            </button>
          )}

          <div className="hidden sm:flex items-center gap-2 pl-3 border-l border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-semibold text-slate-700">Gudang Sabana: Siap Operasional</span>
          </div>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* 2. BODY DENGAN SLIM SIDEBAR & 3-KOLOM (h-screen overflow-hidden)     */}
      {/* ===================================================================== */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* A. SIDEBAR NAVIGASI KIRI */}
        <aside className="w-16 bg-white border-r border-slate-200/80 flex flex-col items-center justify-between py-4 z-20 shrink-0">
          <div className="flex flex-col items-center gap-4">
            {/* Menu Navigasi Modul */}
            <nav className="flex flex-col items-center gap-2">
              {/* MODUL INVENTORY: Manajemen Stok Alat (Store Inventory 3-Kolom - Default!) */}
              <button
                onClick={() => {
                  setActiveModule('inventory');
                  showToast('success', 'Beralih ke Manajemen Stok Alat & Inventory Toko.');
                }}
                title="Manajemen Stok Alat & Inventory Toko"
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all group ${
                  activeModule === 'inventory'
                    ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-bold'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                {activeModule === 'inventory' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-700 rounded-r-md" />
                )}
                <Layers className={`w-5 h-5 ${activeModule === 'inventory' ? 'text-emerald-700 stroke-[2.3]' : ''}`} />
                <span className="absolute left-14 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-md">
                  Manajemen Stok Alat
                </span>
              </button>

              {/* MODUL A: Ekstraksi Chat WA AI & Walk-in */}
              <button
                onClick={() => {
                  setActiveModule('module-a');
                  showToast('success', 'Beralih ke Modul Ekstraksi Chat WA AI & Walk-in.');
                }}
                title="Modul A: Ekstraksi Chat WA AI & Walk-in"
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all group ${
                  activeModule === 'module-a'
                    ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-bold'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                {activeModule === 'module-a' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-700 rounded-r-md" />
                )}
                <Bot className={`w-5 h-5 ${activeModule === 'module-a' ? 'text-emerald-700 stroke-[2.3]' : ''}`} />
                <span className="absolute -top-1 -right-1 px-1 py-0.2 text-[8px] font-extrabold bg-emerald-600 text-white rounded-full">
                  AI
                </span>
                <span className="absolute left-14 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-md">
                  Ekstraksi Chat WA AI
                </span>
              </button>

              {/* MODUL B: Rekap Harian Operasional Toko */}
              <button
                onClick={() => {
                  setActiveModule('module-b');
                  showToast('success', 'Beralih ke Modul Rekap Harian Operasional Toko.');
                }}
                title="Modul B: Rekap Harian Operasional Toko (Fitur 5)"
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all group ${
                  activeModule === 'module-b'
                    ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-bold'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                {activeModule === 'module-b' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-700 rounded-r-md" />
                )}
                <Calendar className={`w-5 h-5 ${activeModule === 'module-b' ? 'text-emerald-700 stroke-[2.3]' : ''}`} />
                <span className="absolute left-14 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-md">
                  Rekap Harian Toko
                </span>
              </button>

              {/* MODUL C: Overview Stok & Business Insight DS */}
              <button
                onClick={() => {
                  setActiveModule('module-c');
                  showToast('success', 'Beralih ke Modul Overview Stok & Business Insight DS.');
                }}
                title="Modul C: Overview Stok & Business Insight DS (Fitur 7 & 12)"
                className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all group ${
                  activeModule === 'module-c'
                    ? 'bg-emerald-50 text-emerald-800 shadow-2xs font-bold'
                    : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                }`}
              >
                {activeModule === 'module-c' && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 bg-emerald-700 rounded-r-md" />
                )}
                <BarChart3 className={`w-5 h-5 ${activeModule === 'module-c' ? 'text-emerald-700 stroke-[2.3]' : ''}`} />
                <span className="absolute left-14 px-2.5 py-1 bg-slate-900 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 shadow-md">
                  Overview & Insight DS
                </span>
              </button>
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              onClick={() => showToast('success', 'Hotline Support Sabana: +62 812-3456-7890')}
              title="Bantuan Operasional"
              className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors"
            >
              <Headphones className="w-4 h-4" />
            </button>
            <div className="pt-2 border-t border-slate-200 flex flex-col items-center">
              <div
                title="Admin Toko"
                className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center border border-emerald-400"
              >
                SA
              </div>
            </div>
          </div>
        </aside>

        {/* 3-COLUMN CONTENT WORKSPACE (Split-Panel 3-Kolom) */}
        <main className="flex-1 p-3 sm:p-4 overflow-hidden flex flex-col lg:flex-row gap-4">
          
          {/* =================================================================== */}
          {/* CASE 0: MANAJEMEN STOK ALAT & INVENTORY TOKO (STORE INVENTORY 3-KOLOM) */}
          {/* =================================================================== */}
          {activeModule === 'inventory' && (
            <>
              {/* Kolom 1 (Kiri): Filter Peralatan & Stok */}
              <FilterPanel
                filters={inventoryFilters}
                onUpdateFilters={setInventoryFilters}
                onResetFilters={handleResetFilters}
              />

              {/* Kolom 2 (Tengah): Catalog / Inventory Grid (2-Kolom Cards) */}
              <InventoryGrid
                items={filteredEquipment}
                selectedItem={selectedEquipment}
                onSelectItem={setSelectedEquipment}
                filters={inventoryFilters}
                onUpdateFilters={setInventoryFilters}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                onQuickAction={(action, item) => {
                  if (action === 'maintenance') {
                    handleUpdateCondition('markDirtyToWash');
                  } else {
                    showToast('success', `Aksi cepat "${action}" untuk ${item.name}`);
                  }
                }}
                selectedDate={selectedInventoryDate}
                onDateChange={setSelectedInventoryDate}
              />

              {/* Kolom 3 (Kanan): Detail Alat & Status Sewa */}
              <DetailDrawer
                item={selectedEquipment}
                onUpdateCondition={handleUpdateCondition}
                onSaveChanges={handleSaveInventoryChanges}
              />
            </>
          )}
          
          {/* =================================================================== */}
          {/* CASE 1: MODUL A (EKSTRAKSI CHAT WA AI & WALK-IN)                    */}
          {/* =================================================================== */}
          {activeModule === 'module-a' && (
            <>
              {/* Kolom Tengah (Form Input & AI Perantara - Sub-fitur 3.3 & 4.2) */}
              <section className="flex-1 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs overflow-y-auto flex flex-col justify-between">
                <div className="space-y-4">
                  
                  {/* Top Bar Modul A */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
                          Ekstraksi Chat WhatsApp AI & Walk-in
                        </h1>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Sub-fitur 3.3 & 4.2
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Tempel pesan WhatsApp pelanggan untuk otomatis membuat draf booking terverifikasi.
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {SAMPLE_CHATS.map((sc, i) => (
                        <button
                          key={i}
                          onClick={() => {
                            setRawChatInput(sc.text);
                            showToast('success', `Contoh percakapan "${sc.label}" dimuat.`);
                          }}
                          className="px-2 py-1 text-[11px] rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                        >
                          {sc.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Textarea Percakapan WA Pelanggan */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-800 flex items-center justify-between">
                      <span>Percakapan WhatsApp dari Pelanggan:</span>
                      <span className="text-[10px] text-slate-400 font-normal">Mendukung format chat bebas</span>
                    </label>
                    <textarea
                      rows={4}
                      value={rawChatInput}
                      onChange={(e) => setRawChatInput(e.target.value)}
                      placeholder="Tempel pesan WA di sini..."
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 text-slate-800 leading-relaxed font-mono bg-slate-50/50"
                    />
                    <div className="flex justify-end">
                      <button
                        onClick={handleRunAiExtract}
                        disabled={isAiProcessing}
                        className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-50"
                      >
                        {isAiProcessing ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Mengekstrak dengan AI...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>🤖 Ekstrak Chat dengan AI</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Form Draf Hasil Ekstraksi AI (Sub-fitur 4.2) */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-emerald-700" />
                        Form Draf Hasil Ekstraksi AI (Sub-fitur 4.2)
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded">
                        Tervalidasi Sistem
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nama Pelanggan</label>
                        <input
                          type="text"
                          value={bookingDraft.customerName}
                          onChange={(e) =>
                            setBookingDraft({ ...bookingDraft, customerName: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Nomor WhatsApp</label>
                        <input
                          type="text"
                          value={bookingDraft.customerPhone}
                          onChange={(e) =>
                            setBookingDraft({ ...bookingDraft, customerPhone: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 text-xs font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tanggal Ambil</label>
                        <input
                          type="date"
                          value={bookingDraft.pickupDate}
                          onChange={(e) =>
                            setBookingDraft({ ...bookingDraft, pickupDate: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Tanggal Kembali</label>
                        <input
                          type="date"
                          value={bookingDraft.returnDate}
                          onChange={(e) =>
                            setBookingDraft({ ...bookingDraft, returnDate: e.target.value })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Jenis Jaminan Identitas</label>
                        <select
                          value={bookingDraft.guaranteeType}
                          onChange={(e) =>
                            setBookingDraft({
                              ...bookingDraft,
                              guaranteeType: e.target.value as any,
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 text-xs"
                        >
                          <option value="KTP">KTP Asli (Wajib)</option>
                          <option value="SIM">SIM A/C Asli</option>
                          <option value="Kartu Mahasiswa">Kartu Mahasiswa (KTM)</option>
                          <option value="Paspor">Paspor WNA/Wisatawan</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">Catatan Tambahan Petugas</label>
                        <input
                          type="text"
                          value={bookingDraft.notes || ''}
                          onChange={(e) =>
                            setBookingDraft({ ...bookingDraft, notes: e.target.value })
                          }
                          placeholder="Contoh: Pasak cadangan + gas canister tambahan"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:ring-1 focus:ring-emerald-600 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Tabel Item Disewa */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800">
                        Item Rental Terdeteksi ({bookingDraft.items.length} Barang):
                      </span>
                      <button
                        onClick={() => setIsManualAddOpen(true)}
                        className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>+ Tambah Barang Walk-in Manual</span>
                      </button>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3">Tarif / Hari</th>
                            <th className="py-2 px-3 text-center">Jumlah</th>
                            <th className="py-2 px-3 text-right">Subtotal</th>
                            <th className="py-2 px-3 text-center">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {bookingDraft.items.map((it) => (
                            <tr key={it.id} className="hover:bg-slate-50/60">
                              <td className="py-2.5 px-3">
                                <div className="font-semibold text-slate-800">{it.name}</div>
                                {it.warning && (
                                  <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.2 rounded">
                                    {it.warning}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-slate-600 font-mono">
                                {formatRupiah(it.pricePerDay)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <div className="inline-flex items-center gap-1.5 border border-slate-200 rounded-lg p-0.5 bg-white">
                                  <button
                                    onClick={() => handleUpdateItemQty(it.id, -1)}
                                    className="w-5 h-5 rounded hover:bg-slate-100 flex items-center justify-center font-bold text-slate-600"
                                  >
                                    -
                                  </button>
                                  <span className="w-6 text-center font-bold text-slate-800">{it.qty}</span>
                                  <button
                                    onClick={() => handleUpdateItemQty(it.id, 1)}
                                    className="w-5 h-5 rounded hover:bg-slate-100 flex items-center justify-center font-bold text-slate-600"
                                  >
                                    +
                                  </button>
                                </div>
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono">
                                {formatRupiah(it.qty * it.pricePerDay * rentalDays)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <button
                                  onClick={() => handleRemoveItem(it.id)}
                                  className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors"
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

                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Ekstraksi AI didukung oleh model analitik teks Sabana Adventure</span>
                  <span>Kode Verifikasi Resi Otomatis</span>
                </div>
              </section>

              {/* Kolom Kanan (Ringkasan Draf & Kalkulasi Otomatis - Sub-fitur 13.2) */}
              <aside className="w-full lg:w-80 xl:w-96 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-100">
                    <h2 className="text-sm font-bold text-slate-900">
                      Ringkasan Biaya & Konfirmasi
                    </h2>
                    <p className="text-[11px] text-slate-500">Sub-fitur 13.2: Formula kalkulasi hari kalender sewa</p>
                  </div>

                  {/* Customer Preview Card */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{bookingDraft.customerName}</span>
                      <span className="text-[10px] text-slate-500 font-mono">{bookingDraft.customerPhone}</span>
                    </div>
                    <div className="flex justify-between text-slate-600 text-[11px]">
                      <span>Durasi Sewa:</span>
                      <span className="font-bold text-emerald-800">{rentalDays} Hari Kalender</span>
                    </div>
                    <div className="flex justify-between text-slate-600 text-[11px]">
                      <span>Jaminan:</span>
                      <span className="font-semibold text-slate-800">{bookingDraft.guaranteeType} (Wajib)</span>
                    </div>
                  </div>

                  {/* Kalkulasi Rincian Biaya */}
                  <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80 space-y-2.5 text-xs">
                    <div className="flex justify-between text-slate-700">
                      <span>Subtotal Sewa ({rentalDays} Hari):</span>
                      <span className="font-mono font-semibold">{formatRupiah(costs.subtotal)}</span>
                    </div>

                    {costs.discount > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Diskon Trip Panjang (&ge; 3 Hari):</span>
                        <span className="font-mono font-semibold">-{formatRupiah(costs.discount)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-500 text-[11px]">
                      <span>Biaya Deposit Kebersihan:</span>
                      <span className="font-mono">Rp 0 (Bebas Biaya)</span>
                    </div>

                    <div className="pt-2 border-t border-emerald-200 flex justify-between items-center text-sm">
                      <span className="font-extrabold text-slate-900">Total Biaya Sewa:</span>
                      <span className="font-black text-emerald-900 font-mono text-base">
                        {formatRupiah(costs.total)}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 bg-amber-50 rounded-xl border border-amber-200/70 text-amber-900 text-[11px] leading-tight space-y-1">
                    <div className="font-bold flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                      <span>Aturan Stok Sabana Adventure:</span>
                    </div>
                    <p>
                      Stok alat belum berkurang pada status <strong>Booking</strong>. Stok baru resmi terpotong saat dialihkan ke <strong>Disiapkan</strong> atau <strong>Diambil</strong>.
                    </p>
                  </div>
                </div>

                {/* Tombol Aksi Utama */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <button
                    onClick={handleConfirmDirect}
                    className="w-full py-3 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 active:scale-[0.99] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                  >
                    <Zap className="w-4 h-4 text-emerald-300" />
                    <span>⚡ Konfirmasi Booking Direct (Walk-in)</span>
                  </button>

                  <button
                    onClick={handleSaveDraftBooking}
                    className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>Simpan Draf Booking</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                  </button>
                </div>
              </aside>
            </>
          )}

          {/* =================================================================== */}
          {/* CASE 2: MODUL B (REKAP HARIAN OPERASIONAL TOKO - FITUR 5)            */}
          {/* =================================================================== */}
          {activeModule === 'module-b' && (
            <>
              {/* Kolom Tengah (Tabel Jadwal Operasional & Filter Tab) */}
              <section className="flex-1 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs overflow-y-auto flex flex-col justify-between">
                <div className="space-y-4">
                  {/* Header Modul B */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
                          Rekap Harian Operasional Toko
                        </h1>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800">
                          Fitur 5 Sabana
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Daftar jadwal penyiapan barang, serah terima alat, dan monitoring unit terlambat.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-2xs">
                        <Calendar className="w-3.5 h-3.5 text-slate-500" />
                        <input
                          type="date"
                          value={selectedRecapDate}
                          onChange={(e) => setSelectedRecapDate(e.target.value)}
                          className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                        />
                      </div>

                      <button
                        onClick={() => window.print()}
                        title="Cetak Jadwal Operasional"
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Cetak</span>
                      </button>
                    </div>
                  </div>

                  {/* Tab Kategori: Perlu Disiapkan, Pengambilan, Pengembalian, Terlambat */}
                  <div className="flex border-b border-slate-200 gap-2 overflow-x-auto text-xs">
                    <button
                      onClick={() => setRecapTab('disiapkan')}
                      className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                        recapTab === 'disiapkan'
                          ? 'border-emerald-700 text-emerald-900'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <Package className="w-3.5 h-3.5 text-emerald-700" />
                      <span>📦 Barang Perlu Disiapkan (2)</span>
                    </button>

                    <button
                      onClick={() => setRecapTab('ambil')}
                      className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                        recapTab === 'ambil'
                          ? 'border-emerald-700 text-emerald-900'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <User className="w-3.5 h-3.5 text-blue-700" />
                      <span>🤝 Jadwal Pengambilan Hari Ini (1)</span>
                    </button>

                    <button
                      onClick={() => setRecapTab('kembali')}
                      className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                        recapTab === 'kembali'
                          ? 'border-emerald-700 text-emerald-900'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <RotateCw className="w-3.5 h-3.5 text-purple-700" />
                      <span>🔄 Jadwal Pengembalian Hari Ini (1)</span>
                    </button>

                    <button
                      onClick={() => setRecapTab('terlambat')}
                      className={`pb-2.5 px-3 font-bold border-b-2 transition-all flex items-center gap-1.5 ${
                        recapTab === 'terlambat'
                          ? 'border-rose-600 text-rose-800'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 text-rose-600" />
                      <span>⚠️ Terlambat (1)</span>
                    </button>
                  </div>

                  {/* List Pesanan Sesuai Tab Terpilih */}
                  <div className="space-y-3">
                    {filteredRecapList.map((ord) => (
                      <div
                        key={ord.id}
                        className="p-4 rounded-xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 transition-colors space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-emerald-800 text-xs">
                              {ord.id}
                            </span>
                            <span className="font-bold text-slate-900 text-sm">
                              {ord.customerName}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              ({ord.phone})
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-700 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                              ⏰ {ord.scheduledTime}
                            </span>
                          </div>
                        </div>

                        {/* Items Checklist for Warehouse staff */}
                        <div className="p-3 bg-white rounded-lg border border-slate-100 text-xs space-y-1.5">
                          <div className="text-[10px] uppercase font-bold text-slate-400">
                            Peralatan yang Harus Dicek Pegawai Gudang:
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {ord.items.map((item, idx) => (
                              <label
                                key={idx}
                                className="flex items-center gap-2 text-slate-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  defaultChecked={item.readyInWarehouse}
                                  className="w-3.5 h-3.5 rounded text-emerald-700 accent-emerald-700 cursor-pointer"
                                />
                                <span className="font-medium">
                                  {item.qty}x {item.name}
                                </span>
                              </label>
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs pt-1">
                          <div className="text-slate-500 text-[11px]">
                            Jaminan: <strong className="text-slate-800">{ord.guarantee}</strong> &bull; {ord.note}
                          </div>
                          <div className="font-bold text-slate-900 font-mono">
                            {formatRupiah(ord.total)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center justify-between">
                  <span>Data sinkron otomatis dengan status pesanan di database toko</span>
                  <span>Petugas shift: Budi Santoso</span>
                </div>
              </section>

              {/* Kolom Kanan (Metrik Ringkasan Harian - Fitur 5) */}
              <aside className="w-full lg:w-80 xl:w-96 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-100">
                    <h2 className="text-sm font-bold text-slate-900">
                      Metrik Ringkasan Harian
                    </h2>
                    <p className="text-[11px] text-slate-500">Statistik operasional toko hari ini</p>
                  </div>

                  {/* 3 Kartu Statistik Ringkasan */}
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200">
                      <div className="text-[11px] font-semibold text-blue-800">Total Pesanan Disiapkan</div>
                      <div className="text-2xl font-black text-blue-950 mt-1">12 <span className="text-xs font-normal">Pesanan</span></div>
                      <div className="text-[10px] text-blue-700 mt-0.5">4 kloter pengambilan siang ini</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <div className="text-[11px] font-semibold text-emerald-800">Total Unit di Luar (Diambil)</div>
                      <div className="text-2xl font-black text-emerald-950 mt-1">38 <span className="text-xs font-normal">Unit Alat</span></div>
                      <div className="text-[10px] text-emerald-700 mt-0.5">Tersebar di 9 rombongan pendakian</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
                      <div className="text-[11px] font-semibold text-amber-800">Total Unit Perlu Cuci / Servis</div>
                      <div className="text-2xl font-black text-amber-950 mt-1">7 <span className="text-xs font-normal">Unit</span></div>
                      <div className="text-[10px] text-amber-700 mt-0.5">5 Kotor dicuci + 2 Tenda robek diperbaiki</div>
                    </div>
                  </div>

                  {/* Checklist Instruksi Pegawai */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                    <div className="font-bold text-slate-900">Instruksi Tim Gudang:</div>
                    <ul className="space-y-1.5 text-[11px] text-slate-600 list-disc list-inside">
                      <li>Pastikan semua flysheet tenda diangin-anginkan sebelum dilipat.</li>
                      <li>Tes nyala kompor dan kelengkapan seal karet tabung gas.</li>
                      <li>Periksa kartu identitas asli pelanggan sebelum serah terima.</li>
                    </ul>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button
                    onClick={() => showToast('success', 'Rekap operasional harian berhasil diperbarui.')}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>Konfirmasi Semua Jadwal Hari Ini</span>
                  </button>
                </div>
              </aside>
            </>
          )}

          {/* =================================================================== */}
          {/* CASE 3: MODUL C (OVERVIEW STOK & BUSINESS INSIGHT DS - FITUR 7 & 12)  */}
          {/* =================================================================== */}
          {activeModule === 'module-c' && (
            <>
              {/* Kolom Tengah (Master Data Produk & Insight Data Science - Sub-fitur 12.2) */}
              <section className="flex-1 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs overflow-y-auto flex flex-col justify-between">
                <div className="space-y-5">
                  {/* Top Bar Modul C */}
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <div className="flex items-center gap-2">
                        <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
                          Overview Stok & Business Insight Data Science
                        </h1>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                          Fitur 7 & 12
                        </span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Monitoring master data stok per kondisi dan analisis prediksi kebutuhan (Demand Forecasting).
                      </p>
                    </div>

                    <div className="text-xs text-slate-400 font-mono">
                      Real-time Inventory Engine
                    </div>
                  </div>

                  {/* 3 Metric Cards Ringkasan Stok Real-time */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="text-[11px] font-semibold text-slate-500">Total Aset Keseluruhan</div>
                      <div className="text-2xl font-black text-slate-900 mt-1">128 <span className="text-xs font-normal text-slate-500">Unit</span></div>
                      <div className="text-[10px] text-slate-500 mt-0.5">5 Kategori alat camping</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
                      <div className="text-[11px] font-semibold text-emerald-800">Ready Siap Disewa</div>
                      <div className="text-2xl font-black text-emerald-950 mt-1">94 <span className="text-xs font-normal text-emerald-700">Unit</span></div>
                      <div className="text-[10px] text-emerald-700 mt-0.5">Tingkat ketersediaan 73.4%</div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                      <div className="text-[11px] font-semibold text-indigo-800">Sedang Disewa (Diambil)</div>
                      <div className="text-2xl font-black text-indigo-950 mt-1">24 <span className="text-xs font-normal text-indigo-700">Unit</span></div>
                      <div className="text-[10px] text-indigo-700 mt-0.5">10 Unit dalam cuci/perbaikan</div>
                    </div>
                  </div>

                  {/* Kontainer Visualisasi Data Science (Sub-fitur 12.2 - Demand Forecasting & Estimasi Pendapatan) */}
                  <div className="p-4 rounded-xl bg-gradient-to-br from-slate-900 to-slate-950 text-white shadow-md relative overflow-hidden">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-emerald-400" />
                          <h2 className="text-xs font-bold text-white tracking-wide uppercase">
                            Demand Forecasting & Estimasi Pendapatan Sewa (Sub-fitur 12.2)
                          </h2>
                        </div>
                        <p className="text-[10px] text-slate-300 mt-0.5">
                          Model regresi prediktif demand lonjakan sewa weekend & musim kemarau pendakian.
                        </p>
                      </div>

                      {/* Label Jelas Data Sintetis DS sesuai instruksi */}
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                        🔬 Data Sintetis Model DS Sabana
                      </span>
                    </div>

                    {/* Visual Bar Chart Data Science Simulation */}
                    <div className="grid grid-cols-6 gap-2 pt-2 items-end h-32 border-b border-slate-700 pb-2">
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-emerald-500/40 rounded-t h-16 flex items-end justify-center text-[9px] pb-1 font-mono">
                          65%
                        </div>
                        <span className="text-[9px] text-slate-400">Sen-Rab</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-emerald-500/50 rounded-t h-14 flex items-end justify-center text-[9px] pb-1 font-mono">
                          58%
                        </div>
                        <span className="text-[9px] text-slate-400">Kamis</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-emerald-400 rounded-t h-26 flex items-end justify-center text-[9px] pb-1 font-mono font-bold text-slate-950">
                          96%
                        </div>
                        <span className="text-[9px] text-emerald-300 font-bold">Jumat (Peak)</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-emerald-400 rounded-t h-28 flex items-end justify-center text-[9px] pb-1 font-mono font-bold text-slate-950">
                          100%
                        </div>
                        <span className="text-[9px] text-emerald-300 font-bold">Sabtu (Peak)</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-emerald-500/70 rounded-t h-20 flex items-end justify-center text-[9px] pb-1 font-mono">
                          74%
                        </div>
                        <span className="text-[9px] text-slate-400">Minggu</span>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <div className="w-full bg-teal-500/50 rounded-t h-18 flex items-end justify-center text-[9px] pb-1 font-mono">
                          70%
                        </div>
                        <span className="text-[9px] text-slate-400">Proyeksi</span>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-300">
                      <span>Rekomendasi DS: <strong>Siapkan +6 unit Tenda Borneo ekstra</strong> untuk booking Jumat pagi.</span>
                      <span className="text-emerald-300 font-mono font-bold">Est. Omset Weekend: Rp 6.850.000</span>
                    </div>
                  </div>

                  {/* Tabel Master Data Stok per Kategori */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-800">
                      Pilih Item untuk Kontrol Kondisi Unit:
                    </span>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px]">
                            <th className="py-2 px-3">Nama Alat</th>
                            <th className="py-2 px-3">Kategori</th>
                            <th className="py-2 px-3 text-center">Ready</th>
                            <th className="py-2 px-3 text-center">Kotor</th>
                            <th className="py-2 px-3 text-center">Dicuci</th>
                            <th className="py-2 px-3 text-center">Rusak</th>
                            <th className="py-2 px-3 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {stockMaster.map((item) => (
                            <tr
                              key={item.id}
                              onClick={() => setSelectedStockItem(item)}
                              className={`cursor-pointer transition-colors ${
                                selectedStockItem.id === item.id
                                  ? 'bg-emerald-50/80 font-semibold'
                                  : 'hover:bg-slate-50'
                              }`}
                            >
                              <td className="py-2.5 px-3">
                                <div className="text-slate-900">{item.name}</div>
                                <div className="text-[10px] text-slate-400 font-normal">{item.brand}</div>
                              </td>
                              <td className="py-2.5 px-3 text-slate-600">{item.category}</td>
                              <td className="py-2.5 px-3 text-center font-bold text-emerald-800">
                                {item.ready}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-amber-800">
                                {item.kotor}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-blue-800">
                                {item.dicuci}
                              </td>
                              <td className="py-2.5 px-3 text-center font-bold text-rose-800">
                                {item.rusak}
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <span className="text-[10px] text-emerald-700 underline font-semibold">
                                  Pilih Item &rarr;
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-400">
                  Data master stok terhubung langsung ke katalog pemesanan pelanggan.
                </div>
              </section>

              {/* Kolom Kanan (Kondisi Barang per Item - Sub-fitur 11.3 & Alur Diagram Sistem) */}
              <aside className="w-full lg:w-80 xl:w-96 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  <div className="pb-2 border-b border-slate-100">
                    <h2 className="text-sm font-bold text-slate-900">
                      Kondisi Barang per Item
                    </h2>
                    <p className="text-[11px] text-slate-500">Sub-fitur 11.3 & Alur Perpindahan Kondisi</p>
                  </div>

                  {/* Selected Item Card */}
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="text-sm font-extrabold text-slate-900">{selectedStockItem.name}</div>
                    <div className="text-xs text-slate-500">{selectedStockItem.brand} &bull; {selectedStockItem.category}</div>
                    <div className="text-xs font-bold text-emerald-800 pt-1 font-mono">
                      {formatRupiah(selectedStockItem.price)}/hari
                    </div>
                  </div>

                  {/* 6 Metrik Kondisi Alat Sesuai Diagram Sistem Sabana */}
                  <div className="p-3.5 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span>Metrik Kondisi Alat:</span>
                      <span className="font-mono text-emerald-900">Total: {selectedStockItem.totalAset} Unit</span>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center text-[10px]">
                      <div className="p-2 rounded-lg bg-emerald-100/90 text-emerald-950 font-bold border border-emerald-200">
                        Ready: {selectedStockItem.ready}
                      </div>
                      <div className="p-2 rounded-lg bg-amber-100/90 text-amber-950 font-bold border border-amber-200">
                        Kotor: {selectedStockItem.kotor}
                      </div>
                      <div className="p-2 rounded-lg bg-blue-100/90 text-blue-950 font-bold border border-blue-200">
                        Dicuci: {selectedStockItem.dicuci}
                      </div>
                      <div className="p-2 rounded-lg bg-rose-100/90 text-rose-950 font-bold border border-rose-200">
                        Rusak: {selectedStockItem.rusak}
                      </div>
                      <div className="p-2 rounded-lg bg-purple-100/90 text-purple-950 font-bold border border-purple-200">
                        Diperbaiki: {selectedStockItem.diperbaiki}
                      </div>
                      <div className="p-2 rounded-lg bg-slate-200/80 text-slate-800 font-bold border border-slate-300">
                        Diambil: {selectedStockItem.diambil}
                      </div>
                    </div>
                  </div>

                  {/* Panel Kontrol Perpindahan Kondisi oleh Pegawai Sesuai PDF */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-800 flex items-center justify-between">
                      <span>Alur Penanganan Cuci & Servis:</span>
                      <span className="text-[10px] text-slate-400">Pegawai Toko</span>
                    </div>

                    {/* Alur 1: Cuci */}
                    <div className="p-2.5 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2">
                      <div className="text-[11px] font-bold text-amber-900 flex items-center gap-1.5">
                        <RotateCw className="w-3.5 h-3.5 text-amber-700" />
                        <span>Alur Cuci: Kotor &rarr; Dicuci &rarr; Ready</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleStockFlowTransition('kotorToCuci')}
                          disabled={selectedStockItem.kotor === 0}
                          className="py-1.5 px-2 bg-amber-200/80 hover:bg-amber-300/80 text-amber-950 text-[10px] font-bold rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          Kotor &rarr; Dicuci
                        </button>
                        <button
                          onClick={() => handleStockFlowTransition('cuciToReady')}
                          disabled={selectedStockItem.dicuci === 0}
                          className="py-1.5 px-2 bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          Dicuci &rarr; Ready
                        </button>
                      </div>
                    </div>

                    {/* Alur 2: Servis */}
                    <div className="p-2.5 rounded-xl border border-rose-200 bg-rose-50/60 space-y-2">
                      <div className="text-[11px] font-bold text-rose-900 flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-rose-700" />
                        <span>Alur Perbaikan: Rusak &rarr; Diperbaiki &rarr; Ready</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => handleStockFlowTransition('rusakToPerbaiki')}
                          disabled={selectedStockItem.rusak === 0}
                          className="py-1.5 px-2 bg-rose-200/80 hover:bg-rose-300/80 text-rose-950 text-[10px] font-bold rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          Rusak &rarr; Diperbaiki
                        </button>
                        <button
                          onClick={() => handleStockFlowTransition('perbaikiToReady')}
                          disabled={selectedStockItem.diperbaiki === 0}
                          className="py-1.5 px-2 bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                        >
                          Diperbaiki &rarr; Ready
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <button
                    onClick={() => showToast('success', `Status kondisi ${selectedStockItem.name} berhasil disimpan di database.`)}
                    className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Simpan Perubahan Kondisi Aset</span>
                  </button>
                </div>
              </aside>
            </>
          )}

        </main>
      </div>

      {/* Manual Add Walk-in Modal for Module A */}
      {isManualAddOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Tambah Barang Walk-in Manual</h3>
            <p className="text-xs text-slate-500">Pilih peralatan outdoor yang langsung diambil pelanggan di kasir:</p>
            <div className="space-y-2 pt-1">
              {[
                { name: 'Nesting Cooking Set DS-308', price: 25000 },
                { name: 'Lampu Tenda Camping Retro LED', price: 18000 },
                { name: 'Kompor Ultralight Windproof', price: 15000 },
                { name: 'Flysheet Waterproof 3x4 Meter', price: 20000 },
              ].map((it, idx) => (
                <button
                  key={idx}
                  onClick={() => handleAddManualItem(it.name, it.price)}
                  className="w-full p-2.5 text-left rounded-xl border border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 text-xs flex justify-between items-center transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-slate-800">{it.name}</span>
                  <span className="font-mono text-emerald-800 font-bold">{formatRupiah(it.price)}/hari</span>
                </button>
              ))}
            </div>
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setIsManualAddOpen(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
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

    </div>
  );
};
