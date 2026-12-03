import { useState } from 'react';
import { Download, RotateCcw, Share2, X } from 'lucide-react';
import { BRAND, FINALE_PALETTE } from '../palettes';
import { Confetti, Kicker, Rise, SceneShell, WeaveBand } from '../primitives';
import { buzz } from '../hooks';
import { sharePoster } from '../sharePoster';
import { formatCount, ordinal, type WrappedSummary } from '../wrappedData';
import { MealPhoto } from '../MealPhoto';
import { useMealImageResolver, useMealImages } from '../mealImageContext';

/** On-screen version of the share poster so people see exactly what they'll post. */
export function PosterPreview({ summary }: { summary: WrappedSummary }) {
  return (
    <div
      data-testid="wrapped-poster"
      className="wr-pop relative mx-auto flex aspect-[9/16] w-[min(58vw,250px)] flex-col overflow-hidden rounded-2xl text-left shadow-2xl"
      style={{
        background: `radial-gradient(circle at 50% 28%, ${summary.personalityColor} 0%, ${BRAND.deepGreen} 48%, #030A06 100%)`,
        color: '#FFFFFF',
        animationDelay: '200ms',
      }}
    >
      <WeaveBand
        colors={[BRAND.plantain, BRAND.pepper, BRAND.leaf, '#0B0B0B']}
        position="top"
        height={6}
      />
      <div className="flex flex-1 flex-col px-3.5 pb-3 pt-4">
        <p
          className="text-center text-[8px] font-extrabold tracking-[0.2em]"
          style={{ color: BRAND.plantain }}
        >
          EDZIBAN WRAPPED {summary.year}
        </p>
        {summary.totalMeals !== null && (
          <div className="mt-2 text-center">
            <p className="wr-display text-5xl">{formatCount(summary.totalMeals)}</p>
            <p className="text-[9px] font-black tracking-widest" style={{ color: BRAND.plantain }}>
              PLATES CLEARED
            </p>
          </div>
        )}
        {summary.personalityLabel && (
          <p
            className="mx-auto mt-2 rounded-full px-3 py-1 text-center text-[10px] font-black uppercase"
            style={{ background: summary.personalityColor }}
          >
            {summary.personalityLabel}
          </p>
        )}
        {summary.topMeals[0] && (
          <div className="mt-3 flex items-center gap-2">
            <MealPhoto meal={summary.topMeals[0]} size={62} testId="wrapped-poster-photo" />
            <div className="min-w-0">
              <p
                className="text-[7px] font-extrabold tracking-widest"
                style={{ color: BRAND.plantain }}
              >
                YOUR #1 PLATE
              </p>
              <p className="line-clamp-2 text-[11px] font-black leading-tight">
                {summary.topMeals[0].name}
              </p>
              <p className="text-[9px] font-bold opacity-75">
                {summary.topMeals[0].count}× this year
              </p>
            </div>
          </div>
        )}
        <div className="mt-2 space-y-0.5">
          {summary.topMeals.slice(1, 4).map((meal, i) => (
            <p
              key={meal.id}
              className="flex items-center justify-between gap-2 text-[9px] font-bold"
            >
              <span className="flex min-w-0 items-center gap-1">
                <span style={{ color: BRAND.plantain }}>{i + 2}</span>
                <MealPhoto meal={meal} size={16} shadow={false} />
                <span className="truncate">{meal.name}</span>
              </span>
              <span className="shrink-0 opacity-70">{meal.count}×</span>
            </p>
          ))}
        </div>
        <div className="mt-auto grid grid-cols-2 gap-1.5">
          {summary.twinName && (
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <p
                className="text-[7px] font-extrabold tracking-widest"
                style={{ color: BRAND.plantain }}
              >
                TASTE TWIN
              </p>
              <p className="truncate text-[10px] font-extrabold">{summary.twinName}</p>
            </div>
          )}
          {summary.bestRank && (
            <div className="rounded-lg bg-white/10 px-2 py-1.5">
              <p
                className="text-[7px] font-extrabold tracking-widest"
                style={{ color: BRAND.plantain }}
              >
                OFFICE RANK
              </p>
              <p className="truncate text-[10px] font-extrabold">
                {ordinal(summary.bestRank.rank)} of {summary.bestRank.total} ·{' '}
                {summary.bestRank.label}
              </p>
            </div>
          )}
        </div>
      </div>
      <WeaveBand
        colors={[BRAND.plantain, BRAND.pepper, BRAND.leaf, '#0B0B0B']}
        position="bottom"
        height={6}
      />
    </div>
  );
}

type ShareState = 'idle' | 'working' | 'shared' | 'downloaded' | 'error';

export function FinaleScene({
  summary,
  onReplay,
  onClose,
}: {
  summary: WrappedSummary;
  onReplay: () => void;
  onClose: () => void;
}) {
  const palette = FINALE_PALETTE;
  const [shareState, setShareState] = useState<ShareState>('idle');
  const heroImages = useMealImages(summary.topMeals[0] ?? null);
  const resolve = useMealImageResolver();

  const share = async () => {
    if (shareState === 'working') return;
    setShareState('working');
    try {
      const runnerImages = summary.topMeals.slice(1, 5).map((meal) => resolve(meal));
      const outcome = await sharePoster(summary, { heroImages, runnerImages });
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
    downloaded: 'Saved! Post it everywhere',
    error: "Couldn't create it — try again",
  };

  return (
    <SceneShell palette={palette} testId="wrapped-scene-finale">
      <Confetti
        colors={[BRAND.plantain, BRAND.pepper, BRAND.leaf, BRAND.gold, '#FFFFFF']}
        count={40}
        loop
      />

      <div className="relative z-30 flex w-full flex-col items-center">
        <Kicker color={palette.accent}>
          That's a wrap{summary.firstName ? `, ${summary.firstName}` : ''}
        </Kicker>
        <PosterPreview summary={summary} />

        <Rise delay={500} className="mt-5 flex w-full max-w-xs flex-col gap-2.5">
          <div data-interactive className="flex flex-col gap-2.5">
            <button
              type="button"
              data-testid="wrapped-share"
              onClick={share}
              disabled={shareState === 'working'}
              className="flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-extrabold uppercase tracking-wider text-black transition-transform active:scale-95 disabled:opacity-70"
              style={{ background: BRAND.plantain }}
            >
              {shareState === 'downloaded' ? <Download size={18} /> : <Share2 size={18} />}
              {shareLabel[shareState]}
            </button>
            <div className="flex gap-2.5">
              <button
                type="button"
                data-testid="wrapped-replay"
                onClick={onReplay}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-white/30 px-4 py-3 text-xs font-bold uppercase tracking-wider"
              >
                <RotateCcw size={16} /> Replay
              </button>
              <button
                type="button"
                data-testid="wrapped-done"
                onClick={onClose}
                className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-white/30 px-4 py-3 text-xs font-bold uppercase tracking-wider"
              >
                <X size={16} /> Done
              </button>
            </div>
          </div>
        </Rise>

        {summary.twinName && (
          <Rise
            delay={900}
            as="p"
            className="mt-4 max-w-xs text-xs font-semibold"
            style={{ color: palette.muted }}
          >
            Send it to {summary.twinName.split(' ')[0]} first. Then compare with the whole office.
          </Rise>
        )}
      </div>
    </SceneShell>
  );
}
