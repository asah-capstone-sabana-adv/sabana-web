/**
 * Canonical order view-model types.
 *
 * The UI keeps Title Case statuses and camelCase fields for presentation only.
 * API boundaries use the UPPER_SNAKE contract DTOs in `api/contracts.ts` and
 * translate them through `api/mappers.ts`.
 */

export type OrderStatus =
  | 'Diajukan'
  | 'Disiapkan'
  | 'Diambil'
  | 'Dikembalikan'
  | 'Batal';

export type PaymentMethod = 'Tunai' | 'Transfer' | 'QRIS';

export type GuaranteeType = 'KTP' | 'SIM' | 'KTM' | 'Kartu Pelajar';

export type OrderSource = 'offline-walkin' | 'chat-ai' | 'katalog-online';

export interface OrderItem {
  id: string;
  orderItemId?: number;
  equipmentId: string;
  name: string;
  variant?: string;
  size?: string;
  qty: number;
  pricePerDay: number;
  subtotal?: number;
  note?: string;
}

export interface ReturnConditionBreakdown {
  equipmentId: string;
  orderItemId?: number;
  name: string;
  totalQty: number;
  goodQty: number;
  dirtyQty: number;
  damagedQty: number;
}

export interface OrderStatusHistoryEntry {
  status: OrderStatus;
  changedAt: string;
  changedBy: string;
  note?: string;
}

export interface OrderRecord {
  id: string;
  receiptCode: string;
  customerId?: string;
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
  source: OrderSource;
  guaranteeType?: GuaranteeType;
  collateralType?: string;
  collateralStatus?: string;
  notes?: string;
  originalAiDraftText?: string;
  paymentRecorded?: boolean;
  returnConditions?: ReturnConditionBreakdown[];
  isOverdue?: boolean;
  statusHistory?: OrderStatusHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderItemInput {
  equipmentId: string;
  qty: number;
  variant?: string;
  size?: string;
  note?: string;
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
  source?: OrderSource;
}

export interface UpdateOrderStatusPayload {
  status: OrderStatus;
  guaranteeType?: GuaranteeType;
  collateralType?: string;
  collateralStatus?: string;
  note?: string;
}

export interface OrderFilterParams {
  status?: OrderStatus | 'Semua';
  search?: string;
  date?: string;
  source?: OrderSource;
  startDate?: string;
  endDate?: string;
  isOverdue?: boolean;
}

export interface DailyRecapSummary {
  date: string;
  disiapkanCount: number;
  diambilCount: number;
  dikembalikanCount: number;
  terlambatCount: number;
}

export interface StockOverviewMetrics {
  totalAsset: number;
  totalRented: number;
  totalReady: number;
}
