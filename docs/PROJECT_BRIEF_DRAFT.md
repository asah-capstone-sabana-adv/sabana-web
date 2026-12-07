# Draf Dokumen Project Brief — Tim A26-CS204

> **Catatan Format Pengumpulan**: Salin ke Google Docs template resmi Asah 2026, gunakan font **Inter 12**, spasi **1,5**, hapus petunjuk pengisian & highlight kuning, lalu ekspor ke PDF dengan nama `[Asah 2026] Project Brief - A26-CS204.pdf`.

---

## 1. Identitas Proyek
- **ID Tim**: A26-CS204
- **Nama UMKM**: Sabana Adventure Jombor
- **Nama Produk dan Judul Use Case**: Sabana Adventure Web App — Pencatatan Pesanan Sewa Terpusat dan Rekap Harian untuk Mempercepat Pelayanan pada Sabana Adventure Jombor
- **Dokumen Use Case**: https://docs.google.com/document/d/1f8xwDjdVQ0KrfROp_PPcG4wfMtxNm9aOeixBTxovR-Q/edit?usp=sharing
- **Dokumen Project Plan**: `[Tautan Project Plan tim]`
- **Advisor**: `[ID - Nama Advisor - Tanggal mentoring]`
- **Anggota Tim**:
  - FS223B6Y0576 - Fariz Husain Albar - AI Full-Stack Developer - Aktif
  - FS223B6Y0102 - Ahmad Na'im - AI Full-Stack Developer - Aktif
  - DS228B6Y1083 - Muhammad Akbar Pradana - Data Science Specialist - Aktif
  - DS183B6Y1343 - Naufal Atmaja Faadihilah - Data Science Specialist - Aktif
  - AE008B6Y0019 - Abyan Raditya Raka Pasha - Next-Gen AI Engineer - Aktif
  - AE183B6Y0192 - Andri Laksono - Next-Gen AI Engineer - Aktif

---

## 2. Ringkasan Hasil Proyek *(±185 kata — di bawah batas 250 kata)*
Sabana Adventure Jombor adalah usaha penyewaan alat camping dan outdoor di Sleman yang sebelumnya mencatat pesanan dari WhatsApp dan pelanggan walk-in secara manual dua kali (di buku booking dan nota rangkap), sehingga saat toko ramai pegawai kesulitan menelusuri status pesanan serta rekap harian. Pengguna utama solusi adalah pegawai toko.

Tim mengembangkan aplikasi web terpusat berbasis mobile-first PWA yang menghubungkan Frontend (React, Vite, Tailwind CSS, Axios), Backend REST API (Express, Joi, MySQL/TiDB Cloud), layanan ekstraksi chat AI, serta visualisasi analisis Data Science. Anggota Full-Stack membangun autentikasi pegawai, manajemen pesanan beserta alur status, formulir walk-in, ekstraksi chat WhatsApp, rekap harian, manajemen stok dan kondisi barang, overview, serta katalog pelanggan. Anggota Gen AI membangun model pencocokan dan ekstraksi teks chat menjadi draf pesanan melalui REST API, sedangkan anggota Data Science mengolah data katalog dan pesanan untuk menghasilkan Business Insight.

Pengujian internal menunjukkan alur autentikasi, validasi form, pencatatan pesanan walk-in, transisi status berurutan, konservasi stok, dan ekstraksi chat berjalan sesuai kontrak API (`94/94` uji unit frontend lulus). Analisis Business Insight masih menggunakan kombinasi data simulasi dan uji internal. Solusi diharapkan mempercepat pencatatan dan rekap harian, sedangkan penghematan waktu operasional nyata baru akan diukur saat uji coba bersama UMKM.

---

## 3. Status Akhir dan Perubahan Proyek

| Fitur / hasil kerja | Target awal / indikator selesai | Status dan bukti | Perubahan / kendala |
| --- | --- | --- | --- |
| Autentikasi pegawai | Pegawai dapat login/logout; halaman admin terlindungi sesi; error jelas saat sandi salah. | **Selesai.** Terverifikasi pada `LoginForm.tsx` dan `auth.routes.js`. | Tidak ada. |
| Manajemen pesanan & update status | Pesanan tampil dengan filter & pencarian; status berurutan (`Diajukan/Booking` → `Diambil` → `Dikembalikan` / `Batal`), catat jaminan tanpa foto. | **Selesai.** Terverifikasi pada menu **Pesanan** dan uji kontrak status. | Penamaan status awal di UI disesuaikan ke `Diajukan` / `Disiapkan` mengikuti alur operasional toko. |
| Pesanan walk-in | Simpan ≥ 1 item, hitung total otomatis, tolak input kosong/tidak valid, dukung 25–50 item. | **Selesai.** Form 3-langkah di **Tambah Pesanan** + validasi `orderValidation.ts`. | Dipecah menjadi 3 langkah bertahap di mobile agar nyaman di layar ponsel. |
| Ekstraksi chat WhatsApp (AI) | Teks chat menghasilkan draf pesanan; item meragukan ditandai; fallback manual jika AI gagal. | **Selesai.** Terhubung via `POST /api/v1/chat/extract` (`chat.service.js`), riwayat disimpan ke `riwayat_ekstraksi_ai`. | `[Isi detail deployment layanan AI eksternal jika ada catatan]`. |
| Rekap harian & Overview stok | Rekap per tanggal (`Disiapkan`, `Diambil`, `Kembali`, `Terlambat`) serta ringkasan Total Aset, Disewa, Ready. | **Selesai.** Tersedia di tab **Beranda** (Overview & Rekap Harian). | Tidak ada. |
| Manajemen stok & kondisi barang | Tambah/ubah/nonaktifkan alat; update kondisi (`Ready`, `Dicuci`, `Diperbaiki`, `Rusak`) tanpa merusak riwayat. | **Selesai.** Tersedia di tab **Stok** & detail kondisi stok. | Tidak ada. |
| Business Insight (Data Science) | Visualisasi insight bisnis & estimasi/forecasting tampil di Overview dengan label data sintetis yang jelas. | **Selesai / [Cek status integrasi DS].** Tampil di **Beranda → Insight Bisnis** via `/api/v1/insights`. | Data analisis memakai data simulasi/sampel terlabel. |
| Katalog pelanggan (Tambahan) | Pelanggan melihat alat, estimasi biaya, mengajukan pesanan masuk berstatus `Diajukan`, dan cek resi. | **Selesai.** Tersedia di `/katalog` (`CustomerCatalogModal.tsx`). | Pengecekan stok per tanggal tetap di luar scope sesuai Project Plan. |

---

## 4. Checklist Teknis dan Bukti (Main Quest & Side Quest yang Dikerjakan)

| LP / jenis quest | List Tech Stack | Status | Lokasi bukti |
| --- | --- | --- | --- |
| Full-stack / Main Quest | Menyelesaikan satu masalah UMKM yang jelas untuk pengguna spesifik. | **Terpenuhi** | `README.md`, aplikasi live `https://sabana-adventure.vercel.app` |
| Full-stack / Main Quest | Minimal 2 fitur utama menjawab masalah. | **Terpenuhi** | Menu **Pesanan**, **Tambah Pesanan** (Walk-in & Ekstraksi AI), **Stok**, **Rekap Harian** |
| Full-stack / Main Quest | Memberikan hasil sesuai aksi/input pengguna. | **Terpenuhi** | `frontend/src/utils/orderValidation.ts`, `frontend/src/api/apiContractSmoke.test.ts` |
| Full-stack / Main Quest | Umpan balik jelas saat berhasil, gagal, atau diproses. | **Terpenuhi** | Toast notifikasi, loading spinner, & inline validation di semua form |
| Full-stack / Main Quest | Mudah digunakan pelaku UMKM dengan panduan jelas. | **Terpenuhi** | Panduan di `README.md`, tab **Profil**, & wizard 3-langkah Walk-in |
| Full-stack / Main Quest | Dapat diakses publik online melalui browser termasuk ponsel. | **Terpenuhi** | `https://sabana-adventure.vercel.app` (PWA mobile-first) |
| Full-stack / Side Quest | Arsitektur decoupled (React+Vite+Tailwind+Axios ↔ Express+Joi `/api/v1/*`) & persistent TiDB MySQL. | **Terpenuhi** | `frontend/`, `backend/src/app.js`, `backend/database/schema.sql` |
| Full-stack / Side Quest | Layanan Gen AI diakses lewat Backend, riwayat tersimpan di DB, hasil DS tampil di web. | **Terpenuhi** | `backend/src/services/chat.service.js` (`riwayat_ekstraksi_ai`), `insight.service.js` |
| Gen AI / Main Quest | `[Salin seluruh 7 item Main Quest Gen AI]` | `[Isi]` | `[Tautan README / repo sabana-ai]` |
| Data Science / Main Quest | `[Salin seluruh 7 item Main Quest Data Science]` | `[Isi]` | `[Tautan notebook / repo DS]` |

---

## 5. Ringkasan Pengujian dan Evaluasi

| Alur / aspek diuji | Skenario dan hasil diharapkan | Hasil aktual / bukti | Kendala / tindak lanjut |
| --- | --- | --- | --- |
| Autentikasi & sesi pegawai | Login dengan kredensial valid berhasil; sandi salah ditolak dengan pesan jelas; halaman admin tidak terbuka tanpa token. | **Lulus.** Terverifikasi pada `apiContractSmoke.test.ts` & UI Login. | Tidak ada. |
| Pesanan walk-in & validasi input | Simpan pesanan valid berstatus `Diajukan/Booking`; input nama/WA/kota/metode kosong atau jumlah 0 ditolak dengan pesan jelas. | **Lulus.** Terverifikasi pada `orderValidation.test.ts` & wizard 3-langkah. | Tidak ada. |
| Alur status & konservasi stok | Transisi `Booking → Diambil → Dikembalikan` mencatat jaminan & memperbarui stok `Ready`/`Kotor`/`Rusak`; lompat status ditolak. | **Lulus.** Terverifikasi pada `dashboardLogic.test.ts` & `backend/tests/`. | Tidak ada. |
| Ekstraksi chat AI & fallback | Tempel chat menghasilkan draf dengan penandaan item ragu; jika AI gagal/lambat, pesan error muncul dan form manual tetap dapat diisi. | **Lulus.** Terverifikasi pada `chat.service.js` & `MobileQuickOrderSheet.tsx`. | `[Isi jika ada penyesuaian timeout/error]`. |
| Pengujian unit frontend | Menjalankan `npm run lint`, `npm test`, dan `npm run build` di `frontend/`. | **Lulus.** `tsc --noEmit` 0 error, `94/94` test lulus, `vite build` sukses. | Tidak ada. |

### Evaluasi AI
`[Isi oleh tim Gen AI: model akhir yang dipilih, perbandingan minimal 2 model/konfigurasi pada data uji terpisah dengan metrik yang sama, keterbatasan data sintetis, + tautan README/notebook bagian Evaluasi Model.]`

### Hasil Data Science
`[Isi oleh tim Data Science: pertanyaan bisnis, temuan utama, rekomendasi, verifikasi hitungan notebook vs dashboard, + tautan notebook analisis.]`

### Catatan Pengujian Lengkap
`[Tautan ke README / Google Sheets hasil pengujian internal tim]`

---

## 6. Data yang Digunakan

| Dataset / sumber | Jenis data | Fungsi dalam proyek | Izin / keterbatasan |
| --- | --- | --- | --- |
| Master katalog alat Sabana Adventure (berdasarkan katalog WhatsApp & nota contoh anonim). | Primer UMKM (dianonimkan) + Dummy/Sintetis | Seed data katalog alat, pilihan item di form pesanan, dan acuan pencocokan nama alat AI. | Tidak mencerminkan jumlah stok riil harian toko; identitas pelanggan asli dihapus. |
| Data transaksi & percakapan chat simulasi. | Dummy / Sintetis | Menguji alur pesanan, rekap harian, pelabelan ekstraksi chat AI, dan visualisasi Business Insight. | Bukan data operasional nyata UMKM; analisis belum dapat dijadikan dasar keputusan bisnis final sebelum data riil terkumpul. |

---

## 7. Tautan Deliverable dan Petunjuk Akses

| Deliverable | Tautan | Fungsi / petunjuk akses |
| --- | --- | --- |
| **Aplikasi web** | `https://sabana-adventure.vercel.app` | Buka untuk login pegawai (admin) atau tambahkan `/katalog` untuk halaman katalog pelanggan. Akun demo diberikan lewat kanal terbatas (tidak dicantumkan publik). |
| **Layanan pendukung** | `https://sabana-backend-6g1z.onrender.com/api/v1` | Backend REST API Express (`GET /health` untuk cek status). `[Tambahkan tautan layanan AI / Streamlit jika terpisah]`. |
| **Repositori proyek** | `https://github.com/asah-capstone-sabana-adv/sabana-web` | Kode frontend & backend beserta `README.md`. `[Tambahkan link repo AI & DS jika terpisah]`. |
| **Penggunaan produk** | `[Tautan README bagian Panduan Penggunaan ATAU Video Tutorial]` | Pilih salah satu bentuk (guideline atau video tutorial). |
| **Video pitching** | `[Tautan YouTube Unlisted]` | Maksimal 10 menit, menampilkan wajah seluruh anggota & demo langsung aplikasi. |
| **Slide presentasi** | `[Tautan Google Slides / PDF — Anyone with the link Viewer]` | Materi pendukung presentasi video pitching. |
