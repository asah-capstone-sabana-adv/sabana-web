import { apiClient } from './client';
import { isMockOrders } from './env';

export interface BusinessInsightItem {
  category: string;
  title: string;
  description: string;
  recommendation: string;
}

export interface BusinessInsightData {
  period: string;
  generatedAt: string;
  insights: BusinessInsightItem[];
}

interface BusinessInsightResponseDTO {
  data: {
    period: string;
    generated_at: string;
    insights: BusinessInsightItem[];
  };
}

export const insightsApi = {
  async getBusinessInsights(period?: string): Promise<BusinessInsightData> {
    if (isMockOrders()) {
      return {
        period: period || new Date().toISOString().slice(0, 7),
        generatedAt: new Date().toISOString(),
        insights: [
          {
            category: 'POPULAR_ITEMS',
            title: 'Tenda Dome Kapasitas 4 Orang Paling Diminati',
            description:
              'Penyewaan Tenda Dome Kapasitas 4 Orang memiliki tingkat pemesanan unit tertinggi pada operasional toko.',
            recommendation:
              'Pertimbangkan untuk menambah stok unit Tenda Dome Kapasitas 4 Orang menjelang musim liburan dan akhir pekan.',
          },
          {
            category: 'CUSTOMER_DEMOGRAPHY',
            title: 'Porsi Pelanggan Luar Wilayah',
            description:
              'Sebanyak 62% penyewa terdaftar berdomisili dari kategori luar daerah.',
            recommendation:
              'Optimalkan promosi paket sewa 3H2M untuk mengakomodasi kebutuhan pendaki luar daerah.',
          },
        ],
      };
    }

    const res = await apiClient.get<BusinessInsightResponseDTO>('/insights/business-insight', {
      params: period ? { period } : undefined,
    });

    return {
      period: res.data.data.period,
      generatedAt: res.data.data.generated_at,
      insights: res.data.data.insights,
    };
  },
};
