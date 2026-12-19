const https = require('https');
const axios = require('axios');
const env = require('../config/env');
const { pool } = require('../config/database');
const { AppError } = require('../utils/response');
const operationalService = require('./operational.service');
const assistantService = require('./assistant.service');
const chatService = require('./chat.service');

// Paksa IPv4 untuk menghindari bug Happy Eyeballs (autoSelectFamily 250ms + IPv6 ENETUNREACH) di Node 20+ pada Render
const telegramHttpsAgent = new https.Agent({
  family: 4,
  keepAlive: true,
});

const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const formatRupiah = (amount) => {
  const numeric = Math.round(Number(amount || 0));
  return `Rp${numeric.toLocaleString('id-ID')}`;
};

const isBotTokenConfigured = () => {
  return Boolean(env.telegram && env.telegram.botToken && env.telegram.botToken.trim());
};

const isTelegramConfigured = () => {
  return Boolean(
    isBotTokenConfigured() &&
      env.telegram.chatId &&
      String(env.telegram.chatId).trim()
  );
};

const isWebhookSecretConfigured = () => {
  return Boolean(env.telegram && env.telegram.webhookSecret && env.telegram.webhookSecret.trim());
};

const getAllowedChatIds = () => {
  const raw = env.telegram?.allowedChatIds || '';
  return new Set(
    String(raw)
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  );
};

const isChatAllowed = (chatId) => {
  const allowed = getAllowedChatIds();
  if (allowed.size === 0) return true;
  return allowed.has(String(chatId).trim());
};

const getCleanBotToken = () => env.telegram.botToken.trim().replace(/^bot/i, '');

const truncateTelegramText = (text, maxLength = 3800) => {
  const str = String(text ?? '');
  if (str.length <= maxLength) return str;
  return `${str.slice(0, maxLength - 3)}...`;
};

const sendTelegramMessage = async (htmlText, options = {}) => {
  const targetChatId =
    options && options.chatId !== undefined && options.chatId !== null
      ? String(options.chatId).trim()
      : String(env.telegram?.chatId || '').trim();

  if (!isBotTokenConfigured() || !targetChatId) {
    return { sent: false, reason: 'NOT_CONFIGURED' };
  }

  const cleanToken = getCleanBotToken();
  const url = `https://api.telegram.org/bot${cleanToken}/sendMessage`;

  const body = {
    chat_id: targetChatId,
    text: truncateTelegramText(htmlText, 4000),
    parse_mode: 'HTML',
    disable_web_page_preview: true,
  };

  if (options && options.replyToMessageId) {
    body.reply_to_message_id = options.replyToMessageId;
  }

  try {
    const response = await axios.post(url, body, {
      timeout: 15000,
      httpsAgent: telegramHttpsAgent,
    });

    return {
      sent: Boolean(response.data?.ok),
      message_id: response.data?.result?.message_id ?? null,
    };
  } catch (err) {
    const detail = err.response?.data?.description || err.code || err.message || 'Unknown Telegram error';
    throw new AppError(502, `Gagal mengirim pesan ke Telegram: ${detail}`, 'TELEGRAM_DELIVERY_FAILED');
  }
};

const sendChatAction = async (chatId, action = 'typing') => {
  if (!isBotTokenConfigured() || !chatId) return;
  const cleanToken = getCleanBotToken();
  const url = `https://api.telegram.org/bot${cleanToken}/sendChatAction`;
  try {
    await axios.post(
      url,
      { chat_id: String(chatId).trim(), action },
      { timeout: 5000, httpsAgent: telegramHttpsAgent }
    );
  } catch (err) {
    // Indikator mengetik bersifat best-effort
  }
};

const setTelegramWebhook = async (webhookUrl) => {
  if (!isBotTokenConfigured()) {
    throw new AppError(400, 'TELEGRAM_BOT_TOKEN belum dikonfigurasi di server', 'TELEGRAM_NOT_CONFIGURED');
  }
  if (!webhookUrl || !/^https:\/\/.+/i.test(String(webhookUrl).trim())) {
    throw new AppError(400, 'URL webhook wajib menggunakan protokol HTTPS yang valid', 'VALIDATION_ERROR');
  }

  const cleanToken = getCleanBotToken();
  const url = `https://api.telegram.org/bot${cleanToken}/setWebhook`;
  const payload = {
    url: String(webhookUrl).trim(),
    allowed_updates: ['message'],
  };

  if (isWebhookSecretConfigured()) {
    payload.secret_token = env.telegram.webhookSecret.trim();
  }

  try {
    const response = await axios.post(url, payload, {
      timeout: 15000,
      httpsAgent: telegramHttpsAgent,
    });

    return {
      ok: Boolean(response.data?.ok),
      description: response.data?.description || 'Webhook berhasil didaftarkan',
      webhook_url: payload.url,
      secret_protected: Boolean(payload.secret_token),
    };
  } catch (err) {
    const detail = err.response?.data?.description || err.code || err.message || 'Unknown Telegram error';
    throw new AppError(502, `Gagal mendaftarkan webhook Telegram: ${detail}`, 'TELEGRAM_WEBHOOK_SETUP_FAILED');
  }
};

const buildPublicOrderMessage = (order) => {
  const orderId = escapeHtml(order.id_pesanan || order.id || '-');
  const customerName = escapeHtml(order.customer_name || order.nama_pelanggan || '-');
  const customerPhone = escapeHtml(order.customer_phone || order.no_whatsapp || '-');
  const pickupDate = escapeHtml(order.pickup_date || order.tanggal_ambil || '-');
  const returnDate = escapeHtml(order.return_date || order.tanggal_kembali || '-');
  const paymentMethod = escapeHtml(order.payment_method || order.metode_bayar || '-');
  const totalCost = formatRupiah(order.total_cost ?? order.total_biaya ?? 0);
  const items = Array.isArray(order.items) ? order.items : [];

  const itemLines =
    items.length > 0
      ? items
          .slice(0, 6)
          .map((it) => {
            const name = escapeHtml(it.item_name || it.nama_alat || it.item_id || it.id_alat || 'Alat');
            const qty = Number(it.quantity ?? it.jumlah_sewa ?? 1);
            return `• ${qty}x ${name}`;
          })
          .join('\n')
      : '• (Lihat detail di dashboard)';

  const extraItemsNote = items.length > 6 ? `\n• ...dan ${items.length - 6} item lainnya` : '';

  return [
    '🔔 <b>Pesanan Baru dari Katalog Online</b>',
    `Nota: <code>${orderId}</code>`,
    `Penyewa: <b>${customerName}</b> (${customerPhone})`,
    `Jadwal: ${pickupDate} s.d. ${returnDate}`,
    `Total: <b>${totalCost}</b> (${paymentMethod})`,
    '',
    '<b>Daftar Alat:</b>',
    `${itemLines}${extraItemsNote}`,
    '',
    'Segera verifikasi di Dashboard: https://sabana-adventure.vercel.app',
  ].join('\n');
};

const notifyNewPublicOrder = async (order) => {
  try {
    const message = buildPublicOrderMessage(order);
    return await sendTelegramMessage(message);
  } catch (err) {
    console.warn('[TELEGRAM_NOTIFY_WARN] Gagal mengirim notifikasi pesanan publik:', err.message);
    return { sent: false, reason: 'DELIVERY_FAILED' };
  }
};

const getLowStockItems = async (threshold = 2, limit = 5) => {
  try {
    const [rows] = await pool.query(
      `SELECT id_alat, nama_alat, stok_tersedia, total_stok
       FROM alat
       WHERE is_active = 1 AND stok_tersedia <= ?
       ORDER BY stok_tersedia ASC, id_alat ASC
       LIMIT ?`,
      [Number(threshold), Number(limit)]
    );
    return rows.map((r) => ({
      item_id: r.id_alat,
      name: r.nama_alat,
      available_stock: Number(r.stok_tersedia ?? 0),
      total_stock: Number(r.total_stok ?? 0),
    }));
  } catch (err) {
    return [];
  }
};

const buildDailyBriefingMessage = ({ date, summary, overdueOrders = [], lowStockItems = [] }) => {
  const lines = [
    `☀️ <b>Briefing Harian Sabana Adventure</b> (${escapeHtml(date)})`,
    '',
    '<b>Rekap Operasional Hari Ini:</b>',
    `• Perlu Disiapkan: <b>${Number(summary?.total_disiapkan || 0)}</b> pesanan`,
    `• Jadwal Diambil: <b>${Number(summary?.total_diambil || 0)}</b> pesanan`,
    `• Jadwal Kembali: <b>${Number(summary?.total_dikembalikan || 0)}</b> pesanan`,
    `• Terlambat (Overdue): <b>${Number(summary?.total_terlambat || 0)}</b> pesanan`,
  ];

  if (overdueOrders.length > 0) {
    lines.push('', '⚠️ <b>Perlu Tindak Lanjut (Terlambat):</b>');
    overdueOrders.slice(0, 5).forEach((ord) => {
      const code = escapeHtml(ord.id || ord.id_pesanan);
      const name = escapeHtml(ord.customer_name || ord.nama_pelanggan);
      const ret = escapeHtml(ord.return_date || ord.tanggal_kembali);
      lines.push(`• <code>${code}</code> — ${name} (batas ${ret})`);
    });
  }

  if (lowStockItems.length > 0) {
    lines.push('', '📦 <b>Stok Fisik Menipis (≤ 2 unit):</b>');
    lowStockItems.forEach((item) => {
      lines.push(`• ${escapeHtml(item.name)}: sisa <b>${item.available_stock}</b>/${item.total_stock}`);
    });
  }

  lines.push('', 'Buka Dashboard: https://sabana-adventure.vercel.app');
  return lines.join('\n');
};

const sendDailyBriefing = async (date, options = {}) => {
  const recap = await operationalService.getDailyRecap(date);
  const lowStockItems = await getLowStockItems(2, 5);
  const message = buildDailyBriefingMessage({
    date: recap.date,
    summary: recap.summary,
    overdueOrders: recap.groups?.terlambat || [],
    lowStockItems,
  });

  const delivery = await sendTelegramMessage(message, options);

  return {
    ...delivery,
    date: recap.date,
    summary: recap.summary,
    low_stock_count: lowStockItems.length,
    preview: message,
  };
};

const buildHelpMessage = () => {
  return [
    '🏕️ <b>Sabana Adventure — Asisten AI &amp; Operasional</b>',
    '',
    'Kirim pesan langsung untuk bertanya ke <b>Sabana Asisten AI</b> (stok, info alat, rekap harian, pesanan, atau briefing), atau gunakan perintah berikut:',
    '',
    '• <code>/tanya &lt;pertanyaan&gt;</code> — Tanya langsung ke Sabana AI',
    '• <code>/ekstrak &lt;teks chat WA&gt;</code> — Ekstrak draf pesanan dari chat pelanggan via AI (min. 10 karakter)',
    '• <code>/briefing</code> — Lihat rekap operasional &amp; stok menipis hari ini',
    '• <code>/help</code> — Tampilkan panduan ini',
    '',
    '<i>Contoh:</i>',
    '<code>Stok carrier 60L dan tenda 4P hari ini berapa?</code>',
    '<code>/ekstrak Kak mau sewa tenda 4P 1 sama matras 2 ambil besok atas nama Budi</code>',
  ].join('\n');
};

const parseTelegramCommand = (rawText) => {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return { command: 'empty', payload: '' };

  const match = trimmed.match(/^\/([a-zA-Z0-9_]+)(?:@[a-zA-Z0-9_]+)?(?:\s+([\s\S]*))?$/);
  if (!match) {
    return { command: 'chat', payload: trimmed };
  }

  const cmd = match[1].toLowerCase();
  const payload = (match[2] || '').trim();

  if (cmd === 'start' || cmd === 'help') return { command: 'help', payload };
  if (cmd === 'briefing') return { command: 'briefing', payload };
  if (cmd === 'ekstrak' || cmd === 'extract') return { command: 'ekstrak', payload };
  if (cmd === 'tanya' || cmd === 'ask') return { command: 'tanya', payload };

  return { command: 'chat', payload: trimmed };
};

const buildExtractedOrderMessage = (extractionResult) => {
  const draft = extractionResult?.draft || extractionResult || {};
  const customerName = escapeHtml(draft.customer_name || '(Belum terdeteksi)');
  const customerPhone = draft.customer_phone ? ` (${escapeHtml(draft.customer_phone)})` : '';
  const pickupDate = escapeHtml(draft.pickup_date || '(Belum terdeteksi)');
  const returnDate = escapeHtml(draft.return_date || '(Belum terdeteksi)');
  const items = Array.isArray(draft.items) ? draft.items : [];
  const warnings = Array.isArray(draft.warnings) ? draft.warnings : [];

  const itemLines =
    items.length > 0
      ? items.slice(0, 10).map((it) => {
          const name = escapeHtml(it.name || it.item_name || it.raw_name || it.item_id || 'Alat');
          const qty = Number(it.quantity ?? 1);
          const flagNote =
            Array.isArray(it.flags) && it.flags.length > 0
              ? ` <i>[${escapeHtml(it.flags.join(', '))}]</i>`
              : '';
          return `• ${qty}x ${name}${flagNote}`;
        })
      : ['• (Belum ada alat yang cocok dengan katalog)'];

  const lines = [
    '🧾 <b>Hasil Ekstraksi Draf Pesanan (AI)</b>',
    `Penyewa: <b>${customerName}</b>${customerPhone}`,
    `Jadwal: ${pickupDate} s.d. ${returnDate}`,
    '',
    '<b>Daftar Alat:</b>',
    ...itemLines,
  ];

  if (warnings.length > 0) {
    lines.push('', '⚠️ <b>Catatan AI:</b>');
    warnings.slice(0, 5).forEach((w) => {
      lines.push(`• ${escapeHtml(typeof w === 'string' ? w : w.message || JSON.stringify(w))}`);
    });
  }

  lines.push(
    '',
    'Riwayat ekstraksi tersimpan. Lanjutkan verifikasi &amp; simpan pesanan di Dashboard:',
    'https://sabana-adventure.vercel.app'
  );

  return lines.join('\n');
};

const formatAssistantReply = (aiResponse) => {
  // Kontrak sabana-ai: teks jawaban utama berada di root `answer`, sedangkan `data` berisi DataCard/null
  // dan hasil klasifikasi intent berada di `meta.function`.
  const answer =
    aiResponse?.answer ||
    aiResponse?.data?.answer ||
    aiResponse?.reply ||
    aiResponse?.data?.reply ||
    aiResponse?.response ||
    aiResponse?.message ||
    'Maaf, asisten AI belum dapat menghasilkan jawaban saat ini.';

  const intent =
    aiResponse?.meta?.function ||
    aiResponse?.intent ||
    aiResponse?.data?.intent ||
    null;
  const lines = [];

  if (intent) {
    lines.push(`🤖 <b>Sabana AI</b> <i>(${escapeHtml(intent)})</i>`);
  } else {
    lines.push('🤖 <b>Sabana AI</b>');
  }

  lines.push('', escapeHtml(truncateTelegramText(answer, 3400)));
  return lines.join('\n');
};

const handleWebhookUpdate = async (update) => {
  const message = update?.message || update?.edited_message;
  const chatId = message?.chat?.id;
  const messageId = message?.message_id;
  const rawText = typeof message?.text === 'string' ? message.text.trim() : '';

  if (!chatId || !rawText) {
    return { handled: false, reason: 'UNSUPPORTED_UPDATE' };
  }

  if (!isChatAllowed(chatId)) {
    await sendTelegramMessage(
      '⛔ Maaf, chat ini belum terdaftar untuk mengakses Bot Sabana Adventure.',
      { chatId, replyToMessageId: messageId }
    ).catch(() => {});
    return { handled: false, reason: 'CHAT_NOT_ALLOWED', chat_id: String(chatId) };
  }

  const { command, payload } = parseTelegramCommand(rawText);

  try {
    if (command === 'help') {
      const delivery = await sendTelegramMessage(buildHelpMessage(), {
        chatId,
        replyToMessageId: messageId,
      });
      return { handled: true, command: 'help', ...delivery };
    }

    if (command === 'briefing') {
      await sendChatAction(chatId, 'typing');
      const result = await sendDailyBriefing(payload || undefined, {
        chatId,
        replyToMessageId: messageId,
      });
      return { handled: true, command: 'briefing', sent: result.sent, message_id: result.message_id };
    }

    if (command === 'ekstrak') {
      if (!payload || payload.length < 10) {
        const delivery = await sendTelegramMessage(
          'ℹ️ Sertakan teks chat pelanggan minimal 10 karakter setelah perintah.\nContoh: <code>/ekstrak Kak mau sewa tenda 4P 1 ambil besok atas nama Budi</code>',
          { chatId, replyToMessageId: messageId }
        );
        return { handled: true, command: 'ekstrak', reason: 'MISSING_PAYLOAD', ...delivery };
      }

      await sendChatAction(chatId, 'typing');
      const extracted = await chatService.extractChatOrder(payload, null);
      const replyHtml = buildExtractedOrderMessage(extracted);
      const delivery = await sendTelegramMessage(replyHtml, {
        chatId,
        replyToMessageId: messageId,
      });
      return { handled: true, command: 'ekstrak', ...delivery };
    }

    if (command === 'tanya' && !payload) {
      const delivery = await sendTelegramMessage(
        'ℹ️ Sertakan pertanyaan setelah perintah.\nContoh: <code>/tanya Stok carrier 60L hari ini berapa?</code>',
        { chatId, replyToMessageId: messageId }
      );
      return { handled: true, command: 'tanya', reason: 'MISSING_PAYLOAD', ...delivery };
    }

    const question = command === 'tanya' ? payload : rawText;
    await sendChatAction(chatId, 'typing');

    const telegramActor = { id: 0, role: 'STAFF' };
    const aiResponse = await assistantService.askAssistant(question, telegramActor);
    const replyHtml = formatAssistantReply(aiResponse);
    const delivery = await sendTelegramMessage(replyHtml, {
      chatId,
      replyToMessageId: messageId,
    });
    return { handled: true, command: 'assistant', ...delivery };
  } catch (err) {
    console.warn(`[TELEGRAM_WEBHOOK_WARN] Gagal memproses perintah (${command}):`, err.message);
    const userMessage =
      err instanceof AppError
        ? `⚠️ ${escapeHtml(err.message)}`
        : '⚠️ Maaf, terjadi kendala saat memproses permintaan Anda. Silakan coba lagi beberapa saat.';

    await sendTelegramMessage(userMessage, {
      chatId,
      replyToMessageId: messageId,
    }).catch(() => {});

    return {
      handled: false,
      command,
      reason: err instanceof AppError ? err.code : 'INTERNAL_ERROR',
    };
  }
};

module.exports = {
  isBotTokenConfigured,
  isTelegramConfigured,
  isWebhookSecretConfigured,
  isChatAllowed,
  sendTelegramMessage,
  sendChatAction,
  setTelegramWebhook,
  buildPublicOrderMessage,
  notifyNewPublicOrder,
  buildDailyBriefingMessage,
  sendDailyBriefing,
  buildHelpMessage,
  parseTelegramCommand,
  buildExtractedOrderMessage,
  formatAssistantReply,
  handleWebhookUpdate,
};
