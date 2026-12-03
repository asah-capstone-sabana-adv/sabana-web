const axios = require('axios');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { AppError } = require('../utils/response');
const {
  getJakartaTodayDate,
  getActiveCatalogSnapshot,
  mapAiServiceError,
} = require('./chat.service');

const createAssistantToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role, scope: 'assistant:read' },
    env.jwtSecret,
    { subject: String(user.id), audience: 'assistant', expiresIn: 60 }
  );
};

const askAssistant = async (question, user) => {
  if (!env.aiService.apiKey) {
    console.error('[AI_CONFIG_ERROR] AI_API_KEY belum dikonfigurasi saat memanggil asisten pegawai.');
    throw new AppError(
      500,
      'Layanan AI mengalami kendala konfigurasi. Silakan hubungi administrator.',
      'AI_CONFIG_ERROR'
    );
  }

  const { catalog, catalogVersion } = await getActiveCatalogSnapshot();
  const assistantToken = createAssistantToken(user);
  const requestId = crypto.randomUUID();
  const url = `${env.aiService.url}/v1/assistant/ask`;

  const headers = {
    'Content-Type': 'application/json',
    'X-API-Key': env.aiService.apiKey,
    Authorization: `Bearer ${assistantToken}`,
    'X-Request-ID': requestId,
  };

  const payload = {
    question,
    today: getJakartaTodayDate(),
    catalog_version: catalogVersion,
    catalog,
  };

  try {
    const response = await axios.post(url, payload, {
      headers,
      timeout: 15000,
    });

    if (!response.data || typeof response.data !== 'object') {
      throw new AppError(
        502,
        'Layanan asisten AI mengembalikan struktur respons yang tidak dikenali',
        'AI_INVALID_RESPONSE'
      );
    }

    return response.data;
  } catch (error) {
    throw mapAiServiceError(error, 'asisten');
  }
};

module.exports = {
  createAssistantToken,
  askAssistant,
};
