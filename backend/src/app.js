const express = require('express');
const cors = require('cors');
const path = require('path');
const authRoutes = require('./routes/auth');
const outletRoutes = require('./routes/outlets');
const orderRoutes = require('./routes/orders');
const { verifyToken } = require('./middleware/auth');

const app = express();
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';

app.use(cors({ origin: allowedOrigin }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use('/uploads', express.static(path.resolve(__dirname, '../', process.env.UPLOAD_DIR || 'uploads')));

app.get('/api/health', (req, res) => res.json({ status: 'ok', application: 'Soufflé Pancake' }));
app.get('/api/auth/me', verifyToken, (req, res) => {
  res.json({ user: { id_user: req.user.id, nama_lengkap: req.user.name, email: req.user.email, role: req.user.role } });
});
app.use('/api/auth', authRoutes);
app.use('/api/outlets', outletRoutes);
app.use('/api/orders', orderRoutes);

app.use((req, res) => res.status(404).json({ message: 'Endpoint tidak ditemukan.' }));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.name === 'MulterError') {
    return res.status(400).json({ message: error.code === 'LIMIT_FILE_SIZE'
      ? 'Ukuran gambar maksimal 8 MB.'
      : 'Unggahan gambar tidak valid.' });
  }
  if (error.message && error.message.startsWith('File harus berupa gambar')) {
    return res.status(400).json({ message: error.message });
  }
  console.error(error);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
});

module.exports = app;
