# Product Requirements & Roadmap — Platform Admin Tryout & Ujian CBT

Dokumen ini mengadaptasi pola perencanaan bertahap Sabana Adventure untuk kebutuhan platform **Admin Tryout Online** dan **Ruang Ujian CBT Peserta**.

---

## 1. Peran & Ruang Lingkup Produk

### A. Panel Admin Tryout (`admin`)
Mengelola siklus hidup paket tryout, bank soal, peserta, pemantauan ujian berlangsung, dan ekspor/analitik nilai:
1. **Overview & Analitik Tryout**:
   - Total paket aktif, total peserta terdaftar, sesi sedang berlangsung (*live*), rata-rata skor, dan grafik partisipasi/distribusi nilai.
2. **Manajemen Paket Tryout**:
   - Buat/edit/arsipkan paket tryout (judul, kategori/mapel, durasi menit, jadwal buka-tutup, sistem penilaian/IRT/bobot, status `DRAFT` | `PUBLISHED` | `ARCHIVED`).
   - Pengaturan acak urutan soal & acak pilihan ganda.
3. **Bank Soal & Pembahasan**:
   - CRUD soal (Pilihan Ganda, PG Kompleks, Isian Singkat), dukungan gambar/LaTeX/rumus, bobot nilai, kunci jawaban, dan pembahasan.
   - Import soal massal (CSV/JSON) & filter per topik/tingkat kesulitan.
4. **Monitoring Sesi Ujian & Hasil**:
   - Pantau peserta yang sedang `BERLANGSUNG`, waktu tersisa, jumlah soal terjawab, serta aksi darurat (reset sesi / paksa selesai jika kendala teknis).
   - Rekap hasil, peringkat (*leaderboard*), analisis butir soal (persentase benar per nomor), dan ekspor CSV/PDF.

### B. Portal Peserta Ujian (`student`)
Mengakses katalog tryout, mengerjakan ujian dengan nyaman di Desktop maupun HP/PWA, dan mempelajari hasil:
1. **Katalog & Pendaftaran Tryout**:
   - Daftar tryout tersedia, info durasi & jumlah soal, status pendaftaran (`TERDAFTAR`, `BERLANGSUNG`, `DINILAI`).
2. **Ruang Ujian CBT (Distraction-Free)**:
   - Timer mundur tersinkron waktu server (`server_end_at`).
   - Navigasi nomor soal (indikator: Belum Dijawab, Terjawab, Ragu-ragu).
   - Auto-save jawaban otomatis + indikator status koneksi (`Tersimpan` / `Menyimpan...` / `Offline - Antre Sync`).
   - Modal konfirmasi sebelum mengakhiri ujian.
3. **Hasil, Rapor & Pembahasan**:
   - Skor akhir, rincian benar/salah/kosong per subtes/topik, peringkat, dan pembahasan lengkap tiap nomor (hanya terbuka setelah status `DINILAI`).

---

## 2. Roadmap Implementasi Bertahap

### Tahap 1 — Fondasi Kontrak, Auth & Hybrid Mock Mode
- [ ] Standarkan `contracts.ts`, `mappers.ts`, `errors.ts`, dan `client.ts` (Axios + Bearer JWT + 401 handler).
- [ ] Siapkan **Hybrid Mock Mode** per modul (`VITE_USE_MOCK_AUTH`, `VITE_USE_MOCK_EXAMS`, `VITE_USE_MOCK_QUESTIONS`, `VITE_USE_MOCK_ADMIN`) agar FE bisa jalan mandiri sebelum seluruh endpoint BE selesai.
- [ ] Bangun `contractServer.ts` & `contractSmoke.test.ts` untuk menguji alur HTTP nyata.
- [ ] Implementasi Auth (Login Admin/Peserta, `/auth/me`, Logout, Proteksi Role).

### Tahap 2 — Panel Admin: Paket Tryout, Bank Soal & Monitoring
- [ ] Dashboard Overview + Chart Partisipasi & Distribusi Nilai.
- [ ] CRUD Paket Tryout (`DRAFT` → `PUBLISHED` → `ARCHIVED`).
- [ ] Editor Bank Soal + preview soal/pembahasan + filter kategori/kesulitan.
- [ ] Tabel Monitoring Sesi Live & Rekap Nilai Peserta.

### Tahap 3 — Ruang Ujian CBT Tahan Gangguan & Portal Hasil
- [ ] Halaman Katalog Tryout Peserta + alur mulai ujian (`POST /sessions/start`).
- [ ] Engine Ujian CBT: auto-save per jawaban, local backup (`localStorage`/`IndexedDB`) saat offline sesaat, sync timer server.
- [ ] Alur Submit & Penilaian Otomatis di Backend (`POST /sessions/:id/submit`).
- [ ] Halaman Hasil & Pembahasan lengkap + Analisis Topik.

### Tahap 4 — Polishing PWA, Keamanan, CI & Deploy
- [ ] Implementasi PWA aman (Service Worker **Network-Only** untuk `/api/*`, tidak pernah cache soal/jawaban aktif).
- [ ] Audit UI/UX (Dark/Light/System theme, responsif `360px` / `768px` / `1280px`, aksesibilitas keyboard & touch target).
- [ ] Setup CI (`.github/workflows/ci.yml`: `tsc --noEmit`, unit + contract tests, `vite build`) & deploy produksi.
