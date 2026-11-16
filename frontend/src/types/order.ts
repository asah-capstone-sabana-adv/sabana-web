/**
 * Order Management Types
 * FAKTA SCOPE:
 * - 5 Status: Booking, Diambil, Dikembalikan, Selesai, Batal
 * - Batal hanya diizinkan dari status Booking
 * - Walk-in dan WhatsApp chat langsung berstatus Booking
 * - Form pesanan: nama, nomor WhatsApp, asal wilayah, tanggal ambil, tanggal kembali, metode bayar, pemilih alat & jumlah, catatan.
 */

export type OrderStatus = 'Booking' | 'Diambil' | 'Dikembalikan' | 'Selesai' | 'Batal';

export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS';

export type GuaranteeType = 'KTP' | 'SIM' | 'KTM' | 'Paspor' | 'Lainnya';

export interface OrderItem {
  id: string;
  equipmentId: string;
  name: string;
  qty: number;
  pricePerDay: number;
  subtotal: number;
}

export interface OrderRecord {
  id: string;
  receiptCode: string;
  customerName: string;
  customerPhone: string;
  customerOrigin: string;
  pickupDate: string;
  returnDate: string;
  rentalDays: number;
  paymentMethod: PaymentMethod;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  source: 'walk-in' | 'whatsapp';
  guaranteeType?: GuaranteeType;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderItemInput {
  equipmentId: string;
  qty: number;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  customerOrigin: string;
  pickupDate: string;
  returnDate: string;
  paymentMethod: PaymentMethod;
  items: CreateOrderItemInput[];
  notes?: string;
  source?: 'walk-in' | 'whatsapp';
}

export interface UpdateOrderStatusPayload {
  status: OrderStatus;
  guaranteeType?: GuaranteeType;
}

export interface OrderFilterParams {
  status?: OrderStatus | 'Semua';
  search?: string;
  date?: string;
}

export interface DailyRecapSummary {
  date: string;
  disiapkanCount: number; // Booking yang jatuh tempo ambil hari ini
  diambilCount: number;   // Diambil hari ini
  dikembalikanCount: number; // Dikembalikan hari ini
  selesaiCount: number;
}

export interface StockOverviewMetrics {
  totalAsset: number;
  totalRented: number; // dari pesanan berstatus Diambil
  totalReady: number;  // totalAsset - totalRented
}
