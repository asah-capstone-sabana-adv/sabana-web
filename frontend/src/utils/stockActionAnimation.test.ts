import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  STOCK_ANIM_DURATION_MS,
  STOCK_ACTION_ANIM_SPECS,
  STOCK_TONE_TOKENS,
  formatStockTransitionTicket,
  getStockActionAnimSpec,
  isStockAnimActionKey,
  resolveStockAssetAnimAction,
  type StockAnimActionKey,
  type StockCountSnapshot,
} from './stockActionAnimation';

const ALL_ACTIONS: StockAnimActionKey[] = [
  'markDirtyToWash',
  'kotorToCuci',
  'cuciToReady',
  'markDamagedToRepair',
  'rusakToPerbaiki',
  'perbaikiToReady',
  'afkirKotor',
  'afkirRusak',
  'assetIncrement',
  'assetDecrement',
];

const SAMPLE_SNAPSHOT: StockCountSnapshot = {
  totalStock: 10,
  stockReady: 6,
  stockDirty: 1,
  stockWashing: 1,
  stockDamaged: 1,
  stockRepairing: 1,
  stockDiscarded: 0,
};

describe('stockActionAnimation', () => {
  it('defines calm specs and valid tones for all 10 stock actions', () => {
    assert.equal(STOCK_ANIM_DURATION_MS, 1350);
    assert.equal(Object.keys(STOCK_ACTION_ANIM_SPECS).length, 10);

    for (const action of ALL_ACTIONS) {
      assert.equal(isStockAnimActionKey(action), true);
      const spec = getStockActionAnimSpec(action);
      assert.equal(spec.key, action);
      assert.ok(spec.title.trim().length > 0);
      assert.equal(spec.title.includes('!'), false);
      assert.ok(Object.prototype.hasOwnProperty.call(STOCK_TONE_TOKENS, spec.tone));
    }

    assert.equal(isStockAnimActionKey('markCleanToReady'), false);
  });

  it('maps pipeline arrow highlights accurately', () => {
    assert.deepEqual(getStockActionAnimSpec('kotorToCuci').pipelineFlow, {
      pipelineId: 'cleaning',
      arrowIndex: 0,
    });
    assert.deepEqual(getStockActionAnimSpec('cuciToReady').pipelineFlow, {
      pipelineId: 'cleaning',
      arrowIndex: 1,
    });
    assert.deepEqual(getStockActionAnimSpec('rusakToPerbaiki').pipelineFlow, {
      pipelineId: 'repair',
      arrowIndex: 0,
    });
    assert.deepEqual(getStockActionAnimSpec('perbaikiToReady').pipelineFlow, {
      pipelineId: 'repair',
      arrowIndex: 1,
    });
    assert.equal(getStockActionAnimSpec('markDirtyToWash').pipelineFlow, null);
    assert.equal(getStockActionAnimSpec('afkirKotor').pipelineFlow, null);
  });

  it('resolves asset delta actions', () => {
    assert.equal(resolveStockAssetAnimAction(1), 'assetIncrement');
    assert.equal(resolveStockAssetAnimAction(-1), 'assetDecrement');
  });

  it('formats accurate transition tickets for all 10 actions', () => {
    assert.equal(
      formatStockTransitionTicket('markDirtyToWash', SAMPLE_SNAPSHOT),
      'Ready 6 → 5 · Kotor 1 → 2'
    );
    assert.equal(
      formatStockTransitionTicket('kotorToCuci', SAMPLE_SNAPSHOT),
      'Kotor 1 → 0 · Cuci 1 → 2'
    );
    assert.equal(
      formatStockTransitionTicket('cuciToReady', SAMPLE_SNAPSHOT),
      'Cuci 1 → 0 · Ready 6 → 7'
    );
    assert.equal(
      formatStockTransitionTicket('markDamagedToRepair', SAMPLE_SNAPSHOT),
      'Ready 6 → 5 · Rusak 1 → 2'
    );
    assert.equal(
      formatStockTransitionTicket('rusakToPerbaiki', SAMPLE_SNAPSHOT),
      'Rusak 1 → 0 · Servis 1 → 2'
    );
    assert.equal(
      formatStockTransitionTicket('perbaikiToReady', SAMPLE_SNAPSHOT),
      'Servis 1 → 0 · Ready 6 → 7'
    );
    assert.equal(
      formatStockTransitionTicket('afkirKotor', SAMPLE_SNAPSHOT),
      'Kotor 1 → 0 · Afkir 0 → 1'
    );
    assert.equal(
      formatStockTransitionTicket('afkirRusak', SAMPLE_SNAPSHOT),
      'Rusak 1 → 0 · Afkir 0 → 1'
    );
    assert.equal(
      formatStockTransitionTicket('assetIncrement', SAMPLE_SNAPSHOT),
      'Total 10 → 11 · Ready 6 → 7'
    );
    assert.equal(
      formatStockTransitionTicket('assetDecrement', SAMPLE_SNAPSHOT),
      'Total 10 → 9 · Ready 6 → 5'
    );
  });
});
