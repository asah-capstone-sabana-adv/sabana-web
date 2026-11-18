import type { OutdoorEquipment } from './inventoryLogic';
import type { DetailedStockItem } from '../types/inventory';
import type {
  GuaranteeType,
  OrderItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  ReturnConditionBreakdown,
} from '../types/order';

export type {
  DetailedStockItem,
  GuaranteeType,
  OrderItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  ReturnConditionBreakdown,
};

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

export function checkEquipmentAvailability(
  item: DetailedStockItem,
  requestedQty: number
): {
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
    message:
      ready === 0
        ? 'Stok sedang kosong'
        : `Hanya tersisa ${ready} unit siap sewa`,
  };
}

export function canTransitionOrderStatus(
  currentStatus: OrderStatus,
  targetStatus: OrderStatus
): boolean {
  if (currentStatus === targetStatus) return true;
  if (currentStatus === 'Diajukan') {
    return (
      targetStatus === 'Disiapkan' ||
      targetStatus === 'Diambil' ||
      targetStatus === 'Batal'
    );
  }
  if (currentStatus === 'Disiapkan') {
    return targetStatus === 'Diambil' || targetStatus === 'Batal';
  }
  if (currentStatus === 'Diambil') {
    return targetStatus === 'Dikembalikan';
  }
  return false;
}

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

  if (order.status === targetStatus) {
    return { success: true, order, stockItems };
  }

  const updatedStocks = stockItems.map((stock) => ({ ...stock }));
  const updatedOrder: OrderRecord = {
    ...order,
    status: targetStatus,
    updatedAt: new Date().toISOString(),
  };

  if (
    (order.status === 'Diajukan' || order.status === 'Disiapkan') &&
    targetStatus === 'Diambil'
  ) {
    for (const ordItem of order.items) {
      const stock = updatedStocks.find((entry) => entry.id === ordItem.equipmentId);
      if (!stock) {
        return {
          success: false,
          order,
          stockItems,
          error: `Data stok ${ordItem.name} tidak ditemukan.`,
        };
      }
      if (stock.stockReady < ordItem.qty) {
        return {
          success: false,
          order,
          stockItems,
          error: `Stok siap sewa ${stock.name} tidak mencukupi (Sisa: ${stock.stockReady}, Diperlukan: ${ordItem.qty}).`,
        };
      }
    }

    for (const ordItem of order.items) {
      const stock = updatedStocks.find((entry) => entry.id === ordItem.equipmentId)!;
      stock.stockReady -= ordItem.qty;
      stock.stockInUse += ordItem.qty;
    }
    updatedOrder.paymentRecorded = true;
    updatedOrder.collateralStatus = 'DITAHAN';
  }

  if (
    (order.status === 'Diajukan' || order.status === 'Disiapkan') &&
    targetStatus === 'Batal'
  ) {
    updatedOrder.collateralStatus = 'DIKEMBALIKAN';
  }

  if (order.status === 'Diambil' && targetStatus === 'Dikembalikan') {
    const breakdown =
      returnBreakdown && returnBreakdown.length > 0
        ? returnBreakdown
        : order.items.map((item) => ({
            equipmentId: item.equipmentId,
            orderItemId: item.orderItemId,
            name: item.name,
            totalQty: item.qty,
            goodQty: item.qty,
            dirtyQty: 0,
            damagedQty: 0,
          }));

    for (const line of breakdown) {
      const stock = updatedStocks.find((entry) => entry.id === line.equipmentId);
      if (!stock) continue;
      const returned = line.goodQty + line.dirtyQty + line.damagedQty;
      stock.stockInUse = Math.max(0, stock.stockInUse - returned);
      stock.stockReady += line.goodQty;
      stock.stockDirty += line.dirtyQty;
      stock.stockDamaged += line.damagedQty;
    }
    updatedOrder.returnConditions = breakdown;
    updatedOrder.collateralStatus = 'DIKEMBALIKAN';
  }

  return {
    success: true,
    order: updatedOrder,
    stockItems: updatedStocks,
  };
}

export interface WalkInOrderInput {
  customerName: string;
  customerPhone: string;
  customerOrigin?: string;
  pickupDate: string;
  returnDate: string;
  guaranteeType?: GuaranteeType;
  paymentMethod?: PaymentMethod;
  items: OrderItem[];
  totalAmount?: number;
  notes?: string;
  originalAiDraftText?: string;
}

export function createWalkInDirectOrder(
  newOrder: WalkInOrderInput,
  stockItems: DetailedStockItem[]
): {
  success: boolean;
  order?: OrderRecord;
  stockItems: DetailedStockItem[];
  error?: string;
} {
  for (const item of newOrder.items) {
    const stock = stockItems.find((entry) => entry.id === item.equipmentId);
    if (!stock) {
      return {
        success: false,
        stockItems,
        error: `Data stok ${item.name} tidak ditemukan.`,
      };
    }
    if (stock.stockReady < item.qty) {
      return {
        success: false,
        stockItems,
        error: `Stok Ready ${stock.name} tidak cukup (Sisa: ${stock.stockReady}).`,
      };
    }
  }

  const now = new Date().toISOString();
  const order: OrderRecord = {
    id: `ord-${Date.now()}`,
    receiptCode: `SB-WKN-${Math.floor(1000 + Math.random() * 9000)}`,
    customerName: newOrder.customerName,
    customerPhone: newOrder.customerPhone,
    customerOrigin: newOrder.customerOrigin || 'Jogja',
    pickupDate: newOrder.pickupDate,
    returnDate: newOrder.returnDate,
    rentalDays: 1,
    paymentMethod: newOrder.paymentMethod || 'Tunai',
    items: newOrder.items,
    totalAmount:
      newOrder.totalAmount ??
      newOrder.items.reduce(
        (sum, item) => sum + item.pricePerDay * item.qty,
        0
      ),
    status: 'Diajukan',
    source: 'offline-walkin',
    guaranteeType: newOrder.guaranteeType,
    notes: newOrder.notes,
    originalAiDraftText: newOrder.originalAiDraftText,
    paymentRecorded: false,
    createdAt: now,
    updatedAt: now,
  };

  return {
    success: true,
    order,
    stockItems,
  };
}

export function createCustomerCatalogOrder(data: {
  customerName: string;
  customerPhone: string;
  customerOrigin: string;
  pickupDate: string;
  returnDate: string;
  guaranteeType?: GuaranteeType;
  items: OrderItem[];
  notes?: string;
  totalAmount: number;
}): OrderRecord {
  const now = new Date().toISOString();
  return {
    id: `ord-cat-${Date.now()}`,
    receiptCode: `SB-RES-${Math.floor(1000 + Math.random() * 9000)}`,
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    customerOrigin: data.customerOrigin,
    pickupDate: data.pickupDate,
    returnDate: data.returnDate,
    rentalDays: 1,
    paymentMethod: 'Tunai',
    items: data.items,
    totalAmount: data.totalAmount,
    status: 'Diajukan',
    source: 'katalog-online',
    guaranteeType: data.guaranteeType,
    notes: data.notes,
    paymentRecorded: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function transitionEquipmentCondition(
  item: DetailedStockItem,
  action:
    | 'kotorToCuci'
    | 'cuciToReady'
    | 'rusakToPerbaiki'
    | 'perbaikiToReady'
    | 'afkirKotor'
    | 'afkirRusak'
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
      error: `Tidak dapat mengurangi ${reduction} unit karena stok siap sewa hanya tersisa ${item.stockReady} unit.`,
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

function normalizeOutdoorCategory(raw: string): OutdoorEquipment['category'] {
  const validCategories: OutdoorEquipment['category'][] = [
    'Tenda',
    'Alat Tidur',
    'Carrier & Tas',
    'Sepatu & Pakaian',
    'Masak & Makan',
    'Penerangan',
    'Shelter & Camp',
    'Furnitur & Aksesori',
  ];
  if (validCategories.includes(raw as OutdoorEquipment['category'])) {
    return raw as OutdoorEquipment['category'];
  }
  const lower = raw.toLowerCase();
  if (lower.includes('tenda')) return 'Tenda';
  if (lower.includes('tidur') || lower.includes('sleeping') || lower.includes('matras')) return 'Alat Tidur';
  if (lower.includes('carrier') || lower.includes('tas')) return 'Carrier & Tas';
  if (lower.includes('sepatu') || lower.includes('pakaian') || lower.includes('jaket')) return 'Sepatu & Pakaian';
  if (lower.includes('masak') || lower.includes('makan') || lower.includes('kompor')) return 'Masak & Makan';
  if (lower.includes('penerangan') || lower.includes('lighting') || lower.includes('lampu')) return 'Penerangan';
  if (lower.includes('shelter') || lower.includes('camp') || lower.includes('hammock')) return 'Shelter & Camp';
  return 'Furnitur & Aksesori';
}

export function toOutdoorEquipmentList(
  stocks: DetailedStockItem[]
): OutdoorEquipment[] {
  const validBrands: OutdoorEquipment['brand'][] = [
    'Naturehike',
    'Deuter',
    'Consina',
    'Eiger',
    'Arei',
  ];

  return stocks.map((stock) => ({
    id: stock.id,
    name: stock.name,
    category: normalizeOutdoorCategory(stock.category),
    brand: (validBrands.includes(stock.brand as OutdoorEquipment['brand'])
      ? stock.brand
      : 'Naturehike') as OutdoorEquipment['brand'],
    rentalPricePerDay: stock.rentalPricePerDay,
    totalStock: stock.totalStock,
    stockReady: stock.stockReady,
    stockPrepared: stock.stockPrepared,
    stockInUse: stock.stockInUse,
    stockDirty: stock.stockDirty,
    stockWashing: stock.stockWashing,
    stockDamaged: stock.stockDamaged,
    stockRepairing: stock.stockRepairing,
    stockDiscarded: stock.stockDiscarded,
    variants: stock.variants,
    badge: stock.badge || 'Siap',
    imageUrl: stock.imageUrl || '/assets/products/tenda_catalog.jpg',
    rating: stock.rating ?? 4.8,
    totalRentedCount: stock.totalRentedCount ?? 0,
    specifications: stock.specifications || {
      weight: '1.5 kg',
      material: 'Outdoor Grade Ripstop',
    },
    description:
      stock.description ||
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

export function computeDailyRecap(
  orders: OrderRecord[],
  stocks: DetailedStockItem[],
  referenceDate: string
): DailyRecapSummary {
  const disiapkan = orders.filter(
    (order) =>
      (order.status === 'Diajukan' || order.status === 'Disiapkan') &&
      order.pickupDate <= referenceDate
  );
  const ambil = orders.filter(
    (order) =>
      (order.status === 'Diajukan' ||
        order.status === 'Disiapkan' ||
        order.status === 'Diambil' ||
        order.status === 'Dikembalikan') &&
      order.pickupDate <= referenceDate
  );
  const kembali = orders.filter(
    (order) =>
      (order.status === 'Diambil' || order.status === 'Dikembalikan') &&
      order.returnDate === referenceDate
  );
  const terlambat = orders.filter(
    (order) => order.status === 'Diambil' && order.returnDate < referenceDate
  );

  const totalUnitsOut = stocks.reduce((sum, stock) => sum + stock.stockInUse, 0);
  const dirtyWashingUnits = stocks.reduce(
    (sum, stock) => sum + stock.stockDirty + stock.stockWashing,
    0
  );
  const damagedRepairUnits = stocks.reduce(
    (sum, stock) => sum + stock.stockDamaged + stock.stockRepairing,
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

export function computeInventoryOverview(
  stocks: DetailedStockItem[],
  orders: OrderRecord[]
): InventoryOverviewSummary {
  const totalAsset = stocks.reduce((sum, stock) => sum + stock.totalStock, 0);
  const totalReady = stocks.reduce((sum, stock) => sum + stock.stockReady, 0);
  const totalPrepared = stocks.reduce((sum, stock) => sum + stock.stockPrepared, 0);
  const totalInUse = stocks.reduce((sum, stock) => sum + stock.stockInUse, 0);
  const totalDirty = stocks.reduce((sum, stock) => sum + stock.stockDirty, 0);
  const totalWashing = stocks.reduce((sum, stock) => sum + stock.stockWashing, 0);
  const totalDamaged = stocks.reduce((sum, stock) => sum + stock.stockDamaged, 0);
  const totalRepairing = stocks.reduce((sum, stock) => sum + stock.stockRepairing, 0);
  const totalDiscarded = stocks.reduce(
    (sum, stock) => sum + (stock.stockDiscarded || 0),
    0
  );
  const totalMaintenance =
    totalDirty + totalWashing + totalDamaged + totalRepairing;

  const validOrders = orders.filter((order) => order.status !== 'Batal');
  const totalActiveRevenue = validOrders.reduce(
    (sum, order) => sum + order.totalAmount,
    0
  );
  const recordedRevenue = validOrders
    .filter((order) => order.paymentRecorded)
    .reduce((sum, order) => sum + order.totalAmount, 0);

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
    availabilityRate:
      totalAsset > 0
        ? Number(((totalReady / totalAsset) * 100).toFixed(1))
        : 0,
    totalActiveRevenue,
    recordedRevenue,
    activeOrderCount: validOrders.length,
    expenseAvailable: false,
    expenseNote: 'Sumber data pengeluaran belum tersedia',
  };
}
