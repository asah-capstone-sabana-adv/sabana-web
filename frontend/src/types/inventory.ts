/**
 * Equipment & Inventory Types
 * Sesuai Scope: Alat dapat ditambah, diubah, dinonaktifkan, dicari, dan difilter per kategori.
 */

export type EquipmentCategory =
  | 'Tenda'
  | 'Carrier & Tas'
  | 'Sleeping Gear'
  | 'Masak & Logistik'
  | 'Penerangan'
  | 'Aksesoris';

export interface Equipment {
  id: string;
  name: string;
  category: EquipmentCategory;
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
  totalStock: number;
  pricePerDay: number;
  imageUrl?: string;
  description?: string;
}

export interface UpdateEquipmentPayload {
  name?: string;
  category?: EquipmentCategory;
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
