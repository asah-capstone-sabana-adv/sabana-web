import test from 'node:test';
import assert from 'node:assert/strict';
import {
  type DetailedStockItem,
  type OrderRecord,
  validateStockConservation,
  checkEquipmentAvailability,
  canTransitionOrderStatus,
  executeOrderTransition,
  transitionEquipmentCondition,
  createWalkInDirectOrder,
  createCustomerCatalogOrder,
  adjustTotalStockAsset,
  computeDailyRecap,
  computeInventoryOverview,
  toOutdoorEquipmentList,
} from './systemDiagramLogic';

const mockStock: DetailedStockItem[] = [
  {
    id: 'eq-1',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda',
    brand: 'Consina',
    rentalPricePerDay: 45000,
    totalStock: 10,
    stockReady: 8,
    stockPrepared: 0,
    stockInUse: 1,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
  },
  {
    id: 'eq-2',
    name: 'Carrier Deuter Aircontact 60L',
    category: 'Carrier & Tas',
    brand: 'Deuter',
    rentalPricePerDay: 50000,
    totalStock: 8,
    stockReady: 4,
    stockPrepared: 0,
    stockInUse: 2,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 1,
    stockRepairing: 0,
  },
];

function makeOrder(overrides: Partial<OrderRecord> = {}): OrderRecord {
  return {
    id: 'ord-1',
    receiptCode: 'ord-1',
    customerName: 'Budi Santoso',
    customerPhone: '081234567890',
    customerOrigin: 'Jogja',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    rentalDays: 3,
    paymentMethod: 'Tunai',
    guaranteeType: 'KTP',
    items: [
      {
        id: 'ord-1-1',
        orderItemId: 1,
        equipmentId: 'eq-1',
        name: 'Tenda Borneo',
        qty: 2,
        pricePerDay: 45000,
      },
    ],
    status: 'Diajukan',
    source: 'chat-ai',
    totalAmount: 180000,
    paymentRecorded: false,
    createdAt: '2026-11-12T08:00:00Z',
    updatedAt: '2026-11-12T08:00:00Z',
    ...overrides,
  };
}

test('validateStockConservation confirms sum of conditions equals totalStock', () => {
  assert.equal(validateStockConservation(mockStock[0]), true);
  assert.equal(validateStockConservation(mockStock[1]), true);
});

test('checkEquipmentAvailability checks current ready stock', () => {
  const resultAvailable = checkEquipmentAvailability(mockStock[0], 2);
  assert.equal(resultAvailable.available, true);
  assert.equal(resultAvailable.currentReady, 8);

  const resultExceeded = checkEquipmentAvailability(mockStock[1], 10);
  assert.equal(resultExceeded.available, false);
});

test('canTransitionOrderStatus enforces the 5-status contract lifecycle', () => {
  assert.equal(canTransitionOrderStatus('Diajukan', 'Disiapkan'), true);
  assert.equal(canTransitionOrderStatus('Diajukan', 'Diambil'), true);
  assert.equal(canTransitionOrderStatus('Diajukan', 'Batal'), true);
  assert.equal(canTransitionOrderStatus('Diajukan', 'Dikembalikan'), false);

  assert.equal(canTransitionOrderStatus('Disiapkan', 'Diambil'), true);
  assert.equal(canTransitionOrderStatus('Disiapkan', 'Batal'), true);
  assert.equal(canTransitionOrderStatus('Disiapkan', 'Dikembalikan'), false);

  assert.equal(canTransitionOrderStatus('Diambil', 'Dikembalikan'), true);
  assert.equal(canTransitionOrderStatus('Diambil', 'Batal'), false);

  assert.equal(canTransitionOrderStatus('Dikembalikan', 'Diajukan'), false);
  assert.equal(canTransitionOrderStatus('Batal', 'Diajukan'), false);
});

test('executeOrderTransition Booking -> Diambil deducts Ready and records collateral', () => {
  const order = makeOrder();
  const result = executeOrderTransition(order, 'Diambil', mockStock);

  assert.equal(result.success, true);
  assert.equal(result.order.status, 'Diambil');
  assert.equal(result.order.paymentRecorded, true);
  assert.equal(result.order.collateralStatus, 'DITAHAN');

  const tenda = result.stockItems.find((stock) => stock.id === 'eq-1')!;
  assert.equal(tenda.stockReady, 6);
  assert.equal(tenda.stockInUse, 3);
  assert.equal(validateStockConservation(tenda), true);
});

test('executeOrderTransition Booking -> Batal leaves stock untouched', () => {
  const order = makeOrder();
  const result = executeOrderTransition(order, 'Batal', mockStock);

  assert.equal(result.success, true);
  assert.equal(result.order.status, 'Batal');
  assert.deepEqual(result.stockItems, mockStock);
});

test('executeOrderTransition Diambil -> Dikembalikan splits good, dirty, and damaged units', () => {
  const order = makeOrder({
    status: 'Diambil',
    paymentRecorded: true,
    items: [
      {
        id: 'ord-1-1',
        orderItemId: 1,
        equipmentId: 'eq-1',
        name: 'Tenda Borneo',
        qty: 3,
        pricePerDay: 45000,
      },
    ],
  });
  const inUseStocks = [{ ...mockStock[0], stockReady: 6, stockInUse: 3 }];
  const breakdown = [
    {
      equipmentId: 'eq-1',
      orderItemId: 1,
      name: 'Tenda Borneo',
      totalQty: 3,
      goodQty: 1,
      dirtyQty: 1,
      damagedQty: 1,
    },
  ];

  const result = executeOrderTransition(
    order,
    'Dikembalikan',
    inUseStocks,
    breakdown
  );

  assert.equal(result.success, true);
  assert.equal(result.order.status, 'Dikembalikan');
  assert.deepEqual(result.order.returnConditions, breakdown);

  const tenda = result.stockItems.find((stock) => stock.id === 'eq-1')!;
  assert.equal(tenda.stockInUse, 0);
  assert.equal(tenda.stockReady, 7);
  assert.equal(tenda.stockDirty, 2);
  assert.equal(tenda.stockDamaged, 1);
  assert.equal(validateStockConservation(tenda), true);
});

test('executeOrderTransition rejects invalid jumps and insufficient stock', () => {
  const invalid = executeOrderTransition(makeOrder(), 'Dikembalikan', mockStock);
  assert.equal(invalid.success, false);

  const insufficient = executeOrderTransition(
    makeOrder({
      items: [
        {
          id: 'ord-1-1',
          equipmentId: 'eq-1',
          name: 'Tenda Borneo',
          qty: 20,
          pricePerDay: 45000,
        },
      ],
    }),
    'Diambil',
    mockStock
  );
  assert.equal(insufficient.success, false);
  assert.match(insufficient.error || '', /tidak mencukupi/i);
});

test('createWalkInDirectOrder creates a Booking without touching stock', () => {
  const result = createWalkInDirectOrder(
    {
      customerName: 'Dimas Walk-in',
      customerPhone: '0811223344',
      pickupDate: '2026-11-12',
      returnDate: '2026-11-14',
      guaranteeType: 'SIM',
      items: [
        {
          id: 'oi-w1',
          equipmentId: 'eq-1',
          name: 'Tenda Borneo',
          qty: 1,
          pricePerDay: 45000,
        },
      ],
      totalAmount: 135000,
    },
    mockStock
  );

  assert.equal(result.success, true);
  assert.equal(result.order?.status, 'Diajukan');
  assert.equal(result.order?.paymentRecorded, false);
  assert.deepEqual(result.stockItems, mockStock);
});

test('createCustomerCatalogOrder creates a Diajukan from the catalog source', () => {
  const catalogOrder = createCustomerCatalogOrder({
    customerName: 'Anisa Sleman',
    customerPhone: '0813998877',
    customerOrigin: 'Yogyakarta',
    pickupDate: '2026-11-15',
    returnDate: '2026-11-17',
    guaranteeType: 'KTP',
    items: [],
    totalAmount: 90000,
  });

  assert.equal(catalogOrder.status, 'Diajukan');
  assert.equal(catalogOrder.source, 'katalog-online');
  assert.equal(catalogOrder.rentalDays, 1);
});

test('transitionEquipmentCondition processes wash, repair, and afkir workflows', () => {
  const item: DetailedStockItem = {
    ...mockStock[0],
    id: 'eq-test',
    totalStock: 5,
    stockReady: 2,
    stockInUse: 0,
    stockDirty: 2,
    stockWashing: 0,
    stockDamaged: 1,
    stockRepairing: 0,
  };

  const step1 = transitionEquipmentCondition(item, 'kotorToCuci');
  assert.equal(step1.stockDirty, 1);
  assert.equal(step1.stockWashing, 1);
  assert.equal(validateStockConservation(step1), true);

  const step2 = transitionEquipmentCondition(step1, 'cuciToReady');
  assert.equal(step2.stockWashing, 0);
  assert.equal(step2.stockReady, 3);
  assert.equal(validateStockConservation(step2), true);

  const step3 = transitionEquipmentCondition(step2, 'rusakToPerbaiki');
  assert.equal(step3.stockDamaged, 0);
  assert.equal(step3.stockRepairing, 1);
  assert.equal(validateStockConservation(step3), true);

  const step4 = transitionEquipmentCondition(step3, 'afkirKotor');
  assert.equal(step4.stockDirty, 0);
  assert.equal(step4.totalStock, 4);
  assert.equal(step4.stockDiscarded, 1);
  assert.equal(validateStockConservation(step4), true);
});

test('adjustTotalStockAsset adds and subtracts totalStock and stockReady', () => {
  const added = adjustTotalStockAsset(mockStock[0], 3);
  assert.equal(added.success, true);
  assert.equal(added.item.totalStock, 13);
  assert.equal(added.item.stockReady, 11);
  assert.equal(validateStockConservation(added.item), true);

  const reduced = adjustTotalStockAsset(added.item, -2);
  assert.equal(reduced.success, true);
  assert.equal(reduced.item.totalStock, 11);
  assert.equal(reduced.item.stockReady, 9);
  assert.equal(validateStockConservation(reduced.item), true);

  const invalid = adjustTotalStockAsset(mockStock[1], -10);
  assert.equal(invalid.success, false);
});

test('computeDailyRecap and computeInventoryOverview calculate live counts', () => {
  const sampleOrders: OrderRecord[] = [
    makeOrder({
      id: 'o-1',
      receiptCode: 'o-1',
      status: 'Diajukan',
      pickupDate: '2026-11-12',
      items: [],
      totalAmount: 100000,
      paymentRecorded: false,
    }),
    makeOrder({
      id: 'o-2',
      receiptCode: 'o-2',
      status: 'Diambil',
      pickupDate: '2026-11-10',
      returnDate: '2026-11-11',
      items: [],
      totalAmount: 200000,
      paymentRecorded: true,
    }),
  ];

  const recap = computeDailyRecap(sampleOrders, mockStock, '2026-11-12');
  assert.equal(recap.totalPreparedOrders, 1);
  assert.equal(recap.terlambat.length, 1);
  assert.equal(recap.totalUnitsOut, 3);
  assert.equal(recap.totalMaintenanceUnits, 3);

  const overview = computeInventoryOverview(mockStock, sampleOrders);
  assert.equal(overview.totalAsset, 18);
  assert.equal(overview.totalReady, 12);
  assert.equal(overview.totalActiveRevenue, 300000);
  assert.equal(overview.recordedRevenue, 200000);
  assert.equal(overview.expenseAvailable, false);

  const mapped = toOutdoorEquipmentList(mockStock);
  assert.equal(mapped.length, 2);
  assert.equal(mapped[0].stockReady, 8);
});
