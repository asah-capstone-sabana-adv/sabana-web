import type { AuthData, ContractUser } from './contracts';
import { sanitizeImageUrl } from '../utils/safeUrl';
import type {
  ChatExtractionDataDTO,
  CollateralTypeDTO,
  CustomerOriginDTO,
  ItemDTO,
  OrderDTO,
  OrderItemDTO,
  OrderSourceDTO,
  OrderStatusDTO,
  PaymentMethodDTO,
  PublicItemDTO,
  StockConditionItemDTO,
  StockSummaryDataDTO,
} from './contracts';
import type { LoginResult, StaffUser } from '../types/auth';
import type { ChatDraftResult } from '../types/chat';
import type {
  DetailedStockItem,
  StockCondition,
  StockConditionItem,
} from '../types/inventory';
import type {
  CreateOrderPayload,
  GuaranteeType,
  OrderItem,
  OrderRecord,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  ReturnConditionBreakdown,
} from '../types/order';

const STATUS_TO_DTO: Record<OrderStatus, OrderStatusDTO> = {
  Diajukan: 'DIAJUKAN',
  Disiapkan: 'DISIAPKAN',
  Diambil: 'DIAMBIL',
  Dikembalikan: 'DIKEMBALIKAN',
  Batal: 'BATAL',
};

const STATUS_FROM_DTO: Record<OrderStatusDTO, OrderStatus> = {
  DIAJUKAN: 'Diajukan',
  DISIAPKAN: 'Disiapkan',
  DIAMBIL: 'Diambil',
  DIKEMBALIKAN: 'Dikembalikan',
  BATAL: 'Batal',
};

const SOURCE_TO_DTO: Record<OrderSource, OrderSourceDTO> = {
  'offline-walkin': 'OFFLINE_WALKIN',
  'chat-ai': 'CHAT_AI',
  'katalog-online': 'KATALOG_ONLINE',
};

const SOURCE_FROM_DTO: Record<OrderSourceDTO, OrderSource> = {
  OFFLINE_WALKIN: 'offline-walkin',
  CHAT_AI: 'chat-ai',
  KATALOG_ONLINE: 'katalog-online',
};

const PAYMENT_TO_DTO: Record<PaymentMethod, PaymentMethodDTO> = {
  Tunai: 'TUNAI',
  Transfer: 'TRANSFER',
  QRIS: 'QRIS',
};

const PAYMENT_FROM_DTO: Record<PaymentMethodDTO, PaymentMethod> = {
  TUNAI: 'Tunai',
  TRANSFER: 'Transfer',
  QRIS: 'QRIS',
};

const GUARANTEE_TO_COLLATERAL: Record<GuaranteeType, CollateralTypeDTO> = {
  KTP: 'KTP',
  SIM: 'SIM',
  KTM: 'KTM',
  'Kartu Pelajar': 'KARTU_PELAJAR',
};

export class PresentationMap {
  private readonly entries = new Map<string, Partial<DetailedStockItem>>();

  set(itemId: string, value: Partial<DetailedStockItem>) {
    this.entries.set(itemId, value);
    return this;
  }

  get(itemId: string, fallbackName = ''): Partial<DetailedStockItem> {
    const saved = this.entries.get(itemId);
    if (saved) return saved;
    if (fallbackName) {
      const normalized = fallbackName.trim().toLowerCase();
      for (const entry of this.entries.values()) {
        if (entry.name?.trim().toLowerCase() === normalized) {
          return entry;
        }
      }
    }
    return {
      name: fallbackName,
      brand: 'Naturehike',
      category: 'Furnitur & Aksesori',
      badge: 'Siap',
      rating: 4.8,
      totalRentedCount: 0,
      specifications: {
        weight: '1.5 kg',
        material: 'Outdoor Grade Ripstop',
      },
      description: 'Peralatan rental outdoor Sabana Adventure.',
      imageUrl: '/assets/products/tenda_catalog.jpg',
    };
  }
}

export function toStaffUser(user: ContractUser): StaffUser {
  return {
    id: String(user.id),
    username: user.username,
    name: user.name,
    role: user.role.toLowerCase(),
  };
}

export function toLoginResult(data: AuthData): LoginResult {
  return {
    token: data.token,
    expiresIn: data.expires_in,
    user: toStaffUser(data.user),
  };
}

export function toOrderStatusDTO(status: OrderStatus): OrderStatusDTO {
  return STATUS_TO_DTO[status];
}

export function toOrderStatus(status: OrderStatusDTO): OrderStatus {
  return STATUS_FROM_DTO[status];
}

export function toOrderSourceDTO(source: OrderSource): OrderSourceDTO {
  return SOURCE_TO_DTO[source];
}

export function toOrderSource(source: OrderSourceDTO): OrderSource {
  return SOURCE_FROM_DTO[source];
}

export function toPaymentMethodDTO(method: PaymentMethod): PaymentMethodDTO {
  return PAYMENT_TO_DTO[method] || 'TUNAI';
}

export function toPaymentMethod(method: PaymentMethodDTO): PaymentMethod {
  return PAYMENT_FROM_DTO[method] || 'Tunai';
}

export function toCustomerOriginDTO(origin: string): CustomerOriginDTO {
  const normalized = origin.toLowerCase();
  if (
    normalized.includes('jogja') ||
    normalized.includes('yogyakarta') ||
    normalized.includes('sleman') ||
    normalized.includes('bantul') ||
    normalized.includes('kulon') ||
    normalized.includes('gunungkidul')
  ) {
    return 'JOGJA';
  }
  return 'LUAR_JOGJA';
}

export function toGuaranteeType(value?: string | null): GuaranteeType | undefined {
  if (!value) return undefined;
  const normalized = value.toUpperCase();
  if (normalized.includes('KTP')) return 'KTP';
  if (normalized.includes('SIM')) return 'SIM';
  if (normalized.includes('KTM')) return 'KTM';
  if (normalized.includes('PELAJAR')) return 'Kartu Pelajar';
  return undefined;
}

export function toCollateralType(value?: GuaranteeType): CollateralTypeDTO | undefined {
  return value ? GUARANTEE_TO_COLLATERAL[value] : undefined;
}

export function toOrderItem(
  dto: OrderItemDTO,
  rentalDays: number,
  orderId: string
): OrderItem {
  const days = Math.max(1, rentalDays);
  const pricePerDay =
    dto.quantity > 0 ? Math.round(dto.subtotal / dto.quantity / days) : 0;

  return {
    id: `${orderId}-${dto.id}`,
    orderItemId: dto.id,
    equipmentId: dto.item_id,
    name: dto.item_name,
    variant: dto.size && dto.size !== 'ALL' ? dto.size : undefined,
    size: dto.size,
    qty: dto.quantity,
    pricePerDay,
    subtotal: dto.subtotal,
    note: dto.note,
  };
}

const SHORT_MONTHS: Record<string, string> = {
  jan: '01',
  feb: '02',
  mar: '03',
  apr: '04',
  may: '05',
  jun: '06',
  jul: '07',
  aug: '08',
  sep: '09',
  oct: '10',
  nov: '11',
  dec: '12',
};

function normalizeOrderDate(raw: string, orderId: string, createdAt?: string): string {
  if (!raw) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) {
    return raw.slice(0, 10);
  }
  // Handle "Sat Dec 12" from String(Date).slice(0, 10)
  const m = raw.match(/^[A-Za-z]{3}\s+([A-Za-z]{3})\s+(\d{1,2})$/);
  if (m) {
    const month = SHORT_MONTHS[m[1].toLowerCase()];
    const day = m[2].padStart(2, '0');
    const idYearMatch = orderId.match(/ORD-(\d{4})/);
    const year =
      idYearMatch?.[1] ||
      (createdAt && /^\d{4}/.test(createdAt) ? createdAt.slice(0, 4) : '2026');
    if (month) return `${year}-${month}-${day}`;
  }
  return raw;
}

function computeRentalDaysFallback(pickupDate: string, returnDate: string): number {
  const start = new Date(`${pickupDate}T00:00:00Z`).getTime();
  const end = new Date(`${returnDate}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, diff + 1);
}

export function toOrderRecord(dto: OrderDTO): OrderRecord {
  const pickupDate = normalizeOrderDate(dto.pickup_date, dto.id, dto.created_at);
  const returnDate = normalizeOrderDate(dto.return_date, dto.id, dto.created_at);
  const rentalDays =
    typeof dto.rental_days === 'number' && dto.rental_days > 0
      ? dto.rental_days
      : computeRentalDaysFallback(pickupDate, returnDate);
  const items = (dto.items || []).map((item) => toOrderItem(item, rentalDays, dto.id));
  const statusHistory = (dto.status_history || []).map((entry) => ({
    status: toOrderStatus(entry.status),
    changedAt: entry.changed_at,
    changedBy: entry.changed_by,
    note: entry.note || undefined,
  }));
  const returned = dto.status === 'DIKEMBALIKAN';
  const updatedAt =
    dto.updated_at ||
    (statusHistory.length > 0
      ? statusHistory[statusHistory.length - 1].changedAt
      : dto.created_at);

  return {
    id: dto.id,
    receiptCode: dto.id,
    customerId: dto.customer_id,
    customerName: dto.customer_name,
    customerPhone: dto.customer_phone,
    customerOrigin: dto.customer_origin === 'JOGJA' ? 'Jogja' : 'Luar Jogja',
    pickupDate,
    returnDate,
    rentalDays,
    paymentMethod: toPaymentMethod(dto.payment_method),
    items,
    totalAmount: dto.total_cost,
    status: toOrderStatus(dto.status),
    source: toOrderSource(dto.source),
    guaranteeType: toGuaranteeType(dto.collateral?.type),
    collateralType: dto.collateral?.type || undefined,
    collateralStatus: dto.collateral?.status || undefined,
    notes: dto.notes || undefined,
    paymentRecorded:
      dto.status === 'DIAMBIL' || returned || Boolean(dto.collateral),
    returnConditions: undefined,
    isOverdue: dto.is_overdue,
    statusHistory,
    createdAt: dto.created_at,
    updatedAt,
  };
}

export function toOrderCreateInput(payload: CreateOrderPayload) {
  return {
    customer_name: payload.customerName.trim(),
    customer_phone: payload.customerPhone.trim(),
    customer_origin: toCustomerOriginDTO(payload.customerOrigin),
    pickup_date: payload.pickupDate,
    return_date: payload.returnDate,
    payment_method: toPaymentMethodDTO(payload.paymentMethod),
    items: payload.items.map((item) => ({
      item_id: item.equipmentId,
      size: item.size || item.variant || 'ALL',
      quantity: item.qty,
      note: item.note,
    })),
    notes: payload.notes?.trim() || undefined,
    source: toOrderSourceDTO(payload.source || 'offline-walkin'),
  };
}

export function toConditionRecords(breakdown: ReturnConditionBreakdown[]) {
  const records: Array<{
    order_item_id: number;
    condition: 'KOTOR' | 'RUSAK';
    quantity: number;
    note?: string;
  }> = [];

  for (const item of breakdown) {
    if (!item.orderItemId) continue;
    if (item.dirtyQty > 0) {
      records.push({
        order_item_id: item.orderItemId,
        condition: 'KOTOR',
        quantity: item.dirtyQty,
      });
    }
    if (item.damagedQty > 0) {
      records.push({
        order_item_id: item.orderItemId,
        condition: 'RUSAK',
        quantity: item.damagedQty,
      });
    }
  }

  return records;
}

export function toStockCondition(condition: StockCondition): StockCondition {
  return condition;
}

export function toStockConditionItems(
  itemId: string,
  itemName: string,
  conditions: StockConditionItemDTO[]
): StockConditionItem[] {
  return conditions
    .filter((entry) => entry.item_id === itemId)
    .map((entry) => ({
      itemId: entry.item_id,
      name: entry.name || itemName,
      condition: entry.condition,
      quantity: entry.quantity,
      updatedAt: entry.updated_at,
    }));
}

export function toDetailedStockItem(
  item: ItemDTO,
  conditions: StockConditionItemDTO[],
  presentation?: Partial<DetailedStockItem>
): DetailedStockItem {
  const conditionRows = toStockConditionItems(item.item_id, item.name, conditions);
  const quantityFor = (condition: StockCondition) =>
    conditionRows
      .filter((row) => row.condition === condition)
      .reduce((sum, row) => sum + row.quantity, 0);

  const stockReady = quantityFor('READY');
  const stockDirty = quantityFor('KOTOR');
  const stockWashing = quantityFor('DICUCI');
  const stockDamaged = quantityFor('RUSAK');
  const stockRepairing = quantityFor('DIPERBAIKI');
  const stockInUse = Math.max(0, item.available_stock - stockReady);

  const specifications = {
    weight: '1.5 kg',
    material: 'Outdoor Grade Ripstop',
    ...presentation?.specifications,
    ...(item.capacity && !presentation?.specifications?.capacity
      ? { capacity: item.capacity }
      : {}),
  };

  return {
    id: item.item_id,
    name: item.name,
    category: presentation?.category || item.category || 'Furnitur & Aksesori',
    brand: presentation?.brand || 'Naturehike',
    rentalPricePerDay: item.price_per_day,
    price3Day: item.price_3day ?? undefined,
    totalStock: item.total_stock,
    stockReady,
    stockPrepared: 0,
    stockInUse,
    stockDirty,
    stockWashing,
    stockDamaged,
    stockRepairing,
    stockDiscarded: presentation?.stockDiscarded || 0,
    variants: presentation?.variants,
    badge: presentation?.badge || 'Siap',
    rating: presentation?.rating ?? 4.8,
    totalRentedCount: presentation?.totalRentedCount ?? 0,
    specifications,
    description:
      presentation?.description ||
      'Peralatan rental outdoor Sabana Adventure dengan kontrol kebersihan gudang.',
    imageUrl: sanitizeImageUrl(item.image_url, presentation?.imageUrl),
    isActive: item.is_active,
  };
}

export function toStockSummary(summary: StockSummaryDataDTO) {
  return {
    totalAsset: summary.total_assets,
    totalRented: summary.total_rented,
    totalReady: summary.total_ready,
    totalDirty: summary.conditions?.dirty ?? 0,
    totalWashing: summary.conditions?.in_washing ?? 0,
    totalDamaged: summary.conditions?.damaged ?? 0,
    totalRepairing: summary.conditions?.in_repair ?? 0,
  };
}

const CHAT_WARNING_LABELS: Record<string, string> = {
  LLM_SKIPPED: 'Chat tidak terbaca otomatis, cek manual',
  ITEMS_NOT_EXTRACTED: 'Barang belum terbaca dari chat',
};

export function toChatDraftResult(
  dto: ChatExtractionDataDTO,
  fallbackRequestId?: string
): ChatDraftResult {
  const draft = dto.draft;
  const warnings = Array.isArray(draft.warnings)
    ? draft.warnings.map((warn) => CHAT_WARNING_LABELS[warn] ?? warn)
    : [];
  const mappedItems = draft.items.map((item) => {
    const flags = Array.isArray(item.flags) ? item.flags : [];
    const candidates = Array.isArray(item.candidates)
      ? [...item.candidates]
          .sort((a, b) => b.confidence - a.confidence)
          .slice(0, 3)
          .map((candidate) => ({
            itemId: candidate.item_id,
            name: candidate.name,
            confidence: candidate.confidence,
          }))
      : undefined;

    return {
      equipmentId: item.item_id || undefined,
      rawName: item.raw_name,
      matchedName: item.matched_name || undefined,
      size: item.size || undefined,
      qty: item.quantity === null || item.quantity === undefined ? null : item.quantity,
      confidence: item.confidence,
      needsReview: item.needs_review,
      flags,
      candidates,
    };
  });

  const confidence: ChatDraftResult['confidence'] =
    mappedItems.length === 0
      ? 'low'
      : mappedItems.some(
            (item) =>
              item.needsReview ||
              item.qty === null ||
              (item.flags && item.flags.length > 0)
          ) || warnings.length > 0
        ? 'medium'
        : 'high';

  return {
    customerName: draft.customer_name || undefined,
    customerPhone: draft.customer_phone || undefined,
    customerOrigin: draft.customer_city || undefined,
    pickupDate: draft.pickup_date || undefined,
    returnDate: draft.return_date || undefined,
    mentionedDurationDays: draft.mentioned_duration_days || undefined,
    notes: draft.notes || undefined,
    warnings,
    requestId: dto.request_id || fallbackRequestId || undefined,
    items: mappedItems,
    confidence,
  };
}

export function toPublicItemDTO(item: ItemDTO): PublicItemDTO {
  return {
    item_id: item.item_id,
    name: item.name,
    category: item.category,
    capacity: item.capacity,
    price_per_day: item.price_per_day,
    price_3day: item.price_3day,
    ...(item.image_url !== undefined ? { image_url: item.image_url } : {}),
    available_stock: item.available_stock,
  };
}

export function toPublicDetailedStockItem(
  item: PublicItemDTO,
  presentation?: Partial<DetailedStockItem>
): DetailedStockItem {
  const available = Math.max(0, Number(item.available_stock) || 0);
  const specifications = {
    weight: '1.5 kg',
    material: 'Outdoor Grade Ripstop',
    ...presentation?.specifications,
    ...(item.capacity && !presentation?.specifications?.capacity
      ? { capacity: item.capacity }
      : {}),
  };

  return {
    id: item.item_id,
    name: item.name,
    category: presentation?.category || item.category || 'Furnitur & Aksesori',
    brand: presentation?.brand || 'Sabana Gear',
    rentalPricePerDay: item.price_per_day,
    price3Day: item.price_3day ?? undefined,
    totalStock: available,
    stockReady: available,
    stockPrepared: 0,
    stockInUse: 0,
    stockDirty: 0,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
    stockDiscarded: 0,
    variants: presentation?.variants,
    badge: presentation?.badge || 'Siap',
    rating: presentation?.rating ?? 4.8,
    totalRentedCount: presentation?.totalRentedCount ?? 0,
    specifications,
    description:
      presentation?.description ||
      'Peralatan rental outdoor Sabana Adventure dengan kontrol kebersihan dan kualitas gudang.',
    imageUrl: sanitizeImageUrl(item.image_url, presentation?.imageUrl),
    isActive: true,
  };
}
