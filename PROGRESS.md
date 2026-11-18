# Progres Proyek Sabana Adventure

Snapshot: **18 November 2026**
Branch: `main` (merged `fs-02-contract-foundation` + PR #3 `backend-express`)
Status: UI Desktop & Mobile selaras `Diagram sistem.pdf`, Unslop polish, Hybrid Mock Mode per-modul, dan perapian direktori (`docs/`) selesai; Backend `backend/` sudah memiliki modul Auth Login (`POST /api/v1/auth/login`, `/me`, `/logout`), sedangkan modul Produk & Pesanan Minggu 1 sedang dalam pengerjaan di lokal tim BE.

## Ringkasan Minggu 1

**Kesiapan target Minggu 1: 38%**

Angka ini adalah estimasi berbobot terhadap output Minggu 1 (20-27 November 2026). Frontend sudah siap untuk integrasi bertahap melalui Hybrid Mock Mode; Backend sudah memiliki fondasi Express + Auth JWT, sementara endpoint Produk, Pesanan, database seed, deployment, dan layanan AI masih dalam progres.

| Area | Bobot | Capaian | Kontribusi | Bukti |
| --- | ---: | ---: | ---: | --- |
| Frontend Minggu 1 | 25% | 90% | 22,50% | Desktop & Mobile selaras `Diagram sistem.pdf`, Hybrid Mock Mode per-modul (`env.ts`), Unslop polish, 75/75 unit test lulus |
| Backend API Minggu 1 | 30% | 20% | 6,00% | `backend/` (PR #3) tersedia untuk `health` & `auth` (`/api/v1/auth/*`); modul produk & pesanan on progress di lokal BE |
| Database, migrasi, seed | 10% | 0% | 0,00% | Skema SQL, migrasi, dan seed belum masuk repo |
| Persiapan AI dan data | 15% | 5% | 0,75% | Baru ada dokumen desain; belum ada data berlabel/preprocessing |
| Kontrak dan repo | 10% | 85% | 8,50% | `openapi.app.yaml` 21 path, repo dirapikan (`docs/`), `src/` duplikat root dibersihkan |
| Integrasi, CI, deployment, QA | 10% | 5% | 0,50% | Belum ada compose/CI/deploy; 75 test lulus + Vite build bersih |
| **Total** | **100%** |  | **38,25% -> 38%** |  |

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

- `npm run lint`: lulus tanpa error.
- `npm run test:contract`: **10/10 test lulus** (9 skenario + parent).
- `npm test`: **74/74 test lulus** (65 top-level + 9 skenario contract smoke).
- `npm run build`: berhasil.
- Peringatan build yang tersisa: ukuran bundle >500 kB dan dynamic import mock yang juga diimpor statis.
- Manual UI smoke login/items/orders/walk-in dan uji perangkat mobile belum dijalankan; belum ada uji integrasi ke backend nyata.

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
9. **Pengembalian belum atomik.** FE mencatat status `Dikembalikan` lalu condition records secara terpisah; kegagalan sebagian hanya bisa di-retry dan belum dijamin konsisten oleh server.
10. **Belum ada endpoint riwayat kondisi, discard/afkir, atau transisi stok di `contractServer.ts`.** Tombol afkir dinonaktifkan dan smoke transisi stok belum bisa diperluas.

## Prioritas 3 Hari Berikutnya

1. Commit dan push contract smoke, fix 401, branding SVG, dedupe tombol mobile, dan hardening alur pesanan P0 ke PR #2.
2. Jalankan manual UI smoke login, items, orders, walk-in, serah terima, dan pengembalian; catat perbedaan perilaku nyata versus contract smoke.
3. Siapkan skeleton backend: login/sesi, `GET /items`, `GET /orders`, detail pesanan, dan update status.
4. Siapkan skema database, migrasi, dan seed master katalog.
5. Tambahkan CI minimal (lint, test, build) dan sepakati cara proteksi branch di GitHub Free.
6. Selesaikan keputusan katalog AI sebelum membuat kontrak `openapi.ai-service.yaml`.
7. Siapkan deployment awal frontend dan backend agar target “login dan pesanan online” dapat diuji.

## Catatan Status (18 November 2026)

- Branch `main` telah menggabungkan `fs-02-contract-foundation` dan PR #3 `backend-express`.
- Folder sisa `src/` & `dist/` di root sudah dibersihkan; dokumen referensi dirapikan ke `docs/`.
- Hybrid Mock Mode per-modul siap dipakai (`VITE_USE_MOCK=true` + `VITE_USE_MOCK_AUTH=false` untuk menguji Auth real ke `backend/` sementara Produk & Pesanan memakai mock).
- Catatan koordinasi BE: `backend/src/services/auth.service.js` dan `backend/src/middlewares/auth.middleware.js` masih merujuk `env.jwtSecret` alih-alih `env.jwt.secret` dari `backend/src/config/env.js`.
