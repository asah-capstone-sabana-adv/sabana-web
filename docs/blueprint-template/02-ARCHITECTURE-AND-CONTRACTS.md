# Arsitektur & Kontrak API — Platform Tryout Online & CBT

Mengadopsi arsitektur terpisah **Frontend SPA/PWA** dan **Backend REST API** yang terbukti stabil pada project Sabana Adventure.

---

## 1. Struktur Direktori yang Direkomendasikan

```text
tryout-platform/
├─ .github/workflows/
│  ├─ frontend-ci.yml            # tsc --noEmit, unit + contract smoke tests, vite build
│  └─ backend-ci.yml             # lint, unit/integration tests backend
├─ docs/
│  ├─ openapi.yaml               # Kontrak API tunggal (Single Source of Truth)
│  ├─ DESIGN.md                  # Token desain & aturan komponen
│  ├─ ROADMAP.md                 # Rencana bertahap
│  └─ PROGRESS.md                # Tracking capaian lintas tim
├─ frontend/
│  ├─ public/
│  │  ├─ manifest.webmanifest
│  │  ├─ sw.js                   # Network-Only /api/*, SWR aset statis
│  │  └─ theme-init.js           # Anti-flash Dark/Light/System
│  └─ src/
│     ├─ api/                    # client.ts, contracts.ts, mappers.ts, errors.ts, env.ts, *.test.ts
│     ├─ components/
│     │  ├─ admin/               # Manajemen paket, bank soal, monitoring live, rekap nilai
│     │  ├─ exam/                # Ruang ujian CBT, navigator soal, timer, pembahasan
│     │  ├─ common/              # Modal konfirmasi, toast, guard koneksi
│     │  └─ ui/                  # Primitif shadcn/ui
│     ├─ mocks/                  # Mock data & simulator ujian untuk dev/offline test
│     ├─ types/                  # Domain types bersih (terpisah dari DTO backend)
│     └─ utils/                  # Scoring preview, timer sync, local answer queue, theme
└─ backend/
   └─ src/
      ├─ config/                 # Database pool & env validation
      ├─ controllers/            # HTTP handler tipis
      ├─ middlewares/            # auth (JWT), requireRole('admin'|'student'), validate (Joi/Zod)
      ├─ routes/                 # /api/v1/auth, /packages, /questions, /sessions, /results
      ├─ services/               # Business logic, server-side scoring, state transitions
      └─ validations/            # Skema request per endpoint
```

---

## 2. Pola Contract-First & Hybrid Mock Mode

### A. Pemisahan DTO (`contracts.ts`) vs Domain Model (`types/`)
- Backend menggunakan snake_case (mis. `package_id`, `duration_minutes`, `server_end_at`, `selected_option`).
- Frontend memetakan DTO ke camelCase melalui `mappers.ts` agar perubahan nama field API cukup diperbaiki di satu file.

### B. Hybrid Mock Mode (`frontend/src/api/env.ts`)
Sediakan toggle per modul agar pengembangan FE tidak tersandera kesiapan BE:
- `VITE_USE_MOCK=true|false` (global default)
- `VITE_USE_MOCK_AUTH=true|false`
- `VITE_USE_MOCK_ADMIN=true|false`
- `VITE_USE_MOCK_EXAM=true|false`

### C. Aturan Keamanan Kritis Ujian CBT
1. **Jawaban Benar & Pembahasan Rahasia Selama Ujian**:
   - Endpoint `GET /api/v1/sessions/:id/questions` **DILARANG** mengembalikan `correct_option` atau `explanation`.
   - `correct_option` dan `explanation` hanya dikembalikan oleh `GET /api/v1/sessions/:id/review` **jika** status sesi sudah `DINILAI` dan pengaturan paket mengizinkan review.
2. **Validasi Waktu Server (`server_end_at`)**:
   - Backend menghitung `started_at` dan `expires_at = min(started_at + duration, package.close_at)`.
   - Saat `POST /sessions/:id/answers` atau `POST /sessions/:id/submit` masuk setelah `expires_at + grace_period` (mis. 15 detik), backend otomatis menandai sesi sebagai `WAKTU_HABIS` dan menghitung skor dari jawaban yang sudah masuk.
3. **Penilaian 100% di Server (`scoring.service`)**:
   - Skor akhir tidak pernah dikirim dari client; backend menghitung skor saat submit/timeout dalam transaksi database atomik.
4. **Idempotency Submit & Auto-Save**:
   - `PUT /sessions/:id/answers/:question_id` bersifat idempotent (upsert jawaban).
   - `POST /sessions/:id/submit` aman jika dipanggil dua kali (mengembalikan hasil yang sudah dihitung tanpa membuat duplikat).
