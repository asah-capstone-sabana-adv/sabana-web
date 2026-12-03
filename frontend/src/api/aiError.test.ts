import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_GENERIC_ERROR_MESSAGE,
  classifyAiError,
  createMockAiFailureError,
  formatShortRequestId,
  getMockAiFailureMode,
} from './aiError';
import { ApiRequestError } from './errors';
import { chatApi } from './chat';
import { assistantApi } from './assistant';

test('formatShortRequestId truncates long UUIDs and creates short local IDs when missing', () => {
  assert.equal(formatShortRequestId('550e8400-e29b-41d4-a716-446655440000'), '550e8400');
  assert.equal(formatShortRequestId('mock-503-tmp'), 'mock-503-tmp');
  const localId = formatShortRequestId(undefined);
  assert.match(localId, /^loc-[a-z0-9]+$/);
});

test('classifyAiError handles validation, output_invalid, config, and transient errors accurately', () => {
  const valErr = classifyAiError(
    new ApiRequestError('Chat terlalu pendek (min 10 karakter).', {
      code: 'VALIDATION_ERROR',
      status: 422,
      requestId: 'req-422-123456',
    })
  );
  assert.equal(valErr.kind, 'validation');
  assert.equal(valErr.message, 'Chat terlalu pendek (min 10 karakter).');
  assert.equal(valErr.retryable, false);
  assert.equal(valErr.requestId, 'req-422-');

  const outErr = classifyAiError(
    new ApiRequestError('Schema mismatch', {
      code: 'AI_OUTPUT_INVALID',
      status: 502,
      requestId: 'req-502',
    })
  );
  assert.equal(outErr.kind, 'output_invalid');
  assert.equal(outErr.message, AI_GENERIC_ERROR_MESSAGE);
  assert.equal(outErr.retryable, false);
  assert.equal(outErr.requestId, 'req-502');

  const cfgErr = classifyAiError(
    new ApiRequestError('Invalid X-API-Key', {
      code: 'AI_CONFIG_ERROR',
      status: 500,
      requestId: 'req-500',
    })
  );
  assert.equal(cfgErr.kind, 'config');
  assert.equal(cfgErr.message, AI_GENERIC_ERROR_MESSAGE);
  assert.equal(cfgErr.retryable, false);

  for (const candidate of [
    new ApiRequestError('Unavailable', { code: 'AI_UNAVAILABLE', status: 503 }),
    new ApiRequestError('Timeout', { code: 'AI_TIMEOUT', status: 504 }),
    new ApiRequestError('Quota', { code: 'AI_QUOTA_EXCEEDED', status: 429 }),
    new ApiRequestError('Gateway', { status: 502 }),
    new Error('Network Error'),
  ]) {
    const res = classifyAiError(candidate);
    assert.equal(res.kind, 'transient');
    assert.equal(res.message, AI_GENERIC_ERROR_MESSAGE);
    assert.equal(res.retryable, true);
  }
});

test('getMockAiFailureMode and injected mock failures work for chatApi and assistantApi', async () => {
  const prevMock = process.env.VITE_USE_MOCK;
  const prevFail = process.env.VITE_MOCK_AI_FAILURE;
  const prevAsst = process.env.VITE_USE_MOCK_ASSISTANT;

  try {
    process.env.VITE_USE_MOCK = 'true';
    process.env.VITE_USE_MOCK_ASSISTANT = 'true';
    process.env.VITE_MOCK_AI_FAILURE = 'transient';

    assert.equal(getMockAiFailureMode(), 'transient');
    assert.equal(classifyAiError(createMockAiFailureError('output_invalid')).kind, 'output_invalid');

    await assert.rejects(
      () => chatApi.extractChat('Sewa 1 tenda besok untuk Fajar'),
      (err: unknown) => err instanceof ApiRequestError && err.code === 'AI_UNAVAILABLE'
    );

    const asstErr = await assistantApi.ask('Stok tenda berapa?', { stocks: [], orders: [] });
    assert.equal(asstErr.status, 'error');
    assert.equal(asstErr.answer, AI_GENERIC_ERROR_MESSAGE);
    assert.equal(asstErr.meta.args.retryable, true);

    process.env.VITE_MOCK_AI_FAILURE = 'validation';
    const asstVal = await assistantApi.ask('Stok tenda berapa?', { stocks: [], orders: [] });
    assert.equal(asstVal.status, 'rejected');
    assert.equal(asstVal.meta.args.failure_kind, 'validation');
  } finally {
    if (prevMock === undefined) delete process.env.VITE_USE_MOCK;
    else process.env.VITE_USE_MOCK = prevMock;

    if (prevFail === undefined) delete process.env.VITE_MOCK_AI_FAILURE;
    else process.env.VITE_MOCK_AI_FAILURE = prevFail;

    if (prevAsst === undefined) delete process.env.VITE_USE_MOCK_ASSISTANT;
    else process.env.VITE_USE_MOCK_ASSISTANT = prevAsst;
  }
});
