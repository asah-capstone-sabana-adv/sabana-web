export interface HeroSlide {
  id: string;
  src: string;
  alt: string;
  eyebrow: string;
  headline: string;
  subline: string;
}

export const HERO_SLIDES: readonly HeroSlide[] = [
  {
    id: 'toko-sewa',
    src: '/assets/hero-toko-sewa.jpg',
    alt: 'Rak perlengkapan sewa alat outdoor di toko Sabana Adventure',
    eyebrow: 'Basecamp Jombor, Sleman',
    headline: 'Alat Terawat, Sewa Terkendali',
    subline: 'Perlengkapan mendaki higienis & siap pakai langsung dari rak toko.',
  },
  {
    id: 'pendakian-indonesia',
    src: '/assets/hero-pendakian-indonesia.jpg',
    alt: 'Pendakian gunung Indonesia saat matahari terbit di atas lautan awan',
    eyebrow: 'Pendakian Nusantara',
    headline: 'Siap Menjelajah Puncak Indonesia',
    subline: 'Gear teruji untuk Prau, Merbabu, Rinjani, hingga Semeru.',
  },
  {
    id: 'alat-gear',
    src: '/assets/hero-beranda.jpg',
    alt: 'Koleksi alat dan gear outdoor Sabana Adventure',
    eyebrow: 'Koleksi Gear Outdoor',
    headline: 'Tenda, Carrier & Masak Lapangan',
    subline: 'Kualitas terjaga dengan inspeksi kondisi di setiap pengembalian.',
  },
];
