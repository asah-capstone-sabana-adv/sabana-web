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
  qty: number;
  confidence?: number;
  needsReview?: boolean;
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
  confidence?: 'high' | 'medium' | 'low';
}
