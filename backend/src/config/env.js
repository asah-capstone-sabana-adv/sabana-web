const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const jwtSecret = process.env.JWT_SECRET || 'default_jwt_secret_sabana_2026';
const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:8001';
const aiApiKey = process.env.AI_API_KEY || '';

module.exports = {
  port: parseInt(process.env.PORT, 10) || 8000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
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
    secret: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },

  // Layanan AI
  aiServiceUrl,
  aiApiKey,
  aiService: {
    url: aiServiceUrl,
    apiKey: aiApiKey
  }
};
