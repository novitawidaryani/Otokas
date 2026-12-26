# PRD — OtoKas (Pencatat Keuangan Pintar)

## 1. Masalah
Catatan pemasukan dan pengeluaran harian sering tercecer sehingga pengguna kesulitan memantau sisa saldo bulan berjalan, mengetahui kategori pengeluaran terbesar, dan mendeteksi lebih awal apakah pengeluaran sudah melebihi batas anggaran.

## 2. Target Pengguna
Pengguna pribadi dan mahasiswa yang membutuhkan pencatatan arus kas harian yang cepat, ringan, dan praktis langsung dari HP maupun laptop tanpa proses registrasi akun.

## 3. Tujuan
Menyediakan satu aplikasi web untuk mencatat pemasukan dan pengeluaran, memantau kesehatan keuangan serta batas anggaran bulanan, dan mengekspor laporan keuangan PDF secara otomatis.

## 4. Platform
Aplikasi web *Single Page Application* (SPA) berbasis browser dengan antarmuka *mobile-first* yang responsif, dibangun menggunakan HTML, CSS, dan JavaScript murni.

## 5. Kebutuhan
- Browser modern dengan dukungan `localStorage` untuk menyimpan data secara lokal di perangkat pengguna.
- Koneksi internet untuk memuat CDN Tailwind CSS, Chart.js, jsPDF, jsPDF-AutoTable, dan Google Fonts (`Inter`).

## 6. Fitur MVP
- **Dashboard Interaktif:** Kartu total saldo, pemasukan & pengeluaran bulan ini, serta indikator status kesehatan keuangan dinamis (**Aman**, **Waspada: Saldo Menipis**, dan **Defisit**).
- **Visualisasi Grafik (Chart.js):** *Doughnut Chart* distribusi transaksi per kategori dan *Line Chart* tren pengeluaran 7 hari terakhir.
- **Pencatatan & Manajemen Transaksi:** Tambah, edit, dan hapus transaksi lengkap dengan catatan tambahan, kategori kustom (termasuk *Komponen Praktikum* dan *Cetak Laporan*), pencarian instan, serta filter kategori dan rentang waktu.
- **Manajemen Anggaran Bulanan:** Atur, edit, dan hapus batas maksimal pengeluaran per kategori lengkap dengan *progress bar* dan peringatan mendekati/melewati batas (*overbudget*).
- **Ekspor Laporan PDF:** Unduh laporan riwayat transaksi otomatis menggunakan `jsPDF` dan `jsPDF-AutoTable` dengan filter kategori dan rentang tanggal.
- **Penyimpanan Lokal:** Seluruh data transaksi, anggaran, dan kategori kustom tersimpan di `localStorage` browser pengguna.

## 7. Kriteria Keberhasilan
- Data transaksi, anggaran, dan kategori kustom tetap tersimpan setelah halaman di-*refresh*.
- Total saldo, badge status keuangan, grafik, dan *progress bar* anggaran otomatis diperbarui saat transaksi ditambah, diubah, atau dihapus.
- Laporan PDF berhasil terunduh sesuai filter kategori dan rentang tanggal yang dipilih.
- Aplikasi dapat diakses publik melalui URL Vercel dan berjalan lancar di browser tanpa error.