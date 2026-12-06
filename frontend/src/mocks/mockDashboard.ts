import type { DashboardSummaryDTO } from '../api/dashboard';

/**
 * Cuplikan respons GET /dashboard/summary untuk Oktober 2026 dari data sintetis sabana-data.
 * Dipakai hanya pada mode mock (demo publik tanpa backend). Angka tidak dihitung ulang
 * saat filter diubah; antarmuka menampilkan peringatan "mode demo".
 */
export const MOCK_DASHBOARD_SUMMARY: DashboardSummaryDTO = {
  "filter": {
    "start": "2026-10-01",
    "end": "2026-10-31",
    "jumlah_hari": 31,
    "kategori_id": null,
    "kategori_nama": null,
    "granularitas_tren": "hari"
  },
  "opsi_filter": {
    "kategori": [
      {
        "id": 1,
        "nama": "Alat Tidur"
      },
      {
        "id": 2,
        "nama": "Carrier & Tas"
      },
      {
        "id": 3,
        "nama": "Furnitur & Aksesori"
      },
      {
        "id": 4,
        "nama": "Masak & Makan"
      },
      {
        "id": 5,
        "nama": "Penerangan"
      },
      {
        "id": 6,
        "nama": "Sepatu & Pakaian"
      },
      {
        "id": 7,
        "nama": "Shelter & Camp"
      },
      {
        "id": 8,
        "nama": "Tenda"
      }
    ],
    "rentang_data": {
      "pesanan_awal": "2024-01-01",
      "pesanan_akhir": "2026-11-12",
      "pengeluaran_awal": "2024-01-01",
      "pengeluaran_akhir": "2026-11-13"
    }
  },
  "ringkasan": {
    "jumlah_pesanan": 70,
    "pesanan_per_status": {
      "DIAJUKAN": 0,
      "DISIAPKAN": 0,
      "DIAMBIL": 0,
      "DIKEMBALIKAN": 70,
      "BATAL": 3
    },
    "tingkat_batal_persen": 4.11,
    "unit_disewa": 227,
    "pendapatan": 3879500,
    "nilai_pesanan_berjalan": 0,
    "nilai_pesanan_batal": 119500,
    "rata_nilai_pesanan": 55421.43,
    "pelanggan_unik": 66
  },
  "pembanding": {
    "start": "2026-08-31",
    "end": "2026-09-30",
    "jumlah_pesanan": 85,
    "pendapatan": 3748000,
    "unit_disewa": 253,
    "perubahan_persen": {
      "jumlah_pesanan": -17.65,
      "pendapatan": 3.51,
      "unit_disewa": -10.28
    }
  },
  "alat_terlaris": [
    {
      "id_alat": "TDR-02",
      "nama_alat": "Sleeping Bag Polar Bulu Tebal",
      "kategori": "Alat Tidur",
      "unit_disewa": 17,
      "jumlah_pesanan": 8,
      "pendapatan": 164500
    },
    {
      "id_alat": "TDR-03",
      "nama_alat": "Matras Spon / Foil Outdoor",
      "kategori": "Alat Tidur",
      "unit_disewa": 13,
      "jumlah_pesanan": 6,
      "pendapatan": 45000
    },
    {
      "id_alat": "MSK-11",
      "nama_alat": "Gas Kaleng Baru (Isi Penuh)",
      "kategori": "Masak & Makan",
      "unit_disewa": 11,
      "jumlah_pesanan": 8,
      "pendapatan": 99000
    },
    {
      "id_alat": "TND-04",
      "nama_alat": "Tenda Tendaki Borneo / Java 4",
      "kategori": "Tenda",
      "unit_disewa": 10,
      "jumlah_pesanan": 10,
      "pendapatan": 560000
    },
    {
      "id_alat": "MSK-03",
      "nama_alat": "Cooking Set Nesting DS-308",
      "kategori": "Masak & Makan",
      "unit_disewa": 10,
      "jumlah_pesanan": 9,
      "pendapatan": 108000
    }
  ],
  "stok": {
    "total_stok": 719,
    "sedang_disewa": 17,
    "persen_sedang_disewa": 2.36,
    "disiapkan_untuk_diambil": 1,
    "utilisasi_periode_persen": 2.62,
    "unit_hari_tersewa": 585,
    "per_kategori": [
      {
        "id_kategori": 1,
        "kategori": "Alat Tidur",
        "total_stok": 95,
        "sedang_disewa": 4,
        "disiapkan": 0,
        "persen_sedang_disewa": 4.21
      },
      {
        "id_kategori": 2,
        "kategori": "Carrier & Tas",
        "total_stok": 65,
        "sedang_disewa": 1,
        "disiapkan": 0,
        "persen_sedang_disewa": 1.54
      },
      {
        "id_kategori": 3,
        "kategori": "Furnitur & Aksesori",
        "total_stok": 101,
        "sedang_disewa": 3,
        "disiapkan": 0,
        "persen_sedang_disewa": 2.97
      },
      {
        "id_kategori": 4,
        "kategori": "Masak & Makan",
        "total_stok": 184,
        "sedang_disewa": 4,
        "disiapkan": 0,
        "persen_sedang_disewa": 2.17
      },
      {
        "id_kategori": 5,
        "kategori": "Penerangan",
        "total_stok": 45,
        "sedang_disewa": 1,
        "disiapkan": 0,
        "persen_sedang_disewa": 2.22
      },
      {
        "id_kategori": 6,
        "kategori": "Sepatu & Pakaian",
        "total_stok": 92,
        "sedang_disewa": 0,
        "disiapkan": 0,
        "persen_sedang_disewa": 0
      },
      {
        "id_kategori": 7,
        "kategori": "Shelter & Camp",
        "total_stok": 65,
        "sedang_disewa": 1,
        "disiapkan": 1,
        "persen_sedang_disewa": 1.54
      },
      {
        "id_kategori": 8,
        "kategori": "Tenda",
        "total_stok": 72,
        "sedang_disewa": 3,
        "disiapkan": 0,
        "persen_sedang_disewa": 4.17
      }
    ],
    "dihitung_pada": "2026-12-06T07:17:09.616Z"
  },
  "tren": [
    {
      "periode": "2026-10-01",
      "jumlah_pesanan": 2,
      "pendapatan": 82500,
      "pengeluaran": 58000
    },
    {
      "periode": "2026-10-02",
      "jumlah_pesanan": 6,
      "pendapatan": 493500,
      "pengeluaran": 86000
    },
    {
      "periode": "2026-10-03",
      "jumlah_pesanan": 4,
      "pendapatan": 175500,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-04",
      "jumlah_pesanan": 1,
      "pendapatan": 31500,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-05",
      "jumlah_pesanan": 1,
      "pendapatan": 96000,
      "pengeluaran": 465000
    },
    {
      "periode": "2026-10-06",
      "jumlah_pesanan": 1,
      "pendapatan": 43000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-07",
      "jumlah_pesanan": 0,
      "pendapatan": 0,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-08",
      "jumlah_pesanan": 2,
      "pendapatan": 90000,
      "pengeluaran": 275000
    },
    {
      "periode": "2026-10-09",
      "jumlah_pesanan": 3,
      "pendapatan": 96000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-10",
      "jumlah_pesanan": 3,
      "pendapatan": 220000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-11",
      "jumlah_pesanan": 2,
      "pendapatan": 104000,
      "pengeluaran": 108000
    },
    {
      "periode": "2026-10-12",
      "jumlah_pesanan": 1,
      "pendapatan": 24000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-13",
      "jumlah_pesanan": 1,
      "pendapatan": 21000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-14",
      "jumlah_pesanan": 1,
      "pendapatan": 16000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-15",
      "jumlah_pesanan": 2,
      "pendapatan": 118000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-16",
      "jumlah_pesanan": 6,
      "pendapatan": 566500,
      "pengeluaran": 64000
    },
    {
      "periode": "2026-10-17",
      "jumlah_pesanan": 3,
      "pendapatan": 217500,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-18",
      "jumlah_pesanan": 3,
      "pendapatan": 274500,
      "pengeluaran": 88000
    },
    {
      "periode": "2026-10-19",
      "jumlah_pesanan": 1,
      "pendapatan": 54000,
      "pengeluaran": 45000
    },
    {
      "periode": "2026-10-20",
      "jumlah_pesanan": 2,
      "pendapatan": 102000,
      "pengeluaran": 47000
    },
    {
      "periode": "2026-10-21",
      "jumlah_pesanan": 1,
      "pendapatan": 91000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-22",
      "jumlah_pesanan": 1,
      "pendapatan": 82000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-23",
      "jumlah_pesanan": 5,
      "pendapatan": 130000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-24",
      "jumlah_pesanan": 3,
      "pendapatan": 86000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-25",
      "jumlah_pesanan": 2,
      "pendapatan": 98000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-26",
      "jumlah_pesanan": 1,
      "pendapatan": 124500,
      "pengeluaran": 90000
    },
    {
      "periode": "2026-10-27",
      "jumlah_pesanan": 1,
      "pendapatan": 31000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-28",
      "jumlah_pesanan": 1,
      "pendapatan": 108000,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-29",
      "jumlah_pesanan": 2,
      "pendapatan": 39000,
      "pengeluaran": 77000
    },
    {
      "periode": "2026-10-30",
      "jumlah_pesanan": 5,
      "pendapatan": 206500,
      "pengeluaran": 0
    },
    {
      "periode": "2026-10-31",
      "jumlah_pesanan": 3,
      "pendapatan": 58000,
      "pengeluaran": 38000
    }
  ],
  "keuangan": {
    "pendapatan": 3879500,
    "pengeluaran": 1441000,
    "jumlah_transaksi_pengeluaran": 14,
    "pengeluaran_per_jenis": [
      {
        "jenis": "OPERASIONAL",
        "jumlah_transaksi": 5,
        "total": 574000,
        "porsi_persen": 39.83
      },
      {
        "jenis": "LAUNDRY",
        "jumlah_transaksi": 5,
        "total": 406000,
        "porsi_persen": 28.17
      },
      {
        "jenis": "PEMBELIAN_ALAT",
        "jumlah_transaksi": 1,
        "total": 240000,
        "porsi_persen": 16.66
      },
      {
        "jenis": "PERBAIKAN",
        "jumlah_transaksi": 2,
        "total": 163000,
        "porsi_persen": 11.31
      },
      {
        "jenis": "LAINNYA",
        "jumlah_transaksi": 1,
        "total": 58000,
        "porsi_persen": 4.02
      }
    ],
    "laba_operasional_kotor": 2438500,
    "rasio_biaya_persen": 37.14,
    "cakupan_pengeluaran": "semua",
    "catatan": [
      "Pendapatan dihitung dari pesanan DIKEMBALIKAN; pesanan yang masih berjalan ditampilkan terpisah.",
      "Laba operasional kotor belum dikurangi gaji pegawai, sewa tempat, pajak, dan penyusutan alat."
    ]
  },
  "sumber_data": "sintetis",
  "dibuat_pada": "2026-12-06T07:17:09.616Z"
};
