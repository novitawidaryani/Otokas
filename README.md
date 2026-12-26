# OtoKas — Pencatat Keuangan Pintar 🚀

**OtoKas** adalah aplikasi web pencatatan keuangan pribadi berbasis *Single Page Application (SPA)* dengan antarmuka bersih, ringan, dan ramah layar ponsel (*mobile-first*). Aplikasi ini membantu memantau arus kas masuk dan keluar, mengelola anggaran bulanan, serta mengekspor laporan keuangan otomatis dalam format PDF langsung dari browser tanpa perlu membuat akun.

- **Demo Live (Vercel):** https://otokas-finance.vercel.app
- **Repository GitHub:** https://github.com/novitawidaryani/Otokas

---

## ✨ Fitur Utama
- **Dashboard Interaktif:** Ringkasan total saldo tersedia, pemasukan bulan ini, pengeluaran bulan ini, serta badge status kesehatan keuangan dinamis (**Aman**, **Waspada: Saldo Menipis** saat total pengeluaran >= 75% dari total pemasukan, dan **Defisit** saat saldo minus).
- **Grafik Visualisasi (Chart.js):** *Doughnut Chart* distribusi transaksi per kategori (bisa dipilih Pengeluaran atau Pemasukan) dan *Line Chart* tren pengeluaran harian 7 hari terakhir.
- **Pencatatan & Manajemen Transaksi:** Tambah, edit, dan hapus pemasukan/pengeluaran lengkap dengan catatan tambahan, kategori kustom dinamis, pencarian instan, serta filter kategori dan rentang waktu (Semua Waktu, Hari Ini, Bulan Ini).
- **Manajemen Anggaran (Budgeting):** Atur, edit, dan hapus batas pengeluaran bulanan per kategori lengkap dengan *progress bar* dan peringatan otomatis (**Aman**, **Mendekati Batas ≥80%**, **Mencapai Batas 100%**, hingga **Melewati Batas / Overbudget**).
- **Ekspor Laporan PDF:** Unduh laporan riwayat transaksi otomatis menggunakan **jsPDF** dan **jsPDF-AutoTable** dengan filter kategori dan rentang tanggal, lengkap dengan total pemasukan dan pengeluaran.
- **Penyimpanan Lokal (`localStorage`):** Seluruh data transaksi, anggaran, dan kategori kustom tersimpan otomatis di browser perangkat pengguna.

---

## 🛠️ Teknologi yang Digunakan
- **Struktur & Tampilan:** HTML5, CSS3, Tailwind CSS (CDN), Google Fonts (`Inter`)
- **Logika & Penyimpanan:** Vanilla JavaScript (ES6+), Browser `localStorage`
- **Visualisasi & Laporan:** Chart.js, jsPDF (`2.5.1`), jsPDF-AutoTable (`3.5.31`)
- **Version Control & Hosting:** Git, GitHub, Vercel (*Continuous Deployment*)

---

## 📂 Struktur Proyek
```text
Otokas/
├── index.html       # Kerangka antarmuka SPA (Dashboard, Riwayat, Anggaran) dan modal
├── style.css        # Gaya dasar, font Inter, palet warna, dan kustomisasi scrollbar
├── script.js        # Logika state, CRUD, grafik Chart.js, anggaran, PDF, dan validasi
├── PRD.md           # Dokumen PRD ringkas (masalah, target, MVP, kriteria sukses)
├── PROMPT.md        # Dokumentasi strategi prompt & riwayat iterasi pengembangan
├── README.md        # Dokumentasi utama proyek dan cara menjalankan
└── .gitignore       # Penyaring berkas rahasia, data lokal, dan cache sistem
```

---

## ▶️ Cara Menjalankan Proyek

### 1. Secara Online (Rekomendasi)
Buka langsung tautan aplikasi yang sudah di-deploy di Vercel melalui browser HP maupun laptop:
`https://otokas-finance.vercel.app`

### 2. Secara Lokal
1. Clone repository ini:
   ```bash
   git clone [https://github.com/novitawidaryani/Otokas.git](https://github.com/novitawidaryani/Otokas.git)
   ```
2. Masuk ke folder proyek:
   ```bash
   cd Otokas
   ```
3. Buka file `index.html` langsung di browser (Chrome/Edge/Firefox), atau gunakan ekstensi **Live Server** di Visual Studio Code lalu klik **Go Live**.
4. Pastikan perangkat terhubung ke internet agar CDN Tailwind CSS, Chart.js, jsPDF, dan Google Fonts dapat dimuat dengan normal.

---

## 🧪 Ringkasan Pengujian & Perbaikan
- **Kasus sukses:** Mencatat transaksi pemasukan/pengeluaran, memperbarui grafik & anggaran, menyimpan data setelah *refresh*, dan mengunduh laporan PDF terfilter.
- **Kasus gagal / validasi:** Menolak input nama kosong atau nominal `<= 0`, menolak tanggal awal PDF yang melewati tanggal akhir, serta menampilkan peringatan saat tidak ada transaksi yang cocok dengan filter PDF.
- **Perbaikan bug utama:** Menyelaraskan badge status anggaran di `100%` (`spent === limit`) agar ikut berwarna merah, mengganti pengolahan tanggal dari UTC (`toISOString`) ke waktu lokal perangkat (WIB), melakukan sanitasi HTML (`escapeHtml`) serta *event delegation* agar aman dari XSS/karakter tanda kutip, dan menambahkan pembacaan `localStorage` yang aman dari error JSON rusak.

---

## 🔒 Keamanan, Privasi & Batasan
- **Tanpa kredensial di kode:** Aplikasi berjalan penuh di sisi klien tanpa API key, password, atau token server.
- **Privasi & batasan `localStorage`:** Data tidak dikirim ke server eksternal, tetapi dapat dibaca oleh pengguna lain di perangkat/browser yang sama dan akan hilang bila data browser dibersihkan atau berganti perangkat.
- **Rencana pengembangan:** Fitur ekspor/impor *backup* data JSON dan sinkronisasi opsional berbasis akun jika ingin digunakan lintas perangkat.