import { useEffect, useState } from 'react';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const canAnimate = () =>
  !prefersReducedMotion() &&
  typeof window !== 'undefined' &&
  typeof window.requestAnimationFrame === 'function';

/**
 * Animated number that eases from 0 to `target`.
 * Shows the final value straight away when motion is reduced or rAF is missing.
 */
export function useCountUp(
  target: number,
  { duration = 1600, delay = 0 }: { duration?: number; delay?: number } = {},
): number {
  const [value, setValue] = useState(0);
  const animate = canAnimate();

  useEffect(() => {
    if (!animate) return;
    let frame = 0;
    let startedAt: number | null = null;
    const tick = (now: number) => {
      if (startedAt === null) startedAt = now + delay;
      const progress = Math.min(1, Math.max(0, (now - startedAt) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(target * eased);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [animate, target, duration, delay]);

  return animate ? value : target;
}

/** Flips to true after `ms` — used to stage multi-beat reveals inside a scene. */
export function useAfter(ms: number, enabled = true): boolean {
  const [done, setDone] = useState(false);
  const instant = prefersReducedMotion();

  useEffect(() => {
    if (!enabled || instant) return;
    const timer = window.setTimeout(() => setDone(true), ms);
    return () => window.clearTimeout(timer);
  }, [ms, enabled, instant]);

  if (!enabled) return false;
  return instant || done;
}

/** Tiny haptic tick on phones that support it. Silently ignored everywhere else. */
export function buzz(pattern: number | number[] = 18): void {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    // Browsers reject vibration before the first real tap; skip instead of logging an error
    const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
      .userActivation;
    if (!activation || activation.hasBeenActive) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* vibration is a nice-to-have */
  }
}
