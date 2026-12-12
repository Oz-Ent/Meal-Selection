import { memo, type CSSProperties, type ReactNode } from 'react';
import type { RecapSlideCard } from '../../../api/Services/TasteProfileServices';
import { GradientBackground } from '../components/GradientBackground';
import { getRankBadgeMeta } from '../recapUtils';
import type { ScenePalette } from './palettes';
import { useCountUp } from './hooks';
import { formatCount, seeded } from './wrappedData';

/* ------------------------------------------------------------------
 * Scene shell — constant dark-grey surface with pulsing bottom gradient
 * ------------------------------------------------------------------ */

export function SceneShell({
  palette,
  children,
  className = '',
  testId,
  gradientActive = true,
  ember = false,
  emberColors,
}: {
  palette: ScenePalette;
  children: ReactNode;
  background?: string;
  className?: string;
  testId?: string;
  gradientActive?: boolean;
  ember?: boolean;
  emberColors?: string[];
  hideWeave?: boolean;
  bleed?: boolean;
}) {
  return (
    <GradientBackground
      colors={palette.gradient}
      baseColor={palette.bg}
      active={gradientActive}
      ember={ember}
      emberColors={emberColors}
      fullViewport={false}
      testId={testId}
      className={`wr-scene-in ${className}`}
      style={
        {
          color: palette.ink,
          '--color-recap-primary': palette.ink,
          '--color-recap-accent': palette.accent,
          '--color-recap-muted': palette.muted,
        } as CSSProperties
      }
    >
      <div className="relative z-10 flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden text-center">
        {children}
      </div>
    </GradientBackground>
  );
}

/** Optional centered, scrollable inner container for scenes that want centered card/stat layouts. */
export function SceneBody({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`flex h-full min-h-0 w-full flex-1 flex-col items-center justify-center-safe overflow-y-auto px-6 pb-16 pt-20 [scrollbar-width:none] ${className}`}
    >
      {children}
    </div>
  );
}

/** Kente-inspired woven strip. Pure CSS, drifts slowly. */
export function WeaveBand({
  colors,
  position,
  height = 14,
}: {
  colors: ScenePalette['weave'];
  position: 'top' | 'bottom';
  height?: number;
}) {
  const [a, b, c, d] = colors;
  return (
    <div
      aria-hidden="true"
      className="wr-kente pointer-events-none absolute inset-x-0 z-0"
      style={{
        [position]: 0,
        height,
        backgroundImage: `repeating-linear-gradient(90deg, ${a} 0 34px, ${d} 34px 40px, ${b} 40px 58px, ${d} 58px 64px, ${c} 64px 102px, ${b} 102px 110px, ${a} 110px 120px, ${d} 120px 126px, ${c} 126px 170px, ${b} 170px 176px, ${a} 176px 240px)`,
      }}
    />
  );
}

/* ------------------------------------------------------------------
 * Text helpers
 * ------------------------------------------------------------------ */

export function Kicker({
  children,
  delay = 0,
  color,
}: {
  children: ReactNode;
  delay?: number;
  color?: string;
}) {
  return (
    <p
      className="wr-rise mb-3 text-[11px] font-bold uppercase tracking-[0.28em] text-recap-accent sm:text-xs"
      style={{ animationDelay: `${delay}ms`, ...(color ? { color } : {}) }}
    >
      {children}
    </p>
  );
}

export function Rise({
  children,
  delay = 0,
  className = '',
  as: Tag = 'div',
  style,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'p' | 'h1' | 'h2' | 'span';
  style?: CSSProperties;
}) {
  return (
    <Tag className={`wr-rise ${className}`} style={{ animationDelay: `${delay}ms`, ...style }}>
      {children}
    </Tag>
  );
}

/** Big animated number. aria-label carries the final value for screen readers & tests. */
export function CountUp({
  value,
  delay = 0,
  duration = 1600,
  className = '',
  suffix = '',
  testId,
  style,
}: {
  value: number;
  delay?: number;
  duration?: number;
  className?: string;
  suffix?: string;
  testId?: string;
  style?: CSSProperties;
}) {
  const current = useCountUp(value, { delay, duration });
  const isInteger = Number.isInteger(value);
  const shown = isInteger ? formatCount(current) : current.toFixed(1);
  return (
    <span
      data-testid={testId}
      aria-label={`${isInteger ? formatCount(value) : value.toFixed(1)}${suffix}`}
      className={`tabular-nums ${className}`}
      style={style}
    >
      <span aria-hidden="true">
        {shown}
        {suffix}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------
 * Office placement chip
 * ------------------------------------------------------------------ */

export const RankChip = memo(function RankChip({
  slide,
  delay = 0,
}: {
  slide: RecapSlideCard;
  palette?: ScenePalette;
  delay?: number;
}) {
  const meta = getRankBadgeMeta(slide);
  const percentile =
    slide.percentile !== null && slide.percentile !== undefined
      ? `Top ${Math.max(1, Math.round(slide.percentile))}% in the office`
      : null;
  const label = meta ? meta.label : percentile;
  if (!label) return null;

  return (
    <div
      className="wr-pop mt-5 inline-flex items-center gap-2 rounded-full border border-zinc-400/50 bg-transparent px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white sm:text-sm"
      style={{ animationDelay: `${delay}ms` }}
      data-testid="wrapped-rank-chip"
    >
      {label}
    </div>
  );
});

/* ------------------------------------------------------------------
 * Confetti — seeded so layouts are stable, CSS-only so it's cheap
 * ------------------------------------------------------------------ */

export function Confetti({
  colors,
  count = 42,
  loop = false,
  glyphs,
  sizeRange,
}: {
  colors: string[];
  count?: number;
  loop?: boolean;
  glyphs?: string[];
  sizeRange?: [number, number];
}) {
  const [minSize, maxSize] = sizeRange ?? (glyphs ? [18, 36] : [6, 14]);
  const span = Math.max(0, maxSize - minSize);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {Array.from({ length: count }).map((_, i) => {
        const left = seeded(i, 1) * 100;
        const delay = seeded(i, 2) * (loop ? 3.5 : 0.9);
        const duration = 2.4 + seeded(i, 3) * 2.2;
        const drift = (seeded(i, 4) - 0.5) * 140;
        const rot = 360 + seeded(i, 5) * 720;
        const size = minSize + seeded(i, 6) * span;
        const style = {
          left: `${left}%`,
          top: 0,
          width: glyphs ? undefined : size,
          height: glyphs ? undefined : size * (seeded(i, 7) > 0.5 ? 1 : 2.2),
          fontSize: glyphs ? size : undefined,
          background: glyphs ? undefined : colors[i % colors.length],
          borderRadius: !glyphs && seeded(i, 8) > 0.6 ? '999px' : glyphs ? undefined : '2px',
          '--wr-delay': `${delay}s`,
          '--wr-dur': `${duration}s`,
          '--wr-drift': `${drift}px`,
          '--wr-rot': `${rot}deg`,
        } as CSSProperties;
        return (
          <span key={i} className={`absolute ${loop ? 'wr-fall' : 'wr-fall-once'}`} style={style}>
            {glyphs ? glyphs[i % glyphs.length] : null}
          </span>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------
 * Rotating sun-rays behind hero objects
 * ------------------------------------------------------------------ */

export function Rays({
  color,
  opacity = 0.18,
  size = 900,
}: {
  color: string;
  opacity?: number;
  size?: number;
}) {
  return (
    <div
      aria-hidden="true"
      className="wr-rays pointer-events-none absolute left-1/2 top-1/2 z-0 rounded-full"
      style={{
        width: size,
        height: size,
        opacity,
        transform: 'translate(-50%, -50%)',
        background: `repeating-conic-gradient(from 0deg, ${color} 0deg 9deg, transparent 9deg 18deg)`,
        maskImage: 'radial-gradient(circle, black 10%, transparent 68%)',
        WebkitMaskImage: 'radial-gradient(circle, black 10%, transparent 68%)',
      }}
    />
  );
}

/** Initials avatar used on twin / opposite scenes. */
export function Initials({
  name,
  bg,
  fg,
  size = 112,
}: {
  name: string | null | undefined;
  bg: string;
  fg: string;
  size?: number;
}) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length === 0
      ? '?'
      : parts.length === 1
        ? parts[0].slice(0, 2).toUpperCase()
        : `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (
    <div
      className="wr-display flex items-center justify-center rounded-full shadow-2xl"
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.38 }}
    >
      {initials}
    </div>
  );
}
