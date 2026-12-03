const app = require('./app');
const config = require('./config/env');
const { testConnection, pool } = require('./config/database');

async function startServer() {
  console.log('Memulai server backend...');

  // Uji koneksi ke database saat server dijalankan
  await testConnection();

  const server = app.listen(config.port, () => {
    console.log(`Server Express berhasil berjalan di http://localhost:${config.port}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`Base API URL: http://localhost:${config.port}/api/v1`);
    if (!config.aiService.apiKey || config.aiService.apiKey.trim().length < 32) {
      console.warn(
        '[PERINGATAN] AI_API_KEY belum diisi atau panjangnya kurang dari 32 karakter. Fitur layanan AI akan mengembalikan AI_CONFIG_ERROR sampai kunci dikonfigurasi.'
      );
    }
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    console.log(`\nMenerima sinyal ${signal}. Menutup server dengan aman...`);
    server.close(async () => {
      try {
        await pool.end();
        console.log('Koneksi pool database telah ditutup.');
        process.exit(0);
      } catch (err) {
        console.error('Kesalahan saat menutup pool database:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer();
