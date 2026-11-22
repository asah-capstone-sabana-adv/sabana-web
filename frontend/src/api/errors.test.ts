import test from 'node:test';
import assert from 'node:assert/strict';
import type { AxiosError } from 'axios';
import { ApiRequestError, normalizeAxiosError } from './errors';

test('normalizeAxiosError extracts the contract error envelope', () => {
  const error = {
    message: 'Request failed with status code 401',
    response: {
      status: 401,
      data: {
        code: 'INVALID_CREDENTIALS',
        message: 'Username atau kata sandi salah.',
        details: { field: 'username' },
      },
    },
  } as unknown as AxiosError;

  const normalized = normalizeAxiosError(error);

  assert.ok(normalized instanceof ApiRequestError);
  assert.equal(normalized.message, 'Username atau kata sandi salah.');
  assert.equal(normalized.code, 'INVALID_CREDENTIALS');
  assert.equal(normalized.status, 401);
  assert.deepEqual(normalized.details, { field: 'username' });
});

test('normalizeAxiosError falls back to the axios message for network errors', () => {
  const error = {
    message: 'Network Error',
  } as AxiosError;

  const normalized = normalizeAxiosError(error);

  assert.equal(normalized.message, 'Network Error');
  assert.equal(normalized.code, undefined);
  assert.equal(normalized.status, undefined);
});

test('normalizeAxiosError translates axios timeout into friendly Indonesian message', () => {
  const error = {
    code: 'ECONNABORTED',
    message: 'timeout of 15000ms exceeded',
  } as AxiosError;

  const normalized = normalizeAxiosError(error);

  assert.match(normalized.message, /Server sedang bangun/i);
  assert.equal(normalized.code, 'TIMEOUT');
});
