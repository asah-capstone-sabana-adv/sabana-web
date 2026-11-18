import { apiClient } from './client';
import { isMockPublic } from './env';
import { mockInventoryApi } from '../mocks/mockInventory';
import { mockOrdersApi } from '../mocks/mockOrders';
import { toPublicItemDTO } from './mappers';
import type {
  PublicItemDTO,
  PublicItemListResponse,
  PublicOrderCreateInput,
  PublicOrderCreatedDTO,
  PublicOrderResponse,
} from './contracts';

export const publicApi = {
  async getItems(): Promise<PublicItemDTO[]> {
    if (isMockPublic()) {
      const items = await mockInventoryApi.getItems({ activeOnly: true });
      return items.map(toPublicItemDTO);
    }
    const res = await apiClient.get<PublicItemListResponse>('/public/items', {
      params: { limit: 100 },
    });
    return res.data.data;
  },

  async createOrder(
    input: PublicOrderCreateInput
  ): Promise<PublicOrderCreatedDTO> {
    if (isMockPublic()) {
      const order = await mockOrdersApi.createOrder({
        ...input,
        source: 'KATALOG_ONLINE',
      });
      return { id: order.id, status: order.status };
    }
    const res = await apiClient.post<PublicOrderResponse>(
      '/public/orders',
      input
    );
    return res.data.data;
  },
};
