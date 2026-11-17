import type { AuthData, ContractUser } from './contracts';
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
  Booking: 'BOOKING',
  Diambil: 'DIAMBIL',
  Dikembalikan: 'DIKEMBALIKAN',
  Selesai: 'SELESAI',
  Batal: 'BATAL',
};

const STATUS_FROM_DTO: Record<OrderStatusDTO, OrderStatus> = {
  BOOKING: 'Booking',
  DIAMBIL: 'Diambil',
  DIKEMBALIKAN: 'Dikembalikan',
  SELESAI: 'Selesai',
  BATAL: 'Batal',
};

const SOURCE_TO_DTO: Record<OrderSource, OrderSourceDTO> = {
  'walk-in': 'WALK_IN',
  'whatsapp-ai': 'WHATSAPP',
  instagram: 'INSTAGRAM',
  katalog: 'CATALOG',
  lainnya: 'LAINNYA',
};

const SOURCE_FROM_DTO: Record<OrderSourceDTO, OrderSource> = {
  WALK_IN: 'walk-in',
  WHATSAPP: 'whatsapp-ai',
  INSTAGRAM: 'instagram',
  CATALOG: 'katalog',
  LAINNYA: 'lainnya',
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
  Paspor: 'LAINNYA',
  Lainnya: 'LAINNYA',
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
    return {
      name: fallbackName,
      brand: 'Naturehike',
      category: 'Aksesoris Pendakian',
      badge: 'Ready',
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
  return SOURCE_TO_DTO[source] || 'LAINNYA';
}

export function toOrderSource(source: OrderSourceDTO): OrderSource {
  return SOURCE_FROM_DTO[source] || 'lainnya';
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
  if (normalized.includes('KTM') || normalized.includes('MAHASISWA')) return 'KTM';
  if (normalized.includes('PASPOR')) return 'Paspor';
  return 'Lainnya';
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

export function toOrderRecord(dto: OrderDTO): OrderRecord {
  const items = dto.items.map((item) => toOrderItem(item, dto.rental_days, dto.id));
  const returned = dto.status === 'DIKEMBALIKAN' || dto.status === 'SELESAI';

  return {
    id: dto.id,
    receiptCode: dto.id,
    customerId: dto.customer_id,
    customerName: dto.customer_name,
    customerPhone: dto.customer_phone,
    customerOrigin: dto.customer_origin === 'JOGJA' ? 'Jogja' : 'Luar Jogja',
    pickupDate: dto.pickup_date,
    returnDate: dto.return_date,
    rentalDays: dto.rental_days,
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
    returnConditions: returned
      ? items.map((item) => ({
          equipmentId: item.equipmentId,
          orderItemId: item.orderItemId,
          name: item.name,
          totalQty: item.qty,
          goodQty: item.qty,
          dirtyQty: 0,
          damagedQty: 0,
        }))
      : undefined,
    isOverdue: dto.is_overdue,
    statusHistory: dto.status_history.map((entry) => ({
      status: toOrderStatus(entry.status),
      changedAt: entry.changed_at,
      changedBy: entry.changed_by,
      note: entry.note || undefined,
    })),
    createdAt: dto.created_at,
    updatedAt: dto.updated_at,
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
    source: toOrderSourceDTO(payload.source || 'walk-in'),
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
    category: presentation?.category || item.category || 'Aksesoris Pendakian',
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
    badge: presentation?.badge || 'Ready',
    rating: presentation?.rating ?? 4.8,
    totalRentedCount: presentation?.totalRentedCount ?? 0,
    specifications,
    description:
      presentation?.description ||
      'Peralatan rental outdoor Sabana Adventure dengan kontrol kebersihan gudang.',
    imageUrl: presentation?.imageUrl || '/assets/products/tenda_catalog.jpg',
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

export function toChatDraftResult(dto: ChatExtractionDataDTO): ChatDraftResult {
  const draft = dto.draft;

  return {
    customerName: draft.customer_name || undefined,
    customerPhone: draft.customer_phone || undefined,
    pickupDate: draft.pickup_date || undefined,
    returnDate: draft.return_date || undefined,
    mentionedDurationDays: draft.mentioned_duration_days || undefined,
    notes: draft.notes || undefined,
    items: draft.items.map((item) => ({
      equipmentId: item.item_id || undefined,
      rawName: item.raw_name,
      matchedName: item.matched_name || undefined,
      size: item.size || undefined,
      qty: item.quantity,
      confidence: item.confidence,
      needsReview: item.needs_review,
      candidates: item.candidates?.map((candidate) => ({
        itemId: candidate.item_id,
        name: candidate.name,
        confidence: candidate.confidence,
      })),
    })),
    confidence: draft.items.some((item) => item.needs_review)
      ? 'medium'
      : 'high',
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
    available_stock: item.available_stock,
  };
}
