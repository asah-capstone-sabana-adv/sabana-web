/**
 * Inventory logic and state management helpers for Sabana Adventure Store Inventory
 */

export interface OutdoorEquipment {
  id: string;
  name: string;
  category:
    | 'Tenda'
    | 'Alat Tidur'
    | 'Carrier & Tas'
    | 'Sepatu & Pakaian'
    | 'Masak & Makan'
    | 'Penerangan'
    | 'Shelter & Camp'
    | 'Furnitur & Aksesori';
  brand: 'Naturehike' | 'Deuter' | 'Consina' | 'Eiger' | 'Arei' | string;
  rentalPricePerDay: number;
  totalStock: number;
  stockReady: number;
  stockPrepared?: number;
  stockInUse: number;
  stockDirty: number;
  stockWashing?: number;
  stockDamaged: number;
  stockRepairing?: number;
  stockDiscarded?: number;
  variants?: string[];
  badge?: 'Diskon' | 'Populer' | 'Favorit' | 'Ready' | 'Siap';
  imageUrl: string;
  rating: number;
  totalRentedCount: number;
  specifications: {
    capacity?: string;
    weight: string;
    material: string;
    waterproof?: string;
    dimensions?: string;
  };
  description: string;
}

export interface InventoryFilterState {
  categories: string[];
  conditions: string[];
  priceRange: [number, number];
  brands: string[];
  searchQuery: string;
  quickTab: 'all' | 'ready' | 'inUse' | 'maintenance';
}

export function getMaintenanceTotal(item: OutdoorEquipment): number {
  return (
    item.stockDirty +
    (item.stockWashing || 0) +
    item.stockDamaged +
    (item.stockRepairing || 0)
  );
}

export function matchesQuickTab(
  item: OutdoorEquipment,
  quickTab: InventoryFilterState['quickTab']
): boolean {
  if (quickTab === 'ready') return item.stockReady > 0;
  if (quickTab === 'inUse') return item.stockInUse > 0;
  if (quickTab === 'maintenance') return getMaintenanceTotal(item) > 0;
  return true;
}

export function filterEquipmentList(
  items: OutdoorEquipment[],
  filters: InventoryFilterState
): OutdoorEquipment[] {
  return items.filter((item) => {
    if (!matchesQuickTab(item, filters.quickTab)) return false;

    // Search query
    if (filters.searchQuery.trim()) {
      const q = filters.searchQuery.toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchBrand = item.brand.toLowerCase().includes(q);
      const matchCategory = item.category.toLowerCase().includes(q);
      const matchVariant = (item.variants || []).some((v) => v.toLowerCase().includes(q));
      if (!matchName && !matchBrand && !matchCategory && !matchVariant) return false;
    }

    // Category filter
    if (filters.categories.length > 0 && !filters.categories.includes(item.category)) {
      return false;
    }

    // Brand filter (supports exact and composite brand labels like "Consina / Rei")
    if (
      filters.brands.length > 0 &&
      !filters.brands.some((b) => {
        const brandLower = item.brand.toLowerCase();
        const targetLower = b.toLowerCase();
        if (targetLower === 'arei') {
          return brandLower.includes('arei') || brandLower.includes('rei');
        }
        return brandLower.includes(targetLower);
      })
    ) {
      return false;
    }

    // Price range filter
    if (item.rentalPricePerDay < filters.priceRange[0] || item.rentalPricePerDay > filters.priceRange[1]) {
      return false;
    }

    // Condition filter (Siap/Ready, Kotor/Dicuci, Rusak/Diperbaiki)
    if (filters.conditions.length > 0) {
      let matchesCondition = false;
      if (
        (filters.conditions.includes('Siap Sewa') ||
          filters.conditions.includes('Ready Sewa')) &&
        item.stockReady > 0
      ) {
        matchesCondition = true;
      }
      if (
        filters.conditions.includes('Kotor / Perlu Cuci') &&
        item.stockDirty + (item.stockWashing || 0) > 0
      ) {
        matchesCondition = true;
      }
      if (
        filters.conditions.includes('Sedang Diperbaiki') &&
        item.stockDamaged + (item.stockRepairing || 0) > 0
      ) {
        matchesCondition = true;
      }
      if (!matchesCondition) return false;
    }

    return true;
  });
}

/**
 * Transitions stock condition between ready, dirty, and damaged
 */
export function transitionStockCondition(
  item: OutdoorEquipment,
  action: 'markDirtyToWash' | 'markDamagedToRepair' | 'markCleanToReady'
): OutdoorEquipment {
  const updated = { ...item };

  if (action === 'markDirtyToWash') {
    if (updated.stockReady > 0) {
      updated.stockReady -= 1;
      updated.stockDirty += 1;
    }
  } else if (action === 'markDamagedToRepair') {
    if (updated.stockReady > 0) {
      updated.stockReady -= 1;
      updated.stockDamaged += 1;
    } else if (updated.stockDirty > 0) {
      updated.stockDirty -= 1;
      updated.stockDamaged += 1;
    }
  } else if (action === 'markCleanToReady') {
    if (updated.stockDirty > 0) {
      updated.stockDirty -= 1;
      updated.stockReady += 1;
    } else if (updated.stockDamaged > 0) {
      updated.stockDamaged -= 1;
      updated.stockReady += 1;
    }
  }

  return updated;
}

/**
 * Enriches live stock items with active Disiapkan (stockPrepared) and Diambil (stockInUse)
 * quantities derived from orders when the backend item snapshot does not split them.
 */
export function syncDetailedStocksWithOrders<
  T extends { id: string; stockReady: number; stockPrepared?: number; stockInUse: number }
>(
  stocks: T[],
  orders: ReadonlyArray<{ status: string; items: ReadonlyArray<{ equipmentId: string; qty: number }> }>
): T[] {
  const preparedById = new Map<string, number>();
  const inUseById = new Map<string, number>();

  for (const order of orders) {
    if (order.status !== 'Disiapkan' && order.status !== 'Diambil') continue;
    const targetMap = order.status === 'Disiapkan' ? preparedById : inUseById;
    for (const item of order.items) {
      if (!item.equipmentId || item.qty <= 0) continue;
      targetMap.set(item.equipmentId, (targetMap.get(item.equipmentId) || 0) + item.qty);
    }
  }

  return stocks.map((stock) => {
    if ((stock.stockPrepared || 0) > 0 || stock.stockInUse > 0) {
      return stock;
    }
    const preparedQty = preparedById.get(stock.id) || 0;
    const inUseQty = inUseById.get(stock.id) || 0;
    if (preparedQty === 0 && inUseQty === 0) {
      return stock;
    }
    return {
      ...stock,
      stockReady: Math.max(0, stock.stockReady - preparedQty - inUseQty),
      stockPrepared: preparedQty,
      stockInUse: inUseQty,
    };
  });
}
