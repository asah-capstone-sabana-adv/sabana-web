const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';

const env = require('../src/config/env');
const { mapAiServiceError, getJakartaTodayDate } = require('../src/services/chat.service');
const { createAssistantToken } = require('../src/services/assistant.service');

function createAxiosError(status, data = {}, code = undefined, message = 'Request failed') {
  const err = new Error(message);
  err.isAxiosError = true;
  if (code) err.code = code;
  if (status !== null) {
    err.response = { status, data };
  }
  return err;
}

test('mapAiServiceError maps AI HTTP statuses accurately', async (t) => {
  await t.test('maps 504 and ECONNABORTED to 504 AI_TIMEOUT', () => {
    const err504 = mapAiServiceError(createAxiosError(504));
    assert.equal(err504.statusCode, 504);
    assert.equal(err504.code, 'AI_TIMEOUT');

    const errTimeout = mapAiServiceError(createAxiosError(null, {}, 'ECONNABORTED', 'timeout of 15000ms exceeded'));
    assert.equal(errTimeout.statusCode, 504);
    assert.equal(errTimeout.code, 'AI_TIMEOUT');
  });

  await t.test('maps 500, 503, and network errors to 503 AI_UNAVAILABLE', () => {
    for (const err of [createAxiosError(500), createAxiosError(503), createAxiosError(null)]) {
      const mapped = mapAiServiceError(err);
      assert.equal(mapped.statusCode, 503);
      assert.equal(mapped.code, 'AI_UNAVAILABLE');
    }
  });

  await t.test('maps 401 and 403 to 500 AI_CONFIG_ERROR', () => {
    for (const status of [401, 403]) {
      const mapped = mapAiServiceError(createAxiosError(status));
      assert.equal(mapped.statusCode, 500);
      assert.equal(mapped.code, 'AI_CONFIG_ERROR');
    }
  });

  await t.test('maps 429, 502 OUTPUT_INVALID, 422, and 400 properly', () => {
    const err429 = mapAiServiceError(createAxiosError(429));
    assert.equal(err429.statusCode, 503);
    assert.equal(err429.code, 'AI_QUOTA_EXCEEDED');

    const err502 = mapAiServiceError(createAxiosError(502, { code: 'OUTPUT_INVALID' }));
    assert.equal(err502.statusCode, 502);
    assert.equal(err502.code, 'AI_OUTPUT_INVALID');
    assert.equal(
      err502.message,
      'Keluaran model AI tidak sesuai skema. Silakan isi draf pesanan secara manual.'
    );

    const err502Assistant = mapAiServiceError(
      createAxiosError(502, { code: 'OUTPUT_INVALID' }),
      'asisten'
    );
    assert.equal(err502Assistant.statusCode, 502);
    assert.equal(err502Assistant.code, 'AI_OUTPUT_INVALID');
    assert.equal(
      err502Assistant.message,
      'Keluaran model AI tidak sesuai skema. Silakan coba lagi.'
    );

    const err422 = mapAiServiceError(createAxiosError(422, { message: 'Pertanyaan tidak valid' }));
    assert.equal(err422.statusCode, 422);
    assert.equal(err422.code, 'VALIDATION_ERROR');

    const err400 = mapAiServiceError(createAxiosError(400));
    assert.equal(err400.statusCode, 502);
    assert.equal(err400.code, 'AI_INVALID_RESPONSE');
  });
});

test('assistant token and helper exports', async (t) => {
  await t.test('createAssistantToken signs a 60s assistant:read JWT', () => {
    const token = createAssistantToken({ id: 5, role: 'STAFF' });
    const decoded = jwt.verify(token, env.jwtSecret, { audience: 'assistant' });
    assert.equal(decoded.id, 5);
    assert.equal(decoded.role, 'STAFF');
    assert.equal(decoded.scope, 'assistant:read');
    assert.equal(decoded.sub, '5');
    assert.equal(decoded.exp - decoded.iat, 60);
  });

  await t.test('getJakartaTodayDate returns YYYY-MM-DD', () => {
    assert.match(getJakartaTodayDate(), /^\d{4}-\d{2}-\d{2}$/);
  });
});
