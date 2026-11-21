# Panduan Deploy Frontend Sabana Adventure ke Vercel & Auto-Deploy

Frontend Sabana Adventure dibangun menggunakan **React 19, Vite, Tailwind CSS v4, shadcn/ui, dan Progressive Web App (PWA)**. Dokumen ini menjelaskan tata cara deployment ke Vercel, penanganan batasan akun Hobby pada organisasi GitHub, serta konfigurasi Auto-Deploy via GitHub Actions.

---

## 1. Arsitektur Deployment

```text
[GitHub: asah-capstone-sabana-adv/sabana-web]
                    │
      Push/Merge ke branch `main`
                    ▼
     [GitHub Actions: frontend-deploy.yml]
        1. npm run lint (tsc --noEmit)
        2. npm test (83 unit & contract tests)
        3. npm run build (Vite bundle)
        4. vercel deploy --prod (Auto-Deploy)
                    ▼
          [Vercel Production CDN]
       https://sabana-adventure.vercel.app
```

---

## 2. Keamanan & Konfigurasi Cache (`frontend/vercel.json`)

File `frontend/vercel.json` telah dikonfigurasi dengan standar keamanan dan optimasi performa PWA:
1. **SPA Rewrites**: Seluruh rute aplikasi (misal `/katalog`, `/kelola-stok`, `/profil`) diarahkan ke `/index.html` untuk menghindari error `404 Not Found` saat navigasi atau refresh.
2. **Security Headers**:
   - `X-Content-Type-Options: nosniff` (Mencegah MIME type sniffing).
   - `X-Frame-Options: DENY` (Mencegah serangan Clickjacking).
   - `Referrer-Policy: strict-origin-when-cross-origin` (Melindungi privasi referrer).
   - `Permissions-Policy: camera=(), microphone=(), geolocation=()` (Membatasi akses sensor sensitif).
3. **PWA & Cache Invalidation**:
   - `/sw.js` & `/manifest.webmanifest`: Header `Cache-Control: public, max-age=0, must-revalidate` agar browser dan mobile PWA selalu memeriksa update Service Worker versi terbaru.
   - `/assets/(.*)`: Header `Cache-Control: public, max-age=31536000, immutable` karena Vite menghasilkan penamaan aset berbasis hash konten unik (`index-BzDLT7rW.js`).

---

## 3. Catatan Khusus Akun Vercel Hobby & Private Organization

> [!WARNING]
> Pada akun **Vercel Hobby (Free)**, Vercel **tidak mengizinkan** menghubungkan Git Repository secara native jika repository berstatus **Private** dan dimiliki oleh **GitHub Organization** (`asah-capstone-sabana-adv/sabana-web`) — error HTTP 409.

Untuk mengaktifkan **Auto-Deploy 100% otomatis tanpa biaya (Free)**, kami menyediakan **GitHub Actions CI/CD** (`.github/workflows/frontend-deploy.yml`).

### Setup 3 Secrets di GitHub Repository
Agar GitHub Actions dapat men-deploy otomatis ke Vercel setiap ada update di branch `main`:
1. Buka repo `asah-capstone-sabana-adv/sabana-web` di browser: **Settings** → **Secrets and variables** → **Actions**.
2. Klik tombol **New repository secret** dan tambahkan 3 secret berikut:

| Secret Name | Deskripsi | Cara Mendapatkan |
|---|---|---|
| `VERCEL_TOKEN` | Token otorisasi API Vercel | Buka [vercel.com/account/tokens](https://vercel.com/account/tokens) → Buat token baru dengan scope Read & Write |
| `VERCEL_ORG_ID` | Organization ID Vercel | `team_3ePjuFaRZ0OfnbtGV2qOTlZK` (atau dari `frontend/.vercel/project.json`) |
| `VERCEL_PROJECT_ID` | Project ID Vercel | `prj_Ir3Vzf0YCuNCAW3oqsnzkk4ytFET` (dari `frontend/.vercel/project.json`) |

Setelah 3 secret ini dimasukkan, **setiap push atau merge PR ke branch `main` akan otomatis memicu Vercel Auto-Deploy**.

---

## 4. Environment Variables Production di Vercel

Variabel environment di Vercel Production dikonfigurasi melalui dashboard Vercel (**Project Settings** → **Environment Variables**):

### Mode A: Mock Demo Publik (Aktif Saat Ini)
Cocok untuk demo katalog dan evaluasi antarmuka tanpa ketergantungan backend live:
- `VITE_USE_MOCK` = `true`
- `VITE_API_URL` = `/api/v1`

### Mode B: Full Live Integration (Setelah Backend Siap)
Setelah backend Express Faris aktif di server hosting publik (Render/Railway/VPS):
- `VITE_USE_MOCK` = `false`
- `VITE_API_URL` = `https://<domain-backend-express>/api/v1`

---

## 5. Deployment Manual via CLI (Lokal)

Jika ingin melakukan deployment langsung dari terminal lokal:
```bash
# Masuk ke direktori frontend
cd frontend

# Deploy preview
npx vercel

# Deploy ke production
npx vercel --prod
```
