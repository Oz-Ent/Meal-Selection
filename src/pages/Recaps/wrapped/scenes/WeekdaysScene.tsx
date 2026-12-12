import { useEffect, useMemo, useState } from 'react';
import { INSIGHT_PALETTES } from '../palettes';
import { Kicker, Rise, SceneBody, SceneShell } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import { buzz, prefersReducedMotion } from '../hooks';
import { WEEKDAY_LONG, WEEKDAY_SHORT, type WeekdayFavourite } from '../history';
import type { InsightSceneProps } from './types';

const CYCLE_MS = 1900;

function headline(weekdays: WeekdayFavourite[]): string {
  const names = weekdays.filter((w) => w.top).map((w) => w.top!.meal.name.toLowerCase());
  const distinct = new Set(names).size;
  if (distinct === 1) return 'Same plate, every single day.';
  if (distinct <= 2) return 'A creature of habit.';
  if (distinct >= 5) return 'A different mood every day.';
  return 'Every day has its plate.';
}

/** Monday to Friday, each with its signature plate. Cycles on its own; tap a day to take over. */
export function WeekdaysScene({ summary }: InsightSceneProps) {
  const palette = INSIGHT_PALETTES.weekdays;
  const weekdays = useMemo(() => summary.history?.weekdays ?? [], [summary.history]);
  const firstWithMeal = Math.max(
    0,
    weekdays.findIndex((w) => w.top),
  );
  const [active, setActive] = useState(firstWithMeal);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (manual || prefersReducedMotion() || weekdays.length === 0) return;
    const timer = window.setInterval(() => {
      setActive((current) => {
        for (let step = 1; step <= weekdays.length; step += 1) {
          const next = (current + step) % weekdays.length;
          if (weekdays[next]?.top) return next;
        }
        return current;
      });
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [manual, weekdays]);

  const day = weekdays[active];
  if (!day) return null;

  return (
    <SceneShell
      palette={palette}
      testId="wrapped-scene-weekdays"
      background={`radial-gradient(circle at 50% 45%, #0A7A4E 0%, ${palette.bg} 62%)`}
    >
      <SceneBody>
      <Kicker color={palette.accent}>Your week on a plate</Kicker>
      <Rise
        delay={100}
        as="h2"
        className="wr-display max-w-xs text-[8vw] leading-tight sm:text-4xl"
      >
        {headline(weekdays)}
      </Rise>

      <div data-interactive role="tablist" aria-label="Weekdays" className="mt-6 flex gap-1.5">
        {weekdays.map((w) => {
          const selected = w.weekday === active;
          return (
            <button
              key={w.weekday}
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={!w.top}
              data-testid={`wrapped-weekday-${w.weekday}`}
              onClick={() => {
                setManual(true);
                setActive(w.weekday);
                buzz(10);
              }}
              className="rounded-full px-3 py-2 text-xs font-black uppercase tracking-wider transition-all duration-300 disabled:opacity-30"
              style={{
                background: selected ? palette.accent : 'rgba(255,255,255,0.1)',
                color: selected ? '#1B1405' : palette.ink,
                transform: selected ? 'translateY(-2px) scale(1.06)' : undefined,
              }}
            >
              {WEEKDAY_SHORT[w.weekday]}
            </button>
          );
        })}
      </div>

      {day.top && (
        <div
          key={day.weekday}
          className="mt-6 flex flex-col items-center"
          data-testid="wrapped-weekday-detail"
        >
          <div className="wr-plate-in">
            <MealPhoto meal={day.top.meal} size={190} testId="wrapped-weekday-photo" />
          </div>
          <p
            className="wr-rise mt-4 text-sm font-bold uppercase tracking-[0.2em]"
            style={{ color: palette.muted }}
          >
            {WEEKDAY_LONG[day.weekday]}s are for
          </p>
          <p
            className="wr-rise wr-display mt-1 max-w-xs text-[7.5vw] leading-tight sm:text-3xl"
            style={{ color: palette.accent, animationDelay: '80ms' }}
          >
            {day.top.meal.name}
          </p>
          <p
            className="wr-rise mt-2 text-sm font-semibold"
            style={{ color: palette.muted, animationDelay: '160ms' }}
          >
            {day.top.count} of your {day.plates} {WEEKDAY_LONG[day.weekday]} lunches
          </p>
        </div>
      )}
      </SceneBody>
    </SceneShell>
  );
}
