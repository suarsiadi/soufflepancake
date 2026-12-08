const express = require('express');
const pool = require('../db');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const { upload, saveWebp, removeUpload } = require('../middleware/upload');
const { parseLatitude, parseLongitude, toLatLngWkt } = require('../utils/coordinates');

const router = express.Router();
const allowedStatuses = ['Menunggu Verifikasi', 'Diproses', 'Selesai', 'Ditolak'];
const statusTransitions = {
  'Menunggu Verifikasi': ['Diproses', 'Ditolak'],
  'Diproses': ['Selesai'],
  'Selesai': [],
  'Ditolak': []
};

router.get('/admin/summary', verifyToken, verifyAdmin, async (req, res, next) => {
  try {
    const [totals] = await pool.query(
      `SELECT COUNT(*) AS total_order,
        COALESCE(SUM(CASE WHEN status_pesanan <> 'Ditolak' THEN total_bayar ELSE 0 END), 0) AS pendapatan_bruto,
        COALESCE(SUM(CASE WHEN status_pesanan <> 'Ditolak' THEN total_bayar - ongkir ELSE 0 END), 0) AS pendapatan_bersih_produk
       FROM orders`
    );
    const [topOutlets] = await pool.query(
      `SELECT o.id_outlet, o.nama_outlet, COUNT(ord.id_order) AS total_order,
        COALESCE(SUM(CASE WHEN ord.status_pesanan <> 'Ditolak' THEN ord.total_bayar - ord.ongkir ELSE 0 END), 0) AS pendapatan_produk
       FROM outlets o
       LEFT JOIN orders ord ON ord.id_outlet = o.id_outlet
       GROUP BY o.id_outlet, o.nama_outlet
       ORDER BY total_order DESC, pendapatan_produk DESC
       LIMIT 5`
    );
    return res.json({ ...totals[0], top_outlets: topOutlets });
  } catch (error) {
    return next(error);
  }
});

router.get('/admin/all', verifyToken, verifyAdmin, async (req, res, next) => {
  try {
    const [orders] = await pool.query(
      `SELECT ord.id_order, ord.id_user, ord.id_outlet, ord.varian_pesanan, ord.jumlah_porsi,
        ord.jarak_km, ord.ongkir, ord.total_bayar, ord.bukti_transfer, ord.status_pesanan,
        ord.created_at, u.nama_lengkap, u.email, o.nama_outlet
       FROM orders ord
       JOIN users u ON u.id_user = ord.id_user
       JOIN outlets o ON o.id_outlet = ord.id_outlet
       ORDER BY ord.created_at DESC`
    );
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

router.get('/mine', verifyToken, async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      `SELECT ord.id_order, ord.varian_pesanan, ord.jumlah_porsi, ord.jarak_km,
        ord.ongkir, ord.total_bayar, ord.bukti_transfer, ord.status_pesanan, ord.created_at,
        o.nama_outlet, o.kecamatan
       FROM orders ord JOIN outlets o ON o.id_outlet = ord.id_outlet
       WHERE ord.id_user = ? ORDER BY ord.created_at DESC`,
      [req.user.id]
    );
    return res.json(orders);
  } catch (error) {
    return next(error);
  }
});

router.post('/', verifyToken, upload.single('bukti_transfer'), async (req, res, next) => {
  const outletId = Number(req.body.id_outlet);
  const portions = Number(req.body.jumlah_porsi);
  const variant = String(req.body.varian_pesanan || '').trim();
  const latitude = parseLatitude(req.body.userLat);
  const longitude = parseLongitude(req.body.userLng);

  if (!Number.isInteger(outletId) || outletId < 1 ||
      !Number.isInteger(portions) || portions < 1 || portions > 100 ||
      !variant || variant.length > 150 ||
      latitude === null ||
      longitude === null ||
      !req.file) {
    return res.status(400).json({ message: 'Data pesanan, lokasi pengantaran, atau bukti transfer tidak valid.' });
  }

  let proofUrl;
  try {
    // The WKT is latitude/longitude; MariaDB distance points use X/Y = longitude/latitude.
    const [outlets] = await pool.execute(
      `SELECT id_outlet, harga_mulai, stok_harian,
        ST_Distance_Sphere(
          POINT(ST_Y(lokasi), ST_X(lokasi)),
          POINT(ST_Y(ST_GeomFromText(?, 4326)), ST_X(ST_GeomFromText(?, 4326)))
        ) / 1000 AS jarak_km
       FROM outlets WHERE id_outlet = ?`,
      [toLatLngWkt(latitude, longitude), toLatLngWkt(latitude, longitude), outletId]
    );
    if (!outlets.length) return res.status(404).json({ message: 'Outlet tidak ditemukan.' });
    if (outlets[0].stok_harian < portions) {
      return res.status(409).json({ message: 'Stok harian outlet tidak mencukupi.' });
    }

    const distance = Number(outlets[0].jarak_km);
    const shipping = distance > 0 ? Math.max(5000, Math.ceil(distance * 3000)) : 0;
    const total = Number(outlets[0].harga_mulai) * portions + shipping;
    if (!Number.isSafeInteger(total) || total > 2147483647) {
      return res.status(400).json({ message: 'Total pembayaran melebihi batas transaksi.' });
    }
    proofUrl = await saveWebp(req.file, 'orders');
    const [result] = await pool.execute(
      `INSERT INTO orders (
        id_user, id_outlet, varian_pesanan, jumlah_porsi, jarak_km, ongkir,
        total_bayar, bukti_transfer
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, outletId, variant, portions, distance, shipping, total, proofUrl]
    );
    return res.status(201).json({
      message: 'Pre-order berhasil dikirim.',
      id_order: result.insertId,
      jarak_km: distance,
      ongkir: shipping,
      total_bayar: total
    });
  } catch (error) {
    if (proofUrl) await removeUpload(proofUrl);
    return next(error);
  }
});

router.patch('/:id/status', verifyToken, verifyAdmin, async (req, res, next) => {
  const orderId = Number(req.params.id);
  const { status_pesanan: nextStatus } = req.body;
  if (!Number.isInteger(orderId) || orderId < 1 || !allowedStatuses.includes(nextStatus)) {
    return res.status(400).json({ message: 'ID atau status pesanan tidak valid.' });
  }

  let connection;
  let transactionStarted = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    transactionStarted = true;
    const [orders] = await connection.execute(
      'SELECT id_order, id_outlet, jumlah_porsi, status_pesanan FROM orders WHERE id_order = ? FOR UPDATE',
      [orderId]
    );
    if (!orders.length) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(404).json({ message: 'Pesanan tidak ditemukan.' });
    }

    const order = orders[0];
    if (order.status_pesanan === nextStatus) {
      await connection.commit();
      transactionStarted = false;
      return res.json({ message: 'Status pesanan sudah menggunakan nilai tersebut.' });
    }
    if (!statusTransitions[order.status_pesanan].includes(nextStatus)) {
      await connection.rollback();
      transactionStarted = false;
      return res.status(409).json({ message: 'Perubahan status pesanan tersebut tidak diizinkan.' });
    }
    if (order.status_pesanan === 'Menunggu Verifikasi' && nextStatus === 'Diproses') {
      const [stockUpdate] = await connection.execute(
        'UPDATE outlets SET stok_harian = stok_harian - ? WHERE id_outlet = ? AND stok_harian >= ?',
        [order.jumlah_porsi, order.id_outlet, order.jumlah_porsi]
      );
      if (stockUpdate.affectedRows !== 1) {
        await connection.rollback();
        transactionStarted = false;
        return res.status(409).json({ message: 'Stok tidak mencukupi untuk memproses pesanan ini.' });
      }
    }

    await connection.execute(
      'UPDATE orders SET status_pesanan = ? WHERE id_order = ?',
      [nextStatus, orderId]
    );
    await connection.commit();
    transactionStarted = false;
    return res.json({ message: 'Status pesanan berhasil diperbarui.' });
  } catch (error) {
    if (connection && transactionStarted) await connection.rollback();
    return next(error);
  } finally {
    if (connection) connection.release();
  }
});

module.exports = router;
