const test = require('node:test');
const assert = require('node:assert/strict');

process.env.NODE_ENV = 'test';

const { validate } = require('../src/middlewares/validate.middleware');
const { updateProfileSchema } = require('../src/validations/auth.validation');
const { transitionStockConditionSchema } = require('../src/validations/operational.validation');
const { getBusinessInsightsSchema } = require('../src/validations/insight.validation');
const { askAssistantSchema } = require('../src/validations/assistant.validation');

function runValidate(schema, req) {
  let nextCalled = false;
  let statusCode = null;
  let jsonBody = null;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      jsonBody = body;
      return this;
    },
  };

  validate(schema)(req, res, () => {
    nextCalled = true;
  });

  return { nextCalled, statusCode, jsonBody };
}

test('updateProfileSchema validation', async (t) => {
  await t.test('accepts name or nama field', () => {
    const res1 = runValidate(updateProfileSchema, { body: { name: 'Faris Admin' } });
    assert.equal(res1.nextCalled, true);

    const res2 = runValidate(updateProfileSchema, { body: { nama: 'Faris Admin' } });
    assert.equal(res2.nextCalled, true);
  });

  await t.test('rejects empty body with 422 VALIDATION_ERROR', () => {
    const res = runValidate(updateProfileSchema, { body: {} });
    assert.equal(res.nextCalled, false);
    assert.equal(res.statusCode, 422);
    assert.equal(res.jsonBody.code, 'VALIDATION_ERROR');
  });
});

test('transitionStockConditionSchema validation', async (t) => {
  await t.test('accepts READY -> KOTOR and KOTOR -> AFKIR', () => {
    const res1 = runValidate(transitionStockConditionSchema, {
      body: { item_id: 'TND-01', from_condition: 'READY', to_condition: 'KOTOR', quantity: 1 },
    });
    assert.equal(res1.nextCalled, true);

    const res2 = runValidate(transitionStockConditionSchema, {
      body: { item_id: 'TND-01', from_condition: 'KOTOR', to_condition: 'AFKIR', quantity: 1 },
    });
    assert.equal(res2.nextCalled, true);
  });
});

test('getBusinessInsightsSchema validation', async (t) => {
  await t.test('accepts valid YYYY-MM period or omitted query', () => {
    assert.equal(runValidate(getBusinessInsightsSchema, { query: { period: '2026-11' } }).nextCalled, true);
    assert.equal(runValidate(getBusinessInsightsSchema, { query: {} }).nextCalled, true);
  });

  await t.test('rejects invalid period format with 422 VALIDATION_ERROR', () => {
    const res = runValidate(getBusinessInsightsSchema, { query: { period: '2026-13' } });
    assert.equal(res.nextCalled, false);
    assert.equal(res.statusCode, 422);
    assert.equal(res.jsonBody.code, 'VALIDATION_ERROR');
  });
});

test('askAssistantSchema validation', async (t) => {
  await t.test('accepts valid question up to 500 characters', () => {
    const res = runValidate(askAssistantSchema, { body: { question: 'Stok tenda hari ini berapa?' } });
    assert.equal(res.nextCalled, true);
  });

  await t.test('rejects empty or >500 character question with 422 VALIDATION_ERROR', () => {
    const emptyRes = runValidate(askAssistantSchema, { body: { question: '   ' } });
    assert.equal(emptyRes.nextCalled, false);
    assert.equal(emptyRes.statusCode, 422);
    assert.equal(emptyRes.jsonBody.code, 'VALIDATION_ERROR');

    const longRes = runValidate(askAssistantSchema, { body: { question: 'a'.repeat(501) } });
    assert.equal(longRes.nextCalled, false);
    assert.equal(longRes.statusCode, 422);
    assert.equal(longRes.jsonBody.code, 'VALIDATION_ERROR');
  });
});
