import { useEffect, useMemo, useRef, useState } from 'react';
import { QuizCardStack } from '../../components/QuizCardStack';
import { INSIGHT_PALETTES, BRAND } from '../palettes';
import { Confetti, Kicker, Rise, SceneBody, SceneShell } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import { buzz } from '../hooks';
import { buildThisOrThatRounds, type CountedMeal } from '../history';
import type { InsightSceneProps } from './types';

const REVEAL_MS = 1500;

const VERDICTS = [
  'Who even are you? Your stomach has been living a secret life.',
  'Your stomach has secrets.',
  'Close! You mostly know yourself.',
  'Flawless. You know your stomach better than anyone.',
];

type Side = 'left' | 'right';

/** A quick game: two of your plates, tap the one you ordered more. */
export function ThisOrThatScene({ summary, onUnlock }: InsightSceneProps) {
  const palette = INSIGHT_PALETTES['this-or-that'];
  const rounds = useMemo(() => buildThisOrThatRounds(summary.counted), [summary.counted]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [picks, setPicks] = useState<Side[]>([]);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const done = roundIndex >= rounds.length;
  const round = rounds[Math.min(roundIndex, rounds.length - 1)];
  const pick = picks[roundIndex];
  const winnerOf = (r: { left: CountedMeal; right: CountedMeal }): Side =>
    r.left.count > r.right.count ? 'left' : 'right';
  const score = picks.filter((p, i) => rounds[i] && p === winnerOf(rounds[i])).length;

  const choose = (side: Side) => {
    if (pick || done || !round) return;
    const correct = side === winnerOf(round);
    buzz(correct ? [16, 40, 16] : 60);
    setPicks((prev) => [...prev, side]);
    timer.current = window.setTimeout(() => {
      const next = roundIndex + 1;
      setRoundIndex(next);
      if (next >= rounds.length) onUnlock();
    }, REVEAL_MS);
  };

  if (!round) return null;

  return (
    <SceneShell palette={palette} testId="wrapped-scene-this-or-that">
      <SceneBody>
      {done ? (
        <div className="flex flex-col items-center" data-testid="wrapped-tot-score">
          {score === rounds.length && (
            <Confetti colors={[BRAND.plantain, BRAND.pepper, BRAND.leaf, '#38BDF8']} count={36} />
          )}
          <Kicker color={palette.accent}>Final score</Kicker>
          <p className="wr-slam wr-display text-8xl" style={{ color: palette.accent }}>
            {score}/{rounds.length}
          </p>
          <Rise delay={300} as="p" className="mt-4 max-w-xs text-lg font-extrabold">
            {VERDICTS[Math.round((score / rounds.length) * 3)]}
          </Rise>
          <div className="mt-6 flex gap-2">
            {rounds.map((r, i) => {
              const winner = winnerOf(r) === 'left' ? r.left : r.right;
              return (
                <div
                  key={i}
                  className="wr-tile-in relative"
                  style={{ animationDelay: `${500 + i * 150}ms` }}
                >
                  <MealPhoto meal={winner} size={64} shadow={false} />
                  <span className="absolute -bottom-1 -right-1 text-lg" aria-hidden="true">
                    {picks[i] === winnerOf(r) ? '✅' : '❌'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <QuizCardStack
          activeIndex={roundIndex}
          accentColor={palette.accent}
          previewAsBack
          testId="wrapped-tot-quiz-stack"
          cards={rounds.map((r, idx) => ({
            key: `${r.left.name}-${r.right.name}-${idx}`,
            content: (
              <div className="flex h-full flex-col justify-between text-center">
                <div>
                  <Kicker color={palette.accent}>This or that?</Kicker>
                  <h2 className="wr-display text-[6vw] leading-tight sm:text-2xl">
                    Which did you order more?
                  </h2>
                </div>

                <div
                  key={roundIndex}
                  data-interactive
                  className="relative my-auto grid w-full grid-cols-2 gap-2.5 pt-2"
                >
                  {(['left', 'right'] as const).map((side) => {
                    const meal = round[side];
                    const isWinner = winnerOf(round) === side;
                    const revealed = Boolean(pick);
                    const chosen = pick === side;
                    return (
                      <button
                        key={side}
                        type="button"
                        data-testid={`wrapped-tot-${side}`}
                        onClick={() => choose(side)}
                        disabled={revealed}
                        className="flex flex-col items-center rounded-2xl px-2 pb-3 pt-4 transition-colors duration-200"
                        style={{
                          background: chosen ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.07)',
                          border: `2px solid ${revealed && isWinner ? palette.accent : 'rgba(255,255,255,0.14)'}`,
                          opacity: revealed && !isWinner ? 0.45 : 1,
                        }}
                      >
                        <MealPhoto meal={meal} size={86} />
                        <p className="mt-2.5 line-clamp-2 min-h-[2.4em] text-xs font-extrabold leading-tight">
                          {meal.name}
                        </p>
                        <p
                          className="mt-1 h-7 text-xl font-black tabular-nums transition-opacity duration-300"
                          style={{ color: palette.accent, opacity: revealed ? 1 : 0 }}
                        >
                          {revealed ? `${meal.count}×` : ''}
                        </p>
                        {chosen && (
                          <span className="wr-pop text-xs font-black" aria-live="polite">
                            {isWinner ? '✅ Correct' : '❌ Nope'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <span
                    aria-hidden="true"
                    className="wr-display absolute left-1/2 top-[56px] flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full text-xs text-black shadow-xl"
                    style={{ background: palette.accent }}
                  >
                    OR
                  </span>
                </div>

                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/55">
                  Tap a dish to pick
                </p>
              </div>
            ),
          }))}
        />
      )}
      </SceneBody>
    </SceneShell>
  );
}
