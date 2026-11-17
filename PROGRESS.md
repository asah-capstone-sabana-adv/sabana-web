# Progres Proyek Sabana Adventure

Snapshot: **17 November 2026**
Branch: `fs-02-contract-foundation` (PR #2)
Status: sinkronisasi P0/P1, contract smoke HTTP lokal, dan branding `sabana.svg` selesai; backend, database, deployment, dan kesiapan AI/data belum tersedia.

## Ringkasan Minggu 1

**Kesiapan target Minggu 1: 31%**

Angka ini adalah estimasi berbobot terhadap output Minggu 1 (20-27 November 2026), bukan persentase jam kerja. Frontend lokal sudah cukup maju, tetapi backend, database/seed, deployment, serta kesiapan AI/data belum tersedia.

| Area | Bobot | Capaian | Kontribusi | Bukti |
| --- | ---: | ---: | ---: | --- |
| Frontend Minggu 1 | 25% | 80% | 20,00% | Login, daftar/detail/update status pesanan, form walk-in, katalog publik, dan API client tersedia; diuji mock + contract smoke HTTP lokal |
| Backend API Minggu 1 | 30% | 5% | 1,50% | Kontrak tersedia, tetapi belum ada kode backend |
| Database, migrasi, seed | 10% | 0% | 0,00% | Belum ada skema SQL, migrasi, atau seed |
| Persiapan AI dan data | 15% | 5% | 0,75% | Baru ada dokumen desain; belum ada data berlabel/preprocessing |
| Kontrak dan repo | 10% | 80% | 8,00% | `openapi.app.yaml` 21 path dan repo tersedia; kontrak AI dan aturan branch belum lengkap |
| Integrasi, CI, deployment, QA | 10% | 5% | 0,50% | Belum ada compose/CI/deploy; 60 test lulus, termasuk 10 contract smoke HTTP lokal |
| **Total** | **100%** |  | **30,75% -> 31%** |  |

Persentase belum dinaikkan ke 32% karena manual UI smoke dan integrasi backend nyata belum dijalankan.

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

## Contract Smoke HTTP Lokal

- Test `frontend/src/api/contractSmoke.test.ts` menjalankan `apiClient` nyata terhadap server `node:http` lokal, bukan memanggil mock module.
- Cakupan 10 test: login gagal tanpa clear session, login sukses + Bearer token, 401 pada endpoint terproteksi, item aktif/nonaktif + `capacity`, stock conditions, create item tanpa `is_active`, filter orders + collateral/status history, create walk-in, transisi status + condition records, dan transisi status invalid.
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

- `npm run lint`: lulus tanpa error.
- `npm run test:contract`: **10/10 test lulus**.
- `npm test`: **60/60 test lulus** (50 test mock + 10 contract smoke).
- `npm run build`: berhasil.
- Peringatan build yang tersisa: ukuran bundle >500 kB dan dynamic import mock yang juga diimpor statis.
- Manual UI smoke login/items/orders/walk-in belum dijalankan; belum ada uji integrasi ke backend nyata.

## Sisa Pekerjaan Kontrak

- `meta.catalog_version` sudah ditambahkan ke tipe `ItemListResponse`, tetapi belum dipakai untuk invalidasi katalog AI.
- `status_history` sudah terbaca di view-model, tetapi belum ditampilkan pada layar detail pesanan.
- `loadItems` membaca maksimal 100 item aktif dan 100 item nonaktif; pagination lebih dari batas itu belum ditangani.
- Quick action nonaktifkan alat masih stub, dan Business Insight masih placeholder.

## Checklist Target Minggu 1

| Target | Status | Catatan |
| --- | --- | --- |
| API login dan sesi | Sebagian | Layar login, validasi, dan auth client lolos contract smoke; endpoint backend belum ada |
| API daftar alat | Sebagian | Client dan layar inventaris lolos contract smoke; backend belum ada |
| Layar pesanan masuk | Selesai di mock | Daftar, filter, detail, dan update status tersedia |
| API pesanan: daftar, detail, status, batal | Sebagian | Wrapper frontend lolos contract smoke; backend belum ada |
| API walk-in dan validasi | Sebagian | Form walk-in dan wrapper API lolos contract smoke; validasi server nyata belum ada |
| Form pesanan bersama untuk 25-50 item | Belum terverifikasi | Performa dan komponen bersama belum diuji pada volume tersebut |
| Desain responsif | Belum terverifikasi | Perlu uji perangkat dan breakpoint |
| Deployment awal login dan pesanan online | Belum | Belum ada backend, Docker, atau deployment |
| Data labeling dan data dictionary | Belum | Repo `sabana-data` baru berisi README |
| Preprocessing data AI | Belum | Repo `sabana-ai` baru berisi dokumen desain |
| Kontrak API final | Sebagian | Kontrak aplikasi tersedia; `openapi.ai-service.yaml` belum ada |
| Skema, migrasi, dan seed | Belum | Belum ada artefak database |
| Aturan Git/GitHub | Sebagian | Repo tersedia dan PR #2 sudah dibuka; belum ada review, CI, issue, atau proteksi branch |

## Risiko dan Blocker

1. **Backend belum ada.** Semua endpoint Minggu 1 masih berupa kontrak dan client frontend.
2. **Database dan seed belum ada.** Item, pesanan, kondisi, dan data uji belum memiliki sumber nyata.
3. **Deployment awal belum ada.** Belum ada Dockerfile, compose, CI, atau URL aplikasi online.
4. **Arsitektur katalog AI belum final.** Project Plan menyebut backend mengirim daftar alat ke AI; dokumen AI menyebut AI menarik daftar alat dari backend.
5. **Kontrak AI belum tersedia.** `sabana-docs/contracts/openapi.ai-service.yaml` belum ada.
6. **Repo private GitHub Free belum bisa memakai branch protection.** Perlu upgrade, repo publik, atau kontrol manual.
7. **Belum ada CI/review.** PR #2 belum memiliki status check atau review.
8. **Frontend belum diuji ke backend nyata.** Contract smoke memakai server lokal; manual UI smoke dan integrasi nyata belum dijalankan.

## Prioritas 3 Hari Berikutnya

1. Commit dan push contract smoke, fix 401, branding SVG, dan dedupe tombol mobile ke PR #2.
2. Jalankan manual UI smoke login, items, orders, dan walk-in; catat perbedaan perilaku nyata versus contract smoke.
3. Siapkan skeleton backend: login/sesi, `GET /items`, `GET /orders`, detail pesanan, dan update status.
4. Siapkan skema database, migrasi, dan seed master katalog.
5. Tambahkan CI minimal (lint, test, build) dan sepakati cara proteksi branch di GitHub Free.
6. Selesaikan keputusan katalog AI sebelum membuat kontrak `openapi.ai-service.yaml`.
7. Siapkan deployment awal frontend dan backend agar target “login dan pesanan online” dapat diuji.

## Catatan Status

- Branch `fs-02-contract-foundation` dan PR #2 sudah ada; PR #2 terbuka tanpa review/CI.
- Commit lanjutan mencakup contract smoke, fix 401 login, favicon/logo SVG, dan dedupe tombol mobile.
- Folder liar `src/` di root belum termasuk perubahan dan jangan di-commit tanpa keputusan.
- Manual UI smoke dan integrasi backend nyata masih menjadi pekerjaan berikutnya.
