# sabana-web

Aplikasi web Sabana Adventure: katalog untuk pelanggan dan panel admin untuk pegawai. Terdiri dari frontend (React + Vite + Tailwind CSS) dan backend API (Express + Joi).

## PWA (Progressive Web App — Mobile-First)

Mayoritas operasional harian (cek stok, serah terima, pengembalian, dan rekap) dilakukan pegawai langsung lewat **HP**. Karena itu, frontend dirancang mendukung **PWA (Standalone Mode)** agar tampilan penuh bisa dipakai langsung dari Home Screen perangkat dengan efisien dan efektif tanpa harus bolak-balik membuka web browser:

- **Web App Manifest & Ikon**: `frontend/public/manifest.webmanifest` (`display: standalone`, `theme_color: #143d33`, `background_color: #121413`) beserta ikon PNG `192x192`, `512x512`, `maskable`, dan `apple-touch-icon` (`180x180`).
- **Service Worker Aman Operasional (`frontend/public/sw.js`)**:
  - Endpoint `/api/*` selalu **Network-Only** (tidak pernah di-cache agar stok, pesanan, dan token JWT selalu real-time).
  - Navigasi halaman memakai **Network-First** dengan fallback cache `index.html`; aset statis & foto produk memakai **Stale-While-Revalidate**.
- **Install Prompt & Indikator Offline/Update**: Tersedia di tab **Profil -> Aplikasi PWA** (Android/Chrome/Edge prompt install otomatis & panduan Share -> Add to Home Screen untuk iOS Safari) serta banner status saat koneksi terputus atau ada pembaruan versi aplikasi.
- **Catatan Pengujian PWA**: Service Worker aktif pada build produksi (`npm run preview --prefix frontend` atau saat deploy HTTPS), bukan di `vite dev` agar HMR tetap lancar.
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

## Deploy (Vercel — Frontend)

Frontend di-deploy ke Vercel dari folder `frontend/` (Root Directory = `frontend`).
Minggu ini memakai **Mode A (mock)**: set `VITE_USE_MOCK=true` di Environment Variables Vercel (bukan file `.env` yang di-commit).

Panduan lengkap: [`docs/VERCEL_DEPLOY.md`](docs/VERCEL_DEPLOY.md).

Backend Express + TiDB **tidak** di-host di Vercel; menunggu patch P0 Fariz + host terpisah sebelum `VITE_USE_MOCK=false`.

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
