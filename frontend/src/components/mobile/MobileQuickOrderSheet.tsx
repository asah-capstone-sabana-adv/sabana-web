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
import type { DetailedStockItem, OrderRecord } from '../../utils/systemDiagramLogic';
import {
  calculateRentalDays,
  calculateRentalCosts,
  getDefaultRentalDates,
  type BookingDraft,
  type RentItem,
} from '../../utils/dashboardLogic';
import {
  createEmptyBookingDraft,
  resolveChatItemStock,
  toCreateOrderPayload,
  validateOrderDraft,
  type ValidatedBookingDraft,
} from '../../utils/orderValidation';
import { formatRupiah } from '../../utils/rentalAuth';
import { ordersApi } from '../../api/orders';
import { chatApi } from '../../api/chat';

export interface MobileSampleChatOption {
  label: string;
  text: string;
}

interface MobileQuickOrderSheetProps {
  isOpen: boolean;
  initialTab?: 'ai-extract' | 'manual-walkin';
  onClose: () => void;
  detailedStocks: DetailedStockItem[];
  sampleChats: MobileSampleChatOption[];
  onSaveBookingOrder: (order: OrderRecord) => void;
  onConfirmDirectWalkIn: (
    draft: ValidatedBookingDraft,
    tab: 'ai-extract' | 'manual-walkin'
  ) => boolean | Promise<boolean>;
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
  const [isExpanded, setIsExpanded] = useState(true);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});

  const [aiDraft, setAiDraft] = useState<BookingDraft>(() =>
    createEmptyBookingDraft()
  );

  const [walkInDraft, setWalkInDraft] = useState<BookingDraft>(() =>
    createEmptyBookingDraft()
  );

  const extractedCardRef = useRef<HTMLDivElement>(null);
  const touchStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (isOpen) {
      setSheetTab(initialTab);
      setIsExpanded(true);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && sheetTab === 'ai-extract' && hasExtracted) {
      setIsExpanded(true);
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

  const handleRunExtract = async () => {
    if (!rawChatInput.trim()) {
      onShowToast?.('error', 'Tempel percakapan WhatsApp pelanggan terlebih dahulu.');
      return;
    }
    setIsAiProcessing(true);
    try {
      const parsed = await chatApi.extractChat(rawChatInput);
      const defaultDates = getDefaultRentalDates();
      const syncedItems: RentItem[] = parsed.items.map((item, index) => {
        const matched = resolveChatItemStock(item, detailedStocks);

        return {
          id: `ai-mob-${Date.now()}-${index}`,
          equipmentId: matched?.id,
          variant: item.size,
          name: matched?.name || item.matchedName || item.rawName,
          qty: Math.max(1, item.qty),
          pricePerDay: matched?.rentalPricePerDay || 0,
          availableStock: matched?.stockReady || 0,
          warning: matched
            ? item.needsReview ||
              parsed.confidence === 'low' ||
              (item.confidence !== undefined && item.confidence < 0.5)
              ? `Perlu dicek: ${item.rawName}`
              : undefined
            : `Belum cocok dengan stok: ${item.rawName}. Pilih ulang atau hapus item ini.`,
        };
      });

      setAiDraft({
        customerName: parsed.customerName || '',
        customerPhone: parsed.customerPhone || '',
        customerOrigin: parsed.customerOrigin || '',
        pickupDate: parsed.pickupDate || defaultDates.pickupDate,
        returnDate: parsed.returnDate || defaultDates.returnDate,
        paymentMethod: undefined,
        guaranteeType: undefined,
        items: syncedItems,
        notes: parsed.notes || '',
      });
      setHasExtracted(true);
      onShowToast?.('success', 'Chat WA berhasil diekstrak. Periksa draf sebelum disimpan');
    } catch (error) {
      onShowToast?.(
        'error',
        error instanceof Error ? error.message : 'Gagal mengekstrak chat WhatsApp.'
      );
    } finally {
      setIsAiProcessing(false);
    }
  };

  const showValidationErrors = (errors: string[]) => {
    onShowToast?.('error', errors[0] || 'Draf pesanan belum lengkap.');
  };

  const handleResetTab = () => {
    if (sheetTab === 'ai-extract') {
      setRawChatInput('');
      setHasExtracted(false);
      setAiDraft(createEmptyBookingDraft());
      onShowToast?.('success', 'Draf Ekstraksi WA AI dikosongkan.');
    } else {
      setWalkInDraft(createEmptyBookingDraft());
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

  const handleSaveBooking = async () => {
    const validation = validateOrderDraft(activeDraft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return;
    }

    try {
      const newOrder = await ordersApi.createOrder(
        toCreateOrderPayload(validation.data, {
          source: sheetTab === 'ai-extract' ? 'chat-ai' : 'offline-walkin',
          fallbackNotes:
            sheetTab === 'ai-extract'
              ? 'Hasil ekstraksi WA AI via Mobile.'
              : 'Booking walk-in via Mobile.',
        })
      );

      onSaveBookingOrder(newOrder);
      if (sheetTab === 'manual-walkin') {
        setWalkInDraft(createEmptyBookingDraft());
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
    const validation = validateOrderDraft(activeDraft, detailedStocks);
    if (!validation.valid || !validation.data) {
      showValidationErrors(validation.errors);
      return;
    }

    const ok = await onConfirmDirectWalkIn(validation.data, sheetTab);
    if (ok) {
      if (sheetTab === 'manual-walkin') {
        setWalkInDraft(createEmptyBookingDraft());
      }
      onClose();
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartYRef.current = e.touches[0]?.clientY ?? null;
  };

  const handleHeaderTouchMove = (e: React.TouchEvent) => {
    if (touchStartYRef.current === null) return;
    const currentY = e.touches[0]?.clientY;
    if (typeof currentY !== 'number') return;

    const deltaY = currentY - touchStartYRef.current;
    if (deltaY < -28 && !isExpanded) {
      setIsExpanded(true);
      touchStartYRef.current = null;
    } else if (deltaY > 36 && isExpanded) {
      setIsExpanded(false);
      touchStartYRef.current = null;
    } else if (deltaY > 90 && !isExpanded) {
      touchStartYRef.current = null;
      onClose();
    }
  };

  const handleBodyTouchMove = (e: React.TouchEvent) => {
    if (isExpanded || touchStartYRef.current === null) return;
    const currentY = e.touches[0]?.clientY;
    if (typeof currentY !== 'number') return;

    if (touchStartYRef.current - currentY > 24) {
      setIsExpanded(true);
      touchStartYRef.current = null;
    }
  };

  const handleSheetBodyScroll = (e: React.UIEvent<HTMLDivElement>) => {
    if (!isExpanded && e.currentTarget.scrollTop > 4) {
      setIsExpanded(true);
    }
  };

  const handleSheetBodyWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isExpanded && e.deltaY > 0) {
      setIsExpanded(true);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tambah Pesanan Mobile"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-x-0 top-[56px] bottom-0 z-40 md:hidden flex items-end justify-center bg-black/35"
    >
      <div
        className={`w-full glass-modal flex flex-col overflow-hidden transition-[height,max-height,border-radius] duration-200 ease-out ${
          isExpanded
            ? 'h-full max-h-full rounded-t-[16px]'
            : 'max-h-[82%] rounded-t-[24px]'
        }`}
      >
        {/* Header Hijau Hutan + Drag Handle + Apple Segmented Control */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleHeaderTouchMove}
          className={`bg-[#143d33] text-white shrink-0 pb-3 border-x-0 border-t-0 transition-[border-radius] duration-200 ${
            isExpanded ? 'rounded-t-[16px]' : 'rounded-t-[24px]'
          }`}
        >
          <div className="pt-2 pb-1 flex justify-center">
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              aria-label={
                isExpanded
                  ? 'Kecilkan panel tambah pesanan'
                  : 'Perluas panel penuh di bawah logo Sabana'
              }
              className="px-6 py-1.5 flex items-center justify-center cursor-pointer"
            >
              <span className="w-10 h-1 rounded-full bg-white/40" />
            </button>
          </div>

          <div className="px-4 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-[8px] bg-white/15 flex items-center justify-center shrink-0">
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

          {/* 2-Tab Segmented Control */}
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
                    ? 'bg-white text-[#143d33] font-semibold'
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
                    ? 'bg-white text-[#143d33] font-semibold'
                    : 'text-white/85 hover:text-white'
                }`}
              >
                <PenLine className="w-3.5 h-3.5 shrink-0" />
                <span>Kasir Walk-in</span>
                {walkInDraft.items.length > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums leading-none ${
                      sheetTab === 'manual-walkin'
                        ? 'bg-[#e9f2ed] text-[#143d33]'
                        : 'bg-white text-[#143d33]'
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
            <div
              onScroll={handleSheetBodyScroll}
              onWheel={handleSheetBodyWheel}
              onTouchStart={handleTouchStart}
              onTouchMove={handleBodyTouchMove}
              className="flex-1 bg-[#faf9f6] overflow-y-auto p-4 space-y-3.5"
            >
              {!hasExtracted && (
                <div className="glass-card rounded-[18px] p-4 text-[13px] text-[#171717] leading-[1.45]">
                  Tempel pesan WhatsApp pelanggan di bawah atau ketuk salah satu contoh chat cepat
                  untuk mengekstrak draf pesanan secara otomatis.
                </div>
              )}

              {hasExtracted && (
                <div className="space-y-3">
                  {rawChatInput.trim() && (
                    <div className="ml-auto max-w-[92%] glass-emerald-tint text-[#143d33] rounded-[16px] px-3.5 py-2.5 text-[12px] leading-[1.45] whitespace-pre-line">
                      {rawChatInput.trim().length > 140
                        ? `${rawChatInput.trim().slice(0, 140)}...`
                        : rawChatInput.trim()}
                    </div>
                  )}

                  <div
                    ref={extractedCardRef}
                    className="glass-card rounded-[20px] p-4 space-y-3.5"
                  >
                    <div className="flex items-center justify-between pb-2.5 border-b border-[#143d33]/10">
                      <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#143d33]">
                        <CheckCircle2 className="w-4 h-4 text-[#2d7a58]" />
                        <span>Hasil Ekstraksi Pesanan</span>
                      </div>
                      <span className="text-[12px] font-medium text-[#78756e] tabular-nums">
                        {rentalDays} Hari
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div>
                        <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                          Nama Pelanggan
                        </label>
                        <input
                          type="text"
                          aria-label="Nama Pelanggan WA Mobile"
                          value={aiDraft.customerName}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, customerName: e.target.value })
                          }
                          className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[12px] font-medium text-[#171717]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                          No. WhatsApp
                        </label>
                        <input
                          type="text"
                          aria-label="Nomor WA Mobile"
                          value={aiDraft.customerPhone}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, customerPhone: e.target.value })
                          }
                          className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                          Tanggal Ambil
                        </label>
                        <input
                          type="date"
                          aria-label="Tanggal Ambil WA Mobile"
                          value={aiDraft.pickupDate}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, pickupDate: e.target.value })
                          }
                          className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                          Tanggal Kembali
                        </label>
                        <input
                          type="date"
                          aria-label="Tanggal Kembali WA Mobile"
                          value={aiDraft.returnDate}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, returnDate: e.target.value })
                          }
                          className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                          Asal Kota <span className="text-[#b91c1c]">*</span>
                        </label>
                        <input
                          type="text"
                          aria-label="Asal Kota WA Mobile"
                          value={aiDraft.customerOrigin || ''}
                          onChange={(e) =>
                            setAiDraft({ ...aiDraft, customerOrigin: e.target.value })
                          }
                          placeholder="Contoh: Sleman"
                          className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                          Pembayaran <span className="text-[#b91c1c]">*</span>
                        </label>
                        <select
                          aria-label="Metode Pembayaran WA Mobile"
                          value={aiDraft.paymentMethod || ''}
                          onChange={(e) =>
                            setAiDraft({
                              ...aiDraft,
                              paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                            })
                          }
                          className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                        >
                          <option value="">Pilih...</option>
                          <option value="Tunai">Tunai</option>
                          <option value="Transfer">Transfer</option>
                          <option value="QRIS">QRIS</option>
                        </select>
                      </div>
                    </div>

                    {/* Item Terdeteksi */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#171717]">
                          Alat Disewa ({aiDraft.items.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPickerOpen((prev) => !prev)}
                          className="px-3 py-1 rounded-[6px] glass-emerald-tint text-[#143d33] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{isPickerOpen ? 'Tutup' : 'Tambah Alat'}</span>
                        </button>
                      </div>

                      {isPickerOpen && (
                        <div className="p-2.5 rounded-[14px] border border-[#cde0d6] bg-white/55 space-y-2 max-h-44 overflow-y-auto">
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
                                    <div className="text-[12px] font-semibold text-[#171717] truncate">
                                      {stock.name}
                                    </div>
                                    <div className="text-[11px] text-[#78756e] tabular-nums">
                                      {formatRupiah(stock.rentalPricePerDay)}/hr &middot; Ready{' '}
                                      {stock.stockReady}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={stock.stockReady === 0}
                                    onClick={() => handleAddEquipment(stock, activeVar)}
                                    className="px-3 py-1.5 rounded-full bg-[#143d33] disabled:bg-[#ece9e2] text-white text-[11px] font-medium shrink-0 cursor-pointer"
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
                                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer ${
                                          activeVar === v
                                            ? 'bg-[#e9f2ed] text-[#143d33] border-[#143d33]'
                                            : 'bg-[#f8fafc] text-[#525252] border-[#ece9e2]'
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
                        <div className="p-3 rounded-[12px] border border-dashed border-[#ece9e2] text-[12px] text-[#78756e] text-center">
                          Belum ada item alat terdeteksi.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#ece9e2] border border-[#ece9e2] rounded-[12px] bg-[#f8fafc]">
                          {aiDraft.items.map((it) => (
                            <div
                              key={it.id}
                              className="px-3 py-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-[12px] font-semibold text-[#171717] truncate">
                                  {it.name}
                                </div>
                                <div className="text-[11px] text-[#78756e] tabular-nums">
                                  {formatRupiah(it.pricePerDay)}/hari
                                  {it.variant ? ` · ${it.variant}` : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  aria-label={`Kurangi ${it.name}`}
                                  onClick={() => handleUpdateQty(it.id, -1)}
                                  className="w-7 h-7 rounded-full bg-white border border-[#ece9e2] flex items-center justify-center text-[#525252] cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-5 text-center text-[12px] font-semibold text-[#171717] tabular-nums">
                                  {it.qty}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Tambah ${it.name}`}
                                  onClick={() => handleUpdateQty(it.id, 1)}
                                  className="w-7 h-7 rounded-full bg-white border border-[#ece9e2] flex items-center justify-center text-[#525252] cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Hapus ${it.name}`}
                                  onClick={() => handleRemoveItem(it.id)}
                                  className="p-1.5 text-[#78756e] hover:text-[#b91c1c] cursor-pointer"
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
                      <span className="text-[12px] font-semibold text-[#143d33]">
                        Total ({rentalDays} Hari)
                      </span>
                      <span className="text-[15px] font-semibold text-[#143d33] tabular-nums">
                        {formatRupiah(costs.total)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleSaveBooking}
                        className="min-h-[44px] px-4 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Simpan Booking</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmWalkIn}
                        className="min-h-[44px] px-4 rounded-[8px] glass-card text-[#143d33] border-[#143d33]/35 text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-[#143d33]" />
                        <span>Langsung Diambil</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Input Chat WA */}
            <div className="bg-white border-t border-[#ece9e2] p-3.5 space-y-2.5 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                {sampleChats.map((sample, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setRawChatInput(sample.text);
                      onShowToast?.('success', `Contoh "${sample.label}" dimuat.`);
                    }}
                    className="px-3 py-1.5 rounded-[8px] glass-card hover:bg-[#e9f2ed]/80 text-[11px] font-medium text-[#525252] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>

              <div className="flex items-end gap-2 glass-input focus-within:border-[#143d33] focus-within:bg-white/95 rounded-[10px] px-3 py-1.5 transition-colors">
                <textarea
                  rows={2}
                  aria-label="Tempel percakapan WhatsApp mobile"
                  value={rawChatInput}
                  onChange={(e) => setRawChatInput(e.target.value)}
                  placeholder="Tempel chat WhatsApp pelanggan..."
                  className="flex-1 bg-transparent text-[13px] text-[#171717] placeholder-[#78756e] resize-none focus:outline-none leading-[1.4] py-1"
                />
                <button
                  type="button"
                  disabled={isAiProcessing}
                  onClick={handleRunExtract}
                  aria-label="Ekstrak chat WhatsApp mobile"
                  className="w-10 h-10 rounded-full bg-[#143d33] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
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
            <div
              onScroll={handleSheetBodyScroll}
              onWheel={handleSheetBodyWheel}
              onTouchStart={handleTouchStart}
              onTouchMove={handleBodyTouchMove}
              className="flex-1 bg-[#faf9f6] overflow-y-auto p-4 space-y-3.5"
            >
              <div className="glass-card rounded-[20px] p-4 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#143d33]/10">
                  <span className="text-[13px] font-semibold text-[#171717] flex items-center gap-1.5">
                    <User className="w-4 h-4 text-[#143d33]" />
                    <span>Data Pelanggan Walk-in</span>
                  </span>
                  <span className="text-[11px] text-[#78756e]">Wajib diisi</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      Nama Pelanggan <span className="text-[#b91c1c]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Nama Pelanggan Walk-in Mobile"
                      value={walkInDraft.customerName}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerName: e.target.value })
                      }
                      placeholder="Nama lengkap..."
                      className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      No. WhatsApp / HP <span className="text-[#b91c1c]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Nomor HP Walk-in Mobile"
                      value={walkInDraft.customerPhone}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerPhone: e.target.value })
                      }
                      placeholder="0812-xxxx-xxxx"
                      className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      Tanggal Ambil
                    </label>
                    <input
                      type="date"
                      aria-label="Tanggal Ambil Walk-in Mobile"
                      value={walkInDraft.pickupDate}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, pickupDate: e.target.value })
                      }
                      className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      Tanggal Kembali
                    </label>
                    <input
                      type="date"
                      aria-label="Tanggal Kembali Walk-in Mobile"
                      value={walkInDraft.returnDate}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, returnDate: e.target.value })
                      }
                      className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      Asal Kota <span className="text-[#b91c1c]">*</span>
                    </label>
                    <input
                      type="text"
                      aria-label="Asal Kota Walk-in Mobile"
                      value={walkInDraft.customerOrigin || ''}
                      onChange={(e) =>
                        setWalkInDraft({ ...walkInDraft, customerOrigin: e.target.value })
                      }
                      placeholder="Contoh: Sleman"
                      className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      Pembayaran <span className="text-[#b91c1c]">*</span>
                    </label>
                    <select
                      aria-label="Metode Pembayaran Walk-in Mobile"
                      value={walkInDraft.paymentMethod || ''}
                      onChange={(e) =>
                        setWalkInDraft({
                          ...walkInDraft,
                          paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                        })
                      }
                      className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                    >
                      <option value="">Pilih...</option>
                      <option value="Tunai">Tunai</option>
                      <option value="Transfer">Transfer</option>
                      <option value="QRIS">QRIS</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
                      Jaminan Fisik (opsional)
                    </label>
                    <select
                      aria-label="Jaminan Fisik Walk-in Mobile"
                      value={walkInDraft.guaranteeType || ''}
                      onChange={(e) =>
                        setWalkInDraft({
                          ...walkInDraft,
                          guaranteeType: (e.target.value || undefined) as BookingDraft['guaranteeType'],
                        })
                      }
                      className="w-full px-2 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                    >
                      <option value="">Pilih saat serah terima...</option>
                      <option value="KTP">KTP Asli</option>
                      <option value="SIM">SIM A / C</option>
                      <option value="KTM">KTM</option>
                      <option value="Kartu Pelajar">Kartu Pelajar</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#525252] mb-1">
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
                      className="w-full px-2.5 py-2 rounded-[10px] bg-[#f3f1ec] border border-transparent focus:bg-white focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                    />
                  </div>
                </div>
              </div>

              {/* Daftar & Pemilih Alat Inline */}
              <div className="glass-card rounded-[20px] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-semibold text-[#171717] flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-[#143d33]" />
                    <span>Peralatan Sewa ({walkInDraft.items.length})</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsPickerOpen((prev) => !prev)}
                    className="min-h-[36px] px-3.5 py-1 rounded-[6px] glass-emerald-tint text-[#143d33] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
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
                  <div className="p-2.5 rounded-[14px] bg-white/55 border border-[#cde0d6] space-y-2">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-full glass-input">
                      <Search className="w-3.5 h-3.5 text-[#78756e] shrink-0" />
                      <input
                        type="text"
                        aria-label="Cari alat gudang mobile"
                        value={pickerQuery}
                        onChange={(e) => setPickerQuery(e.target.value)}
                        placeholder="Cari tenda, carrier, headlamp..."
                        className="w-full bg-transparent text-[12px] text-[#171717] placeholder-[#78756e] focus:outline-none"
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
                                <div className="text-[12px] font-semibold text-[#171717] truncate">
                                  {stock.name}
                                </div>
                                <div className="text-[11px] text-[#78756e] tabular-nums">
                                  {formatRupiah(stock.rentalPricePerDay)}/hari &middot; Ready:{' '}
                                  <strong
                                    className={
                                      stock.stockReady > 0 ? 'text-[#143d33]' : 'text-[#b91c1c]'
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
                                className="px-3 py-1.5 rounded-full bg-[#143d33] disabled:bg-[#ece9e2] text-white text-[11px] font-medium shrink-0 cursor-pointer"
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
                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer ${
                                      activeVar === v
                                        ? 'bg-[#e9f2ed] text-[#143d33] border-[#143d33]'
                                        : 'bg-[#f8fafc] text-[#525252] border-[#ece9e2]'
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
                  <div className="p-4 rounded-[12px] border border-dashed border-[#ece9e2] bg-[#f8fafc] text-center text-[12px] text-[#78756e]">
                    Belum ada peralatan dipilih. Ketuk <strong>&ldquo;+ Pilih Alat&rdquo;</strong> di atas.
                  </div>
                ) : (
                  <div className="divide-y divide-[#ece9e2] border border-[#ece9e2] rounded-[12px] bg-[#f8fafc]">
                    {walkInDraft.items.map((it) => (
                      <div
                        key={it.id}
                        className="px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold text-[#171717] truncate">
                            {it.name}
                          </div>
                          <div className="text-[11px] text-[#78756e] tabular-nums">
                            {formatRupiah(it.pricePerDay)}/hari
                            {it.variant ? ` · ${it.variant}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Kurangi ${it.name}`}
                            onClick={() => handleUpdateQty(it.id, -1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#ece9e2] flex items-center justify-center text-[#525252] cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-[12px] font-semibold text-[#171717] tabular-nums">
                            {it.qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tambah ${it.name}`}
                            onClick={() => handleUpdateQty(it.id, 1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#ece9e2] flex items-center justify-center text-[#525252] cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Hapus ${it.name}`}
                            onClick={() => handleRemoveItem(it.id)}
                            className="p-1.5 text-[#78756e] hover:text-[#b91c1c] cursor-pointer"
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
            <div className="bg-white border-t border-[#ece9e2] p-3.5 space-y-2.5 shrink-0">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#525252] font-medium tabular-nums">
                  Total Sewa ({rentalDays} Hari)
                </span>
                <span className="font-display text-[17px] font-semibold text-[#143d33] tabular-nums">
                  {formatRupiah(costs.total)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleConfirmWalkIn}
                  className="min-h-[44px] px-4 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-white" />
                  <span>Konfirmasi Walk-in</span>
                </button>
                <button
                  type="button"
                  onClick={handleSaveBooking}
                  className="min-h-[44px] px-4 rounded-[8px] glass-card text-[#143d33] border-[#143d33]/35 text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>Simpan Booking</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#143d33]" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
