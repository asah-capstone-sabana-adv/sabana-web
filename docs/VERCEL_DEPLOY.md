# Deploy Frontend ke Vercel (Mode A — Mock)

Deploy publik minggu ini memakai **mock data** (`VITE_USE_MOCK=true`) agar UI Desktop/Mobile & alur demo bisa diuji tanpa menunggu host BE Express + patch P0 Fariz (transisi stok, konservasi ready, afkir, schema/seed).

## Arsitektur

```text
Vercel (static)  →  frontend/dist  (Vite)
Backend Express  →  belum di-host di Vercel (butuh Railway/Render/dll. nanti)
TiDB Cloud       →  hanya dipakai saat VITE_USE_MOCK=false
```

## Setup proyek Vercel

1. Import repo `asah-capstone-sabana-adv/sabana-web`.
2. **Root Directory**: `frontend`
3. Framework preset: Vite (atau biarkan `frontend/vercel.json`).
4. Build Command: `npm run build`
5. Output Directory: `dist`
6. Environment Variables (Production & Preview) — **wajib** karena Vite meng-embed `VITE_*` saat build:
   - `VITE_USE_MOCK` = `true`
   - `VITE_API_URL` = `/api/v1`

Jangan commit berkas `.env*` (sudah di-gitignore). Pakai Environment Variables di dashboard/CLI Vercel.

## CLI (dari mesin lokal)

```bash
cd frontend
npx vercel link          # pilih scope + project
npx vercel env add VITE_USE_MOCK production   # nilai: true
npx vercel env add VITE_API_URL production    # nilai: /api/v1
npx vercel --prod                             # production deploy
```

## Batasan Mode A (sengaja)

- Data stok/pesanan/katalog dari `frontend/src/mocks/` (bukan TiDB).
- Tombol afkir tetap disabled: menunggu keputusan endpoint BE.
- Transisi `READY → KOTOR/RUSAK` & konservasi stok BE belum dipercaya untuk live — jangan set `VITE_USE_MOCK=false` sampai Fariz merilis patch P0.
- `POST /chat-extractions` bergantung `sabana-ai` — tetap mock.

## Naik ke Mode Live (nanti)

1. Fariz: patch P0 transisi + konservasi stok; host BE + CORS ke domain Vercel.
2. Di Vercel Project Settings → Environment Variables:
   - `VITE_USE_MOCK=false`
   - `VITE_API_URL=https://<backend-public-url>/api/v1`
3. Redeploy Production. Hapus atau override `.env.production` agar tidak memaksa mock.
