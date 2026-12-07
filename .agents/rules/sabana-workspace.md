---
trigger: always_on
description: Aturan permanen proyek Admin Dashboard Sabana Adventure (FE/UX Ahmad Na'im, larangan sentuh BE Faris, aturan tema, arsitektur, dan git).
---

# Aturan Permanen Proyek — Admin Dashboard Sabana Adventure

Dokumen ini dirangkum dari instruksi dan koreksi Ahmad Na'im selama pengembangan agar tidak pernah terlupakan saat konteks dipadatkan atau saat memulai sesi baru.

## 1. Peran & Batas Folder (WAJIB)
- Pengguna adalah **Ahmad Na'im**, Full-Stack Developer jalur **Front-End & UX** tim **A26-CS204** untuk **Sabana Adventure Jombor** (penyewaan alat camping di Sleman).
- **HANYA ubah kode di `frontend/`**.
- **DILARANG KERAS** mengubah, menambah, atau menghapus file apa pun di **`backend/`** (termasuk `backend/src/` maupun `backend/tests/`). Seluruh folder `backend/` adalah wewenang eksklusif **Faris**.
- Folder `backend/`, `sabana-data`, `sabana-ai`, dan `sabana_db` (TiDB) **hanya boleh dibaca secara read-only** untuk audit atau pencocokan kontrak. Jika ditemukan bug/celah di BE, **cukup laporkan atau buatkan draf pesan ke Faris** — jangan mengedit `backend/` sendiri kecuali pengguna memerintahkan secara sangat eksplisit dengan sadar penuh.

## 2. Arsitektur & Keamanan Front-End
- Stack FE: **React, Vite, Tailwind CSS, Axios**, deploy ke **Vercel** (`https://sabana-adventure.vercel.app`), terhubung ke BE Faris (`/api/v1` / `https://sabana-backend-6g1z.onrender.com`).
- Seluruh panggilan HTTP dari FE ke BE harus melewati satu Axios client ([client.ts](file:///c:/Users/ThinkPad/Admin-Dashboard-Sabana-Adventure/Admin-Dashboard-Sabana-Adventure/frontend/src/api/client.ts)).
- **Dilarang** memanggil layanan AI (`sabana-ai` / LLM / Groq) langsung dari FE, dan **dilarang** menaruh API key atau SDK model bahasa di FE.
- Seluruh data operasional dan analitik live di FE harus mengambil data real melalui kontrak endpoint BE Faris (hindari menambah data/perhitungan palsu saat mode live).

## 3. Aturan Domain & UX Sabana Adventure
- **Mobile-first satu tangan** untuk pegawai toko: shell terkunci di `max-w-[430px]` bahkan di layar desktop. **Waspada**: breakpoint `sm:` (`>=640px`) tetap aktif di browser desktop walaupun lebar wadah `430px` — jangan pakai `sm:grid-cols-3` atau layout multi-kolom lebar yang bisa terpotong di wadah `430px`.
- **5 Status Pesanan sesuai kontrak**: `Diajukan`, `Disiapkan`, `Diambil`, `Dikembalikan`, `Batal` (`Batal` hanya sebelum alat `Diambil`).
- **Jaminan identitas**: hanya catat jenis identitas (`KTP`, `SIM`, `KTM`, `Kartu Pelajar`) — **jangan** meminta atau menyimpan nomor NIK/SIM maupun foto dokumen.
- Jangan merusak alur use-case operasional saat memoles UI; fitur di luar scope awal (pembayaran/pelunasan bertahap, denda, kasir penuh, hak akses berlapis) tidak boleh ditambahkan tanpa persetujuan.

## 4. Aturan Tema Publik vs Arsip Lokal
- Di repo publik (`origin main`), **HANYA ada satu tema**: **Sabana Clean (Apple x Mira)** dengan 2 mode di Pengaturan yaitu sakelar langsung **`Terang | Gelap`** (`apple-ios` / `apple-ios-dark`).
- **Jangan** mengembalikan opsi `Sabana Glass` / `Mountain Glass` ke UI publik atau saat login/logout.
- Tema `Sabana Glass` hanya disimpan secara lokal pada branch lokal `backup/sabana-glass` dan folder `local-archive/` (yang masuk `.gitignore`).
- **Jangan** mengganti foto background asli `savana` bila terkait arsip tersebut.
- Konvensi desain **Mira x Sabana**:
  - Tipografi: **Newsreader** (`.font-editorial`) untuk judul/salam editorial & **Geist** untuk teks UI serta angka `tabular-nums`.
  - Palet: Warm Stone `#F5F4F1` / Dark `#09110F`, Emerald Alpine `.mira-hero-gradient`, Terracotta `#A86B3C` `.mira-terracotta-gradient`, pil `#141414` / `#F5F4F1`, dan kartu `.mira-ambient-card`.
  - **Pitfall CSS (`index.css`)**: jangan gabungkan `.mira-ambient-card` dengan `bg-[#FFFFFF]` (karena aturan `.bg-\[\#FFFFFF\] !important` akan menimpa gradasi ambient), dan di dark mode jangan gunakan `text-[#141414]` / `text-[#000000]` / `text-[#111B14]` pada chip berlatar terang (gunakan `text-[#09110F]` atau `text-[#061A13]`).

## 5. Aturan Git, PWA & Verifikasi
- **Hanya push branch `main` ke `origin main`**. Jangan pernah push branch `backup/sabana-glass` atau meng-commit `local-archive/` maupun folder `.agents/` kecuali diminta pengguna.
- Saat merilis perubahan FE, naikkan `CACHE_VERSION` di `frontend/public/sw.js` agar PWA ter-refresh otomatis.
- Sebelum selesai pada tugas perubahan kode FE, wajib jalankan di `frontend/`:
  - `npx tsc --noEmit` (0 error)
  - `npm test -- --run` (seluruh test lolos)
  - `npm run build` (build produksi sukses)
- Berkomunikasi ringkas dalam **Bahasa Indonesia** dan selalu sertakan tautan file clickable `file://` (forward slash `/`).
