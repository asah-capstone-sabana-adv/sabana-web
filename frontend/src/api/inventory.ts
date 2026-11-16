import { apiClient } from './client';
import { isMockMode } from './env';
import { mockInventoryApi } from '../mocks/mockInventory';
import type {
  CreateEquipmentPayload,
  Equipment,
  EquipmentFilterParams,
  UpdateEquipmentPayload,
} from '../types/inventory';

export const inventoryApi = {
  async getEquipment(params?: EquipmentFilterParams): Promise<Equipment[]> {
    if (isMockMode()) {
      return mockInventoryApi.getEquipment(params);
    }
    const res = await apiClient.get<{ data: Equipment[] }>('/inventory', {
      params,
    });
    return res.data.data;
  },

  async getEquipmentById(id: string): Promise<Equipment | null> {
    if (isMockMode()) {
      return mockInventoryApi.getEquipmentById(id);
    }
    const res = await apiClient.get<{ data: Equipment }>(`/inventory/${id}`);
    return res.data.data;
  },

  async createEquipment(payload: CreateEquipmentPayload): Promise<Equipment> {
    if (isMockMode()) {
      return mockInventoryApi.createEquipment(payload);
    }
    const res = await apiClient.post<{ data: Equipment }>('/inventory', payload);
    return res.data.data;
  },

  async updateEquipment(
    id: string,
    payload: UpdateEquipmentPayload
  ): Promise<Equipment> {
    if (isMockMode()) {
      return mockInventoryApi.updateEquipment(id, payload);
    }
    const res = await apiClient.patch<{ data: Equipment }>(
      `/inventory/${id}`,
      payload
    );
    return res.data.data;
  },

  async toggleActive(id: string): Promise<Equipment> {
    if (isMockMode()) {
      return mockInventoryApi.toggleActive(id);
    }
    const res = await apiClient.patch<{ data: Equipment }>(
      `/inventory/${id}/toggle-active`
    );
    return res.data.data;
  },
};
