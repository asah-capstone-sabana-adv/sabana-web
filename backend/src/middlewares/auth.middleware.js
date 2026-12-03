const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../utils/response');

const ASSISTANT_READ_PATHS = ['/api/v1/items', '/api/v1/orders', '/api/v1/recaps'];

const isAssistantScopeViolation = (req, payload) =>
  payload?.scope === 'assistant:read' &&
  (req.method !== 'GET' || !ASSISTANT_READ_PATHS.includes(req.baseUrl));

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Akses ditolak: token autentikasi tidak valid atau tidak disediakan', 'UNAUTHORIZED'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    if (isAssistantScopeViolation(req, payload)) {
      return next(new AppError(403, 'Token asisten tidak berlaku untuk akses ini', 'FORBIDDEN'));
    }
    req.user = payload;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return next(new AppError(401, 'Masa berlaku token telah habis, silakan login kembali', 'TOKEN_EXPIRED'));
    }
    return next(new AppError(401, 'Akses ditolak: token autentikasi tidak valid atau tidak disediakan', 'UNAUTHORIZED'));
  }
};

module.exports = {
  ASSISTANT_READ_PATHS,
  isAssistantScopeViolation,
  authenticate,
};
