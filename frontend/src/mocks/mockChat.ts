import type { ChatDraftResult, ChatExtractedItem } from '../types/chat';

const SIMULATED_DELAY = 200;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const mockChatApi = {
  async extractChat(rawText: string): Promise<ChatDraftResult> {
    await sleep(SIMULATED_DELAY);

    if (!rawText || rawText.trim() === '') {
      throw new Error('Teks chat WhatsApp tidak boleh kosong.');
    }

    const text = rawText.toLowerCase();

    // 1. Ekstraksi Nama (gunakan word boundary agar tidak menangkap potongan kata seperti "Sabana")
    let customerName: string | undefined;
    const explicitNameMatch = rawText.match(
      /\b(?:nama|atas nama|a\.?\/?n)\s*[:=\-]\s*([A-Za-z][A-Za-z\s'.]{1,40}?)(?=\r|\n|,|\.|;|$)/i
    );
    if (explicitNameMatch?.[1]) {
      customerName = explicitNameMatch[1].trim();
    } else {
      const introNameMatch = rawText.match(
        /\b(?:nama\s+saya|saya)\s+(?!mau\b|ingin\b|pesan\b|sewa\b|booking\b|butuh\b|pinjam\b)([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})/
      );
      if (introNameMatch?.[1]) {
        customerName = introNameMatch[1].trim();
      }
    }

    // 2. Ekstraksi Nomor HP / WhatsApp
    let customerPhone: string | undefined;
    const phoneMatch = rawText.match(/(?:08|\+628|628)[0-9\-.\s]{8,15}/);
    if (phoneMatch) {
      customerPhone = phoneMatch[0].replace(/[^0-9]/g, '');
    }

    // 3. Ekstraksi Asal Wilayah
    let customerOrigin: string | undefined;
    const originMatch = rawText.match(
      /\b(?:asal|dari|domisili|wilayah|tinggal di)\s*[:=\-]?\s*([A-Za-z][A-Za-z \t]{1,20}?)(?=\r|\n|,|\.|;|$)/i
    );
    if (originMatch && originMatch[1]) {
      customerOrigin = originMatch[1].trim();
    } else {
      // Cek daerah populer di sekitar Sleman/DIY
      const cities = ['sleman', 'jogja', 'yogyakarta', 'bantul', 'kulon progo', 'gunungkidul', 'klaten', 'magelang'];
      for (const city of cities) {
        if (text.includes(city)) {
          customerOrigin = city.charAt(0).toUpperCase() + city.slice(1);
          break;
        }
      }
    }

    // 4. Ekstraksi Tanggal
    let pickupDate: string | undefined;
    let returnDate: string | undefined;

    // Pola format ISO: YYYY-MM-DD
    const isoDates = rawText.match(/\d{4}-\d{2}-\d{2}/g);
    if (isoDates && isoDates.length >= 2) {
      pickupDate = isoDates[0];
      returnDate = isoDates[1];
    } else if (isoDates && isoDates.length === 1) {
      pickupDate = isoDates[0];
    }

    if (!pickupDate) {
      const monthMap: Record<string, string> = {
        januari: '01',
        feb: '02',
        februari: '02',
        maret: '03',
        april: '04',
        mei: '05',
        juni: '06',
        juli: '07',
        agustus: '08',
        sep: '09',
        september: '09',
        okt: '10',
        oktober: '10',
        nov: '11',
        november: '11',
        des: '12',
        desember: '12',
      };
      const datePattern =
        /(\d{1,2})\s+(januari|februari|feb|maret|april|mei|juni|juli|agustus|september|sep|oktober|okt|november|nov|desember|des)\s*(\d{4})?/gi;
      const parsedDates = [...rawText.matchAll(datePattern)].map((match) => {
        const day = match[1].padStart(2, '0');
        const month = monthMap[match[2].toLowerCase()];
        const year = match[3] || String(new Date().getFullYear());
        return `${year}-${month}-${day}`;
      });
      if (parsedDates.length > 0) {
        pickupDate = parsedDates[0];
        returnDate = parsedDates[1];
      }
    }

    // Jika tidak ada tanggal eksplisit, gunakan hari ini & 2 hari lagi
    if (!pickupDate) {
      const now = new Date();
      pickupDate = now.toISOString().split('T')[0];
      const ret = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      returnDate = ret.toISOString().split('T')[0];
    } else if (!returnDate) {
      const p = new Date(pickupDate);
      const ret = new Date(p.getTime() + 2 * 24 * 60 * 60 * 1000);
      returnDate = ret.toISOString().split('T')[0];
    }

    // 5. Ekstraksi Item & Jumlah
    const items: ChatExtractedItem[] = [];
    const itemCatalogMap: { keyword: string; id: string; name: string }[] = [
      { keyword: 'tenda', id: 'eq-01', name: 'Tenda Tendaki Borneo / Java 4' },
      { keyword: 'tnda', id: 'eq-01', name: 'Tenda Tendaki Borneo / Java 4' },
      { keyword: 'carrier', id: 'eq-02', name: 'Carrier 60L (Consina Tarebi, Rei Admos, Cotrek)' },
      { keyword: 'keril', id: 'eq-02', name: 'Carrier 60L (Consina Tarebi, Rei Admos, Cotrek)' },
      { keyword: 'tas gunung', id: 'eq-02', name: 'Carrier 60L (Consina Tarebi, Rei Admos, Cotrek)' },
      { keyword: 'sleeping bag', id: 'eq-04', name: 'Sleeping Bag Polar Bulu Tebal' },
      { keyword: 'sb', id: 'eq-04', name: 'Sleeping Bag Polar Bulu Tebal' },
      { keyword: 'kompor', id: 'eq-03', name: 'Kompor Mini Portable Gasmate / Kovar' },
      { keyword: 'kompr', id: 'eq-03', name: 'Kompor Mini Portable Gasmate / Kovar' },
      { keyword: 'nesting', id: 'eq-10', name: 'Cooking Set Nesting DS-308' },
      { keyword: 'headlamp', id: 'eq-07', name: 'Senter Kepala Headlamp (Exclude Baterai)' },
      { keyword: 'senter', id: 'eq-07', name: 'Senter Kepala Headlamp (Exclude Baterai)' },
      { keyword: 'matras', id: 'eq-05', name: 'Matras Spon / Foil Outdoor' },
      { keyword: 'matrs', id: 'eq-05', name: 'Matras Spon / Foil Outdoor' },
      { keyword: 'lampu', id: 'eq-06', name: 'Lampu Lentera Tenda LED (Exclude Baterai)' },
      { keyword: 'trekking pole', id: 'eq-08', name: 'Trekking Pole Forclaz / Naturehike' },
      { keyword: 'trekpol', id: 'eq-08', name: 'Trekking Pole Forclaz / Naturehike' },
      { keyword: 'kacamata', id: 'eq-09', name: 'Kacamata Sepeda / Outdoor Gorpcore' },
      { keyword: 'jaket', id: 'eq-11', name: 'Jaket Polar Waterproof / Puffer Midlayer' },
      { keyword: 'sepatu', id: 'eq-12', name: 'Sepatu Hiking Gunung (Karrimor, Rei, Cotrek)' },
      { keyword: 'flysheet', id: 'eq-13', name: 'Flysheet Tenda 3x3 Meter' },
      { keyword: 'fly sheet', id: 'eq-13', name: 'Flysheet Tenda 3x3 Meter' },
      { keyword: 'hammock', id: 'eq-14', name: 'Hammock Tempat Tidur Gantung' },
      { keyword: 'kursi', id: 'eq-15', name: 'Kursi Lipat Sedang dengan Sandaran (M-XXL)' },
    ];

    for (const cat of itemCatalogMap) {
      const kwPattern = new RegExp(`\\b${cat.keyword.replace(/\s+/g, '\\s+')}\\b`, 'i');
      if (kwPattern.test(text)) {
        // Cari angka kuantitas di sekitar kata kunci (e.g., "2x Carrier", "tenda 2", "2 tenda", "carrier 1 pcs")
        const regex2 = new RegExp(`(\\d+)\\s*(?:x|×|pcs|buah|unit|set|pasang)?\\s*${cat.keyword.replace(/\s+/g, '\\s+')}`, 'i');
        const regex1 = new RegExp(`\\b${cat.keyword.replace(/\s+/g, '\\s+')}\\s*[:=\\-]?\\s*(\\d+)(?:\\s*(?:x|×|pcs|buah|unit|set|pasang))?`, 'i');

        let qty = 1;
        const m2 = rawText.match(regex2);
        const m1 = rawText.match(regex1);

        if (m2 && m2[1]) {
          qty = parseInt(m2[1], 10);
        } else if (m1 && m1[1]) {
          qty = parseInt(m1[1], 10);
        }

        // Hindari duplikasi jika sinonim cocok
        if (!items.some((it) => it.equipmentId === cat.id)) {
          items.push({
            equipmentId: cat.id,
            rawName: cat.name,
            matchedName: cat.name,
            qty: Math.max(1, qty),
          });
        }
      }
    }

    // Default jika tidak ada alat yang cocok
    if (items.length === 0) {
      items.push({
        equipmentId: 'eq-01',
        rawName: 'Tenda Tendaki Borneo / Java 4',
        matchedName: 'Tenda Tendaki Borneo / Java 4',
        qty: 1,
      });
    }

    return {
      customerName: customerName || 'Pelanggan WhatsApp',
      customerPhone: customerPhone || '081234567890',
      customerOrigin: customerOrigin || 'Sleman',
      pickupDate,
      returnDate,
      items,
      notes: `Draf otomatis dari chat WA: "${rawText.slice(0, 100)}..."`,
      confidence: items.length > 0 && customerName ? 'high' : 'medium',
    };
  },
};
