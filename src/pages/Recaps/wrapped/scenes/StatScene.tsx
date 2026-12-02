import type { ReactNode } from 'react';
import type {
  RecapCardCategory,
  RecapProteinChampionMetadata,
} from '../../../../api/Services/TasteProfileServices';
import { getCategoryPalette, type ScenePalette } from '../palettes';
import { Confetti, CountUp, Kicker, RankChip, Rise, SceneShell } from '../primitives';
import { useAfter } from '../hooks';
import { seeded, toNumber } from '../wrappedData';
import type { SceneProps } from './types';

/* ------------------------------------------------------------------
 * Hero visuals — one per category
 * ------------------------------------------------------------------ */

function Heart({ palette }: { palette: ScenePalette }) {
  return (
    <div className="wr-pop relative" style={{ animationDelay: '200ms' }}>
      <svg viewBox="0 0 100 90" className="wr-heartbeat h-36 w-36" aria-hidden="true">
        <path
          d="M50 86 C20 64 4 48 4 28 C4 14 15 4 28 4 C38 4 45 9 50 17 C55 9 62 4 72 4 C85 4 96 14 96 28 C96 48 80 64 50 86Z"
          fill={palette.accent}
        />
      </svg>
    </div>
  );
}

function ExplorerMap({ palette, pins }: { palette: ScenePalette; pins: number }) {
  return (
    <div className="relative h-44 w-44" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="wr-spin-slow absolute inset-0 h-full w-full">
        <circle
          cx="50"
          cy="50"
          r="46"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1.5"
          strokeDasharray="3 4"
        />
        <circle
          cx="50"
          cy="50"
          r="32"
          fill="none"
          stroke={palette.accent}
          strokeOpacity="0.5"
          strokeWidth="1"
        />
        <path d="M50 8 L56 50 L50 92 L44 50Z" fill={palette.accent} fillOpacity="0.85" />
        <path d="M8 50 L50 45 L92 50 L50 55Z" fill={palette.ink} fillOpacity="0.4" />
      </svg>
      {Array.from({ length: pins }).map((_, i) => {
        const angle = seeded(i, 11) * Math.PI * 2;
        const radius = 30 + seeded(i, 12) * 58;
        return (
          <span
            key={i}
            className="wr-pin absolute text-lg"
            style={{
              left: `calc(50% + ${Math.cos(angle) * radius}px - 9px)`,
              top: `calc(50% + ${Math.sin(angle) * radius}px - 14px)`,
              animationDelay: `${400 + i * 70}ms`,
            }}
          >
            📍
          </span>
        );
      })}
    </div>
  );
}

function MortarAndPestle({ palette }: { palette: ScenePalette }) {
  return (
    <div className="relative h-48 w-48" aria-hidden="true">
      <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full overflow-visible">
        {/* pestle */}
        <g className="wr-pound">
          <rect x="54" y="-6" width="12" height="70" rx="6" fill="#8B5A2B" />
          <rect x="51" y="54" width="18" height="16" rx="8" fill="#A0693A" />
        </g>
        {/* fufu ball */}
        <g className="wr-squash">
          <ellipse cx="60" cy="76" rx="24" ry="11" fill={palette.accent} />
          <ellipse cx="54" cy="73" rx="8" ry="3" fill="#FFFFFF" fillOpacity="0.5" />
        </g>
        {/* mortar */}
        <path d="M16 74 H104 L92 112 H28 Z" fill="#6B3E1E" />
        <rect x="12" y="70" width="96" height="9" rx="4" fill="#8B5A2B" />
        <rect x="40" y="110" width="40" height="8" rx="3" fill="#4A2A12" />
      </svg>
    </div>
  );
}

function Thermometer({ palette, level }: { palette: ScenePalette; level: number }) {
  return (
    <div className="relative flex h-52 items-end" aria-hidden="true">
      <div
        className="relative h-48 w-10 overflow-hidden rounded-full border-4"
        style={{ borderColor: palette.ink }}
      >
        <div
          className="wr-grow-y absolute inset-x-0 bottom-0 rounded-full"
          style={{
            height: `${Math.max(12, Math.min(100, level))}%`,
            background: `linear-gradient(0deg, #FFC93C, ${palette.accent})`,
            animationDelay: '300ms',
          }}
        />
      </div>
      <div
        className="absolute -bottom-3 left-1/2 h-16 w-16 -translate-x-1/2 rounded-full border-4"
        style={{ borderColor: palette.ink, background: palette.accent }}
      />
    </div>
  );
}

function ProteinStamp({ palette, label }: { palette: ScenePalette; label: string }) {
  return (
    <div
      className="wr-slam flex h-44 w-44 -rotate-12 items-center justify-center rounded-full border-[6px] border-double p-4"
      style={{ borderColor: palette.accent, color: palette.accent, animationDelay: '250ms' }}
      aria-hidden="true"
    >
      <span className="wr-display break-words text-center text-3xl uppercase">{label}</span>
    </div>
  );
}

/* ------------------------------------------------------------------
 * Copy per category — the voice of the whole thing
 * ------------------------------------------------------------------ */

const KICKERS: Partial<Record<RecapCardCategory, string>> = {
  LOYALTY: 'Ride or die',
  EXPLORER: 'Menu explorer',
  SWALLOW: 'Swallow department',
  SPICE: 'Heat check',
  PROTEIN_CHAMPION: 'Protein of choice',
};

export function StatScene({ slide }: SceneProps) {
  const palette = getCategoryPalette(slide.category);
  const numeric = toNumber(slide.value);
  const peaked = useAfter(2500, slide.category === 'SPICE');

  let hero: ReactNode = null;
  switch (slide.category) {
    case 'LOYALTY':
      hero = <Heart palette={palette} />;
      break;
    case 'EXPLORER':
      hero = (
        <ExplorerMap palette={palette} pins={Math.min(18, Math.max(4, Math.round(numeric ?? 6)))} />
      );
      break;
    case 'SWALLOW':
      hero = <MortarAndPestle palette={palette} />;
      break;
    case 'SPICE':
      hero = (
        <Thermometer
          palette={palette}
          level={
            slide.percentile !== null && slide.percentile !== undefined
              ? 100 - slide.percentile
              : (numeric ?? 70)
          }
        />
      );
      break;
    case 'PROTEIN_CHAMPION': {
      const meta =
        slide.metadata && typeof slide.metadata === 'object' && !Array.isArray(slide.metadata)
          ? (slide.metadata as Partial<RecapProteinChampionMetadata>)
          : null;
      hero = <ProteinStamp palette={palette} label={meta?.proteinCode ?? String(slide.value)} />;
      break;
    }
    default:
      hero = null;
  }

  const isProtein = slide.category === 'PROTEIN_CHAMPION';

  return (
    <SceneShell palette={palette} testId={`wrapped-scene-stat-${slide.category.toLowerCase()}`}>
      {slide.category === 'SPICE' && <Confetti colors={[]} glyphs={['🌶️', '🔥']} count={22} loop />}
      {slide.category === 'LOYALTY' && (
        <Confetti colors={[]} glyphs={['💛', '❤️']} count={14} loop />
      )}

      <div className={`relative z-10 flex flex-col items-center ${peaked ? 'wr-shake' : ''}`}>
        <Kicker color={palette.accent}>{KICKERS[slide.category] ?? slide.subtitle}</Kicker>

        {hero && <div className="my-4">{hero}</div>}

        {!isProtein && (
          <div className="wr-slam" style={{ animationDelay: '400ms' }}>
            {numeric !== null ? (
              <CountUp
                value={numeric}
                delay={500}
                testId="wrapped-stat-value"
                className="wr-display block text-[22vw] sm:text-[104px]"
                suffix={slide.unit === '%' ? '%' : ''}
              />
            ) : (
              <span
                data-testid="wrapped-stat-value"
                className="wr-display block text-[16vw] sm:text-7xl"
              >
                {slide.value}
              </span>
            )}
          </div>
        )}
        {!isProtein && slide.unit && slide.unit !== '%' && (
          <Rise
            delay={700}
            as="p"
            className="wr-display text-2xl"
            style={{ color: palette.accent }}
          >
            {slide.unit}
          </Rise>
        )}

        <Rise delay={900} as="h2" className="mt-4 max-w-sm text-xl font-extrabold">
          {slide.title}
        </Rise>
        <Rise
          delay={1150}
          as="p"
          className="mt-2 max-w-xs text-sm"
          style={{ color: palette.muted }}
        >
          {slide.description}
        </Rise>
        <RankChip slide={slide} palette={palette} delay={1500} />
      </div>
    </SceneShell>
  );
}
