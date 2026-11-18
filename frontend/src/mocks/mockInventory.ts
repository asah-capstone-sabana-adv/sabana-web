import type {
  ItemConditionDTO,
  ItemCreateInput,
  ItemDTO,
  ItemUpdateInput,
  StockConditionItemDTO,
  StockTransitionDataDTO,
  StockTransitionInput,
} from '../api/contracts';
import type { DetailedStockItem } from '../types/inventory';

const SIMULATED_DELAY = 120;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function nowIso() {
  return new Date().toISOString();
}

export const mockItemPresentation: Record<string, Partial<DetailedStockItem>> = {
  'eq-01': {
    name: 'Tenda Tendaki Borneo / Java 4',
    category: 'Tenda',
    brand: 'Tendaki',
    variants: ['Hijau Forest - 4P', 'Oranye Ekspedisi - 4P'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 340,
    specifications: {
      capacity: '4 Orang',
      weight: '3.4 kg',
      material: '190T Polyester PU 3000mm',
      waterproof: '3000 mm Flysheet',
    },
    description:
      'Tenda dome ekspedisi dengan double layer dan vestibule luas untuk menyimpan ransel atau memasak saat hujan badai.',
    imageUrl: '/assets/products/tenda_catalog.jpg',
  },
  'eq-02': {
    name: 'Carrier 60L (Consina Tarebi, Rei Admos, Cotrek)',
    category: 'Carrier & Tas',
    brand: 'Consina / Rei',
    variants: ['60L - Navy', '60L - Hitam'],
    badge: 'Diskon',
    rating: 4.9,
    totalRentedCount: 420,
    specifications: {
      capacity: '60 Liter',
      weight: '2.1 kg',
      material: 'High-Tenacity Polytex 600D',
    },
    description:
      'Ransel carrier ergonomis dengan backsystem nyaman dan sirkulasi udara baik untuk pendakian multi-hari.',
    imageUrl: '/assets/products/carrier_catalog.jpg',
  },
  'eq-03': {
    name: 'Kompor Mini Portable Gasmate / Kovar',
    category: 'Masak & Makan',
    brand: 'Gasmate / Kovar',
    badge: 'Populer',
    rating: 4.7,
    totalRentedCount: 280,
    specifications: {
      weight: '280 gram',
      material: 'Stainless Steel & Copper Alloy',
    },
    description:
      'Kompor gas mini lipat dengan windshield tahan terpaan angin gunung. Efisien dan hemat bahan bakar tabung kaleng.',
    imageUrl: '/assets/products/kompor_catalog.jpg',
  },
  'eq-04': {
    name: 'Sleeping Bag Polar Bulu Tebal',
    category: 'Alat Tidur',
    brand: 'Sabana Gear',
    variants: ['Size M - Hijau', 'Size L - Abu-abu'],
    badge: 'Siap',
    rating: 4.8,
    totalRentedCount: 510,
    specifications: {
      weight: '950 gram',
      material: 'Outer Ripstop, Inner Polar Fleece',
    },
    description:
      'Kantong tidur hangat dengan lapisan polar bulu tebal yang menjaga suhu tubuh tetap nyaman di suhu dingin pegunungan.',
    imageUrl: '/assets/products/sleeping_bag_catalog.jpg',
  },
  'eq-05': {
    name: 'Matras Spon / Foil Outdoor',
    category: 'Alat Tidur',
    brand: 'Sabana Gear',
    variants: ['Spon Gulung', 'Alumunium Foil'],
    badge: 'Siap',
    rating: 4.6,
    totalRentedCount: 390,
    specifications: {
      weight: '350 gram',
      material: 'IXPE Foam + Thermal Reflector Foil',
    },
    description:
      'Matras gulung isolasi termal anti dingin tanah gunung. Ringan, tahan air, dan mudah dikaitkan di bagian bawah carrier.',
    imageUrl: '/assets/products/matras_catalog.jpg',
  },
  'eq-06': {
    name: 'Lampu Lentera Tenda LED (Exclude Baterai)',
    category: 'Penerangan',
    brand: 'Sabana Gear',
    variants: ['Olive Green', 'Warm Bronze'],
    badge: 'Favorit',
    rating: 4.8,
    totalRentedCount: 230,
    specifications: {
      weight: '260 gram',
      material: 'ABS Plastic & Iron Cage',
    },
    description:
      'Lentera gantung tenda LED pencahayaan 360 derajat yang hemat daya untuk penerangan di dalam maupun teras tenda.',
    imageUrl: '/assets/products/lampu.jpg',
  },
  'eq-07': {
    name: 'Senter Kepala Headlamp (Exclude Baterai)',
    category: 'Penerangan',
    brand: 'Sabana Gear',
    variants: ['Hitam', 'Olive'],
    badge: 'Populer',
    rating: 4.9,
    totalRentedCount: 315,
    specifications: {
      weight: '75 gram',
      material: 'ABS Polycarbonate IPX6 + Elastic Strap',
    },
    description:
      'Senter kepala tahan percikan air dengan mode cahaya terang & redup untuk kebutuhan summit attack maupun camp.',
    imageUrl: '/assets/products/headlamp_outdoor.jpg',
  },
  'eq-08': {
    name: 'Trekking Pole Forclaz / Naturehike',
    category: 'Furnitur & Aksesori',
    brand: 'Forclaz / Naturehike',
    variants: ['110-135cm - Hitam', '110-135cm - Olive'],
    badge: 'Favorit',
    rating: 4.8,
    totalRentedCount: 270,
    specifications: {
      weight: '420 gram / pasang',
      material: 'Carbon Alloy 7075 + Cork EVA Grip',
    },
    description:
      'Tongkat gunung lipat teleskopik quick-lock yang meringankan beban lutut saat jalur tanjakan dan turunan curam.',
    imageUrl: '/assets/products/trekking_pole.jpg',
  },
  'eq-09': {
    name: 'Kacamata Sepeda / Outdoor Gorpcore',
    category: 'Furnitur & Aksesori',
    brand: 'Gorpcore',
    variants: ['Matte Olive - Smoke', 'Matte Black - Amber'],
    badge: 'Siap',
    rating: 4.7,
    totalRentedCount: 165,
    specifications: {
      weight: '38 gram',
      material: 'TR90 Frame + Polarized UV400',
    },
    description:
      'Kacamata outdoor & sepeda dengan perlindungan UV400 untuk melindungi mata dari silau matahari, debu, dan angin.',
    imageUrl: '/assets/products/kacamata_gunung.jpg',
  },
  'eq-10': {
    name: 'Cooking Set Nesting DS-308',
    category: 'Masak & Makan',
    brand: 'DS Outdoor',
    variants: ['Set 2-3 Orang', 'Set 4-5 Orang'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 345,
    specifications: {
      capacity: '3 - 4 Orang',
      weight: '620 gram',
      material: 'Hard-Anodized Aluminum Alloy',
    },
    description:
      'Set alat masak nesting DS-308 ringkas berisi panci utama, wajan penggorengan, dan teko dengan gagang lipat tahan panas.',
    imageUrl: '/assets/products/nesting_cookset.jpg',
  },
  'eq-11': {
    name: 'Jaket Polar Waterproof / Puffer Midlayer',
    category: 'Sepatu & Pakaian',
    brand: 'Arei / Consina',
    variants: ['Size M - Olive', 'Size L - Olive', 'Size XL - Olive'],
    badge: 'Siap',
    rating: 4.9,
    totalRentedCount: 195,
    specifications: {
      weight: '520 gram',
      material: 'Taslan Waterproof + Inner Polar',
      waterproof: '10000 mm',
    },
    description:
      'Jaket outdoor windproof dan waterproof dengan lapisan dalam hangat untuk menghadapi hujan dan udara dingin di ketinggian.',
    imageUrl: '/assets/products/jaket_gunung.jpg',
  },
  'eq-12': {
    name: 'Sepatu Hiking Gunung (Karrimor, Rei, Cotrek)',
    category: 'Sepatu & Pakaian',
    brand: 'Karrimor / Rei / Cotrek',
    variants: ['Uk 39', 'Uk 40', 'Uk 41', 'Uk 42', 'Uk 43'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 290,
    specifications: {
      weight: '850 gram / pasang',
      material: 'Suede Waterproof + Vibram Grip Outsole',
    },
    description:
      'Sepatu gunung ankle-support anti selip untuk jalur tanah basah, akar, dan bebatuan vulkanik.',
    imageUrl: '/assets/products/sepatu_hiking.jpg',
  },
  'eq-13': {
    name: 'Flysheet Tenda 3x3 Meter',
    category: 'Shelter & Camp',
    brand: 'Tendaki / Sabana',
    variants: ['3x3m - Olive', '3x3m - Hitam'],
    badge: 'Siap',
    rating: 4.7,
    totalRentedCount: 210,
    specifications: {
      capacity: '3 x 3 Meter',
      weight: '650 gram',
      material: '210T Polyester PU 3000mm (16 Loop)',
    },
    description:
      'Terpal pelindung hujan dan panas tambahan untuk bivak darurat maupun kanopi teras tenda.',
    imageUrl: '/assets/products/flysheet_tenda.jpg',
  },
  'eq-14': {
    name: 'Hammock Tempat Tidur Gantung',
    category: 'Shelter & Camp',
    brand: 'Sabana Gear',
    variants: ['Single Webbing', 'Double Webbing'],
    badge: 'Favorit',
    rating: 4.7,
    totalRentedCount: 175,
    specifications: {
      capacity: 'Beban maks 150 kg',
      weight: '380 gram',
      material: 'Parachute Nylon + Webbing Tubular',
    },
    description:
      'Tempat tidur gantung bahan parasut kuat lengkap dengan tali webbing pohon untuk bersantai di area camp.',
    imageUrl: '/assets/products/hammock_outdoor.jpg',
  },
  'eq-15': {
    name: 'Kursi Lipat Sedang dengan Sandaran (M-XXL)',
    category: 'Furnitur & Aksesori',
    brand: 'Sabana Gear',
    variants: ['Size L - Hitam', 'Size XL - Khaki'],
    badge: 'Populer',
    rating: 4.8,
    totalRentedCount: 225,
    specifications: {
      weight: '1.6 kg',
      material: 'Oxford 600D + Rangka Baja Lipat',
    },
    description:
      'Kursi lipat camping nyaman dengan sandaran punggung dan kantong samping untuk bersantai di depan tenda.',
    imageUrl: '/assets/products/kursi_lipat.jpg',
  },
  'eq-16': {
    name: 'Tenda Double Layer Poluxx / Java 2 (Frame Alloy)',
    category: 'Tenda',
    brand: 'Tendaki / Poluxx',
    specifications: { capacity: '2 Orang', weight: '2.2 kg', material: '210T Polyester + Alloy Frame' },
    description: 'Tenda double layer kapasitas 2 orang dengan rangka aluminium alloy yang ringan dan kokoh menghadapi angin.',
    imageUrl: '/assets/products/tenda_java2.jpg',
  },
  'eq-17': {
    name: 'Tenda Great Outdoor Java / Borneo 6',
    category: 'Tenda',
    brand: 'Great Outdoor',
    specifications: { capacity: '6 Orang', weight: '4.8 kg', material: 'Polyester PU 3000mm' },
    description: 'Tenda dome kapasitas 6 orang dengan ruang tengah lega untuk rombongan pendakian maupun family camp.',
    imageUrl: '/assets/products/tenda_borneo6.jpg',
  },
  'eq-18': {
    name: 'Tenda Keluarga Malano 4.1 Hitam',
    category: 'Tenda',
    brand: 'Malano',
    specifications: { capacity: '4 - 5 Orang', weight: '5.5 kg', material: 'Blackout Polyester PU 3000mm' },
    description: 'Tenda kabin keluarga dengan ruang tidur gelap dan ruang teras berdiri untuk kenyamanan glamping.',
    imageUrl: '/assets/products/tenda_malano_hitam.jpg',
  },
  'eq-19': {
    name: 'Tenda Molucas 6 Pro / Wild Shell Mandala 6',
    category: 'Tenda',
    brand: 'Wild Shell',
    specifications: { capacity: '6 Orang', weight: '5.2 kg', material: 'Ripstop PU 3000mm' },
    description: 'Tenda grup ekspedisi 6 orang dengan teras depan luas dan sirkulasi udara dua pintu.',
    imageUrl: '/assets/products/tenda_molucas6.jpg',
  },
  'eq-20': {
    name: 'Tenda Prisma Pramuka',
    category: 'Tenda',
    brand: 'Sabana Gear',
    specifications: { capacity: '8 - 10 Orang', weight: '6.5 kg', material: 'Parasut Tebal Waterproof' },
    description: 'Tenda prisma kegiatan kemah sekolah dan pramuka berkapasitas besar.',
    imageUrl: '/assets/products/tenda_prisma_pramuka.jpg',
  },
  'eq-21': {
    name: 'Tenda Single Layer GO Monodome 2',
    category: 'Tenda',
    brand: 'Great Outdoor',
    specifications: { capacity: '2 Orang', weight: '1.6 kg', material: '190T Polyester Single Layer' },
    description: 'Tenda ringkas 2 orang yang praktis dipasang untuk camping ringan dan cuaca cerah.',
    imageUrl: '/assets/products/tenda_monodome2.jpg',
  },
  'eq-22': {
    name: 'Sleeping Bag Polar Standar',
    category: 'Alat Tidur',
    brand: 'Sabana Gear',
    specifications: { weight: '750 gram', material: 'Outer Parasut + Inner Polar Standar' },
    description: 'Kantong tidur model tikar dengan lapisan polar standar untuk kemah dataran menengah.',
    imageUrl: '/assets/products/sleeping_bag_standar.jpg',
  },
  'eq-23': {
    name: 'Carrier Rei 70L - 85L',
    category: 'Carrier & Tas',
    brand: 'Rei / Arei',
    specifications: { capacity: '70 - 85 Liter', weight: '2.4 kg', material: 'Cordura Nylon Waterproof' },
    description: 'Carrier kapasitas ekstra besar untuk ekspedisi panjang dan logistik kelompok.',
    imageUrl: '/assets/products/carrier_70l.jpg',
  },
  'eq-24': {
    name: 'Daypack 20-35L / Hydropack Running',
    category: 'Carrier & Tas',
    brand: 'Consina / Rei',
    specifications: { capacity: '20 - 35 Liter', weight: '650 gram', material: 'Lightweight Ripstop Nylon' },
    description: 'Tas punggung ringkas untuk summit attack, tek-tok pendakian sehari, maupun trail running.',
    imageUrl: '/assets/products/daypack_hydropack.jpg',
  },
  'eq-25': {
    name: 'Raincover Tas Carrier',
    category: 'Carrier & Tas',
    brand: 'Sabana Gear',
    specifications: { capacity: '60 - 80 Liter', weight: '110 gram', material: 'Taslan Balloon Waterproof' },
    description: 'Sarung pelindung hujan elastis untuk menjaga tas carrier tetap kering saat hujan deras.',
    imageUrl: '/assets/products/raincover_carrier.jpg',
  },
  'eq-26': {
    name: 'Celana Gunung Quickdry / Outdoor',
    category: 'Sepatu & Pakaian',
    brand: 'Consina / Rei',
    specifications: { weight: '320 gram', material: 'Despo Stretch Quickdry' },
    description: 'Celana panjang pendakian bahan lentur dan cepat kering yang nyaman untuk bergerak aktif.',
    imageUrl: '/assets/products/celana_gunung.jpg',
  },
  'eq-27': {
    name: 'Gaiter Cover Pelindung Sepatu',
    category: 'Sepatu & Pakaian',
    brand: 'Sabana Gear',
    specifications: { weight: '180 gram / pasang', material: 'Gore-Tex Taslan Waterproof' },
    description: 'Pelindung mata kaki dan sepatu agar pasir vulkanik, kerikil, dan lumpur tidak masuk ke dalam sepatu.',
    imageUrl: '/assets/products/gaiter_sepatu.jpg',
  },
  'eq-28': {
    name: 'Jaket Anak & Wanita Scuba / Windbreaker',
    category: 'Sepatu & Pakaian',
    brand: 'Sabana Gear',
    specifications: { weight: '410 gram', material: 'Windbreaker Taslan / Scuba' },
    description: 'Jaket penahan angin ukuran wanita dan anak untuk wisata alam serta kemah keluarga.',
    imageUrl: '/assets/products/jaket_windbreaker.jpg',
  },
  'eq-29': {
    name: 'Sarung Tangan Gunung Polar / Windproof',
    category: 'Sepatu & Pakaian',
    brand: 'Arei / Eiger',
    specifications: { weight: '95 gram / pasang', material: 'Windproof Outer + Inner Polar' },
    description: 'Sarung tangan hangat penahan angin untuk melindungi jari saat summit dini hari.',
    imageUrl: '/assets/products/sarung_tangan_gunung.jpg',
  },
  'eq-30': {
    name: 'Topi Rimba / Topi Lari Trail',
    category: 'Sepatu & Pakaian',
    brand: 'Consina / Rei',
    specifications: { weight: '85 gram', material: 'Ripstop Cotton / Quickdry Mesh' },
    description: 'Pelindung kepala dari terik matahari jalur terbuka maupun lari lintas alam.',
    imageUrl: '/assets/products/topi_rimba.jpg',
  },
  'eq-31': {
    name: 'Alat Kukus Nasi Nesting Outdoor',
    category: 'Masak & Makan',
    brand: 'DS Outdoor',
    specifications: { weight: '120 gram', material: 'Stainless Steel Steamer Plate' },
    description: 'Saringan kukus tambahan untuk memasak atau menghangatkan nasi di dalam panci nesting.',
    imageUrl: '/assets/products/alat_kukus_nesting.jpg',
  },
  'eq-32': {
    name: 'Alat Makan Set (Sendok, Garpu, Sumpit)',
    category: 'Masak & Makan',
    brand: 'Sabana Gear',
    specifications: { weight: '90 gram', material: 'Stainless Steel Lipat + Pouch' },
    description: 'Set sendok, garpu, dan sumpit stainless lipat higienis lengkap dengan kantong simpan.',
    imageUrl: '/assets/products/alat_makan_set.jpg',
  },
  'eq-33': {
    name: 'Cooking Set Nesting DS-200',
    category: 'Masak & Makan',
    brand: 'DS Outdoor',
    specifications: { capacity: '1 - 2 Orang', weight: '330 gram', material: 'Anodized Aluminum' },
    description: 'Set panci dan wajan masak personal ringkas untuk pendakian solo atau berdua.',
    imageUrl: '/assets/products/cooking_set_ds200.jpg',
  },
  'eq-34': {
    name: 'Cooking Set Nesting DS-300',
    category: 'Masak & Makan',
    brand: 'DS Outdoor',
    specifications: { capacity: '2 - 3 Orang', weight: '480 gram', material: 'Anodized Aluminum' },
    description: 'Set panci masak ukuran sedang tanpa teko yang praktis untuk 2-3 orang.',
    imageUrl: '/assets/products/cooking_set_ds300.jpg',
  },
  'eq-35': {
    name: 'Gas Kaleng Baru (Isi Penuh)',
    category: 'Masak & Makan',
    brand: 'Hi-Cook / Tokai',
    specifications: { weight: '320 gram (230g Net)', material: 'Butane Gas Canister' },
    description: 'Tabung gas kaleng butane baru tersegel penuh untuk kompor portable dan grill.',
    imageUrl: '/assets/products/gas_kaleng_baru.jpg',
  },
  'eq-36': {
    name: 'Grill Pan Panggangan BBQ',
    category: 'Masak & Makan',
    brand: 'Sabana Gear',
    specifications: { weight: '680 gram', material: 'Non-Stick Marble Coating Plate' },
    description: 'Loyang panggangan anti lengket untuk bakar daging dan sosis di area camping.',
    imageUrl: '/assets/products/grill_pan.jpg',
  },
  'eq-37': {
    name: 'Kompor Sedang Kotak 25x25cm (Winngas, Miyako)',
    category: 'Masak & Makan',
    brand: 'Winngas / Miyako',
    specifications: { weight: '1.4 kg', material: 'Steel Body + Koper Plastik' },
    description: 'Kompor gas kaleng ukuran sedang yang stabil untuk memasak porsi besar maupun grill pan.',
    imageUrl: '/assets/products/kompor_kotak.jpg',
  },
  'eq-38': {
    name: 'Paket Grill Pan (Kompor + Pan + Gas)',
    category: 'Masak & Makan',
    brand: 'Sabana Paket',
    specifications: { capacity: '3 - 5 Orang', weight: '2.4 kg', material: 'Kompor Kotak + Grill Pan + 1 Gas' },
    description: 'Paket praktis alat panggang BBQ lengkap berisi kompor, grill pan anti lengket, dan tabung gas.',
    imageUrl: '/assets/products/paket_grill_pan.jpg',
  },
  'eq-39': {
    name: 'Refill Gas Kaleng Portabel',
    category: 'Masak & Makan',
    brand: 'Sabana Gear',
    specifications: { weight: '310 gram', material: 'Refill Butane Canister' },
    description: 'Tabung gas kaleng isi ulang penuh yang hemat biaya untuk kebutuhan memasak selama kemah.',
    imageUrl: '/assets/products/gas_kaleng_refill.jpg',
  },
  'eq-40': {
    name: 'Powerbank Outdoor 10.000 mAh',
    category: 'Furnitur & Aksesori',
    brand: 'Sabana Gear',
    specifications: { capacity: '10.000 mAh', weight: '230 gram', material: 'Dual USB Output + LED Indicator' },
    description: 'Penyimpan daya cadangan untuk pengisian baterai HP dan lampu tenda USB selama di gunung.',
    imageUrl: '/assets/products/powerbank_outdoor.jpg',
  },
  'eq-41': {
    name: 'Flysheet Hexagonal 4x6 Meter',
    category: 'Shelter & Camp',
    brand: 'Sabana Gear',
    specifications: { capacity: '4 x 6 Meter', weight: '1.1 kg', material: '210T Polyester PU 3000mm' },
    description: 'Flysheet potongan heksagonal ukuran ekstra lebar untuk shelter kumpul rombongan.',
    imageUrl: '/assets/products/flysheet_hexagonal.jpg',
  },
  'eq-42': {
    name: 'Flysheet Tenda 3x4 Meter',
    category: 'Shelter & Camp',
    brand: 'Tendaki / Sabana',
    specifications: { capacity: '3 x 4 Meter', weight: '820 gram', material: '210T Polyester PU 3000mm' },
    description: 'Terpal pelindung hujan ukuran 3x4 meter serbaguna untuk kanopi tenda maupun dapur umum.',
    imageUrl: '/assets/products/flysheet_3x4.jpg',
  },
  'eq-43': {
    name: 'Tiang Flysheet Set (Sepasang 2 Meter)',
    category: 'Shelter & Camp',
    brand: 'Sabana Gear',
    specifications: { capacity: 'Tinggi 200 cm (2 Tiang)', weight: '950 gram', material: 'Galvanized Steel / Alloy Pipe' },
    description: 'Sepasang tiang penyangga flysheet sistem sambung untuk mendirikan shelter tanpa pohon.',
    imageUrl: '/assets/products/tiang_flysheet.jpg',
  },
  'eq-44': {
    name: 'Kompas Bidik Orienteering',
    category: 'Furnitur & Aksesori',
    brand: 'Suunto / Sabana',
    specifications: { weight: '110 gram', material: 'Metal Casing + Lensatic Sight' },
    description: 'Kompas bidik navigasi darat untuk latihan orienteering dan penunjuk arah jalur.',
    imageUrl: '/assets/products/kompas_bidik.jpg',
  },
  'eq-45': {
    name: 'Kursi Lipat Mini Portabel',
    category: 'Furnitur & Aksesori',
    brand: 'Sabana Gear',
    specifications: { weight: '550 gram', material: 'Oxford 600D + Frame Lipat Ringkas' },
    description: 'Kursi lipat saku tanpa sandaran yang ringan dibawa di dalam tas carrier.',
    imageUrl: '/assets/products/kursi_lipat_mini.jpg',
  },
  'eq-46': {
    name: 'Meja Lipat Aluminium Portabel',
    category: 'Furnitur & Aksesori',
    brand: 'Naturehike / Sabana',
    specifications: { weight: '1.2 kg', material: 'Roll-Top Aluminum Alloy' },
    description: 'Meja lipat gulung berbahan aluminium ringan dan tahan panas untuk menaruh kompor serta makanan.',
    imageUrl: '/assets/products/meja_lipat.jpg',
  },
  'eq-47': {
    name: 'Meja Lipat Rangka Besi (Kecil / Besar)',
    category: 'Furnitur & Aksesori',
    brand: 'Sabana Gear',
    specifications: { weight: '2.1 kg', material: 'Steel Mesh / MDF + Rangka Besi' },
    description: 'Meja lipat kokoh untuk kebutuhan basecamp, family camp, dan meja saji BBQ.',
    imageUrl: '/assets/products/meja_lipat_besi.jpg',
  },
  'eq-48': {
    name: 'Sekop Lipat Mini Survival',
    category: 'Furnitur & Aksesori',
    brand: 'Sabana Gear',
    specifications: { weight: '480 gram', material: 'High-Carbon Steel + Pouch' },
    description: 'Sekop lipat serbaguna untuk membuat parit air di sekeliling tenda dan keperluan camp.',
    imageUrl: '/assets/products/sekop_lipat.jpg',
  },
};

export const SABANA_DB_CODE_TO_EQ_ID: Record<string, string> = {
  'TND-04': 'eq-01',
  'CAR-02': 'eq-02',
  'MSK-04': 'eq-03',
  'TDR-02': 'eq-04',
  'TDR-03': 'eq-05',
  'LMP-01': 'eq-06',
  'LMP-02': 'eq-07',
  'AKS-01': 'eq-08',
  'AKS-04': 'eq-09',
  'MSK-03': 'eq-10',
  'PKN-01': 'eq-11',
  'SPT-01': 'eq-12',
  'SLT-01': 'eq-13',
  'SLT-05': 'eq-14',
  'FNT-02': 'eq-15',
  'TND-06': 'eq-16',
  'TND-02': 'eq-17',
  'TND-03': 'eq-18',
  'TND-01': 'eq-19',
  'TND-07': 'eq-20',
  'TND-05': 'eq-21',
  'TDR-01': 'eq-22',
  'CAR-01': 'eq-23',
  'CAR-03': 'eq-24',
  'CAR-04': 'eq-25',
  'PKN-03': 'eq-26',
  'PKN-04': 'eq-27',
  'PKN-02': 'eq-28',
  'PKN-05': 'eq-29',
  'PKN-06': 'eq-30',
  'MSK-08': 'eq-31',
  'MSK-09': 'eq-32',
  'MSK-01': 'eq-33',
  'MSK-02': 'eq-34',
  'MSK-11': 'eq-35',
  'MSK-06': 'eq-36',
  'MSK-05': 'eq-37',
  'MSK-07': 'eq-38',
  'MSK-10': 'eq-39',
  'AKS-05': 'eq-40',
  'SLT-03': 'eq-41',
  'SLT-02': 'eq-42',
  'SLT-04': 'eq-43',
  'AKS-03': 'eq-44',
  'FNT-01': 'eq-45',
  'FNT-03': 'eq-46',
  'FNT-04': 'eq-47',
  'AKS-02': 'eq-48',
};

const seed: {
  id: string;
  total: number;
  ready: number;
  dirty: number;
  washing: number;
  damaged: number;
  repair: number;
  inUse: number;
  price: number;
  price3: number | null;
}[] = [
  { id: 'eq-01', total: 15, ready: 12, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 40000, price3: 60000 }, // TND-04
  { id: 'eq-02', total: 18, ready: 0, dirty: 1, washing: 0, damaged: 1, repair: 1, inUse: 15, price: 18000, price3: 27000 }, // CAR-02
  { id: 'eq-03', total: 20, ready: 18, dirty: 2, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 8000, price3: 12000 }, // MSK-04
  { id: 'eq-04', total: 25, ready: 23, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 7000, price3: 10500 }, // TDR-02
  { id: 'eq-05', total: 40, ready: 33, dirty: 2, washing: 0, damaged: 0, repair: 0, inUse: 5, price: 3000, price3: 4500 }, // TDR-03
  { id: 'eq-06', total: 20, ready: 0, dirty: 20, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 3000, price3: 4500 }, // LMP-01
  { id: 'eq-07', total: 25, ready: 22, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 3000, price3: 4500 }, // LMP-02
  { id: 'eq-08', total: 16, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 12000, price3: 18000 }, // AKS-01
  { id: 'eq-09', total: 12, ready: 12, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 4000, price3: 6000 }, // AKS-04
  { id: 'eq-10', total: 10, ready: 8, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 9000, price3: 13500 }, // MSK-03
  { id: 'eq-11', total: 15, ready: 12, dirty: 0, washing: 1, damaged: 0, repair: 0, inUse: 2, price: 14000, price3: 21000 }, // PKN-01
  { id: 'eq-12', total: 15, ready: 12, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 20000, price3: null }, // SPT-01
  { id: 'eq-13', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 6000, price3: 9000 }, // SLT-01
  { id: 'eq-14', total: 15, ready: 14, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 6000, price3: 9000 }, // SLT-05
  { id: 'eq-15', total: 12, ready: 10, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 12000, price3: 18000 }, // FNT-02
  { id: 'eq-16', total: 12, ready: 10, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 32000, price3: 48000 }, // TND-06
  { id: 'eq-17', total: 8, ready: 7, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 60000, price3: 90000 }, // TND-02
  { id: 'eq-18', total: 5, ready: 4, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 72000, price3: 108000 }, // TND-03
  { id: 'eq-19', total: 6, ready: 5, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 0, price: 72000, price3: 108000 }, // TND-01
  { id: 'eq-20', total: 4, ready: 3, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 35000, price3: 52500 }, // TND-07
  { id: 'eq-21', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 20000, price3: 30000 }, // TND-05
  { id: 'eq-22', total: 30, ready: 27, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 5000, price3: 7500 }, // TDR-01
  { id: 'eq-23', total: 10, ready: 8, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 24000, price3: 36000 }, // CAR-01
  { id: 'eq-24', total: 12, ready: 10, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 16000, price3: 24000 }, // CAR-03
  { id: 'eq-25', total: 25, ready: 23, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 3000, price3: 4500 }, // CAR-04
  { id: 'eq-26', total: 12, ready: 10, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 14000, price3: 21000 }, // PKN-03
  { id: 'eq-27', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 6000, price3: 9000 }, // PKN-04
  { id: 'eq-28', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 14000, price3: 18000 }, // PKN-02
  { id: 'eq-29', total: 15, ready: 13, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 5000, price3: 7500 }, // PKN-05
  { id: 'eq-30', total: 15, ready: 14, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 4000, price3: 6000 }, // PKN-06
  { id: 'eq-31', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 4000, price3: 6000 }, // MSK-08
  { id: 'eq-32', total: 20, ready: 18, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 3000, price3: 4500 }, // MSK-09
  { id: 'eq-33', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 5000, price3: 7500 }, // MSK-01
  { id: 'eq-34', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 8000, price3: 12000 }, // MSK-02
  { id: 'eq-35', total: 40, ready: 38, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 9000, price3: null }, // MSK-11
  { id: 'eq-36', total: 10, ready: 8, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 10000, price3: 15000 }, // MSK-06
  { id: 'eq-37', total: 8, ready: 6, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 16000, price3: 24000 }, // MSK-05
  { id: 'eq-38', total: 6, ready: 5, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 35000, price3: null }, // MSK-07
  { id: 'eq-39', total: 30, ready: 25, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 5, price: 7000, price3: null }, // MSK-10
  { id: 'eq-40', total: 8, ready: 6, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 15000, price3: null }, // AKS-05
  { id: 'eq-41', total: 8, ready: 7, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 16000, price3: 24000 }, // SLT-03
  { id: 'eq-42', total: 15, ready: 13, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 8000, price3: 12000 }, // SLT-02
  { id: 'eq-43', total: 12, ready: 10, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 5000, price3: 7500 }, // SLT-04
  { id: 'eq-44', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 5000, price3: 4500 }, // AKS-03
  { id: 'eq-45', total: 15, ready: 13, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 2, price: 8000, price3: 12000 }, // FNT-01
  { id: 'eq-46', total: 10, ready: 8, dirty: 1, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 12000, price3: 18000 }, // FNT-03
  { id: 'eq-47', total: 8, ready: 7, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 16000, price3: 24000 }, // FNT-04
  { id: 'eq-48', total: 10, ready: 9, dirty: 0, washing: 0, damaged: 0, repair: 0, inUse: 1, price: 5000, price3: 7500 }, // AKS-02
];

let mockItems: ItemDTO[] = seed.map((row) => {
  const presentation = mockItemPresentation[row.id];
  return {
    item_id: row.id,
    name: presentation?.name || row.id,
    category: presentation?.category || 'Furnitur & Aksesori',
    capacity: presentation?.specifications?.capacity,
    total_stock: row.total,
    available_stock: row.ready + row.inUse,
    price_per_day: row.price,
    price_3day: row.price3,
    is_active: true,
    created_at: '2026-01-10T08:00:00Z',
    updated_at: '2026-01-10T08:00:00Z',
  };
});

let mockConditions: StockConditionItemDTO[] = seed.flatMap((row) => {
  const name = mockItemPresentation[row.id]?.name || row.id;
  const rows: StockConditionItemDTO[] = [];
  const push = (condition: ItemConditionDTO, quantity: number) => {
    if (quantity > 0) {
      rows.push({
        item_id: row.id,
        name,
        condition,
        quantity,
        updated_at: '2026-01-10T08:00:00Z',
      });
    }
  };
  push('READY', row.ready);
  push('KOTOR', row.dirty);
  push('DICUCI', row.washing);
  push('RUSAK', row.damaged);
  push('DIPERBAIKI', row.repair);
  return rows;
});

export const mockInventoryApi = {
  async getItems(params?: {
    category?: string;
    search?: string;
    activeOnly?: boolean;
  }): Promise<ItemDTO[]> {
    await sleep(SIMULATED_DELAY);
    let list = [...mockItems];
    if (params?.activeOnly) {
      list = list.filter((item) => item.is_active);
    }
    if (params?.category && params.category !== 'Semua') {
      list = list.filter((item) => item.category === params.category);
    }
    if (params?.search?.trim()) {
      const query = params.search.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query)
      );
    }
    return list;
  },

  async getItemById(id: string): Promise<ItemDTO | null> {
    await sleep(SIMULATED_DELAY);
    const item = mockItems.find((entry) => entry.item_id === id);
    return item ? { ...item } : null;
  },

  async createItem(payload: ItemCreateInput): Promise<ItemDTO> {
    await sleep(SIMULATED_DELAY);
    const id = payload.item_id || `eq-${Date.now().toString(36)}`;
    const item: ItemDTO = {
      item_id: id,
      name: payload.name.trim(),
      category: payload.category,
      capacity: payload.capacity,
      total_stock: Math.max(0, payload.total_stock),
      available_stock: Math.max(0, payload.total_stock),
      price_per_day: Math.max(0, payload.price_per_day),
      price_3day: payload.price_3day,
      is_active: true,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    mockItems.unshift(item);
    if (item.total_stock > 0) {
      mockConditions.push({
        item_id: id,
        name: item.name,
        condition: 'READY',
        quantity: item.total_stock,
        updated_at: nowIso(),
      });
    }
    return { ...item };
  },

  async updateItem(id: string, payload: ItemUpdateInput): Promise<ItemDTO> {
    await sleep(SIMULATED_DELAY);
    const index = mockItems.findIndex((entry) => entry.item_id === id);
    if (index === -1) {
      throw new Error(`Alat dengan ID "${id}" tidak ditemukan.`);
    }

    const current = mockItems[index];
    let nextTotal = payload.total_stock ?? current.total_stock;
    let nextAvailable = current.available_stock;
    if (payload.total_stock !== undefined && payload.total_stock !== current.total_stock) {
      const delta = payload.total_stock - current.total_stock;
      nextTotal = payload.total_stock;
      nextAvailable = Math.max(0, current.available_stock + delta);
      const ready = mockConditions.find(
        (entry) => entry.item_id === id && entry.condition === 'READY'
      );
      if (ready) {
        ready.quantity = Math.max(0, ready.quantity + delta);
        ready.updated_at = nowIso();
      } else if (delta > 0) {
        mockConditions.push({
          item_id: id,
          name: current.name,
          condition: 'READY',
          quantity: delta,
          updated_at: nowIso(),
        });
      }
    }

    const updated: ItemDTO = {
      ...current,
      ...payload,
      total_stock: Math.max(0, nextTotal),
      available_stock: Math.max(0, nextAvailable),
      updated_at: nowIso(),
    };
    mockItems[index] = updated;
    return { ...updated };
  },

  async toggleActive(id: string): Promise<ItemDTO> {
    const current = await this.getItemById(id);
    if (!current) throw new Error(`Alat dengan ID "${id}" tidak ditemukan.`);
    return this.updateItem(id, { is_active: !current.is_active });
  },

  async getStockConditions(): Promise<StockConditionItemDTO[]> {
    await sleep(SIMULATED_DELAY);
    return mockConditions.map((entry) => ({ ...entry }));
  },

  async takeForRental(itemId: string, quantity: number): Promise<void> {
    const ready = mockConditions.find(
      (entry) => entry.item_id === itemId && entry.condition === 'READY'
    );
    if (!ready || ready.quantity < quantity) {
      throw new Error(`Stok ready ${itemId} tidak mencukupi untuk pengambilan.`);
    }
    ready.quantity -= quantity;
    ready.updated_at = nowIso();
  },

  async returnForRental(
    itemId: string,
    goodQty: number,
    dirtyQty: number,
    damagedQty: number
  ): Promise<void> {
    const item = mockItems.find((entry) => entry.item_id === itemId);
    if (!item) throw new Error('Item tidak ditemukan.');
    const name = item.name;
    const add = (condition: ItemConditionDTO, quantity: number) => {
      if (quantity <= 0) return;
      const existing = mockConditions.find(
        (entry) => entry.item_id === itemId && entry.condition === condition
      );
      if (existing) {
        existing.quantity += quantity;
        existing.updated_at = nowIso();
      } else {
        mockConditions.push({
          item_id: itemId,
          name,
          condition,
          quantity,
          updated_at: nowIso(),
        });
      }
    };

    add('READY', goodQty);
    add('KOTOR', dirtyQty);
    add('RUSAK', damagedQty);
    item.available_stock = Math.max(0, item.available_stock - dirtyQty - damagedQty);
    item.updated_at = nowIso();
  },

  async transitionStockCondition(input: StockTransitionInput): Promise<StockTransitionDataDTO> {
    await sleep(SIMULATED_DELAY);
    const allowed: Record<string, ItemConditionDTO> = {
      KOTOR: 'DICUCI',
      DICUCI: 'READY',
      RUSAK: 'DIPERBAIKI',
      DIPERBAIKI: 'READY',
    };
    if (allowed[input.from_condition] !== input.to_condition) {
      throw new Error(
        `Transisi kondisi ${input.from_condition} ke ${input.to_condition} tidak didukung kontrak.`
      );
    }

    const item = mockItems.find((entry) => entry.item_id === input.item_id);
    if (!item) throw new Error('Item tidak ditemukan.');

    const source = mockConditions.find(
      (entry) =>
        entry.item_id === input.item_id && entry.condition === input.from_condition
    );
    if (!source || source.quantity < input.quantity) {
      throw new Error('Jumlah unit pada kondisi asal tidak mencukupi.');
    }

    source.quantity -= input.quantity;
    source.updated_at = nowIso();
    let target = mockConditions.find(
      (entry) =>
        entry.item_id === input.item_id && entry.condition === input.to_condition
    );
    if (!target) {
      target = {
        item_id: input.item_id,
        name: item.name,
        condition: input.to_condition,
        quantity: 0,
        updated_at: nowIso(),
      };
      mockConditions.push(target);
    }
    target.quantity += input.quantity;
    target.updated_at = nowIso();

    if (input.to_condition === 'READY') {
      item.available_stock += input.quantity;
    } else if (input.from_condition === 'READY') {
      item.available_stock = Math.max(0, item.available_stock - input.quantity);
    }
    item.updated_at = nowIso();

    return {
      item_id: input.item_id,
      from_condition: input.from_condition,
      to_condition: input.to_condition,
      quantity: input.quantity,
      new_from_quantity: source.quantity,
      new_to_quantity: target.quantity,
    };
  },

  // Reset internal memory (berguna untuk testing)
  _reset(initialItems?: ItemDTO[], initialConditions?: StockConditionItemDTO[]) {
    if (initialItems) mockItems = [...initialItems];
    if (initialConditions) mockConditions = [...initialConditions];
  },
};
