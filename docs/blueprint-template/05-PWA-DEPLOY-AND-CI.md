# PWA, Keamanan, CI & Progress Template — Platform Tryout

Template konfigurasi operasional produksi untuk deployment frontend (Vercel), Service Worker aman CBT, GitHub Actions CI, dan format `PROGRESS.md`.

---

## 1. Aturan Service Worker Aman untuk Ujian (`sw.js`)

Pada aplikasi ujian online, **kesalahan caching pada API soal/jawaban/timer sangat fatal**. Terapkan aturan berikut di `frontend/public/sw.js`:
1. **Endpoint `/api/*` wajib `Network-Only`**: Jangan pernah menyimpan soal ujian, jawaban peserta, token JWT, atau waktu server di Cache Storage.
2. **Navigasi HTML (`request.mode === 'navigate'`)**: Gunakan `Network-First` dengan fallback cache `index.html` (hanya untuk shell UI).
3. **Aset Statis (`/assets/*`, ikon, font)**: Gunakan `Stale-While-Revalidate` atau `Cache-First` karena sudah memiliki content hash dari Vite.
4. **Update Banner Tanpa Gangguan**: Saat versi SW baru tersedia selama peserta sedang mengerjakan ujian (`BERLANGSUNG`), tunda prompt reload sampai ujian selesai agar tidak mengganggu konsentrasi peserta.

---

## 2. Template `frontend/vercel.json`

Sesuaikan `connect-src` dengan URL backend produksi Anda:

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": "vite",
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "rewrites": [
    {
      "source": "/((?!assets/|icons/|favicon|manifest|sw\\.js|theme-init\\.js).*)",
      "destination": "/index.html"
    }
  ],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        {
          "key": "Content-Security-Policy",
          "value": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https:; connect-src 'self' https://YOUR-BACKEND-DOMAIN.com; manifest-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests"
        },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    },
    {
      "source": "/(sw\\.js|theme-init\\.js|manifest\\.webmanifest)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" }
      ]
    },
    {
      "source": "/assets/(.*)",
      "headers": [
        { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }
      ]
    }
  ]
}
```

---

## 3. Gerbang CI (`.github/workflows/frontend-ci.yml`)

Setiap PR ke `main` wajib melewati 3 langkah otomatis:
1. `npm run lint` (`tsc --noEmit`)
2. `npm test` (unit test logika timer/scoring/validasi + `contractSmoke.test.ts`)
3. `npm run build` (`vite build` + cek bundle chunks)

---

## 4. Template `PROGRESS.md` untuk Repo Tryout

```markdown
# Progres Perombakan Platform Tryout Online

Snapshot: **YYYY-MM-DD**
Branch: `main`

| Area | Bobot | Capaian | Kontribusi | Bukti |
| --- | ---: | ---: | ---: | --- |
| Kontrak API, Auth & State Machine | 20% | 0% | 0% | `contracts.ts`, `contractSmoke.test.ts` |
| Admin Tryout (Paket, Bank Soal, Monitoring) | 30% | 0% | 0% | CRUD paket, editor soal, ekspor nilai |
| Ruang Ujian CBT & Auto-Save Resilience | 30% | 0% | 0% | Timer server, queue offline, submit atomik |
| Portal Hasil, PWA, CI & Deploy | 20% | 0% | 0% | Review pembahasan, `sw.js`, Vercel + BE live |
| **Total** | **100%** |  | **0%** |  |
```
