-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Waktu pembuatan: 08 Des 2026 pada 15.40
-- Versi server: 10.11.19-MariaDB
-- Versi PHP: 8.3.37

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Basis data: `db_souffle_pancake`
--

-- --------------------------------------------------------

--
-- Struktur dari tabel `orders`
--

CREATE TABLE `orders` (
  `id_order` int(11) NOT NULL,
  `id_user` int(11) NOT NULL,
  `id_outlet` int(11) NOT NULL,
  `varian_pesanan` varchar(150) NOT NULL,
  `jumlah_porsi` int(11) NOT NULL DEFAULT 1,
  `jarak_km` decimal(6,2) NOT NULL DEFAULT 0.00,
  `ongkir` int(11) NOT NULL DEFAULT 0,
  `total_bayar` int(11) NOT NULL DEFAULT 0,
  `bukti_transfer` varchar(255) DEFAULT NULL,
  `status_pesanan` enum('Menunggu Verifikasi','Diproses','Selesai','Ditolak') NOT NULL DEFAULT 'Menunggu Verifikasi',
  `created_at` timestamp NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data untuk tabel `orders`
--

INSERT INTO `orders` (`id_order`, `id_user`, `id_outlet`, `varian_pesanan`, `jumlah_porsi`, `jarak_km`, `ongkir`, `total_bayar`, `bukti_transfer`, `status_pesanan`, `created_at`) VALUES
(1, 2, 1, 'tiramisu', 1, 6.92, 20751, 35751, '/uploads/orders/a01d27d2-4b61-43ea-b1e0-246cd5a27dfa.webp', 'Selesai', '2026-12-08 10:16:32');

-- --------------------------------------------------------

--
-- Struktur dari tabel `outlets`
--

CREATE TABLE `outlets` (
  `id_outlet` int(11) NOT NULL,
  `nama_outlet` varchar(120) NOT NULL,
  `kecamatan` enum('Taman Sari','Rangkui','Bukit Intan','Gerunggang','Gabek','Girimaya','Pangkal Balam') NOT NULL,
  `alamat` text NOT NULL,
  `varian_unggulan` varchar(150) NOT NULL,
  `harga_mulai` int(11) NOT NULL,
  `jam_operasional` varchar(50) NOT NULL,
  `stok_harian` int(11) NOT NULL DEFAULT 0,
  `kontak_wa` varchar(20) NOT NULL,
  `foto_url` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `lokasi` point NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `outlets`
--

INSERT INTO `outlets` (`id_outlet`, `nama_outlet`, `kecamatan`, `alamat`, `varian_unggulan`, `harga_mulai`, `jam_operasional`, `stok_harian`, `kontak_wa`, `foto_url`, `latitude`, `longitude`, `lokasi`, `created_at`, `updated_at`) VALUES
(1, 'souffle pancake', 'Taman Sari', 'jalan alun alun kota Pangkalpinang', 'tiramisu', 15000, '10.00 - 22.00', 49, '0895605513775', '/uploads/outlets/af9c5d13-e740-4164-8af6-57d343557a80.webp', -2.12055296, 106.11272041, 0xe6100000010100000085166578e4f600c0aba2aacf36875a40, '2026-12-08 09:40:14', '2026-12-08 10:17:52');

-- --------------------------------------------------------

--
-- Struktur dari tabel `users`
--

CREATE TABLE `users` (
  `id_user` int(11) NOT NULL,
  `nama_lengkap` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('user','admin') NOT NULL DEFAULT 'user',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data untuk tabel `users`
--

INSERT INTO `users` (`id_user`, `nama_lengkap`, `email`, `password`, `role`, `created_at`) VALUES
(1, 'soufflepancake', 'soufflepancake@gmail.com', '$2a$12$MbWXhTIDKOIGSr3Y9L9E8.S1p7yCwCSTzgBiQPMO/EX2raceFGJDa', 'admin', '2026-12-08 09:26:55'),
(2, 'suar', 'suar@gmail.com', '$2a$12$1Uft5erJ6UYyWb.OL8LzCupjdmQ3AgRqCniVU5v71pAEfIPK31U.y', 'user', '2026-12-08 09:42:32');

--
-- Indeks untuk tabel yang dibuang
--

--
-- Indeks untuk tabel `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id_order`),
  ADD KEY `fk_orders_user` (`id_user`),
  ADD KEY `fk_orders_outlet` (`id_outlet`);

--
-- Indeks untuk tabel `outlets`
--
ALTER TABLE `outlets`
  ADD PRIMARY KEY (`id_outlet`),
  ADD SPATIAL KEY `spx_outlets_lokasi` (`lokasi`);

--
-- Indeks untuk tabel `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id_user`),
  ADD UNIQUE KEY `uq_users_email` (`email`);

--
-- AUTO_INCREMENT untuk tabel yang dibuang
--

--
-- AUTO_INCREMENT untuk tabel `orders`
--
ALTER TABLE `orders`
  MODIFY `id_order` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT untuk tabel `outlets`
--
ALTER TABLE `outlets`
  MODIFY `id_outlet` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT untuk tabel `users`
--
ALTER TABLE `users`
  MODIFY `id_user` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- Ketidakleluasaan untuk tabel pelimpahan (Dumped Tables)
--

--
-- Ketidakleluasaan untuk tabel `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `fk_orders_outlet` FOREIGN KEY (`id_outlet`) REFERENCES `outlets` (`id_outlet`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_orders_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
