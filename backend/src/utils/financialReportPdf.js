/**
 * Penyusun PDF Laporan Keuangan Sewa (A4 tegak) dengan pdfkit.
 * Masukan: hasil financialReport.service.getFinancialReport. Keluaran: Buffer PDF.
 *
 * Font standar PDF (Helvetica) memakai pengodean WinAnsi; hindari simbol di luar Latin-1
 * seperti "≤" atau panah.
 */
const PDFDocument = require('pdfkit');

const COLOR = {
  ink: '#1C2321',
  muted: '#5F6B68',
  line: '#D9E1DF',
  headerFill: '#EEF3F2',
  zebra: '#F8FAF9',
  brand: '#1F4D4A',
  pendapatan: '#0D9488',
  pengeluaran: '#D97706',
  negatif: '#B42318',
};

const FONT = { regular: 'Helvetica', bold: 'Helvetica-Bold' };
const MARGIN = { top: 56, bottom: 60, left: 48, right: 48 };

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const LABEL_JENIS = {
  LAUNDRY: 'Laundry',
  PERBAIKAN: 'Perbaikan',
  PEMBELIAN_ALAT: 'Pembelian alat',
  OPERASIONAL: 'Operasional toko',
  LAINNYA: 'Lainnya',
};

// ---------- format ----------

const ribuan = (n) => String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const rupiah = (n) => `${n < 0 ? '-' : ''}Rp${ribuan(n)}`;
const angka = (n) => ribuan(n);
const persen = (v) => (v === null || v === undefined ? '-' : `${v.toFixed(1).replace('.', ',')}%`);

const tanggalPanjang = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${BULAN_PANJANG[m - 1]} ${y}`;
};
const tanggalPendek = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${BULAN_PENDEK[m - 1]} ${y}`;
};

/** Label periode tren: hari "5 Okt 2026", pekan "Pekan 5 Okt 2026", bulan "Okt 2026". */
const labelPeriode = (key, granularitas) => {
  if (granularitas === 'bulan') {
    const [y, m] = key.split('-').map(Number);
    return `${BULAN_PENDEK[m - 1]} ${y}`;
  }
  return granularitas === 'pekan' ? `Pekan ${tanggalPendek(key)}` : tanggalPendek(key);
};

/** Label sumbu grafik yang pendek: "5 Okt" atau "Okt 26". */
const labelSumbuX = (key, granularitas) => {
  const parts = key.split('-').map(Number);
  if (granularitas === 'bulan') return `${BULAN_PENDEK[parts[1] - 1]} ${String(parts[0]).slice(2)}`;
  return `${parts[2]} ${BULAN_PENDEK[parts[1] - 1]}`;
};

const labelSumbuY = (v) => {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1).replace('.', ',')}jt`;
  if (v >= 1_000) return `${Math.round(v / 1_000)}rb`;
  return String(Math.round(v));
};

/** Waktu cetak dalam WIB, mis. "8 Desember 2026 14.05 WIB". */
const waktuCetakWib = (date) => {
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const iso = wib.toISOString();
  return `${tanggalPanjang(iso.slice(0, 10))} ${iso.slice(11, 13)}.${iso.slice(14, 16)} WIB`;
};

/** Batas atas sumbu yang "bulat" (1, 2, 2,5, 5 x 10^n). */
const niceCeil = (v) => {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  const nice = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nice * exp;
};

// ---------- tata letak dasar ----------

const contentWidth = (doc) => doc.page.width - MARGIN.left - MARGIN.right;
const bottomLimit = (doc) => doc.page.height - MARGIN.bottom;

const ensureSpace = (doc, needed) => {
  if (doc.y + needed > bottomLimit(doc)) {
    doc.addPage();
  }
};

/** Poin dengan indentasi gantung: baris lanjutan sejajar dengan teks, bukan dengan tanda poin. */
const bulletList = (doc, items, fontSize) => {
  const indent = 10;
  items.forEach((text) => {
    doc.font(FONT.regular).fontSize(fontSize);
    const h = doc.heightOfString(text, { width: contentWidth(doc) - indent });
    ensureSpace(doc, h + 2);
    const y = doc.y;
    doc.fillColor(COLOR.muted).text('•', MARGIN.left, y, { lineBreak: false });
    doc.fillColor(COLOR.ink).text(text, MARGIN.left + indent, y, { width: contentWidth(doc) - indent });
    doc.y += 1.5;
  });
  doc.x = MARGIN.left;
};

const sectionTitle = (doc, title, subtitle) => {
  ensureSpace(doc, subtitle ? 60 : 44);
  doc.moveDown(0.6);
  doc.font(FONT.bold).fontSize(12).fillColor(COLOR.ink).text(title, MARGIN.left, doc.y);
  if (subtitle) {
    doc.font(FONT.regular).fontSize(8.5).fillColor(COLOR.muted).text(subtitle, { width: contentWidth(doc) });
  }
  doc.moveDown(0.4);
};

/**
 * Tabel dengan pindah halaman otomatis (kepala tabel diulang).
 * columns: [{ header, width (porsi), align, value(row) }]
 */
const drawTable = (doc, columns, rows, { totalRow = null, fontSize = 8.5 } = {}) => {
  const width = contentWidth(doc);
  const totalWeight = columns.reduce((acc, c) => acc + c.width, 0);
  const widths = columns.map((c) => (c.width / totalWeight) * width);
  const padX = 5;
  const padY = 4;

  const rowHeight = (cells, font) => {
    doc.font(font).fontSize(fontSize);
    return Math.max(
      ...cells.map((text, i) => doc.heightOfString(String(text), { width: widths[i] - padX * 2 }))
    ) + padY * 2;
  };

  const drawRow = (cells, { font = FONT.regular, fill = null, color = COLOR.ink, topRule = false } = {}) => {
    const h = rowHeight(cells, font);
    const y = doc.y;
    if (fill) {
      doc.rect(MARGIN.left, y, width, h).fill(fill);
    }
    if (topRule) {
      doc.moveTo(MARGIN.left, y).lineTo(MARGIN.left + width, y).lineWidth(0.8).strokeColor(COLOR.ink).stroke();
    }
    let x = MARGIN.left;
    cells.forEach((text, i) => {
      doc.font(font).fontSize(fontSize).fillColor(color)
        .text(String(text), x + padX, y + padY, { width: widths[i] - padX * 2, align: columns[i].align || 'left' });
      x += widths[i];
    });
    doc.y = y + h;
    doc.moveTo(MARGIN.left, doc.y).lineTo(MARGIN.left + width, doc.y).lineWidth(0.4).strokeColor(COLOR.line).stroke();
    return h;
  };

  const header = columns.map((c) => c.header);
  const drawHeader = () => drawRow(header, { font: FONT.bold, fill: COLOR.headerFill, color: COLOR.muted });

  ensureSpace(doc, rowHeight(header, FONT.bold) * 2 + 4);
  drawHeader();
  rows.forEach((row, index) => {
    const cells = columns.map((c) => c.value(row));
    const h = rowHeight(cells, FONT.regular);
    if (doc.y + h > bottomLimit(doc)) {
      doc.addPage();
      drawHeader();
    }
    drawRow(cells, { fill: index % 2 === 1 ? COLOR.zebra : null });
  });
  if (totalRow) {
    const cells = columns.map((c, i) => (totalRow[i] === undefined ? '' : totalRow[i]));
    const h = rowHeight(cells, FONT.bold);
    if (doc.y + h > bottomLimit(doc)) doc.addPage();
    drawRow(cells, { font: FONT.bold, topRule: true });
  }
  doc.x = MARGIN.left;
  doc.moveDown(0.6);
};

// ---------- bagian laporan ----------

const drawHeaderBlock = (doc, report, printedAt) => {
  const { filter } = report;
  doc.rect(0, 0, doc.page.width, 6).fill(COLOR.brand);

  doc.font(FONT.bold).fontSize(9).fillColor(COLOR.brand)
    .text('SABANA ADVENTURE JOMBOR', MARGIN.left, MARGIN.top - 16, { characterSpacing: 1.2 });
  doc.font(FONT.bold).fontSize(20).fillColor(COLOR.ink).text('Laporan Keuangan Sewa', MARGIN.left, doc.y + 4);
  doc.font(FONT.regular).fontSize(10).fillColor(COLOR.muted).text('Rekap pendapatan dan pengeluaran');
  doc.moveDown(0.8);

  const meta = [
    ['Periode', `${tanggalPanjang(filter.start)} - ${tanggalPanjang(filter.end)} (${filter.jumlah_hari} hari)`],
    ['Kategori alat', filter.kategori_nama || 'Semua kategori'],
    ['Dicetak', waktuCetakWib(printedAt)],
    ['Sumber data', 'Basis data operasional Sabana, dihitung saat laporan dicetak'],
  ];
  const labelWidth = 88;
  meta.forEach(([label, value]) => {
    const y = doc.y;
    doc.font(FONT.regular).fontSize(9).fillColor(COLOR.muted).text(label, MARGIN.left, y, { width: labelWidth });
    doc.font(FONT.bold).fontSize(9).fillColor(COLOR.ink)
      .text(value, MARGIN.left + labelWidth, y, { width: contentWidth(doc) - labelWidth });
    doc.moveDown(0.25);
  });
  doc.moveDown(0.4);
  doc.moveTo(MARGIN.left, doc.y).lineTo(MARGIN.left + contentWidth(doc), doc.y)
    .lineWidth(0.6).strokeColor(COLOR.line).stroke();
  doc.moveDown(0.4);
};

const drawSummary = (doc, report) => {
  const { keuangan, ringkasan, pembanding } = report;
  sectionTitle(doc, 'Ringkasan');

  const gap = 8;
  const boxW = (contentWidth(doc) - gap * 3) / 4;
  const boxH = 58;
  const y = doc.y;
  const laba = keuangan.laba_operasional_kotor;
  const boxes = [
    { label: 'Pendapatan', value: rupiah(keuangan.pendapatan), note: `${angka(ringkasan.pesanan_per_status.DIKEMBALIKAN)} pesanan selesai`, accent: COLOR.pendapatan },
    { label: 'Pengeluaran', value: rupiah(keuangan.pengeluaran), note: `${angka(keuangan.jumlah_transaksi_pengeluaran)} transaksi`, accent: COLOR.pengeluaran },
    { label: 'Laba operasional kotor', value: rupiah(laba), note: 'pendapatan - pengeluaran', accent: COLOR.brand, valueColor: laba < 0 ? COLOR.negatif : COLOR.ink },
    { label: 'Rasio biaya', value: persen(keuangan.rasio_biaya_persen), note: keuangan.rasio_biaya_persen === null ? 'belum ada pendapatan' : 'pengeluaran / pendapatan', accent: COLOR.muted },
  ];
  boxes.forEach((b, i) => {
    const x = MARGIN.left + i * (boxW + gap);
    doc.roundedRect(x, y, boxW, boxH, 6).lineWidth(0.6).fillAndStroke('#FFFFFF', COLOR.line);
    doc.rect(x, y + 10, 2.5, boxH - 20).fill(b.accent);
    doc.font(FONT.regular).fontSize(7.5).fillColor(COLOR.muted).text(b.label, x + 10, y + 9, { width: boxW - 16 });
    doc.font(FONT.bold).fontSize(12.5).fillColor(b.valueColor || COLOR.ink)
      .text(b.value, x + 10, y + 22, { width: boxW - 16, lineBreak: false, ellipsis: true });
    doc.font(FONT.regular).fontSize(7).fillColor(COLOR.muted).text(b.note, x + 10, y + 41, { width: boxW - 16 });
  });
  doc.y = y + boxH + 10;
  doc.x = MARGIN.left;

  const delta = pembanding.perubahan_persen.pendapatan;
  const arah = delta === null ? 'belum ada pembanding' : delta > 0 ? `naik ${persen(delta)}` : delta < 0 ? `turun ${persen(Math.abs(delta))}` : 'tetap';
  const lines = [
    `Pesanan sah (disiapkan, diambil, dikembalikan): ${angka(ringkasan.jumlah_pesanan)} pesanan, ${angka(ringkasan.unit_disewa)} unit alat, ${angka(ringkasan.pelanggan_unik)} pelanggan.`,
    `Nilai pesanan yang masih berjalan (belum dihitung pendapatan): ${rupiah(ringkasan.nilai_pesanan_berjalan)}.`,
    `Pesanan batal: ${angka(ringkasan.pesanan_per_status.BATAL)} pesanan (${persen(ringkasan.tingkat_batal_persen)}), senilai ${rupiah(ringkasan.nilai_pesanan_batal)}.`,
    `Pendapatan periode sebelumnya (${tanggalPendek(pembanding.start)} - ${tanggalPendek(pembanding.end)}): ${rupiah(pembanding.pendapatan)}; periode ini ${arah}.`,
  ];
  bulletList(doc, lines, 8.8);
};

const drawTrendChart = (doc, report) => {
  const { tren, filter } = report;
  const granularitas = filter.granularitas_tren;
  const satuan = { hari: 'per hari', pekan: 'per pekan (mulai Senin)', bulan: 'per bulan' }[granularitas];
  sectionTitle(
    doc,
    `Pendapatan dan pengeluaran ${satuan}`,
    'Pendapatan menurut tanggal ambil pesanan yang sudah dikembalikan; pengeluaran menurut tanggal bayar.'
  );

  const maxValue = Math.max(0, ...tren.map((t) => Math.max(t.pendapatan, t.pengeluaran)));
  const chartH = 150;
  ensureSpace(doc, chartH + 40);
  const top = doc.y;

  // Legenda
  let lx = MARGIN.left;
  [['Pendapatan', COLOR.pendapatan], ['Pengeluaran', COLOR.pengeluaran]].forEach(([label, color]) => {
    doc.rect(lx, top + 2, 8, 8).fill(color);
    doc.font(FONT.regular).fontSize(8).fillColor(COLOR.ink).text(label, lx + 12, top + 1.5, { lineBreak: false });
    lx += 12 + doc.widthOfString(label) + 16;
  });

  if (maxValue === 0) {
    doc.font(FONT.regular).fontSize(9).fillColor(COLOR.muted)
      .text('Tidak ada pendapatan maupun pengeluaran pada periode ini.', MARGIN.left, top + 30);
    doc.y = top + 60;
    return;
  }

  const axisW = 34;
  const plotLeft = MARGIN.left + axisW;
  const plotTop = top + 20;
  const plotW = contentWidth(doc) - axisW;
  const plotH = chartH - 34;
  const plotBottom = plotTop + plotH;
  const yMax = niceCeil(maxValue);

  for (let i = 0; i <= 4; i += 1) {
    const v = (yMax / 4) * i;
    const y = plotBottom - (v / yMax) * plotH;
    doc.moveTo(plotLeft, y).lineTo(plotLeft + plotW, y).lineWidth(0.4).strokeColor(COLOR.line).stroke();
    doc.font(FONT.regular).fontSize(7).fillColor(COLOR.muted)
      .text(labelSumbuY(v), MARGIN.left, y - 4, { width: axisW - 6, align: 'right' });
  }

  const n = tren.length;
  const slot = plotW / n;
  const barW = Math.max(1.2, Math.min(12, slot * 0.36));
  const gap = Math.min(1.5, barW * 0.2);
  tren.forEach((t, i) => {
    const cx = plotLeft + slot * i + slot / 2;
    [[t.pendapatan, COLOR.pendapatan, cx - barW - gap / 2], [t.pengeluaran, COLOR.pengeluaran, cx + gap / 2]]
      .forEach(([value, color, x]) => {
        if (value <= 0) return;
        const h = Math.max(0.8, (value / yMax) * plotH);
        doc.rect(x, plotBottom - h, barW, h).fill(color);
      });
  });

  const step = Math.ceil(n / 8);
  tren.forEach((t, i) => {
    if (i % step !== 0 && i !== n - 1) return;
    if (i === n - 1 && i % step !== 0 && (n - 1) % step < step / 2) return;
    const cx = plotLeft + slot * i + slot / 2;
    doc.font(FONT.regular).fontSize(7).fillColor(COLOR.muted)
      .text(labelSumbuX(t.periode, granularitas), cx - 22, plotBottom + 4, { width: 44, align: 'center' });
  });
  doc.y = plotBottom + 20;
  doc.x = MARGIN.left;
};

const drawPeriodTable = (doc, report) => {
  const { tren, filter } = report;
  sectionTitle(doc, 'Rincian per periode');
  const total = tren.reduce(
    (acc, t) => ({
      jumlah_pesanan: acc.jumlah_pesanan + t.jumlah_pesanan,
      pendapatan: acc.pendapatan + t.pendapatan,
      pengeluaran: acc.pengeluaran + t.pengeluaran,
    }),
    { jumlah_pesanan: 0, pendapatan: 0, pengeluaran: 0 }
  );
  drawTable(
    doc,
    [
      { header: 'Periode', width: 3, value: (t) => labelPeriode(t.periode, filter.granularitas_tren) },
      { header: 'Pesanan sah', width: 1.6, align: 'right', value: (t) => angka(t.jumlah_pesanan) },
      { header: 'Pendapatan', width: 2.2, align: 'right', value: (t) => rupiah(t.pendapatan) },
      { header: 'Pengeluaran', width: 2.2, align: 'right', value: (t) => rupiah(t.pengeluaran) },
      { header: 'Selisih', width: 2.2, align: 'right', value: (t) => rupiah(t.pendapatan - t.pengeluaran) },
    ],
    tren,
    {
      totalRow: [
        'Total',
        angka(total.jumlah_pesanan),
        rupiah(total.pendapatan),
        rupiah(total.pengeluaran),
        rupiah(total.pendapatan - total.pengeluaran),
      ],
    }
  );
};

const drawRevenueByCategory = (doc, report) => {
  const rows = report.pendapatan_per_kategori;
  sectionTitle(doc, 'Pendapatan per kategori alat', 'Jumlah subtotal item pada pesanan yang sudah dikembalikan.');
  if (rows.length === 0) {
    doc.font(FONT.regular).fontSize(9).fillColor(COLOR.muted).text('Belum ada pesanan yang dikembalikan pada periode ini.');
    return;
  }
  drawTable(
    doc,
    [
      { header: 'Kategori', width: 3.2, value: (r) => r.kategori },
      { header: 'Pesanan', width: 1.4, align: 'right', value: (r) => angka(r.jumlah_pesanan) },
      { header: 'Unit', width: 1.2, align: 'right', value: (r) => angka(r.unit_disewa) },
      { header: 'Pendapatan', width: 2.2, align: 'right', value: (r) => rupiah(r.pendapatan) },
      { header: 'Porsi', width: 1.2, align: 'right', value: (r) => persen(r.porsi_persen) },
    ],
    rows,
    {
      totalRow: [
        'Total',
        '',
        angka(rows.reduce((a, r) => a + r.unit_disewa, 0)),
        rupiah(rows.reduce((a, r) => a + r.pendapatan, 0)),
        '100,0%',
      ],
    }
  );
};

const drawExpenseBreakdown = (doc, report) => {
  const { keuangan } = report;
  const perJenis = keuangan.pengeluaran_per_jenis.filter((r) => r.jumlah_transaksi > 0);
  sectionTitle(doc, 'Pengeluaran per jenis biaya');
  if (perJenis.length === 0) {
    doc.font(FONT.regular).fontSize(9).fillColor(COLOR.muted).text('Tidak ada pengeluaran pada periode ini.');
    return;
  }
  drawTable(
    doc,
    [
      { header: 'Jenis biaya', width: 3.6, value: (r) => LABEL_JENIS[r.jenis] || r.jenis },
      { header: 'Transaksi', width: 1.6, align: 'right', value: (r) => angka(r.jumlah_transaksi) },
      { header: 'Total', width: 2.4, align: 'right', value: (r) => rupiah(r.total) },
      { header: 'Porsi', width: 1.4, align: 'right', value: (r) => persen(r.porsi_persen) },
    ],
    perJenis,
    { totalRow: ['Total', angka(keuangan.jumlah_transaksi_pengeluaran), rupiah(keuangan.pengeluaran), '100,0%'] }
  );

  const perKategori = report.pengeluaran_per_kategori;
  sectionTitle(
    doc,
    'Pengeluaran per kategori alat',
    'Biaya yang tidak terikat ke alat tertentu (listrik, internet, kebersihan, dan sejenisnya) masuk "Biaya toko umum".'
  );
  drawTable(
    doc,
    [
      { header: 'Kategori', width: 3.6, value: (r) => r.kategori },
      { header: 'Transaksi', width: 1.6, align: 'right', value: (r) => angka(r.jumlah_transaksi) },
      { header: 'Total', width: 2.4, align: 'right', value: (r) => rupiah(r.total) },
      { header: 'Porsi', width: 1.4, align: 'right', value: (r) => persen(r.porsi_persen) },
    ],
    perKategori,
    { totalRow: ['Total', angka(perKategori.reduce((a, r) => a + r.jumlah_transaksi, 0)), rupiah(perKategori.reduce((a, r) => a + r.total, 0)), '100,0%'] }
  );
};

const drawExpenseTransactions = (doc, report) => {
  const { baris, terpotong } = report.transaksi_pengeluaran;
  sectionTitle(
    doc,
    'Daftar transaksi pengeluaran',
    terpotong
      ? `Menampilkan ${angka(baris.length)} transaksi pertama dari ${angka(report.keuangan.jumlah_transaksi_pengeluaran)}. Persempit rentang tanggal untuk melihat semuanya.`
      : `${angka(baris.length)} transaksi, urut tanggal.`
  );
  if (baris.length === 0) {
    doc.font(FONT.regular).fontSize(9).fillColor(COLOR.muted).text('Tidak ada transaksi pengeluaran pada periode ini.');
    return;
  }
  drawTable(
    doc,
    [
      { header: 'Tanggal', width: 1.5, value: (r) => tanggalPendek(r.tanggal) },
      { header: 'Jenis', width: 1.6, value: (r) => LABEL_JENIS[r.jenis] || r.jenis },
      { header: 'Alat', width: 2.6, value: (r) => (r.id_alat ? `${r.id_alat} ${r.nama_alat || ''}`.trim() : '-') },
      { header: 'Keterangan', width: 3.4, value: (r) => r.keterangan || '-' },
      { header: 'Nominal', width: 1.7, align: 'right', value: (r) => rupiah(r.nominal) },
    ],
    baris,
    {
      fontSize: 8,
      totalRow: terpotong ? null : ['Total', '', '', '', rupiah(baris.reduce((a, r) => a + r.nominal, 0))],
    }
  );
};

const drawNotes = (doc, report) => {
  sectionTitle(doc, 'Catatan');
  const notes = [
    ...report.keuangan.catatan,
    'Pesanan sah adalah pesanan berstatus DISIAPKAN, DIAMBIL, atau DIKEMBALIKAN menurut tanggal ambil. Pesanan DIAJUKAN dan BATAL tidak dihitung.',
    'Angka laporan ini sama dengan Dasbor Pemantauan pada panel admin untuk filter yang sama.',
  ];
  bulletList(doc, notes, 8.5);
};

const drawFooters = (doc, report) => {
  const range = doc.bufferedPageRange();
  const periode = `${tanggalPendek(report.filter.start)} - ${tanggalPendek(report.filter.end)}`;
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);
    // Menulis di bawah margin bawah memicu halaman baru; nolkan sementara.
    const savedBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;
    const y = doc.page.height - 38;
    doc.moveTo(MARGIN.left, y - 6).lineTo(doc.page.width - MARGIN.right, y - 6)
      .lineWidth(0.4).strokeColor(COLOR.line).stroke();
    doc.font(FONT.regular).fontSize(7.5).fillColor(COLOR.muted)
      .text(`Sabana Adventure Jombor  ·  Laporan Keuangan Sewa  ·  ${periode}`, MARGIN.left, y, { lineBreak: false });
    doc.text(`Halaman ${i + 1} dari ${range.count}`, MARGIN.left, y, {
      width: contentWidth(doc),
      align: 'right',
      lineBreak: false,
    });
    doc.page.margins.bottom = savedBottom;
  }
};

/**
 * @param {object} report hasil getFinancialReport
 * @param {{ printedAt?: Date }} [options]
 * @returns {Promise<Buffer>}
 */
const renderFinancialReportPdf = (report, { printedAt = new Date() } = {}) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: MARGIN,
      bufferPages: true,
      info: {
        Title: `Laporan Keuangan Sewa ${report.filter.start} s.d. ${report.filter.end}`,
        Author: 'Sabana Adventure Jombor',
        Subject: 'Rekap pendapatan dan pengeluaran',
        Creator: 'Sabana Admin Panel',
      },
    });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    try {
      drawHeaderBlock(doc, report, printedAt);
      drawSummary(doc, report);
      drawTrendChart(doc, report);
      drawPeriodTable(doc, report);
      drawRevenueByCategory(doc, report);
      drawExpenseBreakdown(doc, report);
      drawExpenseTransactions(doc, report);
      drawNotes(doc, report);
      drawFooters(doc, report);
      doc.end();
    } catch (error) {
      reject(error);
    }
  });

module.exports = {
  renderFinancialReportPdf,
  _internal: { rupiah, persen, labelPeriode, labelSumbuY, niceCeil, waktuCetakWib },
};
