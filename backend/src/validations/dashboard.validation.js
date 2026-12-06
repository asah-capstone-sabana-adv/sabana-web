const Joi = require('joi');

const isoDate = Joi.string()
  .pattern(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/)
  .messages({ 'string.pattern.base': 'Format tanggal harus YYYY-MM-DD' });

// Rentang maksimum 3 tahun + 1 hari supaya satu permintaan tetap ringan bagi basis data.
const MAX_RANGE_DAYS = 1097;

const getDashboardSummarySchema = {
  query: Joi.object({
    start: isoDate.optional(),
    end: isoDate.optional(),
    category_id: Joi.number().integer().min(1).optional().messages({
      'number.base': 'category_id harus berupa angka id kategori',
    }),
  }).custom((value, helpers) => {
    if (value.start && value.end) {
      const start = new Date(`${value.start}T00:00:00Z`);
      const end = new Date(`${value.end}T00:00:00Z`);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        return helpers.message('Tanggal tidak valid');
      }
      if (start > end) {
        return helpers.message('Tanggal mulai (start) tidak boleh setelah tanggal akhir (end)');
      }
      if ((end - start) / 86400000 + 1 > MAX_RANGE_DAYS) {
        return helpers.message(`Rentang tanggal maksimal ${MAX_RANGE_DAYS} hari`);
      }
    }
    return value;
  }),
};

module.exports = {
  getDashboardSummarySchema,
  MAX_RANGE_DAYS,
};
