# Soufflé Pancake WebGIS

Aplikasi WebGIS full-stack untuk eksplorasi outlet dan pre-order Soufflé Pancake di Pangkalpinang.

## Prasyarat

- Node.js 20.9 atau lebih baru dan npm
- MySQL 8.0.16 atau lebih baru

## 1. Siapkan database

Jalankan file `db_souffle_pancake.sql` melalui MySQL Workbench atau CLI:

```powershell
cmd /c "mysql -u root -p < db_souffle_pancake.sql"
```

Skema membuat database dan tabel kosong tanpa data contoh.

## 2. Jalankan backend (Terminal 1)

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` sesuai kredensial MySQL. Atur `JWT_SECRET` menjadi string acak minimal 32 karakter. Setelah admin pertama terdaftar, endpoint pendaftaran admin akan ditutup otomatis. Buat akun admin pertama segera saat aplikasi pertama kali disiapkan.

```powershell
npm run dev
```

API berjalan pada `http://localhost:5000`; tes status melalui `http://localhost:5000/api/health`.

## 3. Jalankan frontend (Terminal 2)

Buka terminal baru dari root proyek:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Buka alamat Vite yang ditampilkan (default `http://localhost:5173`). Pastikan backend dan MySQL tetap berjalan di terminal pertama. Izin lokasi browser diperlukan untuk menghitung jarak dan ongkir.

## Setup admin pertama

Di `/register`, pilih jenis akun **Admin pertama (setup)** untuk mendaftarkan admin pertama. Setelah akun admin pertama tersimpan, backend menolak pendaftaran admin berikutnya; akun pengguna biasa tetap dapat didaftarkan. Gunakan akun tersebut untuk mengelola outlet dan verifikasi pesanan.

## Unggahan gambar

Foto outlet dan bukti transfer diterima sebagai JPG, PNG, atau WebP hingga 8 MB, diproses ke WebP dengan lebar maksimum 800 piksel, lalu disimpan di `backend/uploads/`.
