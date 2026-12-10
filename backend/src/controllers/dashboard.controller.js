const dashboardService = require('../services/dashboard.service');
const financialReportService = require('../services/financialReport.service');
const { renderFinancialReportPdf } = require('../utils/financialReportPdf');
const cache = require('../utils/cache');

// Prefix `insights:` ikut dibersihkan invalidateInsightCache() setiap kali pesanan berubah,
// jadi dasbor tidak pernah menampilkan angka basi setelah pegawai mengubah status pesanan.
const CACHE_PREFIX = 'insights:dashboard:';
const DASHBOARD_TTL_MS = 30 * 1000;

const getDashboardSummary = async (req, res, next) => {
  try {
    const { start = '', end = '', category_id: categoryId = '' } = req.query;
    const cacheKey = `${CACHE_PREFIX}${start}|${end}|${categoryId}`;
    res.set('Cache-Control', 'private, no-cache');

    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({ data: cached });
    }

    const data = await dashboardService.getDashboardSummary(req.query);
    cache.set(cacheKey, data, DASHBOARD_TTL_MS);
    res.set('X-Cache', 'MISS');
    return res.status(200).json({ data });
  } catch (error) {
    next(error);
  }
};

/**
 * Laporan Keuangan Sewa (rekap pendapatan dan pengeluaran) sebagai PDF unduhan.
 * Memakai filter yang sama dengan /dashboard/summary; tidak di-cache karena berisi waktu cetak.
 */
const getFinancialReportPdf = async (req, res, next) => {
  try {
    const report = await financialReportService.getFinancialReport(req.query);
    const pdf = await renderFinancialReportPdf(report);
    const filename = financialReportService.buildReportFilename(report.filter);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdf.length,
      'Cache-Control': 'private, no-store',
      'Access-Control-Expose-Headers': 'Content-Disposition',
    });
    return res.status(200).send(pdf);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardSummary,
  getFinancialReportPdf,
};
