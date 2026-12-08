CREATE DATABASE IF NOT EXISTS db_souffle_pancake
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_souffle_pancake;

CREATE TABLE IF NOT EXISTS users (
  id_user INT NOT NULL AUTO_INCREMENT,
  nama_lengkap VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_user),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS outlets (
  id_outlet INT NOT NULL AUTO_INCREMENT,
  nama_outlet VARCHAR(120) NOT NULL,
  kecamatan ENUM(
    'Taman Sari',
    'Rangkui',
    'Bukit Intan',
    'Gerunggang',
    'Gabek',
    'Girimaya',
    'Pangkal Balam'
  ) NOT NULL,
  alamat TEXT NOT NULL,
  varian_unggulan VARCHAR(150) NOT NULL,
  harga_mulai INT NOT NULL,
  jam_operasional VARCHAR(50) NOT NULL,
  stok_harian INT NOT NULL DEFAULT 0,
  kontak_wa VARCHAR(20) NOT NULL,
  foto_url VARCHAR(255) NULL,
  latitude DECIMAL(10,8) NOT NULL,
  longitude DECIMAL(11,8) NOT NULL,
  lokasi POINT NOT NULL SRID 4326,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_outlet),
  SPATIAL INDEX spx_outlets_lokasi (lokasi)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
  id_order INT NOT NULL AUTO_INCREMENT,
  id_user INT NOT NULL,
  id_outlet INT NOT NULL,
  varian_pesanan VARCHAR(150) NOT NULL,
  jumlah_porsi INT NOT NULL,
  jarak_km DECIMAL(6,2) NOT NULL,
  ongkir INT NOT NULL,
  total_bayar INT NOT NULL,
  bukti_transfer VARCHAR(255) NOT NULL,
  status_pesanan ENUM(
    'Menunggu Verifikasi',
    'Diproses',
    'Selesai',
    'Ditolak'
  ) NOT NULL DEFAULT 'Menunggu Verifikasi',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_order),
  KEY idx_orders_user (id_user),
  KEY idx_orders_outlet (id_outlet),
  KEY idx_orders_status (status_pesanan),
  CONSTRAINT fk_orders_user FOREIGN KEY (id_user)
    REFERENCES users (id_user) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT fk_orders_outlet FOREIGN KEY (id_outlet)
    REFERENCES outlets (id_outlet) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;
