const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const router = express.Router();
const env = require('../config/env');
const { AppError } = require('../utils/response');
const { authenticate, isAssistantScopeViolation } = require('../middlewares/auth.middleware');
const telegramController = require('../controllers/telegram.controller');

const isMatchingSecret = (provided, expected) => {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const telegramCronOrJwtAuth = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const expectedKey = env.telegram.cronSecret || env.exportApiKey;
  if (apiKey && isMatchingSecret(apiKey, expectedKey)) {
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

const verifyTelegramWebhookSecret = (req, res, next) => {
  const expectedSecret = env.telegram?.webhookSecret ? env.telegram.webhookSecret.trim() : '';
  if (!expectedSecret) {
    return next();
  }

  const providedSecret = req.headers['x-telegram-bot-api-secret-token'];
  if (providedSecret && isMatchingSecret(providedSecret, expectedSecret)) {
    return next();
  }

  return next(
    new AppError(
      401,
      'Akses ditolak: header X-Telegram-Bot-Api-Secret-Token tidak valid',
      'UNAUTHORIZED'
    )
  );
};

router.get('/status', authenticate, telegramController.getStatus);
router.post('/daily-briefing', telegramCronOrJwtAuth, telegramController.triggerDailyBriefing);
router.post('/webhook', verifyTelegramWebhookSecret, telegramController.handleWebhook);
router.post('/webhook/setup', telegramCronOrJwtAuth, telegramController.setupWebhook);

module.exports = router;
