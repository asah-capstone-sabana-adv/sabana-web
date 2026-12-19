const telegramService = require('../services/telegram.service');

const getStatus = (req, res) => {
  return res.status(200).json({
    data: {
      configured: telegramService.isTelegramConfigured(),
      bot_token_configured: telegramService.isBotTokenConfigured(),
      webhook_secret_configured: telegramService.isWebhookSecretConfigured(),
    },
  });
};

const triggerDailyBriefing = async (req, res, next) => {
  try {
    const targetDate = req.query.date || req.body?.date || undefined;
    const result = await telegramService.sendDailyBriefing(targetDate);
    return res.status(200).json({
      message: result.sent
        ? 'Briefing harian berhasil dikirim ke Telegram'
        : 'Briefing harian berhasil disusun (Telegram belum dikonfigurasi)',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const handleWebhook = async (req, res) => {
  const result = await telegramService.handleWebhookUpdate(req.body);
  return res.status(200).json({
    ok: true,
    data: result,
  });
};

const setupWebhook = async (req, res, next) => {
  try {
    const result = await telegramService.setTelegramWebhook(req.body?.url);
    return res.status(200).json({
      message: result.description || 'Webhook Telegram berhasil didaftarkan',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStatus,
  triggerDailyBriefing,
  handleWebhook,
  setupWebhook,
};
