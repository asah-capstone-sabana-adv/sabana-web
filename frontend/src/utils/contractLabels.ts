import type {
  GuaranteeType,
  OrderSource,
  OrderStatus,
  PaymentMethod,
} from '../types/order';

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  Diajukan: 'Diajukan',
  Disiapkan: 'Disiapkan',
  Diambil: 'Diambil',
  Dikembalikan: 'Dikembalikan',
  Batal: 'Batal',
};

export const ORDER_SOURCE_LABELS: Record<OrderSource, string> = {
  'offline-walkin': 'Offline Walk-in',
  'chat-ai': 'Chat AI',
  'katalog-online': 'Katalog Online',
};

export const GUARANTEE_LABELS: Record<GuaranteeType, string> = {
  KTP: 'KTP',
  SIM: 'SIM',
  KTM: 'KTM',
  'Kartu Pelajar': 'Kartu Pelajar',
};

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  Tunai: 'Tunai',
  Transfer: 'Transfer',
  QRIS: 'QRIS',
};

export const CUSTOMER_ORIGIN_LABELS = {
  Jogja: 'Jogja',
  'Luar Jogja': 'Luar Jogja',
} as const;

export const ORDER_STATUS_OPTIONS = (
  Object.keys(ORDER_STATUS_LABELS) as OrderStatus[]
).map((value) => ({ value, label: ORDER_STATUS_LABELS[value] }));

export const ORDER_SOURCE_OPTIONS = (
  Object.keys(ORDER_SOURCE_LABELS) as OrderSource[]
).map((value) => ({ value, label: ORDER_SOURCE_LABELS[value] }));

export const GUARANTEE_OPTIONS = (
  Object.keys(GUARANTEE_LABELS) as GuaranteeType[]
).map((value) => ({ value, label: GUARANTEE_LABELS[value] }));
