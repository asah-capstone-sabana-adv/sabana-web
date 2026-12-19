# sabana-web

Aplikasi web **Sabana Adventure Jombor**: katalog publik untuk pelanggan, panel admin PWA (*mobile-first*) untuk pegawai toko, serta integrasi Bot Telegram dua arah dengan layanan Gen AI (`sabana-ai`). Terdiri dari frontend (React 19 + TypeScript + Vite + Tailwind CSS v4) dan backend REST API (Express + Joi + TiDB Cloud).

> **Tautan Langsung Panduan Penggunaan Produk (Dokumen Guideline):** [User Guide Book Sabana Adventure (PDF) →](https://drive.google.com/file/d/1gxrxH4tGitPB_UZeSvG5gUFMpfyyxoKu/view?usp=sharing)
> **Bot Telegram Interaktif:** [`@sabana_adventure_jombor_bot`](https://t.me/sabana_adventure_jombor_bot)

## PWA (Progressive Web App — Mobile-First)

Mayoritas operasional harian (cek stok, serah terima, pengembalian, dan rekap) dilakukan pegawai langsung lewat **HP**. Karena itu, frontend dirancang mendukung **PWA (Standalone Mode)** agar tampilan penuh bisa dipakai langsung dari Home Screen perangkat dengan efisien dan efektif tanpa harus bolak-balik membuka web browser:

- **Web App Manifest & Ikon**: `frontend/public/manifest.webmanifest` (`display: standalone`, `theme_color: #143d33`, `background_color: #121413`) beserta ikon PNG `192x192`, `512x512`, `maskable`, dan `apple-touch-icon` (`180x180`).
- **Service Worker Aman Operasional (`frontend/public/sw.js`)**:
  - Endpoint `/api/*` selalu **Network-Only** (tidak pernah di-cache agar stok, pesanan, dan token JWT selalu real-time).
  - Navigasi halaman memakai **Network-First** dengan fallback cache `index.html`; aset statis & foto produk memakai **Stale-While-Revalidate**.
- **Install Prompt & Indikator Offline/Update**: Tersedia di tab **Pengaturan -> Aplikasi PWA** (Android/Chrome/Edge prompt install otomatis & panduan Share -> Add to Home Screen untuk iOS Safari) serta banner status saat koneksi terputus atau ada pembaruan versi aplikasi.
- **Catatan Pengujian PWA**: Service Worker aktif pada build produksi (`npm run preview --prefix frontend` atau saat deploy HTTPS), bukan di `vite dev` agar HMR tetap lancar.

## Keputusan Desain & UX Responsif

Antarmuka Sabana Adventure dirancang dengan pendekatan **Mobile-First Unified Layout** (bukan mengikuti template admin sidebar generik) berdasarkan observasi langsung operasional pegawai toko:

1. **Tampilan Desktop Sengaja Menyerupai Mobile (`max-w-[430px]` rata tengah)**:
   - Di kasir dan lokasi penyewaan Sabana Adventure Jombor **tidak tersedia laptop maupun monitor**; seluruh operasional harian (cek stok di gudang, serah terima alat, pencatatan pesanan, dan balas chat WhatsApp) dilakukan sepenuhnya melalui ponsel pegawai.
   - Oleh karena itu, seluruh aplikasi dirancang **100% mobile-first** tanpa memecah ke template dashboard sidebar desktop yang tidak relevan dengan kondisi toko. Saat dibuka di browser komputer (mis. untuk demonstrasi, evaluasi, atau pemantauan dari luar toko), konten tetap tampil identik dan terpusat rapi pada kolom `max-w-[430px]` di atas latar penuh (*full-bleed*).
2. **Navigasi *Thumb-Zone* & *Bottom Sheet***:
   - Navigasi utama diletakkan di **Floating Bottom Nav** (4 tab: `Beranda`, `Pesanan`, `Stok`, `Pengaturan`) bersama tombol aksi cepat **Tambah Pesanan (AI / Walk-in)** agar mudah dijangkau satu ibu jari.
   - **Filter Pesanan** (`Rentang Waktu` & `Sumber Pesanan`) dan **Panduan Pegawai** menggunakan *Bottom Sheet* supaya daftar pesanan tidak terdorong ke bawah, dilengkapi pagination **Load More** (10 pesanan per tahap) untuk mengantisipasi lonjakan pesanan.
3. **Tema Sabana Clean (`Terang | Gelap`) Kontras Tinggi**:
   - Menyediakan sakelar langsung **Terang | Gelap** di menu **Pengaturan** (dengan tema gelap sebagai default) agar tetap nyaman dan terbaca jelas saat operasional malam hari maupun siang hari, lengkap dengan dukungan `env(safe-area-inset-*)` untuk PWA iOS.
4. **Fokus Visualisasi DS Sesuai Ruang Lingkup**:
   - Halaman **Overview** menampilkan ringkasan stok real-time dan kartu accordion **`PREDIKSI 4 MINGGU`** (DS), sementara tab **Insight Bisnis** menyajikan data murni dari tim Data Science (grafik 4 minggu, rekap historis, rekomendasi) dengan label **`Data Sintetis · Prediksi`** serta daftar keterbatasan data.
   - Tab **Insight Bisnis** dibuka oleh **Dasbor Pemantauan** (`DsMonitoringDashboard`): jumlah pesanan, pendapatan, alat terlaris, persentase stok sedang disewa, tren pendapatan vs pengeluaran, dan rekap keuangan dengan filter tanggal dan kategori. Angka dihitung langsung dari basis data lewat `GET /api/v1/dashboard/summary` dan dimuat ulang tiap menit. Definisi angka: `sabana-data/docs/integrasi_dasbor.md`.
   - Tombol **PDF** di dasbor mengunduh **Laporan Keuangan Sewa** (rekap pendapatan dan pengeluaran) untuk filter yang sedang aktif: ringkasan, grafik, rincian per periode, pendapatan per kategori, pengeluaran per jenis dan per kategori, serta daftar transaksi pengeluaran. Dibuat di backend dengan `pdfkit` lewat `GET /api/v1/dashboard/financial-report.pdf` (parameter sama dengan `/dashboard/summary`).

## Struktur

```text
sabana-web/
├─ .github/workflows/                 # GitHub Actions CI & auto-verify PR
│  ├─ frontend-ci.yml                 # Lint (tsc), 150 unit/contract tests, & vite build
│  └─ backend-ci.yml                  # Syntax check, 71 unit tests, & verifikasi load Express app
├─ backend/                           # Express API + Joi validation + TiDB Cloud (MySQL)
│  ├─ database/                       # Skema database (schema.sql) & data awal lokal (seed.sql)
│  ├─ ds-outputs/                     # Salinan keluaran analitik & ramalan dari tim Data Science
│  ├─ src/
│  │  ├─ config/                      # Koneksi pool database (TiDB SSL), CORS whitelist, & env loader
│  │  ├─ controllers/                 # Handler HTTP (auth, items, orders, chat, assistant, dashboard, telegram, dll.)
│  │  ├─ middlewares/                 # JWT auth, API key, rate limiter bertingkat, Joi validator, & error handler
│  │  ├─ routes/                      # 15 modul route REST API (/api/v1/* termasuk integrasi Telegram)
│  │  ├─ services/                    # Business logic, transaksi stok/pesanan, proxy AI, & layanan Bot Telegram
│  │  ├─ utils/                       # Helper response envelope, TTL cache, generator PDF, & AppError
│  │  ├─ validations/                 # Skema validasi Joi per endpoint
│  │  ├─ app.js                       # Konfigurasi Express app, Helmet, CORS, rate limit, & routing
│  │  └─ server.js                    # Entrypoint HTTP server
│  ├─ tests/                          # 10 modul unit test backend (71 kasus uji via node:test)
│  ├─ Dockerfile                      # Container image backend Express
│  ├─ package.json                    # Dependensi & script backend
│  └─ .env.example                    # Template variabel lingkungan backend
├─ frontend/                          # React + TypeScript + Vite + Tailwind CSS v4 + PWA
│  ├─ public/                         # Aset statis, PWA manifest, service worker, & foto produk
│  │  ├─ assets/products/             # 48 foto produk katalog studio (.jpg)
│  │  ├─ icons/                       # Ikon PWA (192x192, 512x512, maskable, apple-touch-icon)
│  │  ├─ manifest.webmanifest         # Konfigurasi PWA standalone mode
│  │  ├─ sw.js                        # Service Worker (Network-Only /api/*, SWR aset statis)
│  │  ├─ theme-init.js                # Skrip anti-flash tema gelap/terang/sistem
│  │  ├─ sabana-logo.svg              # Logo resmi Sabana Adventure
│  │  └─ favicon-sabana.svg           # Favicon aplikasi
│  ├─ src/
│  │  ├─ api/                         # HTTP client Axios, DTO contracts, mappers, & contract smoke tests
│  │  ├─ components/
│  │  │  ├─ assistant/                # Panel Sabana Asisten AI & kartu data operasional
│  │  │  ├─ catalog/                  # Katalog publik pelanggan (CustomerCatalogPage & Modal)
│  │  │  ├─ common/                   # Komponen bersama (Button, Input, Toast, CollateralHandoverModal)
│  │  │  ├─ dashboard/                # Modul admin (InventoryGrid, DetailDrawer, OrderManagement, Charts, DS)
│  │  │  ├─ mobile/                   # Tampilan PWA Mobile-First (MobileAppView & MobileQuickOrderSheet)
│  │  │  ├─ ui/                       # Primitif shadcn/ui (Button, Card, Chart, Dialog, Sheet, Table, dll.)
│  │  │  ├─ ForgotPasswordModal.tsx   # Modal panduan lupa kata sandi
│  │  │  ├─ LoginForm.tsx             # Halaman masuk pegawai + akses katalog publik
│  │  │  ├─ PwaInstallPromptSheet.tsx # Panduan & prompt instalasi PWA di perangkat ponsel
│  │  │  ├─ SplashIntro.tsx           # Animasi pembuka aplikasi
│  │  │  ├─ SupportModal.tsx          # Modal bantuan & kontak operasional
│  │  │  └─ SabanaLogo.tsx            # Komponen logo brand
│  │  ├─ data/                        # Metadata presentasi katalog (deskripsi, spesifikasi, foto)
│  │  ├─ lib/                         # Utility helper shadcn/ui (cn)
│  │  ├─ mocks/                       # Mock data & parser chat lokal (mode dev / fallback AI)
│  │  ├─ types/                       # Definisi tipe TypeScript domain (auth, chat, inventory, order)
│  │  ├─ utils/                       # Logika bisnis, validasi order, label kontrak, tema, swipe, & PWA
│  │  ├─ App.tsx                      # Root router & state auth/session
│  │  ├─ index.css                    # Design tokens Tailwind v4, palet dark/light, & glassmorphism
│  │  └─ main.tsx                     # Entrypoint React & registrasi Service Worker
│  ├─ vercel.json                     # Header keamanan CSP/OWASP, SPA rewrite, & cache rules PWA
│  ├─ vite.config.ts                  # Konfigurasi Vite, manual chunks, & proxy /api
│  ├─ package.json                    # Dependensi & script lint/test/build frontend
│  └─ .env.example                    # Template VITE_API_URL & VITE_USE_MOCK
├─ .env.example                       # Template variabel lingkungan root (Docker Compose)
├─ docker-compose.yml                 # Orkestrasi container backend & layanan AI
└─ README.md                          # Dokumentasi utama repositori
```

## Petunjuk Setup Environment & Cara Menjalankan

### Prasyarat

- **Node.js** versi `20+` (disarankan `v22`, sesuai workflow GitHub Actions) dan **npm**.
- **MySQL 8+ / TiDB Cloud** (untuk backend).
- *(Opsional)* **Docker & Docker Compose** jika ingin menjalankan container lokal.

### 1. Inisialisasi Database (Lokal)

Buat database baru (mis. `sabana_db`), lalu impor skema dan data awal dari folder `backend/database/`:

```bash
mysql -u root -p sabana_db < backend/database/schema.sql
mysql -u root -p sabana_db < backend/database/seed.sql
```

*(Catatan: `seed.sql` hanya untuk inisialisasi pengembangan lokal; di lingkungan produksi gunakan kredensial unik dan kuat.)*

### 2. Menjalankan Tanpa Docker

**Backend:**

```bash
cd backend
cp .env.example .env
# Isi nilai DATABASE_URL (atau DB_HOST..DB_NAME), JWT_SECRET, AI_SERVICE_URL, dan AI_API_KEY di backend/.env
npm install
npm run dev
```

Backend berjalan di `http://localhost:8000` (verifikasi koneksi di `GET http://localhost:8000/api/v1/health`).

**Frontend:**

```bash
cd frontend
cp .env.example .env
# Set VITE_USE_MOCK=false agar terhubung ke backend lokal, atau true untuk mode mock mandiri
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`. Request `/api` diteruskan ke backend `http://localhost:8000` melalui proxy Vite.

### 3. Menjalankan Dengan Docker

Menjalankan layanan `backend` dan `ai-service` lewat `docker-compose.yml` di root repositori (atau melalui repo integrasi `sabana-docs/integration`):

```bash
cp .env.example .env
docker compose up --build
```

## Tautan Repositori & Model ML / AI Terkait

Repositori `sabana-web` adalah aplikasi web Full-Stack yang terintegrasi dengan model Gen AI dan Data Science dari repositori tim berikut:

| Komponen / Model | Repositori & Layanan | Cara Memuat / Integrasi di `sabana-web` |
| --- | --- | --- |
| **Model Gen AI (Ekstraksi Chat & Asisten Pegawai)** | [`asah-capstone-sabana-adv/sabana-ai`](https://github.com/asah-capstone-sabana-adv/sabana-ai) · Live: `https://sabana-ai.onrender.com` | Backend memanggil REST API `POST /v1/extract-order` dan `POST /v1/assistant/ask` melalui variabel `AI_SERVICE_URL` & `AI_API_KEY` ([`chat.service.js`](backend/src/services/chat.service.js), [`assistant.service.js`](backend/src/services/assistant.service.js), [`telegram.service.js`](backend/src/services/telegram.service.js)). |
| **Model ML Peramalan (Huber Regression 4 Pekan) & Dataset** | [`asah-capstone-sabana-adv/sabana-data`](https://github.com/asah-capstone-sabana-adv/sabana-data) | Keluaran model (`forecast.json` / `model_forecast.json` & analisis bisnis) dimuat backend melalui folder `backend/ds-outputs/` (atau `DS_OUTPUTS_DIR`) serta tabel `forecast_mingguan` di TiDB Cloud melalui `GET /api/v1/insights/business-insight`. |
| **Kontrak API (OpenAPI)** | [`asah-capstone-sabana-adv/sabana-docs`](https://github.com/asah-capstone-sabana-adv/sabana-docs) | Acuan kontrak `openapi.app.yaml` dan `openapi.ai-service.yaml` untuk seluruh integrasi lintas Learning Path. |

## Konfigurasi

### Backend `backend/.env`

| Variabel | Fungsi |
| --- | --- |
| `PORT` / `NODE_ENV` | Port server (default `8000`) dan mode lingkungan (`development` / `production`) |
| `DATABASE_URL` | Alamat koneksi database (TiDB Cloud / MySQL); opsional jika memakai `DB_HOST`–`DB_NAME` terpisah |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_SSL` | Konfigurasi koneksi database terpisah (`DB_SSL=true` untuk TLS TiDB Cloud) |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Kunci rahasia JWT (**wajib minimal 32 karakter** di `production`) & masa berlaku token |
| `CORS_ORIGINS` | Daftar domain frontend yang diizinkan (dipisah koma) |
| `AI_SERVICE_URL`, `AI_API_KEY` | Alamat layanan Gen AI (`sabana-ai`) dan kunci rahasia backend → AI |
| `EXPORT_API_KEY` | Kunci API internal untuk ekspor data & integrasi lintas layanan |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | Token Bot Telegram & ID grup/chat tujuan notifikasi operasional |
| `TELEGRAM_CRON_SECRET`, `TELEGRAM_WEBHOOK_SECRET`, `TELEGRAM_ALLOWED_CHAT_IDS` | Secret cron briefing harian, verifikasi header webhook Telegram, dan whitelist chat ID (opsional) |

Catatan: `LLM_API_KEY` hanya disimpan di layanan AI (`sabana-ai`), tidak pernah disimpan di backend maupun frontend.

### Frontend `frontend/.env`

| Variabel | Fungsi |
| --- | --- |
| `VITE_API_URL` | Base URL API (default `/api/v1`) |
| `VITE_USE_MOCK` | `true` memakai mock lokal; `false` memanggil backend |

Jangan pernah commit file `.env`.

## Port

- Frontend: `5173`
- Backend: `8000`
- Layanan AI (`sabana-ai`): `8001` (hanya dipanggil melalui backend)

## Endpoint

- Kontrak lengkap: `sabana-docs/contracts/openapi.app.yaml` dan `openapi.ai-service.yaml`.
- Pemeriksaan kesehatan server (ringan / keep-alive): `GET /health`.
- Pemeriksaan kesehatan API + koneksi database TiDB: `GET /api/v1/health`.
- Integrasi Bot Telegram:
  - `GET /api/v1/integrations/telegram/status` (status konfigurasi bot & webhook secret)
  - `POST /api/v1/integrations/telegram/daily-briefing` (kirim ringkasan operasional harian)
  - `POST /api/v1/integrations/telegram/webhook` (penerima pesan interaktif Telegram → `sabana-ai`)
  - `POST /api/v1/integrations/telegram/webhook/setup` (pendaftaran URL webhook HTTPS ke Telegram)

## Deploy (Vercel — Frontend)

Frontend di-deploy ke Vercel dari folder `frontend/` (`https://sabana-adventure.vercel.app`) dan terhubung ke backend Express di Render (`https://sabana-backend-6g1z.onrender.com/api/v1`) dengan `VITE_USE_MOCK=false`.

Backend Express + TiDB Cloud (MySQL) berjalan terpisah di Render (`backend/`).

## Panduan Penggunaan Produk

> Tautan langsung ke bagian ini: [`#panduan-penggunaan-produk`](#panduan-penggunaan-produk) · **Versi PDF (20 Halaman):** [User Guide Book Sabana Adventure.pdf](https://drive.google.com/file/d/1gxrxH4tGitPB_UZeSvG5gUFMpfyyxoKu/view?usp=sharing)

Panduan ini membantu pegawai toko dan pelanggan menjalankan fitur utama **Sabana Adventure** mulai dari membuka aplikasi hingga memperoleh hasil, beserta arti status dan pesan sistem yang perlu dipahami.

### 1. Membuka Aplikasi & Memasang PWA

- **Panel Pegawai (Admin Dashboard)**: Buka [`https://sabana-adventure.vercel.app`](https://sabana-adventure.vercel.app) (atau `http://localhost:5173` saat dijalankan lokal).
- **Katalog Pelanggan (Publik)**: Buka [`https://sabana-adventure.vercel.app/katalog`](https://sabana-adventure.vercel.app/katalog) (atau klik tombol **Lihat Katalog** pada halaman sambutan/login).
- **Memasang sebagai PWA (Opsional untuk HP Pegawai)**:
  - **Android (Chrome/Edge)**: Setelah masuk, buka tab **Pengaturan -> Aplikasi PWA** lalu tekan **Pasang Aplikasi**, atau pilih *Add to Home screen* dari menu browser.
  - **iOS (Safari)**: Tekan ikon **Share** di Safari lalu pilih **Add to Home Screen**.
  - **Hasil**: Aplikasi berjalan dalam mode *standalone* (layar penuh tanpa bilah alamat browser).

### 2. Masuk Pegawai (Login)

1. Buka aplikasi lalu lewati layar sambutan (*Welcome*) dengan menekan **Masuk ke Dashboard**.
2. Masukkan **Username / Email** dan **Kata Sandi** pegawai terdaftar. Centang **Ingat Saya** jika ingin sesi tetap tersimpan di perangkat.
3. Tekan tombol **Masuk**.
4. **Hasil & Arti Pesan**:
   - **Berhasil**: Aplikasi langsung membuka **Beranda Operasional**.
   - **Pesan validasi / kredensial salah**: Periksa kembali username/email dan kata sandi (pastikan tidak ada spasi berlebih).
   - **Banner *"Server sedang bangun"* / proses masuk agak lama**: Backend di Render sedang mengalami *cold-start*; tunggu beberapa detik hingga respons diterima lalu coba kembali jika perlu.

### 3. Beranda Operasional, Insight Bisnis, & Ekspor Laporan

1. Pada tab **Beranda**, pegawai dapat langsung melihat ringkasan operasional hari ini, pintasan **Master Stok**, **Insight Bisnis**, dan **Rekap Harian**.
2. Buka **Insight Bisnis** untuk melihat jumlah pesanan, total pendapatan, alat terlaris, persentase stok sedang disewa, serta grafik tren pendapatan vs pengeluaran sesuai filter tanggal yang dipilih.
3. Tekan tombol **PDF** atau **Excel** pada bagian laporan untuk mengunduh rekap keuangan sewa sesuai filter aktif.
4. **Hasil**: File **Laporan Keuangan Sewa (.pdf / .xlsx)** terunduh ke perangkat dengan rincian transaksi, ringkasan pendapatan, dan pengeluaran pada periode terpilih.

### 4. Tambah Pesanan (Ekstraksi Chat AI & Kasir Walk-in)

Tekan tombol **+** (**Tambah Pesanan**) pada navigasi bawah untuk mencatat pesanan baru:

- **Mode Ekstraksi Chat AI (dari WhatsApp)**:
  1. Salin pesan chat pelanggan lalu tempel ke kolom teks, atau pilih salah satu contoh format.
  2. Tekan **Ekstrak Pesan** untuk membaca nama pelanggan, tanggal ambil, dan daftar barang secara otomatis.
  3. Periksa draf hasil ekstraksi (item yang meragukan akan ditandai agar pegawai memverifikasi kecocokan alat), lalu lengkapi **Tanggal Kembali**, **Asal Wilayah** (`Jogja` / `Luar Jogja`), dan **Metode Pembayaran** (`Tunai` / `Transfer` / `QRIS`).
  4. Tekan **Simpan Pesanan**.
- **Mode Walk-in Manual (Pelanggan Datang Langsung)**:
  1. Isi data pelanggan (nama, nomor kontak/asal wilayah).
  2. Pilih peralatan yang disewa beserta jumlah unitnya.
  3. Periksa estimasi total biaya sewa lalu konfirmasi simpan.
- **Hasil**: Pesanan baru tersimpan ke database dengan **kode resi unik**, muncul notifikasi sukses, dan berstatus awal **`Diajukan`**.

### 5. Manajemen Pesanan, Serah Terima Jaminan, & Pengembalian

Buka tab **Pesanan** untuk memantau seluruh transaksi sewa:

1. **Menyaring Pesanan**: Gunakan filter status (`Diajukan`, `Disiapkan`, `Diambil`, `Dikembalikan`, `Batal`), rentang waktu, atau sumber pesanan (`Offline Walk-in`, `Chat AI`, `Katalog Online`).
2. **Menyiapkan Pesanan (`Diajukan` → `Disiapkan`)**: Ubah status menjadi `Disiapkan` saat peralatan sedang dikemas untuk pelanggan.
3. **Serah Terima Alat (`Disiapkan` → `Diambil`)**:
   - Saat pelanggan mengambil barang, klik tombol serah terima.
   - Pilih **jenis jaminan identitas fisik** yang ditinggalkan (`KTP`, `SIM`, `KTM`, atau `Kartu Pelajar`) lalu konfirmasi. *(Sistem hanya mencatat jenis kartu identitas tanpa meminta atau menyimpan nomor NIK/SIM maupun foto dokumen.)*
   - **Arti Pesan Error**: Jika muncul *"Pilih jenis jaminan fisik yang diterima sebelum melanjutkan"*, pilih salah satu jenis jaminan terlebih dahulu sebelum menyimpan.
4. **Pengembalian & Inspeksi Kondisi (`Diambil` → `Dikembalikan`)**:
   - Klik tombol pengembalian pada pesanan berstatus `Diambil`.
   - Masukkan rincian jumlah unit per kondisi untuk setiap alat: **Baik**, **Kotor**, dan **Rusak**.
   - **Arti Pesan Validasi**: Jika muncul *"Total rincian kondisi (Baik + Kotor + Rusak) harus sama dengan jumlah unit yang disewa"*, sesuaikan angka rincian agar jumlah ketiganya tepat sama dengan total unit yang dipinjam.
   - **Hasil**: Status berubah menjadi `Dikembalikan`, unit **Baik** kembali ke stok `Ready`, sedangkan unit **Kotor** dan **Rusak** otomatis masuk antrean perawatan stok.
5. **Pembatalan (`Batal`)**: Hanya dapat dilakukan sebelum barang berstatus `Diambil`.

### 6. Manajemen Stok & Kondisi Alat

1. Buka tab **Stok** untuk melihat seluruh daftar peralatan sewa beserta jumlah unit per kondisi.
2. Gunakan kolom pencarian atau filter kondisi (`Ready`, `Kotor`, `Dicuci`, `Rusak`, `Diperbaiki`, `Afkir`) untuk mengecek ketersediaan alat.
3. Gunakan aksi kondisi untuk memperbarui siklus perawatan (mis. `Kotor` → `Dicuci` → `Ready`, `Rusak` → `Diperbaiki` → `Ready`, atau menandai unit tidak layak pakai sebagai `Afkir`), atau tekan **Tambah Alat** untuk menambah inventaris baru.
4. **Hasil**: Ketersediaan stok di panel pegawai dan katalog pelanggan langsung terbarui secara real-time.

### 7. Sabana Asisten AI, Bot Telegram Interaktif, & Pengaturan

- **Sabana Asisten AI (Web)**: Tekan ikon **Sabana AI** untuk menanyakan ringkasan operasional cepat (mis. *"Briefing pagi"*, *"Stok carrier 60L dan hammock hari ini berapa?"*, *"Rekap jadwal ambil & telat hari ini"*). Sistem menampilkan jawaban berbasis data operasional toko secara langsung (*read-only*).
- **Bot Telegram Interaktif ([`@sabana_adventure_jombor_bot`](https://t.me/sabana_adventure_jombor_bot))**:
  - **Notifikasi & Briefing Otomatis**: Mengirim notifikasi instan ke grup pegawai saat ada pesanan baru dari `/katalog`, serta ringkasan operasional harian (perlu disiapkan, diambil, terlambat, dan stok menipis).
  - **Tanya Asisten AI & Ekstraksi Chat Langsung**: Kirim `/start` untuk panduan, ketik pertanyaan bebas atau `/tanya <pertanyaan>` untuk bertanya langsung ke Sabana AI, ketik `/ekstrak <teks chat pesanan>` (min. 10 karakter) untuk mengekstrak draf pesanan via AI, atau `/briefing` untuk melihat rekap hari ini.
- **Pengaturan**: Buka tab **Pengaturan** untuk mengganti tampilan **Terang | Gelap**, memperbarui nama profil, memeriksa status pemasangan PWA, atau keluar dari akun (**Logout**).

### 8. Katalog Pelanggan & Cek Resi (`/katalog`)

1. Pelanggan membuka `/katalog` tanpa perlu login.
2. Pelanggan memilih alat yang diinginkan, mengatur tanggal ambil & kembali untuk melihat simulasi estimasi biaya sewa, lalu mengisi data pemesan dan mengirim pengajuan sewa (tanpa DP).
3. **Hasil**: Pelanggan menerima **kode resi pesanan** dengan status awal `Diajukan` yang dapat dipantau sewaktu-waktu melalui fitur **Cek Resi** di halaman katalog.

### 9. Arti Status & Pesan Sistem yang Perlu Dipahami

| Kategori | Status / Pesan | Arti & Tindakan yang Disarankan |
| --- | --- | --- |
| **Status Pesanan** | `Diajukan` | Pesanan baru masuk (dari Katalog Online, Chat AI, atau Walk-in) dan menunggu disiapkan pegawai. |
| **Status Pesanan** | `Disiapkan` | Peralatan sedang disiapkan/dikemas di toko dan siap diambil pelanggan. |
| **Status Pesanan** | `Diambil` | Peralatan telah diserahkan ke pelanggan bersama catatan jenis jaminan identitas fisik. |
| **Status Pesanan** | `Dikembalikan` | Peralatan sudah dikembalikan dan selesai diinspeksi kondisinya (`Baik`, `Kotor`, `Rusak`). |
| **Status Pesanan** | `Batal` | Pesanan dibatalkan sebelum barang `Diambil`; stok kembali tersedia. |
| **Kondisi Stok** | `Ready` | Unit bersih, layak pakai, dan siap disewakan. |
| **Kondisi Stok** | `Kotor` / `Dicuci` | Unit baru kembali dalam keadaan kotor atau sedang dalam proses pencucian sebelum kembali `Ready`. |
| **Kondisi Stok** | `Rusak` / `Diperbaiki` | Unit mengalami kerusakan atau sedang dalam perbaikan dan belum dapat disewakan. |
| **Kondisi Stok** | `Afkir` | Unit dinyatakan rusak permanen/tidak layak pakai dan dikeluarkan dari total stok aktif. |
| **Notifikasi Sistem** | *Mode Offline / Tidak ada koneksi* | Perangkat terputus dari internet; data `/api/*` tidak dapat dimuat/disimpan sampai koneksi pulih. |
| **Notifikasi Sistem** | *Pembaruan Aplikasi Tersedia* | Versi baru aplikasi siap dipakai; tekan tombol muat ulang agar tampilan dan fitur terbaru aktif. |

## Pengujian

Frontend (**150 unit & contract test**, TypeScript 0 error):

```bash
cd frontend
npm run lint
npm test
npm run build
```

Backend (**71 unit test** melalui `node:test`):

```bash
cd backend
npm test
```

## Pemilik

- Frontend: Ahmad Na'im
- Backend: Fariz Husain Albar
