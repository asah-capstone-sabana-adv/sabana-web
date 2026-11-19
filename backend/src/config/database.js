const mysql = require('mysql2/promise');
const config = require('./env');

let poolConfig = {};

if (config.db.url) {
  // Parsing koneksi dari DATABASE_URL
  poolConfig = {
    uri: config.db.url,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    dateStrings: ['DATE']
  };

  if (config.db.ssl) {
    poolConfig.ssl = {
      rejectUnauthorized: false,
      minVersion: 'TLSv1.2'
    };
  }
} else {
  // Parsing koneksi dari variabel host terpisah
  poolConfig = {
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    database: config.db.database,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
    dateStrings: ['DATE']
  };

  if (config.db.ssl) {
    poolConfig.ssl = {
      rejectUnauthorized: false,
      minVersion: 'TLSv1.2'
    };
  }
}

const pool = mysql.createPool(poolConfig);

// Helper untuk uji coba koneksi saat start server
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Berhasil terhubung ke database.');
    connection.release();
    return true;
  } catch (error) {
    console.error('Gagal terhubung ke database:', error.message);
    return false;
  }
}

module.exports = {
  pool,
  testConnection
};
