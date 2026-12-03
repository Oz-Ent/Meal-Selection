import { getCategoryPalette } from '../palettes';
import { Confetti, CountUp, Kicker, RankChip, Rays, SceneShell } from '../primitives';
import { useAfter } from '../hooks';
import { MealPhoto } from '../MealPhoto';
import { readTopMeals, toNumber } from '../wrappedData';
import type { SceneProps } from './types';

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

      <div className="relative z-10 flex min-h-[280px] w-full flex-col items-center justify-center">
        {heroIn ? (
          <>
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute inset-[-14px] rounded-full"
                style={{
                  background: `radial-gradient(circle, ${palette.accent}AA 40%, transparent 70%)`,
                }}
              />
              <div className="wr-plate-in relative">
                <div className="wr-spin-slow" style={{ animationDuration: '60s' }}>
                  <MealPhoto meal={hero} size={200} testId="wrapped-top-meal-photo" />
                </div>
              </div>
              <span
                className="wr-pop wr-display absolute -right-2 -top-1 flex h-14 w-14 items-center justify-center rounded-full text-xl shadow-xl"
                style={{ background: palette.accent, color: '#7A1F0E', animationDelay: '700ms' }}
              >
                #1
              </span>
            </div>
            <h2
              className="wr-slam wr-display mt-4 max-w-sm break-words text-[10vw] sm:text-5xl"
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
                className="wr-rise flex items-center justify-between gap-2 rounded-2xl py-1.5 pl-1.5 pr-3 text-left text-sm font-bold"
                style={{
                  animationDelay: `${300 + i * RUNNER_UP_STEP}ms`,
                  background: 'rgba(0,0,0,0.18)',
                }}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <MealPhoto meal={meal} size={34} shadow={false} />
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
