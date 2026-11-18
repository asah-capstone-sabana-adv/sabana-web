const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../utils/response');

const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Akses ditolak: token autentikasi tidak valid atau tidak disediakan', 'UNAUTHORIZED'));
  }

  const token = authHeader.split(' ')[1];

  try {
    const payload = jwt.verify(token, env.jwtSecret);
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
  authenticate,
};
