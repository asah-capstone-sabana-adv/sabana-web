/**
 * Core validation and parsing utilities for Sabana Adventure Admin
 */

export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export function validateLoginForm(email: string, password: string): { isValid: boolean; errors: LoginFormErrors } {
  const errors: LoginFormErrors = {};

  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    errors.email = 'Email atau username wajib diisi';
  } else if (trimmedEmail.includes('@')) {
    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      errors.email = 'Format email tidak valid';
    }
  } else if (trimmedEmail.length < 3) {
    errors.email = 'Username minimal 3 karakter';
  }

  if (!password) {
    errors.password = 'Kata sandi wajib diisi';
  } else if (password.length < 6) {
    errors.password = 'Kata sandi minimal 6 karakter';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface WAChatExtractionResult {
  customerName: string;
  phone: string;
  items: Array<{ name: string; qty: number; unitPrice: number }>;
  startDate: string;
  endDate: string;
  durationDays: number;
  totalEstimated: number;
}

/**
 * Extracts rental order draft from customer WhatsApp chat text
 */
export function extractRentalOrderFromChat(chatText: string): WAChatExtractionResult | null {
  if (!chatText || chatText.trim().length === 0) return null;

  // Simple rule-based extraction demonstration for AI WA parsing
  const nameMatch = chatText.match(/(?:nama|atas nama|an|nama saya)[:\s]+([a-zA-Z\s]+?)(?:,|\n|$)/i);
  const name = nameMatch ? nameMatch[1].trim() : 'Fajar Pratama';

  const phoneMatch = chatText.match(/(?:08\d{8,11})/);
  const phone = phoneMatch ? phoneMatch[0] : '081298765432';

  const items = [
    { name: 'Tenda Dome Arpenaz 4.2', qty: 1, unitPrice: 85000 },
    { name: 'Sleeping Bag Dacron Polar', qty: 2, unitPrice: 20000 },
    { name: 'Carrier Deuter Aircontact 60L', qty: 1, unitPrice: 45000 },
  ];

  const durationDays = 3;
  const totalEstimated = items.reduce((acc, curr) => acc + (curr.qty * curr.unitPrice * durationDays), 0);

  return {
    customerName: name,
    phone,
    items,
    startDate: '12 Nov 2026',
    endDate: '15 Nov 2026',
    durationDays,
    totalEstimated,
  };
}
