import React from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface SabanaAiOrbProps {
  size?: 'xs' | 'sm' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SabanaAiOrbProps['size']>, string> = {
  xs: 'w-6 h-6',
  sm: 'w-7 h-7',
  lg: 'w-14 h-14',
};

/**
 * Orb kaca emerald 3D untuk identitas visual Asisten Sabana.
 */
export const SabanaAiOrb: React.FC<SabanaAiOrbProps> = ({
  size = 'lg',
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const animatePulse = size === 'lg' && !prefersReduced;

  return (
    <motion.div
      aria-hidden="true"
      animate={animatePulse ? { scale: [1, 1.045, 1] } : undefined}
      transition={
        animatePulse
          ? { duration: 4, repeat: Infinity, ease: 'easeInOut' }
          : undefined
      }
      style={{
        background:
          'radial-gradient(circle at 32% 28%, rgba(255,255,255,0.92) 0%, rgba(167,243,208,0.75) 18%, rgba(31,122,114,0.92) 56%, rgba(8,38,36,0.98) 100%)',
        boxShadow:
          size === 'lg'
            ? 'inset -4px -6px 12px rgba(6,26,25,0.55), inset 3px 4px 10px rgba(255,255,255,0.65), 0 12px 28px rgba(31,122,114,0.34)'
            : 'inset -2px -3px 6px rgba(6,26,25,0.5), inset 1.5px 2px 5px rgba(255,255,255,0.65), 0 4px 12px rgba(31,122,114,0.28)',
      }}
      className={`relative rounded-full shrink-0 overflow-hidden ${SIZE_CLASSES[size]} ${className}`}
    >
      <span
        className="pointer-events-none absolute top-[14%] left-[22%] w-[34%] h-[20%] rounded-full"
        style={{
          background: 'radial-gradient(ellipse, rgba(255,255,255,0.88), transparent)',
          transform: 'rotate(-22deg)',
        }}
      />
    </motion.div>
  );
};
