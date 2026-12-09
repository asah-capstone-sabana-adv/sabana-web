import type { ExportOrdersResponseDTO, ExportedOrderDTO } from '../api/exports';

export interface OrderExportOptions {
  equipmentNameById?: Map<number, string>;
  generatedAt?: Date;
}

export type CanonicalExportStatus =
  | 'Diajukan'
  | 'Disiapkan'
  | 'Diambil'
  | 'Dikembalikan'
  | 'Batal';

export interface NormalizedExportOrder {
  orderId: string;
  source: string;
  status: CanonicalExportStatus;
  customerOrigin: string;
  paymentMethod: string;
  pickupDate: string;
  returnDate: string;
  rentalDays: number;
  totalUnits: number;
  itemsSummary: string;
  totalCost: number;
}

export interface ExportStatusSummary {
  status: CanonicalExportStatus;
  count: number;
  revenue: number;
}

export interface ExportOrdersSummary {
  generatedAtIso: string;
  generatedAtLabel: string;
  totalOrders: number;
  nonCanceledOrders: number;
  canceledOrders: number;
  totalUnits: number;
  totalRevenue: number;
  byStatus: ExportStatusSummary[];
  orders: NormalizedExportOrder[];
}

const CANONICAL_STATUSES: CanonicalExportStatus[] = [
  'Diajukan',
  'Disiapkan',
  'Diambil',
  'Dikembalikan',
  'Batal',
];

const UTF8_ENCODER = new TextEncoder();

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array): number => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const normalizeStatus = (raw: string | undefined): CanonicalExportStatus => {
  const v = (raw || '').trim().toLowerCase();
  if (v === 'diajukan' || v === 'booking' || v === 'pending') return 'Diajukan';
  if (v === 'disiapkan' || v === 'preparing') return 'Disiapkan';
  if (v === 'diambil' || v === 'rented' || v === 'active') return 'Diambil';
  if (v === 'dikembalikan' || v === 'returned' || v === 'selesai' || v === 'completed') {
    return 'Dikembalikan';
  }
  if (v === 'batal' || v === 'dibatalkan' || v === 'canceled' || v === 'cancelled') {
    return 'Batal';
  }
  return 'Diajukan';
};

const normalizeSource = (raw: string | undefined): string => {
  const v = (raw || '').trim().toLowerCase();
  if (v.includes('wa') || v === 'whatsapp') return 'WhatsApp';
  if (v.includes('walk')) return 'Walk-in';
  if (v.includes('kat') || v.includes('cat')) return 'Katalog';
  return raw?.trim() || '-';
};

const normalizePaymentMethod = (raw: string | undefined): string => {
  const v = (raw || '').trim().toUpperCase();
  if (!v) return '-';
  if (v === 'CASH' || v === 'TUNAI') return 'Tunai';
  if (v === 'TRANSFER') return 'Transfer';
  if (v === 'QRIS') return 'QRIS';
  return raw!.trim();
};

const calculateDays = (pickupDate: string, returnDate: string, fallback?: number): number => {
  if (typeof fallback === 'number' && Number.isFinite(fallback) && fallback > 0) {
    return Math.round(fallback);
  }
  const p = new Date(`${pickupDate.slice(0, 10)}T00:00:00Z`);
  const r = new Date(`${returnDate.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(p.getTime()) || Number.isNaN(r.getTime())) return 1;
  const diff = Math.round((r.getTime() - p.getTime()) / (1000 * 3600 * 24));
  return Math.max(1, diff + 1);
};

const formatDateShort = (raw: string): string => {
  const iso = (raw || '').slice(0, 10);
  const parts = iso.split('-');
  if (parts.length !== 3) return iso || '-';
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
};

const formatTimestampId = (date: Date): string => {
  const pad = (n: number) => String(n).padStart(2, '0');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Ags', 'Sep', 'Okt', 'Nov', 'Des'];
  const day = pad(date.getDate());
  const mon = months[date.getMonth()] || 'Jan';
  const year = date.getFullYear();
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  return `${day} ${mon} ${year}, ${hh}:${mm}`;
};

const formatRupiahNumber = (amount: number): string => {
  const rounded = Math.round(Number(amount) || 0);
  const abs = Math.abs(rounded).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return rounded < 0 ? `-Rp${abs}` : `Rp${abs}`;
};

const normalizeOrder = (
  raw: ExportedOrderDTO,
  equipmentNameById?: Map<number, string>
): NormalizedExportOrder => {
  const orderId = (raw.id_pesanan || raw.order_id || '-').trim();
  const status = normalizeStatus(raw.status_sewa || raw.status);
  const source = normalizeSource(raw.sumber_pesanan || raw.source);
  const customerOrigin = (raw.asal_wilayah || raw.customer_origin || '-').trim();
  const paymentMethod = normalizePaymentMethod(raw.metode_bayar || raw.payment_method);
  const pickupDate = (raw.tanggal_ambil || raw.pickup_date || '').slice(0, 10);
  const returnDate = (raw.tanggal_kembali || raw.return_date || '').slice(0, 10);
  const rentalDays = calculateDays(pickupDate, returnDate, raw.rental_days);
  const totalCost = Math.round(Number(raw.total_biaya ?? raw.total_cost) || 0);

  const rawItems = Array.isArray(raw.item_pesanan) && raw.item_pesanan.length > 0
    ? raw.item_pesanan
    : Array.isArray(raw.items)
      ? raw.items
      : [];

  let totalUnits = 0;
  const itemTexts = rawItems.map((it) => {
    const id = Number(it.id_alat ?? it.item_id) || 0;
    const qty = Math.max(0, Math.round(Number(it.jumlah_sewa ?? it.quantity) || 0));
    const size = (it.ukuran ?? it.size ?? '').trim();
    totalUnits += qty;
    const baseName = equipmentNameById?.get(id) || (id > 0 ? `Alat #${id}` : 'Alat');
    const sizeSuffix = size ? ` [${size}]` : '';
    return `${baseName}${sizeSuffix} (${qty}x)`;
  });

  return {
    orderId,
    source,
    status,
    customerOrigin,
    paymentMethod,
    pickupDate,
    returnDate,
    rentalDays,
    totalUnits,
    itemsSummary: itemTexts.length > 0 ? itemTexts.join(', ') : '-',
    totalCost,
  };
};

export const summarizeExportedOrders = (
  res: ExportOrdersResponseDTO,
  options: OrderExportOptions = {}
): ExportOrdersSummary => {
  const generatedAt = options.generatedAt ?? (
    res.meta?.exported_at && !Number.isNaN(Date.parse(res.meta.exported_at))
      ? new Date(res.meta.exported_at)
      : new Date()
  );

  const rawOrders = Array.isArray(res?.data) ? res.data : [];
  const orders = rawOrders.map((o) => normalizeOrder(o, options.equipmentNameById));

  const statusBuckets = new Map<CanonicalExportStatus, { count: number; revenue: number }>();
  for (const s of CANONICAL_STATUSES) {
    statusBuckets.set(s, { count: 0, revenue: 0 });
  }

  let nonCanceledOrders = 0;
  let canceledOrders = 0;
  let totalUnits = 0;
  let totalRevenue = 0;

  for (const o of orders) {
    const bucket = statusBuckets.get(o.status)!;
    bucket.count += 1;
    bucket.revenue += o.totalCost;

    if (o.status === 'Batal') {
      canceledOrders += 1;
    } else {
      nonCanceledOrders += 1;
      totalUnits += o.totalUnits;
      totalRevenue += o.totalCost;
    }
  }

  return {
    generatedAtIso: generatedAt.toISOString(),
    generatedAtLabel: formatTimestampId(generatedAt),
    totalOrders: orders.length,
    nonCanceledOrders,
    canceledOrders,
    totalUnits,
    totalRevenue,
    byStatus: CANONICAL_STATUSES.map((status) => ({
      status,
      count: statusBuckets.get(status)!.count,
      revenue: statusBuckets.get(status)!.revenue,
    })),
    orders,
  };
};

// ============================================================================
// EXCEL (.xlsx) OOXML + ZIP (STORE) GENERATOR
// ============================================================================

const escapeXml = (value: string): string =>
  value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const columnIndexToLetters = (colIndexZeroBased: number): string => {
  let n = colIndexZeroBased + 1;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
};

interface SheetCell {
  value: string | number;
  style?: number;
}

const buildWorksheetXml = (
  rows: SheetCell[][],
  colWidths: number[],
  freezeHeaderRow?: number
): string => {
  const colsXml = colWidths
    .map(
      (w, idx) =>
        `<col min="${idx + 1}" max="${idx + 1}" width="${w}" customWidth="1"/>`
    )
    .join('');

  const rowsXml = rows
    .map((cells, rIdx) => {
      const rowNum = rIdx + 1;
      const cellsXml = cells
        .map((cell, cIdx) => {
          const ref = `${columnIndexToLetters(cIdx)}${rowNum}`;
          const styleAttr = typeof cell.style === 'number' ? ` s="${cell.style}"` : '';
          if (typeof cell.value === 'number' && Number.isFinite(cell.value)) {
            return `<c r="${ref}"${styleAttr}><v>${cell.value}</v></c>`;
          }
          const text = escapeXml(String(cell.value ?? ''));
          return `<c r="${ref}"${styleAttr} t="inlineStr"><is><t xml:space="preserve">${text}</t></is></c>`;
        })
        .join('');
      return `<row r="${rowNum}">${cellsXml}</row>`;
    })
    .join('');

  const sheetViewsXml = freezeHeaderRow
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${freezeHeaderRow}" topLeftCell="A${freezeHeaderRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  ${sheetViewsXml}
  <sheetFormatPr defaultRowHeight="20"/>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
</worksheet>`;
};

interface ZipEntryInput {
  name: string;
  data: Uint8Array;
}

const buildZipArchive = (entries: ZipEntryInput[], modifiedAt: Date): Uint8Array => {
  const dosTime =
    ((modifiedAt.getHours() & 0x1f) << 11) |
    ((modifiedAt.getMinutes() & 0x3f) << 5) |
    ((modifiedAt.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((Math.max(1980, modifiedAt.getFullYear()) - 1980) & 0x7f) << 9) |
    (((modifiedAt.getMonth() + 1) & 0x0f) << 5) |
    (modifiedAt.getDate() & 0x1f);

  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = UTF8_ENCODER.encode(entry.name);
    const data = entry.data;
    const sum = crc32(data);

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
    lv.setUint16(8, 0, true); // STORE
    lv.setUint16(10, dosTime, true);
    lv.setUint16(12, dosDate, true);
    lv.setUint32(14, sum, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    localParts.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, dosTime, true);
    cv.setUint16(14, dosDate, true);
    cv.setUint32(16, sum, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true);
    cv.setUint16(32, 0, true);
    cv.setUint16(34, 0, true);
    cv.setUint16(36, 0, true);
    cv.setUint32(38, 0, true);
    cv.setUint32(42, offset, true);
    centralHeader.set(nameBytes, 46);

    centralParts.push(centralHeader);
    offset += localHeader.length + data.length;
  }

  let centralSize = 0;
  for (const part of centralParts) centralSize += part.length;

  const endRecord = new Uint8Array(22);
  const ev = new DataView(endRecord.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + endRecord.length;
  const output = new Uint8Array(totalSize);
  let cursor = 0;
  for (const part of localParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  for (const part of centralParts) {
    output.set(part, cursor);
    cursor += part.length;
  }
  output.set(endRecord, cursor);
  return output;
};

export const buildOrdersXlsxBytes = (
  res: ExportOrdersResponseDTO,
  options: OrderExportOptions = {}
): Uint8Array => {
  const summary = summarizeExportedOrders(res, options);
  const generatedAt = options.generatedAt ?? new Date();

  const summaryRows: SheetCell[][] = [
    [{ value: 'LAPORAN PESANAN & PENDAPATAN (ANONIM)', style: 1 }],
    [{ value: 'Sabana Adventure Jombor - Data tanpa identitas pelanggan', style: 2 }],
    [{ value: `Diekspor pada: ${summary.generatedAtLabel}`, style: 2 }],
    [],
    [
      { value: 'Metrik Utama', style: 3 },
      { value: 'Nilai', style: 3 },
      { value: 'Keterangan', style: 3 },
    ],
    [
      { value: 'Total Pesanan Tercatat', style: 7 },
      { value: summary.totalOrders, style: 5 },
      { value: 'Seluruh status pesanan dalam ekspor', style: 4 },
    ],
    [
      { value: 'Pesanan Aktif & Selesai (Non-Batal)', style: 7 },
      { value: summary.nonCanceledOrders, style: 5 },
      { value: 'Diajukan, Disiapkan, Diambil, Dikembalikan', style: 4 },
    ],
    [
      { value: 'Pesanan Batal', style: 7 },
      { value: summary.canceledOrders, style: 5 },
      { value: 'Dikecualikan dari omzet bersih', style: 4 },
    ],
    [
      { value: 'Total Unit Alat Disewa (Non-Batal)', style: 7 },
      { value: summary.totalUnits, style: 5 },
      { value: 'Akumulasi kuantitas item non-batal', style: 4 },
    ],
    [
      { value: 'Total Pendapatan (Non-Batal)', style: 7 },
      { value: summary.totalRevenue, style: 8 },
      { value: 'Total nilai transaksi non-batal (Rp)', style: 4 },
    ],
    [],
    [
      { value: 'Status Pesanan', style: 3 },
      { value: 'Jumlah Pesanan', style: 3 },
      { value: 'Total Nilai Transaksi (Rp)', style: 3 },
    ],
    ...summary.byStatus.map((row) => [
      { value: row.status, style: 4 },
      { value: row.count, style: 5 },
      { value: row.revenue, style: 6 },
    ]),
  ];

  const orderHeader: SheetCell[] = [
    { value: 'No', style: 3 },
    { value: 'ID Pesanan', style: 3 },
    { value: 'Sumber', style: 3 },
    { value: 'Status', style: 3 },
    { value: 'Asal Wilayah', style: 3 },
    { value: 'Metode Bayar', style: 3 },
    { value: 'Tanggal Ambil', style: 3 },
    { value: 'Tanggal Kembali', style: 3 },
    { value: 'Durasi (Hari)', style: 3 },
    { value: 'Total Unit', style: 3 },
    { value: 'Rincian Alat', style: 3 },
    { value: 'Total Biaya (Rp)', style: 3 },
  ];

  const orderRows: SheetCell[][] = [
    [{ value: 'DAFTAR PESANAN ANONIM - SABANA ADVENTURE JOMBOR', style: 1 }],
    [{ value: `Diekspor: ${summary.generatedAtLabel} | Total: ${summary.totalOrders} pesanan`, style: 2 }],
    orderHeader,
    ...summary.orders.map((o, idx) => [
      { value: idx + 1, style: 5 },
      { value: o.orderId, style: 4 },
      { value: o.source, style: 4 },
      { value: o.status, style: 4 },
      { value: o.customerOrigin, style: 4 },
      { value: o.paymentMethod, style: 4 },
      { value: formatDateShort(o.pickupDate), style: 4 },
      { value: formatDateShort(o.returnDate), style: 4 },
      { value: o.rentalDays, style: 5 },
      { value: o.totalUnits, style: 5 },
      { value: o.itemsSummary, style: 4 },
      { value: o.totalCost, style: 6 },
    ]),
  ];

  const sheet1Xml = buildWorksheetXml(summaryRows, [38, 22, 42]);
  const sheet2Xml = buildWorksheetXml(
    orderRows,
    [6, 18, 12, 14, 18, 14, 15, 15, 13, 12, 46, 18],
    3
  );

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Ringkasan" sheetId="1" r:id="rId1"/>
    <sheet name="Daftar Pesanan" sheetId="2" r:id="rId2"/>
  </sheets>
</workbook>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

  const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="2">
    <numFmt numFmtId="164" formatCode="#,##0"/>
    <numFmt numFmtId="165" formatCode="&quot;Rp&quot;#,##0"/>
  </numFmts>
  <fonts count="4">
    <font><sz val="11"/><color rgb="FF141414"/><name val="Calibri"/></font>
    <font><b/><sz val="14"/><color rgb="FF39423D"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF57534E"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF39423D"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF5F4F1"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE5E1D8"/></left>
      <right style="thin"><color rgb="FFE5E1D8"/></right>
      <top style="thin"><color rgb="FFE5E1D8"/></top>
      <bottom style="thin"><color rgb="FFE5E1D8"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="9">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="165" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="165" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;

  const files: ZipEntryInput[] = [
    { name: '[Content_Types].xml', data: UTF8_ENCODER.encode(contentTypesXml) },
    { name: '_rels/.rels', data: UTF8_ENCODER.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: UTF8_ENCODER.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: UTF8_ENCODER.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: UTF8_ENCODER.encode(stylesXml) },
    { name: 'xl/worksheets/sheet1.xml', data: UTF8_ENCODER.encode(sheet1Xml) },
    { name: 'xl/worksheets/sheet2.xml', data: UTF8_ENCODER.encode(sheet2Xml) },
  ];

  return buildZipArchive(files, generatedAt);
};

export const createOrdersExcelBlob = (
  res: ExportOrdersResponseDTO,
  options: OrderExportOptions = {}
): Blob => {
  const bytes = buildOrdersXlsxBytes(res, options);
  return new Blob([bytes.buffer as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
};

// ============================================================================
// PDF 1.4 (A4 PORTRAIT) REPORT GENERATOR
// ============================================================================

const toPdfSafeText = (input: string): string =>
  input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapePdfString = (input: string): string =>
  toPdfSafeText(input)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');

const estimateTextWidthPt = (text: string, fontSize: number, bold = false): number => {
  const avgFactor = bold ? 0.56 : 0.52;
  return text.length * fontSize * avgFactor;
};

const wrapTextLines = (
  text: string,
  maxWidthPt: number,
  fontSize: number,
  maxLines: number
): string[] => {
  const clean = toPdfSafeText(text) || '-';
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  const maxChars = Math.max(8, Math.floor(maxWidthPt / (fontSize * 0.52)));

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length === maxLines) {
          const last = lines[maxLines - 1];
          lines[maxLines - 1] = last.length > 3 ? `${last.slice(0, last.length - 3)}...` : last;
          return lines;
        }
      }
      if (word.length > maxChars) {
        current = `${word.slice(0, Math.max(1, maxChars - 3))}...`;
      } else {
        current = word;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : ['-'];
};

const fitSingleLine = (text: string, maxWidthPt: number, fontSize: number): string => {
  const clean = toPdfSafeText(text) || '-';
  const maxChars = Math.max(4, Math.floor(maxWidthPt / (fontSize * 0.54)));
  if (clean.length <= maxChars) return clean;
  return `${clean.slice(0, Math.max(1, maxChars - 2))}..`;
};

const rgbFill = (r: number, g: number, b: number): string =>
  `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} rg`;

const rgbStroke = (r: number, g: number, b: number): string =>
  `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)} RG`;

const drawRectFill = (x: number, yBottom: number, w: number, h: number, r: number, g: number, b: number): string =>
  `${rgbFill(r, g, b)}\n${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`;

const drawRectBorder = (
  x: number,
  yBottom: number,
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
  lineWidth = 0.75
): string =>
  `${lineWidth.toFixed(2)} w\n${rgbStroke(r, g, b)}\n${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`;

const drawHLine = (
  x1: number,
  x2: number,
  y: number,
  r: number,
  g: number,
  b: number,
  lineWidth = 0.5
): string =>
  `${lineWidth.toFixed(2)} w\n${rgbStroke(r, g, b)}\n${x1.toFixed(2)} ${y.toFixed(2)} m ${x2.toFixed(2)} ${y.toFixed(2)} l S`;

const drawText = (
  text: string,
  x: number,
  y: number,
  fontSize: number,
  bold: boolean,
  r: number,
  g: number,
  b: number
): string => {
  const fontKey = bold ? 'F2' : 'F1';
  return `BT\n/${fontKey} ${fontSize.toFixed(1)} Tf\n${rgbFill(r, g, b)}\n1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm\n(${escapePdfString(text)}) Tj\nET`;
};

const drawTextRight = (
  text: string,
  xRight: number,
  y: number,
  fontSize: number,
  bold: boolean,
  r: number,
  g: number,
  b: number
): string => {
  const safe = toPdfSafeText(text);
  const approxWidth = estimateTextWidthPt(safe, fontSize, bold);
  const x = Math.max(0, xRight - approxWidth);
  return drawText(safe, x, y, fontSize, bold, r, g, b);
};

export const buildOrdersPdfBytes = (
  res: ExportOrdersResponseDTO,
  options: OrderExportOptions = {}
): Uint8Array => {
  const summary = summarizeExportedOrders(res, options);

  const pageW = 595.28;
  const pageH = 841.89;
  const marginX = 36;
  const usableW = pageW - marginX * 2; // 523.28pt
  const bottomLimit = 56;

  // Kolom tabel (jumlah lebar = 523.28pt)
  const cols = {
    id: { x: marginX, w: 72 },
    dates: { x: marginX + 72, w: 94 },
    status: { x: marginX + 166, w: 58 },
    origin: { x: marginX + 224, w: 58 },
    items: { x: marginX + 282, w: 161.28 },
    total: { x: marginX + 443.28, w: 80 },
  };

  const pages: string[][] = [];
  let cmds: string[] = [];
  let cursorY = pageH - 34;

  const pushTableHeader = () => {
    const h = 22;
    const yBottom = cursorY - h;
    cmds.push(drawRectFill(marginX, yBottom, usableW, h, 57, 66, 61));
    const textY = yBottom + 7;
    cmds.push(drawText('ID Pesanan', cols.id.x + 6, textY, 8.5, true, 255, 255, 255));
    cmds.push(drawText('Tanggal Sewa', cols.dates.x + 4, textY, 8.5, true, 255, 255, 255));
    cmds.push(drawText('Status', cols.status.x + 4, textY, 8.5, true, 255, 255, 255));
    cmds.push(drawText('Asal', cols.origin.x + 4, textY, 8.5, true, 255, 255, 255));
    cmds.push(drawText('Rincian Alat', cols.items.x + 4, textY, 8.5, true, 255, 255, 255));
    cmds.push(drawTextRight('Total', cols.total.x + cols.total.w - 6, textY, 8.5, true, 255, 255, 255));
    cursorY = yBottom;
  };

  const startContinuationPage = () => {
    pages.push(cmds);
    cmds = [];
    cursorY = pageH - 36;
    cmds.push(drawText('SABANA ADVENTURE JOMBOR - Laporan Pesanan Anonim (Lanjutan)', marginX, cursorY, 9.5, true, 57, 66, 61));
    cursorY -= 12;
    pushTableHeader();
  };

  // Halaman 1: Header Banner
  const bannerH = 62;
  const bannerBottom = cursorY - bannerH;
  cmds.push(drawRectFill(marginX, bannerBottom, usableW, bannerH, 57, 66, 61));
  cmds.push(drawText('SABANA ADVENTURE JOMBOR', marginX + 14, bannerBottom + 42, 9, true, 231, 225, 206));
  cmds.push(drawText('Laporan Pesanan & Pendapatan (Anonim)', marginX + 14, bannerBottom + 23, 15, true, 255, 255, 255));
  cmds.push(
    drawText(
      `Diekspor: ${summary.generatedAtLabel}  |  Total Data: ${summary.totalOrders} pesanan`,
      marginX + 14,
      bannerBottom + 9,
      8.5,
      false,
      231,
      225,
      206
    )
  );
  cursorY = bannerBottom - 14;

  // 4 Kartu KPI
  const kpiGap = 8;
  const kpiW = (usableW - kpiGap * 3) / 4;
  const kpiH = 48;
  const kpiBottom = cursorY - kpiH;
  const kpis = [
    { label: 'Total Pesanan', value: String(summary.totalOrders), sub: `${summary.nonCanceledOrders} aktif/selesai` },
    { label: 'Pendapatan', value: formatRupiahNumber(summary.totalRevenue), sub: 'Pesanan non-batal' },
    { label: 'Unit Disewa', value: String(summary.totalUnits), sub: 'Akumulasi non-batal' },
    { label: 'Pesanan Batal', value: String(summary.canceledOrders), sub: 'Dikecualikan' },
  ];

  kpis.forEach((kpi, idx) => {
    const x = marginX + idx * (kpiW + kpiGap);
    cmds.push(drawRectFill(x, kpiBottom, kpiW, kpiH, 245, 244, 241));
    cmds.push(drawRectBorder(x, kpiBottom, kpiW, kpiH, 220, 215, 204, 0.75));
    cmds.push(drawText(kpi.label, x + 9, kpiBottom + 34, 8, false, 110, 106, 99));
    cmds.push(drawText(fitSingleLine(kpi.value, kpiW - 18, 12), x + 9, kpiBottom + 18, 12, true, 20, 20, 20));
    cmds.push(drawText(kpi.sub, x + 9, kpiBottom + 6, 7.2, false, 110, 106, 99));
  });
  cursorY = kpiBottom - 12;

  // Ringkasan per status
  const statusBarText = summary.byStatus
    .map((s) => `${s.status}: ${s.count}`)
    .join('   |   ');
  const statusBoxH = 22;
  const statusBottom = cursorY - statusBoxH;
  cmds.push(drawRectFill(marginX, statusBottom, usableW, statusBoxH, 250, 249, 246));
  cmds.push(drawRectBorder(marginX, statusBottom, usableW, statusBoxH, 226, 221, 211, 0.6));
  cmds.push(drawText(`Ringkasan Status:  ${statusBarText}`, marginX + 10, statusBottom + 7.5, 8, false, 46, 31, 20));
  cursorY = statusBottom - 14;

  // Tabel Daftar Pesanan
  cmds.push(drawText('Daftar Transaksi Pesanan (Tanpa Identitas Pelanggan)', marginX, cursorY, 10.5, true, 20, 20, 20));
  cursorY -= 8;
  pushTableHeader();

  if (summary.orders.length === 0) {
    const emptyH = 38;
    const emptyBottom = cursorY - emptyH;
    cmds.push(drawRectFill(marginX, emptyBottom, usableW, emptyH, 250, 249, 246));
    cmds.push(drawRectBorder(marginX, emptyBottom, usableW, emptyH, 226, 221, 211, 0.6));
    cmds.push(drawText('Belum ada data pesanan yang tersedia untuk diekspor.', marginX + 14, emptyBottom + 15, 9, false, 110, 106, 99));
    cursorY = emptyBottom;
  } else {
    summary.orders.forEach((order, idx) => {
      const itemLines = wrapTextLines(order.itemsSummary, cols.items.w - 8, 7.8, 3);
      const rowH = Math.max(24, itemLines.length * 10 + 10);

      if (cursorY - rowH < bottomLimit) {
        startContinuationPage();
      }

      const rowBottom = cursorY - rowH;
      if (idx % 2 === 1) {
        cmds.push(drawRectFill(marginX, rowBottom, usableW, rowH, 250, 249, 246));
      }
      cmds.push(drawHLine(marginX, marginX + usableW, rowBottom, 229, 225, 216, 0.5));

      const topTextY = cursorY - 12;
      cmds.push(drawText(fitSingleLine(order.orderId, cols.id.w - 10, 8), cols.id.x + 6, topTextY, 8, true, 20, 20, 20));
      cmds.push(drawText(fitSingleLine(order.source, cols.id.w - 10, 7), cols.id.x + 6, topTextY - 9, 7, false, 110, 106, 99));

      const dateRange = `${formatDateShort(order.pickupDate)} - ${formatDateShort(order.returnDate)}`;
      cmds.push(drawText(fitSingleLine(dateRange, cols.dates.w - 8, 7.6), cols.dates.x + 4, topTextY, 7.6, false, 20, 20, 20));
      cmds.push(drawText(`${order.rentalDays} hari | ${order.paymentMethod}`, cols.dates.x + 4, topTextY - 9, 7, false, 110, 106, 99));

      const isCanceled = order.status === 'Batal';
      cmds.push(
        drawText(
          order.status,
          cols.status.x + 4,
          topTextY,
          7.8,
          true,
          isCanceled ? 180 : 57,
          isCanceled ? 35 : 66,
          isCanceled ? 24 : 61
        )
      );
      cmds.push(drawText(fitSingleLine(order.customerOrigin, cols.origin.w - 8, 7.8), cols.origin.x + 4, topTextY, 7.8, false, 20, 20, 20));

      itemLines.forEach((line, lineIdx) => {
        cmds.push(drawText(line, cols.items.x + 4, topTextY - lineIdx * 10, 7.8, false, 46, 31, 20));
      });

      cmds.push(
        drawTextRight(
          formatRupiahNumber(order.totalCost),
          cols.total.x + cols.total.w - 6,
          topTextY,
          8,
          true,
          20,
          20,
          20
        )
      );
      cmds.push(
        drawTextRight(
          `${order.totalUnits} unit`,
          cols.total.x + cols.total.w - 6,
          topTextY - 9,
          7,
          false,
          110,
          106,
          99
        )
      );

      cursorY = rowBottom;
    });
  }

  pages.push(cmds);

  // Tambahkan footer ke setiap halaman
  const totalPages = pages.length;
  const contentStreams = pages.map((pageCmds, pageIdx) => {
    const footerCmds = [
      drawHLine(marginX, pageW - marginX, 38, 220, 215, 204, 0.6),
      drawText(
        'Sabana Adventure Jombor - Laporan operasional anonim tanpa identitas pelanggan',
        marginX,
        25,
        7.5,
        false,
        110,
        106,
        99
      ),
      drawTextRight(`Halaman ${pageIdx + 1} / ${totalPages}`, pageW - marginX, 25, 7.5, true, 57, 66, 61),
    ];
    return [...pageCmds, ...footerCmds].join('\n');
  });

  // Rakit objek PDF 1.4 dengan offset byte UTF-8 yang presisi
  const objects: string[] = [];
  const addObj = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  const catalogObjId = addObj(''); // #1 placeholder
  const pagesObjId = addObj(''); // #2 placeholder
  const fontRegularObjId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldObjId = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageObjectIds: number[] = [];
  for (const streamText of contentStreams) {
    const streamByteLen = UTF8_ENCODER.encode(streamText).length;
    const contentObjId = addObj(`<< /Length ${streamByteLen} >>\nstream\n${streamText}\nendstream`);
    const pageObjId = addObj(
      `<< /Type /Page /Parent ${pagesObjId} 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 ${fontRegularObjId} 0 R /F2 ${fontBoldObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>`
    );
    pageObjectIds.push(pageObjId);
  }

  objects[catalogObjId - 1] = `<< /Type /Catalog /Pages ${pagesObjId} 0 R >>`;
  objects[pagesObjId - 1] = `<< /Type /Pages /Count ${pageObjectIds.length} /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] >>`;

  const chunks: Uint8Array[] = [];
  const pushStr = (str: string) => chunks.push(UTF8_ENCODER.encode(str));

  let byteOffset = 0;
  const appendBytes = (str: string) => {
    const b = UTF8_ENCODER.encode(str);
    chunks.push(b);
    byteOffset += b.length;
  };

  appendBytes('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  const offsets: number[] = [];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(byteOffset);
    appendBytes(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
  }

  const xrefOffset = byteOffset;
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const off of offsets) {
    xref += `${String(off).padStart(10, '0')} 00000 n \n`;
  }
  pushStr(xref);
  pushStr(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogObjId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  let totalBytes = 0;
  for (const c of chunks) totalBytes += c.length;
  const result = new Uint8Array(totalBytes);
  let pos = 0;
  for (const c of chunks) {
    result.set(c, pos);
    pos += c.length;
  }
  return result;
};

export const createOrdersPdfBlob = (
  res: ExportOrdersResponseDTO,
  options: OrderExportOptions = {}
): Blob => {
  const bytes = buildOrdersPdfBytes(res, options);
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
};

export const triggerBlobDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
