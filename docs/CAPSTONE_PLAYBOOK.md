# Asah 2026 Capstone Playbook (Ringkasan Acuan Tim)

Sumber: **Asah 2026 Capstone Playbook** (*led by Dicoding, supported by GoTo*, diperbarui 11 Nov 2026).

---

## 1. Peraturan Umum & Kode Etik
- **Zero Tolerance Plagiarisme**: Wajib membangun proyek dari awal; dilarang menyalin penuh repo lain. Boleh merujuk dan mengimplementasikan ulang dengan pemahaman sendiri.
- **Kode Etik**: Dilarang melibatkan pihak eksternal dalam pengerjaan (sanksi: penonaktifan / tidak lulus).
- **Sumber Data & Library**: Boleh menggunakan API/dataset publik (Kaggle, Satu Data Indonesia, dll.) atau library open-source dengan mencantumkan kutipan/sumber di `README`.
- **Dokumentasi & Keamanan**:
  - Repository GitHub wajib **private**.
  - `README` lengkap: deskripsi proyek, setup environment (`.env.example`), cara menjalankan aplikasi, petunjuk penggunaan, dan tautan model AI (jika ada).
  - **Dilarang keras** mencantumkan credential, API key, password, atau data sensitif/pribadi UMKM atau pelanggan di repo, laporan, maupun video demo.

---

## 2. Timeline, Checkpoint & Aktivitas Wajib

| Tahap / Checkpoint | Periode / Tenggat | Aktivitas & Deliverable |
| --- | --- | --- |
| **Tahap 1: Pendaftaran Tim & UMKM** | 1 – 27 Oktober 2026 | Komposisi tim (6 peserta), wawancara UMKM, kunci 1 use case dengan PIC UMKM. |
| **Tahap 2: Validasi UMKM** | Pengumuman 2 Nov 2026 | Validasi komposisi tim & use case. |
| **Tahap 3 / Checkpoint 1** | 3 – 15 Nov 2026 (23:59 WIB) | Pengumpulan **Project Plan** (`[Asah 2026] Project Plan - [ID Tim]`), **Pakta Integritas**, **Request Advisor**, dan **Logbook Individu** (12–15 Nov). |
| **Hasil Review Project Plan & Advisor** | 19 – 20 Nov 2026 | Pengumuman review Asesor (19 Nov) & penugasan Advisor (20 Nov). Revisi langsung diterapkan pada Project Brief. |
| **Tahap 4: Implementasi & Mentoring** | 19 Nov – 20 Des 2026 | Pengembangan MVP/prototype, pengisian **Working Doc Mentoring**, **1x Sesi Mentoring Wajib** (23 Nov – 13 Des 2026 via Dicoding Mentoring Platform). |
| **Checkpoint 2 (Mid)** | 4 – 6 Des 2026 (23:59 WIB) | **Logbook Individu** (3–6 Des) + **Laporan Kemajuan Individu** (4–6 Des 2026). |
| **Checkpoint 3 & Final Deliverables** | 17 – 21 Des 2026 | **Project Brief + Final Deliverables**: **20 Des 2026 (23:59 WIB)**; **360 Feedback**: 18–21 Des 2026; **Logbook Individu**: 17–21 Des 2026. |
| **Demo & Final Survey UMKM** | 24 – 31 Des 2026 | Demo aplikasi ke PIC UMKM (setelah nilai akhir diterima 24 Des) + pengisian **Final Survey UMKM** paling lambat 31 Des 2026. |

---

## 3. Bobot Keaktifan & Standar Penilaian

### A. Status Keaktifan (Checkpoint 1–3)
$$\text{Skor Akhir} = (\text{CP1} \times 25\%) + (\text{CP2} \times 35\%) + (\text{CP3} \times 40\%)$$
- **Skor ≥ 60%**: Aktif (tetap wajib memenuhi *Mandatory Achievement*).
- **Skor < 60%**: Tidak Aktif.

### B. Persentase Penilaian Tim & Individu
**Indikator Penilaian Tim:**
1. Penilaian **Project Brief** oleh Asesor: **45%**
2. Penilaian **Project Plan** oleh Asesor: **35%**
3. Penilaian **Video Presentasi Tim**: **20%**

**Indikator Penilaian Individu:**
1. Hasil Penilaian Tim: **60%**
2. Penilaian **360 Feedback** dari Anggota: **25%**
3. Partisipasi Individu (Laporan Kemajuan, Mentoring Wajib, 360 Feedback): **15%**

---

## 4. Rubrik Penilaian Kunci

### A. Rubrik Project Brief (Bobot Terbesar: 45% Nilai Tim)
1. **Pemenuhan Indikator Teknis (40%)**: Memenuhi seluruh checklist wajib (*Main Quest*) pada setiap learning path (*Full-Stack*, *Gen AI*, *Data Science*), disertai bukti implementasi dan hasil pengujian.
2. **Ide dan Inovasi (20%)**: Solusi menyelesaikan masalah prioritas UMKM melalui perbaikan proses, kemudahan penggunaan, atau pemanfaatan teknologi yang relevan.
3. **Dokumentasi & Fungsionalitas Dokumen (20%)**: Menjelaskan hasil pengembangan, penggunaan solusi, dan hasil pengujian dengan tautan pendukung yang lengkap dan dapat diakses.
4. **Desain & Kemudahan Penggunaan (10%)**: Tampilan, navigasi, alur penggunaan jelas sesuai kebutuhan pengguna; hasil dan pesan kesalahan mudah dipahami.
5. **Penyelesaian Proyek (10%)**: Alur utama & fitur wajib selesai sesuai cakupan proyek, didukung bukti pengujian serta penjelasan perubahan dari *Project Plan* dan keterbatasan yang ada.

### B. Rubrik Video Presentasi (20% Nilai Tim)
- Durasi **maksimal 10 menit** (upload YouTube).
- Wajib menampilkan **wajah seluruh anggota** saat mempresentasikan bagiannya.
- Memuat struktur runtut (masalah, tujuan, solusi, demo langsung alur utama dari input → hasil, pengujian, kesimpulan) dengan visual & audio jelas.

---

## 5. Daftar Final Deliverables (Tenggat: 20 Desember 2026, 23:59 WIB)
1. **Dokumen Project Brief (`.PDF`, maks 10 MB)**: Nama file `Project Brief - [ID Tim Capstone]`.
2. **Slide Presentasi (`.PPTX` / `.PDF`, maks 10 MB)**: Latar Belakang, Rumusan Masalah, Perbandingan produk serupa, Hasil pengembangan, Dokumentasi, Rencana implementasi lanjutan.
3. **Video Presentasi Tim (maks 10 menit, YouTube)**.
4. **GitHub Repository (`.ZIP`, 100–200 MB)**:
   - Source code aplikasi & pelatihan model ML (jika ada).
   - `.env.example` (tanpa credential asli).
   - `package.json`, `.gitignore`, `tsconfig.json`, dll.
   - `README.md` lengkap (deskripsi, setup environment, cara menjalankan, tautan model AI Google Drive dengan akses `capstone@student.devacademy.id`).
5. **Dokumen Panduan Penggunaan Produk (`.PDF`, maks 10 MB) atau Video Tutorial (maks 100 MB)**.

---

## 6. Tindakan yang Dilarang (Main Quest Traps)
- **Full-Stack**: Menampilkan tombol tanpa aksi / halaman *"segera hadir"*; membocorkan password/API key/data pribadi nyata UMKM atau pelanggan di repo maupun video demo.
- **Gen AI**: Menggunakan model TensorFlow Hub / AutoML / langsung memanggil ChatGPT/Gemini API sebagai pengganti model AI yang dibangun sendiri di Main Quest; melakukan *fork* repo AI orang lain.
- **Data Science**: Menyajikan data dummy/sintetis seolah data operasional nyata UMKM tanpa label/penjelasan sumber & keterbatasan; mengklaim dampak bisnis yang belum dibuktikan.

> **Catatan Best Capstone**: Tim Capstone yang UMKM-nya lolos validasi oleh tim Asah dan berhasil mengembangkan solusi yang relevan dengan kebutuhan UMKM berkesempatan menjadi **Best Capstone**.
