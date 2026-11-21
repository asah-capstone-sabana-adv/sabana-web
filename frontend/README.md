# Admin Dashboard Sabana Adventure Jombor

Frontend Admin Dashboard untuk operasional penyewaan alat camping **Sabana Adventure** (Jombor, Sleman).
Didesain khusus untuk pegawai toko dengan antarmuka yang optimal untuk penggunaan ponsel satu tangan (*mobile-first*).

Bagian dari repo `sabana-web`; lihat [README root](../README.md) untuk gambaran frontend + backend.

---

## 🛠️ Tech Stack

- **Framework**: React 19 + TypeScript + Vite 8
- **Styling**: Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons**: Lucide React
- **HTTP Client**: Axios (terpusat melalui `/api` proxy)
- **Deployment**: Vercel (`vercel.json`, Root Directory = `frontend`, Mode A mock via env Vercel `VITE_USE_MOCK=true`)

Panduan deploy: [`docs/VERCEL_DEPLOY.md`](../docs/VERCEL_DEPLOY.md).

---

## 🚀 Memulai Pengembangan

### 1. Prasyarat
- Node.js versi 20+
- npm atau bun

### 2. Pemasangan Dependensi
```bash
npm install
```

### 3. Konfigurasi Environment
Salin berkas `.env.example` menjadi `.env`:
```bash
cp .env.example .env
```

Isi variabel lingkungan:
- `VITE_API_URL`: Base URL API (default: `/api/v1`)
- `VITE_USE_MOCK`: `true` untuk menggunakan data tiruan (`src/mocks/`) saat backend belum aktif, atau `false` untuk memanggil API backend riil.

### 4. Menjalankan Server Pengembangan
```bash
npm run dev
```
Aplikasi akan berjalan di `http://localhost:5173`.
Saat `npm run dev` berjalan, request ke `/api/*` secara otomatis diteruskan (*proxied*) ke server backend Express di `http://localhost:8000`.

---

## 🧪 Pengujian & Linting

### Type Checking & Linting
```bash
npm run lint
```

### Unit Tests
Menjalankan suite pengujian unit berbasis `node:test` dan `tsx`:
```bash
npm run test
```

### Build Produksi
```bash
npm run build
```

---

## 📁 Aturan Komunikasi Backend & AI

1. **Aturan Single API Client**: Seluruh panggilan HTTP ke backend wajib melalui modul `src/api/`. Tidak boleh ada `fetch` atau `axios` liar langsung di komponen UI.
2. **Tanpa SDK AI di Frontend**: Frontend tidak memuat SDK AI (seperti `@google/genai`) atau API Key model bahasa. Seluruh fitur cerdas (ekstraksi chat WA) dipanggil melalui API backend Fariz (`/api`).
3. **Kontrak API**: Mengikuti spesifikasi kontrak yang telah disepakati bersama di `sabana-docs/contracts/openapi.app.yaml`.

---

## 👥 Tim Pengembang
- **Front-end & UX Developer**: Ahmad Na'im (Tim A26-CS204)
- **Back-end Developer**: Fariz (Tim A26-CS204)
