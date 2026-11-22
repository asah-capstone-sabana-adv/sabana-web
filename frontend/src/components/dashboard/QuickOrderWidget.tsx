import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  MessageSquarePlus,
  Trash2,
  Maximize2,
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
import type { DetailedStockItem } from '../../utils/systemDiagramLogic';
import type { BookingDraft } from '../../utils/dashboardLogic';
import { formatRupiah } from '../../utils/rentalAuth';

interface SampleChatOption {
  label: string;
  text: string;
}

interface QuickOrderWidgetProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  onClose: () => void;
  onExpandToFull: () => void;
  activeTab: 'ai-extract' | 'manual-walkin';
  onChangeTab: (tab: 'ai-extract' | 'manual-walkin') => void;
  sampleChats: SampleChatOption[];
  rawChatInput: string;
  onChangeRawChatInput: (value: string) => void;
  hasAiExtracted: boolean;
  isAiProcessing: boolean;
  onRunAiExtract: () => void;
  onResetDraft: () => void;
  bookingDraft: BookingDraft;
  onChangeBookingDraft: (draft: BookingDraft) => void;
  manualDraft: BookingDraft;
  onChangeManualDraft: (draft: BookingDraft) => void;
  rentalDays: number;
  costs: {
    subtotal: number;
    discount: number;
    total: number;
  };
  detailedStocks: DetailedStockItem[];
  onUpdateItemQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onAddItem: (stockItem: DetailedStockItem, variant?: string) => void;
  onSaveBookingDraft: () => void;
  onConfirmDirectWalkIn: () => void;
  onShowToast: (type: 'success' | 'error' | 'loading', message: string) => void;
}

export const QuickOrderWidget: React.FC<QuickOrderWidgetProps> = ({
  isOpen,
  onToggleOpen,
  onClose,
  onExpandToFull,
  activeTab,
  onChangeTab,
  sampleChats,
  rawChatInput,
  onChangeRawChatInput,
  hasAiExtracted,
  isAiProcessing,
  onRunAiExtract,
  onResetDraft,
  bookingDraft,
  onChangeBookingDraft,
  manualDraft,
  onChangeManualDraft,
  rentalDays,
  costs,
  detailedStocks,
  onUpdateItemQty,
  onRemoveItem,
  onAddItem,
  onSaveBookingDraft,
  onConfirmDirectWalkIn,
  onShowToast,
}) => {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const extractedCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen && activeTab === 'ai-extract' && hasAiExtracted) {
      extractedCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [isOpen, activeTab, hasAiExtracted, bookingDraft]);

  const filteredPickerStocks = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return detailedStocks;
    return detailedStocks.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q)
    );
  }, [detailedStocks, pickerQuery]);

  const currentItems = activeTab === 'ai-extract' ? bookingDraft.items : manualDraft.items;
  const activeDraftBadgeCount =
    activeTab === 'ai-extract'
      ? hasAiExtracted
        ? bookingDraft.items.length
        : 0
      : manualDraft.items.length;

  return (
    <div className="hidden md:block fixed bottom-5 right-5 z-40">
      {/* POPUP WIDGET 2-TAB (DESIGN.md: #143d33 header, #f8fafc body, #ffffff surfaces, #ece9e2 borders) */}
      {isOpen && (
        <section
          role="dialog"
          aria-modal="false"
          aria-label="Widget Tambah Pesanan"
          className="mb-3 w-[400px] max-w-[calc(100vw-2.5rem)] h-[min(600px,calc(100vh-112px))] glass-modal rounded-[16px] flex flex-col overflow-hidden transition-colors duration-200"
        >
          {/* Header Hijau Hutan Sabana + Tab Switcher */}
          <div className="glass-hero text-white shrink-0 border-x-0 border-t-0 rounded-t-[16px]">
            <div className="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <MessageSquarePlus className="w-4.5 h-4.5 text-white" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-display text-[15px] font-semibold text-white leading-tight truncate">
                    Tambah Pesanan
                  </h2>
                  <p className="text-[11px] text-white/80 leading-tight truncate mt-0.5">
                    Input WA AI &amp; Kasir Walk-in
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={onResetDraft}
                  aria-label="Reset draf tab aktif"
                  title="Kosongkan draf tab aktif"
                  className="w-8 h-8 rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onExpandToFull}
                  aria-label="Buka tampilan penuh Tambah Pesanan"
                  title="Buka tampilan layar penuh"
                  className="w-8 h-8 rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Tutup widget Tambah Pesanan"
                  title="Tutup"
                  className="w-8 h-8 rounded-full hover:bg-white/15 text-white/85 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 2-Tab Segmented Control ala Apple di dalam Header */}
            <div className="px-4 pb-3">
              <div
                role="tablist"
                aria-label="Metode Tambah Pesanan"
                className="grid grid-cols-2 gap-1 p-1 rounded-[8px] bg-black/15"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'ai-extract'}
                  onClick={() => {
                    onChangeTab('ai-extract');
                    setIsPickerOpen(false);
                  }}
                  className={`py-1.5 px-2.5 rounded-[6px] text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === 'ai-extract'
                      ? 'bg-white text-[#143d33]'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                  <span>Ekstraksi WA AI</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'manual-walkin'}
                  onClick={() => onChangeTab('manual-walkin')}
                  className={`py-1.5 px-2.5 rounded-[6px] text-[12px] font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    activeTab === 'manual-walkin'
                      ? 'bg-white text-[#143d33]'
                      : 'text-white/80 hover:text-white'
                  }`}
                >
                  <PenLine className="w-3.5 h-3.5 shrink-0" />
                  <span>Kasir Walk-in</span>
                  {manualDraft.items.length > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums leading-none ${
                        activeTab === 'manual-walkin'
                          ? 'bg-[#e9f2ed] text-[#143d33]'
                          : 'bg-white text-[#143d33]'
                      }`}
                    >
                      {manualDraft.items.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* =============================================================== */}
          {/* TAB 1 BODY + FOOTER: EKSTRAKSI WA AI                            */}
          {/* =============================================================== */}
          {activeTab === 'ai-extract' && (
            <>
              <div className="flex-1 sabana-glass-bg overflow-y-auto p-3.5 space-y-3">
                <div className="text-center text-[11px] font-medium text-[#78756e]">Hari ini</div>

                {/* Bubble Sambutan Panduan (tampil sebelum ekstraksi agar area hasil langsung lega) */}
                {!hasAiExtracted && (
                  <div className="glass-card rounded-[16px] p-3.5 text-[12px] text-[#171717] leading-[1.5]">
                    Tempel pesan WhatsApp pelanggan di kotak bawah atau pilih contoh chat untuk mengekstrak draf pesanan.
                  </div>
                )}

                {/* Bubble Pratinjau Input Chat & Hasil Ekstraksi */}
                {hasAiExtracted && (
                  <div className="space-y-3">
                    {rawChatInput.trim() && (
                      <div className="ml-auto max-w-[90%] glass-emerald-tint text-[#143d33] rounded-[16px] px-3.5 py-2.5 text-[11px] leading-[1.45] whitespace-pre-line">
                        {rawChatInput.trim().length > 140
                          ? `${rawChatInput.trim().slice(0, 140)}...`
                          : rawChatInput.trim()}
                      </div>
                    )}

                    {/* Kartu Draf Hasil Ekstraksi (Editable) */}
                    <div
                      ref={extractedCardRef}
                      className="glass-card rounded-[16px] p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between pb-2 border-b border-[#143d33]/10">
                        <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#143d33]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3d8967]" />
                          <span>Hasil Ekstraksi Pesanan</span>
                        </div>
                        <span className="text-[11px] text-[#78756e] tabular-nums">
                          {rentalDays} Hari
                        </span>
                      </div>

                      {/* Data Pelanggan Ringkas */}
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                            Nama Pelanggan
                          </label>
                          <input
                            type="text"
                            aria-label="Nama Pelanggan WA"
                            value={bookingDraft.customerName}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                customerName: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[12px] font-medium text-[#171717]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                            No. WhatsApp
                          </label>
                          <input
                            type="text"
                            aria-label="Nomor WhatsApp Pelanggan"
                            value={bookingDraft.customerPhone}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                customerPhone: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                            Tanggal Ambil
                          </label>
                          <input
                            type="date"
                            aria-label="Tanggal Ambil WA"
                            value={bookingDraft.pickupDate}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                pickupDate: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                            Tanggal Kembali
                          </label>
                          <input
                            type="date"
                            aria-label="Tanggal Kembali WA"
                            value={bookingDraft.returnDate}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                returnDate: e.target.value,
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                            Asal Kota <span className="text-[#b44646]">*</span>
                          </label>
                          <input
                            type="text"
                            aria-label="Asal Kota WA"
                            value={bookingDraft.customerOrigin || ''}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                customerOrigin: e.target.value,
                              })
                            }
                            placeholder="Contoh: Sleman"
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                            Pembayaran <span className="text-[#b44646]">*</span>
                          </label>
                          <select
                            aria-label="Metode Pembayaran WA"
                            value={bookingDraft.paymentMethod || ''}
                            onChange={(e) =>
                              onChangeBookingDraft({
                                ...bookingDraft,
                                paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                              })
                            }
                            className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                          >
                            <option value="">Pilih...</option>
                            <option value="Tunai">Tunai</option>
                            <option value="Transfer">Transfer</option>
                            <option value="QRIS">QRIS</option>
                          </select>
                        </div>
                      </div>

                      {/* Daftar Alat Terdeteksi */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold text-[#171717]">
                            Alat Disewa ({bookingDraft.items.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => setIsPickerOpen((prev) => !prev)}
                            className="text-[11px] font-semibold text-[#143d33] hover:underline flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{isPickerOpen ? 'Tutup Daftar' : 'Tambah Alat'}</span>
                          </button>
                        </div>

                        {isPickerOpen && (
                          <div className="p-2 rounded-[8px] border border-[#cde0d6] bg-[var(--sabana-surface-muted)] space-y-1.5 max-h-40 overflow-y-auto">
                            {detailedStocks.map((stock) => {
                              const activeVar =
                                stock.variants && stock.variants.length > 0
                                  ? selectedVariants[stock.id] || stock.variants[0]
                                  : undefined;
                              return (
                                <div
                                  key={stock.id}
                                  className="p-2 rounded-[7px] bg-white border border-[#ece9e2] space-y-1.5"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-[#171717] truncate">
                                        {stock.name}
                                      </div>
                                      <div className="text-[10px] text-[#78756e] tabular-nums">
                                        {formatRupiah(stock.rentalPricePerDay)}/hr &middot; Ready{' '}
                                        {stock.stockReady}
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={stock.stockReady === 0}
                                      onClick={() => onAddItem(stock, activeVar)}
                                      className="px-2 py-1 rounded-[6px] bg-[#143d33] hover:bg-[#0f3129] disabled:bg-[#ece9e2] disabled:text-[#a0a5ac] text-white text-[10px] font-semibold shrink-0 cursor-pointer"
                                    >
                                      + Tambah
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
                                          className={`px-1.5 py-0.5 rounded-[5px] text-[9px] font-semibold border cursor-pointer ${
                                            activeVar === v
                                              ? 'bg-[#e9f2ed] text-[#143d33] border-[#143d33]'
                                              : 'bg-[var(--sabana-surface-muted)] text-[#525866] border-[#ece9e2]'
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

                        {bookingDraft.items.length === 0 ? (
                          <div className="p-2.5 rounded-[8px] border border-dashed border-[#ece9e2] text-[11px] text-[#78756e] text-center">
                            Belum ada item alat. Klik "+ Tambah Alat".
                          </div>
                        ) : (
                          <div className="divide-y divide-[#ece9e2] border border-[#ece9e2] rounded-[8px] bg-[var(--sabana-surface-muted)]">
                            {bookingDraft.items.map((it) => (
                              <div
                                key={it.id}
                                className="px-2.5 py-2 flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <div className="text-[11px] font-semibold text-[#171717] truncate">
                                    {it.name}
                                  </div>
                                  <div className="text-[10px] text-[#78756e] tabular-nums">
                                    {formatRupiah(it.pricePerDay)}/hari
                                    {it.variant ? ` · ${it.variant}` : ''}
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    aria-label={`Kurangi ${it.name}`}
                                    onClick={() => onUpdateItemQty(it.id, -1)}
                                    className="w-5 h-5 rounded-[5px] bg-white border border-[#ece9e2] hover:bg-[#e9f2ed] flex items-center justify-center text-[#525866] cursor-pointer"
                                  >
                                    <Minus className="w-2.5 h-2.5" />
                                  </button>
                                  <span className="w-5 text-center text-[11px] font-semibold text-[#171717] tabular-nums">
                                    {it.qty}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Tambah ${it.name}`}
                                    onClick={() => onUpdateItemQty(it.id, 1)}
                                    className="w-5 h-5 rounded-[5px] bg-white border border-[#ece9e2] hover:bg-[#e9f2ed] flex items-center justify-center text-[#525866] cursor-pointer"
                                  >
                                    <Plus className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label={`Hapus ${it.name}`}
                                    onClick={() => onRemoveItem(it.id)}
                                    className="p-1 text-[#78756e] hover:text-[#b44646] cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Ringkasan Biaya & Tombol Aksi */}
                      <div className="px-3.5 py-2.5 rounded-[12px] glass-emerald-tint flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#143d33]">
                          Total ({rentalDays} Hari)
                        </span>
                        <span className="font-display text-[14px] font-semibold text-[#143d33] tabular-nums">
                          {formatRupiah(costs.total)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={onSaveBookingDraft}
                          className="min-h-[38px] px-3 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <span>Simpan Booking</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={onConfirmDirectWalkIn}
                          className="min-h-[38px] px-3 rounded-[8px] glass-card hover:bg-white/90 text-[#171717] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                        >
                          <Zap className="w-3 h-3 text-[#143d33]" />
                          <span>Langsung Diambil</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer Chat: Quick Sample Chips + Input Bar */}
              <div className="glass-chrome border-t border-white/75 p-3 space-y-2 shrink-0">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {sampleChats.map((sample, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        onChangeRawChatInput(sample.text);
                        onShowToast('success', `Contoh chat "${sample.label}" dimuat.`);
                      }}
                      className="px-3 py-1 rounded-[8px] glass-card hover:bg-[#e9f2ed]/85 text-[11px] font-medium text-[#525866] hover:text-[#143d33] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {sample.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-end gap-2 glass-input focus-within:border-[#143d33] focus-within:bg-white/95 rounded-[10px] px-3 py-1.5 transition-colors">
                  <textarea
                    rows={2}
                    aria-label="Tempel percakapan WhatsApp pelanggan"
                    value={rawChatInput}
                    onChange={(e) => onChangeRawChatInput(e.target.value)}
                    placeholder="Tempel chat WhatsApp pelanggan..."
                    className="flex-1 bg-transparent text-[12px] text-[#171717] placeholder-[#78756e] resize-none focus:outline-none leading-[1.4] py-0.5"
                  />
                  <button
                    type="button"
                    disabled={isAiProcessing}
                    onClick={onRunAiExtract}
                    aria-label="Ekstrak chat WhatsApp"
                    title="Ekstrak Chat WhatsApp"
                    className="w-9 h-9 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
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
          {/* TAB 2 BODY + FOOTER: KASIR WALK-IN                              */}
          {/* =============================================================== */}
          {activeTab === 'manual-walkin' && (
            <>
              <div className="flex-1 sabana-glass-bg overflow-y-auto p-3.5 space-y-3">
                {/* Form Data Penyewa Walk-in */}
                <div className="glass-card rounded-[16px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between pb-1.5 border-b border-[#143d33]/10">
                    <span className="text-[12px] font-semibold text-[#171717] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#143d33]" />
                      <span>Data Pelanggan Walk-in</span>
                    </span>
                    <span className="text-[10px] text-[#78756e]">Wajib diisi</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Nama Pelanggan <span className="text-[#b44646]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Nama Pelanggan Walk-in"
                        value={manualDraft.customerName}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            customerName: e.target.value,
                          })
                        }
                        placeholder="Nama penyewa..."
                        className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        No. WhatsApp / HP <span className="text-[#b44646]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Nomor HP Walk-in"
                        value={manualDraft.customerPhone}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            customerPhone: e.target.value,
                          })
                        }
                        placeholder="0812-xxxx-xxxx"
                        className="w-full px-2.5 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Tanggal Ambil
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Ambil Walk-in"
                        value={manualDraft.pickupDate}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            pickupDate: e.target.value,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Tanggal Kembali
                      </label>
                      <input
                        type="date"
                        aria-label="Tanggal Kembali Walk-in"
                        value={manualDraft.returnDate}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            returnDate: e.target.value,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717] tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Asal Kota <span className="text-[#b44646]">*</span>
                      </label>
                      <input
                        type="text"
                        aria-label="Asal Kota Walk-in"
                        value={manualDraft.customerOrigin || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            customerOrigin: e.target.value,
                          })
                        }
                        placeholder="Contoh: Sleman"
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[12px] text-[#171717]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Pembayaran <span className="text-[#b44646]">*</span>
                      </label>
                      <select
                        aria-label="Metode Pembayaran Walk-in"
                        value={manualDraft.paymentMethod || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            paymentMethod: (e.target.value || undefined) as BookingDraft['paymentMethod'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                      >
                        <option value="">Pilih...</option>
                        <option value="Tunai">Tunai</option>
                        <option value="Transfer">Transfer</option>
                        <option value="QRIS">QRIS</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Jaminan Fisik (opsional)
                      </label>
                      <select
                        aria-label="Jaminan Fisik Walk-in"
                        value={manualDraft.guaranteeType || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            guaranteeType: (e.target.value || undefined) as BookingDraft['guaranteeType'],
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                      >
                        <option value="">Pilih saat serah terima...</option>
                        <option value="KTP">KTP Asli</option>
                        <option value="SIM">SIM A / C</option>
                        <option value="KTM">KTM</option>
                        <option value="Kartu Pelajar">Kartu Pelajar</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold text-[#525866] mb-1">
                        Catatan Kasir
                      </label>
                      <input
                        type="text"
                        aria-label="Catatan Kasir Walk-in"
                        value={manualDraft.notes || ''}
                        onChange={(e) =>
                          onChangeManualDraft({
                            ...manualDraft,
                            notes: e.target.value,
                          })
                        }
                        placeholder="Opsional..."
                        className="w-full px-2 py-1.5 rounded-[8px] glass-input focus:bg-white/95 focus:outline-none focus:border-[#143d33] text-[11px] text-[#171717]"
                      />
                    </div>
                  </div>
                </div>

                {/* Daftar & Pemilih Alat Inline */}
                <div className="glass-card rounded-[16px] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-semibold text-[#171717] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#143d33]" />
                      <span>Peralatan Sewa ({currentItems.length})</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsPickerOpen((prev) => !prev)}
                      className="px-3 py-1 rounded-[6px] glass-emerald-tint hover:brightness-95 text-[#143d33] text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Pilih Alat</span>
                      {isPickerOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  {/* Pemilih Alat Inline (tanpa modal bertumpuk) */}
                  {isPickerOpen && (
                    <div className="p-2.5 rounded-[9px] bg-[var(--sabana-surface-muted)] border border-[#cde0d6] space-y-2">
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] bg-white border border-[#ece9e2]">
                        <Search className="w-3.5 h-3.5 text-[#78756e] shrink-0" />
                        <input
                          type="text"
                          aria-label="Cari alat gudang"
                          value={pickerQuery}
                          onChange={(e) => setPickerQuery(e.target.value)}
                          placeholder="Cari tenda, carrier, headlamp..."
                          className="w-full text-[11px] text-[#171717] placeholder-[#78756e] focus:outline-none"
                        />
                      </div>

                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-0.5">
                        {filteredPickerStocks.length === 0 ? (
                          <div className="text-[11px] text-[#78756e] text-center py-3">
                            Alat tidak ditemukan.
                          </div>
                        ) : (
                          filteredPickerStocks.map((stock) => {
                            const activeVar =
                              stock.variants && stock.variants.length > 0
                                ? selectedVariants[stock.id] || stock.variants[0]
                                : undefined;
                            return (
                              <div
                                key={stock.id}
                                className="p-2 rounded-[7px] bg-white border border-[#ece9e2] space-y-1.5"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-semibold text-[#171717] truncate">
                                      {stock.name}
                                    </div>
                                    <div className="text-[10px] text-[#78756e] tabular-nums">
                                      {formatRupiah(stock.rentalPricePerDay)}/hari &middot; Ready:{' '}
                                      <strong
                                        className={
                                          stock.stockReady > 0 ? 'text-[#143d33]' : 'text-[#b44646]'
                                        }
                                      >
                                        {stock.stockReady} unit
                                      </strong>
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={stock.stockReady === 0}
                                    onClick={() => onAddItem(stock, activeVar)}
                                    className="px-2.5 py-1 rounded-[6px] bg-[#143d33] hover:bg-[#0f3129] disabled:bg-[#ece9e2] disabled:text-[#a0a5ac] text-white text-[10px] font-semibold shrink-0 cursor-pointer"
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
                                        className={`px-1.5 py-0.5 rounded-[5px] text-[9px] font-semibold border cursor-pointer ${
                                          activeVar === v
                                            ? 'bg-[#e9f2ed] text-[#143d33] border-[#143d33]'
                                            : 'bg-[var(--sabana-surface-muted)] text-[#525866] border-[#ece9e2]'
                                        }`}
                                      >
                                        {v}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}

                  {/* Daftar Item Dipilih */}
                  {manualDraft.items.length === 0 ? (
                    <div className="p-4 rounded-[8px] border border-dashed border-[var(--sabana-border)] bg-[var(--sabana-surface-muted)] text-center text-[11px] text-[var(--sabana-muted)]">
                      Belum ada peralatan dipilih. Klik <strong>"+ Pilih Alat"</strong> di atas.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--sabana-border)] border border-[var(--sabana-border)] rounded-[8px] bg-[var(--sabana-surface-muted)]">
                      {manualDraft.items.map((it) => (
                        <div
                          key={it.id}
                          className="px-2.5 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#171717] truncate">
                              {it.name}
                            </div>
                            <div className="text-[10px] text-[#78756e] tabular-nums">
                              {formatRupiah(it.pricePerDay)}/hari
                              {it.variant ? ` · ${it.variant}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Kurangi ${it.name}`}
                              onClick={() => onUpdateItemQty(it.id, -1)}
                              className="w-5 h-5 rounded-[5px] bg-white border border-[#ece9e2] hover:bg-[#e9f2ed] flex items-center justify-center text-[#525866] cursor-pointer"
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>
                            <span className="w-5 text-center text-[11px] font-semibold text-[#171717] tabular-nums">
                              {it.qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah ${it.name}`}
                              onClick={() => onUpdateItemQty(it.id, 1)}
                              className="w-5 h-5 rounded-[5px] bg-white border border-[#ece9e2] hover:bg-[#e9f2ed] flex items-center justify-center text-[#525866] cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Hapus ${it.name}`}
                              onClick={() => onRemoveItem(it.id)}
                              className="p-1 text-[#78756e] hover:text-[#b44646] cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Footer Walk-in: Total & CTA Konfirmasi */}
              <div className="glass-chrome border-t border-white/75 p-3.5 space-y-2.5 shrink-0">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#525866] font-medium tabular-nums">
                    Total Sewa ({rentalDays} Hari)
                  </span>
                  <span className="font-display text-[16px] font-semibold text-[#143d33] tabular-nums">
                    {formatRupiah(costs.total)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onConfirmDirectWalkIn}
                    className="min-h-[40px] px-3 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] text-white border border-white/20 text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Zap className="w-3.5 h-3.5 text-white" />
                    <span>Konfirmasi Walk-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={onSaveBookingDraft}
                    className="min-h-[40px] px-3 rounded-[8px] glass-card hover:bg-white/90 text-[#171717] text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <span>Simpan Booking</span>
                    <ArrowRight className="w-3 h-3 text-[#78756e]" />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* TOMBOL FLOATING BULAT POJOK KANAN BAWAH (FAB) */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Tutup widget Tambah Pesanan' : 'Tambah Pesanan'}
          title="Tambah Pesanan"
          className="w-14 h-14 rounded-[8px] bg-[#143d33] hover:bg-[#0f3129] border border-white/25 text-white shadow-[0_12px_32px_rgba(24,92,71,0.34)] flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer relative"
        >
          {isOpen ? (
            <X className="w-6 h-6 text-white" />
          ) : (
            <MessageSquarePlus className="w-6 h-6 text-white" />
          )}
          {!isOpen && activeDraftBadgeCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#b48a38] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums border-2 border-white">
              {activeDraftBadgeCount}
            </span>
          )}
        </button>
      </div>
    </div>
  );
};
