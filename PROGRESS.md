# Progres Proyek Sabana Adventure

Snapshot: **17 November 2026**
Branch lokal: `fs-02-contract-foundation`
Commit dasar: `7f72de0` (`origin/main`)
Status: sinkronisasi P0/P1 selesai; backend, database, deployment, dan kesiapan AI/data belum tersedia.

## Ringkasan Minggu 1

**Kesiapan target Minggu 1: 31%**

Angka ini adalah estimasi berbobot terhadap output Minggu 1 (20-27 November 2026), bukan persentase jam kerja. Frontend lokal sudah cukup maju, tetapi backend, database/seed, deployment, serta kesiapan AI/data belum tersedia.

| Area | Bobot | Capaian | Kontribusi | Bukti |
| --- | ---: | ---: | ---: | --- |
| Frontend Minggu 1 | 25% | 80% | 20,00% | Login, daftar/detail/update status pesanan, form walk-in, katalog publik, dan API client tersedia; baru diuji dengan mock |
| Backend API Minggu 1 | 30% | 5% | 1,50% | Kontrak tersedia, tetapi belum ada kode backend |
| Database, migrasi, seed | 10% | 0% | 0,00% | Belum ada skema SQL, migrasi, atau seed |
| Persiapan AI dan data | 15% | 5% | 0,75% | Baru ada dokumen desain; belum ada data berlabel/preprocessing |
| Kontrak dan repo | 10% | 80% | 8,00% | `openapi.app.yaml` 21 path dan repo tersedia; kontrak AI dan aturan branch belum lengkap |
| Integrasi, CI, deployment, QA | 10% | 5% | 0,50% | Belum ada compose/CI/deploy; 50 test mock lulus |
| **Total** | **100%** |  | **30,75% -> 31%** |  |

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

## Verifikasi

- `npm run lint`: lulus tanpa error.
- `npm test`: **50/50 test lulus**.
- `npm run build`: berhasil.
- Peringatan build yang tersisa: ukuran bundle >500 kB dan dynamic import mock yang juga diimpor statis.
- Semua pengujian masih memakai mock; belum ada uji integrasi ke backend nyata.

## Sisa Pekerjaan Kontrak

- `meta.catalog_version` sudah ditambahkan ke tipe `ItemListResponse`, tetapi belum dipakai untuk invalidasi katalog AI.
- `status_history` sudah terbaca di view-model, tetapi belum ditampilkan pada layar detail pesanan.
- `loadItems` membaca maksimal 100 item aktif dan 100 item nonaktif; pagination lebih dari batas itu belum ditangani.
- Quick action nonaktifkan alat masih stub, dan Business Insight masih placeholder.

## Checklist Target Minggu 1

| Target | Status | Catatan |
| --- | --- | --- |
| API login dan sesi | Sebagian | Layar login, validasi, dan auth client selesai; endpoint backend belum ada |
| API daftar alat | Sebagian | Client dan layar inventaris selesai; backend belum ada |
| Layar pesanan masuk | Selesai di mock | Daftar, filter, detail, dan update status tersedia |
| API pesanan: daftar, detail, status, batal | Sebagian | Wrapper frontend selesai; backend belum ada |
| API walk-in dan validasi | Sebagian | Form walk-in selesai di mock; validasi server belum ada |
| Form pesanan bersama untuk 25-50 item | Belum terverifikasi | Performa dan komponen bersama belum diuji pada volume tersebut |
| Desain responsif | Belum terverifikasi | Perlu uji perangkat dan breakpoint |
| Deployment awal login dan pesanan online | Belum | Belum ada backend, Docker, atau deployment |
| Data labeling dan data dictionary | Belum | Repo `sabana-data` baru berisi README |
| Preprocessing data AI | Belum | Repo `sabana-ai` baru berisi dokumen desain |
| Kontrak API final | Sebagian | Kontrak aplikasi tersedia; `openapi.ai-service.yaml` belum ada |
| Skema, migrasi, dan seed | Belum | Belum ada artefak database |
| Aturan Git/GitHub | Sebagian | Repo tersedia; belum ada review, CI, issue, atau proteksi branch |

## Risiko dan Blocker

1. **Backend belum ada.** Semua endpoint Minggu 1 masih berupa kontrak dan client frontend.
2. **Database dan seed belum ada.** Item, pesanan, kondisi, dan data uji belum memiliki sumber nyata.
3. **Deployment awal belum ada.** Belum ada Dockerfile, compose, CI, atau URL aplikasi online.
4. **Arsitektur katalog AI belum final.** Project Plan menyebut backend mengirim daftar alat ke AI; dokumen AI menyebut AI menarik daftar alat dari backend.
5. **Kontrak AI belum tersedia.** `sabana-docs/contracts/openapi.ai-service.yaml` belum ada.
6. **Repo private GitHub Free belum bisa memakai branch protection.** Perlu upgrade, repo publik, atau kontrol manual.
7. **Belum ada CI/review.** PR sebelumnya merge tanpa check dan tanpa review.
8. **Frontend belum diuji ke backend nyata.** Status mock tidak sama dengan kesiapan integrasi.

## Prioritas 3 Hari Berikutnya

1. Commit dan push branch `fs-02-contract-foundation`, lalu buka PR dengan ringkasan P0/P1 dan hasil 50 test.
2. Siapkan skeleton backend: login/sesi, `GET /items`, `GET /orders`, detail pesanan, dan update status.
3. Siapkan skema database, migrasi, dan seed master katalog.
4. Tambahkan CI minimal (lint, test, build) dan sepakati cara proteksi branch di GitHub Free.
5. Selesaikan keputusan katalog AI sebelum membuat kontrak `openapi.ai-service.yaml`.
6. Siapkan deployment awal frontend dan backend agar target “login dan pesanan online” dapat diuji.

## Catatan Status

- Working tree: 37 file berubah, 10 untracked, 1 file terhapus, belum ada commit pada `fs-02`.
- Branch `fs-02-contract-foundation` belum ada di remote.
- Folder liar `src/` di root belum termasuk perubahan dan jangan di-commit tanpa keputusan.
- Perubahan favicon (`sabanaicon.jpg` ke `sabana.svg`) belum terkait kontrak dan sebaiknya dipisahkan saat commit.
