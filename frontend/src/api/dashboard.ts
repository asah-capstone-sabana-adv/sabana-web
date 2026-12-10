import { apiClient } from './client';
import { isMockOrders } from './env';
import { ApiRequestError } from './errors';
import { filenameFromContentDisposition } from '../utils/downloadFile';

/**
 * Kontrak GET /api/v1/dashboard/summary (Dasbor Pemantauan Bisnis, fitur DS 4).
 * Nama field mengikuti respons backend apa adanya (snake_case Bahasa Indonesia)
 * supaya mudah dicocokkan dengan dokumen sabana-data/docs/integrasi_dasbor.md.
 */
export type StatusPesananDTO = 'DIAJUKAN' | 'DISIAPKAN' | 'DIAMBIL' | 'DIKEMBALIKAN' | 'BATAL';
export type JenisPengeluaranDTO = 'LAUNDRY' | 'PERBAIKAN' | 'PEMBELIAN_ALAT' | 'OPERASIONAL' | 'LAINNYA';
export type GranularitasTren = 'hari' | 'pekan' | 'bulan';

export interface DashboardSummaryDTO {
  filter: {
    start: string;
    end: string;
    jumlah_hari: number;
    kategori_id: number | null;
    kategori_nama: string | null;
    granularitas_tren: GranularitasTren;
  };
  opsi_filter: {
    kategori: { id: number; nama: string }[];
    rentang_data: {
      pesanan_awal: string | null;
      pesanan_akhir: string | null;
      /** tanggal ambil terakhir pesanan DISIAPKAN/DIAMBIL/DIKEMBALIKAN */
      pesanan_sah_akhir?: string | null;
      pengeluaran_awal: string | null;
      pengeluaran_akhir: string | null;
    };
  };
  ringkasan: {
    jumlah_pesanan: number;
    pesanan_per_status: Record<StatusPesananDTO, number>;
    tingkat_batal_persen: number | null;
    unit_disewa: number;
    pendapatan: number;
    nilai_pesanan_berjalan: number;
    nilai_pesanan_batal: number;
    rata_nilai_pesanan: number | null;
    pelanggan_unik: number;
  };
  pembanding: {
    start: string;
    end: string;
    jumlah_pesanan: number;
    pendapatan: number;
    unit_disewa: number;
    perubahan_persen: {
      jumlah_pesanan: number | null;
      pendapatan: number | null;
      unit_disewa: number | null;
    };
  };
  alat_terlaris: {
    id_alat: string;
    nama_alat: string;
    kategori: string;
    unit_disewa: number;
    jumlah_pesanan: number;
    pendapatan: number;
  }[];
  stok: {
    total_stok: number;
    sedang_disewa: number;
    persen_sedang_disewa: number | null;
    disiapkan_untuk_diambil: number;
    utilisasi_periode_persen: number | null;
    unit_hari_tersewa: number;
    per_kategori: {
      id_kategori: number;
      kategori: string;
      total_stok: number;
      sedang_disewa: number;
      disiapkan: number;
      persen_sedang_disewa: number | null;
    }[];
    dihitung_pada: string;
  };
  tren: { periode: string; jumlah_pesanan: number; pendapatan: number; pengeluaran: number }[];
  keuangan: {
    pendapatan: number;
    pengeluaran: number;
    jumlah_transaksi_pengeluaran: number;
    pengeluaran_per_jenis: {
      jenis: JenisPengeluaranDTO;
      jumlah_transaksi: number;
      total: number;
      porsi_persen: number | null;
    }[];
    laba_operasional_kotor: number;
    rasio_biaya_persen: number | null;
    cakupan_pengeluaran: 'semua' | 'biaya_alat_kategori';
    catatan: string[];
  };
  sumber_data: string;
  dibuat_pada: string;
}

export interface DashboardFilter {
  start?: string;
  end?: string;
  categoryId?: number | null;
}

export interface DashboardResult {
  data: DashboardSummaryDTO;
  /** true bila angka berasal dari cuplikan demo, bukan basis data live. */
  isDemo: boolean;
}

export const dashboardApi = {
  async getSummary(filter: DashboardFilter = {}): Promise<DashboardResult> {
    if (isMockOrders()) {
      const { MOCK_DASHBOARD_SUMMARY } = await import('../mocks/mockDashboard');
      return { data: MOCK_DASHBOARD_SUMMARY, isDemo: true };
    }

    const params: Record<string, string | number> = {};
    if (filter.start) params.start = filter.start;
    if (filter.end) params.end = filter.end;
    if (filter.categoryId) params.category_id = filter.categoryId;

    const res = await apiClient.get<{ data: DashboardSummaryDTO }>('/dashboard/summary', { params });
    return { data: res.data.data, isDemo: false };
  },

  /**
   * Unduh Laporan Keuangan Sewa (rekap pendapatan dan pengeluaran) dalam PDF untuk filter yang sama
   * dengan dasbor. Tidak tersedia di mode demo karena laporan dihitung dari basis data.
   */
  async downloadFinancialReport(filter: DashboardFilter = {}): Promise<FinancialReportFile> {
    if (isMockOrders()) {
      throw new Error('Unduh PDF hanya tersedia saat terhubung ke basis data, bukan di mode demo.');
    }

    const params: Record<string, string | number> = {};
    if (filter.start) params.start = filter.start;
    if (filter.end) params.end = filter.end;
    if (filter.categoryId) params.category_id = filter.categoryId;

    try {
      const res = await apiClient.get<Blob>('/dashboard/financial-report.pdf', {
        params,
        responseType: 'blob',
        headers: { Accept: 'application/pdf' },
        timeout: 90000,
      });
      const header = res.headers['content-disposition'] as string | undefined;
      const fallback = `laporan-keuangan-sabana_${filter.start ?? 'periode'}_${filter.end ?? 'ini'}.pdf`;
      return { blob: res.data, filename: filenameFromContentDisposition(header) ?? fallback };
    } catch (err) {
      // Badan galat berupa Blob, jadi pesan server tidak terbaca; beri pesan menurut status.
      const status = err instanceof ApiRequestError ? err.status : undefined;
      if (status === 422) throw new Error('Filter tanggal tidak valid. Periksa rentang tanggal lalu coba lagi.');
      if (status === 404) throw new Error('Kategori yang dipilih tidak ditemukan.');
      if (status === 401) throw new Error('Sesi berakhir. Silakan masuk kembali.');
      throw new Error('Gagal membuat laporan PDF. Coba lagi beberapa saat lagi.');
    }
  },
};

export interface FinancialReportFile {
  blob: Blob;
  filename: string;
}
