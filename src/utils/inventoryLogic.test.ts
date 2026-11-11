import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterEquipmentList,
  transitionStockCondition,
  type OutdoorEquipment,
  type InventoryFilterState,
} from './inventoryLogic';

const mockItems: OutdoorEquipment[] = [
  {
    id: 't-1',
    name: 'Tenda Borneo 4 Person',
    category: 'Tenda Domes',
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

test('filterEquipmentList filters by category', () => {
  const filters: InventoryFilterState = {
    categories: ['Tenda Domes'],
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
