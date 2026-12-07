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
          'radial-gradient(circle at 28% 22%, rgba(255,255,255,0.94) 0%, rgba(231,225,206,0.82) 19%, transparent 46%), radial-gradient(circle at 78% 84%, rgba(155,160,42,0.50) 0%, transparent 48%), radial-gradient(circle at 46% 48%, #666533 0%, #39423D 56%, #181E1B 100%)',
        boxShadow:
          size === 'lg'
            ? 'inset -4px -6px 12px rgba(18,22,20,0.68), inset 3px 4px 10px rgba(255,255,255,0.70), 0 12px 28px rgba(57,66,61,0.34)'
            : 'inset -2px -3px 6px rgba(18,22,20,0.62), inset 1.5px 2px 5px rgba(255,255,255,0.70), 0 4px 12px rgba(57,66,61,0.28)',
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
