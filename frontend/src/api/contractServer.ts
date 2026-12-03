import { createServer, type IncomingHttpHeaders, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import type {
  AuthData,
  ContractUser,
  ItemDTO,
  OrderCreateInput,
  OrderDTO,
  OrderStatusUpdateInput,
  OrderSummaryDTO,
  StockConditionItemDTO,
} from './contracts';

export interface ContractRequestRecord {
  method: string;
  path: string;
  query: Record<string, string>;
  headers: IncomingHttpHeaders;
  body: unknown;
}

export interface ContractServer {
  baseUrl: string;
  requests: ContractRequestRecord[];
  resetRequests: () => void;
  close: () => Promise<void>;
}

const AUTH_USER: ContractUser = {
  id: 1,
  username: 'pegawai1',
  name: 'Pegawai Toko Jombor',
  role: 'STAFF',
};

const AUTH_DATA: AuthData = {
  token: 'contract-smoke-token',
  expires_in: 28800,
  user: AUTH_USER,
};

const ITEMS: ItemDTO[] = [
  {
    item_id: 'TND-01',
    name: 'Tenda Dome Kapasitas 4 Orang',
    category: 'Tenda',
    capacity: '4 Orang',
    total_stock: 10,
    available_stock: 7,
    price_per_day: 50000,
    price_3day: 100000,
    is_active: true,
    created_at: '2026-11-10T02:00:00Z',
    updated_at: '2026-11-14T09:30:00Z',
  },
  {
    item_id: 'CRR-01',
    name: 'Carrier Deuter Aircontact 60+10L',
    category: 'Carrier & Tas',
    capacity: '60 + 10 Liter',
    total_stock: 8,
    available_stock: 0,
    price_per_day: 45000,
    price_3day: null,
    is_active: false,
    created_at: '2026-11-10T02:00:00Z',
    updated_at: '2026-11-13T08:15:00Z',
  },
];

const CONDITIONS: StockConditionItemDTO[] = [
  {
    item_id: 'TND-01',
    name: 'Tenda Dome Kapasitas 4 Orang',
    condition: 'READY',
    quantity: 7,
    updated_at: '2026-11-14T09:30:00Z',
  },
  {
    item_id: 'TND-01',
    name: 'Tenda Dome Kapasitas 4 Orang',
    condition: 'KOTOR',
    quantity: 3,
    updated_at: '2026-11-14T09:30:00Z',
  },
];

let orders: OrderDTO[] = [
  {
    id: 'ORD-20261117-001',
    customer_id: 'CUST-001',
    customer_name: 'Budi Santoso',
    customer_phone: '081234567890',
    customer_origin: 'JOGJA',
    pickup_date: '2026-11-20',
    return_date: '2026-11-22',
    rental_days: 3,
    payment_method: 'TUNAI',
    collateral: null,
    items: [
      {
        id: 1,
        item_id: 'TND-01',
        item_name: 'Tenda Dome Kapasitas 4 Orang',
        size: 'ALL',
        quantity: 2,
        subtotal: 300000,
        note: 'Tenda utama',
      },
    ],
    total_cost: 300000,
    status: 'DIAJUKAN',
    source: 'OFFLINE_WALKIN',
    notes: 'Pesanan walk-in awal',
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: '2026-11-17T08:00:00Z',
        changed_by: 'pegawai1',
        note: 'Pesanan dibuat',
      },
    ],
    created_at: '2026-11-17T08:00:00Z',
    updated_at: '2026-11-17T08:00:00Z',
  },
];

function json(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(payload));
}

function sendData(
  res: ServerResponse,
  data: unknown,
  message = 'OK'
): void {
  json(res, 200, { message, data });
}

function sendError(
  res: ServerResponse,
  status: number,
  code: string,
  message: string,
  details?: unknown
): void {
  json(res, status, {
    code,
    message,
    ...(details === undefined ? {} : { details }),
  });
}

function sendPaginated(
  res: ServerResponse,
  data: unknown[],
  options: { limit: number; meta?: Record<string, unknown> }
): void {
  json(res, 200, {
    data,
    pagination: {
      page: 1,
      limit: options.limit,
      total_items: data.length,
      total_pages: 1,
    },
    ...(options.meta === undefined ? {} : { meta: options.meta }),
  });
}

function toSummary(order: OrderDTO): OrderSummaryDTO {
  return {
    id: order.id,
    customer_name: order.customer_name,
    customer_phone: order.customer_phone,
    customer_origin: order.customer_origin,
    pickup_date: order.pickup_date,
    return_date: order.return_date,
    status: order.status,
    source: order.source,
    total_quantity: order.items.reduce((total, item) => total + item.quantity, 0),
    items_count: order.items.length,
    total_cost: order.total_cost,
    is_overdue: order.is_overdue,
    created_at: order.created_at,
  };
}

function rentalDays(pickupDate: string, returnDate: string): number {
  const start = new Date(`${pickupDate}T00:00:00+07:00`).getTime();
  const end = new Date(`${returnDate}T00:00:00+07:00`).getTime();
  const difference = Math.round((end - start) / 86400000);
  return Math.max(1, Number.isFinite(difference) ? difference + 1 : 1);
}

function createOrder(input: OrderCreateInput): OrderDTO {
  const now = new Date().toISOString();
  const items = input.items.map((item, index) => {
    const source = ITEMS.find((candidate) => candidate.item_id === item.item_id);
    const days = rentalDays(input.pickup_date, input.return_date);
    const unitPrice =
      days === 3 && source?.price_3day
        ? source.price_3day
        : (source?.price_per_day ?? 0) * days;
    return {
      id: index + 1,
      item_id: item.item_id,
      item_name: source?.name ?? item.item_id,
      size: item.size || 'ALL',
      quantity: item.quantity,
      subtotal: unitPrice * item.quantity,
      ...(item.note ? { note: item.note } : {}),
    };
  });
  const totalCost = items.reduce((total, item) => total + item.subtotal, 0);
  const id = `ORD-20261117-${String(orders.length + 1).padStart(3, '0')}`;

  return {
    id,
    customer_id: `CUST-${String(orders.length + 1).padStart(3, '0')}`,
    customer_name: input.customer_name,
    customer_phone: input.customer_phone,
    customer_origin: input.customer_origin,
    pickup_date: input.pickup_date,
    return_date: input.return_date,
    rental_days: rentalDays(input.pickup_date, input.return_date),
    payment_method: input.payment_method,
    collateral: null,
    items,
    total_cost: totalCost,
    status: 'DIAJUKAN',
    source: input.source || 'OFFLINE_WALKIN',
    notes: input.notes || null,
    is_overdue: false,
    status_history: [
      {
        status: 'DIAJUKAN',
        changed_at: now,
        changed_by: AUTH_USER.username,
        note: 'Pesanan dibuat',
      },
    ],
    created_at: now,
    updated_at: now,
  };
}

function updateOrderStatus(
  order: OrderDTO,
  input: OrderStatusUpdateInput,
  res: ServerResponse
): void {
  const allowed: Record<OrderDTO['status'], OrderDTO['status'][]> = {
    DIAJUKAN: ['DISIAPKAN', 'DIAMBIL', 'BATAL'],
    DISIAPKAN: ['DIAMBIL', 'BATAL'],
    DIAMBIL: ['DIKEMBALIKAN'],
    DIKEMBALIKAN: [],
    BATAL: [],
  };

  if (!allowed[order.status].includes(input.status)) {
    sendError(
      res,
      409,
      'INVALID_STATUS_TRANSITION',
      `Perpindahan status pesanan dari ${order.status} ke ${input.status} tidak diperbolehkan`
    );
    return;
  }

  if (input.status === 'DIAMBIL' && !input.collateral?.type) {
    sendError(
      res,
      422,
      'VALIDATION_ERROR',
      'Jaminan identitas fisik wajib dicatat saat alat diambil penyewa',
      [
        {
          field: 'collateral.type',
          code: 'COLLATERAL_REQUIRED',
          message: 'Jenis dokumen jaminan wajib diisi saat status diubah menjadi DIAMBIL',
        },
      ]
    );
    return;
  }

  order.status = input.status;
  if (input.collateral?.type) {
    order.collateral = {
      type: input.collateral.type,
      status: 'DITAHAN',
      note: input.collateral.note ?? null,
    };
  }
  order.status_history.push({
    status: input.status,
    changed_at: new Date().toISOString(),
    changed_by: AUTH_USER.username,
    note: input.note ?? null,
  });
  order.updated_at = new Date().toISOString();
  sendData(res, order, 'Status pesanan berhasil diperbarui');
}

async function readBody(req: AsyncIterable<Buffer | string>): Promise<unknown> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  if (chunks.length === 0) return undefined;
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function startContractServer(): Promise<ContractServer> {
  const requests: ContractRequestRecord[] = [];

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || '/', 'http://127.0.0.1');
      const path = url.pathname.replace('/api/v1', '') || '/';
      const body = await readBody(req);
      const record: ContractRequestRecord = {
        method: req.method || 'GET',
        path,
        query: Object.fromEntries(url.searchParams),
        headers: req.headers,
        body,
      };
      requests.push(record);

      if (record.method === 'POST' && path === '/auth/login') {
        const credentials = body as { username?: string; password?: string };
        if (credentials?.username === 'pegawai1' && credentials?.password === 'sabana2026!') {
          sendData(res, AUTH_DATA, 'Login berhasil');
          return;
        }
        sendError(res, 401, 'INVALID_CREDENTIALS', 'Username atau password salah');
        return;
      }

      if (record.headers.authorization !== `Bearer ${AUTH_DATA.token}`) {
        sendError(res, 401, 'UNAUTHORIZED', 'Akses ditolak: token autentikasi tidak valid atau tidak disediakan');
        return;
      }

      if (record.method === 'GET' && path === '/auth/me') {
        sendData(res, AUTH_USER, 'Profil pegawai');
        return;
      }

      if (record.method === 'POST' && path === '/auth/logout') {
        json(res, 200, { message: 'Logout berhasil' });
        return;
      }

      if (record.method === 'GET' && path === '/items') {
        const active = record.query.is_active !== 'false';
        const limit = Number(record.query.limit || 20);
        sendPaginated(
          res,
          ITEMS.filter((item) => item.is_active === active),
          {
            limit,
            meta: { catalog_version: '2026-11-14T09:30:00Z' },
          }
        );
        return;
      }

      if (record.method === 'POST' && path === '/items') {
        const input = body as Omit<ItemDTO, 'item_id' | 'available_stock' | 'is_active' | 'created_at' | 'updated_at'>;
        const now = new Date().toISOString();
        const item: ItemDTO = {
          ...input,
          item_id: 'NEW-01',
          available_stock: input.total_stock,
          is_active: true,
          created_at: now,
          updated_at: now,
        };
        sendData(res, item, 'Alat berhasil ditambahkan');
        return;
      }

      if (record.method === 'PATCH' && path.startsWith('/items/')) {
        const itemId = decodeURIComponent(path.slice('/items/'.length));
        const item = ITEMS.find((candidate) => candidate.item_id === itemId);
        if (!item) {
          sendError(res, 404, 'ITEM_NOT_FOUND', 'Data alat dengan ID yang diminta tidak ditemukan');
          return;
        }
        const input = body as Partial<ItemDTO>;
        Object.assign(item, input, { updated_at: new Date().toISOString() });
        sendData(res, item, 'Data alat berhasil diperbarui');
        return;
      }

      if (record.method === 'GET' && path === '/stock-conditions') {
        sendData(res, CONDITIONS, 'Daftar kondisi alat');
        return;
      }

      if (record.method === 'POST' && path === '/stock-conditions/transitions') {
        const input = body as {
          item_id: string;
          from_condition: string;
          to_condition: string;
          quantity: number;
        };
        const allowed: Record<string, string[]> = {
          READY: ['KOTOR', 'RUSAK'],
          KOTOR: ['DICUCI', 'AFKIR'],
          DICUCI: ['READY'],
          RUSAK: ['DIPERBAIKI', 'AFKIR'],
          DIPERBAIKI: ['READY'],
        };
        if (!(allowed[input.from_condition] || []).includes(input.to_condition)) {
          sendError(
            res,
            422,
            'INVALID_CONDITION_TRANSITION',
            `Perpindahan kondisi dari ${input.from_condition} ke ${input.to_condition} tidak diizinkan`
          );
          return;
        }
        const fromEntry = CONDITIONS.find(
          (entry) =>
            entry.item_id === input.item_id && entry.condition === input.from_condition
        );
        if (!fromEntry || fromEntry.quantity < input.quantity) {
          sendError(
            res,
            422,
            'INSUFFICIENT_STOCK_FOR_TRANSITION',
            'Jumlah unit kondisi tidak mencukupi'
          );
          return;
        }
        fromEntry.quantity -= input.quantity;
        let newToQty = 0;
        if (input.to_condition === 'AFKIR') {
          const item = ITEMS.find((entry) => entry.item_id === input.item_id);
          if (item) {
            item.total_stock = Math.max(0, item.total_stock - input.quantity);
            newToQty = item.total_stock;
          }
        } else {
          let toEntry = CONDITIONS.find(
            (entry) =>
              entry.item_id === input.item_id && entry.condition === input.to_condition
          );
          if (!toEntry) {
            toEntry = {
              item_id: input.item_id,
              name: fromEntry.name,
              condition: input.to_condition as StockConditionItemDTO['condition'],
              quantity: 0,
              updated_at: new Date().toISOString(),
            };
            CONDITIONS.push(toEntry);
          }
          toEntry.quantity += input.quantity;
          newToQty = toEntry.quantity;
        }
        sendData(
          res,
          {
            item_id: input.item_id,
            from_condition: input.from_condition,
            to_condition: input.to_condition,
            quantity: input.quantity,
            new_from_quantity: fromEntry.quantity,
            new_to_quantity: newToQty,
          },
          'Transisi kondisi alat berhasil disimpan'
        );
        return;
      }

      if (record.method === 'GET' && path === '/orders') {
        const limit = Number(record.query.limit || 20);
        const includeDetails = record.query.include_details === 'true';
        sendPaginated(res, includeDetails ? orders : orders.map(toSummary), { limit });
        return;
      }

      if (record.method === 'POST' && path === '/orders') {
        const order = createOrder(body as OrderCreateInput);
        orders.push(order);
        sendData(res, order, 'Pesanan berhasil dibuat');
        return;
      }

      if (record.method === 'GET' && path.startsWith('/orders/')) {
        const orderId = decodeURIComponent(path.slice('/orders/'.length));
        const order = orders.find((candidate) => candidate.id === orderId);
        if (!order) {
          sendError(res, 404, 'ORDER_NOT_FOUND', 'Pesanan dengan ID yang diminta tidak ditemukan');
          return;
        }
        sendData(res, order, 'Detail pesanan');
        return;
      }

      if (record.method === 'PATCH' && path.includes('/status')) {
        const orderId = decodeURIComponent(path.split('/')[2] || '');
        const order = orders.find((candidate) => candidate.id === orderId);
        if (!order) {
          sendError(res, 404, 'ORDER_NOT_FOUND', 'Pesanan dengan ID yang diminta tidak ditemukan');
          return;
        }
        updateOrderStatus(order, body as OrderStatusUpdateInput, res);
        return;
      }

      if (record.method === 'POST' && path.includes('/condition-records')) {
        const orderId = decodeURIComponent(path.split('/')[2] || '');
        const input = body as { records?: unknown[] };
        sendData(
          res,
          { order_id: orderId, records_count: input.records?.length ?? 0 },
          'Kondisi fisik alat berhasil dicatat'
        );
        return;
      }

      sendError(res, 404, 'NOT_FOUND', 'Endpoint tidak ditemukan');
    } catch (error) {
      sendError(
        res,
        500,
        'INTERNAL_ERROR',
        error instanceof Error ? error.message : 'Terjadi kesalahan pada server kontrak'
      );
    }
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const address = server.address() as AddressInfo;

  return {
    baseUrl: `http://127.0.0.1:${address.port}/api/v1`,
    requests,
    resetRequests: () => {
      requests.length = 0;
    },
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}
