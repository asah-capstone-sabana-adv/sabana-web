const axios = require('axios');
const crypto = require('crypto');
const { pool } = require('../config/database');
const env = require('../config/env');
const { AppError } = require('../utils/response');

const getJakartaTodayDate = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

const getActiveCatalogSnapshot = async () => {
  let hasActiveCol = false;
  try {
    const [cols] = await pool.query('SHOW COLUMNS FROM alat LIKE "is_active"');
    hasActiveCol = cols.length > 0;
  } catch (e) {}

  const activeWhere = hasActiveCol ? 'WHERE a.is_active = 1' : '';

  const query = `
    SELECT 
      a.id_alat,
      a.nama_alat,
      k.nama_kategori,
      a.kapasitas_unit,
      a.harga_per_hari,
      a.harga_3hari
    FROM alat a
    JOIN kategori k ON a.id_kategori = k.id_kategori
    ${activeWhere}
    ORDER BY a.id_alat ASC
  `;
  const [rows] = await pool.query(query);

  const catalog = rows.map((r) => ({
    item_id: r.id_alat,
    name: r.nama_alat,
    category: r.nama_kategori,
    capacity: r.kapasitas_unit || null,
    price_per_day: Math.round(Number(r.harga_per_hari)),
    price_3day: r.harga_3hari !== null ? Math.round(Number(r.harga_3hari)) : null,
  }));

  let catalogVersion = new Date().toISOString();
  try {
    const [versionRows] = await pool.query('SELECT MAX(updated_at) AS latest_update FROM alat');
    if (versionRows && versionRows[0].latest_update) {
      catalogVersion = new Date(versionRows[0].latest_update).toISOString();
    }
  } catch (e) {}

  return { catalog, catalogVersion };
};

const extractChatOrder = async (chatText) => {
  const { catalog, catalogVersion } = await getActiveCatalogSnapshot();

  const url = `${env.aiService.url}/v1/extract-order`;
  const requestId = crypto.randomUUID();

  const headers = {
    'Content-Type': 'application/json',
    'X-Request-ID': requestId,
  };

  if (env.aiService.apiKey) {
    headers['X-API-Key'] = env.aiService.apiKey;
  }

  const payload = {
    chat_text: chatText,
    today: getJakartaTodayDate(),
    catalog_version: catalogVersion,
    catalog,
  };

  try {
    const response = await axios.post(url, payload, {
      headers,
      timeout: 25000, // Batas waktu 25 detik
    });

    if (!response.data || !response.data.data || !response.data.data.draft) {
      throw new AppError(
        502,
        'Layanan ekstraksi AI mengembalikan struktur respons yang tidak dikenali',
        'AI_INVALID_RESPONSE'
      );
    }

    const rawData = response.data.data;
    if (rawData.draft && Array.isArray(rawData.draft.items)) {
      rawData.draft.items = rawData.draft.items.map((item) => ({
        ...item,
        size: item.attribute || 'ALL',
        attribute: item.attribute || null,
        flags: item.flags || [],
      }));
    }
    if (rawData.draft && !rawData.draft.warnings) {
      rawData.draft.warnings = [];
    }

    return rawData;
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }

    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNABORTED' || (error.message && error.message.includes('timeout'))) {
        throw new AppError(
          504,
          'Batas waktu pemrosesan ekstraksi chat pada layanan AI terlampaui',
          'AI_TIMEOUT'
        );
      }

      if (error.response) {
        const status = error.response.status;
        if (status === 429) {
          throw new AppError(
            503,
            'Batas pemanggilan layanan inferensi AI telah habis',
            'AI_QUOTA_EXCEEDED'
          );
        }
        if (status === 503) {
          throw new AppError(
            503,
            'Layanan microservice AI saat ini sedang tidak dapat dijangkau',
            'AI_UNAVAILABLE'
          );
        }
        if (status === 502) {
          const errCode = error.response.data?.code;
          if (errCode === 'OUTPUT_INVALID') {
            throw new AppError(
              502,
              'Keluaran model AI tidak sesuai skema. Silakan isi draf pesanan secara manual.',
              'AI_OUTPUT_INVALID'
            );
          }
        }
        if (status === 422) {
          throw new AppError(
            422,
            error.response.data?.message || 'Data teks percakapan tidak dapat diproses',
            'VALIDATION_ERROR'
          );
        }
        throw new AppError(
          502,
          'Layanan ekstraksi AI mengembalikan struktur respons yang tidak dikenali',
          'AI_INVALID_RESPONSE'
        );
      }

      throw new AppError(
        503,
        'Layanan microservice AI saat ini sedang tidak dapat dijangkau',
        'AI_UNAVAILABLE'
      );
    }

    throw new AppError(
      502,
      'Layanan ekstraksi AI mengembalikan struktur respons yang tidak dikenali',
      'AI_INVALID_RESPONSE'
    );
  }
};

module.exports = {
  extractChatOrder,
};
