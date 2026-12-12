import type { CSSProperties, ReactNode } from 'react';
import { FireEmbers } from './FireEmbers';
import './GradientBackground.css';

const DEFAULT_BASE_COLOR = '#141416';
const DEFAULT_GRADIENT_COLORS = ['#fb923c', '#ec4899', '#a855f7', '#06b6d4'];

export interface GradientBackgroundProps {
  /** One color or a list of colors for the bottom-border aura transitioning to transparency. */
  colors?: string | string[];
  /** Alias for `colors` when passing a single color or color array. */
  color?: string | string[];
  /** Constant dark grey background color (kept local to this component, not in index.css). */
  baseColor?: string;
  /** Controls whether the bottom gradient layer renders (defaults to true). */
  active?: boolean;
  /** Enables slow ambient breathing & drift on the bottom gradient. */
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

function buildAmbientRadialMesh(palette: string[]): string {
  const stops = palette.map((c, index) => {
    const pct = palette.length === 1 ? 0 : Math.round((index / (palette.length - 1)) * 58);
    return `${c} ${pct}%`;
  });
  return `radial-gradient(ellipse 80% 95% at 50% 96%, ${stops.join(', ')}, transparent 82%)`;
}

function buildPulseOverlay(palette: string[]): string {
  const accent = palette[palette.length - 1] ?? palette[0];
  return `radial-gradient(ellipse 52% 82% at 50% 90%, rgba(255, 255, 255, 0.92) 0%, ${accent} 38%, transparent 72%)`;
}

/**
 * Constant dark-grey canvas with a subtle, softly blurred concentric bottom radial gradient
 * and a gentle drifting luminous overlay behind the recap content.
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
  const ambientMesh = active ? buildAmbientRadialMesh(palette) : '';
  const pulseOverlay = active ? buildPulseOverlay(palette) : '';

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
          <div
            aria-hidden="true"
            data-testid="gradient-background-glow"
            className={`pointer-events-none absolute -inset-x-8 -bottom-4 z-0 h-[102px] sm:h-[115px] opacity-70 blur-[24px] ${pulse ? 'gb-pulse' : ''}`}
            style={{ backgroundImage: ambientMesh }}
          />
          <div
            aria-hidden="true"
            data-testid="gradient-background-overlay"
            className={`pointer-events-none absolute -inset-x-8 -bottom-3 z-0 h-[90px] sm:h-[102px] opacity-80 mix-blend-overlay blur-[22px] ${pulse ? 'gb-overlay-drift' : ''}`}
            style={{ backgroundImage: pulseOverlay }}
          />
        </>
      )}

      {ember && <FireEmbers colors={emberColors} />}

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

export default GradientBackground;
