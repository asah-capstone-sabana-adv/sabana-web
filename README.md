# sabana-web

Aplikasi web Sabana Adventure: katalog untuk pelanggan dan panel admin untuk pegawai. Terdiri dari frontend (React + Vite + Tailwind CSS) dan backend API (Express + Joi).

## Struktur

```text
sabana-web/
├─ frontend/   # React + Vite + Tailwind CSS
├─ backend/    # Express API (ditambahkan tim back-end)
├─ README.md
└─ .env.example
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

## PWA (Progressive Web App — Mobile-First)

Mayoritas operasional harian (cek stok, serah terima, pengembalian, dan rekap) dilakukan pegawai langsung lewat **HP**. Karena itu, frontend dirancang mendukung **PWA (Standalone Mode)** agar tampilan penuh bisa dipakai langsung dari Home Screen perangkat dengan efisien dan efektif tanpa harus bolak-balik membuka web browser:

- **Web App Manifest & Ikon**: `frontend/public/manifest.webmanifest` (`display: standalone`, `theme_color: #143d33`, `background_color: #121413`) beserta ikon PNG `192x192`, `512x512`, `maskable`, dan `apple-touch-icon` (`180x180`).
- **Service Worker Aman Operasional (`frontend/public/sw.js`)**:
  - Endpoint `/api/*` selalu **Network-Only** (tidak pernah di-cache agar stok, pesanan, dan token JWT selalu real-time).
  - Navigasi halaman memakai **Network-First** dengan fallback cache `index.html`; aset statis & foto produk memakai **Stale-While-Revalidate**.
- **Install Prompt & Indikator Offline/Update**: Tersedia di tab **Profil -> Aplikasi PWA** (Android/Chrome/Edge prompt install otomatis & panduan Share -> Add to Home Screen untuk iOS Safari) serta banner status saat koneksi terputus atau ada pembaruan versi aplikasi.
- **Catatan Pengujian PWA**: Service Worker aktif pada build produksi (`npm run preview --prefix frontend` atau saat deploy HTTPS), bukan di `vite dev` agar HMR tetap lancar.


Rencana Implementasi PWA (Progressive Web App) — Sabana Adventure

Dokumen ini merancang penerapan PWA untuk frontend/ (React 19 + Vite 8 + Tailwind v4) agar aplikasi Web Mobile & Desktop Sabana Adventure bisa di-install ke Home Screen (Android/iOS/Desktop), memuat aset statis secara cepat, dan tetap aman terhadap endpoint API autentikasi & transaksi stok.

1. Tujuan & Batasan Teknis
Installable App: Muncul prompt Install App / Add to Home Screen di Chrome/Edge/Android dan dukungan penuh Standalone Mode di iOS Safari (apple-mobile-web-app-capable).
Keamanan Data Operasional:
Request /api/v1/* (login, pesanan, stok, rekap) WAJIB Network-Only (tidak pernah di-cache oleh Service Worker) agar tidak terjadi stale stock/order atau kebocoran sesi JWT antar pegawai.
Zero Peer-Dependency Conflict: Menggunakan Web App Manifest + Service Worker standar (public/sw.js) agar 100% kompatibel dengan Vite 8 tanpa risiko konflik peer dependency plugin pihak ketiga.
Mode Gelap Default: theme_color dan background_color diselaraskan ke palet Warm Charcoal & Pine (#121413 & #143d33) agar splash screen tidak menyilaukan.
2. Langkah Implementasi
Fase 1: Ikon PWA & Web App Manifest
Generate / Render Ikon PNG:
frontend/public/icons/pwa-192x192.png (any)
frontend/public/icons/pwa-512x512.png (any)
frontend/public/icons/pwa-maskable-512x512.png (maskable, dengan safe-zone padding)
frontend/public/icons/apple-touch-icon.png (180x180 untuk iOS Safari)
(Dibuat dari aset vektor resmi sabana-logo.svg agar tajam dan konsisten).
Buat manifest.webmanifest:
name: "Sabana Adventure — Operasional Toko"
short_name: "Sabana Adv"
start_url: "/", scope: "/", display: "standalone"
background_color: "#121413", theme_color: "#143d33"
icons: SVG + PNG 192x192, 512x512, maskable 512x512
Update index.html:
Tambah <link rel="manifest" href="/manifest.webmanifest" />
Tambah <meta name="theme-color" content="#121413" />
Tambah meta iOS: apple-mobile-web-app-capable, apple-mobile-web-app-status-bar-style (black-translucent), apple-mobile-web-app-title, dan <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
Fase 2: Service Worker (sw.js) & Registrasi
Buat frontend/public/sw.js:
Cache versioning: sabana-static-v1 (otomatis membersihkan cache versi lama saat activate).
Strategi Routing:
/api/*: Network-Only (tidak di-cache sama sekali demi integritas stok & JWT).
Navigasi HTML (mode === 'navigate'): Network-First dengan fallback cache index.html jika koneksi terputus total.
Aset statis (/assets/*, /icons/*, /sabana-logo.svg, foto produk): Stale-While-Revalidate agar loading instan sekaligus tetap update di latar belakang.
Mendukung pesan SKIP_WAITING agar user bisa langsung menerapkan versi aplikasi terbaru.
Buat frontend/src/utils/pwa.ts + unit test pwa.test.ts:
Registrasi Service Worker di production (import.meta.env.PROD, agar tidak mengganggu HMR Vite saat dev!).
Hook/listener untuk beforeinstallprompt, deteksi mode standalone, deteksi online/offline, dan deteksi update Service Worker baru.
Panggil registrasi di main.tsx.
Fase 3: UI Install Prompt & Indikator Offline (shadcn/ui)
Komponen InstallPwaPrompt / Banner di Profil & Header:
Tombol "Pasang Aplikasi (PWA)" di tab Profil (MobileAppView.tsx) yang memicu prompt() saat beforeinstallprompt tersedia (atau menampilkan petunjuk singkat "Ketuk Share → Add to Home Screen" untuk iOS Safari).
Indikator Offline & Update:
Memakai komponen shadcn/ui Alert (alert.tsx) untuk menampilkan banner singkat ketika perangkat sedang Offline (menghindari kebingungan saat API gagal karena tidak ada internet) dan tombol "Muat Ulang Versi Baru" ketika ada update Service Worker.
3. Rencana Verifikasi
npm run lint --prefix frontend (tsc --noEmit): 0 error
npm test --prefix frontend: seluruh unit test + test baru pwa.test.ts lulus.
npm run build --prefix frontend: memastikan dist/manifest.webmanifest, dist/sw.js, dan dist/icons/* ikut ter-bundle bersih tanpa warning.
Uji preview production (npm run preview --prefix frontend) di browser untuk memastikan manifest.webmanifest terbaca valid dan sw.js aktif tanpa error di DevTools Application tab.
## Pengujian

Frontend:

```bash
cd frontend
npm run lint
npm test
npm run build
```

Backend: (diisi tim back-end)

## Pemilik

- Frontend: Ahmad Na'im
- Backend: Fariz Husain Albar
