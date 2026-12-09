import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExportOrdersResponseDTO, ExportedOrderDTO } from '../api/exports';
import {
  buildOrdersPdfBytes,
  buildOrdersXlsxBytes,
  summarizeExportedOrders,
} from './orderExport';

const makeOrder = (overrides: Partial<ExportedOrderDTO> = {}): ExportedOrderDTO => ({
  id_pesanan: 'ORD-001',
  sumber_pesanan: 'whatsapp',
  status_sewa: 'DIAMBIL',
  asal_wilayah: 'Sleman & Sekitar',
  metode_bayar: 'QRIS',
  tanggal_ambil: '2026-12-08',
  tanggal_kembali: '2026-12-10',
  total_biaya: 175000,
  item_pesanan: [
    {
      id_alat: 10,
      ukuran: null,
      jumlah_sewa: 2,
      subtotal: 140000,
      item_id: 10,
      size: null,
      quantity: 2,
    },
    {
      id_alat: 11,
      ukuran: 'L',
      jumlah_sewa: 1,
      subtotal: 35000,
      item_id: 11,
      size: 'L',
      quantity: 1,
    },
  ],
  order_id: 'ORD-001',
  source: 'whatsapp',
  status: 'DIAMBIL',
  customer_origin: 'Sleman & Sekitar',
  payment_method: 'QRIS',
  pickup_date: '2026-12-08',
  return_date: '2026-12-10',
  rental_days: 3,
  total_cost: 175000,
  created_at: '2026-12-07T08:00:00.000Z',
  items: [
    {
      id_alat: 10,
      ukuran: null,
      jumlah_sewa: 2,
      subtotal: 140000,
      item_id: 10,
      size: null,
      quantity: 2,
    },
    {
      id_alat: 11,
      ukuran: 'L',
      jumlah_sewa: 1,
      subtotal: 35000,
      item_id: 11,
      size: 'L',
      quantity: 1,
    },
  ],
  ...overrides,
});

const SAMPLE_RESPONSE: ExportOrdersResponseDTO = {
  data: [
    makeOrder(),
    makeOrder({
      id_pesanan: 'ORD-002',
      order_id: 'ORD-002',
      status_sewa: 'BATAL',
      status: 'BATAL',
      asal_wilayah: 'Bantul & Gunung Kidul',
      customer_origin: 'Bantul & Gunung Kidul',
      total_biaya: 90000,
      total_cost: 90000,
    }),
  ],
  meta: {
    total_records: 2,
    exported_at: '2026-12-09T06:00:00.000Z',
  },
};

test('summarizeExportedOrders excludes Batal from revenue and maps equipment names', () => {
  const equipmentNames = new Map<number, string>([
    [10, 'Carrier 60L & Frame'],
    [11, 'Jaket Gunung <Pro>'],
  ]);
  const summary = summarizeExportedOrders(SAMPLE_RESPONSE, {
    equipmentNameById: equipmentNames,
    generatedAt: new Date('2026-12-09T06:00:00.000Z'),
  });

  assert.equal(summary.totalOrders, 2);
  assert.equal(summary.nonCanceledOrders, 1);
  assert.equal(summary.canceledOrders, 1);
  assert.equal(summary.totalUnits, 3);
  assert.equal(summary.totalRevenue, 175000);
  assert.match(summary.orders[0].itemsSummary, /Carrier 60L & Frame \(2x\)/);
  assert.match(summary.orders[0].itemsSummary, /Jaket Gunung <Pro> \[L\] \(1x\)/);
});

test('buildOrdersXlsxBytes generates a valid OOXML ZIP archive with Ringkasan & Daftar Pesanan sheets', () => {
  const equipmentNames = new Map<number, string>([
    [10, 'Carrier 60L & Frame'],
    [11, 'Jaket <Waterproof>'],
  ]);
  const bytes = buildOrdersXlsxBytes(SAMPLE_RESPONSE, {
    equipmentNameById: equipmentNames,
    generatedAt: new Date('2026-12-09T06:00:00.000Z'),
  });

  // ZIP local file header PK\x03\x04
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);

  const rawText = new TextDecoder('utf-8').decode(bytes);
  assert.ok(rawText.includes('[Content_Types].xml'));
  assert.ok(rawText.includes('xl/workbook.xml'));
  assert.ok(rawText.includes('xl/styles.xml'));
  assert.ok(rawText.includes('xl/worksheets/sheet1.xml'));
  assert.ok(rawText.includes('xl/worksheets/sheet2.xml'));
  assert.ok(rawText.includes('Carrier 60L &amp; Frame (2x)'));
  assert.ok(rawText.includes('Jaket &lt;Waterproof&gt; [L] (1x)'));
});

test('buildOrdersPdfBytes creates valid PDF header/EOF, handles empty list, and paginates large sets', () => {
  const emptyBytes = buildOrdersPdfBytes(
    { data: [], meta: { total_records: 0, exported_at: '2026-12-09T06:00:00.000Z' } },
    { generatedAt: new Date('2026-12-09T06:00:00.000Z') }
  );
  const emptyText = new TextDecoder('latin1').decode(emptyBytes);
  assert.ok(emptyText.startsWith('%PDF-1.4'));
  assert.ok(emptyText.trimEnd().endsWith('%%EOF'));
  assert.ok(emptyText.includes('Belum ada data pesanan'));

  const manyOrders: ExportOrdersResponseDTO = {
    data: Array.from({ length: 45 }, (_, idx) =>
      makeOrder({
        id_pesanan: `ORD-${String(idx + 1).padStart(3, '0')}`,
        order_id: `ORD-${String(idx + 1).padStart(3, '0')}`,
        asal_wilayah: 'Sleman (Utara)\\Jombor',
        customer_origin: 'Sleman (Utara)\\Jombor',
      })
    ),
    meta: { total_records: 45, exported_at: '2026-12-09T06:00:00.000Z' },
  };

  const multiBytes = buildOrdersPdfBytes(manyOrders, {
    equipmentNameById: new Map([[10, 'Tenda Dome (4P)\\Alu']]),
    generatedAt: new Date('2026-12-09T06:00:00.000Z'),
  });
  const multiText = new TextDecoder('latin1').decode(multiBytes);
  assert.ok(multiText.startsWith('%PDF-1.4'));
  assert.ok(multiText.trimEnd().endsWith('%%EOF'));
  const pageMatches = multiText.match(/\/Type \/Page\b/g) ?? [];
  assert.ok(pageMatches.length >= 2, `Expected >=2 pages, got ${pageMatches.length}`);
  assert.ok(multiText.includes('Halaman 1 / '));
});
