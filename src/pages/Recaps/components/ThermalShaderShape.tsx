import { useId, type CSSProperties, type ReactNode } from 'react';

export interface ThermalLut {
  r: string;
  g: string;
  b: string;
  a: string;
}

export interface ThermalHeightMapOptions {
  baseFill?: string;
  deepErode?: number;
  deepBlur?: number;
  edgeErode?: number;
  edgeBlur?: number;
}

export interface ThermalShaderShapeProps {
  /** SVG viewBox shared by both the height-map mask and the sliding overlay stripe. */
  viewBox: string;
  /** Returns the primitive shape element (`<path />`, `<circle />`, etc.) used both for clipping and base fill. */
  renderShape: (fillProps?: { fill?: string; filter?: string }) => ReactNode;
  /** Lookup table mapping grayscale luminance [0..1] to RGB + alpha stops. */
  lut: ThermalLut;
  heightMap?: ThermalHeightMapOptions;
  /** Period (in viewBox user units) of the repeating gradient; must divide 1100 for seamless `.wr-flame-slide` looping. */
  stripePeriod?: number;
  /** Final Gaussian blur radius (in CSS pixels) applied across the thermal output. */
  blurStdDev?: number;
  /** Film grain alpha strength applied over the blurred thermal output. */
  grainOpacity?: number;
  /** Background radial aura rendered behind the filtered shape. */
  ambientBackground?: string;
  testId?: string;
  className?: string;
  style?: CSSProperties;
}

/**
 * Shared shader-like SVG component:
 * 1. Builds a blurred inner-shadow greyscale height map strictly inside the given shape
 * 2. Overlays a repeating diagonally-tilted light stripe animated bottom-to-top (`wr-flame-slide`)
 * 3. Converts grayscale values through a color lookup table (`feComponentTransfer`)
 * 4. Applies film grain noise (`feTurbulence`) and an overall soft blur
 */
export function ThermalShaderShape({
  viewBox,
  renderShape,
  lut,
  heightMap,
  stripePeriod = 1100,
  blurStdDev = 2.6,
  grainOpacity = 0.18,
  ambientBackground,
  testId,
  className = '',
  style,
}: ThermalShaderShapeProps) {
  const uid = useId();
  const clipId = `${uid}-clip`;
  const overlayClipId = `${uid}-overlay-clip`;
  const heightMapFilterId = `${uid}-heightmap`;
  const thermalFilterId = `${uid}-thermal`;
  const slideGradId = `${uid}-slide-grad`;

  const [, , vbWStr = '816', vbHStr = '1045'] = viewBox.split(/\s+/);
  const vbW = Number(vbWStr) || 816;
  const vbH = Number(vbHStr) || 1045;
  const cx = vbW / 2;
  const cy = vbH / 2;

  const {
    baseFill = '#A0A0A0',
    deepErode = 24,
    deepBlur = 125,
    edgeErode = 10,
    edgeBlur = 34,
  } = heightMap ?? {};

  return (
    <div
      data-testid={testId}
      aria-hidden="true"
      className={`relative flex items-center justify-center ${className}`}
      style={style}
    >
      {ambientBackground && (
        <div
          className="pointer-events-none absolute inset-4 rounded-full opacity-45 blur-2xl"
          style={{ background: ambientBackground }}
        />
      )}

      {/* Filter & LUT definitions */}
      <svg className="pointer-events-none absolute h-0 w-0 overflow-hidden" aria-hidden="true">
        <defs>
          <filter
            id={heightMapFilterId}
            x="-12%"
            y="-12%"
            width="124%"
            height="124%"
            colorInterpolationFilters="sRGB"
          >
            <feMorphology
              operator="erode"
              radius={deepErode}
              in="SourceAlpha"
              result="erodedDeep"
            />
            <feFlood floodColor="#000000" floodOpacity="1" result="darkInk" />
            <feComposite in="darkInk" in2="erodedDeep" operator="out" result="deepOutside" />
            <feGaussianBlur stdDeviation={deepBlur} in="deepOutside" result="deepBlur" />
            <feComposite in="deepBlur" in2="SourceAlpha" operator="in" result="deepInnerShadow" />

            <feMorphology
              operator="erode"
              radius={edgeErode}
              in="SourceAlpha"
              result="erodedEdge"
            />
            <feComposite in="darkInk" in2="erodedEdge" operator="out" result="edgeOutside" />
            <feGaussianBlur stdDeviation={edgeBlur} in="edgeOutside" result="edgeBlur" />
            <feComposite in="edgeBlur" in2="SourceAlpha" operator="in" result="edgeInnerShadow" />

            <feMerge>
              <feMergeNode in="SourceGraphic" />
              <feMergeNode in="deepInnerShadow" />
              <feMergeNode in="edgeInnerShadow" />
            </feMerge>
          </filter>

          <filter
            id={thermalFilterId}
            x="-10%"
            y="-10%"
            width="120%"
            height="120%"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation="1.4" result="smoothGrey" />

            <feComponentTransfer in="smoothGrey" result="thermal">
              <feFuncR type="table" tableValues={lut.r} />
              <feFuncG type="table" tableValues={lut.g} />
              <feFuncB type="table" tableValues={lut.b} />
              <feFuncA type="table" tableValues={lut.a} />
            </feComponentTransfer>

            <feGaussianBlur in="thermal" stdDeviation={blurStdDev} result="blurredThermal" />

            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.72"
              numOctaves="3"
              seed="7"
              result="rawNoise"
            />
            <feColorMatrix type="saturate" values="0" in="rawNoise" result="monoNoise" />
            <feComponentTransfer in="monoNoise" result="softGrain">
              <feFuncR type="linear" slope="1.2" intercept="-0.1" />
              <feFuncG type="linear" slope="1.2" intercept="-0.1" />
              <feFuncB type="linear" slope="1.2" intercept="-0.1" />
              <feFuncA type="linear" slope={grainOpacity} />
            </feComponentTransfer>
            <feComposite
              in="softGrain"
              in2="blurredThermal"
              operator="in"
              result="clippedGrain"
            />
            <feBlend in="blurredThermal" in2="clippedGrain" mode="overlay" />
          </filter>
        </defs>
      </svg>

      {/* Isolated composition buffer mapped through the LUT after `overlay` blending */}
      <div
        data-testid={testId ? `${testId}-stage` : undefined}
        className="relative h-full w-full"
        style={{
          isolation: 'isolate',
          filter: `url(#${thermalFilterId})`,
        }}
      >
        <svg viewBox={viewBox} className="h-full w-full">
          <defs>
            <clipPath id={clipId}>{renderShape()}</clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>
            {renderShape({ fill: baseFill, filter: `url(#${heightMapFilterId})` })}
          </g>
        </svg>

        <svg
          viewBox={viewBox}
          className="pointer-events-none absolute inset-0 h-full w-full"
          style={{ mixBlendMode: 'overlay' }}
        >
          <defs>
            <clipPath id={overlayClipId}>{renderShape()}</clipPath>
            <linearGradient
              id={slideGradId}
              x1="0"
              y1="0"
              x2="0"
              y2={stripePeriod}
              gradientUnits="userSpaceOnUse"
              spreadMethod="repeat"
            >
              <stop offset="0%" stopColor="#1E1E1E" />
              <stop offset="25%" stopColor="#828282" />
              <stop offset="44%" stopColor="#F2F2F2" />
              <stop offset="56%" stopColor="#F2F2F2" />
              <stop offset="75%" stopColor="#828282" />
              <stop offset="100%" stopColor="#1E1E1E" />
            </linearGradient>
          </defs>
          <g clipPath={`url(#${overlayClipId})`}>
            <g transform={`rotate(-5 ${cx} ${cy})`}>
              <rect
                x={-vbW * 0.25}
                y={-vbH * 0.2}
                width={vbW * 1.5}
                height={vbH + 1400}
                fill={`url(#${slideGradId})`}
                className="wr-flame-slide"
              />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
}
