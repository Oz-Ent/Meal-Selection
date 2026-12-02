import type { CSSProperties, ReactNode } from 'react';
import type { RecapSlideCard } from '../../../api/Services/TasteProfileServices';
import { getRankBadgeMeta } from '../recapUtils';
import type { ScenePalette } from './palettes';
import { useCountUp } from './hooks';
import { formatCount, seeded } from './wrappedData';

/* ------------------------------------------------------------------
 * Scene shell — full-bleed background, woven bands, safe padding
 * ------------------------------------------------------------------ */

export function SceneShell({
  palette,
  children,
  background,
  className = '',
  testId,
  hideWeave = false,
}: {
  palette: ScenePalette;
  children: ReactNode;
  background?: string;
  className?: string;
  testId?: string;
  hideWeave?: boolean;
}) {
  return (
    <div
      data-testid={testId}
      className={`wr-scene-in relative flex h-full w-full flex-col overflow-hidden ${className}`}
      style={{ background: background ?? palette.bg, color: palette.ink }}
    >
      {!hideWeave && <WeaveBand colors={palette.weave} position="bottom" />}
      <div className="relative z-10 flex h-full w-full flex-col items-center justify-center-safe overflow-y-auto px-6 pb-16 pt-20 text-center [scrollbar-width:none]">
        {children}
      </div>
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
      className="wr-rise mb-3 text-[11px] font-bold uppercase tracking-[0.28em] sm:text-xs"
      style={{ animationDelay: `${delay}ms`, color }}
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

export function RankChip({
  slide,
  palette,
  delay = 0,
}: {
  slide: RecapSlideCard;
  palette: ScenePalette;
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
      className="wr-pop mt-5 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold uppercase tracking-wider sm:text-sm"
      style={{
        animationDelay: `${delay}ms`,
        background: palette.ink,
        color: palette.bg,
      }}
      data-testid="wrapped-rank-chip"
    >
      {meta?.isFirstPlace ? '👑' : meta?.isTopThree ? '🏅' : '📍'} {label}
    </div>
  );
}

/* ------------------------------------------------------------------
 * Confetti — seeded so layouts are stable, CSS-only so it's cheap
 * ------------------------------------------------------------------ */

export function Confetti({
  colors,
  count = 42,
  loop = false,
  glyphs,
}: {
  colors: string[];
  count?: number;
  loop?: boolean;
  glyphs?: string[];
}) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {Array.from({ length: count }).map((_, i) => {
        const left = seeded(i, 1) * 100;
        const delay = seeded(i, 2) * (loop ? 3.5 : 0.9);
        const duration = 2.4 + seeded(i, 3) * 2.2;
        const drift = (seeded(i, 4) - 0.5) * 140;
        const rot = 360 + seeded(i, 5) * 720;
        const size = glyphs ? 18 + seeded(i, 6) * 18 : 6 + seeded(i, 6) * 8;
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
