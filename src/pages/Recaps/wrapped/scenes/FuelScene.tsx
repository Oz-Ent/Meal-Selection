import type { CSSProperties } from 'react';
import { INSIGHT_PALETTES } from '../palettes';
import { CountUp, Kicker, Rise, SceneShell } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import { formatCount } from '../wrappedData';
import type { HistoryInsights, MealTally } from '../history';
import type { InsightSceneProps } from './types';

/** Roughly what a marathon burns, and an adult's daily energy needs. */
const MARATHON_KCAL = 2600;
const DAILY_KCAL = 2000;

function heaviest(history: HistoryInsights): MealTally | null {
  return history.tallies.reduce<MealTally | null>(
    (best, t) => ((t.meal.calories ?? 0) > (best?.meal.calories ?? 0) ? t : best),
    null,
  );
}

/** Total calories from the year's plates, with a gauge for the average plate. */
export function FuelScene({ summary }: InsightSceneProps) {
  const palette = INSIGHT_PALETTES.fuel;
  const history = summary.history;
  if (!history) return null;

  const knownPlates = history.days.filter((d) => d.meal?.calories).length || 1;
  const average = Math.round(history.calories / knownPlates);
  // Needle sweeps from light (300 kcal) to heavy (1,000 kcal)
  const angle = Math.max(-90, Math.min(90, ((average - 300) / 700) * 180 - 90));
  const heavy = heaviest(history);

  return (
    <SceneShell
      palette={palette}
      testId="wrapped-scene-fuel"
      background={`radial-gradient(circle at 50% 30%, #FFB347 0%, ${palette.bg} 55%, #C2410C 100%)`}
    >
      <Kicker color={palette.ink}>Fuel gauge</Kicker>
      <p className="text-sm font-bold" style={{ color: palette.muted }}>
        This year, office lunch gave you
      </p>
      <h2
        className="wr-display mt-1 text-[16vw] leading-none sm:text-7xl"
        data-testid="wrapped-fuel-total"
      >
        <CountUp value={history.calories} duration={2000} />
      </h2>
      <p className="wr-display text-2xl" style={{ color: '#7C2D12' }}>
        calories
      </p>

      <div className="relative mt-6 h-[92px] w-[184px]" aria-hidden="true">
        <div
          className="absolute inset-0 rounded-t-full"
          style={{
            background:
              'conic-gradient(from -90deg at 50% 100%, #FDE68A 0deg, #FB923C 90deg, #B91C1C 180deg, transparent 180deg)',
          }}
        />
        <div
          className="absolute inset-x-[18px] bottom-0 top-[18px] rounded-t-full"
          style={{ background: '#E85D10' }}
        />
        <div
          className="wr-needle absolute bottom-0 left-1/2 h-[82px] w-1.5 origin-bottom -translate-x-1/2 rounded-full bg-[#1F0A00]"
          style={{ '--wr-needle': `${angle}deg` } as CSSProperties}
        />
        <div className="absolute -bottom-2 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full bg-[#1F0A00]" />
      </div>
      <Rise delay={1400} as="p" className="mt-4 text-base font-black">
        {formatCount(average)} kcal on an average plate
      </Rise>

      <Rise delay={1800} className="mt-4 flex flex-wrap justify-center gap-2">
        <span className="rounded-full bg-black/15 px-3 py-1.5 text-xs font-extrabold">
          🏃 {formatCount(history.calories / MARATHON_KCAL)} marathons' worth
        </span>
        <span className="rounded-full bg-black/15 px-3 py-1.5 text-xs font-extrabold">
          📅 {formatCount(history.calories / DAILY_KCAL)} days of an adult's energy
        </span>
      </Rise>

      {heavy?.meal.calories ? (
        <Rise
          delay={2300}
          className="mt-5 flex items-center gap-3 rounded-2xl bg-black/15 p-2.5 pr-4 text-left"
        >
          <MealPhoto meal={heavy.meal} size={52} shadow={false} />
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-widest">Heaviest hitter</p>
            <p className="truncate text-sm font-black">{heavy.meal.name}</p>
            <p className="text-xs font-semibold" style={{ color: palette.muted }}>
              {formatCount(heavy.meal.calories)} kcal a plate · {heavy.count}×
            </p>
          </div>
        </Rise>
      ) : null}
    </SceneShell>
  );
}
