const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');

process.env.NODE_ENV = 'test';

const env = require('../src/config/env');
const { pool } = require('../src/config/database');
const operationalService = require('../src/services/operational.service');
const telegramService = require('../src/services/telegram.service');

test('telegramService formats public order alert safely', () => {
  const msg = telegramService.buildPublicOrderMessage({
    id: 'ORD-202612-0015',
    customer_name: 'Budi <Admin>',
    customer_phone: '081234567890',
    pickup_date: '2026-12-10',
    return_date: '2026-12-12',
    payment_method: 'QRIS',
    total_cost: 90000,
    items: [
      { item_name: 'Carrier 60L', quantity: 2 },
      { item_name: 'Hammock', quantity: 1 },
    ],
  });

  assert.match(msg, /ORD-202612-0015/);
  assert.match(msg, /Budi &lt;Admin&gt;/);
  assert.match(msg, /2x Carrier 60L/);
  assert.match(msg, /1x Hammock/);
  assert.match(msg, /Rp90\.000/);
});

test('telegramService formats daily briefing with overdue and low-stock sections', () => {
  const msg = telegramService.buildDailyBriefingMessage({
    date: '2026-12-10',
    summary: {
      total_disiapkan: 3,
      total_diambil: 2,
      total_dikembalikan: 1,
      total_terlambat: 1,
    },
    overdueOrders: [
      { id: 'ORD-202612-0002', customer_name: 'Sari', return_date: '2026-12-08' },
    ],
    lowStockItems: [
      { item_id: 'TND-04', name: 'Tenda Borneo 4P', available_stock: 1, total_stock: 10 },
    ],
  });

  assert.match(msg, /2026-12-10/);
  assert.match(msg, /Perlu Disiapkan: <b>3<\/b>/);
  assert.match(msg, /ORD-202612-0002/);
  assert.match(msg, /Tenda Borneo 4P/);
});

test('telegramService skips cleanly when not configured and never throws on delivery error', async () => {
  const origToken = env.telegram.botToken;
  const origChat = env.telegram.chatId;
  const origPost = axios.post;

  try {
    env.telegram.botToken = '';
    env.telegram.chatId = '';
    const skipRes = await telegramService.sendTelegramMessage('halo');
    assert.deepEqual(skipRes, { sent: false, reason: 'NOT_CONFIGURED' });

    env.telegram.botToken = 'fake-token';
    env.telegram.chatId = '-100123456';
    axios.post = async () => {
      throw new Error('Network down');
    };
    const errRes = await telegramService.notifyNewPublicOrder({ id: 'ORD-1' });
    assert.deepEqual(errRes, { sent: false, reason: 'DELIVERY_FAILED' });
  } finally {
    env.telegram.botToken = origToken;
    env.telegram.chatId = origChat;
    axios.post = origPost;
  }
});

test('telegramService.sendDailyBriefing queries recap and low-stock items then delivers to Telegram', async () => {
  const origToken = env.telegram.botToken;
  const origChat = env.telegram.chatId;
  const origPost = axios.post;
  const origQuery = pool.query;
  const origRecap = operationalService.getDailyRecap;

  let postedPayload = null;

  try {
    env.telegram.botToken = 'test-bot-token';
    env.telegram.chatId = '-100999';

    operationalService.getDailyRecap = async () => ({
      date: '2026-12-10',
      summary: {
        total_disiapkan: 2,
        total_diambil: 1,
        total_dikembalikan: 0,
        total_terlambat: 0,
      },
      groups: { disiapkan: [], diambil: [], dikembalikan: [], terlambat: [] },
    });

    pool.query = async () => [[{ id_alat: 'CAR-01', nama_alat: 'Carrier 60L', stok_tersedia: 2, total_stok: 10 }]];
    axios.post = async (url, body) => {
      postedPayload = { url, body };
      return { data: { ok: true, result: { message_id: 77 } } };
    };

    const result = await telegramService.sendDailyBriefing('2026-12-10');
    assert.equal(result.sent, true);
    assert.equal(result.message_id, 77);
    assert.equal(result.low_stock_count, 1);
    assert.match(postedPayload.url, /api\.telegram\.org\/bottest-bot-token\/sendMessage/);
    assert.equal(postedPayload.body.chat_id, '-100999');
    assert.match(postedPayload.body.text, /Carrier 60L/);
  } finally {
    env.telegram.botToken = origToken;
    env.telegram.chatId = origChat;
    axios.post = origPost;
    pool.query = origQuery;
    operationalService.getDailyRecap = origRecap;
  }
});
