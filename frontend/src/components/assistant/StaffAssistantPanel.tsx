import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { ASSISTANT_MAX_CHARS, assistantApi } from '../../api/assistant';
import type {
  AssistantFeedbackVerdict,
  AssistantMessage,
  AssistantOption,
} from '../../types/assistant';
import type { DetailedStockItem } from '../../types/inventory';
import type { OrderRecord } from '../../types/order';
import { AssistantDataCard } from './AssistantDataCard';

interface StaffAssistantPanelProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'mobile-sheet' | 'desktop-drawer';
  stocks: DetailedStockItem[];
  orders: OrderRecord[];
  isMountainGlass?: boolean;
  isDark?: boolean;
  onNavigateTab?: (target: 'pesanan' | 'stok' | 'rekap') => void;
  onOpenQuickOrder?: () => void;
}

const QUICK_PROMPTS: Array<{ label: string; query: string }> = [
  { label: 'Stok tenda & SB hari ini', query: 'Stok tenda dan sleeping bag hari ini berapa?' },
  { label: 'Harga sewa carrier & kompor', query: 'Harga sewa carrier dan kompor berapa?' },
  { label: 'Rekap ambil & telat hari ini', query: 'Rekap jadwal ambil & telat hari ini' },
  { label: 'Cek pesanan diambil & jaminan', query: 'Cari pesanan status diambil & jaminannya' },
];

function formatMessageTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export const StaffAssistantPanel: React.FC<StaffAssistantPanelProps> = ({
  isOpen,
  onClose,
  mode,
  stocks,
  orders,
  isMountainGlass = true,
  isDark = false,
  onNavigateTab,
  onOpenQuickOrder,
}) => {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, messages.length, isSending]);

  useEffect(() => {
    if (!isOpen || mode !== 'desktop-drawer') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, mode, onClose]);

  if (!isOpen) return null;

  const submitQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    const nowIso = new Date().toISOString();
    const staffMsg: AssistantMessage = {
      id: `staff-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'staff',
      text: trimmed,
      timestamp: nowIso,
    };

    setMessages((prev) => [...prev, staffMsg]);
    setInputValue('');
    setIsSending(true);

    try {
      const response = await assistantApi.ask(trimmed, {
        stocks,
        orders,
      });

      const assistantMsg: AssistantMessage = {
        id: response.meta.request_id || `asst-${Date.now()}`,
        role: 'assistant',
        text: response.answer,
        timestamp: new Date().toISOString(),
        response,
        redirectToQuickOrder: response.meta?.args?.redirect === 'quick-order',
        originalQuery: trimmed,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsSending(false);
    }
  };

  const handleFeedback = async (msg: AssistantMessage, verdict: AssistantFeedbackVerdict) => {
    if (!msg.response?.meta.request_id || msg.feedback === verdict) return;

    setMessages((prev) =>
      prev.map((item) => (item.id === msg.id ? { ...item, feedback: verdict } : item))
    );

    await assistantApi.sendFeedback({
      request_id: msg.response.meta.request_id,
      verdict,
      selected_option: null,
    });
  };

  const handleOptionSelect = (option: AssistantOption) => {
    void submitQuestion(option.query);
  };

  const handleNavigateTarget = (target: 'pesanan' | 'stok' | 'rekap') => {
    onClose();
    onNavigateTab?.(target);
  };

  const charCount = inputValue.length;
  const isOverLimit = charCount > ASSISTANT_MAX_CHARS;

  const containerSurface = isMountainGlass
    ? isDark
      ? 'mountain-glass-mesh-dark bg-[#071113] text-[#EEF6F5]'
      : 'mountain-glass-mesh-light bg-[#DCE7E6] text-[#0D2423]'
    : isDark
      ? 'bg-[#101310] text-[#F4F2EE]'
      : 'bg-[#F5F3EE] text-[#141414]';

  const headerSurface = isMountainGlass
    ? isDark
      ? 'bg-[#09181A]/85 border-white/14'
      : 'bg-[#F0F8F7]/70 border-white/60'
    : isDark
      ? 'bg-[#161916]/95 border-white/10'
      : 'bg-[#FFFFFF]/90 border-black/8';

  const bubbleAssistantSurface = isMountainGlass
    ? isDark
      ? 'bg-[#0E2224]/88 border-white/14 text-[#EEF6F5]'
      : 'bg-[#F5FAFA]/85 border-white/75 text-[#0D2423]'
    : isDark
      ? 'bg-[#1B1F1B] border-white/10 text-[#F4F2EE]'
      : 'bg-[#FFFFFF] border-black/8 text-[#141414] shadow-[0_4px_14px_rgba(20,20,20,0.04)]';

  const bubbleStaffSurface = isMountainGlass
    ? 'bg-[#0D2B2A] text-[#F6F4F1] border border-white/15'
    : isDark
      ? 'bg-[#F4F2EE] text-[#111510]'
      : 'bg-[#141414] text-[#FFFFFF]';

  const mutedText = isMountainGlass
    ? isDark
      ? 'text-[#9EC5C1]'
      : 'text-[#3F5D5B]'
    : isDark
      ? 'text-[#A0ACA2]'
      : 'text-[#57534E]';

  const bodyContent = (
    <div
      className={`flex flex-col h-full w-full backdrop-blur-xl ${containerSurface}`}
    >
      {/* Header */}
      <header
        className={`shrink-0 px-4 border-b backdrop-blur-md flex items-center justify-between gap-2 ${
          mode === 'mobile-sheet'
            ? 'pt-[max(0.75rem,env(safe-area-inset-top))] pb-3'
            : 'py-3.5'
        } ${headerSurface}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-[#0D2B2A] text-[#F6F4F1] border border-white/20 flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="font-display text-[15px] font-bold tracking-tight truncate">
                Asisten Sabana
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#3D6F52]/18 dark:bg-[#5FA079]/25 text-[#2D6A4F] dark:text-[#9FE6D8] text-[9.5px] font-bold tracking-wide uppercase shrink-0">
                Mockup
              </span>
            </div>
            <p className={`text-[11px] truncate ${mutedText}`}>
              Pratinjau · Membaca data stok &amp; pesanan aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => setMessages([])}
              aria-label="Bersihkan riwayat percakapan asisten"
              title="Bersihkan percakapan"
              className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                isDark
                  ? 'bg-white/8 border-white/15 hover:bg-white/15'
                  : 'bg-white/75 border-black/8 hover:bg-white'
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Asisten AI"
            className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
              isDark
                ? 'bg-white/8 border-white/15 hover:bg-white/15'
                : 'bg-white/75 border-black/8 hover:bg-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Conversation Area */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-between gap-5 py-2">
            <div className={`rounded-[22px] border p-4 space-y-2.5 ${bubbleAssistantSurface}`}>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#E63C3A]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Asisten Operasional Toko (MVP)</span>
              </div>
              <p className="text-[13.5px] leading-relaxed font-medium">
                Tanyakan kondisi stok alat, tarif sewa, rekap pengambilan/pengembalian hari ini, atau status pesanan &amp; jaminan langsung dari HP.
              </p>
              <p className={`text-[11.5px] leading-relaxed ${mutedText}`}>
                Mode pratinjau membaca {stocks.length} item stok &amp; {orders.length} pesanan yang aktif saat ini. Mode ini bersifat baca-saja (tidak mengubah database).
              </p>
            </div>

            <div className="space-y-2">
              <p className={`text-[11px] font-semibold uppercase tracking-wider px-1 ${mutedText}`}>
                Coba Tanya Cepat
              </p>
              <div className="grid grid-cols-1 gap-2">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => void submitQuestion(chip.query)}
                    className={`w-full text-left px-3.5 py-3 rounded-[16px] border flex items-center justify-between gap-2 text-[12.5px] font-semibold transition-colors cursor-pointer active:scale-[0.99] ${bubbleAssistantSurface} hover:brightness-98`}
                  >
                    <span className="truncate">{chip.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#E63C3A] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'staff') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className={`max-w-[84%] rounded-[20px] rounded-br-[6px] px-3.5 py-2.5 text-[13.5px] leading-relaxed ${bubbleStaffSurface}`}>
                    <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                    <span className="block mt-1 text-[10px] opacity-65 text-right tabular-nums">
                      {formatMessageTime(msg.timestamp)}
                    </span>
                  </div>
                </div>
              );
            }

            const resp = msg.response;
            const status = resp?.status;

            return (
              <div key={msg.id} className="flex justify-start">
                <div className={`w-full max-w-[92%] rounded-[20px] rounded-tl-[6px] border px-3.5 py-3 ${bubbleAssistantSurface}`}>
                  <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap break-words">
                    {msg.text}
                  </p>

                  {status === 'answered' && resp?.data && (
                    <AssistantDataCard
                      card={resp.data}
                      isMountainGlass={isMountainGlass}
                      isDark={isDark}
                      onNavigateTarget={handleNavigateTarget}
                    />
                  )}

                  {resp?.options && resp.options.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {resp.options.map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => handleOptionSelect(opt)}
                          className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border transition-colors cursor-pointer ${
                            isDark
                              ? 'bg-white/10 border-white/18 hover:bg-white/18 text-[#FFFFFF]'
                              : 'bg-[#0D2B2A]/8 border-[#0D2B2A]/18 hover:bg-[#0D2B2A]/14 text-[#0D2B2A]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {status === 'rejected' && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      {msg.redirectToQuickOrder && onOpenQuickOrder ? (
                        <button
                          type="button"
                          onClick={onOpenQuickOrder}
                          className="px-3.5 py-1.5 rounded-full bg-[#E63C3A] hover:bg-[#C92E2C] text-[#FFFFFF] text-[11.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>Buka Tambah Pesanan (Sabana AI)</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ) : resp?.meta?.args?.failure_kind === 'validation' ? (
                        <span className={`text-[11px] ${mutedText}`}>
                          Periksa kembali panjang atau isi pertanyaan.
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleNavigateTarget('pesanan')}
                            className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer ${
                              isDark
                                ? 'bg-white/10 border-white/18 text-[#FFFFFF]'
                                : 'bg-black/5 border-black/10 text-[#141414]'
                            }`}
                          >
                            Menu Pesanan
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNavigateTarget('stok')}
                            className={`px-3 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer ${
                              isDark
                                ? 'bg-white/10 border-white/18 text-[#FFFFFF]'
                                : 'bg-black/5 border-black/10 text-[#141414]'
                            }`}
                          >
                            Menu Stok
                          </button>
                        </div>
                      )}
                      {resp?.meta?.args?.failure_kind === 'validation' && resp?.meta?.request_id && (
                        <span className={`font-mono text-[10px] tabular-nums ${mutedText}`}>
                          ID: {resp.meta.request_id.slice(0, 8)}
                        </span>
                      )}
                    </div>
                  )}

                  {status === 'error' && (
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      {resp?.meta?.args?.retryable !== false && msg.originalQuery ? (
                        <button
                          type="button"
                          onClick={() => void submitQuestion(msg.originalQuery!)}
                          className="px-3.5 py-1.5 rounded-full bg-[#E63C3A] hover:bg-[#C92E2C] text-[#FFFFFF] text-[11.5px] font-semibold cursor-pointer transition-colors"
                        >
                          Coba Lagi
                        </button>
                      ) : (
                        <span className={`text-[11px] ${mutedText}`}>
                          Silakan cek menu Pesanan atau Stok sementara waktu.
                        </span>
                      )}
                      {resp?.meta?.request_id && (
                        <span className={`font-mono text-[10px] tabular-nums ${mutedText}`}>
                          ID: {resp.meta.request_id.slice(0, 8)}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Feedback Buttons (MVP minimal: Benar / Salah) */}
                  {status === 'answered' && resp?.meta.request_id && (
                    <div className="mt-2.5 pt-2 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                      <span className={`text-[10.5px] ${mutedText}`}>
                        Apakah jawaban ini membantu?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleFeedback(msg, 'correct')}
                          aria-pressed={msg.feedback === 'correct'}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors cursor-pointer ${
                            msg.feedback === 'correct'
                              ? 'bg-[#2D6A4F] border-[#2D6A4F] text-[#FFFFFF]'
                              : isDark
                                ? 'border-white/15 hover:bg-white/10 text-[#C8D4CB]'
                                : 'border-black/10 hover:bg-black/5 text-[#57534E]'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span>Benar</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleFeedback(msg, 'incorrect')}
                          aria-pressed={msg.feedback === 'incorrect'}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors cursor-pointer ${
                            msg.feedback === 'incorrect'
                              ? 'bg-[#E63C3A] border-[#E63C3A] text-[#FFFFFF]'
                              : isDark
                                ? 'border-white/15 hover:bg-white/10 text-[#C8D4CB]'
                                : 'border-black/10 hover:bg-black/5 text-[#57534E]'
                          }`}
                        >
                          <ThumbsDown className="w-3 h-3" />
                          <span>Salah</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {msg.feedback === 'incorrect' && (
                    <p className={`mt-1.5 text-[11px] ${mutedText}`}>
                      Terima kasih koreksinya. Coba ajukan ulang pertanyaan dengan kalimat atau nama alat yang lebih spesifik.
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isSending && (
          <div className="flex justify-start">
            <div className={`rounded-[20px] rounded-tl-[6px] border px-4 py-3 inline-flex items-center gap-1.5 ${bubbleAssistantSurface}`}>
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60 animate-bounce [animation-delay:240ms]" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <footer
        className={`shrink-0 px-3.5 pt-2.5 border-t backdrop-blur-md ${
          mode === 'mobile-sheet'
            ? 'pb-[max(0.75rem,env(safe-area-inset-bottom))]'
            : 'pb-3.5'
        } ${headerSurface}`}
      >
        {charCount >= 400 && (
          <div
            className={`mb-1.5 px-1 text-[11px] font-semibold flex items-center justify-between ${
              isOverLimit ? 'text-[#E63C3A]' : 'text-[#B47B15] dark:text-[#FCD34D]'
            }`}
          >
            <span>
              {isOverLimit
                ? 'Melebihi batas 500 karakter — gunakan Tambah Pesanan AI jika salin chat WA.'
                : 'Mendekati batas panjang pertanyaan'}
            </span>
            <span className="tabular-nums">
              {charCount}/{ASSISTANT_MAX_CHARS}
            </span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuestion(inputValue);
          }}
          className={`flex items-end gap-2 rounded-[22px] border px-3 py-2 ${
            isDark
              ? 'bg-white/8 border-white/15 focus-within:border-white/35'
              : 'bg-[#FFFFFF]/90 border-black/10 focus-within:border-[#0D2B2A]/45'
          }`}
        >
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void submitQuestion(inputValue);
              }
            }}
            placeholder="Tanya stok, tarif, rekap, atau resi..."
            aria-label="Tulis pertanyaan untuk Asisten Sabana"
            className={`flex-1 bg-transparent resize-none max-h-24 py-1.5 text-base lg:text-[13.5px] leading-snug focus:outline-none ${
              isDark ? 'placeholder:text-[#9DBAB8]' : 'placeholder:text-[#355452]'
            }`}
          />
          <button
            type="submit"
            disabled={isSending || !inputValue.trim()}
            aria-label="Kirim pertanyaan"
            className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isOverLimit
                ? 'bg-[#E63C3A] text-[#FFFFFF]'
                : isMountainGlass
                  ? 'bg-[#0D2B2A] text-[#F6F4F1] hover:brightness-110'
                  : isDark
                    ? 'bg-[#F4F2EE] text-[#111510]'
                    : 'bg-[#141414] text-[#FFFFFF]'
            }`}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        </form>
      </footer>
    </div>
  );

  if (mode === 'desktop-drawer') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Asisten AI Pegawai Sabana Adventure"
        className="fixed inset-0 z-[75] flex justify-end bg-black/40 backdrop-blur-[2px]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="w-full max-w-[430px] h-full shadow-2xl border-l border-white/20 overflow-hidden">
          {bodyContent}
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Asisten AI Pegawai Sabana Adventure"
      style={{
        bottom: 'calc(-1 * max(env(safe-area-inset-bottom, 0px), 48px))',
      }}
      className="fixed inset-x-0 top-0 z-[75] flex flex-col overflow-hidden"
    >
      <div className="w-full h-[100dvh] flex flex-col overflow-hidden">
        {bodyContent}
      </div>
    </div>
  );
};
