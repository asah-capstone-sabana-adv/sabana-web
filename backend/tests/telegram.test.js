const test = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');

process.env.NODE_ENV = 'test';

const env = require('../src/config/env');
const { pool } = require('../src/config/database');
const { AppError } = require('../src/utils/response');
const operationalService = require('../src/services/operational.service');
const assistantService = require('../src/services/assistant.service');
const chatService = require('../src/services/chat.service');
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

test('telegramService.parseTelegramCommand parses commands and natural messages', () => {
  assert.deepEqual(telegramService.parseTelegramCommand('/start'), { command: 'help', payload: '' });
  assert.deepEqual(telegramService.parseTelegramCommand('/briefing 2026-12-10'), {
    command: 'briefing',
    payload: '2026-12-10',
  });
  assert.deepEqual(
    telegramService.parseTelegramCommand('/ekstrak@SabanaBot Sewa tenda 4P 2 unit besok'),
    { command: 'ekstrak', payload: 'Sewa tenda 4P 2 unit besok' }
  );
  assert.deepEqual(telegramService.parseTelegramCommand('/tanya Stok carrier berapa?'), {
    command: 'tanya',
    payload: 'Stok carrier berapa?',
  });
  assert.deepEqual(telegramService.parseTelegramCommand('Syarat sewa tenda apa kak?'), {
    command: 'chat',
    payload: 'Syarat sewa tenda apa kak?',
  });
});

test('telegramService formats sabana-ai root answer + meta.function and extracted order draft safely', () => {
  const reply = telegramService.formatAssistantReply({
    answer: 'Stok Tenda <4P> tersedia 5 unit.',
    data: { type: 'stock_card', items: [{ item_id: 'TND-04', available: 5 }] },
    meta: { function: 'cari_stok' },
  });
  assert.match(reply, /Sabana AI/);
  assert.match(reply, /cari_stok/);
  assert.match(reply, /Tenda &lt;4P&gt; tersedia 5 unit/);

  const rejectedReply = telegramService.formatAssistantReply({
    answer: 'Maaf, saya hanya bisa membantu pertanyaan seputar Sabana Adventure.',
    data: null,
    meta: { function: null },
  });
  assert.match(rejectedReply, /Sabana AI/);
  assert.doesNotMatch(rejectedReply, /\(null\)/);
  assert.match(rejectedReply, /Maaf, saya hanya bisa membantu/);

  const draftMsg = telegramService.buildExtractedOrderMessage({
    draft: {
      customer_name: 'Raka',
      pickup_date: '2026-12-20',
      return_date: '2026-12-22',
      items: [{ name: 'Tenda Borneo 4P', quantity: 1, flags: ['NEEDS_CONFIRMATION'] }],
      warnings: ['Tanggal kembali diestimasi otomatis'],
    },
  });
  assert.match(draftMsg, /Raka/);
  assert.match(draftMsg, /1x Tenda Borneo 4P/);
  assert.match(draftMsg, /NEEDS_CONFIRMATION/);
  assert.match(draftMsg, /Tanggal kembali diestimasi otomatis/);
});

test('telegramService.handleWebhookUpdate routes natural chat to sabana-ai assistant and replies', async () => {
  const origToken = env.telegram.botToken;
  const origAllowed = env.telegram.allowedChatIds;
  const origPost = axios.post;
  const origAsk = assistantService.askAssistant;

  const sentMessages = [];
  let askedQuestion = null;

  try {
    env.telegram.botToken = 'webhook-test-token';
    env.telegram.allowedChatIds = '';

    assistantService.askAssistant = async (question) => {
      askedQuestion = question;
      return {
        answer: 'Carrier 60L tersisa 4 unit ready.',
        data: { type: 'stock_card', items: [] },
        meta: { function: 'cari_stok' },
      };
    };

    axios.post = async (url, body) => {
      if (url.endsWith('/sendMessage')) {
        sentMessages.push(body);
        return { data: { ok: true, result: { message_id: 101 } } };
      }
      return { data: { ok: true } };
    };

    const result = await telegramService.handleWebhookUpdate({
      message: {
        message_id: 55,
        chat: { id: 987654 },
        text: 'Stok carrier 60L hari ini berapa?',
      },
    });

    assert.equal(result.handled, true);
    assert.equal(result.command, 'assistant');
    assert.equal(result.sent, true);
    assert.equal(askedQuestion, 'Stok carrier 60L hari ini berapa?');
    assert.equal(sentMessages.length, 1);
    assert.equal(sentMessages[0].chat_id, '987654');
    assert.equal(sentMessages[0].reply_to_message_id, 55);
    assert.match(sentMessages[0].text, /cari_stok/);
    assert.match(sentMessages[0].text, /Carrier 60L tersisa 4 unit ready/);
  } finally {
    env.telegram.botToken = origToken;
    env.telegram.allowedChatIds = origAllowed;
    axios.post = origPost;
    assistantService.askAssistant = origAsk;
  }
});

test('telegramService.handleWebhookUpdate routes /ekstrak, enforces min 10 chars, and handles AI errors gracefully', async () => {
  const origToken = env.telegram.botToken;
  const origAllowed = env.telegram.allowedChatIds;
  const origPost = axios.post;
  const origExtract = chatService.extractChatOrder;

  const sentMessages = [];

  try {
    env.telegram.botToken = 'webhook-test-token';
    env.telegram.allowedChatIds = '111,222';

    chatService.extractChatOrder = async () => ({
      draft: {
        customer_name: 'Dina',
        pickup_date: '2026-12-21',
        return_date: '2026-12-23',
        items: [{ name: 'Matras Spons', quantity: 2 }],
        warnings: [],
      },
    });

    axios.post = async (url, body) => {
      if (url.endsWith('/sendMessage')) {
        sentMessages.push(body);
        return { data: { ok: true, result: { message_id: 202 } } };
      }
      return { data: { ok: true } };
    };

    // Short /ekstrak (<10 chars) should reply with usage hint without calling AI
    const shortRes = await telegramService.handleWebhookUpdate({
      message: {
        message_id: 9,
        chat: { id: 111 },
        text: '/ekstrak tenda',
      },
    });
    assert.equal(shortRes.reason, 'MISSING_PAYLOAD');
    assert.match(sentMessages[0].text, /minimal 10 karakter/);

    const okRes = await telegramService.handleWebhookUpdate({
      message: {
        message_id: 10,
        chat: { id: 111 },
        text: '/ekstrak Kak sewa matras 2 atas nama Dina',
      },
    });
    assert.equal(okRes.handled, true);
    assert.equal(okRes.command, 'ekstrak');
    assert.match(sentMessages[1].text, /Dina/);
    assert.match(sentMessages[1].text, /2x Matras Spons/);

    // Chat not in whitelist should be rejected
    const blockedRes = await telegramService.handleWebhookUpdate({
      message: {
        message_id: 11,
        chat: { id: 999 },
        text: 'Halo',
      },
    });
    assert.equal(blockedRes.handled, false);
    assert.equal(blockedRes.reason, 'CHAT_NOT_ALLOWED');

    // AI timeout error should reply politely without throwing
    chatService.extractChatOrder = async () => {
      throw new AppError(504, 'Batas waktu pemrosesan ekstraksi chat pada layanan AI terlampaui', 'AI_TIMEOUT');
    };
    const errRes = await telegramService.handleWebhookUpdate({
      message: {
        message_id: 12,
        chat: { id: 222 },
        text: '/ekstrak Pesan panjang untuk uji timeout AI',
      },
    });
    assert.equal(errRes.handled, false);
    assert.equal(errRes.reason, 'AI_TIMEOUT');
    assert.match(sentMessages[sentMessages.length - 1].text, /Batas waktu pemrosesan/);
  } finally {
    env.telegram.botToken = origToken;
    env.telegram.allowedChatIds = origAllowed;
    axios.post = origPost;
    chatService.extractChatOrder = origExtract;
  }
});
