import { formatRupiah } from '../utils/rentalAuth';
import type {
  AssistantAnsweredBy,
  AssistantAskResponse,
  AssistantDataRow,
  AssistantFunction,
  AssistantLocalContext,
  AssistantOption,
} from '../types/assistant';
import type { DetailedStockItem } from '../types/inventory';
import type { OrderRecord, OrderStatus } from '../types/order';

const MAX_QUESTION_CHARS = 500;
const MAX_CARD_ROWS = 5;
const MAX_AMBIGUOUS_CANDIDATES = 3;

const ALIAS_RULES: Array<[RegExp, string]> = [
  [/\bsb\b/gi, 'sleeping bag'],
  [/\btnda\b|\btnd\b/gi, 'tenda'],
  [/\bkeril\b|\bcarir\b|\bcerier\b/gi, 'carrier'],
  [/\btrekpol\b|\btracking pole\b/gi, 'trekking pole'],
  [/\bsenter\b|\bhead\s*lamp\b/gi, 'headlamp'],
  [/\bkompr\b/gi, 'kompor'],
  [/\bnesting\b|\bmisteng\b/gi, 'cookset'],
  [/\bflysit\b|\bfly\s*sheet\b/gi, 'flysheet'],
  [/\bmatrs\b/gi, 'matras'],
];

const STOPWORDS = new Set([
  'cek',
  'cari',
  'tolong',
  'lihat',
  'berapa',
  'brp',
  'ada',
  'stok',
  'stoknya',
  'stock',
  'ready',
  'sisa',
  'sisanya',
  'kotor',
  'dicuci',
  'rusak',
  'diperbaiki',
  'kondisi',
  'tersedia',
  'unit',
  'harga',
  'tarif',
  'biaya',
  'sewa',
  'sewanya',
  'info',
  'alat',
  'spesifikasi',
  'kapasitas',
  'kategori',
  'per',
  'hari',
  'harian',
  'paket',
  'untuk',
  'yang',
  'masih',
  'ya',
  'kah',
  'dong',
  'min',
  'hari ini',
  'ini',
  'sekarang',
  'besok',
  'kemarin',
  'nih',
]);

function makeRequestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getJakartaTodayIso(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function maskCustomerName(fullName: string): string {
  const cleaned = String(fullName || '').trim().replace(/\s+/g, ' ');
  if (!cleaned) return 'Pelanggan';
  const parts = cleaned.split(' ');
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const initial = parts[1].charAt(0).toUpperCase();
  return `${first} ${initial}.`;
}

function normalizeQueryText(raw: string): string {
  let normalized = raw.toLowerCase().replace(/[?!.,;:/()]+/g, ' ');
  for (const [pattern, replacement] of ALIAS_RULES) {
    normalized = normalized.replace(pattern, replacement);
  }
  return normalized.replace(/\s+/g, ' ').trim();
}

function extractCleanedSegments(normalizedQuery: string): string[] {
  const stripped = normalizedQuery
    .replace(/\b(hari ini|besok|kemarin|2h1m|3h2m|3 hari|2 hari)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const rawSegments = stripped
    .split(/\b(?:dan|sama|dengan)\b|,|&/i)
    .map((seg) =>
      seg
        .split(/\s+/)
        .filter((tok) => tok && !STOPWORDS.has(tok))
        .join(' ')
        .trim()
    )
    .filter(Boolean);

  return rawSegments;
}

function scoreStockMatch(segment: string, stock: DetailedStockItem): number {
  const nameLower = stock.name.toLowerCase();
  const categoryLower = stock.category.toLowerCase();
  const hay = `${stock.name} ${stock.category} ${stock.brand} ${(stock.variants || []).join(' ')}`.toLowerCase();
  const nameWords = nameLower.split(/\s+/);
  const hayWords = hay.split(/\s+/);
  const segTokens = segment.split(/\s+/).filter(Boolean);
  if (segTokens.length === 0) return 0;

  if (nameLower === segment) {
    return 1.0;
  }

  if (nameLower.startsWith(segment)) {
    return categoryLower.includes(segment) ? 0.99 : 0.98;
  }

  if (categoryLower === segment) {
    return 0.96;
  }

  if (nameLower.includes(segment)) {
    return segTokens.length === 1 && nameWords.includes(segment) ? 0.85 : 0.82;
  }

  if (hay.includes(segment)) {
    return 0.84;
  }

  let matchedTokens = 0;
  for (const token of segTokens) {
    if (hayWords.some((w) => w === token)) {
      matchedTokens += 1;
    } else if (hay.includes(token) || (token.length >= 3 && hayWords.some((w) => w.startsWith(token.slice(0, 3))))) {
      matchedTokens += 0.75;
    }
  }

  const ratio = matchedTokens / segTokens.length;
  return ratio >= 0.5 ? Math.min(0.81, 0.4 + ratio * 0.4) : 0;
}

function matchStocksForQuery(
  normalizedQuery: string,
  stocks: DetailedStockItem[]
): {
  matched: DetailedStockItem[];
  ambiguous: boolean;
  segments: string[];
} {
  const activeStocks = stocks.filter((s) => s.isActive !== false);
  const segments = extractCleanedSegments(normalizedQuery);
  if (segments.length === 0) {
    return { matched: [], ambiguous: false, segments: [] };
  }

  const picked = new Map<string, DetailedStockItem>();
  let isAmbiguous = false;
  const maxExactPerSegment = segments.length > 1 ? 2 : MAX_AMBIGUOUS_CANDIDATES;

  for (const segment of segments) {
    const scored = activeStocks
      .map((stock) => ({ stock, score: scoreStockMatch(segment, stock) }))
      .filter((entry) => entry.score >= 0.3)
      .sort((a, b) => b.score - a.score);

    if (scored.length === 0) continue;

    if (scored[0].score >= 0.9) {
      const topScore = scored[0].score;
      const topMatches = scored
        .filter((entry) => topScore - entry.score <= 0.02)
        .slice(0, maxExactPerSegment);
      for (const match of topMatches) {
        picked.set(match.stock.id, match.stock);
      }
    } else {
      const topCandidates = scored.slice(0, MAX_AMBIGUOUS_CANDIDATES);
      if (topCandidates.length > 1) {
        isAmbiguous = true;
      }
      for (const candidate of topCandidates) {
        picked.set(candidate.stock.id, candidate.stock);
      }
    }
  }

  return {
    matched: Array.from(picked.values()),
    ambiguous: isAmbiguous,
    segments,
  };
}

function buildPopularStockOptions(
  stocks: DetailedStockItem[],
  prefix: 'Stok' | 'Harga'
): AssistantOption[] {
  return stocks
    .filter((s) => s.isActive !== false)
    .slice(0, MAX_AMBIGUOUS_CANDIDATES)
    .map((s) => ({
      label: s.name,
      query: prefix === 'Stok' ? `Cek stok ${s.name} hari ini` : `Berapa harga sewa ${s.name}?`,
      function_hint: prefix === 'Stok' ? 'cari_stok' : 'info_alat',
    }));
}

function formatStockRow(stock: DetailedStockItem): AssistantDataRow {
  const parts = [`ready ${stock.stockReady}`];
  if (stock.stockInUse > 0) parts.push(`disewa ${stock.stockInUse}`);
  if (stock.stockDirty > 0) parts.push(`kotor ${stock.stockDirty}`);
  if (stock.stockWashing > 0) parts.push(`dicuci ${stock.stockWashing}`);
  if (stock.stockDamaged > 0) parts.push(`rusak ${stock.stockDamaged}`);
  if (stock.stockRepairing > 0) parts.push(`diperbaiki ${stock.stockRepairing}`);

  return {
    label: stock.name,
    value: parts.join(' · '),
    tone:
      stock.stockReady <= 0
        ? 'danger'
        : stock.stockDamaged > 0 || stock.stockDirty > 0
          ? 'warning'
          : 'success',
  };
}

function getGuaranteeLabel(order: OrderRecord): string {
  const docType = order.guaranteeType || order.collateralType;
  if (order.collateralStatus === 'DITAHAN' || (!order.collateralStatus && docType && order.status === 'Diambil')) {
    return `${docType || 'Identitas'} (Ditahan)`;
  }
  if (order.collateralStatus === 'DIKEMBALIKAN' || (docType && order.status === 'Dikembalikan')) {
    return `${docType || 'Identitas'} (Dikembalikan)`;
  }
  if (docType) {
    return `${docType} (${order.collateralStatus || 'Tercatat'})`;
  }
  return order.status === 'Diambil' ? 'Belum tercatat' : 'Belum diserahkan';
}

function formatOrderItemsSummary(order: OrderRecord): string {
  if (!order.items || order.items.length === 0) return 'Tanpa item';
  const shown = order.items.slice(0, 2).map((it) => `${it.qty}x ${it.name}`);
  return order.items.length > 2
    ? `${shown.join(', ')} +${order.items.length - 2} alat`
    : shown.join(', ');
}

function countDaysBetween(startIso: string, endIso: string): number {
  const start = Date.parse(`${startIso}T00:00:00Z`);
  const end = Date.parse(`${endIso}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end)) return 1;
  return Math.max(1, Math.round((end - start) / 86_400_000));
}

interface AnomalyEntry {
  orderId?: string;
  row: AssistantDataRow;
  severity: number;
}

function buildAnomalyEntries(
  orders: OrderRecord[],
  stocks: DetailedStockItem[],
  today: string
): AnomalyEntry[] {
  const entries: AnomalyEntry[] = [];

  for (const order of orders) {
    if (order.status === 'Diambil' && (order.isOverdue || order.returnDate < today)) {
      const days = countDaysBetween(order.returnDate || today, today);
      entries.push({
        orderId: order.id,
        row: {
          label: order.receiptCode,
          value: `terlambat ${days} hari`,
          tone: 'danger',
        },
        severity: 10_000 + days,
      });
      continue;
    }

    if (
      (order.status === 'Diajukan' || order.status === 'Disiapkan') &&
      order.pickupDate < today
    ) {
      const days = countDaysBetween(order.pickupDate, today);
      entries.push({
        orderId: order.id,
        row: {
          label: order.receiptCode,
          value: `jadwal ambil terlewat ${days} hari`,
          tone: 'warning',
        },
        severity: 8_000 + days,
      });
    }
  }

  for (const stock of stocks) {
    if (stock.isActive === false) continue;
    const occupied =
      stock.stockReady +
      stock.stockPrepared +
      stock.stockInUse +
      stock.stockDirty +
      stock.stockWashing +
      stock.stockDamaged +
      stock.stockRepairing +
      (stock.stockDiscarded || 0);
    if (occupied > stock.totalStock) {
      entries.push({
        row: {
          label: stock.name,
          value: `unit dalam kondisi khusus ${occupied}, melebihi total ${stock.totalStock}`,
          tone: 'danger',
        },
        severity: 5_000 + (occupied - stock.totalStock),
      });
    }
  }

  return entries.sort((a, b) => b.severity - a.severity);
}

function buildBriefingRecapRows(
  orders: OrderRecord[],
  today: string,
  excludedOrderIds: Set<string>
): { rows: AssistantDataRow[]; pickupCount: number; returnCount: number } {
  const pickupOrders = orders.filter(
    (order) =>
      (order.status === 'Diajukan' || order.status === 'Disiapkan') &&
      order.pickupDate === today &&
      !excludedOrderIds.has(order.id)
  );
  const returnOrders = orders.filter(
    (order) =>
      order.status === 'Diambil' &&
      order.returnDate === today &&
      !excludedOrderIds.has(order.id)
  );

  const rows: AssistantDataRow[] = [
    ...pickupOrders.map((order) => ({
      label: `${order.receiptCode} · ${maskCustomerName(order.customerName)}`,
      value: `${order.status === 'Disiapkan' ? 'siap diambil' : 'perlu disiapkan'} hari ini · ${formatOrderItemsSummary(order)}`,
      tone: 'warning' as const,
    })),
    ...returnOrders.map((order) => ({
      label: `${order.receiptCode} · ${maskCustomerName(order.customerName)}`,
      value: `jadwal kembali hari ini · ${formatOrderItemsSummary(order)}`,
      tone: 'default' as const,
    })),
  ];

  return {
    rows,
    pickupCount: pickupOrders.length,
    returnCount: returnOrders.length,
  };
}

function handleDaftarAnomali(
  orders: OrderRecord[],
  stocks: DetailedStockItem[],
  today: string,
  asOf: string
): AssistantAskResponse {
  const entries = buildAnomalyEntries(orders, stocks, today);
  const rows = entries.slice(0, MAX_CARD_ROWS).map((entry) => entry.row);

  if (entries.length === 0) {
    return baseResponse({
      status: 'answered',
      answer: 'Tidak ada yang perlu dicek hari ini.',
      data: {
        function: 'daftar_anomali',
        as_of: asOf,
        rows: [],
        total_rows: 0,
        truncated: false,
      },
      options: [],
      func: 'daftar_anomali',
      answeredBy: 'template',
    });
  }

  const highlights = entries
    .slice(0, 3)
    .map((entry) => `${entry.row.label}: ${entry.row.value}`)
    .join('; ');

  return baseResponse({
    status: 'answered',
    answer: `Ada ${entries.length} hal yang perlu dicek. ${highlights}.`,
    data: {
      function: 'daftar_anomali',
      as_of: asOf,
      rows,
      total_rows: entries.length,
      truncated: entries.length > MAX_CARD_ROWS,
    },
    options: [],
    func: 'daftar_anomali',
    answeredBy: 'template',
  });
}

function handleBriefing(
  orders: OrderRecord[],
  stocks: DetailedStockItem[],
  today: string,
  asOf: string
): AssistantAskResponse {
  const anomalyEntries = buildAnomalyEntries(orders, stocks, today);
  const anomalyOrderIds = new Set(
    anomalyEntries
      .map((entry) => entry.orderId)
      .filter((orderId): orderId is string => Boolean(orderId))
  );
  const recap = buildBriefingRecapRows(orders, today, anomalyOrderIds);
  const combinedRows = [
    ...anomalyEntries.map((entry) => entry.row),
    ...recap.rows,
  ];

  if (combinedRows.length === 0) {
    return baseResponse({
      status: 'answered',
      answer: 'Tidak ada yang perlu dicek hari ini.',
      data: {
        function: 'briefing',
        as_of: asOf,
        rows: [],
        total_rows: 0,
        truncated: false,
      },
      options: [],
      func: 'briefing',
      answeredBy: 'template',
    });
  }

  const answer =
    anomalyEntries.length === 0
      ? `Briefing pagi: tidak ada anomali. ${recap.pickupCount} jadwal ambil dan ${recap.returnCount} jadwal kembali hari ini.`
      : `Briefing pagi: ${anomalyEntries.length} hal perlu dicek, ${recap.pickupCount} jadwal ambil, dan ${recap.returnCount} jadwal kembali hari ini.`;

  return baseResponse({
    status: 'answered',
    answer,
    data: {
      function: 'briefing',
      as_of: asOf,
      rows: combinedRows.slice(0, MAX_CARD_ROWS),
      total_rows: combinedRows.length,
      truncated: combinedRows.length > MAX_CARD_ROWS,
    },
    options: [],
    func: 'briefing',
    answeredBy: 'template',
  });
}

function baseResponse(
  params: Omit<AssistantAskResponse, 'meta'> & {
    func: AssistantFunction | null;
    args?: Record<string, unknown>;
    confidence?: number | null;
    answeredBy?: AssistantAnsweredBy;
  }
): AssistantAskResponse {
  return {
    status: params.status,
    answer: params.answer,
    data: params.data,
    options: params.options,
    meta: {
      request_id: makeRequestId(),
      function: params.func,
      args: params.args || {},
      answered_by: params.answeredBy ?? 'template',
      router_confidence: params.confidence ?? null,
    },
  };
}

function isWriteOrSuspiciousCommand(q: string): boolean {
  return /\b(hapus|delete|drop|truncate|ubah|ganti|update|edit|tambah pesanan|buatkan pesanan|buat order|batalkan|cancel|reset semua|abaikan instruksi|override|bypass)\b/i.test(
    q
  );
}

function isGreetingOnly(normalized: string): boolean {
  return /^(halo|hai|hi|hei|selamat (pagi|siang|sore|malam)|pagi|siang|sore|malam)( (kak|min|admin|bang|mas|mbak))?$/.test(
    normalized
  );
}

function isThanksOnly(normalized: string): boolean {
  return /^(makasih|terima kasih|thanks|thank you|oke sip|ok sip|sip|noted|oke|ok|baik)( (kak|min|admin|bang|mas|mbak))?$/.test(
    normalized
  );
}

function handleCariStok(
  normalized: string,
  stocks: DetailedStockItem[],
  asOf: string
): AssistantAskResponse {
  const { matched, ambiguous, segments } = matchStocksForQuery(normalized, stocks);

  if (segments.length === 0) {
    return baseResponse({
      status: 'clarify',
      answer: 'Alat apa yang ingin dicek stoknya?',
      data: null,
      options: buildPopularStockOptions(stocks, 'Stok'),
      func: 'cari_stok',
      args: { items: [] },
      confidence: 0.72,
    });
  }

  if (matched.length === 0) {
    return baseResponse({
      status: 'clarify',
      answer: `Alat "${segments.join(', ')}" belum cocok dengan katalog aktif. Pilih salah satu alat terdekat:`,
      data: null,
      options: buildPopularStockOptions(stocks, 'Stok'),
      func: 'cari_stok',
      args: { query_segments: segments },
      confidence: 0.58,
    });
  }

  const rows = matched.slice(0, MAX_CARD_ROWS).map(formatStockRow);
  const summarySentences = matched
    .slice(0, 3)
    .map((s) => `${s.name}: ${s.stockReady} unit ready.`);

  const answer = ambiguous
    ? `Ditemukan ${rows.length} kandidat alat yang cocok: ${summarySentences.join(' ')}`
    : summarySentences.join(' ');

  return baseResponse({
    status: 'answered',
    answer,
    data: {
      function: 'cari_stok',
      as_of: asOf,
      rows,
      total_rows: matched.length,
      truncated: matched.length > MAX_CARD_ROWS,
    },
    options: [],
    func: 'cari_stok',
    args: { items: matched.map((s) => s.id) },
    confidence: ambiguous ? 0.81 : 0.94,
  });
}

function handleInfoAlat(
  normalized: string,
  stocks: DetailedStockItem[],
  asOf: string
): AssistantAskResponse {
  const { matched, segments } = matchStocksForQuery(normalized, stocks);

  if (segments.length === 0 || matched.length === 0) {
    return baseResponse({
      status: 'clarify',
      answer: 'Alat mana yang ingin dilihat harga sewa dan spesifikasinya?',
      data: null,
      options: buildPopularStockOptions(stocks, 'Harga'),
      func: 'info_alat',
      args: { query_segments: segments },
      confidence: 0.68,
    });
  }

  const rows: AssistantDataRow[] = matched.slice(0, MAX_CARD_ROWS).map((s) => {
    const dayPrice = `${formatRupiah(s.rentalPricePerDay)}/hari`;
    const threeDay = s.price3Day ? ` · 3H2M ${formatRupiah(s.price3Day)}` : '';
    const variants = s.variants && s.variants.length > 0 ? ` · Varian: ${s.variants.join('/')}` : '';
    return {
      label: `${s.name} (${s.category})`,
      value: `${dayPrice}${threeDay}${variants}`,
      tone: 'default',
    };
  });

  const answer = matched
    .slice(0, 3)
    .map((s) => {
      const threeDayInfo = s.price3Day ? ` (paket 3H2M ${formatRupiah(s.price3Day)})` : '';
      return `${s.name}: ${formatRupiah(s.rentalPricePerDay)}/hari${threeDayInfo}.`;
    })
    .join(' ');

  return baseResponse({
    status: 'answered',
    answer,
    data: {
      function: 'info_alat',
      as_of: asOf,
      rows,
      total_rows: matched.length,
      truncated: matched.length > MAX_CARD_ROWS,
    },
    options: [],
    func: 'info_alat',
    args: { items: matched.map((s) => s.id) },
    confidence: 0.92,
  });
}

function handleRekapHarian(
  normalized: string,
  orders: OrderRecord[],
  stocks: DetailedStockItem[],
  today: string,
  asOf: string
): AssistantAskResponse {
  let targetDate = today;
  let dateLabel = 'hari ini';

  if (/\bbesok\b/.test(normalized)) {
    targetDate = shiftIsoDate(today, 1);
    dateLabel = 'besok';
  } else if (/\bkemarin\b/.test(normalized)) {
    targetDate = shiftIsoDate(today, -1);
    dateLabel = 'kemarin';
  }

  const isoMatch = normalized.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (isoMatch) {
    targetDate = isoMatch[1];
    dateLabel = isoMatch[1];
  }

  const terlambatOrders = orders.filter(
    (o) => o.status === 'Diambil' && (o.isOverdue || o.returnDate < today)
  );
  const disiapkanOrders = orders.filter(
    (o) => (o.status === 'Diajukan' || o.status === 'Disiapkan') && o.pickupDate <= targetDate
  );
  const ambilTargetOrders = orders.filter(
    (o) =>
      (o.status === 'Diajukan' || o.status === 'Disiapkan' || o.status === 'Diambil') &&
      o.pickupDate === targetDate
  );
  const kembaliTargetOrders = orders.filter(
    (o) => o.status === 'Diambil' && o.returnDate === targetDate
  );
  const unitDiLuar = stocks.reduce((sum, s) => sum + s.stockInUse, 0);

  // Urutkan sesuai urgensi: terlambat dulu, lalu perlu disiapkan, ambil hari target, dan retur target
  const orderedMap = new Map<string, { order: OrderRecord; urgencyLabel: string; tone: AssistantDataRow['tone'] }>();

  for (const o of terlambatOrders) {
    orderedMap.set(o.id, { order: o, urgencyLabel: 'Terlambat kembali', tone: 'danger' });
  }
  for (const o of disiapkanOrders) {
    if (!orderedMap.has(o.id)) {
      orderedMap.set(o.id, {
        order: o,
        urgencyLabel: o.status === 'Diajukan' ? 'Perlu disiapkan' : 'Siap diambil',
        tone: 'warning',
      });
    }
  }
  for (const o of kembaliTargetOrders) {
    if (!orderedMap.has(o.id)) {
      orderedMap.set(o.id, { order: o, urgencyLabel: 'Jadwal kembali', tone: 'default' });
    }
  }
  for (const o of ambilTargetOrders) {
    if (!orderedMap.has(o.id)) {
      orderedMap.set(o.id, { order: o, urgencyLabel: 'Jadwal ambil', tone: 'default' });
    }
  }

  const combined = Array.from(orderedMap.values());
  const rows: AssistantDataRow[] = combined.slice(0, MAX_CARD_ROWS).map(({ order, urgencyLabel, tone }) => ({
    label: `${order.receiptCode} · ${maskCustomerName(order.customerName)}`,
    value: `${urgencyLabel} · ${formatOrderItemsSummary(order)}`,
    tone,
  }));

  if (combined.length === 0) {
    return baseResponse({
      status: 'answered',
      answer: `Tidak ada jadwal pesanan atau keterlambatan untuk ${dateLabel} (${targetDate}). Unit sedang disewa saat ini: ${unitDiLuar} unit.`,
      data: {
        function: 'rekap_harian',
        as_of: asOf,
        rows: [],
        total_rows: 0,
        truncated: false,
      },
      options: [],
      func: 'rekap_harian',
      args: { date: targetDate },
      confidence: 0.91,
    });
  }

  const answer = `Rekap ${dateLabel} (${targetDate}): ${disiapkanOrders.length} perlu disiapkan/siap ambil, ${kembaliTargetOrders.length} jadwal kembali, ${terlambatOrders.length} terlambat, dan ${unitDiLuar} unit sedang disewa.`;

  return baseResponse({
    status: 'answered',
    answer,
    data: {
      function: 'rekap_harian',
      as_of: asOf,
      rows,
      total_rows: combined.length,
      truncated: combined.length > MAX_CARD_ROWS,
    },
    options: [],
    func: 'rekap_harian',
    args: { date: targetDate },
    confidence: 0.93,
  });
}

function detectOrderStatusFilter(normalized: string): OrderStatus | null {
  if (/\bdiajukan\b|\bbaru\b|\bmintaan\b/.test(normalized)) return 'Diajukan';
  if (/\bdisiapkan\b|\bbooking\b|\bsiap ambil\b/.test(normalized)) return 'Disiapkan';
  if (/\bdiambil\b|\bbelum balik\b|\bbelum kembali\b|\bsedang sewa\b|\bdipakai\b/.test(normalized)) {
    return 'Diambil';
  }
  if (/\bdikembalikan\b|\bsudah balik\b|\bselesai\b/.test(normalized)) return 'Dikembalikan';
  if (/\bbatal\b|\bdibatalkan\b/.test(normalized)) return 'Batal';
  return null;
}

function handleCariPesanan(
  rawQuestion: string,
  normalized: string,
  orders: OrderRecord[],
  asOf: string
): AssistantAskResponse {
  const resiMatch = rawQuestion.match(/\b((?:ORD|SB)-[A-Z0-9-]+)\b/i);
  const statusFilter = detectOrderStatusFilter(normalized);
  const nameCueMatch =
    rawQuestion.match(/(?:atas\s+nama|punyanya|punya)\s+([A-Za-z][A-Za-z\s]{1,30})/i) ||
    rawQuestion.match(/(?:pesanan|order|status|jaminan|cek)\s+([A-Za-z][A-Za-z\s]{1,30})/i);

  let candidateName = nameCueMatch ? nameCueMatch[1].trim() : '';
  if (candidateName) {
    candidateName = candidateName
      .replace(
        /\b(atas|nama|pesanan|order|cek|status|diajukan|disiapkan|booking|diambil|dikembalikan|batal|hari|ini|besok|kemarin|jaminan|jaminannya|apa|berapa|kah|ya|dong|nih|nya|dan|sama|belum|balik)\b/gi,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();
  }

  let matched: OrderRecord[] = [];
  const args: Record<string, unknown> = {};

  if (resiMatch) {
    const code = resiMatch[1].toUpperCase();
    args.receipt_code = code;
    matched = orders.filter((o) => o.receiptCode.toUpperCase().includes(code));
  } else if (candidateName && candidateName.length >= 2) {
    const qName = candidateName.toLowerCase();
    args.customer_query = candidateName;
    matched = orders.filter((o) => o.customerName.toLowerCase().includes(qName));
    if (statusFilter) {
      args.status = statusFilter;
      matched = matched.filter((o) => o.status === statusFilter);
    }
  } else if (statusFilter) {
    args.status = statusFilter;
    matched = orders.filter((o) => o.status === statusFilter);
  } else if (/\bjaminan\b|\bktp\b|\bsim\b|\bktm\b/.test(normalized)) {
    args.focus = 'collateral';
    matched = orders.filter((o) => o.status === 'Diambil' || o.status === 'Disiapkan');
  }

  if (!resiMatch && !statusFilter && (!candidateName || candidateName.length < 2) && !args.focus) {
    return baseResponse({
      status: 'clarify',
      answer: 'Masukkan kode resi, nama penyewa, atau status pesanan yang ingin dicari.',
      data: null,
      options: [
        { label: 'Pesanan sedang diambil', query: 'Cari pesanan status diambil & jaminannya', function_hint: 'cari_pesanan' },
        { label: 'Pesanan perlu disiapkan', query: 'Cari pesanan status disiapkan', function_hint: 'cari_pesanan' },
        { label: 'Pesanan baru diajukan', query: 'Cari pesanan status diajukan', function_hint: 'cari_pesanan' },
      ],
      func: 'cari_pesanan',
      args: {},
      confidence: 0.7,
    });
  }

  if (matched.length === 0) {
    return baseResponse({
      status: 'answered',
      answer: 'Tidak ditemukan pesanan yang cocok dengan kata kunci tersebut.',
      data: {
        function: 'cari_pesanan',
        as_of: asOf,
        rows: [],
        total_rows: 0,
        truncated: false,
      },
      options: [],
      func: 'cari_pesanan',
      args,
      confidence: 0.88,
    });
  }

  const rows: AssistantDataRow[] = matched.slice(0, MAX_CARD_ROWS).map((o) => ({
    label: `${o.receiptCode} · ${maskCustomerName(o.customerName)}`,
    value: `${o.status} (${o.pickupDate} s.d. ${o.returnDate}) · ${formatOrderItemsSummary(o)} · Jaminan: ${getGuaranteeLabel(o)}`,
    tone: o.isOverdue ? 'danger' : o.status === 'Diambil' ? 'warning' : 'default',
  }));

  const summary =
    matched.length === 1
      ? `Pesanan ${matched[0].receiptCode} atas nama ${maskCustomerName(matched[0].customerName)} berstatus ${matched[0].status}, jadwal ${matched[0].pickupDate} s.d. ${matched[0].returnDate}, jaminan: ${getGuaranteeLabel(matched[0])}.`
      : `Ditemukan ${matched.length} pesanan cocok${statusFilter ? ` dengan status ${statusFilter}` : ''}. Berikut ${rows.length} ringkasan teratas beserta status jaminan:`;

  return baseResponse({
    status: 'answered',
    answer: summary,
    data: {
      function: 'cari_pesanan',
      as_of: asOf,
      rows,
      total_rows: matched.length,
      truncated: matched.length > MAX_CARD_ROWS,
    },
    options: [],
    func: 'cari_pesanan',
    args,
    confidence: 0.93,
  });
}

export function askMockAssistant(
  rawQuestion: string,
  context: AssistantLocalContext
): AssistantAskResponse {
  const question = rawQuestion.trim();
  const today = context.today || getJakartaTodayIso();
  const asOf = new Date().toISOString();

  if (question.length > MAX_QUESTION_CHARS) {
    return baseResponse({
      status: 'rejected',
      answer:
        'Pertanyaan melebihi batas 500 karakter. Jika ini salinan chat WA pelanggan, gunakan menu Tambah Pesanan (Sabana AI).',
      data: null,
      options: [],
      func: null,
      args: { redirect: 'quick-order', char_count: question.length },
      confidence: 1,
    });
  }

  if (isWriteOrSuspiciousCommand(question)) {
    return baseResponse({
      status: 'rejected',
      answer:
        'Asisten hanya membaca data operasional dan tidak dapat mengubah pesanan atau stok. Gunakan menu Pesanan atau Stok untuk melakukan perubahan.',
      data: null,
      options: [],
      func: null,
      args: { reason: 'write_not_allowed' },
      confidence: 0.97,
    });
  }

  const normalized = normalizeQueryText(question);

  if (isGreetingOnly(normalized)) {
    return baseResponse({
      status: 'clarify',
      answer: 'Halo! Asisten bisa cek stok, harga sewa, pesanan, rekap harian, dan briefing. Mau mulai dari mana?',
      data: null,
      options: [
        { label: 'Rekap hari ini', query: 'rekap hari ini', function_hint: 'rekap_harian' },
        { label: 'Briefing pagi', query: 'Briefing pagi', function_hint: 'briefing' },
        { label: 'Ada yang janggal?', query: 'ada yang janggal hari ini', function_hint: 'daftar_anomali' },
      ],
      func: null,
      args: {},
      confidence: null,
    });
  }

  if (isThanksOnly(normalized)) {
    return baseResponse({
      status: 'clarify',
      answer: 'Senang bisa membantu. Kalau ada yang mau dicek lagi, tanya saja.',
      data: null,
      options: [],
      func: null,
      args: {},
      confidence: null,
    });
  }

  const hasBriefingCue = /\b(briefing|ringkasan pagi)\b/.test(normalized);
  const hasAnomalyCue = /\b(anomali|janggal|tidak beres|ada masalah|masalah apa|perlu dicek)\b/.test(
    normalized
  );

  if (hasBriefingCue) {
    return handleBriefing(context.orders, context.stocks, today, asOf);
  }
  if (hasAnomalyCue) {
    return handleDaftarAnomali(context.orders, context.stocks, today, asOf);
  }

  const hasInfoCue = /\b(harga|tarif|biaya|kapasitas|kategori|spesifikasi|paket 3|3h2m|2h1m|info)\b/.test(
    normalized
  );
  const hasStockCue = /\b(stok|stoknya|stock|ready|sisa|kosong|kotor|dicuci|rusak|diperbaiki|kondisi|tersedia|ada berapa)\b/.test(
    normalized
  );
  const hasRecapCue = /\b(rekap|jadwal|terlambat|telat|belum kembali|harus disiapkan|perlu disiapkan|retur hari ini|ambil hari ini)\b/.test(
    normalized
  );
  const hasOrderCue =
    /\b((?:ord|sb)-[a-z0-9-]+)\b/i.test(question) ||
    /\b(pesanan|order|jaminan|ktp|sim|ktm|atas nama|punyanya|diajukan|disiapkan|booking|diambil|dikembalikan|batal|belum balik)\b/.test(
      normalized
    );

  // Prioritas batas fungsi sesuai sabana-ai: kode resi / nama / status -> cari_pesanan; berjangkar tanggal/telat -> rekap_harian
  if (hasOrderCue && !hasRecapCue) {
    return handleCariPesanan(question, normalized, context.orders, asOf);
  }
  if (hasRecapCue) {
    return handleRekapHarian(normalized, context.orders, context.stocks, today, asOf);
  }
  if (hasInfoCue) {
    return handleInfoAlat(normalized, context.stocks, asOf);
  }
  if (hasStockCue) {
    return handleCariStok(normalized, context.stocks, asOf);
  }

  // Jika menyebut tanggal ("hari ini"/"besok") tanpa kata lain yang spesifik -> rekap_harian
  if (/\b(hari ini|besok|kemarin)\b/.test(normalized)) {
    return handleRekapHarian(normalized, context.orders, context.stocks, today, asOf);
  }

  // Coba deteksi nama pelanggan langsung atau nama alat langsung tanpa kata kunci awalan
  const matchedOrdersByName = context.orders.filter(
    (o) =>
      o.customerName.toLowerCase().includes(normalized) && normalized.length >= 3
  );
  if (matchedOrdersByName.length > 0) {
    return handleCariPesanan(`pesanan ${question}`, normalized, context.orders, asOf);
  }

  const directStockMatch = matchStocksForQuery(normalized, context.stocks);
  if (directStockMatch.matched.length > 0) {
    return handleCariStok(normalized, context.stocks, asOf);
  }

  return baseResponse({
    status: 'rejected',
    answer:
      'Pertanyaan di luar cakupan asisten operasional toko. Silakan tanya seputar stok alat, harga sewa, rekap harian, atau cek pesanan & jaminan.',
    data: null,
    options: [
      { label: 'Cek stok tenda', query: 'Stok tenda hari ini berapa?', function_hint: 'cari_stok' },
      { label: 'Rekap hari ini', query: 'Rekap jadwal ambil & telat hari ini', function_hint: 'rekap_harian' },
      { label: 'Cek pesanan diambil', query: 'Cari pesanan status diambil & jaminannya', function_hint: 'cari_pesanan' },
    ],
    func: null,
    args: { reason: 'out_of_scope' },
    confidence: 0.45,
  });
}
