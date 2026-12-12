import { forwardRef, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import type {
  RecapPersonalityCohortItem,
  TastePersonality,
} from '../../../api/Services/TasteProfileServices';
import { getPersonalityBadgeMeta } from '../badges/personalityBadgeMeta';
import { getPersonalityTheme } from '../recapUtils';
import { prefersReducedMotion } from '../wrapped/hooks';
import { seeded } from '../wrapped/wrappedData';

export interface PersonalitySphereProps {
  /** Personality type code (e.g. "EXPLORER", "LOYALIST") */
  personality: TastePersonality | string;
  /** Display name shown inside the sphere */
  name?: string;
  /** Percentage value (0-100) that dictates the sphere's size */
  percentage: number;
  /** Highest percentage in the cohort, used to scale relative sizes (defaults to 100) */
  maxPercentage?: number;
  /** Minimum sphere diameter in px */
  minSize?: number;
  /** Maximum sphere diameter in px */
  maxSize?: number;
  /** Highlights this sphere as the viewer's personality */
  isUser?: boolean;
  /** Optional click handler (e.g. nudge) */
  onClick?: () => void;
  style?: CSSProperties;
  className?: string;
  testId?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function computeSphereDiameter(
  percentage: number,
  maxPercentage = 100,
  minSize = 100,
  maxSize = 200,
): number {
  const ratio = clamp(percentage / Math.max(1, maxPercentage), 0, 1);
  const eased = 0.72 * ratio + 0.28 * Math.sqrt(ratio);
  return Math.round(minSize + eased * (maxSize - minSize));
}

export const PersonalitySphere = forwardRef<HTMLDivElement, PersonalitySphereProps>(
  function PersonalitySphere(
    {
      personality,
      name,
      percentage,
      maxPercentage = 100,
      minSize = 100,
      maxSize = 200,
      isUser = false,
      onClick,
      style,
      className = '',
      testId,
    },
    ref,
  ) {
    const theme = getPersonalityTheme(personality);
    const badge = getPersonalityBadgeMeta(personality);
    const color = theme.primaryColor ?? badge.color;
    const displayName = name ?? theme.label;
    const size = computeSphereDiameter(percentage, maxPercentage, minSize, maxSize);
    const roundedPct = Math.round(percentage);

    const badgeSize = Math.round(size * 0.32);
    const nameFontSize = clamp(Math.round(size * 0.115), 10, 20);
    const pctFontSize = clamp(Math.round(size * 0.105), 10, 17);

    const selfCastShadow =
      'inset -10px -14px 24px rgba(0, 0, 0, 0.55), inset 4px 6px 12px rgba(255, 255, 255, 0.16)';

    const boxShadow = isUser ? `0 0 28px ${color}99, ${selfCastShadow}` : selfCastShadow;

    return (
      <div
        ref={ref}
        data-interactive={onClick ? '' : undefined}
        data-testid={testId ?? `personality-sphere-${String(personality).toLowerCase()}`}
        data-percentage={roundedPct}
        data-size={size}
        data-user={isUser ? 'true' : 'false'}
        onClick={onClick}
        className={`flex select-none flex-col items-center justify-center overflow-hidden rounded-full px-2 text-center text-white ${
          onClick ? 'cursor-pointer' : ''
        } ${className}`}
        style={{
          width: size,
          height: size,
          background: `radial-gradient(circle at 50% 90%, #141416 0%, #27272A 34%,  ${color} 100%)`,
          boxShadow,
          ...style,
        }}
      >
        {/* Broad spherical shine blended with overlay */}
        <span
          aria-hidden="true"
          data-testid="personality-sphere-shine"
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            background:
              'radial-gradient(circle at 28% 22%, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.25) 34%, rgba(255, 255, 255, 0) 64%)',
            mixBlendMode: 'overlay',
          }}
        />
        {/* Crisp top-left specular highlight blended with lighten */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-[15%] top-[9%] h-[22%] w-[42%] -rotate-12 rounded-full bg-white/30 blur-[2.5px]"
          style={{ mixBlendMode: 'lighten' }}
        />

        <img
          src={badge.image}
          alt={displayName}
          draggable={false}
          className="pointer-events-none relative z-10 object-contain"
          style={{ width: badgeSize, height: badgeSize }}
        />

        <span
          className="relative z-10 mt-0.5 max-w-[82%] break-words font-extrabold leading-tight tracking-tight"
          style={{ fontSize: nameFontSize }}
        >
          {displayName}
        </span>

        <span
          className="relative z-10 font-bold leading-tight text-white/90 tabular-nums"
          style={{ fontSize: pctFontSize }}
        >
          {roundedPct}%
        </span>

        {isUser && (
          <span className="relative z-10 mt-0.5 rounded-full bg-black/45 px-1.5 py-[1px] text-[8px] font-black uppercase tracking-widest text-white">
            You
          </span>
        )}
      </div>
    );
  },
);

interface SphereBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
}

const DEFAULT_SPACE = { width: 375, height: 480 };
const WALL_PADDING = 10;
const COLLISION_GAP = 3;

function resolveCollisions(bodies: SphereBody[], width: number, height: number) {
  for (let pass = 0; pass < 2; pass += 1) {
    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = a.r + b.r + COLLISION_GAP;

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq) || 0.001;
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          const invA = 1 / a.r;
          const invB = 1 / b.r;
          const invSum = invA + invB;

          a.x -= nx * overlap * (invA / invSum);
          a.y -= ny * overlap * (invA / invSum);
          b.x += nx * overlap * (invB / invSum);
          b.y += ny * overlap * (invB / invSum);

          if (pass === 0) {
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const velAlongNormal = rvx * nx + rvy * ny;
            if (velAlongNormal < 0) {
              const restitution = 0.72;
              const jImpulse = (-(1 + restitution) * velAlongNormal) / invSum;
              a.vx -= jImpulse * invA * nx;
              a.vy -= jImpulse * invA * ny;
              b.vx += jImpulse * invB * nx;
              b.vy += jImpulse * invB * ny;
            }
          }
        }
      }
    }

    for (const b of bodies) {
      const minX = WALL_PADDING + b.r;
      const maxX = Math.max(minX, width - WALL_PADDING - b.r);
      const minY = WALL_PADDING + b.r;
      const maxY = Math.max(minY, height - WALL_PADDING - b.r);

      if (b.x < minX) {
        b.x = minX;
        if (pass === 0) b.vx = Math.abs(b.vx) * 0.8;
      } else if (b.x > maxX) {
        b.x = maxX;
        if (pass === 0) b.vx = -Math.abs(b.vx) * 0.8;
      }
      if (b.y < minY) {
        b.y = minY;
        if (pass === 0) b.vy = Math.abs(b.vy) * 0.8;
      } else if (b.y > maxY) {
        b.y = maxY;
        if (pass === 0) b.vy = -Math.abs(b.vy) * 0.8;
      }
    }
  }
}

function buildInitialBodies(
  diameters: number[],
  width: number,
  height: number,
): SphereBody[] {
  const cx = width / 2;
  const cy = height / 2;

  const bodies: SphereBody[] = diameters.map((d, i) => {
    const r = d / 2;
    const angle = i * 2.39996;
    const spread = i === 0 ? 0 : 42 + Math.sqrt(i) * 48;
    return {
      x: cx + Math.cos(angle) * spread,
      y: cy + Math.sin(angle) * spread,
      vx: (seeded(i, 11) - 0.5) * 0.38,
      vy: (seeded(i, 23) - 0.5) * 0.38,
      r,
      phase: seeded(i, 37) * Math.PI * 2,
    };
  });

  for (let step = 0; step < 90; step += 1) {
    for (const b of bodies) {
      b.x += (cx - b.x) * 0.035;
      b.y += (cy - b.y) * 0.035;
    }
    resolveCollisions(bodies, width, height);
  }

  bodies.forEach((b, i) => {
    b.vx = (seeded(i, 11) - 0.5) * 0.36;
    b.vy = (seeded(i, 23) - 0.5) * 0.36;
  });

  return bodies;
}

export interface PersonalitySpheresProps {
  cohort: RecapPersonalityCohortItem[];
  className?: string;
}

export function PersonalitySpheres({ cohort, className = '' }: PersonalitySpheresProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sphereRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = useRef<SphereBody[]>([]);

  const [space, setSpace] = useState(DEFAULT_SPACE);

  const sorted = useMemo(
    () => [...cohort].sort((a, b) => b.percentage - a.percentage),
    [cohort],
  );
  const maxPct = useMemo(
    () => Math.max(1, ...sorted.map((item) => item.percentage)),
    [sorted],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSpace({ width: rect.width, height: rect.height });
      }
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const geoSpan = Math.sqrt(space.width * space.height);
  const minSize = clamp(Math.round(geoSpan * 0.21), 88, 150);
  const maxSize = clamp(Math.round(geoSpan * 0.4), 168, 280);

  const diameters = useMemo(
    () => sorted.map((item) => computeSphereDiameter(item.percentage, maxPct, minSize, maxSize)),
    [sorted, maxPct, minSize, maxSize],
  );

  const initialBodies = useMemo(
    () => buildInitialBodies(diameters, space.width, space.height),
    [diameters, space.width, space.height],
  );

  useEffect(() => {
    bodiesRef.current = initialBodies.map((b) => ({ ...b }));

    const applyPositions = () => {
      bodiesRef.current.forEach((b, i) => {
        const el = sphereRefs.current[i];
        if (el) {
          el.style.transform = `translate3d(${(b.x - b.r).toFixed(2)}px, ${(b.y - b.r).toFixed(2)}px, 0)`;
        }
      });
    };

    applyPositions();
    if (prefersReducedMotion() || sorted.length === 0) return;

    let rafId = 0;
    let tick = 0;
    const cx = space.width / 2;
    const cy = space.height / 2;

    const step = () => {
      tick += 0.016;
      const bodies = bodiesRef.current;

      for (let i = 0; i < bodies.length; i += 1) {
        const b = bodies[i];
        b.vx += Math.sin(tick * 0.9 + b.phase) * 0.008 + (cx - b.x) * 0.00014;
        b.vy += Math.cos(tick * 0.75 + b.phase * 1.3) * 0.008 + (cy - b.y) * 0.00016;

        b.vx *= 0.992;
        b.vy *= 0.992;

        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 0.75) {
          b.vx = (b.vx / speed) * 0.75;
          b.vy = (b.vy / speed) * 0.75;
        }

        b.x += b.vx;
        b.y += b.vy;
      }

      resolveCollisions(bodies, space.width, space.height);
      applyPositions();

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [initialBodies, sorted.length, space.width, space.height]);

  const nudgeSphere = (index: number) => {
    const body = bodiesRef.current[index];
    if (!body) return;
    const dx = body.x - space.width / 2;
    const dy = body.y - space.height / 2;
    const dist = Math.hypot(dx, dy) || 1;
    body.vx += (dx / dist) * 0.55;
    body.vy += (dy / dist) * 0.55;
  };

  return (
    <div
      ref={containerRef}
      data-testid="personality-spheres"
      className={`relative min-h-0 w-full flex-1 ${className}`}
    >
      {sorted.map((item, i) => {
        const body = initialBodies[i];
        const initialTransform = body
          ? `translate3d(${(body.x - body.r).toFixed(2)}px, ${(body.y - body.r).toFixed(2)}px, 0)`
          : undefined;

        return (
          <PersonalitySphere
            key={`${item.type}-${i}`}
            ref={(el) => {
              sphereRefs.current[i] = el;
            }}
            personality={item.type}
            name={item.name}
            percentage={item.percentage}
            maxPercentage={maxPct}
            minSize={minSize}
            maxSize={maxSize}
            isUser={item.isUser}
            onClick={() => nudgeSphere(i)}
            className="absolute left-0 top-0 will-change-transform"
            style={{
              transform: initialTransform,
              zIndex: item.isUser ? 30 : Math.round(10 + (item.percentage / maxPct) * 18),
            }}
          />
        );
      })}
    </div>
  );
}

export default PersonalitySpheres;
