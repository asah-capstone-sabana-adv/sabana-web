import type { OutdoorEquipment } from '../utils/inventoryLogic';

export const EQUIPMENT_CATEGORIES = [
  'Tenda',
  'Alat Tidur',
  'Carrier & Tas',
  'Sepatu & Pakaian',
  'Masak & Makan',
  'Penerangan',
  'Shelter & Camp',
  'Furnitur & Aksesori',
] as const;

export type EquipmentCategory = (typeof EQUIPMENT_CATEGORIES)[number];

export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
  capacity?: string | null;
  totalStock: number;
  pricePerDay: number;
  isActive: boolean;
  imageUrl?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateEquipmentPayload {
  name: string;
  category: EquipmentCategory;
  capacity?: string | null;
  totalStock: number;
  pricePerDay: number;
  imageUrl?: string;
  description?: string;
}

export interface UpdateEquipmentPayload {
  name?: string;
  category?: EquipmentCategory;
  capacity?: string | null;
  totalStock?: number;
  pricePerDay?: number;
  isActive?: boolean;
  imageUrl?: string;
  description?: string;
}

export interface EquipmentFilterParams {
  category?: EquipmentCategory | 'Semua';
  search?: string;
  activeOnly?: boolean;
}

export type StockCondition = 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI';

export interface StockConditionItem {
  itemId: string;
  name: string;
  condition: StockCondition;
  quantity: number;
  updatedAt: string;
}

export interface DetailedStockItem {
  id: string;
  name: string;
  category: OutdoorEquipment['category'] | string;
  brand: OutdoorEquipment['brand'] | string;
  rentalPricePerDay: number;
  price3Day?: number;
  totalStock: number;
  stockReady: number;
  stockPrepared: number;
  stockInUse: number;
  stockDirty: number;
  stockWashing: number;
  stockDamaged: number;
  stockRepairing: number;
  stockDiscarded?: number;
  variants?: string[];
  badge?: OutdoorEquipment['badge'];
  rating?: number;
  totalRentedCount?: number;
  specifications?: OutdoorEquipment['specifications'];
  description?: string;
  imageUrl?: string;
  isActive?: boolean;
}
