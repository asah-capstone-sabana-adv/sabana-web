# Panduan & Template Dokumen Project Brief (Asah 2026)

Sumber: **Dokumen Project Brief — Asah 2026 led by Dicoding supported by GoTo**.  
Bobot penilaian tim: **45%** (porsi terbesar dari nilai tim).

---

## 0. Aturan Format & Pengumpulan
- **Fungsi**: Laporan hasil proyek **aktual** yang sudah dikembangkan dan diuji secara internal (bukan mengulang rencana).
- **Format**: Font **Inter ukuran 12**, spasi **1,5**, format **PDF**.
- **Nama file**: `[Asah 2026] Project Brief - A26-CS204.pdf`.
- **Waktu pengumpulan**: Sebelum pelaksanaan demo resmi kepada UMKM (tenggat final deliverable: **20 Desember 2026 pukul 23.59 WIB**).
- **Tautan**: Semua link eksternal (Google Docs/Sheets, Notebook, Repo, Slide, Video) wajib diatur **"Anyone with the link" → Viewer**.
- **Kerapian**: Hapus deskripsi petunjuk pengisian dan hilangkan warna highlight sebelum dikumpulkan; pertahankan judul bagian & struktur tabel.
- **Efisiensi**: Penjelasan teknis yang sudah ada di `README`, notebook, atau sheet pengujian tidak perlu disalin ulang — tuliskan hasil utamanya lalu tautkan langsung ke bagian bukti yang relevan.

---

## 1. Identitas Proyek
- **ID Tim**: `A26-CS204`
- **Nama UMKM**: `Sabana Adventure Jombor`
- **Nama Produk dan Judul Use Case**: *Pencatatan Pesanan Sewa Terpusat dan Rekap Harian untuk Mempercepat Pelayanan pada Sabana Adventure Jombor*
- **Dokumen Use Case**: `[Tautan Google Docs]`
- **Dokumen Project Plan**: `[Tautan]`
- **Advisor**: `[ID - Nama - Tanggal mentoring]`
- **Anggota Tim** *(satu baris per anggota: `ID peserta - Nama - Learning path - Aktif/Tidak Aktif`)*:
  - `FS223B6Y0576 - Fariz Husain Albar - AI Full-Stack Developer - Aktif`
  - `FS223B6Y0102 - Ahmad Na'im - AI Full-Stack Developer - Aktif`
  - `DS228B6Y1083 - Muhammad Akbar Pradana - Data Science Specialist - Aktif`
  - `DS183B6Y1343 - Naufal Atmaja Faadihilah - Data Science Specialist - Aktif`
  - `AE008B6Y0019 - Abyan Raditya Raka Pasha - Next-Gen AI Engineer - Aktif`
  - `AE183B6Y0192 - Andri Laksono - Next-Gen AI Engineer - Aktif`

---

## 2. Ringkasan Hasil Proyek (Maksimal 250 Kata)
Susun narasi yang mudah dipahami pembaca tanpa membuka kode, mencakup:
1. Masalah utama UMKM & pengguna utama solusi (pegawai toko Sabana Adventure Jombor).
2. Alur kerja sebelumnya (pesanan WhatsApp & walk-in dicatat manual dua kali di buku booking & nota rangkap).
3. Solusi & fitur utama yang benar-benar dibuat oleh **Full-Stack**, **Gen AI**, dan **Data Science**.
4. Hasil utama pengujian internal (bedakan tegas antara **hasil yang sudah dibuktikan** dan **manfaat yang masih berupa harapan**, karena dampak bisnis belum diukur sebelum implementasi nyata).

---

## 3. Status Akhir dan Perubahan Proyek
Tabel perbandingan rencana pada *Project Plan* vs kondisi akhir:

| Fitur / hasil kerja | Target awal / indikator selesai | Status dan bukti | Perubahan / kendala |
| --- | --- | --- | --- |
| Contoh format | Rujuk indikator di Project Plan | `Selesai` / `Sebagian Selesai` / `Belum Selesai` + tautan bukti | Perubahan, alasan, konfirmasi PIC UMKM / `Tidak ada` |

> **Catatan**: Semua fitur yang ditetapkan tim sebagai **wajib** di Project Plan tetap harus dilaporkan statusnya.

---

## 4. Checklist Teknis dan Bukti (Acuan: Checklist Tech Stack)
Tabel gabungan checklist & bukti:
- Cantumkan **seluruh item Main Quest** dari ketiga learning path (**Full-Stack**, **Gen AI**, **Data Science**).
- Untuk **Side Quest**, cantumkan **hanya item yang dikerjakan**.
- Kolom:
  - `LP / jenis quest`: misal `Full-stack / Main Quest`, `Gen AI / Main Quest`, `Data Science / Main Quest`, atau `Full-stack / Side Quest`.
  - `List Tech Stack`: sesuai dokumen Checklist Tech Stack.
  - `Status`: `Terpenuhi`, `Sebagian`, atau `Belum Terpenuhi`.
  - `Lokasi bukti`: tautan spesifik + nama bagian/menu (misal `README bagian Evaluasi Model`, `aplikasi pada menu Pesanan`, `notebook bagian Cleaning Data`).

---

## 5. Ringkasan Pengujian dan Evaluasi

### A. Tabel Skenario Pengujian
Pilih skenario yang mewakili:
1. Alur utama *end-to-end* (login → catat pesanan / ekstraksi chat → ubah status → rekap harian).
2. Penanganan input salah/kosong (validasi form, jumlah 0, tanggal kembali < tanggal ambil).
3. Kegagalan layanan (AI gagal/lambat → fallback form manual, error jaringan).
4. Kemudahan penggunaan (*usability* oleh anggota tim mengikuti panduan).

| Alur / aspek diuji | Skenario dan hasil diharapkan | Hasil aktual / bukti | Kendala / tindak lanjut |
| --- | --- | --- | --- |
| Contoh format | Tindakan + hasil diharapkan | `Lulus` / `Gagal` + hasil + tautan bukti | Perbaikan & hasil uji ulang / `Tidak ada` |

### B. Evaluasi AI (Narasi Ringkas + Tautan)
- Model/konfigurasi final yang dipilih, nilai metrik evaluasi (pada data uji terpisah), dan alasan pemilihan.
- Keterbatasan model/dataset (misal masih memakai data sintetis/terbatas).
- Tautan langsung ke `README` / notebook bagian **Evaluasi Model** (perbandingan ≥ 2 model/konfigurasi dengan metrik sama).

### C. Hasil Data Science (Narasi Ringkas + Tautan)
- Pertanyaan bisnis yang dijawab, temuan utama, dan rekomendasi.
- Cara tim memverifikasi ketepatan hasil (misal mencocokkan perhitungan notebook dengan angka di dashboard).
- Tautan langsung ke notebook / dokumentasi analisis.

### D. Catatan Pengujian Lengkap
- Tautan ke sheet/dokumen/README pengujian lengkap jika tidak semuanya masuk tabel.

---

## 6. Data yang Digunakan
Satu baris per dataset yang benar-benar dipakai untuk analisis, pelatihan model, atau pengujian:

| Dataset / sumber | Jenis data | Fungsi dalam proyek | Izin / keterbatasan |
| --- | --- | --- | --- |
| Contoh format | `Primer UMKM` / `Publik` / `Dummy / sintetis` | Fungsi (latih model, dashboard, uji alur) | Batasan & izin (tidak boleh klaim data dummy sebagai operasional nyata) |

> **Penting**: Jangan mengunggah data pribadi pelanggan atau informasi sensitif usaha tanpa izin.

---

## 7. Tautan Deliverable dan Petunjuk Akses

| Deliverable | Tautan | Fungsi / petunjuk akses |
| --- | --- | --- |
| **Aplikasi web** | `[Tautan Vercel]` | Alur mencoba fitur utama + mekanisme akses akun demo lewat kanal terbatas (jangan taruh password di dokumen publik!). |
| **Layanan pendukung** | `[Tautan Backend/AI/Dashboard atau Tidak ada]` | Penjelasan fungsi & cara akses. |
| **Repositori proyek** | `[Tautan GitHub]` | Tautan README & lokasi bukti per Learning Path. |
| **Penggunaan produk** | `[Tautan Dokumen Guideline ATAU Video Demo]` | Pilih **salah satu** bentuk (guideline di README/PDF atau video demo). |
| **Video pitching** | `[Tautan YouTube Unlisted]` | Maksimal **10 menit**, wajib tampilkan wajah semua anggota & rekaman penggunaan aplikasi nyata. |
| **Slide presentasi** | `[Tautan Slide — Anyone with the link Viewer]` | Latar belakang, masalah, solusi, demo, hasil uji, keterbatasan, kesimpulan. |
