import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type {
  RecapCardCategory,
  RecapProteinChampionMetadata,
} from '../../../../api/Services/TasteProfileServices';
import LoyaltyHeartSvg from '../../../../assets/recap/SVG/HeartSVGREcapHeartSVG.svg';
import ProteinLoverBadgeImg from '../../../../assets/recap/ProteinLoverBadge.webp';
import SwallowProfileBadgeImg from '../../../../assets/recap/SwallowProfileBadge.webp';
import { getCategoryPalette, type ScenePalette } from '../palettes';
import { CountUp, Kicker, RankChip, Rise, SceneBody, SceneShell } from '../primitives';
import { FlipCard3D } from '../../components/3DCard';
import { SpiceFlame } from '../../components/SpiceFlame';
import { getPersonalityBadgeMeta } from '../../badges/personalityBadgeMeta';
import { buzz } from '../hooks';
import { toNumber } from '../wrappedData';
import type { SceneProps } from './types';

/* ------------------------------------------------------------------
 * Hero visuals — one per category
 * ------------------------------------------------------------------ */

const ECHO_DURATION_MS = 4500;

function Heart({ palette }: { palette: ScenePalette }) {
  const nextId = useRef(1);
  const timers = useRef<number[]>([]);
  const [echoes, setEchoes] = useState<number[]>([]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const removeEcho = (id: number) => {
    setEchoes((prev) => prev.filter((item) => item !== id));
  };

  const spawnEcho = () => {
    const id = nextId.current;
    nextId.current += 1;
    setEchoes((prev) => [...prev, id]);
    buzz(18);

    // Fallback cleanup in environments where CSS animation events don't fire (e.g. jsdom)
    const timer = window.setTimeout(() => removeEcho(id), ECHO_DURATION_MS + 300);
    timers.current.push(timer);
  };

  return (
    <div className="wr-pop relative flex items-center justify-center" style={{ animationDelay: '200ms' }}>
      {/* Soft warm core glow behind the heart */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-60 w-60 rounded-full opacity-55 blur-2xl sm:h-72 sm:w-72"
        style={{ background: `radial-gradient(circle, ${palette.accent}88 0%, transparent 72%)` }}
      />

      {/* Infinite ambient echoes (1 new echo every 3s across a 9s cycle) */}
      {[0, -3, -6].map((delaySec, idx) => (
        <img
          key={delaySec}
          src={LoyaltyHeartSvg}
          alt=""
          aria-hidden="true"
          draggable={false}
          data-testid={idx === 0 ? 'wrapped-loyalty-ambient-echo' : undefined}
          className="wr-heart-echo-loop pointer-events-none absolute h-48 w-[216px] select-none object-contain sm:h-56 sm:w-[252px]"
          style={{ animationDelay: `${delaySec}s` }}
        />
      ))}

      {/* Extra user-triggered echoes when the heart is clicked */}
      {echoes.map((id) => (
        <img
          key={id}
          src={LoyaltyHeartSvg}
          alt=""
          aria-hidden="true"
          draggable={false}
          data-testid="wrapped-loyalty-click-echo"
          onAnimationEnd={() => removeEcho(id)}
          className="wr-heart-echo pointer-events-none absolute h-48 w-[216px] select-none object-contain sm:h-56 sm:w-[252px]"
          style={{ '--wr-echo-dur': `${ECHO_DURATION_MS}ms` } as CSSProperties}
        />
      ))}

      {/* Interactive center heart (no outline) */}
      <button
        type="button"
        data-interactive
        data-testid="wrapped-loyalty-heart"
        aria-label="Send a loyalty heart pulse"
        onClick={spawnEcho}
        className="relative z-10 cursor-pointer border-0 bg-transparent p-2 outline-none transition-transform active:scale-90 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:rounded-full"
      >
        <img
          src={LoyaltyHeartSvg}
          alt="Loyalty heart"
          draggable={false}
          data-testid="wrapped-loyalty-heart-img"
          className="h-48 w-[216px] select-none object-contain drop-shadow-[0_0_28px_rgba(251,113,133,0.45)] sm:h-56 sm:w-[252px]"
        />
      </button>
    </div>
  );
}

function ExplorerBadgeHero({ palette }: { palette: ScenePalette }) {
  const badge = getPersonalityBadgeMeta('EXPLORER');
  return (
    <div
      data-testid="wrapped-explorer-badge"
      className="wr-pop relative flex h-44 w-44 items-center justify-center"
      style={{ animationDelay: '200ms' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full opacity-35 blur-2xl"
        style={{ backgroundColor: palette.accent }}
      />
      <img
        src={badge.image}
        alt="Explorer badge"
        draggable={false}
        className="wr-spin-slow relative h-full w-full select-none object-contain drop-shadow-xl"
      />
    </div>
  );
}

function SwallowBadgeHero({ palette }: { palette: ScenePalette }) {
  return (
    <div
      data-testid="wrapped-swallow-badge"
      className="wr-pop relative flex h-44 w-44 items-center justify-center"
      style={{ animationDelay: '200ms' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 rounded-full opacity-35 blur-2xl"
        style={{ backgroundColor: palette.accent }}
      />
      <img
        src={SwallowProfileBadgeImg}
        alt="Swallow badge"
        draggable={false}
        className="relative h-full w-full select-none object-contain drop-shadow-xl"
      />
    </div>
  );
}

function ProteinCardHero({
  palette,
  title,
  description,
  sharePct,
}: {
  palette: ScenePalette;
  title?: string | null;
  description?: string | null;
  sharePct?: number | null;
}) {
  return (
    <FlipCard3D
      testId="wrapped-protein-card"
      tiltTestId="wrapped-protein-card-tilt"
      allowSwipeFlip={false}
      faceStyle={{
        background:
          'linear-gradient(160deg, rgba(20, 30, 24, 0.96) 0%, rgba(16, 18, 18, 0.98) 100%)',
      }}
      front={
        <div className="relative flex h-full w-full flex-col items-center justify-between px-5 py-6">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(circle at 50% 40%, ${palette.accent}2E 0%, transparent 66%)`,
            }}
          />

          <span className="relative z-10 text-[10px] font-bold uppercase tracking-[0.22em] text-recap-accent">
            Protein of choice
          </span>

          <div
            className="wr-pop relative z-10 flex h-32 w-32 items-center justify-center"
            style={{ animationDelay: '220ms' }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full opacity-35 blur-2xl"
              style={{ backgroundColor: palette.accent }}
            />
            <img
              src={ProteinLoverBadgeImg}
              alt="Protein Lover badge"
              data-testid="wrapped-protein-badge-img"
              draggable={false}
              className="relative h-full w-full select-none object-contain drop-shadow-xl"
            />
          </div>

          <div className="relative z-10 flex flex-col items-center">
            {title && (
              <h2 className="text-xl font-extrabold leading-tight text-recap-primary sm:text-2xl">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-1.5 line-clamp-3 max-w-[92%] text-xs font-medium leading-relaxed text-recap-subtle">
                {description}
              </p>
            )}
          </div>

          <span className="relative z-10 text-[10px] font-bold uppercase tracking-[0.18em] text-recap-subtle">
            {typeof sharePct === 'number' && Number.isFinite(sharePct)
              ? `${Math.round(sharePct)}% of your plates`
              : 'Top protein pick'}
          </span>
        </div>
      }
    />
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

  let hero: ReactNode = null;
  switch (slide.category) {
    case 'LOYALTY':
      hero = <Heart palette={palette} />;
      break;
    case 'EXPLORER':
      hero = <ExplorerBadgeHero palette={palette} />;
      break;
    case 'SWALLOW':
      hero = <SwallowBadgeHero palette={palette} />;
      break;
    case 'SPICE':
      hero = <SpiceFlame />;
      break;
    case 'PROTEIN_CHAMPION': {
      const meta =
        slide.metadata && typeof slide.metadata === 'object' && !Array.isArray(slide.metadata)
          ? (slide.metadata as Partial<RecapProteinChampionMetadata>)
          : null;
      hero = (
        <ProteinCardHero
          palette={palette}
          title={slide.title}
          description={slide.description}
          sharePct={meta?.shareOfPlatesPercentage}
        />
      );
      break;
    }
    default:
      hero = null;
  }

  const isProtein = slide.category === 'PROTEIN_CHAMPION';

  return (
    <SceneShell
      palette={palette}
      ember={slide.category === 'SPICE'}
      testId={`wrapped-scene-stat-${slide.category.toLowerCase()}`}
    >

      <SceneBody>
      <div className="relative z-10 flex w-full flex-col items-center">
        {!isProtein && <Kicker>{KICKERS[slide.category] ?? slide.subtitle}</Kicker>}

        {hero && <div className="relative z-10 my-4 flex w-full justify-center">{hero}</div>}

        <div className="relative z-20 flex flex-col items-center">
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
          <Rise delay={700} as="p" className="wr-display text-2xl text-recap-accent">
            {slide.unit}
          </Rise>
        )}

        {!isProtein && (
          <>
            <Rise delay={900} as="h2" className="mt-4 max-w-sm text-xl font-extrabold">
              {slide.title}
            </Rise>
            <Rise delay={1150} as="p" className="mt-2 max-w-xs text-sm text-recap-muted">
              {slide.description}
            </Rise>
          </>
        )}
        <RankChip slide={slide} palette={palette} delay={isProtein ? 600 : 1500} />
        </div>
      </div>
      </SceneBody>
    </SceneShell>
  );
}
