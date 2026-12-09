const telegramService = require('../services/telegram.service');

const getStatus = (req, res) => {
  return res.status(200).json({
    data: {
      configured: telegramService.isTelegramConfigured(),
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

module.exports = {
  getStatus,
  triggerDailyBriefing,
};
