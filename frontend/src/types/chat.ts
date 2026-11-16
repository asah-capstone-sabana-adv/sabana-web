/**
 * Chat Extraction Types
 * Draf hasil ekstraksi pesan WhatsApp pelanggan untuk diisi ke Form Pesanan
 */

export interface ChatExtractedItem {
  equipmentId?: string;
  rawName: string;
  qty: number;
}

export interface ChatDraftResult {
  customerName?: string;
  customerPhone?: string;
  customerOrigin?: string;
  pickupDate?: string;
  returnDate?: string;
  items: ChatExtractedItem[];
  notes?: string;
  confidence?: 'high' | 'medium' | 'low';
}
