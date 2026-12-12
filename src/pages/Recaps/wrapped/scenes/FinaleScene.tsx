import { useId, useRef, useState, type Ref } from 'react';
import { Download, RotateCcw, Share2 } from 'lucide-react';
import mealBowlGlyphUrl from '../../../../assets/recap/SVG/MealBowlGlyph.svg';
import { parseMealName } from '../../../../helpers/parsers';
import { InitialsShaderSvg } from '../../components/InitialsShaderSvg';
import { FINALE_PALETTE } from '../palettes';
import { Confetti, Kicker, Rise, SceneBody, SceneShell } from '../primitives';
import { buzz } from '../hooks';
import { sharePoster } from '../sharePoster';
import { formatCount, getFirstAndLastName, type WrappedSummary } from '../wrappedData';
import { useMealImageResolver, useMealImages } from '../mealImageContext';



/** On-screen recap summary card modeled after the attached layout with animated shader initials. */
export function PosterPreview({
  summary,
  cardRef,
}: {
  summary: WrappedSummary;
  cardRef?: Ref<HTMLDivElement>;
}) {
  const ribbonGradId = useId();
  const shortTopMeal = summary.topMeals[0] ? parseMealName(summary.topMeals[0].name) : null;
  const twinParts = getFirstAndLastName(summary.twinName);
  const twinDisplay = [twinParts.first, twinParts.last].filter(Boolean).join(' ') || null;

  const rows: Array<{ label: string; value: string; testId?: string }> = [];
  if (shortTopMeal) rows.push({ label: 'TOP MEAL', value: shortTopMeal });
  if (summary.personalityLabel)
    rows.push({ label: 'PERSONALITY TYPE', value: summary.personalityLabel });
  if (twinDisplay) rows.push({ label: 'TASTE TWIN', value: twinDisplay });
  if (summary.totalMeals !== null) {
    rows.push({
      label: 'MEALS ORDERED',
      value: formatCount(summary.totalMeals),
      testId: 'wrapped-poster-total',
    });
  }

  return (
    <div
      ref={cardRef}
      data-testid="wrapped-poster"
      className="wr-pop relative mx-auto flex aspect-[9/16] w-[min(64vw,260px)] flex-col items-center overflow-hidden rounded-2xl border border-white/15 text-center text-white shadow-2xl"
      style={{
        backgroundColor: '#1E1E20',
        animationDelay: '200ms',
      }}
    >
      {/* Top hero: white bowl glyph + thermal-shader initials */}
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-1 overflow-hidden px-3 py-2 text-center">
        <img
          src={mealBowlGlyphUrl}
          alt=""
          aria-hidden="true"
          className="h-6 w-6 object-contain"
        />
        <InitialsShaderSvg
          name={summary.fullName ?? summary.firstName}
          testId="wrapped-poster-initials"
        />
      </div>

      {/* Horizontal bordered summary rows matching the summary layout */}
      <div className="flex w-full flex-col items-center text-center">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex w-full flex-col items-center justify-center border-t border-white/10 px-3 py-2 text-center"
          >
            <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-zinc-400">
              {row.label}
            </p>
            <p
              data-testid={row.testId}
              className="mt-0.5 line-clamp-3 text-sm font-bold uppercase leading-tight tracking-tight text-white"
            >
              {row.value}
            </p>
          </div>
        ))}
      </div>

      {/* Bottom notched ribbon gradient (#F8E0A2 -> #AD90C8 -> #847AFF) */}
      <svg
        viewBox="0 0 360 34"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="block h-6 w-full shrink-0"
      >
        <defs>
          <linearGradient id={ribbonGradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#F8E0A2" />
            <stop offset="50%" stopColor="#AD90C8" />
            <stop offset="100%" stopColor="#847AFF" />
          </linearGradient>
        </defs>
        <path
          d="M0 14 H122 C131 14 134 0 143 0 H217 C226 0 229 14 238 14 H360 V34 H0 Z"
          fill={`url(#${ribbonGradId})`}
        />
      </svg>
    </div>
  );
}

type ShareState = 'idle' | 'working' | 'shared' | 'downloaded' | 'error';

export function FinaleScene({
  summary,
  onReplay,
}: {
  summary: WrappedSummary;
  onReplay: () => void;
  onClose?: () => void;
}) {
  const palette = FINALE_PALETTE;
  const posterRef = useRef<HTMLDivElement | null>(null);
  const [shareState, setShareState] = useState<ShareState>('idle');
  const heroImages = useMealImages(summary.topMeals[0] ?? null);
  const resolve = useMealImageResolver();

  const share = async () => {
    if (shareState === 'working') return;
    setShareState('working');
    try {
      const runnerImages = summary.topMeals.slice(1, 5).map((meal) => resolve(meal));
      const outcome = await sharePoster(summary, {
        element: posterRef.current,
        heroImages,
        runnerImages,
      });
      setShareState(outcome === 'cancelled' ? 'idle' : outcome);
      if (outcome !== 'cancelled') buzz([20, 30, 20]);
    } catch {
      setShareState('error');
    }
  };

  const shareLabel: Record<ShareState, string> = {
    idle: 'Share my Wrapped',
    working: 'Plating it up…',
    shared: 'Shared! Share again',
    downloaded: 'Saved!',
    error: "Couldn't create it — try again",
  };

  return (
    <SceneShell palette={palette} testId="wrapped-scene-finale">
      <Confetti
        colors={['#d5a2f7ff', '#e0d28bff', '#FFFFFF', '#EDE9FE', '#DDD6FE']}
        count={46}
        sizeRange={[2, 4]}
        loop
      />

      <SceneBody>
        <div className="relative z-30 flex w-full flex-col items-center">
          <Kicker color={palette.accent}>
            That's a wrap{summary.firstName ? `, ${summary.firstName}` : ''}
          </Kicker>
          <PosterPreview cardRef={posterRef} summary={summary} />

          <Rise delay={500} className="mt-5 flex w-[80%] max-w-xs flex-col gap-2.5">
            <div data-interactive className="flex flex-col gap-2.5">
              <button
                type="button"
                data-testid="wrapped-share"
                onClick={share}
                disabled={shareState === 'working'}
                className="flex items-center justify-center gap-2 rounded-full bg-white px-2 py-3.5 text-sm font-bold uppercase tracking-wider text-black transition-transform active:scale-95 disabled:opacity-70"
              >
                {shareState === 'downloaded' ? <Download size={18} /> : <Share2 size={18} />}
                {shareLabel[shareState]}
              </button>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  data-testid="wrapped-replay"
                  onClick={onReplay}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-3 text-xs font-bold uppercase tracking-wider"
                >
                  <RotateCcw size={16} /> Replay
                </button>
              </div>
            </div>
          </Rise>
        </div>
      </SceneBody>
    </SceneShell>
  );
}
