import { INSIGHT_PALETTES } from '../palettes';
import { CountUp, Kicker, Rise, SceneShell } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import { WEEKDAY_SHORT, formatDay, type HistoryDay } from '../history';
import type { InsightSceneProps } from './types';

const MILESTONES = [50, 100, 150, 200, 250];

/** Where the year started, where it is now, and the milestone plates along the way. */
export function FirstLastScene({ summary }: InsightSceneProps) {
  const palette = INSIGHT_PALETTES['first-last'];
  const history = summary.history;
  if (!history?.firstPlate?.meal || !history.lastPlate?.meal) return null;

  const first = history.firstPlate;
  const last = history.lastPlate;
  const sameMeal = first.meal!.name.toLowerCase() === last.meal!.name.toLowerCase();
  const mealDays = history.days.filter((d) => d.type === 'MEAL');
  const milestones = MILESTONES.filter((n) => n <= mealDays.length)
    .slice(-3)
    .map((n) => ({ n, day: mealDays[n - 1] }));

  return (
    <SceneShell palette={palette} testId="wrapped-scene-first-last">
      <Kicker color={palette.accent}>First plate, latest plate</Kicker>

      <div className="flex w-full max-w-sm items-start justify-between gap-2">
        <Bookend
          label="Where it started"
          day={first}
          delay={200}
          align="left"
          accent={palette.accent}
        />
        <Bookend
          label="Latest plate"
          day={last}
          delay={700}
          align="right"
          accent={palette.accent}
        />
      </div>

      <div className="relative mt-3 w-full max-w-[260px]" aria-hidden="true">
        <div
          className="wr-grow-x h-[3px] rounded-full"
          style={{
            background: `repeating-linear-gradient(90deg, ${palette.accent} 0 8px, transparent 8px 14px)`,
            animationDelay: '1000ms',
          }}
        />
      </div>
      <Rise delay={1200} as="p" className="mt-3 text-lg font-black">
        <CountUp value={history.plates} delay={1200} /> plates along the way
      </Rise>
      <Rise delay={1500} as="p" className="mt-1 max-w-xs text-sm" style={{ color: palette.muted }}>
        {sameMeal ? 'Full circle. Same plate, start to finish.' : 'Look how far you have come.'}
      </Rise>

      {milestones.length > 0 && (
        <Rise delay={1900} className="mt-6 w-full max-w-sm">
          <p
            className="mb-2 text-[10px] font-extrabold uppercase tracking-[0.25em]"
            style={{ color: palette.accent }}
          >
            Milestone plates
          </p>
          <div className="flex justify-center gap-3">
            {milestones.map(({ n, day }, i) => (
              <div
                key={n}
                className="wr-tile-in flex w-24 flex-col items-center"
                style={{ animationDelay: `${2000 + i * 200}ms` }}
              >
                <div className="relative">
                  <MealPhoto meal={day.meal} size={64} shadow={false} />
                  <span
                    className="absolute -right-2 -top-1 rounded-full px-1.5 py-0.5 text-[10px] font-black text-black"
                    style={{ background: palette.accent }}
                  >
                    #{n}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[10px] font-bold leading-tight">
                  {day.meal?.name}
                </p>
                <p className="text-[10px]" style={{ color: palette.muted }}>
                  {formatDay(day.date)}
                </p>
              </div>
            ))}
          </div>
        </Rise>
      )}
    </SceneShell>
  );
}

function Bookend({
  label,
  day,
  delay,
  align,
  accent,
}: {
  label: string;
  day: HistoryDay;
  delay: number;
  align: 'left' | 'right';
  accent: string;
}) {
  return (
    <div
      className={`wr-tile-in flex w-1/2 flex-col items-center ${align === 'right' ? 'mt-10' : ''}`}
      style={{ animationDelay: `${delay}ms` }}
      data-testid={`wrapped-${align === 'left' ? 'first' : 'last'}-plate`}
    >
      <p
        className="text-[10px] font-extrabold uppercase tracking-[0.2em]"
        style={{ color: accent }}
      >
        {label}
      </p>
      <p className="mb-2 text-xs font-bold opacity-70">
        {WEEKDAY_SHORT[day.weekday]} {formatDay(day.date)}
      </p>
      <MealPhoto meal={day.meal} size={132} />
      <p className="mt-2 line-clamp-2 text-sm font-extrabold leading-tight">{day.meal?.name}</p>
    </div>
  );
}
