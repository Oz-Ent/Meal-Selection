import { useMemo } from 'react';
import * as apiQueries from '../../api/useApiQueries';
import { DEMO_RECAP } from './wrapped/demoRecap';
import { buildDemoHistory } from './wrapped/demoHistory';
import { buildHistoryInsights } from './wrapped/history';
import { buildMealImageResolver } from './wrapped/mealImages';

/** `?demo=wrapped` on a local dev host plays the demo story without real data. */
export function isLocalRecapDemo(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  const isLocal =
    host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
  return isLocal && new URLSearchParams(window.location.search).get('demo') === 'wrapped';
}

export function resolveRecapYear(
  rawYear: string | null | undefined,
  fallbackYear?: number,
): number {
  if (rawYear) {
    const parsed = Number(rawYear);
    if (Number.isInteger(parsed) && parsed >= 2000 && parsed <= 2100) {
      return parsed;
    }
  }
  return fallbackYear ?? new Date().getFullYear();
}

export function useRecapStoryData(year: number) {
  const demo = useMemo(() => isLocalRecapDemo(), []);

  const recapQuery = apiQueries.useTasteProfileRecapQuery({ year }, { enabled: !demo });
  const mealsQuery = apiQueries.useMealsQuery();
  const historyQuery = apiQueries.useYearMealHistoryQuery(year, { enabled: !demo });

  const meals = mealsQuery?.data?.meals;
  const resolveMealImage = useMemo(() => buildMealImageResolver(meals), [meals]);

  const historyWeeks = historyQuery?.data;
  const history = useMemo(
    () => buildHistoryInsights(demo ? buildDemoHistory(year) : historyWeeks, year),
    [demo, historyWeeks, year],
  );

  const recapData = demo ? DEMO_RECAP : recapQuery?.data;
  const isLoading = !demo && (Boolean(recapQuery?.isLoading) || Boolean(historyQuery?.isLoading));
  const isError = !demo && Boolean(recapQuery?.isError);
  const cards = Array.isArray(recapData?.cards) ? recapData.cards : [];

  return {
    demo,
    cards,
    history,
    resolveMealImage,
    isLoading,
    isError,
  };
}
