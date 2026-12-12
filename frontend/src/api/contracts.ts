import type { ApiResponse, PaginatedResponse } from '../types/api';

export const CONTRACT_VERSION = '0.1.0';
export const CONTRACT_SHA = '12d09fdceb28dc339101fc0c575fd3d975e2f061';
export const CONTRACT_BASE_PATH = '/api/v1';

export interface ContractUser {
  id: number;
  username: string;
  name: string;
  role: string;
}

export interface LoginInput {
  username: string;
  password: string;
}

export interface AuthData {
  token: string;
  expires_in: number;
  user: ContractUser;
}

export type LoginResponse = ApiResponse<AuthData>;
export type MeResponse = ApiResponse<ContractUser>;

export type OrderStatusDTO =
  | 'DIAJUKAN'
  | 'DISIAPKAN'
  | 'DIAMBIL'
  | 'DIKEMBALIKAN'
  | 'BATAL';
export type OrderSourceDTO = 'OFFLINE_WALKIN' | 'CHAT_AI' | 'KATALOG_ONLINE';
export type PaymentMethodDTO = 'TUNAI' | 'TRANSFER' | 'QRIS';
export type CustomerOriginDTO = 'JOGJA' | 'LUAR_JOGJA';
export type ItemConditionDTO = 'READY' | 'KOTOR' | 'DICUCI' | 'RUSAK' | 'DIPERBAIKI';
export type StockTransitionTargetDTO = ItemConditionDTO | 'AFKIR';
export type CollateralTypeDTO = 'KTP' | 'SIM' | 'KTM' | 'KARTU_PELAJAR';
export type CollateralStatusDTO = 'DITAHAN' | 'DIKEMBALIKAN';

export interface ItemDTO {
  item_id: string;
  name: string;
  category: string;
  capacity?: string | null;
  total_stock: number;
  available_stock: number;
  price_per_day: number;
  price_3day?: number | null;
  image_url?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ItemCreateInput {
  item_id?: string;
  name: string;
  category: string;
  capacity?: string | null;
  total_stock: number;
  price_per_day: number;
  price_3day?: number | null;
}

export interface ItemUpdateInput {
  name?: string;
  category?: string;
  capacity?: string | null;
  total_stock?: number;
  price_per_day?: number;
  price_3day?: number | null;
  is_active?: boolean;
}

export type ItemListResponse = PaginatedResponse<ItemDTO> & {
  meta?: { catalog_version?: string };
};
export type ItemResponse = ApiResponse<ItemDTO>;

export interface StockConditionsDetailDTO {
  ready: number;
  dirty: number;
  in_washing: number;
  damaged: number;
  in_repair: number;
}

export interface StockSummaryDataDTO {
  total_assets: number;
  total_rented: number;
  total_ready: number;
  conditions: StockConditionsDetailDTO | null;
}

export interface StockConditionItemDTO {
  item_id: string;
  name: string;
  condition: ItemConditionDTO;
  quantity: number;
  updated_at: string;
}

export interface StockTransitionInput {
  item_id: string;
  from_condition: ItemConditionDTO;
  to_condition: StockTransitionTargetDTO;
  quantity: number;
  note?: string;
}

export interface StockTransitionDataDTO {
  item_id: string;
  from_condition: ItemConditionDTO;
  to_condition: StockTransitionTargetDTO;
  quantity: number;
  new_from_quantity: number;
  new_to_quantity: number;
}

export type StockConditionsResponse = ApiResponse<StockConditionItemDTO[]>;
export type StockSummaryResponse = ApiResponse<StockSummaryDataDTO>;
export type StockTransitionResponse = ApiResponse<StockTransitionDataDTO>;

export interface StockConditionHistoryDTO {
  id: number;
  item_id: string;
  name?: string | null;
  from_condition: ItemConditionDTO;
  to_condition: StockTransitionTargetDTO;
  quantity: number;
  note?: string | null;
  created_at: string;
}

export type StockConditionHistoryResponse = PaginatedResponse<StockConditionHistoryDTO>;

export interface OrderItemDTO {
  id: number;
  item_id: string;
  item_name: string;
  size: string;
  quantity: number;
  subtotal: number;
  note?: string;
}

export interface CollateralDTO {
  type: CollateralTypeDTO;
  status: CollateralStatusDTO;
  note?: string | null;
}

export interface StatusHistoryEntryDTO {
  status: OrderStatusDTO;
  changed_at: string;
  changed_by: string;
  note?: string | null;
}

export interface OrderDTO {
  id: string;
  customer_id: string;
  customer_name: string;
  customer_phone: string;
  customer_origin: CustomerOriginDTO;
  pickup_date: string;
  return_date: string;
  rental_days: number;
  payment_method: PaymentMethodDTO;
  collateral?: CollateralDTO | null;
  items: OrderItemDTO[];
  total_cost: number;
  status: OrderStatusDTO;
  source: OrderSourceDTO;
  notes?: string | null;
  is_overdue: boolean;
  status_history: StatusHistoryEntryDTO[];
  created_at: string;
  updated_at: string;
}

export interface OrderSummaryDTO {
  id: string;
  customer_name: string;
  customer_phone: string;
  customer_origin: CustomerOriginDTO;
  pickup_date: string;
  return_date: string;
  status: OrderStatusDTO;
  source: OrderSourceDTO;
  total_quantity: number;
  items_count: number;
  total_cost: number;
  is_overdue: boolean;
  created_at: string;
}

export interface OrderCreateItemInput {
  item_id: string;
  size?: string;
  quantity: number;
  note?: string;
}

export interface OrderCreateInput {
  customer_name: string;
  customer_phone: string;
  customer_origin: CustomerOriginDTO;
  pickup_date: string;
  return_date: string;
  payment_method: PaymentMethodDTO;
  items: OrderCreateItemInput[];
  notes?: string;
  source?: OrderSourceDTO;
}

export interface OrderStatusUpdateInput {
  status: OrderStatusDTO;
  collateral?: {
    type: CollateralTypeDTO;
    note?: string | null;
  } | null;
  note?: string | null;
}

export interface OrderConditionRecordInput {
  order_item_id: number;
  condition: Extract<ItemConditionDTO, 'KOTOR' | 'RUSAK'>;
  quantity: number;
  note?: string;
}

export interface OrderConditionRecordsInput {
  records: OrderConditionRecordInput[];
}

export interface DailyRecapSummaryDTO {
  total_disiapkan: number;
  total_diambil: number;
  total_dikembalikan: number;
  total_terlambat: number;
}

export interface DailyRecapGroupsDTO {
  disiapkan: OrderSummaryDTO[];
  diambil: OrderSummaryDTO[];
  dikembalikan: OrderSummaryDTO[];
  terlambat: OrderSummaryDTO[];
}

export interface DailyRecapDataDTO {
  date: string;
  summary: DailyRecapSummaryDTO;
  groups: DailyRecapGroupsDTO;
}

export interface ChatCandidateItemDTO {
  item_id: string;
  name: string;
  confidence: number;
}

export interface ChatExtractedItemDTO {
  raw_name: string;
  item_id?: string | null;
  matched_name?: string | null;
  size?: string | null;
  quantity: number | null;
  confidence: number;
  needs_review: boolean;
  flags?: string[];
  candidates?: ChatCandidateItemDTO[];
}

export interface ChatOrderDraftDTO {
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_city?: string | null;
  pickup_date?: string | null;
  return_date?: string | null;
  mentioned_duration_days?: number | null;
  notes?: string | null;
  warnings?: string[];
  items: ChatExtractedItemDTO[];
}

export interface ChatExtractionDataDTO {
  draft: ChatOrderDraftDTO;
  request_id?: string;
}

export interface ChatExtractionInput {
  chat_text: string;
}

export interface PublicItemDTO {
  item_id: string;
  name: string;
  category: string;
  capacity?: string | null;
  price_per_day: number;
  price_3day?: number | null;
  image_url?: string | null;
  available_stock: number;
}

export interface PublicOrderCreateInput {
  customer_name: string;
  customer_phone: string;
  customer_origin: CustomerOriginDTO;
  pickup_date: string;
  return_date: string;
  payment_method: PaymentMethodDTO;
  items: OrderCreateItemInput[];
  notes?: string;
}

export interface PublicOrderCreatedDTO {
  id: string;
  status: OrderStatusDTO;
}

export type OrderResponse = ApiResponse<OrderDTO>;
export type OrderListResponse = PaginatedResponse<OrderSummaryDTO | OrderDTO>;
export type OrderCreatedResponse = ApiResponse<OrderDTO>;
export type DailyRecapResponse = ApiResponse<DailyRecapDataDTO>;
export type ChatExtractionResponse = ApiResponse<ChatExtractionDataDTO>;
export type PublicItemListResponse = PaginatedResponse<PublicItemDTO>;
export type PublicOrderResponse = ApiResponse<PublicOrderCreatedDTO>;
