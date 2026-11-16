/**
 * Inventory logic and state management helpers for Sabana Adventure Store Inventory
 */

export interface OutdoorEquipment {
  id: string;
  name: string;
  category: 'Tenda Domes' | 'Carrier & Tas' | 'Alat Masak & Kompor' | 'Sleeping Bag & Matras' | 'Penerangan / Lighting' | 'Aksesoris Pendakian';
  brand: 'Naturehike' | 'Deuter' | 'Consina' | 'Eiger' | 'Arei';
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
  badge?: 'Diskon' | 'Populer' | 'Favorit' | 'Ready';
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

export function filterEquipmentList(
  items: OutdoorEquipment[],
  filters: InventoryFilterState
): OutdoorEquipment[] {
  return items.filter((item) => {
    const maintenanceTotal =
      item.stockDirty +
      (item.stockWashing || 0) +
      item.stockDamaged +
      (item.stockRepairing || 0);

    // Quick status tab filter
    if (filters.quickTab === 'ready' && item.stockReady === 0) return false;
    if (filters.quickTab === 'inUse' && item.stockInUse === 0) return false;
    if (filters.quickTab === 'maintenance' && maintenanceTotal === 0) return false;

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

    // Brand filter
    if (filters.brands.length > 0 && !filters.brands.includes(item.brand)) {
      return false;
    }

    // Price range filter
    if (item.rentalPricePerDay < filters.priceRange[0] || item.rentalPricePerDay > filters.priceRange[1]) {
      return false;
    }

    // Condition filter (Ready, Kotor/Dicuci, Rusak/Diperbaiki)
    if (filters.conditions.length > 0) {
      let matchesCondition = false;
      if (filters.conditions.includes('Ready Sewa') && item.stockReady > 0) matchesCondition = true;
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
