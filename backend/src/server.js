require('dotenv').config();
const app = require('./app');
const pool = require('./db');

const port = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET harus diatur dengan nilai rahasia minimal 32 karakter.');
}

async function start() {
  await pool.query('SELECT 1');
  app.listen(port, () => {
    console.log(`Soufflé Pancake API berjalan pada http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error('Gagal menjalankan API:', error);
  process.exitCode = 1;
});
