const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.NODE_ENV = 'test';

const env = require('../src/config/env');
const { authenticate } = require('../src/middlewares/auth.middleware');
const { apiKeyOrJwtAuth } = require('../src/middlewares/apiKey.middleware');
const { errorHandler } = require('../src/middlewares/error.middleware');
const { isAllowedCorsOrigin } = require('../src/config/cors');
const { AppError } = require('../src/utils/response');

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test('authenticate middleware', async (t) => {
  await t.test('rejects missing Authorization header with 401 UNAUTHORIZED', () => {
    let capturedErr = null;
    authenticate({ headers: {} }, {}, (err) => {
      capturedErr = err;
    });
    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.code, 'UNAUTHORIZED');
  });

  await t.test('rejects expired JWT with 401 TOKEN_EXPIRED', () => {
    const expiredToken = jwt.sign({ id: 1, role: 'STAFF' }, env.jwtSecret, { expiresIn: -10 });
    let capturedErr = null;
    authenticate({ headers: { authorization: `Bearer ${expiredToken}` } }, {}, (err) => {
      capturedErr = err;
    });
    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 401);
    assert.equal(capturedErr.code, 'TOKEN_EXPIRED');
  });

  await t.test('attaches req.user for valid JWT', () => {
    const token = jwt.sign({ id: 7, email: 'admin@sabana.id', role: 'STAFF' }, env.jwtSecret, {
      expiresIn: '1h',
    });
    const req = { headers: { authorization: `Bearer ${token}` }, method: 'POST', baseUrl: '/api/v1/orders' };
    let capturedErr = 'not-called';
    authenticate(req, {}, (err) => {
      capturedErr = err;
    });
    assert.equal(capturedErr, undefined);
    assert.equal(req.user.id, 7);
    assert.equal(req.user.role, 'STAFF');
  });

  await t.test('allows assistant:read token on GET /items, /orders, /recaps', () => {
    const assistantToken = jwt.sign(
      { id: 7, role: 'STAFF', scope: 'assistant:read' },
      env.jwtSecret,
      { subject: '7', audience: 'assistant', expiresIn: 60 }
    );

    for (const baseUrl of ['/api/v1/items', '/api/v1/orders', '/api/v1/recaps']) {
      const req = {
        headers: { authorization: `Bearer ${assistantToken}` },
        method: 'GET',
        baseUrl,
      };
      let capturedErr = 'not-called';
      authenticate(req, {}, (err) => {
        capturedErr = err;
      });
      assert.equal(capturedErr, undefined);
      assert.equal(req.user.scope, 'assistant:read');
    }
  });

  await t.test('rejects assistant:read token on mutating methods or disallowed paths with 403 FORBIDDEN', () => {
    const assistantToken = jwt.sign(
      { id: 7, role: 'STAFF', scope: 'assistant:read' },
      env.jwtSecret,
      { subject: '7', audience: 'assistant', expiresIn: 60 }
    );

    const forbiddenCases = [
      { method: 'POST', baseUrl: '/api/v1/orders' },
      { method: 'PATCH', baseUrl: '/api/v1/items' },
      { method: 'DELETE', baseUrl: '/api/v1/items' },
      { method: 'GET', baseUrl: '/api/v1/chat-extractions' },
      { method: 'POST', baseUrl: '/api/v1/assistant' },
    ];

    for (const testCase of forbiddenCases) {
      let capturedErr = null;
      authenticate(
        {
          headers: { authorization: `Bearer ${assistantToken}` },
          method: testCase.method,
          baseUrl: testCase.baseUrl,
        },
        {},
        (err) => {
          capturedErr = err;
        }
      );
      assert.ok(capturedErr instanceof AppError);
      assert.equal(capturedErr.statusCode, 403);
      assert.equal(capturedErr.code, 'FORBIDDEN');
    }
  });
});

test('apiKeyOrJwtAuth middleware', async (t) => {
  await t.test('rejects arbitrary x-api-key with 401', () => {
    env.exportApiKey = 'real-export-secret';
    let capturedErr = null;
    apiKeyOrJwtAuth({ headers: { 'x-api-key': 'fake-key' } }, {}, (err) => {
      capturedErr = err;
    });
    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 401);
  });

  await t.test('allows matching x-api-key', () => {
    env.exportApiKey = 'real-export-secret';
    let capturedErr = 'not-called';
    apiKeyOrJwtAuth({ headers: { 'x-api-key': 'real-export-secret' } }, {}, (err) => {
      capturedErr = err;
    });
    assert.equal(capturedErr, undefined);
  });

  await t.test('rejects assistant:read JWT on /api/v1/exports with 403 FORBIDDEN', () => {
    const assistantToken = jwt.sign(
      { id: 7, role: 'STAFF', scope: 'assistant:read' },
      env.jwtSecret,
      { subject: '7', audience: 'assistant', expiresIn: 60 }
    );
    let capturedErr = null;
    apiKeyOrJwtAuth(
      {
        headers: { authorization: `Bearer ${assistantToken}` },
        method: 'GET',
        baseUrl: '/api/v1/exports',
      },
      {},
      (err) => {
        capturedErr = err;
      }
    );
    assert.ok(capturedErr instanceof AppError);
    assert.equal(capturedErr.statusCode, 403);
    assert.equal(capturedErr.code, 'FORBIDDEN');
  });
});

test('errorHandler middleware', async (t) => {
  await t.test('formats AppError(403) cleanly', () => {
    const res = createMockRes();
    errorHandler(new AppError(403, 'CORS ditolak', 'CORS_FORBIDDEN'), {}, res, () => {});
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { code: 'CORS_FORBIDDEN', message: 'CORS ditolak' });
  });

  await t.test('formats JSON SyntaxError as 400 INVALID_JSON', () => {
    const res = createMockRes();
    const err = new SyntaxError('Unexpected token');
    err.status = 400;
    err.body = '{bad';
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.code, 'INVALID_JSON');
  });

  await t.test('formats MySQL ECONNREFUSED as 503 DATABASE_UNAVAILABLE', () => {
    const res = createMockRes();
    const err = new Error('connect ECONNREFUSED');
    err.code = 'ECONNREFUSED';
    errorHandler(err, {}, res, () => {});
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.code, 'DATABASE_UNAVAILABLE');
  });
});

test('CORS origin whitelist policy', async (t) => {
  await t.test('allows official Sabana Vercel domains and preview deployments', () => {
    assert.equal(
      isAllowedCorsOrigin('https://sabana-adventure.vercel.app', { nodeEnv: 'production' }),
      true
    );
    assert.equal(
      isAllowedCorsOrigin('https://sabana-adventure-git-main-team.vercel.app', { nodeEnv: 'production' }),
      true
    );
    assert.equal(
      isAllowedCorsOrigin('https://sabana-web-preview123.vercel.app', { nodeEnv: 'production' }),
      true
    );
  });

  await t.test('rejects unrelated third-party vercel.app domains and spoofed subdomains', () => {
    assert.equal(
      isAllowedCorsOrigin('https://attacker-site.vercel.app', { nodeEnv: 'production' }),
      false
    );
    assert.equal(
      isAllowedCorsOrigin('https://sabana-adventure.attacker.vercel.app', { nodeEnv: 'production' }),
      false
    );
    assert.equal(
      isAllowedCorsOrigin('http://localhost:5173', { nodeEnv: 'production' }),
      false
    );
  });

  await t.test('allows localhost in development and explicit CORS_ORIGINS in production', () => {
    assert.equal(
      isAllowedCorsOrigin('http://localhost:5173', { nodeEnv: 'development' }),
      true
    );
    assert.equal(
      isAllowedCorsOrigin('https://custom.sabana.id', {
        nodeEnv: 'production',
        allowedOriginsEnv: 'https://custom.sabana.id',
      }),
      true
    );
  });
});
