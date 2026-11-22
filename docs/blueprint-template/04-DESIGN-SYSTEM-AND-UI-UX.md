# Design System, UI/UX & Anti-Slop Rules — Platform Tryout

Diadaptasi dari standar desain **Sabana Adventure** (*Apple HIG Dark-First*, tipografi tenang, skala `4px`, dan paritas penuh Desktop ↔ Mobile/PWA).

---

## 1. Prinsip Visual & Palet

- **Default Dark Mode + Light + System**:
  - Simpan preferensi tema di `localStorage` dan terapkan lewat `theme-init.js` sebelum React mount agar bebas kedipan (*anti-flash*).
  - **Penting untuk Ujian CBT**: Peserta membaca soal panjang! Gunakan kontras teks tinggi namun tidak menyilaukan (misal background `#0B110E` / `#111614` dengan teks `#F3F5F2`, atau mode Terang `#F8FAF9` dengan teks `#111815` — beri toggle cepat Terang/Gelap di bar atas ruang ujian).
- **Skala & Radius Konsisten**:
  - Spacing kelipatan `4px` (`gap-2`, `gap-3`, `p-4`, `p-5`).
  - Nested radius: jika kartu luar `rounded-[16px]` (`p-4`), elemen di dalamnya `rounded-[10px]` atau `rounded-[8px]`.
- **Tipografi Angka (`tabular-nums`)**:
  - Timer mundur ujian, nomor urut soal, skor, durasi, dan statistik admin **wajib** memakai `tabular-nums` agar angka tidak bergeser saat timer berdetik tiap detik.

---

## 2. Tata Letak Kunci (Admin & Peserta)

### A. Admin Tryout (Desktop 3-Kolom / Mobile Bottom-Nav)
- **Navigasi Utama (5 Tab)**:
  1. `Overview & Analitik` (Statistik peserta, rata-rata nilai, chart partisipasi & distribusi skor)
  2. `Paket Tryout` (Daftar paket, status `DRAFT`/`PUBLISHED`/`ARCHIVED`, jadwal)
  3. `Bank Soal` (List soal kiri/tengah + editor/preview soal kanan)
  4. `Monitoring & Hasil` (Sesi live, force-finish, rekap nilai, ekspor CSV)
  5. `Profil & Pengaturan` (Edit nama, tema, status PWA, keluar)

### B. Ruang Ujian CBT Peserta (Focus Mode)
- **Bebas Distraksi**: Sembunyikan sidebar admin & promo saat ujian berlangsung.
- **Header Sticky Minimalis**:
  - Nama Paket Tryout | Indikator Auto-Save (`Tersimpan`) | **Timer Mundur Server** (`tabular-nums`, berubah warna amber < 5 menit, crimson < 1 menit) | Tombol `Kumpulkan`.
- **Body Ujian (Desktop 2-Kolom / Mobile Sheet Drawer)**:
  - **Area Soal (Kiri/Utama)**: Nomor & bobot soal, teks soal (`leading-relaxed`, `max-w-prose`), gambar zoomable jika ada, opsi jawaban A–E dengan area sentuh minimal `44px` (`min-h-[44px]`) dan shortcut keyboard (`A-E`, `ArrowLeft`/`ArrowRight`).
  - **Navigator Nomor Soal (Kanan Desktop / Drawer Bottom-Sheet Mobile)**: Grid nomor `1..N` dengan 4 status warna jelas:
    - Netral = Belum dijawab
    - Hijau/Primary = Sudah dijawab
    - Amber = Ditandai Ragu-ragu
    - Border Tebal = Soal aktif saat ini
  - **Footer Aksi**: `Sebelumnya` | `Ragu-ragu` | `Berikutnya`.

---

## 3. Aturan Anti-Slop & Kualitas Ikon

1. **Gunakan Ikon Outline Tenang (Lucide `stroke-[1.5]` / `1.75`)**:
   - Gunakan ikon fungsional (`Clock`, `CheckCircle2`, `Flag`, `BookOpen`, `BarChart3`, `SlidersHorizontal`, `ArrowRight`, `AlertTriangle`).
   - **Dilarang**: Ikon petir (`Zap`) atau `Sparkles` dekoratif, emoji di label tombol/navigasi, badge uppercase berlebihan (`tracking-widest`), atau animasi `animate-pulse`/`animate-bounce` pada elemen statis.
2. **Feedback Nyata**:
   - Gunakan `Loader2 animate-spin` **hanya** saat request jaringan benar-benar aktif.
   - Pastikan tombol submit/transisi memiliki lock (`disabled={isSubmitting}`) untuk mencegah *double submit*.
