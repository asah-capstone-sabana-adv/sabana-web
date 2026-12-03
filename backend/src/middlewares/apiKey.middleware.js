const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../utils/response');
const { isAssistantScopeViolation } = require('./auth.middleware');

const isValidApiKey = (providedKey, expectedKey) => {
  if (!providedKey || !expectedKey) return false;
  const providedBuf = Buffer.from(String(providedKey));
  const expectedBuf = Buffer.from(String(expectedKey));
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
};

const apiKeyOrJwtAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  if (apiKey && isValidApiKey(apiKey, env.exportApiKey)) {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      const payload = jwt.verify(token, env.jwtSecret);
      if (isAssistantScopeViolation(req, payload)) {
        return next(new AppError(403, 'Token asisten tidak berlaku untuk akses ini', 'FORBIDDEN'));
      }
      req.user = payload;
      return next();
    } catch (e) {}
  }

  return next(
    new AppError(
      401,
      'Akses ditolak: X-API-Key atau token autentikasi tidak valid',
      'UNAUTHORIZED'
    )
  );
};

module.exports = {
  apiKeyOrJwtAuth,
};
