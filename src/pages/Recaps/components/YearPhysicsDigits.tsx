import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { prefersReducedMotion } from '../wrapped/hooks';
import { BRAND } from '../wrapped/palettes';
import { seeded } from '../wrapped/wrappedData';

interface DigitBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  vr: number;
  hw: number;
  hh: number;
}

const DEFAULT_BOUNDS = { width: 390, height: 760 };
const GRAVITY_MAG = 0.44;
const WALL_PADDING = 8;
const SOLVER_ITERATIONS = 6;
const RESTITUTION_THRESHOLD = 1.65;
const POSITION_SLOP = 0.05;

const DIGIT_PALETTES: Array<{ top: string; mid: string; bottom: string }> = [
  { top: '#6EE7B7', mid: '#10B981', bottom: BRAND.green },
  { top: '#A7F3D0', mid: BRAND.leaf, bottom: '#047857' },
  { top: '#6EE7B7', mid: '#059669', bottom: BRAND.deepGreen },
  { top: '#34D399', mid: BRAND.leaf, bottom: BRAND.green },
];

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function boxAxes(angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return {
    ux: c,
    uy: s,
    vx: -s,
    vy: c,
  };
}

function projectHalfExtent(
  axes: { ux: number; uy: number; vx: number; vy: number },
  hw: number,
  hh: number,
  ax: number,
  ay: number,
): number {
  return hw * Math.abs(axes.ux * ax + axes.uy * ay) + hh * Math.abs(axes.vx * ax + axes.vy * ay);
}

/** Edge-accurate 2D Separating Axis Theorem (SAT) solver with multi-iteration wall & resting stabilization. */
function resolveDigitCollisions(bodies: DigitBody[], width: number, height: number) {
  for (let iter = 0; iter < SOLVER_ITERATIONS; iter += 1) {
    const isInitialPass = iter === 0;

    for (let i = 0; i < bodies.length; i += 1) {
      for (let j = i + 1; j < bodies.length; j += 1) {
        const a = bodies[i];
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;

        const axesA = boxAxes(a.angle);
        const axesB = boxAxes(b.angle);
        const candidates = [
          { ax: axesA.ux, ay: axesA.uy },
          { ax: axesA.vx, ay: axesA.vy },
          { ax: axesB.ux, ay: axesB.uy },
          { ax: axesB.vx, ay: axesB.vy },
        ];

        let minOverlap = Infinity;
        let bestAx = 1;
        let bestAy = 0;
        let separated = false;

        for (const { ax, ay } of candidates) {
          const projA = projectHalfExtent(axesA, a.hw, a.hh, ax, ay);
          const projB = projectHalfExtent(axesB, b.hw, b.hh, ax, ay);
          const dist = Math.abs(dx * ax + dy * ay);
          const overlap = projA + projB - dist;

          if (overlap <= 0) {
            separated = true;
            break;
          }
          if (overlap < minOverlap) {
            minOverlap = overlap;
            bestAx = ax;
            bestAy = ay;
          }
        }

        if (separated) continue;

        // Ensure normal points from A toward B
        const sign = dx * bestAx + dy * bestAy < 0 ? -1 : 1;
        const nx = bestAx * sign;
        const ny = bestAy * sign;

        const correction = Math.max(0, minOverlap - POSITION_SLOP) * 0.85;
        if (correction > 0) {
          a.x -= nx * correction * 0.5;
          a.y -= ny * correction * 0.5;
          b.x += nx * correction * 0.5;
          b.y += ny * correction * 0.5;
        }

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;

        if (velAlongNormal < 0) {
          // Only bounce on energetic initial impacts; resting contacts are inelastic
          const restitution =
            isInitialPass && -velAlongNormal >= RESTITUTION_THRESHOLD ? 0.56 : 0;
          const jImpulse = (-(1 + restitution) * velAlongNormal) * 0.5;
          a.vx -= jImpulse * nx;
          a.vy -= jImpulse * ny;
          b.vx += jImpulse * nx;
          b.vy += jImpulse * ny;

          if (isInitialPass) {
            const tx = -ny;
            const ty = nx;
            const tangentVel = rvx * tx + rvy * ty;
            if (Math.abs(tangentVel) > 0.65) {
              a.vr -= tangentVel * 0.038;
              b.vr += tangentVel * 0.038;
            } else {
              a.vr *= 0.9;
              b.vr *= 0.9;
            }
          }
        }
      }
    }

    // Edge-accurate rotated bounding box containment against viewport walls
    for (const b of bodies) {
      const axes = boxAxes(b.angle);
      const extX = projectHalfExtent(axes, b.hw, b.hh, 1, 0);
      const extY = projectHalfExtent(axes, b.hw, b.hh, 0, 1);

      const minX = WALL_PADDING + extX;
      const maxX = Math.max(minX, width - WALL_PADDING - extX);
      const minY = WALL_PADDING + extY;
      const maxY = Math.max(minY, height - WALL_PADDING - extY);

      if (b.x < minX) {
        b.x = minX;
        if (b.vx < 0) {
          b.vx = isInitialPass && -b.vx >= RESTITUTION_THRESHOLD ? Math.abs(b.vx) * 0.55 : 0;
        }
        if (isInitialPass && Math.abs(b.vy) > 0.8) {
          b.vr += b.vy * 0.024;
        }
      } else if (b.x > maxX) {
        b.x = maxX;
        if (b.vx > 0) {
          b.vx = isInitialPass && b.vx >= RESTITUTION_THRESHOLD ? -Math.abs(b.vx) * 0.55 : 0;
        }
        if (isInitialPass && Math.abs(b.vy) > 0.8) {
          b.vr -= b.vy * 0.024;
        }
      }

      if (b.y < minY) {
        b.y = minY;
        if (b.vy < 0) {
          b.vy = isInitialPass && -b.vy >= RESTITUTION_THRESHOLD ? Math.abs(b.vy) * 0.55 : 0;
        }
      } else if (b.y > maxY) {
        b.y = maxY;
        if (b.vy > 0) {
          b.vy = isInitialPass && b.vy >= RESTITUTION_THRESHOLD ? -Math.abs(b.vy) * 0.55 : 0;
        }
        if (isInitialPass) {
          b.vx *= 0.9;
          b.vr *= 0.78;
        }
      }
    }
  }

  for (const b of bodies) {
    if (Math.abs(b.vx) < 0.04) b.vx = 0;
    if (Math.abs(b.vy) < 0.04) b.vy = 0;
    if (Math.abs(b.vr) < 0.04) b.vr = 0;
  }
}

function computeDigitDimensions(count: number, width: number, height: number) {
  const safeCount = Math.max(1, count);
  const areaBudget = (width * height * 0.38) / safeCount;
  const maxFromArea = Math.sqrt(areaBudget / 0.72);
  const maxFromWidth = (width - WALL_PADDING * 2) * 0.54;
  const maxFromMinSide = (Math.min(width, height) - WALL_PADDING * 2) * 0.62;
  const digitSize = clamp(
    Math.round(Math.min(maxFromArea, maxFromWidth, maxFromMinSide)),
    180,
    420,
  );
  const digitHeight = Math.round(digitSize * 1.22);

  // Match the visual ink bounds of Poppins 900 fontSize="106" inside viewBox="0 0 80 100"
  const hw = digitSize * 0.36;
  const hh = digitHeight * 0.37;

  return { digitSize, digitHeight, hw, hh };
}

function buildInitialBodies(
  count: number,
  hw: number,
  hh: number,
  width: number,
  height: number,
  preSettle: boolean,
): DigitBody[] {
  const cx = width / 2;

  const bodies: DigitBody[] = Array.from({ length: count }, (_, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const xSpread = Math.min(hw * 1.15, Math.max(24, (width - WALL_PADDING * 2 - hw * 2) * 0.45));
    return {
      x: clamp(cx + (col === 0 ? -xSpread : xSpread) + (seeded(i, 5) - 0.5) * 14, WALL_PADDING + hw, width - WALL_PADDING - hw),
      y: clamp(hh + 14 + row * (hh * 2.15) + seeded(i, 7) * 18, WALL_PADDING + hh, height - WALL_PADDING - hh),
      vx: (seeded(i, 13) - 0.5) * 3.4,
      vy: seeded(i, 19) * 1.4,
      angle: (seeded(i, 29) - 0.5) * 22,
      vr: (seeded(i, 31) - 0.5) * 2.4,
      hw,
      hh,
    };
  });

  if (preSettle) {
    for (let step = 0; step < 120; step += 1) {
      for (const b of bodies) {
        b.vy += GRAVITY_MAG;
        b.vx *= 0.98;
        b.vy *= 0.985;
        b.vr *= 0.96;
        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.vr;
      }
      resolveDigitCollisions(bodies, width, height);
    }
  }

  return bodies;
}

export interface YearPhysicsDigitsProps {
  year: number;
  className?: string;
}

export function YearPhysicsDigits({ year, className = '' }: YearPhysicsDigitsProps) {
  const gradPrefix = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const digitRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = useRef<DigitBody[]>([]);
  const gravityRef = useRef<{ gx: number; gy: number }>({ gx: 0, gy: GRAVITY_MAG });
  const prevAccelRef = useRef<{ x: number; y: number; z: number } | null>(null);
  const permissionRequested = useRef(false);

  const [bounds, setBounds] = useState(DEFAULT_BOUNDS);
  const digits = useMemo(() => String(year).split(''), [year]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBounds({ width: rect.width, height: rect.height });
      }
    };
    update();

    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { digitSize, digitHeight, hw, hh } = useMemo(
    () => computeDigitDimensions(digits.length, bounds.width, bounds.height),
    [digits.length, bounds.width, bounds.height],
  );

  const initialBodies = useMemo(
    () =>
      buildInitialBodies(
        digits.length,
        hw,
        hh,
        bounds.width,
        bounds.height,
        prefersReducedMotion(),
      ),
    [digits.length, hw, hh, bounds.width, bounds.height],
  );

  // Listen to device orientation (gravity direction) and device motion (shake impulses)
  useEffect(() => {
    if (prefersReducedMotion() || typeof window === 'undefined') return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null && event.beta === null) return;
      const gamma = clamp(event.gamma ?? 0, -85, 85);
      const beta = clamp(event.beta ?? 60, -85, 85);
      const gx = Math.sin((gamma * Math.PI) / 180) * (GRAVITY_MAG * 1.25);
      const gy = Math.sin((beta * Math.PI) / 180) * (GRAVITY_MAG * 1.25);

      if (Math.hypot(gx, gy) < 0.08) {
        gravityRef.current = { gx: 0, gy: GRAVITY_MAG * 0.45 };
      } else {
        gravityRef.current = { gx, gy };
      }
    };

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.acceleration;
      const inc = event.accelerationIncludingGravity;

      let ax = 0;
      let ay = 0;

      if (acc && (acc.x !== null || acc.y !== null)) {
        ax = acc.x ?? 0;
        ay = acc.y ?? 0;
      } else if (inc && (inc.x !== null || inc.y !== null)) {
        const cur = { x: inc.x ?? 0, y: inc.y ?? 0, z: inc.z ?? 0 };
        if (prevAccelRef.current) {
          ax = cur.x - prevAccelRef.current.x;
          ay = cur.y - prevAccelRef.current.y;
        }
        prevAccelRef.current = cur;
      }

      const mag = Math.hypot(ax, ay);
      if (mag > 2.2) {
        bodiesRef.current.forEach((b, i) => {
          const jitter = (seeded(Math.round(mag * 10) + i, 41) - 0.5) * 2.2;
          b.vx += clamp(ax * 0.48 + jitter, -12, 12);
          b.vy += clamp(-ay * 0.48 + jitter, -12, 12);
          b.vr += clamp((ax - ay) * 0.35, -8, 8);
        });
      }
    };

    const requestSensorPermissions = () => {
      if (permissionRequested.current) return;
      permissionRequested.current = true;

      if (typeof DeviceOrientationEvent !== 'undefined') {
        const devOrient = DeviceOrientationEvent as unknown as {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        };
        if (typeof devOrient.requestPermission === 'function') {
          void devOrient.requestPermission().catch(() => undefined);
        }
      }

      if (typeof DeviceMotionEvent !== 'undefined') {
        const devMotion = DeviceMotionEvent as unknown as {
          requestPermission?: () => Promise<'granted' | 'denied'>;
        };
        if (typeof devMotion.requestPermission === 'function') {
          void devMotion.requestPermission().catch(() => undefined);
        }
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    window.addEventListener('devicemotion', handleMotion);
    window.addEventListener('pointerdown', requestSensorPermissions, { passive: true });

    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      window.removeEventListener('devicemotion', handleMotion);
      window.removeEventListener('pointerdown', requestSensorPermissions);
    };
  }, []);

  // Physics animation loop
  useEffect(() => {
    bodiesRef.current = initialBodies.map((b) => ({ ...b }));
    const halfW = digitSize / 2;
    const halfH = digitHeight / 2;

    const applyTransforms = () => {
      bodiesRef.current.forEach((b, i) => {
        const el = digitRefs.current[i];
        if (el) {
          el.style.transform = `translate3d(${(b.x - halfW).toFixed(2)}px, ${(b.y - halfH).toFixed(2)}px, 0) rotate(${b.angle.toFixed(2)}deg)`;
        }
      });
    };

    applyTransforms();
    if (prefersReducedMotion() || digits.length === 0) return;

    let rafId = 0;

    const step = () => {
      const bodies = bodiesRef.current;
      const { gx, gy } = gravityRef.current;

      for (const b of bodies) {
        b.vx = (b.vx + gx) * 0.992;
        b.vy = (b.vy + gy) * 0.992;
        b.vr *= 0.985;

        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 20) {
          b.vx = (b.vx / speed) * 20;
          b.vy = (b.vy / speed) * 20;
        }

        b.x += b.vx;
        b.y += b.vy;
        b.angle += b.vr;
      }

      resolveDigitCollisions(bodies, bounds.width, bounds.height);
      applyTransforms();

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [initialBodies, digits.length, digitSize, digitHeight, bounds.width, bounds.height]);

  const halfW = digitSize / 2;
  const halfH = digitHeight / 2;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-testid="intro-year-physics"
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden ${className}`}
    >
      {digits.map((digit, i) => {
        const body = initialBodies[i];
        const pal = DIGIT_PALETTES[i % DIGIT_PALETTES.length];
        const gradId = `${gradPrefix}-digit-${i}`;
        const innerShadowId = `${gradPrefix}-inner-shadow-${i}`;
        const initialTransform = body
          ? `translate3d(${(body.x - halfW).toFixed(2)}px, ${(body.y - halfH).toFixed(2)}px, 0) rotate(${body.angle.toFixed(2)}deg)`
          : undefined;

        return (
          <div
            key={`${i}-${digit}`}
            ref={(el) => {
              digitRefs.current[i] = el;
            }}
            data-testid={`intro-year-digit-${i}`}
            data-digit={digit}
            className="absolute left-0 top-0 will-change-transform"
            style={{
              width: digitSize,
              height: digitHeight,
              transform: initialTransform,
            }}
          >
            <svg
              viewBox="0 0 80 100"
              className="h-full w-full overflow-visible drop-shadow-[0_20px_32px_rgba(0,0,0,0.5)]"
            >
              <defs>
                <linearGradient id={gradId} x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor={pal.top} />
                  <stop offset="52%" stopColor={pal.mid} />
                  <stop offset="100%" stopColor={pal.bottom} />
                </linearGradient>

                <filter id={innerShadowId} x="-20%" y="-20%" width="140%" height="140%">
                  <feFlood floodColor="#000000" floodOpacity="0.85" result="flood" />
                  <feComposite in="flood" in2="SourceAlpha" operator="out" result="inverseAlpha" />
                  <feOffset dx="-2.5" dy="-3.5" in="inverseAlpha" result="shifted" />
                  <feGaussianBlur stdDeviation="3" in="shifted" result="blurred" />
                  <feComposite in="blurred" in2="SourceAlpha" operator="in" result="innerShadow" />
                </filter>
              </defs>

              {/* Base green digit (no outline) */}
              <text
                x="40"
                y="53"
                textAnchor="middle"
                dominantBaseline="central"
                fill={`url(#${gradId})`}
                fontFamily="Poppins, Inter, sans-serif"
                fontWeight="900"
                fontSize="106"
              >
                {digit}
              </text>

              {/* SVG inner shadow blended with overlay */}
              <text
                x="40"
                y="53"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#000000"
                filter={`url(#${innerShadowId})`}
                data-testid={`intro-year-inner-shadow-${i}`}
                style={{ mixBlendMode: 'overlay' }}
                fontFamily="Poppins, Inter, sans-serif"
                fontWeight="900"
                fontSize="106"
              >
                {digit}
              </text>
            </svg>
          </div>
        );
      })}
    </div>
  );
}

export default YearPhysicsDigits;
