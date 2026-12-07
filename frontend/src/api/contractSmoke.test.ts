import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { ApiRequestError } from './errors';
import { startContractServer, type ContractServer } from './contractServer';

const TOKEN_KEY = 'sabana_auth_token';
const USER_KEY = 'sabana_current_user';
const EXPIRES_KEY = 'sabana_auth_expires_at';

let contract: ContractServer;
let authApi: typeof import('./auth').authApi;
let inventoryApi: typeof import('./inventory').inventoryApi;
let ordersApi: typeof import('./orders').ordersApi;
let authSession: typeof import('../utils/authSession');
let unauthorizedEvents = 0;

const previousMockMode = process.env.VITE_USE_MOCK;
const previousApiUrl = process.env.VITE_API_URL;
const previousWindow = (globalThis as Record<string, unknown>).window;

function createStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() {
      return values.size;
    },
    clear() {
      values.clear();
    },
    getItem(key: string) {
      return values.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(values.keys())[index] ?? null;
    },
    removeItem(key: string) {
      values.delete(key);
    },
    setItem(key: string, value: string) {
      values.set(key, String(value));
    },
  };
}

function installBrowserEnvironment(): void {
  const browserWindow = {
    localStorage: createStorage(),
    sessionStorage: createStorage(),
    dispatchEvent(event: Event) {
      if (event.type === 'sabana:unauthorized') unauthorizedEvents += 1;
      return true;
    },
  };

  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: browserWindow,
  });
}

async function login(): Promise<void> {
  authSession.clearSession();
  await authApi.login({
    username: 'pegawai1',
    password: 'sabana2026!',
    rememberMe: true,
  });
}

function requestsTo(path: string) {
  return contract.requests.filter((request) => request.path === path);
}

before(async () => {
  installBrowserEnvironment();
  contract = await startContractServer();
  process.env.VITE_USE_MOCK = 'false';
  process.env.VITE_API_URL = contract.baseUrl;

  authSession = await import('../utils/authSession');
  authApi = (await import('./auth')).authApi;
  inventoryApi = (await import('./inventory')).inventoryApi;
  ordersApi = (await import('./orders')).ordersApi;
});

after(async () => {
  await contract.close();
  if (previousMockMode === undefined) delete process.env.VITE_USE_MOCK;
  else process.env.VITE_USE_MOCK = previousMockMode;
  if (previousApiUrl === undefined) delete process.env.VITE_API_URL;
  else process.env.VITE_API_URL = previousApiUrl;
  if (previousWindow === undefined) {
    delete (globalThis as Record<string, unknown>).window;
  } else {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: previousWindow,
    });
  }
});

test('contract smoke: login, session, items, orders, and walk-in', async (t) => {
  await t.test('rejects invalid login without clearing a real session event', async () => {
    unauthorizedEvents = 0;
    await authSession.clearSession();
    contract.resetRequests();

    await assert.rejects(
      () =>
        authApi.login({
          username: 'pegawai1',
          password: 'password-salah',
        }),
      (error: unknown) => {
        assert.ok(error instanceof ApiRequestError);
        assert.equal(error.status, 401);
        assert.equal(error.code, 'INVALID_CREDENTIALS');
        assert.match(error.message, /Username atau password salah/);
        return true;
      }
    );

    assert.equal(authSession.readSession(), null);
    assert.equal(unauthorizedEvents, 0);
  });

  await t.test('stores login session and sends the bearer token', async () => {
    contract.resetRequests();

    const result = await authApi.login({
      username: 'pegawai1',
      password: 'sabana2026!',
      rememberMe: true,
    });

    assert.equal(result.token, 'contract-smoke-token');
    assert.equal(result.user.username, 'pegawai1');
    assert.equal(result.expiresIn, 28800);

    const stored = authSession.readSession();
    assert.ok(stored);
    assert.equal(stored.token, 'contract-smoke-token');
    assert.equal(stored.user.name, 'Pegawai Toko Jombor');

    const profile = await authApi.getProfile();
    assert.equal(profile.username, 'pegawai1');

    const loginRequest = requestsTo('/auth/login').at(-1);
    assert.equal(loginRequest?.method, 'POST');
    assert.deepEqual(loginRequest?.body, {
      username: 'pegawai1',
      password: 'sabana2026!',
    });

    const meRequest = requestsTo('/auth/me').at(-1);
    assert.equal(meRequest?.headers.authorization, 'Bearer contract-smoke-token');
  });

  await t.test('clears the session and emits one event on protected 401', async () => {
    const storage = window.localStorage;
    storage.setItem(TOKEN_KEY, 'expired-token');
    storage.setItem(
      USER_KEY,
      JSON.stringify({ id: '1', username: 'pegawai1', name: 'Pegawai Toko Jombor', role: 'staff' })
    );
    storage.setItem(EXPIRES_KEY, String(Date.now() + 60000));
    unauthorizedEvents = 0;
    contract.resetRequests();

    await assert.rejects(
      () => authApi.getProfile(),
      (error: unknown) => {
        assert.ok(error instanceof ApiRequestError);
        assert.equal(error.status, 401);
        assert.equal(error.code, 'UNAUTHORIZED');
        return true;
      }
    );

    assert.equal(authSession.readSession(), null);
    assert.equal(unauthorizedEvents, 1);
    assert.equal(requestsTo('/auth/me').at(-1)?.headers.authorization, 'Bearer expired-token');
  });

  await t.test('loads active and inactive items and maps contract fields', async () => {
    await login();
    contract.resetRequests();

    const items = await inventoryApi.getEquipment();
    const itemRequests = requestsTo('/items');

    assert.equal(itemRequests.length, 2);
    assert.deepEqual(
      itemRequests.map((request) => request.query.is_active).sort(),
      ['false', 'true']
    );
    for (const request of itemRequests) {
      assert.equal(request.query.limit, '100');
    }

    const active = items.find((item) => item.id === 'TND-01');
    const inactive = items.find((item) => item.id === 'CRR-01');
    assert.ok(active);
    assert.ok(inactive);
    assert.equal(active.capacity, '4 Orang');
    assert.equal(active.category, 'Tenda');
    assert.equal(active.isActive, true);
    assert.equal(inactive.isActive, false);
    assert.equal(inactive.category, 'Carrier & Tas');
  });

  await t.test('loads stock conditions and item creation without is_active', async () => {
    contract.resetRequests();

    const conditions = await inventoryApi.getStockConditions();
    assert.equal(conditions.length, 2);
    assert.ok(conditions.some((condition) => condition.condition === 'KOTOR'));

    const created = await inventoryApi.createItem({
      name: 'Matras Contract',
      category: 'Sleeping Gear',
      capacity: '200x100cm',
      total_stock: 4,
      price_per_day: 15000,
      price_3day: 30000,
    });

    assert.equal(created.item_id, 'NEW-01');
    assert.equal(created.capacity, '200x100cm');

    const createRequest = requestsTo('/items').find((request) => request.method === 'POST');
    assert.ok(createRequest);
    assert.deepEqual(createRequest.body, {
      name: 'Matras Contract',
      category: 'Sleeping Gear',
      capacity: '200x100cm',
      total_stock: 4,
      price_per_day: 15000,
      price_3day: 30000,
    });
    assert.equal('is_active' in (createRequest.body as Record<string, unknown>), false);
  });

  await t.test('sends order filters and maps nested collateral and status history', async () => {
    contract.resetRequests();

    const result = await ordersApi.getOrders({
      status: 'Diajukan',
      search: 'Budi',
      source: 'offline-walkin',
      startDate: '2026-11-01',
      endDate: '2026-11-30',
      isOverdue: false,
    });

    const listRequest = requestsTo('/orders').find((request) => request.method === 'GET');
    assert.ok(listRequest);
    assert.equal(listRequest.query.status, 'DIAJUKAN');
    assert.equal(listRequest.query.q, 'Budi');
    assert.equal(listRequest.query.source, 'OFFLINE_WALKIN');
    assert.equal(listRequest.query.start_date, '2026-11-01');
    assert.equal(listRequest.query.end_date, '2026-11-30');
    assert.equal(listRequest.query.is_overdue, 'false');
    assert.equal(listRequest.query.limit, '100');
    assert.equal(listRequest.query.include_details, 'true');
    assert.equal(
      requestsTo('/orders/').filter((request) => request.method === 'GET').length,
      0
    );

    assert.equal(result.length, 1);
    assert.equal(result[0].customerId, 'CUST-001');
    assert.equal(result[0].items.length, 1);
    assert.equal(result[0].statusHistory?.[0].status, 'Diajukan');
    assert.equal(result[0].statusHistory?.[0].changedBy, 'pegawai1');
  });

  await t.test('creates a walk-in order with contract body fields', async () => {
    contract.resetRequests();

    const created = await ordersApi.createOrder({
      customerName: 'Dimas Setiawan',
      customerPhone: '085712345678',
      customerOrigin: 'Sleman',
      pickupDate: '2026-11-20',
      returnDate: '2026-11-22',
      paymentMethod: 'Tunai',
      items: [{ equipmentId: 'TND-01', qty: 2, size: 'ALL', note: 'Tenda utama' }],
      notes: 'Transaksi walk-in',
      source: 'offline-walkin',
    });

    assert.equal(created.status, 'Diajukan');
    assert.equal(created.paymentMethod, 'Tunai');
    assert.equal(created.rentalDays, 3);
    assert.equal(created.totalAmount, 200000);

    const createRequest = requestsTo('/orders').find((request) => request.method === 'POST');
    assert.ok(createRequest);
    assert.deepEqual(createRequest.body, {
      customer_name: 'Dimas Setiawan',
      customer_phone: '085712345678',
      customer_origin: 'JOGJA',
      pickup_date: '2026-11-20',
      return_date: '2026-11-22',
      payment_method: 'TUNAI',
      items: [
        {
          item_id: 'TND-01',
          size: 'ALL',
          quantity: 2,
          note: 'Tenda utama',
        },
      ],
      notes: 'Transaksi walk-in',
      source: 'OFFLINE_WALKIN',
    });
  });

  await t.test('updates walk-in status with collateral and records return conditions', async () => {
    const created = await ordersApi.createOrder({
      customerName: 'Rina Walk-in',
      customerPhone: '081200001111',
      customerOrigin: 'Bantul',
      pickupDate: '2026-11-21',
      returnDate: '2026-11-22',
      paymentMethod: 'Tunai',
      items: [{ equipmentId: 'TND-01', qty: 1 }],
      source: 'offline-walkin',
    });

    contract.resetRequests();
    const taken = await ordersApi.updateOrderStatus(created.id, {
      status: 'Diambil',
      guaranteeType: 'KTP',
    });

    assert.equal(taken.status, 'Diambil');
    assert.equal(taken.guaranteeType, 'KTP');
    assert.equal(taken.collateralStatus, 'DITAHAN');

    const statusRequest = contract.requests.find(
      (request) => request.method === 'PATCH' && request.path.endsWith('/status')
    );
    assert.ok(statusRequest);
    assert.deepEqual(statusRequest.body, {
      status: 'DIAMBIL',
      collateral: { type: 'KTP' },
    });

    const returned = await ordersApi.updateOrderStatus(created.id, {
      status: 'Dikembalikan',
    });
    assert.equal(returned.status, 'Dikembalikan');

    contract.resetRequests();
    await ordersApi.addConditionRecords(created.id, [
      {
        equipmentId: 'TND-01',
        orderItemId: returned.items[0].orderItemId,
        name: returned.items[0].name,
        totalQty: 1,
        goodQty: 0,
        dirtyQty: 1,
        damagedQty: 0,
      },
    ]);

    const conditionRequest = contract.requests.find(
      (request) => request.method === 'POST' && request.path.endsWith('/condition-records')
    );
    assert.ok(conditionRequest);
    assert.deepEqual(conditionRequest.body, {
      records: [
        {
          order_item_id: returned.items[0].orderItemId,
          condition: 'KOTOR',
          quantity: 1,
        },
      ],
    });
  });

  await t.test('surfaces invalid order transitions as normalized errors', async () => {
    const created = await ordersApi.createOrder({
      customerName: 'Invalid Transition',
      customerPhone: '081233334444',
      customerOrigin: 'Jogja',
      pickupDate: '2026-11-21',
      returnDate: '2026-11-22',
      paymentMethod: 'Tunai',
      items: [{ equipmentId: 'TND-01', qty: 1 }],
      source: 'offline-walkin',
    });

    await assert.rejects(
      () =>
        ordersApi.updateOrderStatus(created.id, {
          status: 'Dikembalikan',
        }),
      (error: unknown) => {
        assert.ok(error instanceof ApiRequestError);
        assert.equal(error.status, 409);
        assert.equal(error.code, 'INVALID_STATUS_TRANSITION');
        return true;
      }
    );
  });

  await t.test('supports READY -> KOTOR / RUSAK transitions and stock conservation', async () => {
    const dirtyResult = await inventoryApi.transitionCondition('TND-01', 'READY', 'KOTOR', 1);
    assert.equal(dirtyResult.from_condition, 'READY');
    assert.equal(dirtyResult.to_condition, 'KOTOR');
    assert.equal(dirtyResult.quantity, 1);

    const washResult = await inventoryApi.transitionCondition('TND-01', 'KOTOR', 'DICUCI', 1);
    assert.equal(washResult.to_condition, 'DICUCI');

    const readyResult = await inventoryApi.transitionCondition('TND-01', 'DICUCI', 'READY', 1);
    assert.equal(readyResult.to_condition, 'READY');
    assert.equal(readyResult.new_to_quantity, dirtyResult.new_from_quantity + 1);

    await assert.rejects(
      () => inventoryApi.transitionCondition('TND-01', 'READY', 'DICUCI', 1),
      (error: unknown) => {
        assert.ok(error instanceof ApiRequestError);
        assert.equal(error.status, 422);
        assert.equal(error.code, 'INVALID_CONDITION_TRANSITION');
        return true;
      }
    );
  });

  await t.test('unfiltered getOrders merges recent orders and active statuses without duplicates', async () => {
    contract.resetRequests();

    const allOrders = await ordersApi.getOrders();
    const listRequests = requestsTo('/orders').filter((request) => request.method === 'GET');
    const requestedStatuses = listRequests
      .map((request) => request.query.status)
      .filter(Boolean)
      .sort();

    assert.deepEqual(requestedStatuses, ['DIAJUKAN', 'DIAMBIL', 'DISIAPKAN']);
    assert.ok(listRequests.some((request) => !request.query.status && request.query.limit === '100'));

    const ids = allOrders.map((order) => order.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.length >= 1);
  });
});
