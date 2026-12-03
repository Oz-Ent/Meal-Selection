import { useMemo, useState, type PointerEvent } from 'react';
import { INSIGHT_PALETTES } from '../palettes';
import { Kicker, Rise, SceneShell } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import { buzz } from '../hooks';
import { MONTH_LONG, MONTH_SHORT, formatDay, type HistoryDay } from '../history';
import type { InsightSceneProps } from './types';

const DAY_MS = 24 * 60 * 60 * 1000;

interface Cell {
  stamp: string;
  date: Date;
  record: HistoryDay | null;
}

/** Every workday of the months on record, Monday to Friday. */
function buildMonths(days: HistoryDay[], year: number) {
  const byStamp = new Map(days.map((d) => [d.date.toISOString().slice(0, 10), d]));
  const first = days[0]?.date.getUTCMonth() ?? 0;
  const last = days[days.length - 1]?.date.getUTCMonth() ?? 11;
  const months: Array<{ month: number; cells: Cell[] }> = [];
  for (let month = first; month <= last; month += 1) {
    const cells: Cell[] = [];
    for (let t = Date.UTC(year, month, 1); new Date(t).getUTCMonth() === month; t += DAY_MS) {
      const date = new Date(t);
      const weekday = date.getUTCDay();
      if (weekday === 0 || weekday === 6) continue;
      const stamp = date.toISOString().slice(0, 10);
      cells.push({ stamp, date, record: byStamp.get(stamp) ?? null });
    }
    months.push({ month, cells });
  }
  return months;
}

function cellColor(cell: Cell, accent: string): string {
  switch (cell.record?.type) {
    case 'MEAL':
      return accent;
    case 'NO_MEAL':
      return '#F43F5E';
    case 'HOLIDAY':
      return '#FBBF24';
    case 'UNAVAILABLE':
      return 'rgba(255,255,255,0.25)';
    default:
      return 'rgba(255,255,255,0.08)';
  }
}

/** A year-long heatmap of lunches. Drag a finger across it to scrub through the plates. */
export function CalendarScene({ summary }: InsightSceneProps) {
  const palette = INSIGHT_PALETTES.calendar;
  const history = summary.history;
  const months = useMemo(() => (history ? buildMonths(history.days, history.year) : []), [history]);
  const [selected, setSelected] = useState<string | null>(null);

  if (!history) return null;

  const cellsByStamp = new Map(months.flatMap((m) => m.cells.map((c) => [c.stamp, c] as const)));
  const current = selected ? (cellsByStamp.get(selected) ?? null) : null;

  const pickFromPoint = (event: PointerEvent<HTMLDivElement>) => {
    // Pointer capture on touch keeps the target on the first cell, so look up what's under the finger
    const target =
      typeof document.elementFromPoint === 'function'
        ? document.elementFromPoint(event.clientX, event.clientY)
        : event.target;
    const stamp = target instanceof HTMLElement ? target.dataset.stamp : undefined;
    if (stamp && stamp !== selected) {
      setSelected(stamp);
      buzz(6);
    }
  };

  return (
    <SceneShell palette={palette} testId="wrapped-scene-calendar">
      <Kicker color={palette.accent}>Your year, day by day</Kicker>
      <Rise delay={100} as="h2" className="wr-display text-[8vw] leading-tight sm:text-4xl">
        {history.longestStreak >= 5
          ? `${history.longestStreak} lunches in a row`
          : `${history.plates} lunches on the calendar`}
      </Rise>
      {history.busiestMonth && (
        <Rise
          delay={250}
          as="p"
          className="mt-2 max-w-xs text-sm font-semibold"
          style={{ color: palette.muted }}
        >
          {MONTH_LONG[history.busiestMonth.month]} was your hungriest month:{' '}
          {history.busiestMonth.plates} plates.
        </Rise>
      )}

      <div
        data-interactive
        data-testid="wrapped-calendar"
        className="mt-5 w-full max-w-sm touch-none select-none rounded-2xl bg-white/5 p-3"
        onPointerDown={pickFromPoint}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') pickFromPoint(e);
        }}
      >
        {months.map(({ month, cells }, row) => (
          <div key={month} className="flex items-center gap-2 py-[2px]">
            <span
              className="w-7 shrink-0 text-left text-[10px] font-bold"
              style={{ color: palette.muted }}
            >
              {MONTH_SHORT[month]}
            </span>
            <div className="flex flex-1 gap-[2px]">
              {cells.map((cell, i) => (
                <span
                  key={cell.stamp}
                  data-stamp={cell.stamp}
                  data-testid={`wrapped-cal-${cell.stamp}`}
                  className="wr-tile-in block aspect-square flex-1 rounded-[3px]"
                  style={{
                    background: cellColor(cell, palette.accent),
                    animationDelay: `${300 + row * 60 + i * 8}ms`,
                    outline: cell.stamp === selected ? '2px solid #FFFFFF' : undefined,
                    outlineOffset: 1,
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div
        className="mt-3 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[10px] font-bold"
        style={{ color: palette.muted }}
      >
        <Legend color={palette.accent} label="Lunch" />
        {history.skipped > 0 && <Legend color="#F43F5E" label="Skipped" />}
        {history.holidays > 0 && <Legend color="#FBBF24" label="Holiday" />}
      </div>

      <div className="mt-3 min-h-[70px] w-full max-w-xs">
        {current ? (
          <div
            key={current.stamp}
            className="wr-pop flex items-center gap-3 rounded-2xl bg-white/10 p-2.5 text-left"
            data-testid="wrapped-cal-detail"
          >
            {current.record?.meal ? (
              <MealPhoto meal={current.record.meal} size={48} shadow={false} />
            ) : (
              <span
                className="flex h-12 w-12 items-center justify-center text-2xl"
                aria-hidden="true"
              >
                {current.record?.type === 'HOLIDAY'
                  ? '🏖️'
                  : current.record?.type === 'NO_MEAL'
                    ? '🚫'
                    : '·'}
              </span>
            )}
            <div className="min-w-0">
              <p
                className="text-[10px] font-extrabold uppercase tracking-widest"
                style={{ color: palette.accent }}
              >
                {formatDay(current.date)}
              </p>
              <p className="truncate text-sm font-extrabold">
                {current.record?.meal?.name ??
                  (current.record?.type === 'HOLIDAY'
                    ? 'Holiday. No lunch, no problem.'
                    : current.record?.type === 'NO_MEAL'
                      ? 'You skipped lunch'
                      : 'Nothing on record')}
              </p>
            </div>
          </div>
        ) : (
          <Rise
            delay={1600}
            as="p"
            className="wr-blink pt-3 text-xs font-extrabold uppercase tracking-[0.25em]"
            style={{ color: palette.accent }}
          >
            Drag across your year
          </Rise>
        )}
      </div>
    </SceneShell>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-block h-2 w-2 rounded-[2px]" style={{ background: color }} /> {label}
    </span>
  );
}
