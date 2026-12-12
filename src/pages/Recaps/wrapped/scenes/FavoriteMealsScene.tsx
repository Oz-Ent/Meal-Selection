import { useMemo, useState } from 'react';
import { parseMealName } from '../../../../helpers/parsers';
import { FavoriteMealsCarousel } from '../../components/FavoriteMealsCarousel';
import type { CountedMeal } from '../history';
import { getCategoryPalette } from '../palettes';
import { Kicker, SceneShell } from '../primitives';
import { readTopMeals, toNumber } from '../wrappedData';
import type { SceneProps } from './types';

const MAX_MEALS = 20;

export function FavoriteMealsScene({ slide, summary }: SceneProps) {
  const palette = getCategoryPalette('TOP_MEAL');

  const topMeals = useMemo<CountedMeal[]>(() => {
    if (summary.counted.length > 0) {
      return summary.counted.slice(0, MAX_MEALS);
    }
    const slideMeals = readTopMeals(slide).map((m) => ({
      id: m.id || undefined,
      name: m.name,
      count: m.count,
      imageUrl: m.imageUrl,
    }));
    if (slideMeals.length > 0) {
      return slideMeals.slice(0, MAX_MEALS);
    }
    return [{ id: 0, name: slide.title, count: toNumber(slide.value) ?? 0, imageUrl: null }];
  }, [summary.counted, slide]);

  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = topMeals.length > 0 ? Math.min(activeIndex, topMeals.length - 1) : 0;
  const activeMeal = topMeals[safeIndex] ?? null;

  return (
    <SceneShell palette={palette} testId="wrapped-scene-top-meal" bleed>
      <div className="pointer-events-none absolute inset-x-0 top-16 z-30 flex flex-col items-center text-center sm:top-20">
        <Kicker>Your favorite meals</Kicker>
        <span className="mt-1.5 max-w-[70%] text-sm font-medium text-recap-secondary sm:text-sm">
          You chose {summary.counted.length} meals this year. Scroll through your 20 favourite meals of the year
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <FavoriteMealsCarousel meals={topMeals} activeIndex={safeIndex} onChange={setActiveIndex} />

        {activeMeal && (
          <div
            data-testid="favorite-meals-info"
            className="flex w-full flex-col items-center justify-center text-center"
          >
            <div className="flex items-baseline gap-1.5">
              <span
                data-testid="favorite-meal-rank"
                aria-live="polite"
                className="text-lg font-bold tracking-tight tabular-nums text-recap-accent sm:text-lg"
              >
                {safeIndex + 1}
              </span>
              <span className="text-lg font-semibold tabular-nums text-recap-muted">
                of {topMeals.length}
              </span>

            </div>

            <h2
              data-testid="favorite-meal-name"
              className="mt-1 max-w-[80%] break-words font-recap-display text-4xl font-extrabold leading-tight tracking-tight text-recap-primary sm:text-3xl"
            >
              {parseMealName(activeMeal.name)}
            </h2>

            {activeMeal.count > 0 && (
              <p
                data-testid="favorite-meal-count"
                className="mt-1 text-lg font-semibold tabular-nums text-recap-secondary sm:text-base"
              >
                {activeMeal.count} {activeMeal.count === 1 ? 'order' : 'orders'}
              </p>
            )}
          </div>
        )}
      </div>
    </SceneShell>
  );
}

export default FavoriteMealsScene;
