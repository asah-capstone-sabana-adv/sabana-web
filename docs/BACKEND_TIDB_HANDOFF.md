# Handoff Perbaikan Backend TiDB Cloud & Skema DB (Untuk Tim BE)

Dokumen ini merangkum 4 temuan bug kompatibilitas TiDB Cloud & *response envelope* saat uji integrasi live (`VITE_USE_MOCK=false`) pada `backend/src/` di branch `main`, serta langkah ekspor skema DB agar setup lokal tim bersifat *reproducible*.

Issue pelacakan: https://github.com/asah-capstone-sabana-adv/sabana-web/issues/12

---

## 1. 4 Perbaikan Backend (`backend/src/`)

### 1.1 `backend/src/middlewares/validate.middleware.js:53`
Route module memakai `const { validate } = require('../middlewares/validate.middleware');`, sedangkan file middleware saat ini mengekspor `module.exports = validate;`. Akibatnya `validate` bernilai `undefined` saat registrasi route.

```js
// Sesudah:
validate.validate = validate;
module.exports = validate;
```

### 1.2 `backend/src/controllers/auth.controller.js:8`
`backend/src/utils/response.js:6` menerima parameter objek `{ statusCode, message, data }`, bukan argumen posisional. Pemanggilan saat ini menyebabkan field `data` (`token`, `user`) tidak ikut terkirim pada `POST /api/v1/auth/login`.

```js
// Sebelum:
return success(res, result, 200, 'Login berhasil');

// Sesudah:
return success(res, { statusCode: 200, message: 'Login berhasil', data: result });
```

### 1.3 `backend/src/services/item.service.js:59`
TiDB Cloud menolak `ORDER BY id_kategori` bila kolom tersebut tidak tercantum bersama `SELECT DISTINCT`.

```js
// Sebelum:
const query = 'SELECT DISTINCT nama_kategori FROM kategori ORDER BY id_kategori ASC';

// Sesudah:
const query = 'SELECT nama_kategori FROM kategori ORDER BY id_kategori ASC';
```

### 1.4 `backend/src/config/database.js`, `order.service.js:281`, & `operational.service.js:60,68,76,84`
- **`database.js`**: Tambahkan `dateStrings: ['DATE']` pada kedua `poolConfig` (`config.db.url` dan konfigurasi host terpisah) agar kolom `DATE` tidak diubah menjadi objek `Date` JS (yang membuat `String(r.tanggal_ambil).slice(0, 10)` menjadi `"Sat Dec 12"` alih-alih `"2026-12-12"`).
- **`order.service.js:281` & `operational.service.js:60,68,76,84`**: Query `GROUP BY p.id_pesanan` yang memilih kolom non-agregat gagal pada mode default `ONLY_FULL_GROUP_BY` TiDB Cloud. Cantumkan seluruh kolom non-agregat pada `GROUP BY` (atau gunakan `ANY_VALUE(...)`).

---

## 2. Rekomendasi Ekspor Skema & Seed (P0-B)

Agar anggota tim dapat menyalakan database lokal tanpa bergantung penuh pada satu instance TiDB Cloud:
1. Ekspor DDL tabel dari TiDB Cloud (`SHOW CREATE TABLE kategori;`, `alat;`, `pegawai;`, `pelanggan;`, `pesanan;`, `item_pesanan;`, dll.) ke `backend/database/schema.sql`.
2. Simpan data master awal (8 kategori, 48 item katalog, serta contoh akun pegawai dengan password placeholder/dev yang jelas) ke `backend/database/seed.sql` tanpa kredensial/hash produksi.

---

## 3. Catatan Arsitektur Katalog AI (Push vs Pull — P1-C)

- **Kondisi aktual di `sabana-web` & `sabana-docs`:**
  - `sabana-docs/contracts/openapi.ai-service.yaml` mendefinisikan `POST /v1/extract-order` dengan payload `{ chat_text, catalog_version, catalog }`.
  - `backend/src/services/chat.service.js:54` **sudah mengimplementasikan** pemanggilan tersebut beserta header `X-API-Key` dan `X-Request-ID`.
- **Rekomendasi:** Pertahankan pola **Push** sesuai kontrak `openapi.ai-service.yaml` agar `sabana-ai` tetap *stateless*, tidak perlu menyimpan kredensial/endpoint balik ke backend, dan langsung selaras dengan `chat.service.js` yang sudah ada.
