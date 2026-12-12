import { useState } from 'react';
import { QuizCardStack } from '../../components/QuizCardStack';
import { getCategoryPalette } from '../palettes';
import { CountUp, Kicker, RankChip, Rise, SceneBody, SceneShell } from '../primitives';
import { buzz } from '../hooks';
import { buildGuessOptions, formatCount, guessVerdict, toNumber } from '../wrappedData';
import type { SceneProps } from './types';
import { isOverviewGuessable } from './sceneConfig';

function PlateStack({ count }: { count: number }) {
  return (
    <div className="relative flex h-40 w-44 flex-col-reverse items-center" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="wr-drop -mb-3.5 first:mb-0"
          style={{ animationDelay: `${150 + i * 110}ms`, zIndex: i }}
        >
          <div
            className="h-6 rounded-[50%] border-2"
            style={{
              width: 150 - (i % 2) * 6,
              background: 'linear-gradient(180deg,#FFFFFF,#E9E2CF)',
              borderColor: 'rgba(27,20,5,0.18)',
              boxShadow: '0 4px 0 rgba(27,20,5,0.15)',
            }}
          />
        </div>
      ))}
    </div>
  );
}

export function OverviewScene({ slide, summary, onUnlock }: SceneProps) {
  const palette = getCategoryPalette('OVERVIEW');
  const total = toNumber(slide.value) ?? 0;
  const guessable = isOverviewGuessable(slide);
  const [guess, setGuess] = useState<number | null>(null);
  const revealed = !guessable || guess !== null;

  const pick = (option: number) => {
    setGuess(option);
    buzz(option === total ? [20, 40, 20] : 25);
    onUnlock();
  };

  const officeAverage = toNumber(slide.officeAverage);
  const max = Math.max(total, officeAverage ?? 0, 1);

  if (!revealed) {
    const options = buildGuessOptions(total);
    const questionCard = {
      key: 'overview-guess',
      content: (
        <div className="flex h-full flex-col justify-between py-1 text-center">
          <div>
            <Kicker>Pop quiz, {summary.firstName ?? 'chef'}</Kicker>
            <h2 className="wr-display text-[6vw] leading-tight sm:text-2xl">
              How many plates did you clear in {summary.year}?
            </h2>
            <p className="mt-1.5 text-xs font-semibold text-recap-muted">Go with your gut.</p>
          </div>

          <div className="my-auto flex w-full flex-col gap-2.5 pt-3">
            {options.map((option) => (
              <button
                key={option}
                type="button"
                data-testid={`wrapped-guess-${option}`}
                onClick={() => pick(option)}
                className="wr-display w-full rounded-xl border-2 px-4 py-3 text-2xl tabular-nums transition-transform active:scale-95"
                style={{
                  borderColor: 'rgba(255,255,255,0.28)',
                  background: 'rgba(255,255,255,0.08)',
                  color: palette.ink,
                }}
              >
                {formatCount(option)}
              </button>
            ))}
          </div>
        </div>
      ),
    };

    return (
      <SceneShell palette={palette} testId="wrapped-scene-overview-guess">
        <SceneBody>
          <QuizCardStack
            cards={[questionCard]}
            activeIndex={0}
            accentColor={palette.accent}
            testId="wrapped-overview-quiz-stack"
          />
        </SceneBody>
      </SceneShell>
    );
  }

  const verdict = guess !== null ? guessVerdict(guess, total) : null;

  return (
    <SceneShell palette={palette} testId="wrapped-scene-overview">
      <SceneBody>
        {verdict && (
        <Kicker color={palette.accent}>
          <span data-testid="wrapped-guess-verdict">{verdict}</span>
        </Kicker>
      )}
      {!verdict && <Kicker color={palette.accent}>Your year in plates</Kicker>}

      <PlateStack count={Math.min(9, Math.max(3, Math.round(total / 20)))} />

      <div className="wr-slam -mt-2" style={{ animationDelay: '200ms' }}>
        <CountUp
          value={total}
          delay={300}
          duration={1800}
          testId="wrapped-total-meals"
          className="wr-display block text-[26vw] sm:text-[120px]"
        />
      </div>
      <Rise delay={500} as="p" className="wr-display text-2xl text-recap-accent">
        {slide.unit || 'plates'} cleared
      </Rise>

      {officeAverage !== null && officeAverage > 0 && (
        <Rise
          delay={1300}
          className="mt-6 w-full max-w-xs space-y-2 text-left text-xs font-bold uppercase"
        >
          <div>
            <div className="mb-1 flex justify-between">
              <span>You</span>
              <span>{formatCount(total)}</span>
            </div>
            <div
              className="h-3 overflow-hidden rounded-full"
              style={{ background: 'rgba(255,255,255,0.14)' }}
            >
              <div
                className="wr-grow-x h-full rounded-full"
                style={{
                  width: `${(total / max) * 100}%`,
                  background: palette.ink,
                  animationDelay: '1.4s',
                }}
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-recap-muted">
              <span>Office average</span>
              <span>{formatCount(officeAverage)}</span>
            </div>
            <div
              className="h-3 overflow-hidden rounded-full"
              style={{ background: 'rgba(255,255,255,0.14)' }}
            >
              <div
                className="wr-grow-x h-full rounded-full"
                style={{
                  width: `${(officeAverage / max) * 100}%`,
                  background: palette.accent,
                  animationDelay: '1.6s',
                }}
              />
            </div>
          </div>
        </Rise>
      )}

      <Rise delay={1800} as="p" className="mt-5 max-w-xs text-sm font-medium text-recap-muted">
        {slide.description}
      </Rise>
      <RankChip slide={slide} palette={palette} delay={2100} />
      </SceneBody>
    </SceneShell>
  );
}
