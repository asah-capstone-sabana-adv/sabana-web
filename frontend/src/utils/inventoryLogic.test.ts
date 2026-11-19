import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterEquipmentList,
  getMaintenanceTotal,
  matchesQuickTab,
  syncDetailedStocksWithOrders,
  transitionStockCondition,
  type OutdoorEquipment,
  type InventoryFilterState,
} from './inventoryLogic';

const mockItems: OutdoorEquipment[] = [
  {
    id: 't-1',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda',
    brand: 'Consina',
    rentalPricePerDay: 45000,
    totalStock: 10,
    stockReady: 8,
    stockInUse: 1,
    stockDirty: 1,
    stockDamaged: 0,
    badge: 'Populer',
    imageUrl: '',
    rating: 4.8,
    totalRentedCount: 340,
    specifications: { capacity: '4 Orang', weight: '3.2 kg', material: 'Ripstop Polyester 210T' },
    description: 'Tenda dome kapasitas 4 orang dengan double layer waterproof.',
  },
  {
    id: 'c-1',
    name: 'Carrier Deuter Aircontact 60+10L',
    category: 'Carrier & Tas',
    brand: 'Deuter',
    rentalPricePerDay: 50000,
    totalStock: 6,
    stockReady: 0,
    stockInUse: 5,
    stockDirty: 1,
    stockDamaged: 0,
    badge: 'Diskon',
    imageUrl: '',
    rating: 4.9,
    totalRentedCount: 520,
    specifications: { capacity: '60+10 Liter', weight: '2.1 kg', material: 'High Tenacity Polyamide' },
    description: 'Tas gunung ekspedisi ergonomis dengan sirkulasi udara optimal.',
  },
];

const quickTabItems: OutdoorEquipment[] = [
  {
    ...mockItems[0],
    id: 'ready-only',
    name: 'Tenda Ready Only',
    stockReady: 5,
    stockInUse: 0,
    stockDirty: 0,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
  },
  {
    ...mockItems[1],
    id: 'rented-only',
    name: 'Carrier Rented Only',
    stockReady: 0,
    stockInUse: 3,
    stockDirty: 0,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
  },
  {
    ...mockItems[0],
    id: 'maintenance-only',
    name: 'Tenda Maintenance Only',
    stockReady: 0,
    stockInUse: 0,
    stockDirty: 2,
    stockWashing: 1,
    stockDamaged: 0,
    stockRepairing: 0,
  },
  {
    ...mockItems[0],
    id: 'mixed',
    name: 'Tenda Mixed Stock',
    stockReady: 2,
    stockInUse: 1,
    stockDirty: 1,
    stockWashing: 0,
    stockDamaged: 0,
    stockRepairing: 0,
  },
];

const baseQuickTabFilters: Omit<InventoryFilterState, 'quickTab'> = {
  categories: [],
  conditions: [],
  priceRange: [10000, 100000],
  brands: [],
  searchQuery: '',
};

test('filterEquipmentList applies every quick tab', () => {
  const idsFor = (quickTab: InventoryFilterState['quickTab']) =>
    filterEquipmentList(quickTabItems, { ...baseQuickTabFilters, quickTab }).map(
      (item) => item.id
    );

  assert.deepEqual(idsFor('all'), [
    'ready-only',
    'rented-only',
    'maintenance-only',
    'mixed',
  ]);
  assert.deepEqual(idsFor('ready'), ['ready-only', 'mixed']);
  assert.deepEqual(idsFor('inUse'), ['rented-only', 'mixed']);
  assert.deepEqual(idsFor('maintenance'), ['maintenance-only', 'mixed']);
});

test('matchesQuickTab keeps mixed stock items in every relevant tab', () => {
  const mixed = quickTabItems[3];

  assert.equal(matchesQuickTab(mixed, 'all'), true);
  assert.equal(matchesQuickTab(mixed, 'ready'), true);
  assert.equal(matchesQuickTab(mixed, 'inUse'), true);
  assert.equal(matchesQuickTab(mixed, 'maintenance'), true);
  assert.equal(getMaintenanceTotal(mixed), 1);
});

test('filterEquipmentList combines quick tab with search and category', () => {
  const filtered = filterEquipmentList(quickTabItems, {
    ...baseQuickTabFilters,
    quickTab: 'maintenance',
    searchQuery: 'mixed',
    categories: ['Tenda'],
  });

  assert.deepEqual(
    filtered.map((item) => item.id),
    ['mixed']
  );
});

test('filterEquipmentList filters by category', () => {
  const filters: InventoryFilterState = {
    categories: ['Tenda'],
    conditions: [],
    priceRange: [10000, 100000],
    brands: [],
    searchQuery: '',
    quickTab: 'all',
  };
  const filtered = filterEquipmentList(mockItems, filters);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].name, 'Tenda Borneo 4 Person');
});

test('filterEquipmentList filters by quick tab ready', () => {
  const filters: InventoryFilterState = {
    categories: [],
    conditions: [],
    priceRange: [10000, 100000],
    brands: [],
    searchQuery: '',
    quickTab: 'ready',
  };
  const filtered = filterEquipmentList(mockItems, filters);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 't-1');
});

test('transitionStockCondition shifts ready to dirty correctly', () => {
  const item = mockItems[0];
  const updated = transitionStockCondition(item, 'markDirtyToWash');
  assert.equal(updated.stockReady, 7);
  assert.equal(updated.stockDirty, 2);
});

test('transitionStockCondition shifts dirty to ready correctly', () => {
  const item = mockItems[0];
  const updated = transitionStockCondition(item, 'markCleanToReady');
  assert.equal(updated.stockDirty, 0);
  assert.equal(updated.stockReady, 9);
});

test('syncDetailedStocksWithOrders populates Siap and Ambil from active orders when unsplit', () => {
  const liveLikeStocks = [
    { id: 'TND-01', stockReady: 10, stockPrepared: 0, stockInUse: 0 },
    { id: 'SLB-01', stockReady: 5, stockPrepared: 1, stockInUse: 2 },
  ];
  const orders = [
    { status: 'Disiapkan', items: [{ equipmentId: 'TND-01', qty: 2 }] },
    { status: 'Diambil', items: [{ equipmentId: 'TND-01', qty: 3 }] },
    { status: 'Diajukan', items: [{ equipmentId: 'TND-01', qty: 4 }] },
    { status: 'Diambil', items: [{ equipmentId: 'SLB-01', qty: 2 }] },
  ];

  const synced = syncDetailedStocksWithOrders(liveLikeStocks, orders);
  assert.equal(synced[0].stockPrepared, 2);
  assert.equal(synced[0].stockInUse, 3);
  assert.equal(synced[0].stockReady, 5);
  assert.equal(synced[1].stockReady, 5);
  assert.equal(synced[1].stockPrepared, 1);
  assert.equal(synced[1].stockInUse, 2);
});
