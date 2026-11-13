/**
 * Business logic and state transitions strictly matching the Sabana Adventure System Diagram (Nov 4, 2026).
 *
 * Page 1: Overall System Architecture (Pelanggan & Pegawai Toko)
 * Page 2: Alur Katalog Pelanggan (Cek stok saat ini, keranjang, ajukan booking -> Diajukan + Kode Resi, cek booking resi)
 * Page 3 & 4: Alur Admin Pesanan & Stok (Diajukan -> Booking -> Disiapkan -> Diambil -> Dikembalikan; Ditolak, Dibatalkan)
 * Page 5: Alur Stok per Kondisi (Ready, Disiapkan, Diambil, Kotor, Dicuci, Rusak, Diperbaiki, Afkir) & Overview
 */

export type OrderStatus =
  | 'Diajukan'
  | 'Booking'
  | 'Disiapkan'
  | 'Diambil'
  | 'Dikembalikan'
  | 'Ditolak'
  | 'Dibatalkan';

export type OrderSource = 'katalog' | 'whatsapp-ai' | 'walk-in';

export interface OrderItem {
  id: string;
  equipmentId: string;
  name: string;
  variant?: string; // warna/ukuran
  qty: number;
  pricePerDay: number;
}

export interface ReturnConditionBreakdown {
  equipmentId: string;
  name: string;
  totalQty: number;
  goodQty: number; // kembali ke Ready
  dirtyQty: number; // masuk ke Kotor
  damagedQty: number; // masuk ke Rusak
}

import type { OutdoorEquipment } from './inventoryLogic';

export interface OrderRecord {
  id: string;
  receiptCode: string; // Kode Resi (e.g., SB-RES-8821)
  customerName: string;
  customerPhone: string;
  customerOrigin?: string; // Asal kota (dari katalog)
  pickupDate: string;
  returnDate: string;
  guaranteeType: 'KTP' | 'SIM' | 'Kartu Mahasiswa' | 'Paspor';
  items: OrderItem[];
  status: OrderStatus;
  source: OrderSource;
  totalAmount: number;
  paymentRecorded: boolean; // Pembayaran dicatat saat Diambil (Page 3/4)
  notes?: string;
  originalAiDraftText?: string; // Draf chat asli sebelum dikoreksi pegawai (Page 1 & 3)
  createdAt: string;
  returnConditions?: ReturnConditionBreakdown[];
}

export interface DetailedStockItem {
  id: string;
  name: string;
  category: OutdoorEquipment['category'] | string;
  brand: OutdoorEquipment['brand'] | string;
  rentalPricePerDay: number;
  totalStock: number; // Total Aset
  stockReady: number; // Siap disewa
  stockPrepared: number; // Disiapkan
  stockInUse: number; // Diambil
  stockDirty: number; // Kotor
  stockWashing: number; // Dicuci
  stockDamaged: number; // Rusak
  stockRepairing: number; // Diperbaiki
  stockDiscarded?: number; // Afkir (historis pengurangan total aset)
  variants?: string[]; // Pilihan ukuran atau warna (Page 2, 3, 5)
  badge?: OutdoorEquipment['badge'];
  rating?: number;
  totalRentedCount?: number;
  specifications?: OutdoorEquipment['specifications'];
  description?: string;
  imageUrl?: string;
}

/**
 * Validates that the sum of all active conditions matches the total stock.
 */
export function validateStockConservation(item: DetailedStockItem): boolean {
  const sum =
    item.stockReady +
    item.stockPrepared +
    item.stockInUse +
    item.stockDirty +
    item.stockWashing +
    item.stockDamaged +
    item.stockRepairing;
  return sum === item.totalStock;
}

/**
 * Checks current availability of equipment without date (Page 2: "Cek ketersediaan alat dari stok saat ini, tanpa tanggal")
 */
export function checkEquipmentAvailability(item: DetailedStockItem, requestedQty: number): {
  available: boolean;
  currentReady: number;
  message: string;
} {
  const ready = item.stockReady;
  if (ready >= requestedQty && requestedQty > 0) {
    return {
      available: true,
      currentReady: ready,
      message: `Tersedia ${ready} unit siap sewa`,
    };
  }
  return {
    available: false,
    currentReady: ready,
    message: ready === 0 ? 'Stok sedang kosong' : `Hanya tersisa ${ready} unit siap sewa`,
  };
}

/**
 * Validates order status transitions according to Page 4 of the system diagram:
 * - Diajukan -> Booking (pegawai terima) | Ditolak | Dibatalkan
 * - Booking -> Disiapkan (stok: Ready -> Disiapkan) | Dibatalkan
 * - Disiapkan -> Diambil (stok: Disiapkan -> Diambil, pembayaran dicatat) | Dibatalkan (stok: Disiapkan -> Ready)
 * - Diambil -> Dikembalikan (stok: Diambil -> Ready, Kotor, Rusak per kondisi)
 * - Walk-in: Langsung Diambil (stok: Ready -> Diambil, pembayaran dicatat)
 */
export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  targetStatus: OrderStatus
): boolean {
  if (currentStatus === targetStatus) return true;

  switch (currentStatus) {
    case 'Diajukan':
      return targetStatus === 'Booking' || targetStatus === 'Ditolak' || targetStatus === 'Dibatalkan';
    case 'Booking':
      return targetStatus === 'Disiapkan' || targetStatus === 'Dibatalkan';
    case 'Disiapkan':
      return targetStatus === 'Diambil' || targetStatus === 'Dibatalkan';
    case 'Diambil':
      return targetStatus === 'Dikembalikan';
    case 'Dikembalikan':
    case 'Ditolak':
    case 'Dibatalkan':
      return false; // Terminal states
    default:
      return false;
  }
}

/**
 * Executes an order status transition and adjusts stock accordingly strictly per diagram.
 */
export function executeOrderTransition(
  order: OrderRecord,
  targetStatus: OrderStatus,
  stockItems: DetailedStockItem[],
  returnBreakdown?: ReturnConditionBreakdown[]
): {
  success: boolean;
  order: OrderRecord;
  stockItems: DetailedStockItem[];
  error?: string;
} {
  if (!canTransitionOrderStatus(order.status, targetStatus)) {
    return {
      success: false,
      order,
      stockItems,
      error: `Transisi status tidak valid dari ${order.status} ke ${targetStatus}.`,
    };
  }

  const updatedStocks = stockItems.map((s) => ({ ...s }));
  const updatedOrder = { ...order, status: targetStatus };

  // Case 1: Booking -> Disiapkan (Stok: Ready -> Disiapkan)
  if (order.status === 'Booking' && targetStatus === 'Disiapkan') {
    for (const ordItem of order.items) {
      const stock = updatedStocks.find((s) => s.id === ordItem.equipmentId);
      if (stock) {
        if (stock.stockReady < ordItem.qty) {
          return {
            success: false,
            order,
            stockItems,
            error: `Stok Ready untuk ${stock.name} tidak mencukupi (Tersisa: ${stock.stockReady}, Diperlukan: ${ordItem.qty}).`,
          };
        }
        stock.stockReady -= ordItem.qty;
        stock.stockPrepared += ordItem.qty;
      }
    }
  }

  // Case 2: Disiapkan -> Diambil (Stok: Disiapkan -> Diambil, Pembayaran dicatat)
  else if (order.status === 'Disiapkan' && targetStatus === 'Diambil') {
    for (const ordItem of order.items) {
      const stock = updatedStocks.find((s) => s.id === ordItem.equipmentId);
      if (stock) {
        const moveQty = Math.min(stock.stockPrepared, ordItem.qty);
        stock.stockPrepared -= moveQty;
        stock.stockInUse += moveQty;
      }
    }
    updatedOrder.paymentRecorded = true;
  }

  // Case 3: Disiapkan -> Dibatalkan (Stok: Disiapkan -> Ready)
  else if (order.status === 'Disiapkan' && targetStatus === 'Dibatalkan') {
    for (const ordItem of order.items) {
      const stock = updatedStocks.find((s) => s.id === ordItem.equipmentId);
      if (stock) {
        const returnQty = Math.min(stock.stockPrepared, ordItem.qty);
        stock.stockPrepared -= returnQty;
        stock.stockReady += returnQty;
      }
    }
  }

  // Case 4: Diambil -> Dikembalikan (Stok: Diambil -> Ready, Kotor, Rusak)
  else if (order.status === 'Diambil' && targetStatus === 'Dikembalikan') {
    if (!returnBreakdown || returnBreakdown.length === 0) {
      // Default fallback: semua unit dianggap kembali dengan kondisi Baik (Ready)
      for (const ordItem of order.items) {
        const stock = updatedStocks.find((s) => s.id === ordItem.equipmentId);
        if (stock) {
          const returnQty = Math.min(stock.stockInUse, ordItem.qty);
          stock.stockInUse -= returnQty;
          stock.stockReady += returnQty;
        }
      }
    } else {
      for (const bd of returnBreakdown) {
        const stock = updatedStocks.find((s) => s.id === bd.equipmentId);
        if (stock) {
          const totalReturned = bd.goodQty + bd.dirtyQty + bd.damagedQty;
          stock.stockInUse = Math.max(0, stock.stockInUse - totalReturned);
          stock.stockReady += bd.goodQty;
          stock.stockDirty += bd.dirtyQty;
          stock.stockDamaged += bd.damagedQty;
        }
      }
      updatedOrder.returnConditions = returnBreakdown;
    }
  }

  // Walk-in direct creation: Ready -> Diambil
  // Handled when creating new Walk-in order

  return {
    success: true,
    order: updatedOrder,
    stockItems: updatedStocks,
  };
}

/**
 * Creates a walk-in order directly in status "Diambil" with Ready -> Diambil stock shift.
 */
export function createWalkInDirectOrder(
  newOrder: Omit<OrderRecord, 'id' | 'receiptCode' | 'status' | 'source' | 'paymentRecorded' | 'createdAt'>,
  stockItems: DetailedStockItem[]
): {
  success: boolean;
  order?: OrderRecord;
  stockItems: DetailedStockItem[];
  error?: string;
} {
  const updatedStocks = stockItems.map((s) => ({ ...s }));

  // Check and deduct stock from Ready -> Diambil
  for (const item of newOrder.items) {
    const stock = updatedStocks.find((s) => s.id === item.equipmentId);
    if (stock) {
      if (stock.stockReady < item.qty) {
        return {
          success: false,
          stockItems,
          error: `Stok Ready ${stock.name} tidak cukup untuk Walk-in langsung (Sisa: ${stock.stockReady}).`,
        };
      }
      stock.stockReady -= item.qty;
      stock.stockInUse += item.qty;
    }
  }

  const receiptCode = `SB-WKN-${Math.floor(1000 + Math.random() * 9000)}`;
  const orderRecord: OrderRecord = {
    ...newOrder,
    id: `ord-${Date.now()}`,
    receiptCode,
    status: 'Diambil',
    source: 'walk-in',
    paymentRecorded: true,
    createdAt: new Date().toISOString(),
  };

  return {
    success: true,
    order: orderRecord,
    stockItems: updatedStocks,
  };
}

/**
 * Creates an online catalog booking order in status "Diajukan" (Stok belum berubah per diagram).
 */
export function createCustomerCatalogOrder(
  data: {
    customerName: string;
    customerPhone: string;
    customerOrigin: string;
    pickupDate: string;
    returnDate: string;
    guaranteeType: 'KTP' | 'SIM' | 'Kartu Mahasiswa' | 'Paspor';
    items: OrderItem[];
    notes?: string;
    totalAmount: number;
  }
): OrderRecord {
  const receiptCode = `SB-RES-${Math.floor(1000 + Math.random() * 9000)}`;
  return {
    id: `ord-cat-${Date.now()}`,
    receiptCode,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerOrigin: data.customerOrigin,
    pickupDate: data.pickupDate,
    returnDate: data.returnDate,
    guaranteeType: data.guaranteeType,
    items: data.items,
    status: 'Diajukan',
    source: 'katalog',
    totalAmount: data.totalAmount,
    paymentRecorded: false,
    notes: data.notes,
    createdAt: new Date().toISOString(),
  };
}

/**
 * Equipment condition workflows per Diagram Page 3 & 5:
 * - Kotor -> [Cuci] -> Dicuci -> [Selesai] -> Ready
 * - Rusak -> [Perbaiki] -> Diperbaiki -> [Selesai] -> Ready
 * - Kotor/Rusak -> [Afkir] -> Afkir (mengurangi Total Aset)
 */
export function transitionEquipmentCondition(
  item: DetailedStockItem,
  action: 'kotorToCuci' | 'cuciToReady' | 'rusakToPerbaiki' | 'perbaikiToReady' | 'afkirKotor' | 'afkirRusak'
): DetailedStockItem {
  const updated = { ...item };

  if (action === 'kotorToCuci') {
    if (updated.stockDirty > 0) {
      updated.stockDirty -= 1;
      updated.stockWashing += 1;
    }
  } else if (action === 'cuciToReady') {
    if (updated.stockWashing > 0) {
      updated.stockWashing -= 1;
      updated.stockReady += 1;
    }
  } else if (action === 'rusakToPerbaiki') {
    if (updated.stockDamaged > 0) {
      updated.stockDamaged -= 1;
      updated.stockRepairing += 1;
    }
  } else if (action === 'perbaikiToReady') {
    if (updated.stockRepairing > 0) {
      updated.stockRepairing -= 1;
      updated.stockReady += 1;
    }
  } else if (action === 'afkirKotor') {
    if (updated.stockDirty > 0) {
      updated.stockDirty -= 1;
      updated.totalStock -= 1;
      updated.stockDiscarded = (updated.stockDiscarded || 0) + 1;
    }
  } else if (action === 'afkirRusak') {
    if (updated.stockDamaged > 0) {
      updated.stockDamaged -= 1;
      updated.totalStock -= 1;
      updated.stockDiscarded = (updated.stockDiscarded || 0) + 1;
    }
  }

  return updated;
}

/**
 * Updates Total Aset (add new units or reduce ready units) while preserving stock conservation
 * per Diagram Page 3 & 5 ("Update barang -> stok: tambah atau kurangi total asset").
 */
export function adjustTotalStockAsset(
  item: DetailedStockItem,
  delta: number
): {
  success: boolean;
  item: DetailedStockItem;
  error?: string;
} {
  if (delta === 0) {
    return { success: true, item };
  }

  if (delta > 0) {
    return {
      success: true,
      item: {
        ...item,
        totalStock: item.totalStock + delta,
        stockReady: item.stockReady + delta,
      },
    };
  }

  const reduction = Math.abs(delta);
  if (item.stockReady < reduction) {
    return {
      success: false,
      item,
      error: `Tidak dapat mengurangi ${reduction} unit karena stok Ready hanya tersisa ${item.stockReady} unit.`,
    };
  }

  return {
    success: true,
    item: {
      ...item,
      totalStock: item.totalStock - reduction,
      stockReady: item.stockReady - reduction,
    },
  };
}

/**
 * Maps Single-Source-of-Truth DetailedStockItem[] to OutdoorEquipment[] for Inventory Grid / FilterPanel / Mobile.
 */
export function toOutdoorEquipmentList(stocks: DetailedStockItem[]): OutdoorEquipment[] {
  const validCategories: OutdoorEquipment['category'][] = [
    'Tenda Domes',
    'Carrier & Tas',
    'Alat Masak & Kompor',
    'Sleeping Bag & Matras',
    'Penerangan / Lighting',
    'Aksesoris Pendakian',
  ];
  const validBrands: OutdoorEquipment['brand'][] = [
    'Naturehike',
    'Deuter',
    'Consina',
    'Eiger',
    'Arei',
  ];

  return stocks.map((s) => ({
    id: s.id,
    name: s.name,
    category: (validCategories.includes(s.category as OutdoorEquipment['category'])
      ? s.category
      : 'Tenda Domes') as OutdoorEquipment['category'],
    brand: (validBrands.includes(s.brand as OutdoorEquipment['brand'])
      ? s.brand
      : 'Naturehike') as OutdoorEquipment['brand'],
    rentalPricePerDay: s.rentalPricePerDay,
    totalStock: s.totalStock,
    stockReady: s.stockReady,
    stockPrepared: s.stockPrepared,
    stockInUse: s.stockInUse,
    stockDirty: s.stockDirty,
    stockWashing: s.stockWashing,
    stockDamaged: s.stockDamaged,
    stockRepairing: s.stockRepairing,
    stockDiscarded: s.stockDiscarded,
    variants: s.variants,
    badge: s.badge || 'Ready',
    imageUrl: s.imageUrl || '/assets/products/tenda_catalog.jpg',
    rating: s.rating ?? 4.8,
    totalRentedCount: s.totalRentedCount ?? 0,
    specifications: s.specifications || {
      weight: '1.5 kg',
      material: 'Outdoor Grade Ripstop',
    },
    description:
      s.description ||
      'Peralatan rental outdoor standar Sabana Adventure dengan kontrol kebersihan gudang.',
  }));
}

export interface DailyRecapSummary {
  disiapkan: OrderRecord[];
  ambil: OrderRecord[];
  kembali: OrderRecord[];
  terlambat: OrderRecord[];
  totalPreparedOrders: number;
  totalUnitsOut: number;
  totalMaintenanceUnits: number;
  dirtyWashingUnits: number;
  damagedRepairUnits: number;
}

/**
 * Computes Modul B (Rekap Harian) dynamically from Orders & Stock per Condition (Diagram Page 3 & 5).
 */
export function computeDailyRecap(
  orders: OrderRecord[],
  stocks: DetailedStockItem[],
  referenceDate: string
): DailyRecapSummary {
  const disiapkan = orders.filter(
    (o) => o.status === 'Booking' || o.status === 'Disiapkan'
  );
  const ambil = orders.filter(
    (o) =>
      (o.status === 'Booking' || o.status === 'Disiapkan') &&
      o.pickupDate <= referenceDate
  );
  const kembali = orders.filter(
    (o) => o.status === 'Diambil' && o.returnDate >= referenceDate
  );
  const terlambat = orders.filter(
    (o) => o.status === 'Diambil' && o.returnDate < referenceDate
  );

  const totalUnitsOut = stocks.reduce((acc, s) => acc + s.stockInUse, 0);
  const dirtyWashingUnits = stocks.reduce(
    (acc, s) => acc + s.stockDirty + s.stockWashing,
    0
  );
  const damagedRepairUnits = stocks.reduce(
    (acc, s) => acc + s.stockDamaged + s.stockRepairing,
    0
  );

  return {
    disiapkan,
    ambil,
    kembali,
    terlambat,
    totalPreparedOrders: disiapkan.length,
    totalUnitsOut,
    totalMaintenanceUnits: dirtyWashingUnits + damagedRepairUnits,
    dirtyWashingUnits,
    damagedRepairUnits,
  };
}

export interface InventoryOverviewSummary {
  totalAsset: number;
  totalReady: number;
  totalPrepared: number;
  totalInUse: number;
  totalDirty: number;
  totalWashing: number;
  totalDamaged: number;
  totalRepairing: number;
  totalMaintenance: number;
  totalDiscarded: number;
  availabilityRate: number;
  totalActiveRevenue: number;
  recordedRevenue: number;
  activeOrderCount: number;
  expenseAvailable: boolean;
  expenseNote: string;
}

/**
 * Computes Modul C (Overview Master Data & Business Insight) dynamically from Stocks & Orders (Diagram Page 3 & 5).
 */
export function computeInventoryOverview(
  stocks: DetailedStockItem[],
  orders: OrderRecord[]
): InventoryOverviewSummary {
  const totalAsset = stocks.reduce((acc, s) => acc + s.totalStock, 0);
  const totalReady = stocks.reduce((acc, s) => acc + s.stockReady, 0);
  const totalPrepared = stocks.reduce((acc, s) => acc + s.stockPrepared, 0);
  const totalInUse = stocks.reduce((acc, s) => acc + s.stockInUse, 0);
  const totalDirty = stocks.reduce((acc, s) => acc + s.stockDirty, 0);
  const totalWashing = stocks.reduce((acc, s) => acc + s.stockWashing, 0);
  const totalDamaged = stocks.reduce((acc, s) => acc + s.stockDamaged, 0);
  const totalRepairing = stocks.reduce((acc, s) => acc + s.stockRepairing, 0);
  const totalDiscarded = stocks.reduce((acc, s) => acc + (s.stockDiscarded || 0), 0);
  const totalMaintenance = totalDirty + totalWashing + totalDamaged + totalRepairing;

  const validOrders = orders.filter(
    (o) => o.status !== 'Ditolak' && o.status !== 'Dibatalkan'
  );
  const totalActiveRevenue = validOrders.reduce((acc, o) => acc + o.totalAmount, 0);
  const recordedRevenue = validOrders
    .filter((o) => o.paymentRecorded)
    .reduce((acc, o) => acc + o.totalAmount, 0);

  return {
    totalAsset,
    totalReady,
    totalPrepared,
    totalInUse,
    totalDirty,
    totalWashing,
    totalDamaged,
    totalRepairing,
    totalMaintenance,
    totalDiscarded,
    availabilityRate: totalAsset > 0 ? Number(((totalReady / totalAsset) * 100).toFixed(1)) : 0,
    totalActiveRevenue,
    recordedRevenue,
    activeOrderCount: validOrders.length,
    expenseAvailable: false,
    expenseNote: 'Sumber data pengeluaran belum tersedia',
  };
}
