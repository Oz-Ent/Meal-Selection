import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { prefersReducedMotion } from '../wrapped/hooks';
import { seeded } from '../wrapped/wrappedData';

interface EmberParticle {
  id: number;
  leftPct: number;
  bottomPx: number;
  size: number;
  blurPx: number;
  color: string;
  polygon: string;
  lifetimeMs: number;
  delayMs: number;
  driftX: number;
  swayX: number;
  riseVh: number;
  rotDeg: number;
  peakOpacity: number;
}

const EMBER_COLORS = ['#FFF3B0', '#FDE047', '#FDBA74', '#FB923C', '#F97316', '#FF3B1F'];

const EMBER_POLYGONS = [
  '10,1 18,6 15,17 5,18 2,9',
  '9,2 17,4 19,12 12,19 3,14 4,6',
  '6,1 16,3 19,11 13,18 2,15',
  '11,1 18,8 14,18 6,19 1,10 5,3',
  '8,2 19,5 16,15 8,19 2,12',
  '10,1 17,5 18,14 9,19 2,13 4,4',
];

const MAX_ACTIVE_EMBERS = 28;
const INITIAL_EMBERS = 14;
const SPAWN_INTERVAL_MS = 260;

function createEmber(id: number, isInitial: boolean, colors: string[]): EmberParticle {
  const palette = colors.length > 0 ? colors : EMBER_COLORS;
  const lifetimeMs = Math.round(3800 + seeded(id, 3) * 4200);
  // Pre-seed initial embers mid-ascent so the scene feels alive right away
  const delayMs = isInitial ? -Math.round(seeded(id, 11) * lifetimeMs * 0.72) : 0;

  return {
    id,
    leftPct: 3 + seeded(id, 1) * 94,
    bottomPx: isInitial ? -10 : -14 - seeded(id, 13) * 14,
    size: 4 + seeded(id, 2) * 6,
    blurPx: 0.7 + seeded(id, 4) * 1.6,
    color: palette[Math.floor(seeded(id, 5) * palette.length) % palette.length],
    polygon:
      EMBER_POLYGONS[Math.floor(seeded(id, 6) * EMBER_POLYGONS.length) % EMBER_POLYGONS.length],
    lifetimeMs,
    delayMs,
    swayX: (seeded(id, 7) - 0.5) * 44,
    driftX: (seeded(id, 8) - 0.5) * 76,
    riseVh: 82 + seeded(id, 9) * 28,
    rotDeg: (seeded(id, 10) - 0.5) * 260,
    peakOpacity: 0.6 + seeded(id, 12) * 0.35,
  };
}

function buildInitialEmbers(reducedMotion: boolean, colors: string[]): EmberParticle[] {
  const count = reducedMotion ? 8 : INITIAL_EMBERS;
  return Array.from({ length: count }, (_, idx) => createEmber(idx + 1, true, colors));
}

export interface FireEmbersProps {
  className?: string;
  colors?: string[];
  testId?: string;
}

/** Spawns tiny blurred polygonal fire embers that float upward, fade over their lifetime, and despawn. */
export function FireEmbers({
  className = '',
  colors = EMBER_COLORS,
  testId = 'wrapped-spice-embers',
}: FireEmbersProps) {
  const reducedMotion = prefersReducedMotion();
  const nextIdRef = useRef(INITIAL_EMBERS + 1);
  const cleanupTimersRef = useRef<Map<number, number>>(new Map());
  const colorsRef = useRef(colors);
  const [embers, setEmbers] = useState<EmberParticle[]>(() =>
    buildInitialEmbers(reducedMotion, colors),
  );

  useEffect(() => {
    colorsRef.current = colors;
  }, [colors]);

  const despawnEmber = useCallback((id: number) => {
    const existingTimer = cleanupTimersRef.current.get(id);
    if (existingTimer !== undefined) {
      window.clearTimeout(existingTimer);
      cleanupTimersRef.current.delete(id);
    }
    setEmbers((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const scheduleCleanup = useCallback(
    (ember: EmberParticle) => {
      if (cleanupTimersRef.current.has(ember.id)) return;
      const remainingMs = Math.max(200, ember.lifetimeMs + ember.delayMs);
      const timer = window.setTimeout(() => {
        despawnEmber(ember.id);
      }, remainingMs + 160);
      cleanupTimersRef.current.set(ember.id, timer);
    },
    [despawnEmber],
  );

  useEffect(() => {
    if (reducedMotion) return;

    embers.forEach((ember) => scheduleCleanup(ember));
  }, [embers, reducedMotion, scheduleCleanup]);

  useEffect(() => {
    const timers = cleanupTimersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const intervalId = window.setInterval(() => {
      const id = nextIdRef.current;
      nextIdRef.current += 1;
      const fresh = createEmber(id, false, colorsRef.current);
      setEmbers((prev) => {
        if (prev.length >= MAX_ACTIVE_EMBERS) return prev;
        return [...prev, fresh];
      });
    }, SPAWN_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [reducedMotion]);

  return (
    <div
      aria-hidden="true"
      data-testid={testId}
      className={`pointer-events-none absolute inset-0 z-20 overflow-hidden ${className}`}
    >
      {embers.map((ember) => {
        const style = {
          left: `${ember.leftPct}%`,
          bottom: reducedMotion ? `${12 + seeded(ember.id, 14) * 72}%` : `${ember.bottomPx}px`,
          width: ember.size,
          height: ember.size,
          filter: `blur(${ember.blurPx.toFixed(2)}px) drop-shadow(0 0 ${Math.round(ember.size * 0.9)}px ${ember.color})`,
          '--wr-ember-dur': `${ember.lifetimeMs}ms`,
          '--wr-ember-delay': `${ember.delayMs}ms`,
          '--wr-ember-sway': `${ember.swayX.toFixed(1)}px`,
          '--wr-ember-drift': `${ember.driftX.toFixed(1)}px`,
          '--wr-ember-rise': `-${ember.riseVh.toFixed(1)}vh`,
          '--wr-ember-rot': `${ember.rotDeg.toFixed(0)}deg`,
          '--wr-ember-opacity': ember.peakOpacity.toFixed(2),
        } as CSSProperties;

        return (
          <svg
            key={ember.id}
            viewBox="0 0 20 20"
            data-testid="wrapped-spice-ember"
            onAnimationEnd={reducedMotion ? undefined : () => despawnEmber(ember.id)}
            className={`absolute will-change-transform ${reducedMotion ? 'opacity-50' : 'wr-ember'}`}
            style={style}
          >
            <polygon points={ember.polygon} fill={ember.color} />
          </svg>
        );
      })}
    </div>
  );
}
