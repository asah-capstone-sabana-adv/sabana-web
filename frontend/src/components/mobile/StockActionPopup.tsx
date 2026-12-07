import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  STOCK_ANIM_DURATION_MS,
  STOCK_ANIM_EASE,
  STOCK_TONE_TOKENS,
  type StockActionAnimSpec,
  type StockAnimActionKey,
} from '../../utils/stockActionAnimation';

export interface ActiveStockAnimState {
  seq: number;
  spec: StockActionAnimSpec;
  ticket: string;
}

interface StockActionPopupProps {
  anim: ActiveStockAnimState | null;
  isDark: boolean;
  reducedMotion: boolean;
}

function StockSceneSvg({
  actionKey,
  isDark,
  reducedMotion,
}: {
  actionKey: StockAnimActionKey;
  isDark: boolean;
  reducedMotion: boolean;
}) {
  const ease = STOCK_ANIM_EASE;

  switch (actionKey) {
    case 'kotorToCuci':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path
            d="M12 46C18 43 24 49 32 46C40 43 46 49 52 46"
            stroke="#0284C7"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <motion.g
            initial={reducedMotion ? false : { x: -6 }}
            animate={reducedMotion ? { x: 0 } : { x: [-6, 4, 0] }}
            transition={{ duration: reducedMotion ? 0 : 0.42, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <rect
              x="18"
              y="29"
              width="28"
              height="14"
              rx="7"
              fill={isDark ? '#0C4A6E' : '#E0F2FE'}
              stroke="#0284C7"
              strokeWidth="1.8"
            />
            <path
              d="M24 34H38"
              stroke="#0284C7"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.65"
            />
          </motion.g>
          <motion.g
            initial={reducedMotion ? false : { opacity: 0, y: 6, scale: 0.75 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.36, delay: reducedMotion ? 0 : 0.08, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <circle
              cx="24"
              cy="21"
              r="4"
              fill={isDark ? '#164E63' : '#F0F9FF'}
              stroke="#0284C7"
              strokeWidth="1.6"
            />
          </motion.g>
          <motion.g
            initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.75 }}
            animate={{ opacity: 0.9, y: 0, scale: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.42, delay: reducedMotion ? 0 : 0.14, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <circle
              cx="41"
              cy="18"
              r="5"
              fill={isDark ? '#164E63' : '#F0F9FF'}
              stroke="#0284C7"
              strokeWidth="1.6"
            />
          </motion.g>
        </svg>
      );

    case 'rusakToPerbaiki':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <motion.g
            initial={reducedMotion ? false : { rotate: -35 }}
            animate={{ rotate: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.42, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <polygon
              points="32,20 42,26 42,38 32,44 22,38 22,26"
              fill={isDark ? '#451A03' : '#FEF3C7'}
              stroke="#D97706"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <circle cx="32" cy="32" r="4.5" stroke="#D97706" strokeWidth="1.6" />
          </motion.g>
          <motion.g
            initial={reducedMotion ? false : { rotate: -28 }}
            animate={reducedMotion ? { rotate: 0 } : { rotate: 7 }}
            transition={{ duration: reducedMotion ? 0 : 0.42, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: '70% 30%' }}
          >
            <path
              d="M44 17C41.8 16.2 39.2 16.9 37.8 18.8C36.7 20.3 36.5 22.2 37.2 23.9L23.5 37.6C22 37.3 20.4 37.8 19.3 38.9C17.8 40.4 17.7 42.8 19 44.5L22 41.5L24.5 44L21.5 47C23.2 48.2 25.6 48 27.1 46.5C28.2 45.4 28.7 43.8 28.3 42.2L42 28.5C43.7 29.2 45.7 28.9 47.1 27.5C48.7 25.9 49.1 23.3 47.9 21.2L44.2 24.9L40.8 21.5L44 17Z"
              fill="#D97706"
              stroke={isDark ? '#FEF3C7' : '#78350F'}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </motion.g>
        </svg>
      );

    case 'cuciToReady':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="19"
            fill={isDark ? '#2B2F1D' : '#F3F4EA'}
            stroke={isDark ? '#9BA02A' : '#666533'}
            strokeWidth="1.8"
          />
          <motion.path
            d="M23.5 32.5L29.2 38.2L41 26.2"
            stroke={isDark ? '#9BA02A' : '#666533'}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reducedMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.38, delay: reducedMotion ? 0 : 0.06, ease }}
          />
        </svg>
      );

    case 'perbaikiToReady':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <path
            d="M32 13L47 19V31.5C47 41.2 40.5 48.8 32 52C23.5 48.8 17 41.2 17 31.5V19L32 13Z"
            fill={isDark ? '#2B2F1D' : '#F3F4EA'}
            stroke={isDark ? '#9BA02A' : '#666533'}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <motion.path
            d="M24.5 32L29.6 37.2L40.2 26.5"
            stroke={isDark ? '#9BA02A' : '#666533'}
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={reducedMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: reducedMotion ? 0 : 0.38, delay: reducedMotion ? 0 : 0.06, ease }}
          />
        </svg>
      );

    case 'markDirtyToWash':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <circle cx="24" cy="45" r="2.8" fill="#D97706" opacity="0.45" />
          <circle cx="34" cy="46.5" r="3.4" fill="#D97706" opacity="0.35" />
          <motion.g
            initial={reducedMotion ? false : { x: -7, rotate: -6 }}
            animate={reducedMotion ? { x: 0, rotate: 0 } : { x: [-7, 5, 0], rotate: [-6, 4, 0] }}
            transition={{ duration: reducedMotion ? 0 : 0.4, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: '75% 25%' }}
          >
            <path
              d="M41 16L47 22L32 37L26 31L41 16Z"
              fill={isDark ? '#78350F' : '#FEF3C7'}
              stroke="#D97706"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path
              d="M26 31L32 37L25 44C22.5 43.2 19.5 40.2 18.8 37.8L26 31Z"
              fill="#FDE68A"
              stroke="#D97706"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
          </motion.g>
        </svg>
      );

    case 'markDamagedToRepair':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <motion.g
            initial={reducedMotion ? false : { x: -2 }}
            animate={reducedMotion ? { x: 0 } : { x: [-2, 2, 0] }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <path
              d="M32 15L50 46H14L32 15Z"
              fill={isDark ? '#450A0A' : '#FEE2E2'}
              stroke="#DC2626"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M32 26V35" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="32" cy="40.5" r="1.6" fill="#DC2626" />
          </motion.g>
        </svg>
      );

    case 'afkirKotor':
    case 'afkirRusak':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <motion.g
            initial={reducedMotion ? false : { opacity: 1, y: -6 }}
            animate={reducedMotion ? { opacity: 0.4, y: 4 } : { opacity: 0.2, y: 8 }}
            transition={{ duration: reducedMotion ? 0 : 0.46, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <rect
              x="27"
              y="17"
              width="10"
              height="10"
              rx="2"
              fill={isDark ? '#7F1D1D' : '#FECACA'}
              stroke="#DC2626"
              strokeWidth="1.6"
            />
          </motion.g>
          <motion.g
            initial={reducedMotion ? false : { rotate: 0, y: 0 }}
            animate={reducedMotion ? { rotate: 0, y: 0 } : { rotate: [0, -20, 0], y: [0, -2, 0] }}
            transition={{ duration: reducedMotion ? 0 : 0.46, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: '20% 80%' }}
          >
            <path d="M19 27H45" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M28 23.5H36" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          </motion.g>
          <path
            d="M22 30H42L40.3 48.5C40.1 49.9 38.9 51 37.5 51H26.5C25.1 51 23.9 49.9 23.7 48.5L22 30Z"
            fill={isDark ? '#450A0A' : '#FEE2E2'}
            stroke="#DC2626"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'assetIncrement':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <motion.g
            initial={reducedMotion ? false : { opacity: 0.6, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.34, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <path
              d="M32 15L47 22.5V41.5L32 49L17 41.5V22.5L32 15Z"
              fill={isDark ? '#2B2F1D' : '#F3F4EA'}
              stroke={isDark ? '#9BA02A' : '#666533'}
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M17 22.5L32 30L47 22.5M32 30V49"
              stroke={isDark ? '#9BA02A' : '#666533'}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M46 14V20M43 17H49" stroke={isDark ? '#9BA02A' : '#666533'} strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        </svg>
      );

    case 'assetDecrement':
      return (
        <svg className="w-16 h-16" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <motion.g
            initial={reducedMotion ? false : { opacity: 0.6, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.34, ease }}
            style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
          >
            <path
              d="M32 15L47 22.5V41.5L32 49L17 41.5V22.5L32 15Z"
              fill={isDark ? '#450A0A' : '#FEE2E2'}
              stroke="#DC2626"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M17 22.5L32 30L47 22.5M32 30V49"
              stroke="#DC2626"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path d="M43 17H49" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
          </motion.g>
        </svg>
      );
  }
}

export const StockActionPopup: React.FC<StockActionPopupProps> = ({
  anim,
  isDark,
  reducedMotion,
}) => {
  const toneTokens = anim ? STOCK_TONE_TOKENS[anim.spec.tone] : null;

  const cardClass = isDark
    ? 'bg-[#112428]/96 border-white/14 text-[#EEF6F5] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_rgba(0,0,0,0.45)]'
    : 'bg-[#FFFFFF]/96 border-white/80 text-[#141414] shadow-[0_12px_30px_rgba(10,30,29,0.14)]';

  const ticketClass = isDark
    ? 'bg-white/[0.06] border-white/10 text-[#9FB3AF]'
    : 'bg-[#F5F2EC] border-black/8 text-[#4A463F]';

  return (
    <AnimatePresence initial={false}>
      {anim && toneTokens && (
        <motion.div
          key="stock-popup-scrim"
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.14 : 0.18, ease: STOCK_ANIM_EASE }}
          className={`fixed inset-0 z-40 pointer-events-none flex items-center justify-center p-6 ${
            isDark ? 'bg-black/22' : 'bg-black/10'
          }`}
        >
          <motion.div
            key={anim.seq}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: reducedMotion ? 0.16 : 0.26,
              ease: STOCK_ANIM_EASE,
            }}
            className={`relative w-full max-w-[264px] overflow-hidden rounded-[20px] border backdrop-blur-xl px-5 py-4 text-center space-y-2.5 ${cardClass}`}
          >
            <div className="flex justify-center">
              <StockSceneSvg
                actionKey={anim.spec.key}
                isDark={isDark}
                reducedMotion={reducedMotion}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-[15px] font-semibold leading-snug">
                {anim.spec.title}
              </div>
              <div
                className={`inline-flex items-center px-2.5 py-1 rounded-[8px] border font-mono text-[11.5px] tabular-nums ${ticketClass}`}
              >
                {anim.ticket}
              </div>
            </div>

            <div className={`absolute bottom-0 inset-x-0 h-[2px] ${isDark ? 'bg-white/10' : 'bg-black/6'}`}>
              <motion.div
                key={`bar-${anim.seq}`}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: STOCK_ANIM_DURATION_MS / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left center' }}
                className={`h-full w-full ${toneTokens.bar}`}
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
