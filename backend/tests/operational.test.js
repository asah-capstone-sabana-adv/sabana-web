const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const db = require('../src/config/database');
const operationalService = require('../src/services/operational.service');
const { AppError } = require('../src/utils/response');

function stubPoolForTransition(initialItem) {
  const originalGetConnection = db.pool.getConnection.bind(db.pool);
  const originalQuery = db.pool.query.bind(db.pool);
  const state = { ...initialItem };
  const queries = [];

  db.pool.query = async (sql) => {
    if (sql.includes('CREATE TABLE IF NOT EXISTS riwayat_kondisi_stok')) {
      return [[], []];
    }
    return [[], []];
  };

  const recomputeVirtualReady = () => {
    state.stok_tersedia =
      state.total_stok -
      state.stok_kotor -
      state.stok_dicuci -
      state.stok_rusak -
      state.stok_diperbaiki;
  };

  db.pool.getConnection = async () => ({
    async beginTransaction() {},
    async commit() {},
    async rollback() {},
    release() {},
    async query(sql, params = []) {
      queries.push({ sql, params });
      if (sql.includes('FROM alat WHERE id_alat = ?')) {
        return [[{ ...state }], []];
      }
      if (sql.startsWith('UPDATE alat SET')) {
        const setCols = sql.match(/(\w+)\s*=\s*\?/g).map((m) => m.split('=')[0].trim());
        assert.ok(!setCols.includes('stok_tersedia'), 'Must not write to generated virtual column stok_tersedia');
        setCols.forEach((col, idx) => {
          state[col] = params[idx];
        });
        recomputeVirtualReady();
        return [{ affectedRows: 1 }, []];
      }
      if (sql.includes('INSERT INTO riwayat_kondisi_stok')) {
        return [{ insertId: 1 }, []];
      }
      return [[], []];
    },
  });

  return {
    state,
    queries,
    restore() {
      db.pool.getConnection = originalGetConnection;
      db.pool.query = originalQuery;
    },
  };
}

test('operationalService.transitionStockCondition', async (t) => {
  await t.test('supports READY -> KOTOR and conserves stok_tersedia', async () => {
    const stub = stubPoolForTransition({
      id_alat: 'TND-01',
      total_stok: 10,
      stok_tersedia: 8,
      stok_kotor: 2,
      stok_dicuci: 0,
      stok_rusak: 0,
      stok_diperbaiki: 0,
    });

    try {
      const result = await operationalService.transitionStockCondition({
        item_id: 'TND-01',
        from_condition: 'READY',
        to_condition: 'KOTOR',
        quantity: 2,
      });
      assert.equal(result.new_from_quantity, 6);
      assert.equal(result.new_to_quantity, 4);
      assert.equal(stub.state.stok_tersedia, 6);
      assert.equal(stub.state.stok_kotor, 4);
    } finally {
      stub.restore();
    }
  });

  await t.test('supports DICUCI -> READY and adds back to stok_tersedia', async () => {
    const stub = stubPoolForTransition({
      id_alat: 'TND-01',
      total_stok: 10,
      stok_tersedia: 6,
      stok_kotor: 0,
      stok_dicuci: 4,
      stok_rusak: 0,
      stok_diperbaiki: 0,
    });

    try {
      const result = await operationalService.transitionStockCondition({
        item_id: 'TND-01',
        from_condition: 'DICUCI',
        to_condition: 'READY',
        quantity: 3,
      });
      assert.equal(result.new_from_quantity, 1);
      assert.equal(result.new_to_quantity, 9);
      assert.equal(stub.state.stok_dicuci, 1);
      assert.equal(stub.state.stok_tersedia, 9);
    } finally {
      stub.restore();
    }
  });

  await t.test('supports KOTOR -> AFKIR and reduces total_stok', async () => {
    const stub = stubPoolForTransition({
      id_alat: 'TND-01',
      total_stok: 10,
      stok_tersedia: 7,
      stok_kotor: 3,
      stok_dicuci: 0,
      stok_rusak: 0,
      stok_diperbaiki: 0,
    });

    try {
      const result = await operationalService.transitionStockCondition({
        item_id: 'TND-01',
        from_condition: 'KOTOR',
        to_condition: 'AFKIR',
        quantity: 1,
      });
      assert.equal(result.new_from_quantity, 2);
      assert.equal(result.new_to_quantity, 9);
      assert.equal(stub.state.stok_kotor, 2);
      assert.equal(stub.state.total_stok, 9);
    } finally {
      stub.restore();
    }
  });

  await t.test('rejects invalid transition READY -> DICUCI with 422', async () => {
    await assert.rejects(
      () =>
        operationalService.transitionStockCondition({
          item_id: 'TND-01',
          from_condition: 'READY',
          to_condition: 'DICUCI',
          quantity: 1,
        }),
      (err) => err instanceof AppError && err.statusCode === 422 && err.code === 'INVALID_CONDITION_TRANSITION'
    );
  });
});

test('operationalService.getStockSummary filters active items and deducts DIAMBIL + DISIAPKAN from ready', async () => {
  const originalQuery = db.pool.query.bind(db.pool);
  const queries = [];

  db.pool.query = async (sql) => {
    queries.push(sql);
    if (sql.includes('SHOW COLUMNS FROM alat LIKE "is_active"')) {
      return [[{ Field: 'is_active' }], []];
    }
    if (sql.includes('AS total_assets')) {
      return [[{ total_assets: 703 }], []];
    }
    if (sql.includes('AS total_rented')) {
      return [[{ total_rented: 61, total_prepared: 82 }], []];
    }
    if (sql.includes('AS in_washing')) {
      return [[{ ready: 696, dirty: 4, in_washing: 1, damaged: 1, in_repair: 1 }], []];
    }
    return [[], []];
  };

  try {
    const summary = await operationalService.getStockSummary();
    assert.equal(summary.total_assets, 703);
    assert.equal(summary.total_rented, 61);
    assert.equal(summary.total_prepared, 82);
    assert.equal(summary.total_ready, 553);
    assert.equal(summary.conditions.ready, 553);
    assert.equal(summary.conditions.dirty, 4);
    const rentedSql = queries.find((sql) => sql.includes('AS total_rented'));
    assert.ok(rentedSql && rentedSql.includes('a.is_active = 1'));
  } finally {
    db.pool.query = originalQuery;
  }
});
