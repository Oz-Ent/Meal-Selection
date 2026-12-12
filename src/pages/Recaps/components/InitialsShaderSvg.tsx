import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { extractInitials } from '../../../components/Initials/extractInitials';

// Maps grayscale height + overlay band across #847AFF -> #AD90C8 -> #F8E0A2
const INITIALS_LUT = {
  r: '0.42 0.52 0.54 0.60 0.68 0.78 0.88 0.97 0.98',
  g: '0.38 0.48 0.49 0.52 0.56 0.67 0.78 0.88 0.94',
  b: '0.92 1.00 0.96 0.89 0.78 0.74 0.69 0.64 0.79',
};

const TILE_W = 240;
const TILE_H = 180;
const LOOP_DURATION_MS = 2800;

const STRIPE_STOPS: Array<[number, number]> = [
  [0.0, 34],
  [0.25, 130],
  [0.45, 242],
  [0.55, 242],
  [0.75, 130],
  [1.0, 34],
];

function sampleStripeGray(u: number): number {
  for (let i = 1; i < STRIPE_STOPS.length; i += 1) {
    const [u1, v1] = STRIPE_STOPS[i];
    if (u <= u1) {
      const [u0, v0] = STRIPE_STOPS[i - 1];
      const t = (u - u0) / (u1 - u0 || 1);
      return Math.round(v0 + (v1 - v0) * t);
    }
  }
  return STRIPE_STOPS[0][1];
}

const SVG_FALLBACK_STRIPE_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE_W}" height="${TILE_H}" viewBox="0 0 ${TILE_W} ${TILE_H}"><defs><linearGradient id="g" x1="0" y1="0.4" x2="1" y2="0"><stop offset="0%" stop-color="#222222"/><stop offset="25%" stop-color="#828282"/><stop offset="45%" stop-color="#F2F2F2"/><stop offset="55%" stop-color="#F2F2F2"/><stop offset="75%" stop-color="#828282"/><stop offset="100%" stop-color="#222222"/></linearGradient></defs><rect width="${TILE_W}" height="${TILE_H}" fill="url(#g)"/></svg>`,
)}`;

let cachedStripeUri: string | null = null;

/** Generates a 1-period diagonal grayscale tile whose left (x=0) matches right (x=TILE_W) at every y. */
function getStripeTileDataUri(): string {
  if (cachedStripeUri) return cachedStripeUri;
  if (typeof document === 'undefined') {
    cachedStripeUri = SVG_FALLBACK_STRIPE_URI;
    return cachedStripeUri;
  }
  try {
    const canvas = document.createElement('canvas');
    canvas.width = TILE_W;
    canvas.height = TILE_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      cachedStripeUri = SVG_FALLBACK_STRIPE_URI;
      return cachedStripeUri;
    }
    const img = ctx.createImageData(TILE_W, TILE_H);
    const data = img.data;
    for (let y = 0; y < TILE_H; y += 1) {
      for (let x = 0; x < TILE_W; x += 1) {
        // Angled diagonally so constant-phase bands slant and repeat cleanly along x from left to right
        const phase = (((x / TILE_W - (y / TILE_H) * 0.65) % 1) + 1) % 1;
        const gray = sampleStripeGray(phase);
        const idx = (y * TILE_W + x) * 4;
        data[idx] = gray;
        data[idx + 1] = gray;
        data[idx + 2] = gray;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    cachedStripeUri = canvas.toDataURL('image/png') || SVG_FALLBACK_STRIPE_URI;
  } catch {
    cachedStripeUri = SVG_FALLBACK_STRIPE_URI;
  }
  return cachedStripeUri;
}

export interface InitialsShaderSvgProps {
  name?: string | null;
  fallback?: string;
  className?: string;
  testId?: string;
}

/**
 * Renders the user's initials as an HTML `<span>` with the thermal SVG `<filter>` applied
 * directly to the text element itself (inner shadow + seamlessly wrapping diagonal highlight + [#847AFF, #AD90C8, #F8E0A2] LUT + grain).
 */
export function InitialsShaderSvg({
  name,
  fallback = 'EW',
  className = '',
  testId = 'wrapped-initials-shader',
}: InitialsShaderSvgProps) {
  const rawUid = useId();
  const filterId = `initials-thermal-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const rightOffsetRef = useRef<SVGFEOffsetElement | null>(null);
  const leftOffsetRef = useRef<SVGFEOffsetElement | null>(null);
  const [box, setBox] = useState({ w: 220, h: 180 });
  const boxRef = useRef({ w: 220, h: 180 });

  const stripeHref = useMemo(() => getStripeTileDataUri(), []);
  const initials = extractInitials(name, fallback).toUpperCase();

  useLayoutEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    let mounted = true;

    const measure = () => {
      if (!mounted) return;
      const w = Math.max(1, el.offsetWidth);
      const h = Math.max(1, el.offsetHeight);
      boxRef.current = { w, h };
      setBox((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    measure();
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(measure).catch(() => {});
    }

    if (typeof ResizeObserver === 'undefined') {
      return () => {
        mounted = false;
      };
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => {
      mounted = false;
      ro.disconnect();
    };
  }, [initials]);

  useEffect(() => {
    const rightEl = rightOffsetRef.current;
    const leftEl = leftOffsetRef.current;
    if (!rightEl || !leftEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const shift = Math.round(boxRef.current.w * 0.45);
      rightEl.setAttribute('dx', String(shift));
      leftEl.setAttribute('dx', String(shift - boxRef.current.w));
      return;
    }

    let rafId = 0;
    let startTime = 0;

    const tick = (now: number) => {
      if (!startTime) startTime = now;
      const w = Math.max(1, boxRef.current.w);
      const progress = ((now - startTime) % LOOP_DURATION_MS) / LOOP_DURATION_MS;
      const shift = Math.round(progress * w);
      rightEl.setAttribute('dx', String(shift));
      leftEl.setAttribute('dx', String(shift - w));
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <>
      <svg
        aria-hidden="true"
        width="1"
        height="1"
        className="pointer-events-none absolute overflow-hidden opacity-0"
      >
        <defs>
          <filter
            id={filterId}
            x="-20%"
            y="-20%"
            width="140%"
            height="140%"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            {/* 1. Inner-shadow greyscale height map sculpted directly from the HTML text glyphs */}
            <feMorphology
              operator="erode"
              radius="4.5"
              in="SourceAlpha"
              result="erodedDeep"
            />
            <feFlood floodColor="#000000" floodOpacity="0.92" result="darkInk" />
            <feComposite in="darkInk" in2="erodedDeep" operator="out" result="deepOutside" />
            <feGaussianBlur stdDeviation="9" in="deepOutside" result="deepBlur" />
            <feComposite in="deepBlur" in2="SourceAlpha" operator="in" result="deepInnerShadow" />

            <feMorphology
              operator="erode"
              radius="1.8"
              in="SourceAlpha"
              result="erodedEdge"
            />
            <feComposite in="darkInk" in2="erodedEdge" operator="out" result="edgeOutside" />
            <feGaussianBlur stdDeviation="3.2" in="edgeOutside" result="edgeBlur" />
            <feComposite in="edgeBlur" in2="SourceAlpha" operator="in" result="edgeInnerShadow" />

            <feMerge result="heightMap">
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="deepInnerShadow" />
              <feMergeNode in="edgeInnerShadow" />
            </feMerge>

            {/* 2. Seamless two-part wrap inside [0..box.w, 0..box.h] so the highlight loops with zero cut */}
            <feImage
              href={stripeHref}
              x="0"
              y="0"
              width={box.w}
              height={box.h}
              preserveAspectRatio="none"
              result="stripeTile"
            />
            <feOffset ref={rightOffsetRef} in="stripeTile" dx="0" dy="0" result="rightStripe" />
            <feOffset
              ref={leftOffsetRef}
              in="stripeTile"
              dx={-box.w}
              dy="0"
              result="leftStripe"
            />
            <feMerge result="movingStripe">
              <feMergeNode in="rightStripe" />
              <feMergeNode in="leftStripe" />
            </feMerge>
            <feComposite
              in="movingStripe"
              in2="SourceAlpha"
              operator="in"
              result="clippedStripe"
            />
            <feBlend in="heightMap" in2="clippedStripe" mode="overlay" result="litRaw" />
            <feComposite in="litRaw" in2="SourceAlpha" operator="in" result="litGrey" />

            {/* 3. Gradient LUT (#847AFF -> #AD90C8 -> #F8E0A2), keeping glyph alpha intact */}
            <feComponentTransfer in="litGrey" result="thermal">
              <feFuncR type="table" tableValues={INITIALS_LUT.r} />
              <feFuncG type="table" tableValues={INITIALS_LUT.g} />
              <feFuncB type="table" tableValues={INITIALS_LUT.b} />
              <feFuncA type="identity" />
            </feComponentTransfer>

            {/* 4. Soft blur + film grain clipped to the letters */}
            <feGaussianBlur in="thermal" stdDeviation="1.3" result="blurredThermal" />
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.45"
              numOctaves="3"
              seed="7"
              result="rawNoise"
            />
            <feColorMatrix type="saturate" values="0" in="rawNoise" result="monoNoise" />
            <feComponentTransfer in="monoNoise" result="softGrain">
              <feFuncR type="linear" slope="1.2" intercept="-0.1" />
              <feFuncG type="linear" slope="1.2" intercept="-0.1" />
              <feFuncB type="linear" slope="1.2" intercept="-0.1" />
              <feFuncA type="linear" slope="0.14" />
            </feComponentTransfer>
            <feComposite
              in="softGrain"
              in2="blurredThermal"
              operator="in"
              result="clippedGrain"
            />
            <feBlend in="blurredThermal" in2="clippedGrain" mode="overlay" result="textured" />
            <feComposite in="textured" in2="blurredThermal" operator="in" />
          </filter>
        </defs>
      </svg>

      <span
        ref={spanRef}
        data-testid={testId}
        className={`wr-display flex flex-col items-center justify-center select-none text-center font-black uppercase leading-none ${className}`}
        style={{
          color: '#A2A2A2',
          fontSize: 'clamp(10.125rem, 45vw, 12.9375rem)',
          letterSpacing: '-0.02em',
          filter: `url(#${filterId})`,
        }}
      >
        {initials}
      </span>
    </>
  );
}

export default InitialsShaderSvg;
