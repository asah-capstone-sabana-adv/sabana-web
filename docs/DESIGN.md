# DESIGN.md — Sabana Adventure (Admin Dashboard & Katalog Pelanggan)

<!-- ryux-context:start -->
- **Product**: Aplikasi web operasional penyewaan peralatan pendakian/camping dan katalog publik untuk toko Sabana Adventure di Jombor, Sleman, D.I. Yogyakarta.
- **What we are working on**: Dashboard Admin 3-kolom desktop, tampilan operasional mobile 5-tab, layar Login pegawai, dan modal Katalog Pelanggan & Cek Resi (`frontend/src/`).
- **Audience**: Pegawai operasional toko/gudang Sabana Adventure (kasir walk-in, petugas serah terima, petugas cuci/servis) serta penyewa alat outdoor di wilayah Yogyakarta dan sekitarnya.
- **Market and locale**: Indonesia, Bahasa Indonesia (`id-ID`), mata uang Rupiah (`IDR`, format `Rp45.000` tanpa spasi dan tanpa desimal).
- **Product docs**: `README.md`, `PROGRESS.md`, `sabana-docs/contracts/openapi.app.yaml` (`CONTRACT_SHA: 12d09fdceb28dc339101fc0c575fd3d975e2f061`).
- **Constraints**: Stack React 19 + TypeScript + Vite + Tailwind CSS v4; wajib mematuhi kontrak `openapi.app.yaml` (5 status pesanan, 3 kanal sumber pesanan, 4 jenis jaminan, 8 kategori peralatan) dan mempertahankan kelulusan 74 pengujian otomatis (`npm test`, `npm run test:contract`).
- **Design intent**: Tangkas, terukur, dan membumi (*grounded, exact, field-ready*) — meminimalkan beban kognitif staf saat serah terima barang dan pencatatan kondisi unit di gudang.
- **UX direction**: Task-first operational workspace; status stok Ready dan tindakan berikutnya selalu terlihat tanpa harus membuka menu bertingkat.
- **UI direction**: Permukaan netral hangat menyerupai kertas resi dan kain kanvas (`#f6f6f3` & `#ffffff`), garis batas tipis 1px (`#e5e5e0`), tiga peran teks (`#171717`, `#525252`, `#737373`), dan satu aksen hijau hutan Merbabu (`#185c47`).
- **Voice and tone**: Lugas, jelas, operasional, tanpa tanda seru berlebihan atau jargon pemasaran.
- **Motion direction**: Fungsional dan cepat (`150ms–200ms`, `cubic-bezier(0.22, 1, 0.36, 1)`), hanya pada properti eksplisit (`background-color`, `border-color`, `color`, `transform`) dengan dukungan penuh `prefers-reduced-motion`.
<!-- ryux-context:end -->

## Atmosphere

Sabana Adventure dirancang menyerupai meja kerja logistik basecamp pendakian yang rapi dan terang. Alih-alih efek kaca buram (*frosted glass*) berlapis atau pendaran warna neon, antarmuka mengandalkan kontras tipografi yang tegas di atas permukaan netral hangat (`#f6f6f3` dan `#ffffff`), bingkai 1px yang tenang (`#e5e5e0`), serta satu warna aksen hijau hutan (`#185c47`).

Karakteristik utama sistem:
1. **Permukaan tenang tanpa kabut**: Panel, kartu, dan kolom input menggunakan latar padat `#ffffff` atau `#f6f6f3` dengan batas 1px, sehingga teks dan angka stok tetap tajam di bawah pencahayaan ruang toko maupun layar ponsel luar ruang.
2. **Satu aksen utama**: Hijau hutan `#185c47` hanya digunakan pada tindakan utama (*primary CTA*), indikator status aktif/siap sewa, dan identitas merek.
3. **Angka dan kode resi presisi**: Seluruh nominal Rupiah, jumlah unit stok, tanggal sewa, dan kode resi menggunakan `font-variant-numeric: tabular-nums`.
4. **Tag inventaris gudang (`.sabana-tag`)**: Kode resi (`#SB-2041`) dan label status unit ditampilkan dalam *badge* monospace berbingkai tipis dengan titik indikator status berwarna.
5. **Bar komposisi kondisi unit**: Setiap kartu alat dan panel ringkasan menampilkan bar horizontal bertumpuk (*Ready*, *Disewa/Siap*, *Cuci/Servis*) agar staf melihat proporsi kesiapan aset dalam sekali pandang.
6. **Hierarki radius bersarang (*nested radii*)**: Panel/modal menggunakan `16px`, kartu `12px`, kontrol tombol/input `8px`, dan *tag*/lencana `6px`.

## Users and needs

- **Pegawai Kasir & Serah Terima Toko** (`Observed`: `README.md`, `PROGRESS.md`): Membutuhkan pencatatan pesanan *walk-in* dan konversi chat WhatsApp dengan cepat, verifikasi stok *Ready* secara langsung, serta pencatatan jaminan fisik (`KTP`, `SIM`, `KTM`, `Kartu Pelajar`) sebelum barang berpindah ke status `Diambil`.
- **Petugas Gudang & Perawatan Alat** (`Observed`: `PROGRESS.md`, `DetailDrawer.tsx`): Membutuhkan visibilitas 8 kondisi stok (*Ready*, *Disiapkan*, *Diambil*, *Kotor*, *Dicuci*, *Rusak*, *Diperbaiki*, *Afkir*) dan tombol transisi kondisi satu klik seusai pengembalian barang.
- **Pelanggan Penyewa Alat Outdoor** (`Observed`: `CustomerCatalogModal.tsx`): Membutuhkan pengecekan ketersediaan alat secara *real-time*, pengajuan *booking* online dengan pilihan metode pembayaran (`Tunai`, `Transfer`, `QRIS`), dan pelacakan status kode resi.

## Jobs to be done

1. **Mencatat & memvalidasi pesanan sewa baru** (dari *Chat AI*, *Offline Walk-in*, atau *Katalog Online*) tanpa risiko *overbooking* melebihi stok *Ready*.
2. **Menjalankan siklus hidup 5 status pesanan** (`Diajukan` → `Disiapkan` → `Diambil` → `Dikembalikan`, atau `Batal` sebelum diambil) beserta penahanan jaminan fisik saat pengambilan dan pemeriksaan kondisi unit (Baik, Kotor, Rusak) saat pengembalian.
3. **Mengelola perpindahan kondisi aset gudang** dari unit kotor/rusak kembali menjadi *Ready* setelah dicuci atau diperbaiki.

## Design principles

1. **Kebenaran stok di atas kecepatan semu (*Stock accuracy over silent defaults*)**: Jangan pernah mengisi otomatis identitas pelanggan, tanggal sewa, pembayaran, atau jaminan secara diam-diam. Pesanan yang melewati validasi eksplisit mencegah selisih fisik barang di gudang (`Observed`: `PROGRESS.md` — Hardening Alur Pesanan P0).
2. **Keterbacaan operasional di atas dekorasi visual (*Operational legibility over visual ornament*)**: Utamakan kontras teks, angka `tabular-nums`, dan batas permukaan yang jelas dibandingkan efek transparansi, bayangan berwarna, atau teks kecil berhuruf kapital semua.
3. **Satu tindakan utama per konteks (*Single clear primary action*)**: Setiap kartu pesanan atau modal hanya menonjolkan satu langkah siklus hidup berikutnya (mis. `Serah Terima` saat `Disiapkan`, `Cek Pengembalian` saat `Diambil`).
4. **Konsistensi istilah dengan kontrak API (*Contract-faithful terminology*)**: Seluruh label layar wajib mencerminkan 5 status, 3 sumber pesanan, 4 jenis jaminan, dan 8 kategori dari `openapi.app.yaml`.

## Evidence

- Kontrak API `openapi.app.yaml` (`CONTRACT_SHA: 12d09fdceb28dc339101fc0c575fd3d975e2f061`) mendefinisikan siklus hidup 5 status, struktur jaminan, dan skema stok (`Observed`, `Strong`: diuji oleh 10 *contract smoke tests* di `frontend/src/api/contractSmoke.test.ts`).
- Aturan konservasi stok dan perpindahan kondisi unit mengacu pada diagram sistem operasional Sabana Adventure (`Observed`, `Strong`: diuji di `frontend/src/utils/systemDiagramLogic.test.ts` dan `orderValidation.test.ts`).
- Preferensi pengguna untuk layar Login yang bersih dengan logo di atas rata tengah dan fokus input 1px sederhana tanpa cincin ganda (`Observed`, `Strong`: instruksi langsung pengguna pada sesi 17–18 November 2026).

## Interaction patterns

- **Konfirmasi eksplisit untuk serah terima & pengembalian**: Perpindahan ke `Diambil` wajib melewati `CollateralHandoverModal`; perpindahan ke `Dikembalikan` wajib melewati `ReturnConditionModal`. Modal tidak ditutup sebelum respons API sukses agar pengguna dapat mengulang (*retry*) tanpa kehilangan input (`Observed`: `OrderManagementModule.tsx`).
- **Fokus input & tombol yang tenang**: Klik tetikus/sentuhan (`:focus:not(:focus-visible)`) tidak menampilkan cincin *outline* ganda; fokus papan ketik (`:focus-visible`) menampilkan garis fokus `1.5px solid #185c47` (`Observed`: `index.css`, `Input.tsx`, `Button.tsx`).
- **Tata letak responsif adaptif**: Layar `>= 768px` (`md`) menampilkan ruang kerja 3-kolom dengan bilah navigasi kiri; layar `< 768px` menampilkan aplikasi 5-tab bawah dengan *bottom sheet* untuk input pesanan cepat (`Observed`: `StoreInventoryDashboard.tsx`, `MobileAppView.tsx`).

## Visual and motion language

```yaml
direction:
  id: sabana-grounded-field-ready
  name: Sabana Grounded Field-Ready
  status: chosen
  philosophy: Permukaan kerja logistik basecamp yang tenang, terang, dan presisi tanpa dekorasi kaca buram atau pendaran warna berlebih.
  grammar:
    point_of_view: task UI
    signature: .sabana-tag (badge monospace tabular-nums dengan bingkai 1px dan titik status berwarna) serta bar komposisi kondisi unit bertumpuk.
  type:
    families:
      sans: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
      display: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
      mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace"
    scale:
      xs: 12px
      sm: 13px
      base: 14px
      lg: 16px
      xl: 20px
      2xl: 24px
    weights: [400, 500, 600]
    figures: tabular-nums
  colour:
    scheme: light
    neutrals_source: warm canvas and receipt paper
    roles:
      background: "#f6f6f3"
      surface: "#ffffff"
      surface_muted: "#f4f4f1"
      surface_segmented: "#f0f0ec"
      text_primary: "#171717"
      text_secondary: "#525252"
      text_muted: "#737373"
      border: "#e5e5e0"
      accent_primary: "#185c47"
      accent_hover: "#134938"
      accent_surface: "#edf4f0"
      status_ready: "#185c47"
      status_prepared: "#2d7a58"
      status_warning: "#a16207"
      status_warning_surface: "#faf5e8"
      status_danger: "#b91c1c"
      status_danger_surface: "#fef2f2"
    contrast_pairs:
      - pair: ["#171717", "#ffffff"]
        ratio: 17.9
      - pair: ["#525252", "#ffffff"]
        ratio: 7.8
      - pair: ["#737373", "#ffffff"]
        ratio: 4.7
      - pair: ["#ffffff", "#185c47"]
        ratio: 7.9
  shape:
    radius: [4px, 6px, 8px, 10px, 12px, 14px, 16px, 9999px]
    roles:
      panel: 16px
      card: 12px
      control: 8px
      tag: 6px
  depth:
    card_shadow: "0 1px 2px rgba(0, 0, 0, 0.02)"
    panel_shadow: "0 1px 2px rgba(0, 0, 0, 0.03)"
    modal_shadow: "0 12px 32px rgba(0, 0, 0, 0.08), 0 2px 6px rgba(0, 0, 0, 0.04)"
  motion:
    easing: "cubic-bezier(0.22, 1, 0.36, 1)"
    durations: [150ms, 200ms]
    reduced_motion: "0.01ms duration on all animations and transitions"
  avoid:
    - Multi-stop radial color blobs on workspace backgrounds
    - Heavy backdrop-filter blur and inner white highlight borders on data cards
    - Colored glow drop-shadows on primary buttons
    - Uppercase tracked labels on small 10px text
    - Decorative Sparkles icons on non-AI or standard form elements
```

## Components

Cakupan komponen bersama (*shared components*) di `frontend/src/components/`: **6 dari 6 komponen inti** terdokumentasi di bawah ini.

1. **`Button`** (`frontend/src/components/common/Button.tsx`)
   - **Props**: `variant: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost'` (default `'primary'`) · `size: 'sm' | 'md' | 'lg'` (default `'md'`) · `isLoading: boolean` · `leftIcon: ReactNode` · `rightIcon: ReactNode` · `disabled: boolean`.
   - **Token Matrix**:
     - `size`: `sm` (`min-h-[36px] px-3 py-1.5 text-xs`), `md` (`min-h-[42px] px-4 py-2 text-sm`), `lg` (`min-h-[46px] px-5 py-2.5 text-base`), semua `rounded-[8px] font-medium`.
     - `primary`: default `bg-[#185c47] text-white border-[#134938]` · hover `bg-[#134938]` · pressed `active:scale-[0.99]` · disabled `opacity-60 cursor-not-allowed`.
     - `secondary`: default `bg-[#edf4f0] text-[#185c47] border-[#185c47]/20` · hover `bg-[#dfebe4]`.
     - `outline`: default `bg-white text-[#171717] border-[#e5e5e0]` · hover `bg-[#f6f6f3]`.
     - `danger`: default `bg-[#b91c1c] text-white border-[#991b1b]` · hover `bg-[#991b1b]`.
2. **`Input`** (`frontend/src/components/common/Input.tsx`)
   - **Props**: `label?: string` · `error?: string` · `helperText?: string` · `leftIcon?: ReactNode` · `rightIcon?: ReactNode`.
   - **Token Matrix**:
     - Base: `min-h-[42px] px-3.5 py-2 text-[14px] rounded-[8px] bg-white border-[#e5e5e0] text-[#171717] placeholder:text-[#737373]`.
     - Focus: `border-[#185c47] outline-none` (tanpa *outer ring* ganda).
     - Error: `border-[#b91c1c] bg-[#fef2f2]/60`.
     - Disabled: `bg-[#f6f6f3] cursor-not-allowed`.
3. **`Toast`** (`frontend/src/components/common/Toast.tsx`)
   - **Props**: `message: string | null` · `type: 'success' | 'error' | 'info'` · `onClose: () => void` · `duration?: number`.
   - **Token Matrix**: `rounded-[10px] px-4 py-2.5 text-xs font-medium shadow-[0_8px_24px_rgba(0,0,0,0.12)]` dengan varian `success` (`bg-[#185c47]`), `error` (`bg-[#b91c1c]`), `info` (`bg-[#171717]`).
4. **`SabanaLogo`** (`frontend/src/components/SabanaLogo.tsx`)
   - **Props**: `variant?: 'default' | 'compact' | 'light'` · `layout?: 'horizontal' | 'stacked'` · `showSubtitle?: boolean` · `title?: ReactNode`.
   - **Perilaku**: Menampilkan ikon `/sabana.svg` dan teks **Sabana Adventure**. Pada layar Login menggunakan `layout="stacked"` (ikon `44x44px` di atas, teks rata tengah di bawah).
5. **`CollateralHandoverModal`** (`frontend/src/components/common/CollateralHandoverModal.tsx`)
   - **Props**: `isOpen: boolean` · `orderCode?: string` · `customerName?: string` · `initialGuarantee?: GuaranteeType` · `onClose: () => void` · `onConfirm: (payload) => boolean | Promise<boolean>`.
   - **Perilaku**: Mewajibkan pemilihan eksplisit 1 dari 4 jenis jaminan (`KTP`, `SIM`, `KTM`, `Kartu Pelajar`) sebelum status pesanan berubah menjadi `Diambil`.
6. **`EquipmentCard`** (`frontend/src/components/dashboard/EquipmentCard.tsx`)
   - **Props**: `item: OutdoorEquipment` · `isSelected: boolean` · `onSelect: (item) => void` · `onQuickAction?: (action, item) => void`.
   - **Perilaku**: Kartu `rounded-[12px]` dengan foto `aspect-4/3 rounded-[8px]`, bar komposisi kondisi unit bertumpuk (`h-1.5`), tarif `tabular-nums`, dan indikator stok *Ready*.

## Voice and tone

- Gunakan Bahasa Indonesia yang ringkas, lugas, dan sopan untuk konteks kerja toko.
- Hindari tanda seru (`!`) pada pesan sukses atau *toast* rutin (mis. gunakan `Perubahan stok tersimpan`, bukan `Perubahan stok berhasil disimpan!`).
- Gunakan *sentence case* pada label bagian dan judul tabel (`Kategori alat`, `Periode sewa`, `Rincian alat`), bukan huruf kapital semua dengan jarak huruf lebar.
- Tulis nominal Rupiah menempel tanpa spasi setelah simbol `Rp` dan dengan titik pemisah ribuan (`Rp45.000`, `Rp180.000`).

## Business rules

### Decided
- **Siklus hidup 5 status pesanan**: `Diajukan` (`DIAJUKAN`), `Disiapkan` (`DISIAPKAN`), `Diambil` (`DIAMBIL`), `Dikembalikan` (`DIKEMBALIKAN`), dan `Batal` (`BATAL`). Pembatalan hanya diizinkan dari status `Diajukan` atau `Disiapkan` (`Observed`: `openapi.app.yaml`, `systemDiagramLogic.ts`).
- **3 kanal sumber pesanan**: `offline-walkin` (`Offline Walk-in`), `chat-ai` (`Chat AI`), dan `katalog-online` (`Katalog Online`) (`Observed`: `openapi.app.yaml`, `contractLabels.ts`).
- **4 jenis jaminan identitas**: `KTP`, `SIM`, `KTM`, dan `Kartu Pelajar` (`KARTU_PELAJAR`). Wajib dicatat saat transisi ke `Diambil` (`Observed`: `openapi.app.yaml`, `CollateralHandoverModal.tsx`).
- **8 kategori peralatan kanonis**: `Tenda`, `Alat Tidur`, `Carrier & Tas`, `Sepatu & Pakaian`, `Masak & Makan`, `Penerangan`, `Shelter & Camp`, dan `Furnitur & Aksesori` (`Observed`: `openapi.app.yaml`, `types/inventory.ts`).
- **Aturan potong stok**: Stok *Ready* tidak berkurang saat status `Diajukan`, dan baru terpotong saat pesanan berpindah ke `Disiapkan` atau `Diambil` (`Observed`: `systemDiagramLogic.ts`).

### Not decided
- **Pengeluaran operasional toko (`expenseAvailable: false`)**: Kata kunci di layar: `Pengeluaran Operasional`, label pendamping: `Belum Tersedia (menunggu integrasi modul biaya / DS)` (`Observed`: `StoreInventoryDashboard.tsx`, `systemDiagramLogic.ts`).
- **Endpoint afkir barang (`afkirKotor`, `afkirRusak`)**: Tombol afkir pada laci detail dan mobile dinonaktifkan dengan keterangan `Menunggu endpoint afkir backend` (`Observed`: `DetailDrawer.tsx`, `MobileAppView.tsx`).

## Do's and don'ts

- **Do (`Input`)**: Gunakan perubahan warna *border* 1px (`focus:border-[#185c47]`) saat input aktif tanpa cincin luar tambahan (`focus:ring-*`).
- **Don't (`Button` & `Input`)**: Jangan menampilkan *outline* bawaan peramban saat diklik dengan tetikus (`:focus:not(:focus-visible)`), tetapi tetap tampilkan `outline: 1.5px solid var(--sabana-primary)` pada `:focus-visible` untuk navigasi papan ketik.
- **Do (`SabanaLogo` di Login)**: Gunakan `layout="stacked"` dengan logo di atas dan teks **Sabana Adventure** rata tengah pada halaman Login.
- **Don't (`OrderManagementModule` & `MobileAppView`)**: Jangan gunakan `rounded-full` pada tombol tindakan utama atau kolom input; gunakan `rounded-[8px]` untuk kontrol dan `rounded-[6px]` untuk `.sabana-tag`.
- **Contrast Audit**: Seluruh pasangan teks dan latar belakang utama lulus WCAG AA (rasio terkecil adalah `#737373` di atas `#ffffff` sebesar `4.7:1` dan `#737373` di atas `#f6f6f3` sebesar `4.35:1`, keduanya hanya untuk teks sekunder/petunjuk).

## How we evaluate

1. **Pemeriksaan mesin & kontrak otomatis**:
   - `npm run lint --prefix frontend` (`tsc --noEmit` lulus 0 error).
   - `npm run test:contract --prefix frontend` (10/10 skenario *contract smoke* HTTP lokal lulus).
   - `npm test --prefix frontend` (74/74 pengujian unit & kontrak lulus).
   - `npm run build --prefix frontend` (build produksi Vite sukses).
   - `npx @ryuxdsgn/design-intelligence scan frontend/src` (0 *fail*).
2. **Kriteria keberhasilan pengguna**:
   - Staf dapat masuk dari layar Login dalam < 5 detik dan langsung mengenali jumlah pesanan yang perlu disiapkan/diambil.
   - Staf tidak dapat secara tidak sengaja menyerahkan barang (`Diambil`) tanpa memilih jenis jaminan fisik.
   - Staf dapat membedakan proporsi unit *Ready*, *Disewa*, dan *Perawatan* langsung dari kartu alat tanpa membuka laci detail.

## Open questions

1. **Integrasi data pengeluaran & *forecasting* Data Science**: Kapan skema API untuk biaya operasional dan prediksi permintaan mingguan tersedia dari tim Data Science / Backend? (Penanggung jawab: Tim Backend & DS).
2. **Endpoint penghapusan/afkir aset (`DELETE` atau transisi `AFKIR`)**: Apakah pengurangan aset rusak berat akan menggunakan endpoint khusus atau penyesuaian `total_stock`? (Penanggung jawab: Fariz Husain Albar — Backend).
