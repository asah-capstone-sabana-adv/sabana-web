import type { ChatExtractedItem } from '../types/chat';
import type { DetailedStockItem } from '../types/inventory';
import type {
  CreateOrderPayload,
  OrderSource,
  PaymentMethod,
} from '../types/order';
import {
  getDefaultRentalDates,
  type BookingDraft,
  type RentItem,
} from './dashboardLogic';

export type OrderField =
  | 'customerName'
  | 'customerPhone'
  | 'customerOrigin'
  | 'pickupDate'
  | 'returnDate'
  | 'paymentMethod'
  | 'items';

export type ValidatedOrderItem = RentItem & { equipmentId: string };

export interface ValidatedBookingDraft
  extends Omit<BookingDraft, 'customerOrigin' | 'paymentMethod' | 'items'> {
  customerOrigin: string;
  paymentMethod: PaymentMethod;
  items: ValidatedOrderItem[];
}

export interface OrderValidationResult {
  valid: boolean;
  errors: string[];
  fieldErrors: Partial<Record<OrderField, string>>;
  data?: ValidatedBookingDraft;
}

const PAYMENT_METHODS: PaymentMethod[] = ['Tunai', 'Transfer', 'QRIS'];
const PHONE_PATTERN = /^(?:62|0)8\d{7,12}$/;

function isValidDateInput(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

export function createEmptyBookingDraft(): BookingDraft {
  const dates = getDefaultRentalDates();
  return {
    customerName: '',
    customerPhone: '',
    customerOrigin: '',
    pickupDate: dates.pickupDate,
    returnDate: dates.returnDate,
    paymentMethod: undefined,
    guaranteeType: undefined,
    items: [],
    notes: '',
  };
}

const CHAT_MATCH_STOPWORDS = new Set([
  'yang',
  'dan',
  'atau',
  'dengan',
  'exclude',
  'include',
  'baterai',
  'orang',
  'kapasitas',
  'ukuran',
  'size',
  'pcs',
  'unit',
  'buah',
]);

function normalizeMatchTokens(value: string): string[] {
  const withoutParens = value.replace(/\([^)]*\)/g, ' ');
  return withoutParens
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 0 && !CHAT_MATCH_STOPWORDS.has(token));
}

function scoreChatLabelMatch(label: string, stock: DetailedStockItem): number {
  const cleanLabel = label.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const cleanStock = stock.name.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  if (!cleanLabel || !cleanStock) return 0;

  if (cleanStock === cleanLabel || stock.name.toLowerCase().trim() === label.toLowerCase().trim()) {
    return 1.2;
  }

  if (cleanStock.startsWith(cleanLabel) || cleanLabel.startsWith(cleanStock)) {
    return 1.05;
  }

  const labelTokens = normalizeMatchTokens(label);
  const stockTokens = normalizeMatchTokens(stock.name);
  if (labelTokens.length === 0 || stockTokens.length === 0) return 0;

  let matchedCount = 0;
  for (const lTok of labelTokens) {
    if (
      stockTokens.some(
        (sTok) =>
          sTok === lTok ||
          (lTok.length >= 4 && sTok.startsWith(lTok)) ||
          (sTok.length >= 4 && lTok.startsWith(sTok))
      )
    ) {
      matchedCount += 1;
    }
  }

  if (matchedCount === 0) return 0;

  const overlapRatio = matchedCount / labelTokens.length;
  const firstTokenBonus = stockTokens[0] === labelTokens[0] ? 0.2 : 0;
  const categoryBonus = stock.category.toLowerCase().includes(labelTokens[0]) ? 0.1 : 0;
  const score = overlapRatio * 0.75 + firstTokenBonus + categoryBonus;

  return score >= 0.5 ? score : 0;
}

export function resolveChatItemStock(
  item: ChatExtractedItem,
  stocks: DetailedStockItem[]
): DetailedStockItem | undefined {
  const explicitId = item.equipmentId?.trim();
  if (explicitId) {
    const exact = stocks.find((stock) => stock.id === explicitId);
    if (exact) return exact;
  }

  if (item.candidates && item.candidates.length > 0) {
    const uniqueCandidateIds = Array.from(
      new Set(
        item.candidates
          .map((candidate) => candidate.itemId?.trim())
          .filter((candidateId): candidateId is string => Boolean(candidateId))
      )
    );

    if (uniqueCandidateIds.length !== 1) return undefined;
    return stocks.find((stock) => stock.id === uniqueCandidateIds[0]);
  }

  const candidateLabels = [item.matchedName, item.rawName].filter(
    (label): label is string => Boolean(label && label.trim().length > 0)
  );
  if (candidateLabels.length === 0) return undefined;

  const activeStocks = stocks.filter((stock) => stock.isActive !== false);
  let bestStock: DetailedStockItem | undefined;
  let bestScore = 0;

  for (const label of candidateLabels) {
    for (const stock of activeStocks) {
      const score = scoreChatLabelMatch(label, stock);
      if (score <= 0) continue;
      if (
        score > bestScore + 0.01 ||
        (Math.abs(score - bestScore) <= 0.01 &&
          bestStock &&
          bestStock.stockReady <= 0 &&
          stock.stockReady > 0)
      ) {
        bestScore = score;
        bestStock = stock;
      }
    }
  }

  return bestStock;
}

export function validateOrderDraft(
  draft: BookingDraft,
  stocks: DetailedStockItem[]
): OrderValidationResult {
  const errors: string[] = [];
  const fieldErrors: Partial<Record<OrderField, string>> = {};

  const addError = (field: OrderField, message: string) => {
    if (!fieldErrors[field]) fieldErrors[field] = message;
    if (!errors.includes(message)) errors.push(message);
  };

  const customerName = draft.customerName.trim();
  if (!customerName) {
    addError('customerName', 'Nama pelanggan wajib diisi.');
  }

  const customerPhone = draft.customerPhone.trim();
  const phoneDigits = customerPhone.replace(/\D/g, '');
  if (!customerPhone) {
    addError('customerPhone', 'Nomor WhatsApp/HP wajib diisi.');
  } else if (!PHONE_PATTERN.test(phoneDigits)) {
    addError(
      'customerPhone',
      'Nomor WhatsApp/HP tidak valid. Gunakan format 08xx atau 62xx.'
    );
  }

  const customerOrigin = (draft.customerOrigin || '').trim();
  if (!customerOrigin) {
    addError('customerOrigin', 'Asal kota/wilayah pelanggan wajib diisi.');
  }

  const pickupDate = draft.pickupDate.trim();
  const returnDate = draft.returnDate.trim();
  const pickupValid = isValidDateInput(pickupDate);
  const returnValid = isValidDateInput(returnDate);

  if (!pickupValid) {
    addError('pickupDate', 'Tanggal ambil wajib diisi dengan format yang valid.');
  }
  if (!returnValid) {
    addError('returnDate', 'Tanggal kembali wajib diisi dengan format yang valid.');
  }
  if (pickupValid && returnValid && returnDate < pickupDate) {
    addError(
      'returnDate',
      'Tanggal kembali tidak boleh lebih awal dari tanggal ambil.'
    );
  }

  const paymentMethod = draft.paymentMethod;
  if (!paymentMethod || !PAYMENT_METHODS.includes(paymentMethod)) {
    addError('paymentMethod', 'Metode pembayaran wajib dipilih.');
  }

  if (draft.items.length === 0) {
    addError('items', 'Pilih minimal 1 item alat rental.');
  }

  const stockById = new Map(stocks.map((stock) => [stock.id, stock]));
  const normalizedItems: RentItem[] = [];
  const itemByKey = new Map<string, RentItem>();
  const qtyByEquipment = new Map<string, number>();

  draft.items.forEach((item, index) => {
    const name = item.name.trim();
    const equipmentId = (item.equipmentId || '').trim();
    const variant = item.variant?.trim() || undefined;
    const qty = Number(item.qty);

    if (!name) {
      addError('items', `Nama item baris ${index + 1} wajib diisi.`);
    }
    if (item.qtyMissing || !Number.isInteger(qty) || qty < 1) {
      addError('items', `Jumlah ${name || `item baris ${index + 1}`} wajib diisi (minimal 1).`);
      return;
    }
    if (!equipmentId) {
      addError(
        'items',
        `Item "${name || `baris ${index + 1}`}" belum cocok dengan stok. Pilih ulang alatnya.`
      );
      return;
    }

    const stock = stockById.get(equipmentId);
    if (!stock) {
      addError(
        'items',
        `Item "${name || `baris ${index + 1}`}" tidak ditemukan di stok gudang.`
      );
      return;
    }

    const key = `${equipmentId}::${variant || ''}`;
    const existing = itemByKey.get(key);
    if (existing) {
      existing.qty += qty;
    } else {
      const normalized: RentItem = {
        ...item,
        equipmentId,
        name: stock.name || name,
        variant,
        qty,
        pricePerDay: stock.rentalPricePerDay,
        availableStock: stock.stockReady,
        warning: undefined,
      };
      itemByKey.set(key, normalized);
      normalizedItems.push(normalized);
    }

    qtyByEquipment.set(
      equipmentId,
      (qtyByEquipment.get(equipmentId) || 0) + qty
    );
  });

  qtyByEquipment.forEach((qty, equipmentId) => {
    const stock = stockById.get(equipmentId);
    if (!stock) return;
    if (qty > stock.stockReady) {
      addError(
        'items',
        `Stok Ready ${stock.name} hanya ${stock.stockReady} unit, diminta ${qty} unit.`
      );
    }
  });

  if (
    errors.length > 0 ||
    !paymentMethod ||
    !PAYMENT_METHODS.includes(paymentMethod)
  ) {
    return { valid: false, errors, fieldErrors };
  }

  return {
    valid: true,
    errors: [],
    fieldErrors: {},
    data: {
      ...draft,
      customerName,
      customerPhone,
      customerOrigin,
      pickupDate,
      returnDate,
      paymentMethod,
      items: normalizedItems.map((item) => ({
        ...item,
        equipmentId: item.equipmentId as string,
      })),
      notes: draft.notes?.trim() || undefined,
    },
  };
}

export function toCreateOrderPayload(
  draft: ValidatedBookingDraft,
  options: { source: OrderSource; fallbackNotes?: string }
): CreateOrderPayload {
  return {
    customerName: draft.customerName,
    customerPhone: draft.customerPhone,
    customerOrigin: draft.customerOrigin,
    pickupDate: draft.pickupDate,
    returnDate: draft.returnDate,
    paymentMethod: draft.paymentMethod,
    items: draft.items.map((item) => ({
      equipmentId: item.equipmentId,
      qty: item.qty,
      variant: item.variant,
    })),
    notes: draft.notes || options.fallbackNotes,
    source: options.source,
  };
}
