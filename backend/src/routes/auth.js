const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');

const router = express.Router();

function checkCaptcha(token, answer) {
  if (!token || answer === undefined || answer === '') return false;
  try {
    const challenge = jwt.verify(token, process.env.JWT_SECRET);
    return challenge.type === 'captcha' &&
      Number.isFinite(Number(answer)) &&
      Number(answer) === challenge.answer;
  } catch (error) {
    return false;
  }
}

router.get('/captcha', (req, res) => {
  const left = Math.floor(Math.random() * 9) + 1;
  const right = Math.floor(Math.random() * 9) + 1;
  const captchaToken = jwt.sign(
    { type: 'captcha', answer: left + right },
    process.env.JWT_SECRET,
    { expiresIn: '5m' }
  );
  res.json({ question: `${left} + ${right}`, captchaToken });
});

router.post('/register', async (req, res, next) => {
  const { nama_lengkap: name, email, password, role = 'user', captchaToken, captchaAnswer } = req.body;

  if (!name || !email || !password || !checkCaptcha(captchaToken, captchaAnswer)) {
    return res.status(400).json({ message: 'Data pendaftaran atau captcha tidak valid.' });
  }
  if (typeof name !== 'string' || name.trim().length > 100 ||
      typeof email !== 'string' || email.trim().length > 100 ||
      typeof password !== 'string' || password.length < 8 ||
      !['user', 'admin'].includes(role)) {
    return res.status(400).json({ message: 'Nama, email, role, atau password tidak memenuhi ketentuan.' });
  }

  let connection;
  let lockAcquired = false;
  try {
    connection = await pool.getConnection();
    if (role === 'admin') {
      const [lockRows] = await connection.query(
        'SELECT GET_LOCK(?, 5) AS acquired',
        ['souffle_pancake_admin_bootstrap']
      );
      lockAcquired = Number(lockRows[0].acquired) === 1;
      if (!lockAcquired) {
        return res.status(503).json({ message: 'Setup admin sedang berlangsung, coba kembali.' });
      }

      const [admins] = await connection.query(
        'SELECT id_user FROM users WHERE role = ? LIMIT 1',
        ['admin']
      );
      if (admins.length > 0) {
        return res.status(403).json({ message: 'Pendaftaran admin hanya tersedia untuk setup admin pertama.' });
      }
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await connection.execute(
      'INSERT INTO users (nama_lengkap, email, password, role) VALUES (?, ?, ?, ?)',
      [name.trim(), email.trim().toLowerCase(), passwordHash, role]
    );
    return res.status(201).json({
      message: 'Akun berhasil dibuat.',
      user: { id_user: result.insertId, nama_lengkap: name.trim(), email: email.trim().toLowerCase(), role }
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ message: 'Email sudah terdaftar.' });
    }
    return next(error);
  } finally {
    if (connection) {
      if (lockAcquired) {
        await connection.query('SELECT RELEASE_LOCK(?)', ['souffle_pancake_admin_bootstrap']);
      }
      connection.release();
    }
  }
});

router.post('/login', async (req, res, next) => {
  const { email, password, captchaToken, captchaAnswer } = req.body;
  if (!email || !password || !checkCaptcha(captchaToken, captchaAnswer)) {
    return res.status(400).json({ message: 'Email, password, atau captcha tidak valid.' });
  }

  try {
    const [users] = await pool.execute(
      'SELECT id_user, nama_lengkap, email, password, role FROM users WHERE email = ? LIMIT 1',
      [String(email).trim().toLowerCase()]
    );
    if (users.length === 0 || !(await bcrypt.compare(String(password), users[0].password))) {
      return res.status(401).json({ message: 'Email atau password salah.' });
    }

    const user = users[0];
    const token = jwt.sign(
      { id: user.id_user, name: user.nama_lengkap, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '12h' }
    );
    return res.json({
      token,
      user: { id_user: user.id_user, nama_lengkap: user.nama_lengkap, email: user.email, role: user.role }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
