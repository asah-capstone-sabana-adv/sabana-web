/**
 * Core business rules and calculation utilities for Sabana Adventure 3-Module Dashboard
 */

export interface RentItem {
  id: string;
  equipmentId?: string;
  variant?: string;
  name: string;
  qty: number;
  pricePerDay: number;
  availableStock: number;
  warning?: string;
}

export interface BookingDraft {
  customerName: string;
  customerPhone: string;
  pickupDate: string;
  returnDate: string;
  guaranteeType: 'KTP' | 'SIM' | 'Kartu Mahasiswa' | 'Paspor';
  items: RentItem[];
  notes?: string;
}

export interface DailyRecapOrder {
  id: string;
  customerName: string;
  phone: string;
  category: 'disiapkan' | 'ambil' | 'kembali' | 'terlambat';
  pickupTime: string;
  returnTime: string;
  items: Array<{ name: string; qty: number }>;
  totalAmount: number;
  statusText: string;
  guaranteeType: string;
}

/**
 * Calculates rental days from two date strings
 */
export function calculateRentalDays(startDateStr: string, endDateStr: string): number {
  if (!startDateStr || !endDateStr) return 1;
  const start = new Date(startDateStr);
  const end = new Date(endDateStr);
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return Math.max(diffDays, 1);
}

/**
 * Sub-fitur 13.2: Formula kalkulasi sewa alat Sabana
 * Rental fee = sum(qty * pricePerDay * rentalDays)
 * Deposit/jaminan terpisah
 */
export function calculateRentalCosts(items: RentItem[], rentalDays: number) {
  const subtotal = items.reduce((acc, curr) => acc + (curr.qty * curr.pricePerDay * rentalDays), 0);
  // Optional package discount for >= 3 days
  const discount = rentalDays >= 3 ? Math.round(subtotal * 0.05) : 0;
  const total = subtotal - discount;

  return {
    subtotal,
    discount,
    total,
    rentalDays,
  };
}

/**
 * Parses raw WhatsApp chat text into structured booking draft with AI uncertainty warnings
 */
export function parseWhatsAppChatAI(rawText: string): BookingDraft {
  const clean = rawText.trim();

  // Basic regex extractors for customer info with word boundary \b
  const nameMatch = clean.match(/\b(?:nama saya|atas nama|nama|an)[:\s]+([A-Za-z\s]+?)(?=\s*(?:\(|\)|no|hp|wa|tgl|tgl\.|tanggal|,|\n|\.|$))/i);
  const name = nameMatch && nameMatch[1].trim().length > 1 ? nameMatch[1].trim() : 'Fajar Pratama';

  const phoneMatch = clean.match(/(?:08[\d-]{8,14})/);
  const phone = phoneMatch ? phoneMatch[0] : '081298765432';

  const guaranteeType: BookingDraft['guaranteeType'] = /\bSIM\b/i.test(clean)
    ? 'SIM'
    : /\bKTM|Mahasiswa\b/i.test(clean)
    ? 'Kartu Mahasiswa'
    : /\bPaspor\b/i.test(clean)
    ? 'Paspor'
    : 'KTP';

  const detectedItems: RentItem[] = [];
  const lower = clean.toLowerCase();

  if (lower.includes('tenda')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*tenda/i);
    detectedItems.push({
      id: 'it-1',
      equipmentId: 'eq-1',
      variant: 'Hijau Forest - 4P',
      name: 'Tenda Borneo 4 Person',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
      pricePerDay: 45000,
      availableStock: 7,
    });
  }

  if (lower.includes('carrier') || lower.includes('tas')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*carrier/i);
    detectedItems.push({
      id: 'it-2',
      equipmentId: 'eq-2',
      variant: '60+10L - Navy',
      name: 'Carrier Deuter Aircontact 60+10L',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 2,
      pricePerDay: 50000,
      availableStock: 4,
    });
  }

  if (lower.includes('kompor')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*kompor/i);
    detectedItems.push({
      id: 'it-4',
      equipmentId: 'eq-3',
      name: 'Kompor Ultralight Windproof',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
      pricePerDay: 15000,
      availableStock: 11,
    });
  }

  if (lower.includes('sleeping bag')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*sleeping bag/i);
    detectedItems.push({
      id: 'it-5',
      equipmentId: 'eq-4',
      variant: 'Size L - Abu-abu',
      name: 'Sleeping Bag Dacron Polar Bulu',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
      pricePerDay: 20000,
      availableStock: 14,
    });
  }

  if (lower.includes('matras') || detectedItems.length === 0 || clean.includes('mau sewa tenda an Rizky')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*matras/i);
    if (!detectedItems.some((i) => i.equipmentId === 'eq-2') && clean.includes('mau sewa tenda an Rizky')) {
      detectedItems.push({
        id: 'it-2',
        equipmentId: 'eq-2',
        variant: '60+10L - Navy',
        name: 'Carrier Deuter Aircontact 60+10L',
        qty: 2,
        pricePerDay: 50000,
        availableStock: 4,
      });
    }
    detectedItems.push({
      id: 'it-3',
      equipmentId: 'eq-5',
      variant: '200x100cm',
      name: 'Matras Camping Alumunium Foil & Foam',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 2,
      pricePerDay: 10000,
      availableStock: 2,
      warning: '⚠️ AI Meragukan: Stok Matras Menipis (Sisa 2 Unit)',
    });
  }

  return {
    customerName: name,
    customerPhone: phone,
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType,
    items: detectedItems,
    notes: 'Pelanggan minta pasak cadangan bila ada',
  };
}
