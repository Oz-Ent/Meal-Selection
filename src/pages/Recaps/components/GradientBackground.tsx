import type { CSSProperties, ReactNode } from 'react';
import { FireEmbers } from './FireEmbers';
import './GradientBackground.css';

const DEFAULT_BASE_COLOR = '#141416';
const DEFAULT_GRADIENT_COLORS = ['#3b82f6'];

export interface GradientBackgroundProps {
  /** One color or a list of colors for the bottom-border aura transitioning to transparency. */
  colors?: string | string[];
  /** Alias for `colors` when passing a single color or color array. */
  color?: string | string[];
  /** Constant dark grey background color (kept local to this component, not in index.css). */
  baseColor?: string;
  /** Controls whether the bottom gradient layers render (defaults to true). */
  active?: boolean;
  /** Enables autonomous breathing pulse on the bottom gradient. */
  pulse?: boolean;
  /** Spawns rising polygonal embers from the bottom edge when true. */
  ember?: boolean;
  /** Optional array of colors used for rising embers when `ember` is enabled. */
  emberColors?: string[];
  /** Uses min-h-screen when true (standalone page), or h-full when embedded in a stage. */
  fullViewport?: boolean;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  testId?: string;
}

function normalizeColors(input: string | string[] | undefined): string[] {
  const list = Array.isArray(input) ? input : typeof input === 'string' ? [input] : [];
  const cleaned = list.map((c) => c.trim()).filter(Boolean);
  return cleaned.length > 0 ? cleaned : DEFAULT_GRADIENT_COLORS;
}

function buildMultiStopEdge(palette: string[]): string {
  if (palette.length === 1) {
    return `linear-gradient(90deg, transparent 0%, ${palette[0]} 22%, ${palette[0]} 78%, transparent 100%)`;
  }
  const stops = palette
    .map((c, i) => `${c} ${Math.round((i / (palette.length - 1)) * 100)}%`)
    .join(', ');
  return `linear-gradient(90deg, ${stops})`;
}

/**
 * Constant dark-grey canvas with a layered, self-pulsing bottom-border glow
 * that diffuses from the configured color(s) smoothly into transparency.
 */
export function GradientBackground({
  colors,
  color,
  baseColor = DEFAULT_BASE_COLOR,
  active = true,
  pulse = true,
  ember = false,
  emberColors,
  fullViewport = true,
  children,
  className = '',
  style,
  testId = 'gradient-background',
}: GradientBackgroundProps) {
  const palette = normalizeColors(colors ?? color);
  const heightClass = fullViewport ? 'min-h-screen' : 'h-full';
  const primary = palette[0];
  const secondary = palette[1] ?? palette[0];
  const tertiary = palette[2] ?? secondary;

  // Multi-layered mesh gradient rising from the bottom border and fading cleanly into transparency
  const atmosphericMesh = active
    ? [
        `radial-gradient(ellipse 75% 58% at 50% 104%, ${primary} 0%, transparent 72%)`,
        `radial-gradient(ellipse 55% 48% at 22% 102%, ${secondary} 0%, transparent 70%)`,
        `radial-gradient(ellipse 55% 48% at 78% 102%, ${tertiary} 0%, transparent 70%)`,
      ].join(', ')
    : '';

  const rimGradient = active ? buildMultiStopEdge(palette) : '';

  return (
    <div
      data-testid={testId}
      data-gradient-colors={palette.join(',')}
      data-gradient-active={active ? 'true' : 'false'}
      className={`relative flex ${heightClass} w-full flex-col overflow-hidden text-white ${className}`}
      style={{ backgroundColor: baseColor, ...style }}
    >
      {active && (
        <>
          {/* Layer 1: Wide diffused atmospheric glow transitioning smoothly to transparency */}
          <div
            aria-hidden="true"
            data-testid="gradient-background-glow"
            className={`pointer-events-none absolute inset-x-[-10%] bottom-[-6%] h-[52%] blur-3xl ${pulse ? 'gb-pulse' : ''}`}
            style={{
              backgroundImage: atmosphericMesh,
              maskImage:
                'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.55) 38%, rgba(0,0,0,0.12) 72%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.55) 38%, rgba(0,0,0,0.12) 72%, rgba(0,0,0,0) 100%)',
            }}
          />

          {/* Layer 2: Secondary drifting bloom + bright bottom core fading to transparency */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-[4%] bottom-[-4%] h-[34%] blur-2xl ${pulse ? 'gb-orb-drift' : ''}`}
            style={{
              backgroundImage: `radial-gradient(ellipse 68% 72% at 50% 100%, ${secondary} 0%, ${primary} 36%, transparent 76%)`,
              maskImage:
                'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage:
                'linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.35) 55%, rgba(0,0,0,0) 100%)',
            }}
          />

          {/* Layer 3: Crisp luminous inner highlight along the bottom edge */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-14 blur-xl ${pulse ? 'gb-rim-pulse' : ''}`}
            style={{
              backgroundImage: rimGradient,
              maskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)',
              WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0) 100%)',
            }}
          />

          {/* Luminous bottom border lip */}
          <div
            aria-hidden="true"
            data-testid="gradient-background-rim"
            className={`pointer-events-none absolute inset-x-0 bottom-0 h-[3px] blur-[1.5px] ${pulse ? 'gb-rim-pulse' : ''}`}
            style={{ backgroundImage: rimGradient }}
          />
        </>
      )}

      {ember && <FireEmbers colors={emberColors} />}

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

export default GradientBackground;
