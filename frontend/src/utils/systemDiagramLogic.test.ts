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
} from './systemDiagramLogic';

const mockStock: DetailedStockItem[] = [
  {
    id: 'eq-1',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda Domes',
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

test('validateStockConservation confirms sum of conditions equals totalStock', () => {
  assert.equal(validateStockConservation(mockStock[0]), true);
  assert.equal(validateStockConservation(mockStock[1]), true);
});

test('checkEquipmentAvailability checks current stock without date as specified on Page 2', () => {
  const resultAvailable = checkEquipmentAvailability(mockStock[0], 2);
  assert.equal(resultAvailable.available, true);
  assert.equal(resultAvailable.currentReady, 8);

  const resultExceeded = checkEquipmentAvailability(mockStock[1], 10);
  assert.equal(resultExceeded.available, false);
});

test('canTransitionOrderStatus enforces valid status flow according to Page 4 diagram', () => {
  // Diajukan can go to Booking, Ditolak, or Dibatalkan
  assert.equal(canTransitionOrderStatus('Diajukan', 'Booking'), true);
  assert.equal(canTransitionOrderStatus('Diajukan', 'Ditolak'), true);
  assert.equal(canTransitionOrderStatus('Diajukan', 'Dibatalkan'), true);
  assert.equal(canTransitionOrderStatus('Diajukan', 'Diambil'), false); // Cannot jump straight to Diambil

  // Booking can go to Disiapkan or Dibatalkan
  assert.equal(canTransitionOrderStatus('Booking', 'Disiapkan'), true);
  assert.equal(canTransitionOrderStatus('Booking', 'Dibatalkan'), true);
  assert.equal(canTransitionOrderStatus('Booking', 'Dikembalikan'), false);

  // Disiapkan can go to Diambil or Dibatalkan
  assert.equal(canTransitionOrderStatus('Disiapkan', 'Diambil'), true);
  assert.equal(canTransitionOrderStatus('Disiapkan', 'Dibatalkan'), true);

  // Diambil can only go to Dikembalikan
  assert.equal(canTransitionOrderStatus('Diambil', 'Dikembalikan'), true);
  assert.equal(canTransitionOrderStatus('Diambil', 'Booking'), false);
});

test('executeOrderTransition Booking -> Disiapkan moves stock from Ready to Disiapkan', () => {
  const order: OrderRecord = {
    id: 'ord-1',
    receiptCode: 'SB-RES-1001',
    customerName: 'Budi Santoso',
    customerPhone: '081234567890',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [{ id: 'oi-1', equipmentId: 'eq-1', name: 'Tenda Borneo', qty: 2, pricePerDay: 45000 }],
    status: 'Booking',
    source: 'whatsapp-ai',
    totalAmount: 180000,
    paymentRecorded: false,
    createdAt: '2026-11-12',
  };

  const result = executeOrderTransition(order, 'Disiapkan', mockStock);
  assert.equal(result.success, true);
  assert.equal(result.order.status, 'Disiapkan');

  const updatedTenda = result.stockItems.find((s) => s.id === 'eq-1')!;
  assert.equal(updatedTenda.stockReady, 6); // 8 - 2
  assert.equal(updatedTenda.stockPrepared, 2); // 0 + 2
  assert.equal(validateStockConservation(updatedTenda), true);
});

test('executeOrderTransition Disiapkan -> Diambil records payment and moves Disiapkan to Diambil', () => {
  const preparedStocks: DetailedStockItem[] = [
    { ...mockStock[0], stockReady: 6, stockPrepared: 2 },
  ];

  const order: OrderRecord = {
    id: 'ord-1',
    receiptCode: 'SB-RES-1001',
    customerName: 'Budi Santoso',
    customerPhone: '081234567890',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [{ id: 'oi-1', equipmentId: 'eq-1', name: 'Tenda Borneo', qty: 2, pricePerDay: 45000 }],
    status: 'Disiapkan',
    source: 'whatsapp-ai',
    totalAmount: 180000,
    paymentRecorded: false,
    createdAt: '2026-11-12',
  };

  const result = executeOrderTransition(order, 'Diambil', preparedStocks);
  assert.equal(result.success, true);
  assert.equal(result.order.status, 'Diambil');
  assert.equal(result.order.paymentRecorded, true);

  const tenda = result.stockItems.find((s) => s.id === 'eq-1')!;
  assert.equal(tenda.stockPrepared, 0);
  assert.equal(tenda.stockInUse, 3); // 1 + 2
  assert.equal(validateStockConservation(tenda), true);
});

test('executeOrderTransition Diambil -> Dikembalikan distributes items into Ready, Kotor, and Rusak per condition', () => {
  const inUseStocks: DetailedStockItem[] = [
    { ...mockStock[0], stockReady: 6, stockInUse: 3 },
  ];

  const order: OrderRecord = {
    id: 'ord-1',
    receiptCode: 'SB-RES-1001',
    customerName: 'Budi Santoso',
    customerPhone: '081234567890',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [{ id: 'oi-1', equipmentId: 'eq-1', name: 'Tenda Borneo', qty: 3, pricePerDay: 45000 }],
    status: 'Diambil',
    source: 'whatsapp-ai',
    totalAmount: 270000,
    paymentRecorded: true,
    createdAt: '2026-11-12',
  };

  const returnBreakdown = [
    {
      equipmentId: 'eq-1',
      name: 'Tenda Borneo',
      totalQty: 3,
      goodQty: 1, // 1 Ready
      dirtyQty: 1, // 1 Kotor
      damagedQty: 1, // 1 Rusak
    },
  ];

  const result = executeOrderTransition(order, 'Dikembalikan', inUseStocks, returnBreakdown);
  assert.equal(result.success, true);
  assert.equal(result.order.status, 'Dikembalikan');

  const tenda = result.stockItems.find((s) => s.id === 'eq-1')!;
  assert.equal(tenda.stockInUse, 0);
  assert.equal(tenda.stockReady, 7); // 6 + 1
  assert.equal(tenda.stockDirty, 2); // 1 + 1
  assert.equal(tenda.stockDamaged, 1); // 0 + 1
  assert.equal(validateStockConservation(tenda), true);
});

test('createWalkInDirectOrder shifts stock immediately from Ready to Diambil', () => {
  const result = createWalkInDirectOrder(
    {
      customerName: 'Dimas Walk-in',
      customerPhone: '0811223344',
      pickupDate: '2026-11-12',
      returnDate: '2026-11-14',
      guaranteeType: 'SIM',
      items: [{ id: 'oi-w1', equipmentId: 'eq-1', name: 'Tenda Borneo', qty: 1, pricePerDay: 45000 }],
      totalAmount: 90000,
    },
    mockStock
  );

  assert.equal(result.success, true);
  assert.equal(result.order?.status, 'Diambil');
  assert.equal(result.order?.paymentRecorded, true);

  const tenda = result.stockItems.find((s) => s.id === 'eq-1')!;
  assert.equal(tenda.stockReady, 7); // 8 - 1
  assert.equal(tenda.stockInUse, 2); // 1 + 1
  assert.equal(validateStockConservation(tenda), true);
});

test('createCustomerCatalogOrder creates an order with status Diajukan and receiptCode', () => {
  const catalogOrder = createCustomerCatalogOrder({
    customerName: 'Anisa Sleman',
    customerPhone: '0813998877',
    customerOrigin: 'Yogyakarta',
    pickupDate: '2026-11-15',
    returnDate: '2026-11-17',
    guaranteeType: 'KTP',
    items: [{ id: 'oi-c1', equipmentId: 'eq-1', name: 'Tenda Borneo', qty: 1, pricePerDay: 45000 }],
    totalAmount: 90000,
  });

  assert.equal(catalogOrder.status, 'Diajukan');
  assert.equal(catalogOrder.source, 'katalog');
  assert.ok(catalogOrder.receiptCode.startsWith('SB-RES-'));
});

test('transitionEquipmentCondition processes wash, repair, and afkir workflows accurately', () => {
  const item: DetailedStockItem = {
    id: 'eq-test',
    name: 'Alat Test',
    category: 'Test',
    brand: 'Test',
    rentalPricePerDay: 10000,
    totalStock: 5,
    stockReady: 2,
    stockPrepared: 0,
    stockInUse: 0,
    stockDirty: 2,
    stockWashing: 0,
    stockDamaged: 1,
    stockRepairing: 0,
  };

  // 1. Kotor -> Dicuci
  const step1 = transitionEquipmentCondition(item, 'kotorToCuci');
  assert.equal(step1.stockDirty, 1);
  assert.equal(step1.stockWashing, 1);
  assert.equal(validateStockConservation(step1), true);

  // 2. Dicuci -> Ready
  const step2 = transitionEquipmentCondition(step1, 'cuciToReady');
  assert.equal(step2.stockWashing, 0);
  assert.equal(step2.stockReady, 3);
  assert.equal(validateStockConservation(step2), true);

  // 3. Rusak -> Diperbaiki
  const step3 = transitionEquipmentCondition(step2, 'rusakToPerbaiki');
  assert.equal(step3.stockDamaged, 0);
  assert.equal(step3.stockRepairing, 1);
  assert.equal(validateStockConservation(step3), true);

  // 4. Afkir Kotor reduces total stock
  const step4 = transitionEquipmentCondition(step3, 'afkirKotor');
  assert.equal(step4.stockDirty, 0);
  assert.equal(step4.totalStock, 4); // reduced by 1
  assert.equal(step4.stockDiscarded, 1);
  assert.equal(validateStockConservation(step4), true);
});

import {
  adjustTotalStockAsset,
  computeDailyRecap,
  computeInventoryOverview,
  toOutdoorEquipmentList,
} from './systemDiagramLogic';

test('adjustTotalStockAsset adds and subtracts totalStock and stockReady while maintaining conservation', () => {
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

test('computeDailyRecap and computeInventoryOverview calculate live counts from orders and stocks', () => {
  const sampleOrders: OrderRecord[] = [
    {
      id: 'o-1',
      receiptCode: 'SB-RES-1',
      customerName: 'A',
      customerPhone: '081',
      pickupDate: '2026-11-12',
      returnDate: '2026-11-14',
      guaranteeType: 'KTP',
      items: [],
      status: 'Booking',
      source: 'katalog',
      totalAmount: 100000,
      paymentRecorded: false,
      createdAt: '2026-11-12',
    },
    {
      id: 'o-2',
      receiptCode: 'SB-RES-2',
      customerName: 'B',
      customerPhone: '082',
      pickupDate: '2026-11-10',
      returnDate: '2026-11-11',
      guaranteeType: 'SIM',
      items: [],
      status: 'Diambil',
      source: 'walk-in',
      totalAmount: 200000,
      paymentRecorded: true,
      createdAt: '2026-11-10',
    },
  ];

  const recap = computeDailyRecap(sampleOrders, mockStock, '2026-11-12');
  assert.equal(recap.totalPreparedOrders, 1);
  assert.equal(recap.terlambat.length, 1);
  assert.equal(recap.totalUnitsOut, 3); // 1 + 2 from mockStock
  assert.equal(recap.totalMaintenanceUnits, 3); // 1 dirty + 1 dirty + 1 damaged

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
