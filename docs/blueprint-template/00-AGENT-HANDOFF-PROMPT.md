# Agent Handoff Prompt — Perombakan Project Admin Tryout Online & Tryout Ujian

Gunakan dokumen ini sebagai **instruksi awal (system/task brief)** saat melempar folder `blueprint-template/` ke AI coding agent di repositori project **Tryout Online & Ujian CBT** Anda.

---

## Prompt Siap Pakai untuk Agent

> **Salin dan tempel prompt di bawah ini ke agent di repo project Tryout Anda:**
>
> "Kita akan merombak total project Admin Tryout Online & Tryout Ujian dengan mengadopsi standar arsitektur, desain, dan workflow dari blueprint di folder `blueprint-template/`.
>
> Baca terlebih dahulu seluruh file berikut secara berurutan:
> 1. `01-PRODUCT-REQUIREMENTS-AND-ROADMAP.md`
> 2. `02-ARCHITECTURE-AND-CONTRACTS.md`
> 3. `03-SYSTEM-DIAGRAMS.md`
> 4. `04-DESIGN-SYSTEM-AND-UI-UX.md`
> 5. `05-PWA-DEPLOY-AND-CI.md`
>
> Setelah membaca semuanya:
> 1. Audit struktur repo saat ini (`frontend/`, `backend/`, `package.json`, database/API yang sudah ada) tanpa mengubah file apa pun dulu.
> 2. Petakan gap antara kondisi repo lama vs target blueprint di atas.
> 3. Ajukan **Implementation Plan bertahap** (Tahap 1: Contract, Auth & State Machine; Tahap 2: Admin Tryout & Bank Soal; Tahap 3: Ruang Ujian CBT Tahan Gangguan, Hasil & PWA; Tahap 4: QA, CI & Deploy).
> 4. Tunggu konfirmasi saya sebelum mulai eksekusi kode."

---

## Aturan Kerja Wajib untuk Agent

1. **Contract-First & Single Source of Truth**:
   - Semua tipe request/response API harus didefinisikan di satu tempat (`frontend/src/api/contracts.ts` atau OpenAPI YAML) dan dipetakan melalui `mappers.ts`.
   - Jangan pernah menaruh field internal/sensitif (seperti `correct_answer` atau `pembahasan`) pada payload soal selama sesi ujian masih berstatus `BERLANGSUNG`.
2. **State Machine Ketat**:
   - Transisi status sesi ujian (`TERDAFTAR` → `BERLANGSUNG` → `SELESAI`/`WAKTU_HABIS` → `DINILAI`) dan status paket tryout (`DRAFT` → `PUBLISHED` → `ARCHIVED`) wajib divalidasi di backend maupun UI.
3. **Resilience & Zero Data Loss saat Ujian**:
   - Jawaban peserta harus auto-save secara berkala/per klik dengan *optimistic UI* + antrean retry jika koneksi putus sesaat.
   - Timer ujian harus mengacu pada `server_end_at` (waktu server), bukan sekadar countdown client yang mudah dimanipulasi atau reset saat refresh.
4. **Desktop ↔ Mobile/PWA Parity**:
   - Setiap fitur inti Admin dan Peserta harus nyaman di Desktop maupun HP/PWA (`min-h-[44px]` touch target, safe-area inset, dark/light/system theme).
5. **Anti-Slop UI**:
   - Gunakan komponen UI yang konsisten (`shadcn/ui` + Tailwind CSS), ikon outline tenang (`1.5–1.75` stroke), `tabular-nums` untuk timer/skor/kuota, dan hindari dekorasi AI-generic (gradien norak, ikon petir/sparkle dekoratif, animasi pulse statis).
6. **Gerbang Verifikasi Sebelum Merge/Deploy**:
   - Wajib lulus `tsc --noEmit`, seluruh unit & contract smoke tests, serta `vite build` tanpa error.
