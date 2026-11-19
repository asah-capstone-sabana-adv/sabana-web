# Roadmap Pengembangan & Integrasi Frontend — Sabana Adventure

Dokumen ini merangkum arah pengembangan bertahap untuk tim Frontend (Capstone Asah 2026 — A26-CS204) sambil menunggu penyelesaian modul Backend Express (`backend/`) dan layanan AI FastAPI.

## Status Saat Ini
- **Frontend (`frontend/`)**: UI Desktop & Mobile selaras `docs/Diagram sistem.pdf`, kontrak `openapi.app.yaml` tersinkronisasi, 48 aset foto katalog studio unik (`#f3efe6`), **Hybrid Mock Mode per-modul** aktif (`frontend/src/api/env.ts`), dan **76/76** unit & contract test lulus. CI minimal tersedia di `.github/workflows/frontend-ci.yml`.
- **Backend (`backend/`)**: 11 modul route tersedia di `main` (PR #4) dan terhubung ke TiDB Cloud `sabana_db` (48 item, 8 kategori, 6 akun pegawai); 4 perbaikan kompatibilitas TiDB & response envelope dicatat pada Issue [#12](https://github.com/asah-capstone-sabana-adv/sabana-web/issues/12) dan `docs/BACKEND_TIDB_HANDOFF.md`.
- **Kontrak & AI/Data**: `openapi.app.yaml` dan `openapi.ai-service.yaml` tersedia di `sabana-docs`; `sabana-data` memiliki 750 chat WA sintetis; `sabana-ai` menunggu implementasi FastAPI.

---

## Tahap 1 — Uji Integrasi Auth & Koordinasi Backend (Minggu 1 Awal)
1. **Perbaikan 4 Bug Kompatibilitas TiDB Backend**:
   - Terapkan patch pada Issue [#12](https://github.com/asah-capstone-sabana-adv/sabana-web/issues/12) (`validate.middleware.js`, `auth.controller.js`, `item.service.js`, `database.js` + `GROUP BY` di `order.service.js` & `operational.service.js`). Catatan: konfigurasi `env.jwtSecret` & `env.jwt.secret` sudah tersinkronisasi di `backend/src/config/env.js`.
2. **Seed Akun Pegawai**:
   - Jalankan skema database & seed minimal 1 akun `pegawai` di MySQL (`sabana_db`).
3. **Uji Login Real dari Frontend**:
   - Atur `frontend/.env`:
     ```env
     VITE_API_URL=/api/v1
     VITE_USE_MOCK=true
     VITE_USE_MOCK_AUTH=false
     ```
   - Verifikasi alur `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, dan `POST /api/v1/auth/logout` langsung dari UI Desktop & Mobile.

---

## Tahap 2 — Validasi UI/UX & Penjagaan Kontrak (Minggu 1)
1. **Manual UI Smoke Test** (Desktop & Mobile):
   - `Beranda`: `Overview` (`Master Data Produk`, `Business Insight`, `Kategori Alat`, `Ekstraksi Chat WA`) dan `Rekap Harian` (`Disiapkan`, `Ambil`, `Kembali`, `Terlambat`).
   - `Pesanan` & `Tambah Pesanan (+)`: Form Walk-in, Ekstraksi Chat WA, 5 status kanonis (`Diajukan` → `Disiapkan` → `Diambil` + `CollateralHandoverModal` → `Dikembalikan` + `ReturnConditionModal` → `Batal`), serta `Cek Resi`.
   - `Stok`: Tambah/edit alat, penyesuaian aset (`+1`/`-1`), dan transisi 8 kondisi (`Ready`, `Siap`, `Ambil`, `Kotor`, `Dicuci`, `Rusak`, `Diperbaiki`, `Afkir`).
2. **Penjagaan Kontrak API**:
   - Pastikan seluruh endpoint BE yang sedang dibangun mengacu ke `frontend/src/api/contracts.ts` dan `openapi.app.yaml` (envelope `{ data }`, status kanonis, dan `/stock-conditions/transitions`).

---

## Tahap 3 — Integrasi Penuh & Persiapan Deployment (Minggu 2–3)
1. **Aktifkan API Real Secara Bertahap** di `frontend/.env`:
   - `VITE_USE_MOCK_ITEMS=false` saat endpoint Produk siap.
   - `VITE_USE_MOCK_ORDERS=false` saat endpoint Pesanan & Transisi Stok siap.
   - `VITE_USE_MOCK_PUBLIC=false` saat endpoint Katalog Publik siap.
   - `VITE_USE_MOCK_CHAT=false` saat layanan FastAPI + `/api/v1/chat-extractions` siap.
   - Setelah semua terhubung, cukup gunakan `VITE_USE_MOCK=false`.
2. **End-to-End QA & Deployment**:
   - Uji transaksi end-to-end dengan MySQL nyata, verifikasi `PROGRESS.md`, lalu siapkan build & deployment tim.
