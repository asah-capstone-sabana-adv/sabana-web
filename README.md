# sabana-web

Aplikasi web Sabana Adventure: katalog untuk pelanggan dan panel admin untuk pegawai. Terdiri dari frontend (React + Vite + Tailwind CSS) dan backend API (Express + Joi).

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

1. **Tampilan Desktop Sengaja Menyerupai Mobile (`max-w-[560px]` rata tengah)**:
   - Di kasir dan lokasi penyewaan Sabana Adventure Jombor **tidak tersedia laptop maupun monitor**; seluruh operasional harian (cek stok di gudang, serah terima alat, pencatatan pesanan, dan balas chat WhatsApp) dilakukan sepenuhnya melalui ponsel pegawai.
   - Oleh karena itu, seluruh aplikasi dirancang **100% mobile-first** tanpa memecah ke template dashboard sidebar desktop yang tidak relevan dengan kondisi toko. Saat dibuka di browser komputer (mis. untuk demonstrasi, evaluasi, atau pemantauan dari luar toko), konten tetap tampil identik dan terpusat rapi pada kolom `max-w-[560px]` di atas latar penuh (*full-bleed*).
2. **Navigasi *Thumb-Zone* & *Bottom Sheet***:
   - Navigasi utama diletakkan di **Floating Bottom Nav** (4 tab: `Beranda`, `Pesanan`, `Stok`, `Pengaturan`) bersama tombol aksi cepat **Tambah Pesanan (AI / Walk-in)** agar mudah dijangkau satu ibu jari.
   - **Filter Pesanan** (`Rentang Waktu` & `Sumber Pesanan`) dan **Panduan Pegawai** menggunakan *Bottom Sheet* supaya daftar pesanan tidak terdorong ke bawah, dilengkapi pagination **Load More** (10 pesanan per tahap) untuk mengantisipasi lonjakan pesanan.
3. **Tema Terang & Gelap Kontras Tinggi (`cardy-light` & `cardy-dark`)**:
   - Menyediakan toggle **Tema Gelap** di menu Pengaturan dengan palet *obsidian frosted glass* agar tetap nyaman dan terbaca jelas saat operasional malam hari maupun siang hari, lengkap dengan dukungan `env(safe-area-inset-*)` untuk PWA iOS.
4. **Fokus Visualisasi DS Sesuai Ruang Lingkup**:
   - Halaman **Overview** menampilkan ringkasan stok real-time dan kartu accordion **`PREDIKSI 4 MINGGU`** (DS), sementara tab **Insight Bisnis** menyajikan data murni dari tim Data Science (grafik 4 minggu, rekap historis, rekomendasi) dengan label **`Data Sintetis · Prediksi`** serta daftar keterbatasan data.
   - Tab **Insight Bisnis** dibuka oleh **Dasbor Pemantauan** (`DsMonitoringDashboard`): jumlah pesanan, pendapatan, alat terlaris, persentase stok sedang disewa, tren pendapatan vs pengeluaran, dan rekap keuangan dengan filter tanggal dan kategori. Angka dihitung langsung dari basis data lewat `GET /api/v1/dashboard/summary` dan dimuat ulang tiap menit. Definisi angka: `sabana-data/docs/integrasi_dasbor.md`.
   - Tombol **PDF** di dasbor mengunduh **Laporan Keuangan Sewa** (rekap pendapatan dan pengeluaran) untuk filter yang sedang aktif: ringkasan, grafik, rincian per periode, pendapatan per kategori, pengeluaran per jenis dan per kategori, serta daftar transaksi pengeluaran. Dibuat di backend dengan `pdfkit` lewat `GET /api/v1/dashboard/financial-report.pdf` (parameter sama dengan `/dashboard/summary`).

## Struktur

```text
sabana-web/
├─ .github/workflows/                 # GitHub Actions CI & auto-verify PR
│  ├─ frontend-ci.yml                 # Lint (tsc), unit/contract tests, & vite build
│  └─ backend-ci.yml                  # Verifikasi modul Express backend
├─ backend/                           # Express API + Joi validation + TiDB Cloud (MySQL)
│  ├─ src/
│  │  ├─ config/                      # Koneksi pool database (TiDB SSL) & env loader
│  │  ├─ controllers/                 # Handler HTTP (auth, items, orders, chat, insight, public, dll.)
│  │  ├─ middlewares/                 # JWT auth, API key, Joi validator, & global error handler
│  │  ├─ routes/                      # 11 modul route REST API (/api/v1/*)
│  │  ├─ services/                    # Business logic, transaksi stok/pesanan, & proxy AI
│  │  ├─ utils/                       # Helper response envelope & AppError
│  │  ├─ validations/                 # Skema validasi Joi per endpoint
│  │  ├─ app.js                       # Konfigurasi Express app, CORS, & routing
│  │  └─ server.js                    # Entrypoint HTTP server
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
│  │  │  ├─ catalog/                  # Katalog publik pelanggan (CustomerCatalogPage & Modal)
│  │  │  ├─ common/                   # Komponen bersama (Button, Input, Toast, CollateralHandoverModal)
│  │  │  ├─ dashboard/                # Modul admin desktop (InventoryGrid, DetailDrawer, OrderManagement, Charts)
│  │  │  ├─ mobile/                   # Tampilan PWA Mobile-First (MobileAppView & MobileQuickOrderSheet)
│  │  │  ├─ ui/                       # Primitif shadcn/ui (Button, Card, Chart, Dialog, Sheet, Table, dll.)
│  │  │  ├─ LoginForm.tsx             # Halaman masuk pegawai + akses katalog publik
│  │  │  ├─ SplashIntro.tsx           # Animasi pembuka aplikasi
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
├─ PROGRESS.md                        # Laporan progres lintas Learning Path (FS, DS, AI)
└─ README.md                          # Dokumentasi utama repositori
```

## Cara menjalankan

### Tanpa Docker

Frontend:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend berjalan di `http://localhost:5173`. Request `/api` diteruskan ke backend
`http://localhost:8000` melalui proxy Vite.

Backend (diisi tim back-end):

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Backend berjalan di `http://localhost:8000`.

### Dengan Docker

Seluruh sistem dijalankan dari repo `sabana-docs/integration`:

```bash
cd sabana-docs/integration
cp .env.example .env
docker compose up
```

Dockerfile per layanan tersedia di `frontend/` dan `backend/` (menyusul PR `fs-02-ci-docker`).

## Konfigurasi

### Root / backend `.env`

| Variabel | Fungsi |
| --- | --- |
| DATABASE_URL | Alamat koneksi database (TiDB Cloud) |
| DB_SSL | `true` untuk koneksi TLS ke TiDB Cloud |
| AI_SERVICE_URL | Alamat layanan AI |
| AI_API_KEY | Kunci rahasia backend ke layanan AI |

Catatan: `LLM_API_KEY` hanya disimpan di layanan AI, bukan di backend atau frontend.

### Frontend `frontend/.env`

| Variabel | Fungsi |
| --- | --- |
| VITE_API_URL | Base URL API (default `/api/v1`) |
| VITE_USE_MOCK | `true` memakai mock lokal; `false` memanggil backend |

Jangan pernah commit file `.env`.

## Port

- Frontend: 5173
- Backend: 8000
- Layanan AI: 8001 (hanya dipanggil backend)

## Endpoint

Kontrak lengkap ada di `sabana-docs/contracts/openapi.app.yaml`.
Pemeriksaan kesehatan backend: `GET /health`.

## Deploy (Vercel — Frontend)

Frontend di-deploy ke Vercel dari folder `frontend/` (`https://sabana-adventure.vercel.app`) dan terhubung ke backend Express di Render (`https://sabana-backend-6g1z.onrender.com/api/v1`) dengan `VITE_USE_MOCK=false`.

Backend Express + TiDB Cloud (MySQL) berjalan terpisah di Render (`backend/`).

## Panduan Penggunaan Singkat

1. **Login Pegawai (`/`)**: Masuk menggunakan akun pegawai terdaftar. Jika sesi aktif tersimpan, aplikasi langsung membuka Admin Dashboard (Desktop & Mobile PWA).
2. **Tambah Pesanan (Walk-in & Ekstraksi Chat AI)**:
   - **Ekstraksi Chat AI**: Tempel teks pesan WhatsApp pelanggan, tinjau draf otomatis yang dihasilkan (item yang meragukan ditandai), lengkapi tanggal kembali/asal wilayah/metode bayar, lalu simpan sebagai pesanan berstatus `Diajukan` / `Booking`. Jika layanan AI tidak tersedia, form manual tetap dapat langsung diisi.
   - **Kasir Walk-in**: Isi data pelanggan (Langkah 1), pilih peralatan sewa (Langkah 2), lalu tinjau estimasi biaya & konfirmasi pesanan (Langkah 3).
3. **Manajemen Pesanan & Status**: Saring pesanan berdasarkan status (`Diajukan`, `Disiapkan`, `Diambil`, `Dikembalikan`, `Batal`), catat jenis jaminan fisik (`KTP`/`SIM`/`KTM`/`BPJS`/`NPWP`) saat pengambilan tanpa menyimpan foto identitas, dan catat kondisi barang saat pengembalian.
4. **Manajemen Stok, Rekap Harian, & Overview**: Kelola daftar alat dan status kondisi (`Ready`, `Dicuci`, `Diperbaiki`, `Rusak`), pantau antrean **Rekap Harian** per tanggal, serta lihat ringkasan aset dan **Business Insight** di **Overview**.
5. **Katalog Pelanggan (`/katalog`)**: Pelanggan dapat melihat daftar alat, mengatur jadwal sewa untuk estimasi biaya, mengajukan pesanan tanpa DP, dan melacak status lewat fitur **Cek Resi**.

## Pengujian

Frontend:

```bash
cd frontend
npm run lint
npm test
npm run build
```

Backend:

```bash
cd backend
npm test
```

## Pemilik

- Frontend: Ahmad Na'im
- Backend: Fariz Husain Albar
