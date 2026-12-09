const https = require('https');
const axios = require('axios');
const env = require('../config/env');
const { pool } = require('../config/database');
const { AppError } = require('../utils/response');
const operationalService = require('./operational.service');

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

const isTelegramConfigured = () => {
  return Boolean(
    env.telegram &&
      env.telegram.botToken &&
      env.telegram.botToken.trim() &&
      env.telegram.chatId &&
      String(env.telegram.chatId).trim()
  );
};

const sendTelegramMessage = async (htmlText) => {
  if (!isTelegramConfigured()) {
    return { sent: false, reason: 'NOT_CONFIGURED' };
  }

  const cleanToken = env.telegram.botToken.trim().replace(/^bot/i, '');
  const url = `https://api.telegram.org/bot${cleanToken}/sendMessage`;

  try {
    const response = await axios.post(
      url,
      {
        chat_id: String(env.telegram.chatId).trim(),
        text: htmlText,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      },
      {
        timeout: 15000,
        httpsAgent: telegramHttpsAgent,
      }
    );

    return {
      sent: Boolean(response.data?.ok),
      message_id: response.data?.result?.message_id ?? null,
    };
  } catch (err) {
    const detail = err.response?.data?.description || err.code || err.message || 'Unknown Telegram error';
    throw new AppError(502, `Gagal mengirim pesan ke Telegram: ${detail}`, 'TELEGRAM_DELIVERY_FAILED');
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

const sendDailyBriefing = async (date) => {
  const recap = await operationalService.getDailyRecap(date);
  const lowStockItems = await getLowStockItems(2, 5);
  const message = buildDailyBriefingMessage({
    date: recap.date,
    summary: recap.summary,
    overdueOrders: recap.groups?.terlambat || [],
    lowStockItems,
  });

  const delivery = await sendTelegramMessage(message);

  return {
    ...delivery,
    date: recap.date,
    summary: recap.summary,
    low_stock_count: lowStockItems.length,
    preview: message,
  };
};

module.exports = {
  isTelegramConfigured,
  sendTelegramMessage,
  buildPublicOrderMessage,
  notifyNewPublicOrder,
  buildDailyBriefingMessage,
  sendDailyBriefing,
};
