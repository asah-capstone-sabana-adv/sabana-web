import { apiClient } from './client';
import { isMockOrders } from './env';

export interface ExportedOrderItemDTO {
  id_alat: number;
  ukuran: string | null;
  jumlah_sewa: number;
  subtotal: number;
  item_id: number;
  size: string | null;
  quantity: number;
}

export interface ExportedOrderDTO {
  id_pesanan: string;
  sumber_pesanan: string;
  status_sewa: string;
  asal_wilayah: string;
  metode_bayar: string;
  tanggal_ambil: string;
  tanggal_kembali: string;
  total_biaya: number;
  item_pesanan: ExportedOrderItemDTO[];
  order_id: string;
  source: string;
  status: string;
  customer_origin: string;
  payment_method: string;
  pickup_date: string;
  return_date: string;
  rental_days: number;
  total_cost: number;
  created_at: string;
  items: ExportedOrderItemDTO[];
}

export interface ExportOrdersResponseDTO {
  data: ExportedOrderDTO[];
  meta: {
    total_records: number;
    exported_at: string;
  };
}

export interface ExportOrdersFilter {
  startDate?: string;
  endDate?: string;
}

export const exportsApi = {
  /**
   * Mengambil dataset pesanan tanpa identitas pelanggan melalui Backend (`GET /api/v1/exports/orders`).
   */
  async exportOrders(filter: ExportOrdersFilter = {}): Promise<ExportOrdersResponseDTO> {
    if (isMockOrders()) {
      const { ordersApi } = await import('./orders');
      const orders = await ordersApi.getOrders();
      const exported: ExportedOrderDTO[] = orders.map((o) => {
        const mappedItems: ExportedOrderItemDTO[] = o.items.map((it) => ({
          id_alat: Number(it.equipmentId) || 0,
          ukuran: it.size || null,
          jumlah_sewa: it.qty,
          subtotal: Math.round(it.subtotal ?? it.pricePerDay * it.qty * o.rentalDays),
          item_id: Number(it.equipmentId) || 0,
          size: it.size || null,
          quantity: it.qty,
        }));
        return {
          id_pesanan: o.id,
          sumber_pesanan: o.source,
          status_sewa: o.status,
          asal_wilayah: o.customerOrigin,
          metode_bayar: o.paymentMethod,
          tanggal_ambil: o.pickupDate,
          tanggal_kembali: o.returnDate,
          total_biaya: Math.round(o.totalAmount),
          item_pesanan: mappedItems,
          order_id: o.id,
          source: o.source,
          status: o.status,
          customer_origin: o.customerOrigin,
          payment_method: o.paymentMethod,
          pickup_date: o.pickupDate,
          return_date: o.returnDate,
          rental_days: o.rentalDays,
          total_cost: Math.round(o.totalAmount),
          created_at: o.createdAt,
          items: mappedItems,
        };
      });
      return {
        data: exported,
        meta: {
          total_records: exported.length,
          exported_at: new Date().toISOString(),
        },
      };
    }

    const params: Record<string, string> = {};
    if (filter.startDate) params.start_date = filter.startDate;
    if (filter.endDate) params.end_date = filter.endDate;

    const res = await apiClient.get<ExportOrdersResponseDTO>('/exports/orders', { params });
    return {
      data: Array.isArray(res.data?.data) ? res.data.data : [],
      meta: res.data?.meta ?? {
        total_records: Array.isArray(res.data?.data) ? res.data.data.length : 0,
        exported_at: new Date().toISOString(),
      },
    };
  },
};
