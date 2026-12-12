import { apiClient } from './client';
import { isMockOrders } from './env';

export interface BusinessInsightItem {
  category: string;
  title: string;
  description: string;
  recommendation: string;
}

export interface DsForecastWeek {
  minggu: string;
  unit: number;
  unit_bawah: number;
  unit_atas: number;
  pendapatan: number;
  pendapatan_bawah: number;
  pendapatan_atas: number;
}

export interface DsForecastHoldoutMetric {
  Model: string;
  'MAE (Rp)': number;
  'MAPE (%)': number;
  'Bias (Rp)': number;
  MASE: number;
  Peringkat: number;
}

export interface DsForecastData {
  skema_versi: number;
  dibuat_pada: string;
  sumber_data: string;
  model_unit: string;
  model_pendapatan: string;
  metrik_holdout?: DsForecastHoldoutMetric[];
  minggu: DsForecastWeek[];
  catatan?: string[];
}

export interface DsRevenueRecapData {
  sumber_data: string;
  batas_historis?: string;
  rentang_tanggal_ambil?: {
    mulai: string;
    akhir: string;
  };
  dasar_rekap: string;
  pesanan_dikembalikan: {
    jumlah: number;
    pendapatan: number;
    unit_disewa: number;
    pelanggan_unik: number;
    rata_nilai_pesanan: number;
  };
  pesanan_sah_non_batal?: {
    jumlah: number;
    pendapatan: number;
    unit_disewa: number;
    pelanggan_unik: number;
    rata_nilai_pesanan: number;
  };
  pesanan_batal?: {
    jumlah: number;
    nilai_dikeluarkan: number;
  };
  kategori_teratas: string;
  alat_teratas: {
    id_alat: string;
    nama_alat: string;
    pendapatan: number;
    unit_disewa: number;
  };
}

export interface BusinessInsightData {
  period: string;
  generatedAt: string;
  dataSource: string;
  insights: BusinessInsightItem[];
  forecast: DsForecastData | null;
  revenueRecap: DsRevenueRecapData | null;
}

interface BusinessInsightResponseDTO {
  data: {
    period: string;
    generated_at: string;
    data_source?: string;
    insights?: BusinessInsightItem[];
    forecast?: DsForecastData | null;
    revenue_recap?: DsRevenueRecapData | null;
  };
}

const MOCK_FORECAST: DsForecastData = {
  skema_versi: 1,
  dibuat_pada: '2026-12-02T21:43:21.003639+07:00',
  sumber_data: 'sintetis',
  model_unit: 'Huber (kalender + level)',
  model_pendapatan: 'Huber (kalender + level)',
  metrik_holdout: [
    {
      Model: 'Huber (kalender + level)',
      'MAE (Rp)': 189428,
      'MAPE (%)': 22.6,
      'Bias (Rp)': -14849,
      MASE: 0.705,
      Peringkat: 1,
    },
    {
      Model: 'Ridge (kalender + level)',
      'MAE (Rp)': 207948,
      'MAPE (%)': 25.9,
      'Bias (Rp)': 40859,
      MASE: 0.773,
      Peringkat: 2,
    },
    {
      Model: 'Seasonal Naive (t-52)',
      'MAE (Rp)': 244333,
      'MAPE (%)': 29.2,
      'Bias (Rp)': -5667,
      MASE: 1.0,
      Peringkat: 3,
    },
  ],
  minggu: [
    {
      minggu: '2026-11-02',
      unit: 41,
      unit_bawah: 20,
      unit_atas: 57,
      pendapatan: 624240,
      pendapatan_bawah: 283699,
      pendapatan_atas: 1165225,
    },
    {
      minggu: '2026-11-09',
      unit: 41,
      unit_bawah: 17,
      unit_atas: 56,
      pendapatan: 613361,
      pendapatan_bawah: 272820,
      pendapatan_atas: 1154346,
    },
    {
      minggu: '2026-11-16',
      unit: 40,
      unit_bawah: 15,
      unit_atas: 54,
      pendapatan: 613188,
      pendapatan_bawah: 272647,
      pendapatan_atas: 1154173,
    },
    {
      minggu: '2026-11-23',
      unit: 38,
      unit_bawah: 13,
      unit_atas: 53,
      pendapatan: 597510,
      pendapatan_bawah: 256969,
      pendapatan_atas: 1138495,
    },
  ],
  catatan: [
    'Seluruh angka berasal dari transaksi sintetis, bukan nota riil.',
    'Interval unit 90% dihitung dari kuantil residual pekan development, bukan asumsi normal.',
    'Model final dipilih sebelum holdout (Huber, lebih tahan terhadap pekan ekstrem). Evaluasi holdout bersifat ex-ante.',
    'Pendapatan adalah nilai sewa, tanpa denda dan tanpa pengeluaran.',
  ],
};

const MOCK_REVENUE_RECAP: DsRevenueRecapData = {
  sumber_data: 'sintetis',
  batas_historis: '2026-11-16',
  rentang_tanggal_ambil: {
    mulai: '2024-01-01',
    akhir: '2026-11-06',
  },
  dasar_rekap: 'pesanan DIKEMBALIKAN',
  pesanan_dikembalikan: {
    jumlah: 2455,
    pendapatan: 115972500,
    unit_disewa: 7705,
    pelanggan_unik: 399,
    rata_nilai_pesanan: 47239.31,
  },
  pesanan_sah_non_batal: {
    jumlah: 2461,
    pendapatan: 116229500,
    unit_disewa: 7723,
    pelanggan_unik: 399,
    rata_nilai_pesanan: 47228.57,
  },
  pesanan_batal: {
    jumlah: 104,
    nilai_dikeluarkan: 4885500,
  },
  kategori_teratas: 'Tenda',
  alat_teratas: {
    id_alat: 'TND-04',
    nama_alat: 'Tenda Tendaki Borneo / Java 4',
    pendapatan: 14020000,
    unit_disewa: 292,
  },
};

export const insightsApi = {
  async getBusinessInsights(period?: string): Promise<BusinessInsightData> {
    if (isMockOrders()) {
      return {
        period: period || new Date().toISOString().slice(0, 7),
        generatedAt: new Date().toISOString(),
        dataSource: 'sintetis',
        insights: [
          {
            category: 'POPULAR_ITEMS',
            title: 'Tenda Tendaki Borneo / Java 4 Paling Diminati',
            description:
              'Penyewaan Tenda Tendaki Borneo / Java 4 memiliki tingkat pemesanan unit tertinggi pada operasional toko.',
            recommendation:
              'Pertimbangkan untuk menambah stok unit Tenda Tendaki Borneo / Java 4 menjelang musim liburan dan akhir pekan.',
          },
          {
            category: 'CUSTOMER_DEMOGRAPHY',
            title: 'Porsi Pelanggan Luar Wilayah',
            description:
              'Sebanyak 62% penyewa terdaftar berdomisili dari kategori luar daerah.',
            recommendation:
              'Optimalkan promosi paket sewa 3H2M untuk mengakomodasi kebutuhan pendaki luar daerah.',
          },
          {
            category: 'STOCK_EFFICIENCY',
            title: 'Pemanfaatan Kapasitas Alat Tidur',
            description:
              'Sleeping bag dan matras memiliki rasio utilisasi tinggi pada jadwal libur nasional.',
            recommendation:
              'Sediakan paket bundling tenda dan alat tidur untuk memaksimalkan kepuasan penyewa.',
          },
        ],
        forecast: MOCK_FORECAST,
        revenueRecap: MOCK_REVENUE_RECAP,
      };
    }

    const res = await apiClient.get<BusinessInsightResponseDTO>('/insights/business-insight', {
      params: period ? { period } : undefined,
    });

    const payload = res.data?.data;
    return {
      period: payload?.period || period || new Date().toISOString().slice(0, 7),
      generatedAt: payload?.generated_at || new Date().toISOString(),
      dataSource: payload?.data_source || payload?.forecast?.sumber_data || payload?.revenue_recap?.sumber_data || 'database',
      insights: Array.isArray(payload?.insights) ? payload.insights : [],
      forecast: payload?.forecast ?? null,
      revenueRecap: payload?.revenue_recap ?? null,
    };
  },
};
