import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquarePlus,
  Trash2,
  X,
  SendHorizontal,
  Loader2,
  Plus,
  Minus,
  PenLine,
  User,
  Package,
  Zap,
  ArrowRight,
  Search,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import type {
  DetailedStockItem,
  OrderItem,
  OrderRecord,
} from '../../utils/systemDiagramLogic';
import {
  calculateRentalDays,
  calculateRentalCosts,
  type BookingDraft,
  type RentItem,
} from '../../utils/dashboardLogic';
import { formatRupiah } from '../../utils/rentalAuth';
import { ordersApi } from '../../api/orders';
import { chatApi } from '../../api/chat';

export interface MobileSampleChatOption {
  label: string;
  text: string;
}

export interface MobileWalkInPayload {
  customerName: string;
  customerPhone: string;
  pickupDate: string;
  returnDate: string;
  guaranteeType: 'KTP' | 'SIM' | 'KTM' | 'Paspor' | 'Lainnya';
  items: OrderItem[];
  totalAmount: number;
  notes?: string;
}

interface MobileQuickOrderSheetProps {
  isOpen: boolean;
  initialTab?: 'ai-extract' | 'manual-walkin';
  onClose: () => void;
  detailedStocks: DetailedStockItem[];
  sampleChats: MobileSampleChatOption[];
  onSaveBookingOrder: (order: OrderRecord) => void;
  onConfirmDirectWalkIn: (payload: MobileWalkInPayload) => boolean | Promise<boolean>;
  onShowToast?: (type: 'success' | 'error' | 'loading', message: string) => void;
}

export const MobileQuickOrderSheet: React.FC<MobileQuickOrderSheetProps> = ({
  isOpen,
  initialTab = 'ai-extract',
  onClose,
  detailedStocks,
  sampleChats,
  onSaveBookingOrder,
  onConfirmDirectWalkIn,
  onShowToast,
}) => {
  const [sheetTab, setSheetTab] = useState<'ai-extract' | 'manual-walkin'>(initialTab);
  const [rawChatInput, setRawChatInput] = useState(sampleChats[0]?.text || '');
  const [hasExtracted, setHasExtracted] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const [aiDraft, setAiDraft] = useState<BookingDraft>(() => ({
    customerName: '',
    customerPhone: '',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [],
    notes: '',
  }));

  const [walkInDraft, setWalkInDraft] = useState<BookingDraft>({
    customerName: '',
    customerPhone: '',
    pickupDate: '2026-11-12',
    returnDate: '2026-11-14',
    guaranteeType: 'KTP',
    items: [],
    notes: '',
  });

  const extractedCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSheetTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && sheetTab === 'ai-extract' && hasExtracted) {
      extractedCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isOpen, sheetTab, hasExtracted, aiDraft]);

  const activeDraft = sheetTab === 'ai-extract' ? aiDraft : walkInDraft;

  const rentalDays = useMemo(
    () => calculateRentalDays(activeDraft.pickupDate, activeDraft.returnDate),
    [activeDraft.pickupDate, activeDraft.returnDate]
  );

  const costs = useMemo(
    () => calculateRentalCosts(activeDraft.items, rentalDays),
    [activeDraft.items, rentalDays]
  );

  const filteredPickerStocks = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return detailedStocks;
    return detailedStocks.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.brand.toLowerCase().includes(q)
    );
  }, [detailedStocks, pickerQuery]);

  if (!isOpen) return null;

  const resolveEquipment = (it: RentItem): DetailedStockItem | undefined => {
    if (it.equipmentId) {
      const exact = detailedStocks.find((s) => s.id === it.equipmentId);
      if (exact) return exact;
    }
    const firstWord = it.name.toLowerCase().split(' ')[0];
    return detailedStocks.find((s) => s.name.toLowerCase().includes(firstWord));
  };

  const handleRunExtract = async () => {
    if (!rawChatInput.trim()) {
      onShowToast?.('error', 'Tempel percakapan WhatsApp pelanggan terlebih dahulu.');
      return;
    }
    setIsAiProcessing(true);
    try {
      const parsed = await chatApi.extractChat(rawChatInput);
      const syncedItems: RentItem[] = parsed.items.map((item, index) => {
        const matched =
          detailedStocks.find((stock) => stock.id === item.equipmentId) ||
          detailedStocks.find((stock) =>
            stock.name.toLowerCase().includes(item.rawName.toLowerCase().split(' ')[0])
          );

        return {
          id: `ai-mob-${Date.now()}-${index}`,
          equipmentId: matched?.id || item.equipmentId,
          variant: item.size,
          name: matched?.name || item.matchedName || item.rawName,
          qty: Math.max(1, item.qty),
          pricePerDay: matched?.rentalPricePerDay || 0,
          availableStock: matched?.stockReady || 0,
          warning:
            item.needsReview ||
            parsed.confidence === 'low' ||
            (item.confidence !== undefined && item.confidence < 0.5)
              ? `Perlu dicek: ${item.rawName}`
              : undefined,
        };
      });

      setAiDraft({
        customerName: parsed.customerName || '',
        customerPhone: parsed.customerPhone || '',
        customerOrigin: parsed.customerOrigin,
        pickupDate: parsed.pickupDate || '2026-11-12',
        returnDate: parsed.returnDate || '2026-11-14',
        guaranteeType: 'KTP',
        items: syncedItems,
        notes: parsed.notes || '',
      });
      setHasExtracted(true);
      onShowToast?.('success', 'Chat WA berhasil diekstrak! Periksa draf sebelum disimpan.');
    } catch (error) {
      onShowToast?.(
        'error',
        error instanceof Error ? error.message : 'Gagal mengekstrak chat WhatsApp.'
      );
    } finally {
      setIsAiProcessing(false);
    }
  };

  const handleResetTab = () => {
    if (sheetTab === 'ai-extract') {
      setRawChatInput('');
      setHasExtracted(false);
      setAiDraft({
        customerName: '',
        customerPhone: '',
        pickupDate: '2026-11-12',
        returnDate: '2026-11-14',
        guaranteeType: 'KTP',
        items: [],
        notes: '',
      });
      onShowToast?.('success', 'Draf Ekstraksi WA AI dikosongkan.');
    } else {
      setWalkInDraft({
        customerName: '',
        customerPhone: '',
        pickupDate: '2026-11-12',
        returnDate: '2026-11-14',
        guaranteeType: 'KTP',
        items: [],
        notes: '',
      });
      onShowToast?.('success', 'Form Kasir Walk-in direset.');
    }
  };

  const handleUpdateQty = (itemId: string, delta: number) => {
    const updater = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: prev.items.map((it) =>
        it.id === itemId ? { ...it, qty: Math.max(1, it.qty + delta) } : it
      ),
    });
    if (sheetTab === 'ai-extract') setAiDraft(updater);
    else setWalkInDraft(updater);
  };

  const handleRemoveItem = (itemId: string) => {
    const remover = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: prev.items.filter((it) => it.id !== itemId),
    });
    if (sheetTab === 'ai-extract') setAiDraft(remover);
    else setWalkInDraft(remover);
  };

  const handleAddEquipment = (stock: DetailedStockItem, variant?: string) => {
    if (stock.stockReady <= 0) {
      onShowToast?.('error', `Stok Ready ${stock.name} sedang kosong.`);
      return;
    }
    const newItem: RentItem = {
      id: `mob-${Date.now()}-${Math.random().toString(36).substring(2, 5)}`,
      equipmentId: stock.id,
      variant,
      name: stock.name,
      qty: 1,
      pricePerDay: stock.rentalPricePerDay,
      availableStock: stock.stockReady,
    };
    const adder = (prev: BookingDraft): BookingDraft => ({
      ...prev,
      items: [...prev.items, newItem],
    });
    if (sheetTab === 'ai-extract') setAiDraft(adder);
    else setWalkInDraft(adder);
    setIsPickerOpen(false);
    onShowToast?.('success', `${stock.name}${variant ? ` (${variant})` : ''} ditambahkan.`);
  };

  const buildOrderItems = (draft: BookingDraft): OrderItem[] =>
    draft.items.map((it, idx) => {
      const matched = resolveEquipment(it);
      return {
        id: `oi-mob-${Date.now()}-${idx}`,
        equipmentId: matched?.id || detailedStocks[0]?.id || 'eq-1',
        name: it.name,
        variant: it.variant,
        qty: it.qty,
        pricePerDay: it.pricePerDay,
      };
    });

  const handleSaveBooking = async () => {
    if (activeDraft.items.length === 0) {
      onShowToast?.('error', 'Pilih minimal 1 peralatan rental terlebih dahulu.');
      return;
    }
    const name =
      activeDraft.customerName.trim() ||
      (sheetTab === 'manual-walkin' ? 'Pelanggan Walk-in' : 'Pelanggan WA');

    try {
      const newOrder = await ordersApi.createOrder({
        customerName: name,
        customerPhone: activeDraft.customerPhone.trim() || '0812-0000-0000',
        customerOrigin: 'Kota Yogyakarta',
        pickupDate: activeDraft.pickupDate,
        returnDate: activeDraft.returnDate,
        paymentMethod: 'Tunai',
        items: activeDraft.items.map((item) => {
          const matched = resolveEquipment(item);
          return {
            equipmentId: matched?.id || detailedStocks[0]?.id || '',
            qty: item.qty,
            variant: item.variant,
          };
        }),
        notes:
          activeDraft.notes ||
          (sheetTab === 'ai-extract'
            ? 'Hasil ekstraksi WA AI via Mobile.'
            : 'Booking walk-in via Mobile.'),
        source: sheetTab === 'ai-extract' ? 'whatsapp-ai' : 'walk-in',
      });

      onSaveBookingOrder(newOrder);
      if (sheetTab === 'manual-walkin') {
        setWalkInDraft({
          customerName: '',
          customerPhone: '',
          pickupDate: '2026-11-12',
          returnDate: '2026-11-14',
          guaranteeType: 'KTP',
          items: [],
          notes: '',
        });
      }
      onClose();
    } catch (error) {
      onShowToast?.(
        'error',
        error instanceof Error ? error.message : 'Gagal menyimpan booking.'
      );
    }
  };

  const handleConfirmWalkIn = async () => {
    if (sheetTab === 'manual-walkin' && !walkInDraft.customerName.trim()) {
      onShowToast?.('error', 'Masukkan nama pelanggan walk-in terlebih dahulu.');
      return;
    }
    if (activeDraft.items.length === 0) {
      onShowToast?.('error', 'Pilih minimal 1 item alat rental.');
      return;
    }

    const ok = await onConfirmDirectWalkIn({
      customerName: activeDraft.customerName.trim() || 'Pelanggan Walk-in',
      customerPhone: activeDraft.customerPhone.trim() || '0812-0000-0000',
      pickupDate: activeDraft.pickupDate,
      returnDate: activeDraft.returnDate,
      guaranteeType: activeDraft.guaranteeType,
      items: buildOrderItems(activeDraft),
      totalAmount: costs.total,
      notes: activeDraft.notes || 'Transaksi walk-in langsung via HP.',
    });

    if (ok) {
      if (sheetTab === 'manual-walkin') {
        setWalkInDraft({
          customerName: '',
          customerPhone: '',
          pickupDate: '2026-11-12',
          returnDate: '2026-11-14',
          guaranteeType: 'KTP',
          items: [],
          notes: '',
        });
      }
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tambah Pesanan Mobile"
      className="fixed inset-0 z-50 md:hidden flex items-end justify-center bg-[#163827]/35 backdrop-blur-md"
    >
      <div className="w-full max-h-[88vh] glass-modal rounded-t-[26px] flex flex-col overflow-hidden">
        {/* Header Hijau Hutan + Drag Handle + Apple Segmented Control */}
        <div className="glass-hero text-white shrink-0 pb-3 rounded-t-[26px] border-x-0 border-t-0">
          <div className="pt-2.5 pb-1 flex justify-center">
            <span className="w-10 h-1 rounded-full bg-white/35" />
          </div>

          <div className="px-4 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <MessageSquarePlus className="w-[18px] h-[18px] text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-white leading-tight truncate">
                  Tambah Pesanan
                </h2>
                <p className="text-[12px] text-white/80 leading-tight truncate">
                  Ekstraksi WA AI &amp; Kasir Walk-in
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetTab}
                aria-label="Reset draf tab aktif"
                className="min-w-[40px] min-h-[40px] rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup Tambah Pesanan"
                className="min-w-[40px] min-h-[40px] rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* 2-Tab Apple Segmented Control */}
          <div className="px-4 pt-1">
            <div
              role="tablist"
              aria-label="Metode Tambah Pesanan"
              className="grid grid-cols-2 p-1 rounded-full bg-white/15"
            >
              <button
                type="button"
                role="tab"
                aria-selected={sheetTab === 'ai-extract'}
                onClick={() => {
                  setSheetTab('ai-extract');
                  setIsPickerOpen(false);
                }}
                className={`min-h-[36px] px-3 rounded-full text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  sheetTab === 'ai-extract'
                    ? 'bg-white text-[#185c47] font-semibold'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                <span>Ekstraksi WA AI</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={sheetTab === 'manual-walkin'}
                onClick={() => setSheetTab('manual-walkin')}
                className={`min-h-[36px] px-3 rounded-full text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  sheetTab === 'manual-walkin'
                    ? 'bg-white text-[#185c47] font-semibold'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span>Kasir Walk-in</span>
                {walkInDraft.items.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums leading-none ${
                      sheetTab === 'manual-walkin'
                        ? 'bg-[#e9f2ed] text-[#185c47]'
                        : 'bg-white text-[#185c47]'
                    }`}
                  >
                    {walkInDraft.items.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* =============================================================== */}
        {/* TAB 1: EKSTRAKSI WA AI                                          */}
        {/* =============================================================== */}
        {sheetTab === 'ai-extract' && (
          <>
            <div className="flex-1 sabana-glass-bg overflow-y-auto p-4 space-y-3.5">
              {!hasExtracted && (
                <div className="glass-card rounded-[16px] p-4 text-[13px] text-[#27272a] leading-[1.45]">
                  Tempel pesan WhatsApp pelanggan di bawah atau ketuk salah satu contoh chat cepat
                  untuk mengekstrak draf pesanan secara otomatis.
                </div>
              )}

              {hasExtracted && (
                <div className="space-y-3">
                  {rawChatInput.trim() && (
                    <div className="ml-auto max-w-[92%] glass-emerald-tint text-[#185c47] rounded-[16px] px-3.5 py-2.5 text-[12px] leading-[1.45] whitespace-pre-line">
                      {rawChatInput.trim().length > 140
                        ? `${rawChatInput.trim().slice(0, 140)}...`
                        : rawChatInput.trim()}
                    </div>
                  )}

                  <div
                    ref={extractedCardRef}
                    className="glass-card rounded-[18px] p-4 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2.5 border-b border-[#185c47]/10">
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#185c47]">
                        <CheckCircle2 className="w-4 h-4 text-[#3d8967]" />
                        <span>Hasil Ekstraksi Pesanan</span>
                      </div>
                      <span className="text-[12px] font-medium text-[#8a9099] tabular-nums">
                        {rentalDays} Hari
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                          Nama Pelanggan
                        </label>
                        <input
                          type="text"
                          aria-label="Nama Pelanggan WA Mobile"
                          value={aiDraft.customerName}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, customerName: e.target.value })
                          }
                          className="w-full px-2.5 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[12px] font-medium text-[#27272a]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                          No. WhatsApp
                        </label>
                        <input
                          type="text"
                          aria-label="Nomor WA Mobile"
                          value={aiDraft.customerPhone}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, customerPhone: e.target.value })
                          }
                          className="w-full px-2.5 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                          Tanggal Ambil
                        </label>
                        <input
                          type="date"
                          aria-label="Tanggal Ambil WA Mobile"
                          value={aiDraft.pickupDate}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, pickupDate: e.target.value })
                          }
                          className="w-full px-2 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[11px] text-[#27272a] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                          Tanggal Kembali
                        </label>
                        <input
                          type="date"
                          aria-label="Tanggal Kembali WA Mobile"
                          value={aiDraft.returnDate}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, returnDate: e.target.value })
                          }
                          className="w-full px-2 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[11px] text-[#27272a] tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Item Terdeteksi */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#27272a]">
                          Alat Disewa ({aiDraft.items.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPickerOpen((prev) => !prev)}
                          className="px-3 py-1 rounded-full glass-emerald-tint text-[#185c47] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isPickerOpen ? 'Tutup' : 'Tambah Alat'}</span>
                        </button>
                      </div>

                      {isPickerOpen && (
                        <div className="p-2.5 rounded-[14px] border border-[#cde0d6] bg-white/55 backdrop-blur-md space-y-2 max-h-44 overflow-y-auto">
                          {detailedStocks.map((stock) => {
                            const activeVar =
                              stock.variants && stock.variants.length > 0
                                ? selectedVariants[stock.id] || stock.variants[0]
                                : undefined;
                            return (
                              <div
                                key={stock.id}
                                className="p-2.5 rounded-[12px] glass-card space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[12px] font-semibold text-[#27272a] truncate">
                                      {stock.name}
                                    </div>
                                    <div className="text-[11px] text-[#8a9099] tabular-nums">
                                      {formatRupiah(stock.rentalPricePerDay)}/hr &middot; Ready{' '}
                                      {stock.stockReady}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={stock.stockReady === 0}
                                    onClick={() => handleAddEquipment(stock, activeVar)}
                                    className="px-3 py-1.5 rounded-full bg-[#185c47] disabled:bg-[#e9ebed] text-white text-[11px] font-medium shrink-0 cursor-pointer"
                                  >
                                    + Pilih
                                  </button>
                                </div>
                                {stock.variants && stock.variants.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {stock.variants.map((v) => (
                                      <button
                                        key={v}
                                        type="button"
                                        onClick={() =>
                                          setSelectedVariants((prev) => ({
                                            ...prev,
                                            [stock.id]: v,
                                          }))
                                        }
                                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border cursor-pointer ${
                                          activeVar === v
                                            ? 'bg-[#e9f2ed] text-[#185c47] border-[#185c47]'
                                            : 'bg-[#f8fafc] text-[#525866] border-[#e9ebed]'
                                        }`}
                                      >
                                        {v}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {aiDraft.items.length === 0 ? (
                        <div className="p-3 rounded-[12px] border border-dashed border-[#e9ebed] text-[12px] text-[#8a9099] text-center">
                          Belum ada item alat terdeteksi.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#e9ebed] border border-[#e9ebed] rounded-[12px] bg-[#f8fafc]">
                          {aiDraft.items.map((it) => (
                            <div
                              key={it.id}
                              className="px-3 py-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-[12px] font-semibold text-[#27272a] truncate">
                                  {it.name}
                                </div>
                                <div className="text-[11px] text-[#8a9099] tabular-nums">
                                  {formatRupiah(it.pricePerDay)}/hari
                                  {it.variant ? ` · ${it.variant}` : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Kurangi ${it.name}`}
                                  onClick={() => handleUpdateQty(it.id, -1)}
                                  className="w-7 h-7 rounded-full bg-white border border-[#e9ebed] flex items-center justify-center text-[#525866] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-5 text-center text-[12px] font-semibold text-[#27272a] tabular-nums">
                                  {it.qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Tambah ${it.name}`}
                                  onClick={() => handleUpdateQty(it.id, 1)}
                                  className="w-7 h-7 rounded-full bg-white border border-[#e9ebed] flex items-center justify-center text-[#525866] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Hapus ${it.name}`}
                                  onClick={() => handleRemoveItem(it.id)}
                                  className="p-1.5 text-[#8a9099] hover:text-[#b44646] cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="px-3.5 py-2.5 rounded-[12px] glass-emerald-tint flex items-center justify-between">
                      <span className="text-[12px] font-semibold text-[#185c47]">
                        Total ({rentalDays} Hari)
                      </span>
                      <span className="text-[15px] font-semibold text-[#185c47] tabular-nums">
                        {formatRupiah(costs.total)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveBooking}
                        className="min-h-[44px] px-4 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 text-[13px] font-medium flex items-center justify-center gap-1 shadow-[0_8px_18px_rgba(24,92,71,0.22)] cursor-pointer"
                      >
                        <span>Simpan Booking</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmWalkIn}
                        className="min-h-[44px] px-4 rounded-full glass-card text-[#185c47] border-[#185c47]/35 text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-[#185c47]" />
                        <span>Langsung Diambil</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Input Chat WA */}
            <div className="glass-chrome border-t border-white/75 p-3.5 space-y-2.5 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {sampleChats.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRawChatInput(sample.text);
                      onShowToast?.('success', `Contoh "${sample.label}" dimuat.`);
                    }}
                    className="px-3 py-1.5 rounded-full glass-card hover:bg-[#e9f2ed]/80 text-[11px] font-medium text-[#525866] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2 glass-input focus-within:border-[#185c47] focus-within:bg-white/95 rounded-[20px] px-3 py-1.5 transition-colors">
                <textarea
                  rows={2}
                  aria-label="Tempel percakapan WhatsApp mobile"
                  value={rawChatInput}
                  onChange={(e) => setRawChatInput(e.target.value)}
                  placeholder="Tempel chat WhatsApp pelanggan..."
                  className="flex-1 bg-transparent text-[13px] text-[#27272a] placeholder-[#8a9099] resize-none focus:outline-none leading-[1.4] py-1"
                />
                <button
                  type="button"
                  disabled={isAiProcessing}
                  onClick={handleRunExtract}
                  aria-label="Ekstrak chat WhatsApp mobile"
                  className="w-10 h-10 rounded-full bg-[#185c47] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  {isAiProcessing ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <SendHorizontal className="w-4 h-4 text-white" />
                  )}
                </button>
              </div>
            </div>
          </>
        )}

        {/* =============================================================== */}
        {/* TAB 2: KASIR WALK-IN                                            */}
        {/* =============================================================== */}
        {sheetTab === 'manual-walkin' && (
          <>
            <div className="flex-1 sabana-glass-bg overflow-y-auto p-4 space-y-3.5">
              <div className="glass-card rounded-[18px] p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#185c47]/10">
                  <span className="text-[13px] font-semibold text-[#27272a] flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#185c47]" />
                    <span>Data Pelanggan Walk-in</span>
                  </span>
                  <span className="text-[11px] text-[#8a9099]">Wajib diisi</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                      Nama Pelanggan <span className="text-[#b44646]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Nama Pelanggan Walk-in Mobile"
                      value={walkInDraft.customerName}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerName: e.target.value })
                      }
                      placeholder="Nama lengkap..."
                      className="w-full px-2.5 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                      No. WhatsApp / HP <span className="text-[#b44646]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Nomor HP Walk-in Mobile"
                      value={walkInDraft.customerPhone}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerPhone: e.target.value })
                      }
                      placeholder="0812-xxxx-xxxx"
                      className="w-full px-2.5 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[12px] text-[#27272a] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                      Tanggal Ambil
                    </label>
                    <input
                      type="date"
                      aria-label="Tanggal Ambil Walk-in Mobile"
                      value={walkInDraft.pickupDate}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, pickupDate: e.target.value })
                      }
                      className="w-full px-2 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[11px] text-[#27272a] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                      Tanggal Kembali
                    </label>
                    <input
                      type="date"
                      aria-label="Tanggal Kembali Walk-in Mobile"
                      value={walkInDraft.returnDate}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, returnDate: e.target.value })
                      }
                      className="w-full px-2 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[11px] text-[#27272a] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                      Jaminan Fisik
                    </label>
                    <select
                      aria-label="Jaminan Fisik Walk-in Mobile"
                      value={walkInDraft.guaranteeType}
                      onChange={(e) =>
                        setWalkInDraft({
                          ...walkInDraft,
                          guaranteeType: e.target.value as BookingDraft['guaranteeType'],
                        })
                      }
                      className="w-full px-2 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[11px] text-[#27272a]"
                    >
                      <option value="KTP">KTP Asli</option>
                      <option value="SIM">SIM A / C</option>
                      <option value="KTM">KTM</option>
                      <option value="Paspor">Paspor</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                      Catatan Kasir
                    </label>
                    <input
                      type="text"
                      aria-label="Catatan Kasir Walk-in Mobile"
                      value={walkInDraft.notes || ''}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, notes: e.target.value })
                      }
                      placeholder="Opsional..."
                      className="w-full px-2.5 py-2 rounded-[10px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#185c47] text-[11px] text-[#27272a]"
                    />
                  </div>
                </div>
              </div>

              {/* Daftar & Pemilih Alat Inline */}
              <div className="glass-card rounded-[18px] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#27272a] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#185c47]" />
                    <span>Peralatan Sewa ({walkInDraft.items.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen((prev) => !prev)}
                    className="min-h-[36px] px-3.5 py-1 rounded-full glass-emerald-tint text-[#185c47] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Pilih Alat</span>
                    {isPickerOpen ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                {isPickerOpen && (
                  <div className="p-2.5 rounded-[14px] bg-white/55 backdrop-blur-md border border-[#cde0d6] space-y-2">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-full glass-input">
                      <Search className="w-3.5 h-3.5 text-[#8a9099] shrink-0" />
                      <input
                        type="text"
                        aria-label="Cari alat gudang mobile"
                        value={pickerQuery}
                        onChange={(e) => setPickerQuery(e.target.value)}
                        placeholder="Cari tenda, carrier, headlamp..."
                        className="w-full bg-transparent text-[12px] text-[#27272a] placeholder-[#8a9099] focus:outline-none"
                      />
                    </div>

                    <div className="max-h-48 overflow-y-auto space-y-1.5">
                      {filteredPickerStocks.map((stock) => {
                        const activeVar =
                          stock.variants && stock.variants.length > 0
                            ? selectedVariants[stock.id] || stock.variants[0]
                            : undefined;
                        return (
                          <div
                            key={stock.id}
                            className="p-2.5 rounded-[12px] glass-card space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[12px] font-semibold text-[#27272a] truncate">
                                  {stock.name}
                                </div>
                                <div className="text-[11px] text-[#8a9099] tabular-nums">
                                  {formatRupiah(stock.rentalPricePerDay)}/hari &middot; Ready:{' '}
                                  <strong
                                    className={
                                      stock.stockReady > 0 ? 'text-[#185c47]' : 'text-[#b44646]'
                                    }
                                  >
                                    {stock.stockReady} unit
                                  </strong>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={stock.stockReady === 0}
                                onClick={() => handleAddEquipment(stock, activeVar)}
                                className="px-3 py-1.5 rounded-full bg-[#185c47] disabled:bg-[#e9ebed] text-white text-[11px] font-medium shrink-0 cursor-pointer"
                              >
                                {stock.stockReady > 0 ? '+ Pilih' : 'Habis'}
                              </button>
                            </div>
                            {stock.variants && stock.variants.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {stock.variants.map((v) => (
                                  <button
                                    key={v}
                                    type="button"
                                    onClick={() =>
                                      setSelectedVariants((prev) => ({
                                        ...prev,
                                        [stock.id]: v,
                                      }))
                                    }
                                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium border cursor-pointer ${
                                      activeVar === v
                                        ? 'bg-[#e9f2ed] text-[#185c47] border-[#185c47]'
                                        : 'bg-[#f8fafc] text-[#525866] border-[#e9ebed]'
                                    }`}
                                  >
                                    {v}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {walkInDraft.items.length === 0 ? (
                  <div className="p-4 rounded-[12px] border border-dashed border-[#e9ebed] bg-[#f8fafc] text-center text-[12px] text-[#8a9099]">
                    Belum ada peralatan dipilih. Ketuk <strong>&ldquo;+ Pilih Alat&rdquo;</strong> di atas.
                  </div>
                ) : (
                  <div className="divide-y divide-[#e9ebed] border border-[#e9ebed] rounded-[12px] bg-[#f8fafc]">
                    {walkInDraft.items.map((it) => (
                      <div
                        key={it.id}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold text-[#27272a] truncate">
                            {it.name}
                          </div>
                          <div className="text-[11px] text-[#8a9099] tabular-nums">
                            {formatRupiah(it.pricePerDay)}/hari
                            {it.variant ? ` · ${it.variant}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Kurangi ${it.name}`}
                            onClick={() => handleUpdateQty(it.id, -1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#e9ebed] flex items-center justify-center text-[#525866] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-[12px] font-semibold text-[#27272a] tabular-nums">
                            {it.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tambah ${it.name}`}
                            onClick={() => handleUpdateQty(it.id, 1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#e9ebed] flex items-center justify-center text-[#525866] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${it.name}`}
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1.5 text-[#8a9099] hover:text-[#b44646] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Walk-in */}
            <div className="glass-chrome border-t border-white/75 p-3.5 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#525866] font-medium tabular-nums">
                  Total Sewa ({rentalDays} Hari)
                </span>
                <span className="font-display text-[17px] font-semibold text-[#185c47] tabular-nums">
                  {formatRupiah(costs.total)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleConfirmWalkIn}
                  className="min-h-[44px] px-4 rounded-full bg-[#185c47]/92 hover:bg-[#134938] text-white border border-white/20 text-[13px] font-medium flex items-center justify-center gap-1.5 shadow-[0_8px_18px_rgba(24,92,71,0.22)] cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-white" />
                  <span>Konfirmasi Walk-in</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveBooking}
                  className="min-h-[44px] px-4 rounded-full glass-card text-[#185c47] border-[#185c47]/35 text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Simpan Booking</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#185c47]" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
