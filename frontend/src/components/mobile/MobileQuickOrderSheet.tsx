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
  const aiTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = aiTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
  }, [rawChatInput, sheetTab]);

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

  return (
    <section
      aria-label="Tambah Pesanan Mobile"
      className="space-y-3.5"
    >
      {/* Top 2-Tab Segmented Control + Reset */}
      <div className="flex items-center gap-2">
        <div
          role="tablist"
          aria-label="Metode Tambah Pesanan"
          className="flex-1 grid grid-cols-2 p-1 rounded-full bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={sheetTab === 'ai-extract'}
            onClick={() => {
              setSheetTab('ai-extract');
              setIsPickerOpen(false);
            }}
            className={`min-h-[38px] px-3 rounded-full text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${sheetTab === 'ai-extract'
              ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] font-semibold shadow-xs'
              : 'text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)]'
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
            className={`min-h-[38px] px-3 rounded-full text-[12px] font-medium transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${sheetTab === 'manual-walkin'
              ? 'bg-[var(--sabana-primary)] text-[var(--sabana-on-primary)] font-semibold shadow-xs'
              : 'text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)]'
              }`}
          >
            <PenLine className="w-3.5 h-3.5 shrink-0" />
            <span>Kasir Walk-in</span>
            {walkInDraft.items.length > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[11px] font-semibold tabular-nums leading-none ${sheetTab === 'manual-walkin'
                  ? 'bg-white/95 dark:bg-[#080D0A]/75 text-[#1E3A2E] dark:text-[#C7CBB8]'
                  : 'bg-[var(--sabana-primary-light)] text-[var(--sabana-growth)] dark:text-[#C7CBB8]'
                  }`}
              >
                {walkInDraft.items.length}
              </span>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={handleResetTab}
          aria-label="Reset draf tab aktif"
          title="Kosongkan draf"
          className="w-10 h-10 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] hover:border-[var(--sabana-crimson)]/40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* =============================================================== */}
      {/* TAB 1: EKSTRAKSI WA AI (Futuristic LLM Chat Thread + Bottom Dock) */}
      {/* =============================================================== */}
      {sheetTab === 'ai-extract' && (
        <div className="flex flex-col min-h-[calc(100dvh-15.5rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] justify-between gap-3">
          {/* Top Scrollable Chat Thread */}
          <div className="flex-1 space-y-3">
            {!hasExtracted && !isAiProcessing && (
              <div className="sabana-ai-bubble-in rounded-[20px] bg-[var(--sabana-surface)] border border-[var(--sabana-border)] p-5 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border-strong)] text-[#C7CBB8] flex items-center justify-center mx-auto sabana-ai-orb">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] text-[10px] font-semibold tracking-wider uppercase text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)] animate-pulse" />
                    <span>Sabana AI Extractor</span>
                  </div>
                  <h3 className="font-display text-[16px] font-semibold text-[var(--sabana-ink)]">
                    Tempel Chat WhatsApp di Bawah
                  </h3>
                  <p className="text-[12px] text-[var(--sabana-muted)] leading-relaxed max-w-xs mx-auto">
                    AI otomatis mengenali nama penyewa, kontak, tanggal sewa, jaminan, dan daftar alat.
                  </p>
                </div>
              </div>
            )}

            {(isAiProcessing || hasExtracted) && rawChatInput.trim() && (
              <div className="sabana-ai-bubble-in ml-auto max-w-[90%] bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border-strong)] text-[var(--sabana-ink)] rounded-[18px] rounded-br-[4px] px-3.5 py-2.5 text-[12px] leading-[1.45] whitespace-pre-line shadow-xs">
                {rawChatInput.trim().length > 160
                  ? `${rawChatInput.trim().slice(0, 160)}...`
                  : rawChatInput.trim()}
              </div>
            )}

            {isAiProcessing && (
              <div className="sabana-ai-bubble-in mr-auto max-w-[92%] rounded-[18px] rounded-bl-[4px] bg-[var(--sabana-surface)] border border-[var(--sabana-border-strong)] p-3.5 space-y-2.5 overflow-hidden relative">
                <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Memindai entitas chat WhatsApp...</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--sabana-surface-muted)] overflow-hidden relative">
                  <div className="absolute inset-y-0 w-1/2 rounded-full bg-gradient-to-r from-transparent via-[#C7CBB8] to-transparent sabana-ai-scan-beam" />
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-[var(--sabana-muted)]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)] animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)] animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--sabana-growth)] animate-bounce [animation-delay:240ms]" />
                  <span className="ml-1">Mencocokkan stok gudang</span>
                </div>
              </div>
            )}

            {hasExtracted && !isAiProcessing && (
              <div className="space-y-3 sabana-ai-bubble-in">

                <div
                  ref={extractedCardRef}
                  className="glass-card rounded-[20px] p-4 space-y-3.5"
                >
                  <div className="flex items-center justify-between pb-2.5 border-b border-[var(--sabana-border)]">
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--sabana-growth)] dark:text-[#C7CBB8]">
                      <CheckCircle2 className="w-4 h-4 text-[var(--sabana-growth)]" />
                      <span>Hasil Ekstraksi Pesanan</span>
                    </div>
                    <span className="text-[12px] font-medium text-[var(--sabana-muted)] tabular-nums">
                      {rentalDays} Hari
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Nama Pelanggan
                      </label>
                      <input
                        type="text"
                        aria-label="Nama Pelanggan WA Mobile"
                        value={aiDraft.customerName}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, customerName: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] font-medium text-[var(--sabana-ink)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        No. WhatsApp
                      </label>
                      <input
                        type="text"
                        aria-label="Nomor WA Mobile"
                        value={aiDraft.customerPhone}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, customerPhone: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] text-[var(--sabana-ink)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Tanggal Ambil
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Ambil WA Mobile"
                        value={aiDraft.pickupDate}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, pickupDate: e.target.value })
                        }
                        className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Tanggal Kembali
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Kembali WA Mobile"
                        value={aiDraft.returnDate}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, returnDate: e.target.value })
                        }
                        className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Asal Kota <span className="text-[var(--sabana-crimson)]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Asal Kota WA Mobile"
                        value={aiDraft.customerOrigin || ''}
                        onChange={(e) =>
                          setAiDraft({ ...aiDraft, customerOrigin: e.target.value })
                        }
                        placeholder="Contoh: Sleman"
                        className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                        Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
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
                        className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)]"
                      >
                        <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih...</option>
                        <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                        <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                        <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                      </select>
                    </div>
                  </div>

                  {/* Item Terdeteksi */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[var(--sabana-ink)]">
                        Alat Disewa ({aiDraft.items.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsPickerOpen((prev) => !prev)}
                        className="px-3 py-1 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isPickerOpen ? 'Tutup' : 'Tambah Alat'}</span>
                      </button>
                    </div>

                    {isPickerOpen && (
                      <div className="p-2.5 rounded-[14px] border border-[var(--sabana-border-strong)] bg-[var(--sabana-surface-elevated)] space-y-2 max-h-44 overflow-y-auto">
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
                                  <div className="text-[12px] font-semibold text-[var(--sabana-ink)] truncate">
                                    {stock.name}
                                  </div>
                                  <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                                    {formatRupiah(stock.rentalPricePerDay)}/hr &middot; Ready{' '}
                                    {stock.stockReady}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={stock.stockReady === 0}
                                  onClick={() => handleAddEquipment(stock, activeVar)}
                                  className="px-3 py-1.5 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:bg-[var(--sabana-control-muted)] disabled:text-[var(--sabana-muted)] text-[var(--sabana-on-primary)] text-[11px] font-medium shrink-0 cursor-pointer transition-colors"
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
                                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${activeVar === v
                                        ? 'bg-[var(--sabana-primary-light)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] border-[var(--sabana-primary-hover)]'
                                        : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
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
                      <div className="p-3 rounded-[12px] border border-dashed border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] text-[12px] text-[var(--sabana-muted)] text-center">
                        Belum ada item alat terdeteksi.
                      </div>
                    ) : (
                      <div className="divide-y divide-[var(--sabana-border)] border border-[var(--sabana-border)] rounded-[12px] bg-[var(--sabana-surface-muted)]">
                        {aiDraft.items.map((it) => (
                          <div
                            key={it.id}
                            className="px-3 py-2 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold text-[var(--sabana-ink)] truncate">
                                {it.name}
                              </div>
                              <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                                {formatRupiah(it.pricePerDay)}/hari
                                {it.variant ? ` · ${it.variant}` : ''}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                aria-label={`Kurangi ${it.name}`}
                                onClick={() => handleUpdateQty(it.id, -1)}
                                className="w-7 h-7 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] flex items-center justify-center text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] cursor-pointer transition-colors"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-5 text-center text-[12px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                                {it.qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Tambah ${it.name}`}
                                onClick={() => handleUpdateQty(it.id, 1)}
                                className="w-7 h-7 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] flex items-center justify-center text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] cursor-pointer transition-colors"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Hapus ${it.name}`}
                                onClick={() => handleRemoveItem(it.id)}
                                className="p-1.5 text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] cursor-pointer transition-colors"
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
                    <span className="text-[12px] font-semibold text-[var(--sabana-ink-secondary)]">
                      Total ({rentalDays} Hari)
                    </span>
                    <span className="text-[15px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                      {formatRupiah(costs.total)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={handleSaveBooking}
                      className="min-h-[44px] px-4 rounded-[10px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <span>Simpan Booking</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmWalkIn}
                      className="min-h-[44px] px-4 rounded-[10px] glass-card text-[var(--sabana-ink)] hover:bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    >
                      <Zap className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
                      <span>Langsung Diambil</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Bottom-Pinned LLM Chat Composer (duduk tepat di atas bottom nav PWA) */}
          <div className="sticky bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-20 -mx-4 px-4 pt-2 pb-2 bg-[var(--sabana-bg)]/92 backdrop-blur-xl border-t border-[var(--sabana-border)] space-y-2">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none">
              {sampleChats.map((sample, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setRawChatInput(sample.text);
                    onShowToast?.('success', `Contoh "${sample.label}" dimuat.`);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[var(--sabana-surface)] hover:bg-[var(--sabana-surface-accent)] border border-[var(--sabana-border)] text-[10px] font-medium text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-2 p-2 rounded-[20px] bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] focus-within:border-[var(--sabana-primary)] focus-within:shadow-[0_0_0_3px_rgba(199,203,184,0.12)] transition-all">
              <textarea
                ref={aiTextareaRef}
                rows={2}
                aria-label="Tempel percakapan WhatsApp mobile"
                value={rawChatInput}
                onChange={(e) => setRawChatInput(e.target.value)}
                placeholder="Tempel chat WhatsApp pelanggan di sini..."
                className="flex-1 bg-transparent px-2 py-1 text-[13px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] resize-none focus:outline-none leading-[1.45] max-h-[200px] overflow-y-auto transition-[height] duration-150"
              />
              <button
                type="button"
                disabled={isAiProcessing || !rawChatInput.trim()}
                onClick={handleRunExtract}
                aria-label="Ekstrak chat WhatsApp mobile"
                title="Ekstrak Chat dengan AI"
                className="w-10 h-10 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:opacity-45 text-[var(--sabana-on-primary)] flex items-center justify-center shrink-0 transition-all cursor-pointer active:scale-95 shadow-xs"
              >
                {isAiProcessing ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--sabana-on-primary)]" />
                ) : (
                  <SendHorizontal className="w-4 h-4 text-[var(--sabana-on-primary)]" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* TAB 2: KASIR WALK-IN                                            */}
      {/* =============================================================== */}
      {sheetTab === 'manual-walkin' && (
        <div className="space-y-3.5">
          <div className="space-y-3.5">
            <div className="glass-card rounded-[20px] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--sabana-border)]">
                <span className="text-[13px] font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                  <User className="w-4 h-4 text-[var(--sabana-growth)]" />
                  <span>Data Pelanggan Walk-in</span>
                </span>
                <span className="text-[11px] text-[var(--sabana-muted)]">Wajib diisi</span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                    Nama Pelanggan <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    aria-label="Nama Pelanggan Walk-in Mobile"
                    value={walkInDraft.customerName}
                    onChange={(e) =>
                      setWalkInDraft({ ...walkInDraft, customerName: e.target.value })
                    }
                    placeholder="Nama lengkap..."
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                    No. WhatsApp / HP <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    aria-label="Nomor HP Walk-in Mobile"
                    value={walkInDraft.customerPhone}
                    onChange={(e) =>
                      setWalkInDraft({ ...walkInDraft, customerPhone: e.target.value })
                    }
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                    Tanggal Ambil
                  </label>
                  <input
                    type="date"
                    aria-label="Tanggal Ambil Walk-in Mobile"
                    value={walkInDraft.pickupDate}
                    onChange={(e) =>
                      setWalkInDraft({ ...walkInDraft, pickupDate: e.target.value })
                    }
                    className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                    Tanggal Kembali
                  </label>
                  <input
                    type="date"
                    aria-label="Tanggal Kembali Walk-in Mobile"
                    value={walkInDraft.returnDate}
                    onChange={(e) =>
                      setWalkInDraft({ ...walkInDraft, returnDate: e.target.value })
                    }
                    className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                    Asal Kota <span className="text-[var(--sabana-crimson)]">*</span>
                  </label>
                  <input
                    type="text"
                    aria-label="Asal Kota Walk-in Mobile"
                    value={walkInDraft.customerOrigin || ''}
                    onChange={(e) =>
                      setWalkInDraft({ ...walkInDraft, customerOrigin: e.target.value })
                    }
                    placeholder="Contoh: Sleman"
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[12px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
                    Pembayaran <span className="text-[var(--sabana-crimson)]">*</span>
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
                    className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)]"
                  >
                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih...</option>
                    <option value="Tunai" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Tunai</option>
                    <option value="Transfer" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Transfer</option>
                    <option value="QRIS" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">QRIS</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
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
                    className="w-full px-2 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)]"
                  >
                    <option value="" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Pilih saat serah terima...</option>
                    <option value="KTP" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTP Asli</option>
                    <option value="SIM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">SIM A / C</option>
                    <option value="KTM" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">KTM</option>
                    <option value="Kartu Pelajar" className="bg-[var(--sabana-surface-elevated)] text-[var(--sabana-ink)]">Kartu Pelajar</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--sabana-ink-secondary)] mb-1">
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
                    className="w-full px-2.5 py-2 rounded-[10px] bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border)] focus:bg-[var(--sabana-surface-elevated)] focus:outline-none focus:border-[var(--sabana-primary-hover)] text-[11px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)]"
                  />
                </div>
              </div>
            </div>

            {/* Daftar & Pemilih Alat Inline */}
            <div className="glass-card rounded-[20px] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-semibold text-[var(--sabana-ink)] flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[var(--sabana-growth)]" />
                  <span>Peralatan Sewa ({walkInDraft.items.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsPickerOpen((prev) => !prev)}
                  className="min-h-[36px] px-3.5 py-1 rounded-[8px] glass-emerald-tint text-[var(--sabana-growth)] dark:text-[#C7CBB8] text-[12px] font-medium flex items-center gap-1 cursor-pointer"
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
                <div className="p-2.5 rounded-[14px] bg-[var(--sabana-surface-elevated)] border border-[var(--sabana-border-strong)] space-y-2">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-full glass-input">
                    <Search className="w-3.5 h-3.5 text-[var(--sabana-muted)] shrink-0" />
                    <input
                      type="text"
                      aria-label="Cari alat gudang mobile"
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder="Cari tenda, carrier, headlamp..."
                      className="w-full bg-transparent text-[12px] text-[var(--sabana-ink)] placeholder-[var(--sabana-muted)] focus:outline-none"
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
                              <div className="text-[12px] font-semibold text-[var(--sabana-ink)] truncate">
                                {stock.name}
                              </div>
                              <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                                {formatRupiah(stock.rentalPricePerDay)}/hari &middot; Ready:{' '}
                                <strong
                                  className={
                                    stock.stockReady > 0 ? 'text-[var(--sabana-growth)]' : 'text-[var(--sabana-crimson)]'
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
                              className="px-3 py-1.5 rounded-full bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] disabled:bg-[var(--sabana-control-muted)] disabled:text-[var(--sabana-muted)] text-[var(--sabana-on-primary)] text-[11px] font-medium shrink-0 cursor-pointer transition-colors"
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
                                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border cursor-pointer transition-colors ${activeVar === v
                                    ? 'bg-[var(--sabana-primary-light)] text-[var(--sabana-growth)] dark:text-[#C7CBB8] border-[var(--sabana-primary-hover)]'
                                    : 'bg-[var(--sabana-surface-muted)] text-[var(--sabana-ink-secondary)] border-[var(--sabana-border)]'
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
                <div className="p-4 rounded-[12px] border border-dashed border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] text-center text-[12px] text-[var(--sabana-muted)]">
                  Belum ada peralatan dipilih. Ketuk <strong className="text-[var(--sabana-ink-secondary)]">&ldquo;+ Pilih Alat&rdquo;</strong> di atas.
                </div>
              ) : (
                <div className="divide-y divide-[var(--sabana-border)] border border-[var(--sabana-border)] rounded-[12px] bg-[var(--sabana-surface-muted)]">
                  {walkInDraft.items.map((it) => (
                    <div
                      key={it.id}
                      className="px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[12px] font-semibold text-[var(--sabana-ink)] truncate">
                          {it.name}
                        </div>
                        <div className="text-[11px] text-[var(--sabana-muted)] tabular-nums">
                          {formatRupiah(it.pricePerDay)}/hari
                          {it.variant ? ` · ${it.variant}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Kurangi ${it.name}`}
                          onClick={() => handleUpdateQty(it.id, -1)}
                          className="w-7 h-7 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] flex items-center justify-center text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] cursor-pointer transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-5 text-center text-[12px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                          {it.qty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Tambah ${it.name}`}
                          onClick={() => handleUpdateQty(it.id, 1)}
                          className="w-7 h-7 rounded-full bg-[var(--sabana-surface)] border border-[var(--sabana-border)] flex items-center justify-center text-[var(--sabana-ink-secondary)] hover:text-[var(--sabana-ink)] cursor-pointer transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Hapus ${it.name}`}
                          onClick={() => handleRemoveItem(it.id)}
                          className="p-1.5 text-[var(--sabana-muted)] hover:text-[var(--sabana-crimson)] cursor-pointer transition-colors"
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

          {/* Ringkasan & Tombol Aksi Walk-in */}
          <div className="bg-[var(--sabana-surface)] border border-[var(--sabana-border)] rounded-[16px] p-4 space-y-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[var(--sabana-ink-secondary)] font-medium tabular-nums">
                Total Sewa ({rentalDays} Hari)
              </span>
              <span className="font-display text-[17px] font-semibold text-[var(--sabana-ink)] tabular-nums">
                {formatRupiah(costs.total)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleConfirmWalkIn}
                className="min-h-[44px] px-4 rounded-[10px] bg-[var(--sabana-primary)] hover:bg-[var(--sabana-primary-hover)] text-[var(--sabana-on-primary)] border border-transparent text-[13px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-[var(--sabana-on-primary)]" />
                <span>Konfirmasi Walk-in</span>
              </button>
              <button
                type="button"
                onClick={handleSaveBooking}
                className="min-h-[44px] px-4 rounded-[10px] glass-card text-[var(--sabana-ink)] hover:bg-[var(--sabana-surface-muted)] border border-[var(--sabana-border-strong)] text-[13px] font-medium flex items-center justify-center gap-1 cursor-pointer transition-colors"
              >
                <span>Simpan Booking</span>
                <ArrowRight className="w-3.5 h-3.5 text-[var(--sabana-growth)]" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
