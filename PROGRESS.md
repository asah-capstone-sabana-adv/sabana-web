# Progres Proyek Sabana Adventure

Snapshot: **20 November 2026 (Pagi)**
Branch: `main` (merged PR #4–#28)
Status: Target **Full-Stack (FE & BE) Minggu 1 DONE** — Integrasi live (`Frontend ↔ Backend Express ↔ TiDB Cloud sabana_db`) teruji tanpa shim, UI Web Mobile & Desktop lengkap (shadcn/ui, Recharts Pie & Bar Chart, `.glass3d` navbar, Mode Gelap default, dan PWA Standalone), CI GitHub Actions aktif, dan **82/82 test lulus** dengan `vite build` **0 warning**.

## Ringkasan Minggu 1

**Kesiapan target Minggu 1: 83%** (scope inti FE & BE Minggu 1 selesai; tersisa deployment publik, ekspor SQL DB oleh tim DS, dan implementasi `sabana-ai`)

| Area | Bobot | Capaian | Kontribusi | Bukti |
| --- | ---: | ---: | ---: | --- |
| Frontend Minggu 1 | 25% | 100% | 25,00% | Desktop & Mobile penuh, code-splitting 0 warning, `statusHistory`, sinkron `Siap`/`Ambil`, `/unslop` Stok & Profil, Mode Gelap/Terang/Sistem, 80/80 test lulus |
| Backend API Minggu 1 | 30% | 95% | 28,50% | Seluruh 4 bug TiDB & response envelope (Issue #12) sudah dibereskan Faris dan teruji live tanpa shim (`auth`, `items`, `categories`, `stock-conditions`, `orders`, `recaps/daily`) |
| Database, migrasi, seed | 10% | 90% | 9,00% | TiDB Cloud `sabana_db` aktif (48 item, 8 kategori, 6 akun); menunggu ekspor `schema.sql` & `seed.sql` dari tim DS (Akbar & Noufal) |
| Persiapan AI dan data | 15% | 25% | 3,75% | `sabana-data` berisi 750 synthetic WA chats; `BE → Prism Mock AI` teruji end-to-end; `sabana-ai` FastAPI menunggu implementasi tim AI |
| Kontrak dan repo | 10% | 100% | 10,00% | `openapi.app.yaml` & `openapi.ai-service.yaml` sinkron, direktori & logo/favicon rapi, Issue #12 closed, PR #4–#26 merged |
| Integrasi, CI, deployment, QA | 10% | 70% | 7,00% | Live Full-Stack tanpa shim & Prism Mock AI lulus; GitHub Actions `Frontend CI` hijau; deployment publik menyusul |
| **Total** | **100%** |  | **83,25% -> 83%** |  |

> Catatan: Issue [#12](https://github.com/asah-capstone-sabana-adv/sabana-web/issues/12) telah **ditutup** setelah verifikasi live `backend/src/app.js` tanpa shim.

## Yang Selesai Pada Sinkronisasi Kontrak

Perbaikan P0/P1 frontend terhadap `openapi.app.yaml`:

- `ItemDTO` memakai `item_id`, bukan `id`.
- `ItemDTO` memetakan `capacity`; `ItemCreateInput` tidak lagi mengirim `is_active`.
- `GET /items` mengambil item aktif dan nonaktif secara terpisah agar alat soft-delete tetap terbaca.
- Chat extraction membaca envelope `{ data: { draft } }` dan kandidat alat berbentuk objek.
- Path transisi kondisi memakai `/stock-conditions/transitions`.
- Response transisi kondisi memakai `new_from_quantity` dan `new_to_quantity`.
- Collateral pesanan memakai objek `{ type, status, note }`; input status hanya mengirim `type` dan `note`.
- `OrderDTO` memuat `customer_id` dan `status_history`; ringkasan pesanan memuat `customer_origin`.
- Condition record hanya mengirim `order_item_id`, `condition`, `quantity`, dan `note`.
- Pesanan publik wajib mengirim `payment_method`; form katalog sudah menyediakan pilihan Tunai/Transfer/QRIS.
- Filter pesanan memakai `q`, `source`, `start_date`, `end_date`, dan `is_overdue`.
- `StockSummaryData.conditions` yang `null` ditangani dengan nilai 0.
- `PublicItemDTO` tidak mengekspos `total_stock` atau `is_active`.
- Pagination memakai `total_items` sesuai kontrak.
- Referensi README ke `openapi.yaml` dan default `/api` diperbaiki menjadi `openapi.app.yaml` dan `/api/v1`.
- Sinkronisasi penuh dengan `openapi.app.yaml` terbaru (`CONTRACT_SHA: 12d09fdceb28dc339101fc0c575fd3d975e2f061`):
  - Status siklus hidup pesanan disesuaikan menjadi 5 status kanonis: `Diajukan` (`DIAJUKAN`), `Disiapkan` (`DISIAPKAN`), `Diambil` (`DIAMBIL`), `Dikembalikan` (`DIKEMBALIKAN`), dan `Batal` (`BATAL`).
  - Kanal sumber pesanan distandarkan menjadi `offline-walkin` (`OFFLINE_WALKIN`), `chat-ai` (`CHAT_AI`), dan `katalog-online` (`KATALOG_ONLINE`) beserta label Bahasa Indonesia di `frontend/src/utils/contractLabels.ts`.
  - Jenis jaminan disamakan menjadi 4 opsi kontrak: `KTP`, `SIM`, `KTM`, dan `Kartu Pelajar` (`KARTU_PELAJAR`).
  - Kategori peralatan diselaraskan ke 8 kategori kanonis Bahasa Indonesia: `Tenda`, `Alat Tidur`, `Carrier & Tas`, `Sepatu & Pakaian`, `Masak & Makan`, `Penerangan`, `Shelter & Camp`, dan `Furnitur & Aksesori`.

## Hardening Alur Pesanan P0

- Validasi order dipusatkan di `frontend/src/utils/orderValidation.ts`: nama/telepon/asal/pembayaran/tanggal wajib valid, minimal satu item, equipment harus cocok persis dengan stok, dan qty agregat tidak boleh melebihi stok Ready.
- Default senyap dihapus dari form desktop, mobile, katalog, dan parser chat: tidak ada lagi nama `Pelanggan Walk-in/WA`, telepon placeholder, asal `Kota Yogyakarta`, pembayaran `Tunai`, guarantee `KTP`, atau tanggal hardcoded.
- Item hasil ekstraksi AI hanya memakai `equipmentId` exact atau satu kandidat unik; item yang belum cocok ditandai dan harus dikoreksi/dihapus sebelum booking.
- `CollateralHandoverModal` bersama mewajibkan pemilihan jenis jaminan sebelum status berubah menjadi `Diambil`; catatan jaminan ikut dikirim ke API.
- Serah terima desktop dan mobile memakai modal yang sama; walk-in langsung membuat Booking terlebih dahulu, lalu mencatat collateral. Jika langkah kedua gagal, UI menyimpan `createdOrderId` agar retry tidak membuat order baru.
- Pengembalian barang tidak lagi menutup modal sebelum request selesai; status dicatat lebih dulu, lalu condition records dicoba ulang tanpa membuat status ganda. `returnConditions` tidak lagi difabrikasi dari semua unit baik.
- Return modal memakai key `orderItemId` (fallback `equipmentId`), mencegah double submit, dan menjaga input saat retry.
- Transisi stok hanya memakai API; tidak ada mutasi lokal sebagai fallback. `markDirtyToWash` = READY→KOTOR dan `markDamagedToRepair` = READY→RUSAK, keduanya memeriksa stok Ready.
- Tombol afkir kotor/rusak dinonaktifkan di desktop dan mobile sampai endpoint backend tersedia.
- Tanggal rekap dan katalog memakai tanggal hari ini, bukan tanggal demo.

## Perbaikan Filter Inventaris

- Filter `Semua`, `Tersedia`, `Disewa`, dan `Perawatan` memakai helper `matchesQuickTab` yang sama untuk daftar dan angka tab.
- Pagination kembali ke halaman 1 saat filter berubah dan halaman aktif dibatasi agar tidak melebihi total halaman.
- Seed inventaris mock dibuat bervariasi agar tab Tersedia, Disewa, dan Perawatan menghasilkan set alat yang berbeda.
- Jumlah hasil filter ditampilkan langsung di bawah tab.

## Contract Smoke HTTP Lokal

- Test `frontend/src/api/contractSmoke.test.ts` menjalankan `apiClient` nyata terhadap server `node:http` lokal, bukan memanggil mock module.
- Cakupan 9 test: login gagal tanpa clear session, login sukses + Bearer token, 401 pada endpoint terproteksi, item aktif/nonaktif + `capacity`, stock conditions, create item tanpa `is_active`, filter orders + collateral/status history, create walk-in, dan transisi status + condition records + transisi status invalid.
- Request dan response memakai field kontrak `item_id`, `customer_origin`, `payment_method`, `collateral`, `status_history`, `order_item_id`, dan envelope error `{ code, message, details }`.
- Bug yang diperbaiki: respons 401 dari `POST /auth/login` tidak lagi mengosongkan sesi valid atau memicu event `sabana:unauthorized`.
- Server kontrak ini hanya alat test; bukan pengganti backend dan tidak dipakai di build produksi.

## Branding dan UI Mobile

- `frontend/public/sabana.svg` menjadi ikon utama pada favicon, logo login/desktop, dan top bar mobile.
- `frontend/public/sabanaicon.jpg` dihapus karena sudah tidak dipakai.
- Tombol Tambah Pesanan di tab Pesanan mobile kini hanya satu, yaitu tombol header; FAB melayang disembunyikan di tab tersebut agar tidak menutupi aksi kartu pesanan.
- FAB tetap tersedia di Beranda, Rekap Harian, dan Stok.
- `dist/sabana.svg` ikut tersalin pada hasil build produksi.

## Verifikasi

- `npm run lint --prefix frontend` (`tsc --noEmit`): lulus tanpa error.
- `npm run test:contract --prefix frontend`: **10/10 test lulus** (9 skenario + parent).
- `npm test --prefix frontend`: **80/80 test lulus** (unit test + contract smoke + `syncDetailedStocksWithOrders` + `authSession` + `theme`).
- `npm run build --prefix frontend`: **sukses, 0 warning** (code-splitting chunk terbesar `mobile-view` ~244 kB, tanpa warning font/bundle).
- Uji live `backend/src/app.js` terbaru di `main` **tanpa shim** ke TiDB Cloud: `GET /auth/me`, `GET /items`, `GET /items/categories`, `GET /stock-conditions`, `GET /orders`, `GET /orders/:id`, `GET /recaps/daily` semuanya **`200 OK`**.
- Uji `POST /api/v1/chat-extractions` → **Prism Mock AI** (`openapi.ai-service.yaml` di port `8001`): **`200 OK`**.

## Sisa Pekerjaan Kontrak

- `meta.catalog_version` sudah ditambahkan ke tipe `ItemListResponse`, tetapi belum dipakai untuk invalidasi katalog AI.
- `status_history` sudah terbaca di view-model, tetapi belum ditampilkan pada layar detail pesanan.
- `loadItems` membaca maksimal 100 item aktif dan 100 item nonaktif; pagination lebih dari batas itu belum ditangani.
- Quick action nonaktifkan alat masih stub, dan Business Insight masih placeholder.

## Checklist Target Minggu 1

| Target | Status | Catatan |
| --- | --- | --- |
| API login dan sesi | Sebagian | Frontend & backend route tersedia; perlu perbaikan 1 baris `auth.controller.js` (Issue #12) |
| API daftar alat | Sebagian | Frontend & backend route tersedia; perlu perbaikan `SELECT DISTINCT` kategori di `item.service.js` (Issue #12) |
| Layar pesanan masuk | Selesai | Daftar, filter, WA-style search bar, detail, dan update status tersedia |
| API pesanan: daftar, detail, status, batal | Sebagian | Wrapper frontend & backend route tersedia; perlu perbaikan `GROUP BY` & `dateStrings` TiDB (Issue #12) |
| API walk-in dan validasi | Sebagian | Halaman penuh Mobile & form Desktop siap; validasi `validate.middleware.js` menunggu fix Issue #12 |
| Form pesanan bersama untuk 25-50 item | Belum terverifikasi | Performa dan komponen bersama belum diuji pada volume tersebut |
| Desain responsif | Sebagian | Desktop & Mobile sudah ditata; perlu tabel QA manual 360/768/1280 px |
| Deployment awal login dan pesanan online | Belum | Belum ada Dockerfile, compose, atau deployment publik |
| Data labeling dan data dictionary | Sebagian | Repo `sabana-data` berisi 750 chat sintetis (`PR #1`); `data_dictionary.md`, label, & notebook belum ada |
| Preprocessing data AI | Belum | Repo `sabana-ai` baru berisi 3 dokumen desain; kode FastAPI belum ada |
| Kontrak API final | Selesai | `openapi.app.yaml` dan `openapi.ai-service.yaml` tersedia di `sabana-docs` |
| Skema, migrasi, dan seed | Sebagian | DB aktif di TiDB Cloud `sabana_db` (48 item, 8 kategori, 6 akun); file SQL skema+seed belum diekspor ke repo |
| Aturan Git/GitHub | Sebagian | PR #4–#11 merged, CI minimal FE (`.github/workflows/frontend-ci.yml`) ditambahkan, Issue #12 dibuka; GitHub Free private belum mendukung branch protection |

## Risiko dan Blocker

1. **4 bug kompatibilitas TiDB & response envelope di `backend/`.** Sudah terdokumentasi di Issue [#12](https://github.com/asah-capstone-sabana-adv/sabana-web/issues/12) dan `docs/BACKEND_TIDB_HANDOFF.md` untuk dieksekusi tim BE (isu `env.jwtSecret` sudah terselesaikan di `env.js`).
2. **Skema & seed SQL belum ada di repo.** DB baru hidup di TiDB Cloud sehingga setup lokal belum sepenuhnya *reproducible*.
3. **Deployment awal belum ada.** Belum ada Dockerfile, compose, atau URL aplikasi online.
4. **Keputusan katalog AI (Push vs Pull) perlu difinalkan bersama tim AI/DS.** Kontrak `openapi.ai-service.yaml` dan `backend/src/services/chat.service.js` sudah memakai pola **Push** (`POST /v1/extract-order` mengirim `catalog`); disarankan mempertahankan pola Push.
5. **Repo private GitHub Free belum bisa memakai branch protection.** CI `.github/workflows/frontend-ci.yml` menjadi gerbang verifikasi otomatis pada PR.
6. **Pengembalian belum atomik.** FE mencatat status `Dikembalikan` lalu condition records secara terpisah; kegagalan sebagian hanya bisa di-retry dan belum dijamin konsisten oleh server.
7. **Belum ada endpoint riwayat kondisi, discard/afkir, atau transisi stok di `contractServer.ts`.** Tombol afkir dinonaktifkan dan smoke transisi stok belum bisa diperluas.

## Prioritas 3 Hari Berikutnya

1. Commit dan push contract smoke, fix 401, branding SVG, dedupe tombol mobile, dan hardening alur pesanan P0 ke PR #2.
2. Jalankan manual UI smoke login, items, orders, walk-in, serah terima, dan pengembalian; catat perbedaan perilaku nyata versus contract smoke.
3. Siapkan skeleton backend: login/sesi, `GET /items`, `GET /orders`, detail pesanan, dan update status.
4. Siapkan skema database, migrasi, dan seed master katalog.
5. Tambahkan CI minimal (lint, test, build) dan sepakati cara proteksi branch di GitHub Free.
6. Selesaikan keputusan katalog AI sebelum membuat kontrak `openapi.ai-service.yaml`.
7. Siapkan deployment awal frontend dan backend agar target “login dan pesanan online” dapat diuji.

## Catatan Status (19 November 2026)

- Branch `main` telah menggabungkan PR #4 (`backend/` Express 11 route modules), PR #5 (Integrasi Full-Stack Frontend ↔ Backend Express ↔ TiDB Cloud `sabana_db` + sinkronisasi 48 item & 8 kategori), PR #6 (Perbaikan UI/UX & workflow Desktop setara Mobile + 3 foto studio), PR #7 (32 foto produk studio unik `#f3efe6`, pemetaan `SABANA_DB_CODE_TO_EQ_ID`, & logo resmi `sabana-logo.svg`), PR #8 (Tipografi brand `Nasalization`/`Audiowide` + `Montserrat` & header dinamis per halaman), PR #9 (*Full-width* search bar ala WhatsApp pada **Kelola Pesanan** & **Kelola Stock**), dan PR #10 (Halaman penuh **Tambah Pesanan** di Mobile).
- **Verifikasi Terbaru**:
  - `npm run lint --prefix frontend` (`tsc --noEmit`): **0 error**.
  - `npm test --prefix frontend`: **76/76 unit & contract tests lulus**.
  - `npm run build --prefix frontend`: **Sukses** (`vite build`).
- **Perapian Direktori**:
  - Menghapus 7 file gambar uji coba/duplikat yang sudah tidak terpakai di `frontend/public/assets/products/` (`tenda_test.png`, `sleeping_bag_test.png`, `tenda.png`, `sleeping_bag.png`, `carrier.png`, `matras.png`, `kompor.jpg`), menyisakan tepat 48 file aset foto katalog studio `.jpg` yang aktif.
- **Catatan Update Sesi Malam (19 November 2026 — PR #13–#26):**
  - **PR #13:** CI minimal `.github/workflows/frontend-ci.yml`, `docs/BACKEND_TIDB_HANDOFF.md`, sinkronisasi `PROGRESS.md` & `ROADMAP.md`, dan fix warning `@font-face` `Nasalization`.
  - **PR #14:** Regenerasi 3 foto studio (`sekop_lipat.jpg`, `gaiter_sepatu.jpg`, `tiang_flysheet.jpg`).
  - **PR #15:** *Code-splitting* (`vite build` 0 warning) & timeline `Riwayat Status` pada kartu pesanan Mobile.
  - **PR #16–#20:** Sinkronisasi stok `Siap`/`Ambil` dari pesanan aktif (`syncDetailedStocksWithOrders`), desain ulang laci **Kelola** tanpa duplikasi, tombol ikon `PackagePlus` dengan tooltip `Tambah Alat`, serta `/unslop` halaman **Kelola Stock** (skala `4px`, *nested radius*, tag tabular).
  - **PR #21–#23:** `/unslop` halaman **Profil Pegawai** (hapus menu pelanggan/lacak resi, tambah **Edit Nama** tersimpan di sesi perangkat, dan footer copyright `Sabana Adventure · Penyewaan Alat Outdoor Yogyakarta` / `© 2026 Capstone Project Team A26-CS204`).
  - **PR #24–#26:** Penerapan **Mode Gelap / Terang / Sistem** Tahap 1 (fondasi `utils/theme.ts`, skrip anti-flash `index.html`, palet *Warm Charcoal & Pine*, kontrol di Profil Pegawai, `/unslop tema gelap`, & perbaikan kontras pop-up loading/toast).
  - **PR #27–#28:** Integrasi komponen **shadcn/ui** (`Button`, `Input`, `Label`, `Card`, `Badge`, `Table`, `Select`, `Dialog`, `Sheet`, `DropdownMenu`, `Tooltip`, `Progress`, `Sonner`), upgrade LoginForm & tabel Product/Master Data + Desktop Theme Switcher, default **Mode Gelap**, navbar mobile `.glass3d` + kapsul highlight aktif, sticky Header/Hero Beranda, & perbaikan kontras Rekap Harian.
  - **Update Lanjutan (20–21 November 2026):**
    - Menambahkan komponen **shadcn/ui Chart** (`Recharts`) untuk `StockDistributionPieChart` (Master Data) dan `RevenueInsightBarChart` (Business Insight ala *Contribution History* + bento metric cards), serta `Alert` (`alert.tsx`) untuk banner status & notifikasi.
    - Menyeragamkan tombol aksi **Kelola Pesanan** (`Batal`, `Siapkan`, `Serah Terima`, `Inspeksi Pengembalian`) di Mobile & Desktop dengan shadcn `Button`.
    - Implementasi **PWA (Progressive Web App)**: `manifest.webmanifest`, ikon PNG (`192`, `512`, `maskable`, `apple-touch-icon`), `sw.js` (*Network-Only* untuk `/api/*`, *Stale-While-Revalidate* untuk aset statis), helper `utils/pwa.ts` + `pwa.test.ts` (**83/83 test lulus**), menu **Aplikasi PWA** di Profil, serta banner Offline/Update.
    - **Deployment Vercel & Auto-Deploy**:
      - Konfigurasi `frontend/vercel.json` dengan OWASP Security Headers (`nosniff`, `DENY`, `strict-origin`, `Permissions-Policy`), SPA rewrite rules (`/((?!assets/|icons/|sabana|favicon|manifest|sw\\.js).*) -> /index.html`), PWA cache invalidation (`Cache-Control: public, max-age=0, must-revalidate` untuk `/sw.js` & `/manifest.webmanifest`), serta immutable asset caching (`assets/(.*)`).
      - Workflow GitHub Actions CI & Vercel Auto-Deploy (`.github/workflows/frontend-deploy.yml`) untuk verifikasi otomatis (lint, 83 tests, build) dan auto-deploy ke Vercel Production saat branch `main` di-update via PR.
      - Dokumentasi lengkap di `docs/VERCEL_DEPLOY.md` dan `frontend/.env.example`.
  - **Status BE & Issue #12:** Perbaikan Faris di `main` (`database.js`, `item.service.js`, `operational.service.js`, `order.service.js`, `auth.controller.js`, `validate.middleware.js`) sudah diverifikasi live **tanpa shim**; Issue #12 resmi ditutup.
