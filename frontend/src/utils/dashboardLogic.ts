/**
 * Core business rules and calculation utilities for Sabana Adventure 3-Module Dashboard
 */

import type { ChatCandidate } from '../types/chat';

export interface RentItem {
  id: string;
  equipmentId?: string;
  variant?: string;
  name: string;
  rawName?: string;
  qty: number;
  qtyMissing?: boolean;
  flags?: string[];
  candidates?: ChatCandidate[];
  pricePerDay: number;
  price3Day?: number;
  availableStock: number;
  warning?: string;
}

export interface BookingDraft {
  customerName: string;
  customerPhone: string;
  customerOrigin?: string;
  pickupDate: string;
  returnDate: string;
  paymentMethod?: 'Tunai' | 'Transfer' | 'QRIS';
  guaranteeType?: 'KTP' | 'SIM' | 'KTM' | 'Kartu Pelajar';
  items: RentItem[];
  notes?: string;
}

export function formatDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDefaultRentalDates(now = new Date()): {
  pickupDate: string;
  returnDate: string;
} {
  const pickup = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const returned = new Date(pickup);
  returned.setDate(returned.getDate() + 1);
  return {
    pickupDate: formatDateInput(pickup),
    returnDate: formatDateInput(returned),
  };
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
  const start = new Date(`${startDateStr}T00:00:00+07:00`).getTime();
  const end = new Date(`${endDateStr}T00:00:00+07:00`).getTime();
  const diffDays = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return Math.max(1, Number.isNaN(diffDays) ? 1 : diffDays + 1);
}

export function calculateItemRentalCost(item: RentItem, rentalDays: number): number {
  if (item.qtyMissing || item.qty <= 0) return 0;
  const days = Math.max(1, rentalDays);
  const daily = Math.max(0, item.pricePerDay);
  if (days <= 2) return daily * days * item.qty;
  if (days === 3) {
    const threeDay = item.price3Day ?? Math.round(daily * 1.5);
    return threeDay * item.qty;
  }
  return Math.round((daily * days) / 2) * item.qty;
}

export function calculateRentalCosts(items: RentItem[], rentalDays: number) {
  const subtotal = items.reduce(
    (sum, item) => sum + calculateItemRentalCost(item, rentalDays),
    0
  );

  return {
    subtotal,
    discount: 0,
    total: subtotal,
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
  const name = nameMatch && nameMatch[1].trim().length > 1 ? nameMatch[1].trim() : '';

  const phoneMatch = clean.match(/(?:08[\d-]{8,14})/);
  const phone = phoneMatch ? phoneMatch[0] : '';

  const guaranteeType: BookingDraft['guaranteeType'] = /\bSIM\b/i.test(clean)
    ? 'SIM'
    : /\bKTM|Mahasiswa\b/i.test(clean)
    ? 'KTM'
    : /\bKartu Pelajar|Pelajar\b/i.test(clean)
    ? 'Kartu Pelajar'
    : /\bKTP\b/i.test(clean)
    ? 'KTP'
    : undefined;

  const detectedItems: RentItem[] = [];
  const lower = clean.toLowerCase();

  if (lower.includes('tenda')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*tenda/i);
    detectedItems.push({
      id: 'it-1',
      equipmentId: 'eq-01',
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
      equipmentId: 'eq-02',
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
      equipmentId: 'eq-03',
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
      equipmentId: 'eq-04',
      variant: 'Size L - Abu-abu',
      name: 'Sleeping Bag Dacron Polar Bulu',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
      pricePerDay: 20000,
      availableStock: 14,
    });
  }

  if (lower.includes('matras')) {
    const qtyMatch = clean.match(/(\d+)\s*x?\s*matras/i);
    detectedItems.push({
      id: 'it-3',
      equipmentId: 'eq-05',
      variant: '200x100cm',
      name: 'Matras Camping Alumunium Foil & Foam',
      qty: qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1,
      pricePerDay: 10000,
      availableStock: 2,
      warning: 'Perlu dicek: stok matras menipis.',
    });
  }

  const dates = getDefaultRentalDates();

  return {
    customerName: name,
    customerPhone: phone,
    pickupDate: dates.pickupDate,
    returnDate: dates.returnDate,
    guaranteeType,
    items: detectedItems,
  };
}

function parseTimestampMs(iso?: string): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Mengurutkan daftar pesanan berdasarkan aktivitas status terbaru (`updatedAt` descending),
 * dengan fallback `createdAt` agar pesanan yang baru diubah statusnya langsung naik ke atas.
 */
export function sortOrdersByLatestActivity<
  T extends { id: string; createdAt?: string; updatedAt?: string }
>(orders: readonly T[]): T[] {
  return [...orders].sort((a, b) => {
    const aActivity = parseTimestampMs(a.updatedAt) || parseTimestampMs(a.createdAt);
    const bActivity = parseTimestampMs(b.updatedAt) || parseTimestampMs(b.createdAt);
    if (bActivity !== aActivity) return bActivity - aActivity;

    const aCreated = parseTimestampMs(a.createdAt);
    const bCreated = parseTimestampMs(b.createdAt);
    if (bCreated !== aCreated) return bCreated - aCreated;

    return b.id.localeCompare(a.id);
  });
}
