import { useState } from 'react';
import { INSIGHT_PALETTES } from '../palettes';
import { Kicker, Rise, SceneBody, SceneShell } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import { buzz } from '../hooks';
import { formatDay } from '../history';
import { formatCount } from '../wrappedData';
import type { InsightSceneProps } from './types';

const MAX_PLATES = 20;

/** Every dish of the year as a wall of real plates, sized by how often it was ordered. Tap one for its story. */
export function PlateWallScene({ summary }: InsightSceneProps) {
  const palette = INSIGHT_PALETTES['plate-wall'];
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const history = summary.history;
  if (!history) return null;

  const tallies = history.tallies.slice(0, MAX_PLATES);
  const max = tallies[0]?.count ?? 1;
  const selected = tallies.find((t) => t.key === selectedKey) ?? null;
  const extra = history.tallies.length - tallies.length;

  return (
    <SceneShell palette={palette} testId="wrapped-scene-plate-wall">
      <SceneBody>
      <Kicker color={palette.accent}>Your year in plates</Kicker>
      <Rise delay={100} as="h2" className="wr-display text-[9vw] leading-none sm:text-4xl">
        {formatCount(history.tallies.length)} different dishes
      </Rise>
      <Rise
        delay={250}
        as="p"
        className="mt-2 text-sm font-semibold"
        style={{ color: palette.muted }}
      >
        {formatCount(history.plates)} plates. The bigger the plate, the more you loved it.
      </Rise>

      <div
        data-interactive
        data-testid="wrapped-plate-wall"
        className="mt-5 flex max-w-sm flex-wrap items-center justify-center gap-1.5"
      >
        {tallies.map((tally, i) => {
          const size = Math.round(40 + 38 * Math.sqrt(tally.count / max));
          const active = tally.key === selectedKey;
          return (
            <button
              key={tally.key}
              type="button"
              aria-label={`${tally.meal.name}, ${tally.count} times`}
              aria-pressed={active}
              data-testid={`wrapped-wall-plate-${i}`}
              onClick={() => {
                setSelectedKey(active ? null : tally.key);
                buzz(12);
              }}
              className="wr-tile-in relative rounded-full transition-transform duration-200 active:scale-90"
              style={{
                animationDelay: `${350 + i * 70}ms`,
                transform: active ? 'scale(1.12)' : undefined,
                boxShadow: active ? `0 0 0 3px ${palette.accent}` : undefined,
              }}
            >
              <MealPhoto meal={tally.meal} size={size} shadow={false} />
              {i < 3 && (
                <span
                  className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10px] font-black text-white"
                  style={{ background: palette.accent }}
                >
                  {i + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {extra > 0 && (
        <p className="mt-2 text-xs font-bold" style={{ color: palette.muted }}>
          + {extra} more you only tried once or twice
        </p>
      )}

      <div className="mt-4 min-h-[76px] w-full max-w-xs">
        {selected ? (
          <div
            key={selected.key}
            data-testid="wrapped-wall-detail"
            className="wr-pop flex items-center gap-3 rounded-2xl p-3 text-left text-[#2A1606] shadow-lg"
            style={{ background: '#FFFFFF' }}
          >
            <MealPhoto meal={selected.meal} size={52} shadow={false} />
            <div className="min-w-0">
              <p className="truncate text-sm font-black">{selected.meal.name}</p>
              <p className="text-xs font-semibold text-[#2A1606]/65">
                {selected.count}× · first on {formatDay(selected.first)}
                {selected.count > 1 ? ` · last on ${formatDay(selected.last)}` : ''}
              </p>
            </div>
          </div>
        ) : (
          <Rise
            delay={1800}
            as="p"
            className="wr-blink pt-4 text-xs font-extrabold uppercase tracking-[0.25em]"
            style={{ color: palette.accent }}
          >
            Tap a plate
          </Rise>
        )}
      </div>
      </SceneBody>
    </SceneShell>
  );
}
