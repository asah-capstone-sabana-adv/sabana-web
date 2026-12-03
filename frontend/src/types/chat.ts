export interface ChatCandidate {
  itemId: string;
  name: string;
  confidence: number;
}

export interface ChatExtractedItem {
  equipmentId?: string;
  rawName: string;
  matchedName?: string;
  size?: string;
  qty: number | null;
  confidence?: number;
  needsReview?: boolean;
  flags?: string[];
  candidates?: ChatCandidate[];
}

export interface ChatDraftResult {
  customerName?: string;
  customerPhone?: string;
  customerOrigin?: string;
  pickupDate?: string;
  returnDate?: string;
  mentionedDurationDays?: number;
  items: ChatExtractedItem[];
  notes?: string;
  warnings?: string[];
  requestId?: string;
  confidence?: 'high' | 'medium' | 'low';
}
