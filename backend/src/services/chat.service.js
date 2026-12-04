const axios = require('axios');
const crypto = require('crypto');
const { pool } = require('../config/database');
const env = require('../config/env');
const { AppError } = require('../utils/response');

let chatHistoryTableReady = false;

const ensureChatHistoryTable = async () => {
  if (chatHistoryTableReady) return;
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS riwayat_ekstraksi_ai (
        id_ekstraksi INT NOT NULL AUTO_INCREMENT,
        request_id VARCHAR(36) NOT NULL,
        id_pegawai INT NULL,
        chat_text TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'SUCCESS',
        error_code VARCHAR(50) NULL,
        error_message VARCHAR(255) NULL,
        extracted_draft LONGTEXT NULL,
        created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id_ekstraksi),
        KEY idx_ekstraksi_ai_created (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_bin
    `);
    chatHistoryTableReady = true;
  } catch (e) {
    // Abaikan jika tidak memiliki izin DDL
  }
};

const saveExtractionHistory = async ({
  requestId,
  userId = null,
  chatText,
  status,
  errorCode = null,
  errorMessage = null,
  draft = null,
}) => {
  if (!chatHistoryTableReady) return;
  try {
    await pool.query(
      `INSERT INTO riwayat_ekstraksi_ai (
        request_id, id_pegawai, chat_text, status, error_code, error_message, extracted_draft
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        requestId,
        userId,
        chatText,
        status,
        errorCode,
        errorMessage ? String(errorMessage).slice(0, 255) : null,
        draft ? JSON.stringify(draft) : null,
      ]
    );
  } catch (e) {
    // Pencatatan riwayat tidak boleh menggagalkan respons utama
  }
};

const getJakartaTodayDate = () => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
};

const getActiveCatalogSnapshot = async () => {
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
    WHERE a.is_active = 1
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

const mapAiServiceError = (error, contextLabel = 'ekstraksi chat') => {
  if (error instanceof AppError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || (error.message && error.message.includes('timeout'))) {
      return new AppError(
        504,
        `Batas waktu pemrosesan ${contextLabel} pada layanan AI terlampaui`,
        'AI_TIMEOUT'
      );
    }

    if (error.response) {
      const status = error.response.status;
      if (status === 504) {
        return new AppError(
          504,
          `Batas waktu pemrosesan ${contextLabel} pada layanan AI terlampaui`,
          'AI_TIMEOUT'
        );
      }
      if (status === 429) {
        return new AppError(
          503,
          'Batas pemanggilan layanan inferensi AI telah habis',
          'AI_QUOTA_EXCEEDED'
        );
      }
      if (status === 500 || status === 503) {
        return new AppError(
          503,
          'Layanan microservice AI saat ini sedang tidak dapat dijangkau',
          'AI_UNAVAILABLE'
        );
      }
      if (status === 401 || status === 403) {
        console.error(
          `[AI_CONFIG_ERROR] Layanan AI menolak autentikasi (${status}) saat memproses ${contextLabel}. Periksa konfigurasi AI_API_KEY.`
        );
        return new AppError(
          500,
          'Layanan AI mengalami kendala konfigurasi. Silakan hubungi administrator.',
          'AI_CONFIG_ERROR'
        );
      }
      if (status === 502 && error.response.data?.code === 'OUTPUT_INVALID') {
        const message =
          contextLabel === 'asisten'
            ? 'Keluaran model AI tidak sesuai skema. Silakan coba lagi.'
            : 'Keluaran model AI tidak sesuai skema. Silakan isi draf pesanan secara manual.';
        return new AppError(502, message, 'AI_OUTPUT_INVALID');
      }
      if (status === 422) {
        return new AppError(
          422,
          error.response.data?.message || `Permintaan ${contextLabel} tidak dapat diproses`,
          'VALIDATION_ERROR'
        );
      }
      return new AppError(
        502,
        `Layanan ${contextLabel} AI mengembalikan struktur respons yang tidak dikenali`,
        'AI_INVALID_RESPONSE'
      );
    }

    return new AppError(
      503,
      'Layanan microservice AI saat ini sedang tidak dapat dijangkau',
      'AI_UNAVAILABLE'
    );
  }

  return new AppError(
    502,
    `Layanan ${contextLabel} AI mengembalikan struktur respons yang tidak dikenali`,
    'AI_INVALID_RESPONSE'
  );
};

const extractChatOrder = async (chatText, userId = null) => {
  await ensureChatHistoryTable();
  const requestId = crypto.randomUUID();

  try {
    if (!env.aiService.apiKey) {
      console.error('[AI_CONFIG_ERROR] AI_API_KEY belum dikonfigurasi saat memanggil ekstraksi chat.');
      throw new AppError(
        500,
        'Layanan AI mengalami kendala konfigurasi. Silakan hubungi administrator.',
        'AI_CONFIG_ERROR'
      );
    }

    const { catalog, catalogVersion } = await getActiveCatalogSnapshot();
    const url = `${env.aiService.url}/v1/extract-order`;

    const headers = {
      'Content-Type': 'application/json',
      'X-Request-ID': requestId,
      'X-API-Key': env.aiService.apiKey,
    };

    const payload = {
      chat_text: chatText,
      today: getJakartaTodayDate(),
      catalog_version: catalogVersion,
      catalog,
    };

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

    await saveExtractionHistory({
      requestId,
      userId,
      chatText,
      status: 'SUCCESS',
      draft: rawData,
    });

    return rawData;
  } catch (error) {
    const mappedError = mapAiServiceError(error, 'ekstraksi chat');

    await saveExtractionHistory({
      requestId,
      userId,
      chatText,
      status: 'FAILED',
      errorCode: mappedError.code,
      errorMessage: mappedError.message,
    });

    throw mappedError;
  }
};

const getChatExtractionHistory = async ({ page = 1, limit = 20, userId = null }) => {
  await ensureChatHistoryTable();

  if (!chatHistoryTableReady) {
    return {
      data: [],
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total_items: 0,
        total_pages: 1,
      },
    };
  }

  const pageNum = Math.max(1, Number(page));
  const limitNum = Math.max(1, Number(limit));
  const offset = (pageNum - 1) * limitNum;

  const whereClause = userId !== null && userId !== undefined ? 'WHERE id_pegawai = ?' : '';
  const whereParams = userId !== null && userId !== undefined ? [userId] : [];

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM riwayat_ekstraksi_ai ${whereClause}`,
    whereParams
  );
  const totalItems = Number(countRows[0]?.total || 0);

  const [rows] = await pool.query(
    `SELECT id_ekstraksi, request_id, id_pegawai, chat_text, status, error_code, error_message, extracted_draft, created_at
     FROM riwayat_ekstraksi_ai
     ${whereClause}
     ORDER BY created_at DESC, id_ekstraksi DESC
     LIMIT ? OFFSET ?`,
    [...whereParams, limitNum, offset]
  );

  return {
    data: rows.map((r) => {
      let parsedDraft = null;
      if (r.extracted_draft) {
        try {
          parsedDraft = JSON.parse(r.extracted_draft);
        } catch (e) {}
      }
      return {
        id: r.id_ekstraksi,
        request_id: r.request_id,
        user_id: r.id_pegawai,
        chat_text: r.chat_text,
        status: r.status,
        error_code: r.error_code || null,
        error_message: r.error_message || null,
        draft: parsedDraft,
        created_at: new Date(r.created_at).toISOString(),
      };
    }),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total_items: totalItems,
      total_pages: Math.ceil(totalItems / limitNum) || 1,
    },
  };
};

module.exports = {
  getJakartaTodayDate,
  getActiveCatalogSnapshot,
  mapAiServiceError,
  extractChatOrder,
  getChatExtractionHistory,
};
