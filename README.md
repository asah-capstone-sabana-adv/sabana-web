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
