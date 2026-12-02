import { TopMealBadge } from '../../badges/TopMealBadge';
import { getCategoryPalette } from '../palettes';
import { Confetti, CountUp, Kicker, RankChip, Rays, SceneShell } from '../primitives';
import { useAfter } from '../hooks';
import { readTopMeals, toNumber } from '../wrappedData';
import type { SceneProps } from './types';
import { Plate } from './IntroScene';

const RUNNER_UP_STEP = 550;

export function TopMealScene({ slide }: SceneProps) {
  const palette = getCategoryPalette('TOP_MEAL');
  const meals = readTopMeals(slide).slice(0, 5);
  const hero = meals[0] ?? {
    id: 0,
    name: slide.title,
    count: toNumber(slide.value) ?? 0,
    imageUrl: null,
  };
  const runnersUp = meals.slice(1).reverse(); // #5 → #2, a proper countdown
  const heroDelay = 500 + runnersUp.length * RUNNER_UP_STEP;
  const heroIn = useAfter(heroDelay);

  return (
    <SceneShell palette={palette} testId="wrapped-scene-top-meal">
      {heroIn && <Rays color={palette.accent} opacity={0.28} />}
      {heroIn && <Confetti colors={[palette.accent, '#FFFFFF', '#00A36C', '#7A1F0E']} count={36} />}

      <Kicker color={palette.accent}>Your most-ordered meals</Kicker>

      <div className="relative z-10 flex min-h-[260px] w-full flex-col items-center justify-center">
        {heroIn ? (
          <>
            <div className="wr-drop">
              {hero.imageUrl ? (
                <TopMealBadge imageUrl={hero.imageUrl} alt={hero.name} />
              ) : (
                <div
                  className="flex h-40 w-40 items-center justify-center rounded-full border-[6px]"
                  style={{
                    borderColor: palette.accent,
                    background: 'rgba(0,0,0,0.15)',
                    boxShadow: `0 0 50px ${palette.accent}66`,
                  }}
                >
                  <Plate size={132} />
                </div>
              )}
            </div>
            <p
              className="wr-rise mt-3 text-xs font-black uppercase tracking-[0.3em]"
              style={{ color: palette.accent, animationDelay: '500ms' }}
            >
              #1
            </p>
            <h2
              className="wr-slam wr-display mt-1 max-w-sm break-words text-[10vw] sm:text-5xl"
              style={{ animationDelay: '600ms' }}
              data-testid="wrapped-top-meal-name"
            >
              {hero.name}
            </h2>
            <p className="wr-rise mt-3 text-lg font-extrabold" style={{ animationDelay: '900ms' }}>
              <CountUp value={hero.count} delay={900} duration={1200} /> times. No regrets.
            </p>
          </>
        ) : (
          <p className="wr-display wr-blink text-[18vw] sm:text-8xl" aria-hidden="true">
            🥁
          </p>
        )}
      </div>

      {runnersUp.length > 0 && (
        <div className="relative z-10 mt-4 flex w-full max-w-xs flex-col-reverse gap-1.5">
          {runnersUp.map((meal, i) => {
            const rank = runnersUp.length + 1 - i;
            return (
              <div
                key={meal.id}
                className="wr-rise flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-bold"
                style={{
                  animationDelay: `${300 + i * RUNNER_UP_STEP}ms`,
                  background: 'rgba(0,0,0,0.18)',
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-6 shrink-0 text-xs" style={{ color: palette.accent }}>
                    #{rank}
                  </span>
                  <span className="truncate">{meal.name}</span>
                </span>
                <span className="shrink-0 tabular-nums">{meal.count}</span>
              </div>
            );
          })}
        </div>
      )}

      {heroIn && <RankChip slide={slide} palette={palette} delay={1400} />}
    </SceneShell>
  );
}
