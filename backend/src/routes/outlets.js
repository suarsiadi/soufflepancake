const express = require('express');
const pool = require('../db');
const { verifyToken, verifyAdmin } = require('../middleware/auth');
const { upload, saveWebp, removeUpload } = require('../middleware/upload');
const { parseLatitude, parseLongitude, toLatLngWkt } = require('../utils/coordinates');

const router = express.Router();
const kecamatanList = [
  'Taman Sari', 'Rangkui', 'Bukit Intan', 'Gerunggang', 'Gabek', 'Girimaya', 'Pangkal Balam'
];

function validOutlet(body) {
  const latitude = parseLatitude(body.latitude);
  const longitude = parseLongitude(body.longitude);
  return Boolean(
    body.nama_outlet && String(body.nama_outlet).length <= 120 &&
    kecamatanList.includes(body.kecamatan) &&
    body.alamat && body.varian_unggulan && String(body.varian_unggulan).length <= 150 &&
    Number.isInteger(Number(body.harga_mulai)) && Number(body.harga_mulai) >= 0 && Number(body.harga_mulai) <= 2147483647 &&
    body.jam_operasional && String(body.jam_operasional).length <= 50 &&
    Number.isInteger(Number(body.stok_harian)) && Number(body.stok_harian) >= 0 && Number(body.stok_harian) <= 2147483647 &&
    body.kontak_wa && String(body.kontak_wa).length <= 20 &&
    latitude !== null &&
    longitude !== null
  );
}

function outletValues(body) {
  return [
    String(body.nama_outlet).trim(),
    body.kecamatan,
    String(body.alamat).trim(),
    String(body.varian_unggulan).trim(),
    Number(body.harga_mulai),
    String(body.jam_operasional).trim(),
    Number(body.stok_harian),
    String(body.kontak_wa).trim(),
    parseLatitude(body.latitude),
    parseLongitude(body.longitude),
    toLatLngWkt(parseLatitude(body.latitude), parseLongitude(body.longitude))
  ];
}

router.get('/', async (req, res, next) => {
  const { kecamatan, search, userLat, userLng } = req.query;
  const hasUserLocation = userLat !== undefined || userLng !== undefined;
  const latitude = parseLatitude(userLat);
  const longitude = parseLongitude(userLng);
  if (kecamatan && !kecamatanList.includes(kecamatan)) {
    return res.status(400).json({ message: 'Filter kecamatan tidak valid.' });
  }
  if (hasUserLocation && (latitude === null || longitude === null)) {
    return res.status(400).json({ message: 'Koordinat pengguna tidak valid.' });
  }

  // Stored WKT is latitude/longitude; MariaDB distance points use X/Y = longitude/latitude.
  const distanceSelect = hasUserLocation
    ? `, ST_Distance_Sphere(
        POINT(ST_Y(lokasi), ST_X(lokasi)),
        POINT(ST_Y(ST_GeomFromText(?, 4326)), ST_X(ST_GeomFromText(?, 4326)))
      ) / 1000 AS jarak_km`
    : ', NULL AS jarak_km';
  const parameters = [];
  if (hasUserLocation) {
    const userLocationWkt = toLatLngWkt(latitude, longitude);
    parameters.push(userLocationWkt, userLocationWkt);
  }

  let sql = `SELECT id_outlet, nama_outlet, kecamatan, alamat, varian_unggulan,
    harga_mulai, jam_operasional, stok_harian, kontak_wa, foto_url,
    latitude, longitude${distanceSelect}
    FROM outlets WHERE 1 = 1`;
  if (kecamatan && kecamatanList.includes(kecamatan)) {
    sql += ' AND kecamatan = ?';
    parameters.push(kecamatan);
  }
  if (search) {
    sql += ' AND (nama_outlet LIKE ? OR alamat LIKE ? OR varian_unggulan LIKE ?)';
    const term = `%${String(search).slice(0, 100)}%`;
    parameters.push(term, term, term);
  }
  sql += hasUserLocation ? ' ORDER BY jarak_km ASC' : ' ORDER BY nama_outlet ASC';

  try {
    const [outlets] = await pool.execute(sql, parameters);
    return res.json(outlets);
  } catch (error) {
    return next(error);
  }
});

router.get('/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'ID outlet tidak valid.' });

  try {
    const [outlets] = await pool.execute(
      `SELECT id_outlet, nama_outlet, kecamatan, alamat, varian_unggulan, harga_mulai,
       jam_operasional, stok_harian, kontak_wa, foto_url, latitude, longitude
       FROM outlets WHERE id_outlet = ?`,
      [id]
    );
    if (!outlets.length) return res.status(404).json({ message: 'Outlet tidak ditemukan.' });
    return res.json(outlets[0]);
  } catch (error) {
    return next(error);
  }
});

router.post('/', verifyToken, verifyAdmin, upload.single('foto'), async (req, res, next) => {
  if (!validOutlet(req.body)) {
    return res.status(400).json({ message: 'Data outlet tidak lengkap atau tidak valid.' });
  }

  let fotoUrl;
  try {
    fotoUrl = await saveWebp(req.file, 'outlets');
    const values = outletValues(req.body);
    const [result] = await pool.execute(
      `INSERT INTO outlets (
        nama_outlet, kecamatan, alamat, varian_unggulan, harga_mulai, jam_operasional,
        stok_harian, kontak_wa, latitude, longitude, lokasi, foto_url
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ST_GeomFromText(?, 4326), ?)`,
      [...values, fotoUrl]
    );
    return res.status(201).json({ message: 'Outlet berhasil ditambahkan.', id_outlet: result.insertId });
  } catch (error) {
    if (fotoUrl) await removeUpload(fotoUrl);
    return next(error);
  }
});

router.put('/:id', verifyToken, verifyAdmin, upload.single('foto'), async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1 || !validOutlet(req.body)) {
    return res.status(400).json({ message: 'ID atau data outlet tidak valid.' });
  }

  let newFotoUrl;
  try {
    const [existingRows] = await pool.execute(
      'SELECT foto_url FROM outlets WHERE id_outlet = ?',
      [id]
    );
    if (!existingRows.length) return res.status(404).json({ message: 'Outlet tidak ditemukan.' });

    newFotoUrl = await saveWebp(req.file, 'outlets');
    const values = outletValues(req.body);
    const fotoUrl = newFotoUrl || existingRows[0].foto_url;
    await pool.execute(
      `UPDATE outlets SET
        nama_outlet = ?, kecamatan = ?, alamat = ?, varian_unggulan = ?, harga_mulai = ?,
        jam_operasional = ?, stok_harian = ?, kontak_wa = ?, latitude = ?, longitude = ?,
        lokasi = ST_GeomFromText(?, 4326), foto_url = ?
       WHERE id_outlet = ?`,
      [...values.slice(0, 10), values[10], fotoUrl, id]
    );
    if (newFotoUrl && existingRows[0].foto_url) await removeUpload(existingRows[0].foto_url);
    return res.json({ message: 'Outlet berhasil diperbarui.' });
  } catch (error) {
    if (newFotoUrl) await removeUpload(newFotoUrl);
    return next(error);
  }
});

router.delete('/:id', verifyToken, verifyAdmin, async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: 'ID outlet tidak valid.' });

  try {
    const [rows] = await pool.execute('SELECT foto_url FROM outlets WHERE id_outlet = ?', [id]);
    if (!rows.length) return res.status(404).json({ message: 'Outlet tidak ditemukan.' });
    await pool.execute('DELETE FROM outlets WHERE id_outlet = ?', [id]);
    await removeUpload(rows[0].foto_url);
    return res.json({ message: 'Outlet berhasil dihapus.' });
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ message: 'Outlet tidak dapat dihapus karena memiliki riwayat pesanan.' });
    }
    return next(error);
  }
});

module.exports = router;
