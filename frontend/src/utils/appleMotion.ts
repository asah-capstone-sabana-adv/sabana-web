import { useCallback, useEffect, useRef } from 'react';
import { animate, useMotionValue, useReducedMotion, type MotionValue } from 'motion/react';

/**
 * Preset spring standar Apple (critically damped, tanpa overshoot).
 */
export const APPLE_SPRING_DEFAULT = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.38,
};

/**
 * Preset spring untuk bottom sheet saat dilepas dengan momentum.
 */
export const APPLE_SPRING_SHEET = {
  type: 'spring' as const,
  bounce: 0.12,
  duration: 0.36,
};

/**
 * Memproyeksikan titik henti akhir dari kecepatan lepas (px/s) menggunakan
 * rumus peluruhan eksponensial Apple WWDC (Designing Fluid Interfaces).
 */
export function projectMomentum(
  initialVelocityPxPerSec: number,
  decelerationRate = 0.996
): number {
  if (!Number.isFinite(initialVelocityPxPerSec) || decelerationRate >= 1 || decelerationRate <= 0) {
    return 0;
  }
  return ((initialVelocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate);
}

/**
 * Memberikan tahanan progresif (rubber-banding) saat elemen ditarik melewati batas.
 */
export function rubberbandOffset(
  overshoot: number,
  dimension = 320,
  constant = 0.55
): number {
  if (!Number.isFinite(overshoot) || dimension <= 0) return 0;
  return (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));
}

/**
 * Memberikan haptic feedback ringan pada momen bermakna (jika didukung perangkat
 * dan user tidak mengaktifkan prefers-reduced-motion).
 */
export function triggerHaptic(durationMs = 8): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  if (typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(durationMs);
    } catch {
      // Ignore vibration errors in restricted browsers
    }
  }
}

/**
 * Menentukan apakah bottom sheet harus menutup berdasarkan posisi + proyeksi momentum.
 */
export function shouldDismissSheet(
  currentY: number,
  velocityPxPerSec: number,
  closeThresholdY = 140
): boolean {
  const projectedY = currentY + projectMomentum(velocityPxPerSec, 0.996);
  return projectedY > closeThresholdY;
}

export interface UseDraggableSheetOptions {
  isOpen: boolean;
  onClose: () => void;
  closeThresholdY?: number;
  dismissDistanceY?: number;
}

export interface UseDraggableSheetResult {
  y: MotionValue<number>;
  handlePointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  handlePointerUp: (e: React.PointerEvent<HTMLElement>) => void;
  handlePointerCancel: (e: React.PointerEvent<HTMLElement>) => void;
}

/**
 * Hook drag-to-dismiss 1:1 untuk bottom sheet yang interruptible, mendukung
 * rubber-banding ke atas, proyeksi momentum, dan velocity handoff ke spring.
 */
export function useDraggableSheet({
  isOpen,
  onClose,
  closeThresholdY = 135,
  dismissDistanceY = 480,
}: UseDraggableSheetOptions): UseDraggableSheetResult {
  const prefersReduced = useReducedMotion();
  const y = useMotionValue(0);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startPointerY: number;
    startSheetY: number;
    history: Array<{ y: number; t: number }>;
    velocity: number;
  }>({
    active: false,
    startPointerY: 0,
    startSheetY: 0,
    history: [],
    velocity: 0,
  });

  useEffect(() => {
    if (isOpen) {
      animRef.current?.stop();
      y.set(0);
      dragRef.current.active = false;
      dragRef.current.velocity = 0;
    }
  }, [isOpen, y]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (prefersReduced) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('button, a, input, select, textarea')) return;

      animRef.current?.stop();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      dragRef.current = {
        active: true,
        startPointerY: e.clientY,
        startSheetY: y.get(),
        history: [{ y: e.clientY, t: performance.now() }],
        velocity: 0,
      };
    },
    [prefersReduced, y]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      const state = dragRef.current;
      if (!state.active) return;

      const rawY = state.startSheetY + (e.clientY - state.startPointerY);
      const nextY = rawY < 0 ? rubberbandOffset(rawY, 300, 0.55) : rawY;
      y.set(nextY);

      const now = performance.now();
      state.history.push({ y: e.clientY, t: now });
      if (state.history.length > 5) state.history.shift();
      if (state.history.length >= 2) {
        const first = state.history[0];
        const last = state.history[state.history.length - 1];
        const dt = (last.t - first.t) / 1000;
        if (dt > 0.005) {
          state.velocity = (last.y - first.y) / dt;
        }
      }
    },
    [y]
  );

  const finishDrag = useCallback(() => {
    const state = dragRef.current;
    if (!state.active) return;
    state.active = false;

    const currentY = y.get();
    if (shouldDismissSheet(currentY, state.velocity, closeThresholdY)) {
      triggerHaptic(8);
      animRef.current = animate(y, dismissDistanceY, {
        ...APPLE_SPRING_DEFAULT,
        velocity: state.velocity,
        onComplete: () => {
          onClose();
        },
      });
    } else {
      animRef.current = animate(y, 0, {
        ...APPLE_SPRING_SHEET,
        velocity: state.velocity,
      });
    }
  }, [closeThresholdY, dismissDistanceY, onClose, y]);

  return {
    y,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp: finishDrag,
    handlePointerCancel: finishDrag,
  };
}
