# Progres Proyek Sabana Adventure

Snapshot: **22 November 2026 (Sore)**  
Branch: `main` (merged hingga **PR #63**)  
Production Live:
- **Frontend & PWA**: https://sabana-adventure.vercel.app (Vercel)
- **Backend API**: https://sabana-backend-6g1z.onrender.com/api/v1 (Render + TiDB Cloud `sabana_db`)

---

## Ringkasan Status Lintas Learning Path (FS, DS, AI)

| Learning Path | Fokus Utama | Capaian Saat Ini | Kesiapan |
| --- | --- | --- | --- |
| **FS (Full-Stack: FE & BE)** | Web App Desktop, PWA Mobile-First, REST API Express, TiDB Integration, CI & Deploy | Live produksi end-to-end (`Vercel ↔ Render ↔ TiDB Cloud`), 93/93 unit & contract tests lolos, 0 error TypeScript, `vite build` bersih | **92%** |
| **DS (Data Science & Database)** | Skema & Seed DB, Data Dictionary, Kualitas Dataset & Insight Bisnis | TiDB Cloud `sabana_db` aktif (48 item, 8 kategori, 6 akun, data transaksi live), dataset chat sintetis tersedia di `sabana-data` | **65%** |
| **AI (Artificial Intelligence)** | Ekstraksi Order Chat WhatsApp (FastAPI `/v1/extract-order`) | Kontrak `openapi.ai-service.yaml` & proxy BE `/api/v1/chat-extractions` siap; FE sudah memakai fallback parser lokal saat service AI belum aktif/timeout | **40%** |

---

## 1. Learning Path: Full-Stack (FS — Frontend & Backend)

### Yang Sudah Selesai
- **Live Full-Stack Production**:
  - Frontend (`frontend/`) live di Vercel dengan CSP & security headers (`frontend/vercel.json`), Service Worker aman (`/api/*` Network-Only), dan mode gelap default berkonsep Apple HIG *Obsidian & Alpine*.
  - Backend (`backend/`) live di Render (`https://sabana-backend-6g1z.onrender.com`) terhubung ke TiDB Cloud `sabana_db` tanpa shim.
- **PWA & Mobile-First Operasional**:
  - `MobileAppView` + `MobileQuickOrderSheet`: Beranda (Overview dengan micro-sparkline, Master Produk, Insight Bar Chart, Rekap Harian), Kelola Pesanan (5 status kanonis + serah terima jaminan + inspeksi kembali), Kelola Stok (swipe antar kategori + ubah kondisi + **Hapus Unit Kotor / Hapus Unit Rusak** ke `AFKIR`), dan Profil Pegawai + status PWA.
  - Katalog Publik Pelanggan (`CustomerCatalogPage` & `CustomerCatalogModal`) lengkap dengan 48 foto produk studio, hero slide matte natural, pencarian minimalis, detail produk ringkas, keranjang, dan pengajuan booking.
- **Perbaikan Kritis Terbaru (PR #60–#63)**:
  - Ikon aplikasi distandarkan ke ikon outline bergaya Apple (menghapus `Zap`/`Sparkles` & animasi berulang yang mengganggu).
  - Perbaikan visibilitas micro-sparkline & `RevenueInsightBarChart` (`aspect-auto` + `min-h`) pada PWA iOS/Android.
  - Aktivasi tombol **Hapus Unit Kotor** (`KOTOR -> AFKIR`) dan **Hapus Unit Rusak** (`RUSAK -> AFKIR`) ke `POST /api/v1/stock-conditions/transitions`, penyambungan quick action `wash`/`repair` di `InventoryGrid`, serta lock anti double-tap saat perpindahan kondisi.
  - Fallback parser lokal otomatis di `chatApi.extractChat` ketika microservice AI eksternal *unavailable*, *timeout*, atau mengalami 5xx/429.
- **Verifikasi Teknis Terakhir**:
  - `npm run lint --prefix frontend` (`tsc --noEmit`): **0 error**.
  - `npm test --prefix frontend`: **93 / 93 tests lulus** (unit tests + contract HTTP smoke tests + PWA/theme/swipe/order validation).
  - `npm run build --prefix frontend`: **Sukses** (`vite build`).

### Apa yang Harus Dilakukan Selanjutnya oleh Tim FS
1. **Lengkapi Sisa Edge-Case Kontrak Frontend**:
   - **Pagination > 100 item** di `loadItems` (`frontend/src/api/inventory.ts`) agar daftar tidak terpotong jika katalog melebihi 100 item.
   - **Tampilan Riwayat Kondisi & Status**: tampilkan `status_history` pada detail pesanan desktop (`OrderManagementModule`) serta `GET /api/v1/stock-conditions/history` pada laci detail stok.
   - **Nonaktifkan Alat (`toggle-active`)**: sambungkan quick action nonaktifkan alat pada `EquipmentCard` langsung ke `inventoryApi.toggleItemActive`.
   - **Invalidasi Katalog AI (`catalog_version`)**: teruskan `meta.catalog_version` jika diperlukan saat sinkronisasi katalog terbaru.
2. **Hardening Backend Express & Stabilitas Render**:
   - **Konfigurasi `AI_SERVICE_URL` & `AI_API_KEY`** di environment Render Backend begitu service FastAPI `sabana-ai` dideploy.
   - **Optimasi Cold-Start & Transaksi Atomik**: pastikan endpoint pengembalian (`PATCH /orders/:id/status` + `POST /orders/:id/condition-records`) aman terhadap kegagalan parsial (pertimbangkan endpoint/transaksi atomik di backend), serta pantau latensi *cold-start* Render.
   - **Backend CI & Test**: isi script test otomatis pada `.github/workflows/backend-ci.yml` agar setiap PR yang menyentuh `backend/` tervalidasi otomatis.
3. **Docker Compose & Integrasi Bersama**:
   - Uji `backend/Dockerfile` dan siapkan `frontend/Dockerfile` untuk skenario `docker compose up` bersama `sabana-ai` di repo `sabana-docs/integration`.
4. **QA End-to-End Lintas Perangkat**:
   - Uji manual menyeluruh di PWA (iOS Safari & Android Chrome) dan Desktop pada 3 viewport (`360px`, `768px`, `1280px`) untuk seluruh alur: Katalog Publik → Pesanan Masuk → Serah Terima + Jaminan → Pengembalian + Kondisi → Hapus Unit Kotor/Rusak.

---

## 2. Learning Path: Data Science & Database (DS)

### Kondisi Saat Ini
- Database `sabana_db` sudah aktif di TiDB Cloud dan melayani data nyata aplikasi produksi (48 item, 8 kategori, 6 akun pegawai, serta data pesanan/stok operasional).
- Dataset chat WhatsApp sintetis tersedia di repo `sabana-data`.
- Di web (`Business Insight` & `Forecasting Sewa`), UI dan chart (`RevenueInsightBarChart`, `StockDistributionPieChart`, `GET /api/v1/insights/business-insight`) sudah siap menampilkan tren pendapatan dan item terlaris.

### Apa yang Harus Dilakukan Selanjutnya oleh Tim DS
1. **Reproducibility Database**:
   - Ekspor skema SQL (`schema.sql` termasuk tabel `riwayat_kondisi_stok`) dan `seed.sql` resmi dari TiDB Cloud `sabana_db` ke repositori agar setup lokal dan Docker 100% *reproducible*.
2. **Dokumentasi & Kualitas Data (`sabana-data`)**:
   - Lengkapi `data_dictionary.md`, standar pelabelan entitas chat (nama, kontak, tanggal ambil/kembali, kuantitas, variasi nama alat/slang), serta notebook eksplorasi/validasi distribusi data.
3. **Kalibrasi Insight & Forecasting Bisnis**:
   - Validasi rumus metrik pada `backend/src/services/insight.service.js` (`GET /api/v1/insights/business-insight`) agar angka forecasting kebutuhan stok (mis. alat dengan permintaan puncak akhir pekan/musim pendakian) akurat berdasarkan data riil `sabana_db`.

---

## 3. Learning Path: Artificial Intelligence (AI)

### Kondisi Saat Ini
- Kontrak `openapi.ai-service.yaml` sudah final dan backend Express (`POST /api/v1/chat-extractions` → `POST ${AI_SERVICE_URL}/v1/extract-order`) sudah siap mengirim payload `{ chat_text, today, catalog_version, catalog }` serta memetakan `items` (`item_id`, `matched_name`, `size`/`attribute`, `quantity`, `confidence`, `needs_review`, `candidates`).
- Frontend telah memiliki parser lokal sebagai *graceful fallback* sehingga fitur Ekstraksi Chat di web tetap dapat digunakan meskipun microservice AI belum online atau mengalami timeout (>25 detik).

### Apa yang Harus Dilakukan Selanjutnya oleh Tim AI
1. **Implementasi & Deploy Microservice FastAPI (`sabana-ai`)**:
   - Bangun endpoint `POST /v1/extract-order` sesuai `openapi.ai-service.yaml` (parsing nama pelanggan, nomor HP, tanggal sewa relatif seperti *"besok"* / *"weekend ini"* memakai `today`, durasi, dan pencocokan item ke `catalog`).
   - Deploy `sabana-ai` ke host publik yang dapat diakses backend Render dan daftarkan URL + `AI_API_KEY`-nya di environment backend.
2. **Evaluasi Akurasi & Latensi**:
   - Uji akurasi ekstraksi menggunakan dataset chat `sabana-data` (termasuk format chat informal, singkatan alat outdoor, multi-item dengan jumlah `2x`/`2 pcs`, dan item ambigu yang harus memicu `needs_review: true`).
   - Pastikan waktu respons konsisten di bawah **25 detik** (batas timeout `chat.service.js` backend) agar frontend tidak jatuh ke mode fallback lokal.
