const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

// Validasi fail-fast keamanan JWT untuk environment production
if (nodeEnv === 'production') {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32) {
    throw new Error(
      'FATAL SECURITY ERROR: JWT_SECRET wajib dikonfigurasi di environment production dengan minimal 32 karakter rahasia!'
    );
  }
}

// Fallback hanya diizinkan secara ketat untuk mode development lokal / testing
const jwtSecret = process.env.JWT_SECRET || 'dev_insecure_jwt_secret_local_testing_only';
const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8001';
const aiApiKey = process.env.AI_API_KEY || '';

module.exports = {
  port: parseInt(process.env.PORT, 10) || 8000,
  nodeEnv,
  
  // Konfigurasi Database
  db: {
    url: process.env.DATABASE_URL || '',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'sabana_db',
    ssl: process.env.DB_SSL === 'true'
  },

  // Konfigurasi JWT
  jwtSecret,
  jwt: {
    secret: jwtSecret
  },

  // Konfigurasi Keamanan CORS
  cors: {
    allowedOrigins: process.env.CORS_ORIGINS || process.env.FRONTEND_URL || ''
  },

  // Layanan AI & Integrasi Data
  aiServiceUrl,
  aiApiKey,
  exportApiKey: process.env.EXPORT_API_KEY || process.env.DATA_API_KEY || '',
  dsOutputsDir: process.env.DS_OUTPUTS_DIR || '',
  aiService: {
    url: aiServiceUrl,
    apiKey: aiApiKey
  },

  // Integrasi Kanal UMKM & Notifikasi (Telegram Bot)
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    chatId: process.env.TELEGRAM_CHAT_ID || '',
    cronSecret: process.env.TELEGRAM_CRON_SECRET || '',
    webhookSecret: process.env.TELEGRAM_WEBHOOK_SECRET || '',
    allowedChatIds: process.env.TELEGRAM_ALLOWED_CHAT_IDS || ''
  }
};
