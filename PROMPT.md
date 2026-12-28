# Dokumentasi Prompt — OtoKas (Pencatat Keuangan Pintar)

Dokumen ini mencatat strategi *prompting* terstruktur (Konteks, Tugas, Batasan, dan Format Keluaran) serta iterasi revisi yang digunakan dalam pengembangan **OtoKas** bersama AI sebagai kopilot.

---

## Prompt v1 (Pembuatan Awal OtoKas — Web Statis & LocalStorage)

### Konteks
Saya adalah mahasiswa yang sedang membangun aplikasi web pencatatan keuangan pribadi bernama **OtoKas** agar arus kas harian, batas anggaran bulanan, dan laporan keuangan lebih mudah dipantau dari HP maupun laptop tanpa perlu login akun. Antarmuka menggunakan gaya *mobile-first* yang bersih dan futuristik dengan palet krem pastel (`#FFFDF5`), biru navy (`#364C84`), biru muda (`#85B1EE`), dan hijau pastel (`#E7F1A8`).

### Tugas
Buatkan aplikasi web *Single Page Application* (SPA) **OtoKas** dengan fitur utama berikut:
1. **Dashboard Finansial:**
   - Kartu ringkasan **Total Saldo Tersedia**, **Pemasukan Bulan Ini**, dan **Pengeluaran Bulan Ini**.
   - Indikator kesehatan keuangan dinamis: **Aman**, **Waspada: Saldo Menipis** (pengeluaran mencapai >= 75% dari total pemasukan), atau **Defisit** (total saldo minus).
   - Visualisasi grafik **Chart.js**: *Doughnut Chart* distribusi transaksi per kategori dan *Line Chart* tren pengeluaran harian 7 hari terakhir.
2. **Manajemen Transaksi & Aksi Cepat:**
   - Modal untuk mencatat pemasukan/pengeluaran baru, serta fitur **Edit** dan **Hapus** transaksi.
   - Penambahan kategori kustom secara langsung dari dropdown transaksi (`ADD_NEW`), dilengkapi kategori bawaan yang relevan bagi mahasiswa (`Komponen Praktikum`, `Cetak Laporan`).
   - Pencarian instan berdasarkan nama/catatan serta filter kategori dan rentang waktu (Semua Waktu, Hari Ini, Bulan Ini).
3. **Manajemen Anggaran (Budgeting):**
   - Atur, edit, dan hapus batas maksimal pengeluaran bulanan per kategori.
   - Indikator *progress bar* dan status kategori otomatis (Aman, Mendekati Batas >= 80%, Mencapai Batas 100%, dan Melewati Batas / *Overbudget*).
4. **Ekspor Laporan PDF Fleksibel:**
   - Integrasi **jsPDF** dan **jsPDF-AutoTable** dengan modal filter kategori dan rentang tanggal, lengkap dengan baris ringkasan total pemasukan dan pengeluaran.
5. **Penyimpanan Lokal:**
   - Simpan otomatis data transaksi, anggaran, dan kategori kustom di `localStorage` browser pengguna.

### Batasan
- Gunakan **HTML5, CSS3, dan JavaScript murni** tanpa framework JS berat dan tanpa backend/server database.
- Gunakan Tailwind CSS, Chart.js, jsPDF, jsPDF-AutoTable, dan Google Fonts (`Inter`) via CDN.
- Jangan memakai istilah "Kritis" pada status saldo minus—gunakan istilah **"Defisit"**.
- Tampilan wajib responsif di layar HP (`max-w-md` terpusat) dan tidak menyimpan kredensial atau API key apa pun di kode.

### Format Keluaran
- Pisahkan kode menjadi struktur 3 berkas modular: `index.html`, `style.css`, dan `script.js`.
- Beri komentar singkat di tiap bagian logika utama serta jelaskan struktur berkas dan cara menjalankannya secara lokal.

---

## Prompt v2 (Iterasi Debugging & Penguatan Kode)Prompt v2 (Iterasi Debugging & Penguatan Kode)

### Konteks
Saat meninjau dan menguji hasil kode `script.js` dari Prompt v2, ditemukan beberapa bug dan celah keamanan pada tampilan status anggaran, pengolahan tanggal di zona waktu WIB, validasi input, dan penyisipan HTML mentah.

### Tugas
Perbaiki `script.js` agar:
1. Status badge di `renderBudgetStatus()` sinkron dengan warna *progress bar* saat pengeluaran sama persis dengan limit (`spent === limit` menampilkan badge merah **Mencapai Batas (100%)**).
2. Pengolahan tanggal memakai zona waktu lokal perangkat (WIB) agar tidak bergeser satu hari pada pukul `00:00–06:59 WIB` akibat `toISOString()`.
3. Teks input pengguna di-escape sebelum dirender ke `innerHTML` dan tombol edit/hapus memakai *event delegation* (`data-*`) untuk mencegah celah XSS maupun error tanda kutip tunggal (`'`).
4. Validasi sisi JavaScript diperketat (trim nama transaksi, nominal > 0, validasi rentang tanggal filter PDF, serta penanganan aman saat `JSON.parse` pada `localStorage`).

### Batasan
- Jangan mengubah ID elemen HTML atau nama fungsi global yang sudah dipanggil oleh `index.html` dan `style.css`.

### Format Keluaran
- Berikan kode utuh `script.js` yang siap menggantikan berkas sebelumnya, diikuti ringkasan singkat setiap perbaikan.
