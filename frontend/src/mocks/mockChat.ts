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

    // 1. Ekstraksi Nama
    let customerName: string | undefined;
    const nameMatch = rawText.match(
      /(?:nama|saya|atas nama|an|a\/n)\s*[:=\-]?\s*([A-Za-z\s]{3,30})/i
    );
    if (nameMatch && nameMatch[1]) {
      customerName = nameMatch[1].trim();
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
      /(?:asal|dari|domisili|wilayah|tinggal di)\s*[:=\-]?\s*([A-Za-z\s]{3,20})/i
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
      { keyword: 'tenda', id: 'eq-01', name: 'Tenda Borneo 4 Person' },
      { keyword: 'carrier', id: 'eq-02', name: 'Carrier Deuter Aircontact 60+10L' },
      { keyword: 'tas gunung', id: 'eq-02', name: 'Carrier Deuter Aircontact 60+10L' },
      { keyword: 'sleeping bag', id: 'eq-04', name: 'Sleeping Bag Dacron Polar Bulu' },
      { keyword: 'sb', id: 'eq-04', name: 'Sleeping Bag Dacron Polar Bulu' },
      { keyword: 'kompor', id: 'eq-03', name: 'Kompor Ultralight Windproof' },
      { keyword: 'nesting', id: 'eq-10', name: 'Nesting Cooking Set Aluminum 3-in-1' },
      { keyword: 'headlamp', id: 'eq-07', name: 'Headlamp LED Waterproof 400 Lumens' },
      { keyword: 'matras', id: 'eq-05', name: 'Matras Camping Alumunium Foil & Foam' },
      { keyword: 'lampu', id: 'eq-06', name: 'Lampu Tenda Camping Retro LED' },
      { keyword: 'trekking pole', id: 'eq-08', name: 'Trekking Pole Carbon Ultralight (Sepasang)' },
      { keyword: 'kacamata', id: 'eq-09', name: 'Kacamata Gunung UV400 Polarized' },
    ];

    for (const cat of itemCatalogMap) {
      if (text.includes(cat.keyword)) {
        // Cari angka kuantitas di sekitar kata kunci (e.g., "tenda 2", "2 tenda", "carrier 1 pcs")
        const regex1 = new RegExp(`${cat.keyword}\\s*[:=\\-]?\\s*(\\d+)(?:\\s*pcs|\\s*buah)?`, 'i');
        const regex2 = new RegExp(`(\\d+)\\s*(?:pcs|buah)?\\s*${cat.keyword}`, 'i');
        
        let qty = 1;
        const m1 = rawText.match(regex1);
        const m2 = rawText.match(regex2);

        if (m1 && m1[1]) {
          qty = parseInt(m1[1], 10);
        } else if (m2 && m2[1]) {
          qty = parseInt(m2[1], 10);
        }

        // Hindari duplikasi jika sinonim cocok
        if (!items.some((it) => it.equipmentId === cat.id)) {
          items.push({
            equipmentId: cat.id,
            rawName: cat.name,
            qty: Math.max(1, qty),
          });
        }
      }
    }

    // Default jika tidak ada alat yang cocok
    if (items.length === 0) {
      items.push({
        equipmentId: 'eq-01',
        rawName: 'Tenda Dome Borneo 4 Pro (Kapasitas 4-5 Orang)',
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
