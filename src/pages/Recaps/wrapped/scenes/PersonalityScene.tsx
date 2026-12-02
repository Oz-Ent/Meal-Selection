import { useEffect, useState } from 'react';
import { PersonalityBadges } from '../../badges/PersonalityBadges';
import { getPersonalityTheme } from '../../recapUtils';
import { getCategoryPalette } from '../palettes';
import { Confetti, Kicker, Rise, Rays, SceneShell } from '../primitives';
import { buzz, prefersReducedMotion } from '../hooks';
import { getPersonalityKeyFromSlide, readCohort } from '../wrappedData';
import type { SceneProps } from './types';

const SLOT_LABELS = [
  'Explorer',
  'Spice Chaser',
  'The Loyalist',
  'Health Conscious',
  'Heavy Eater',
  'Protein Lover',
  'Comfort Seeker',
  'Balanced',
];

/** Decelerating slot-machine reel that lands on the viewer's personality. */
function useSlotReel(finalLabel: string): { label: string; landed: boolean } {
  const [state, setState] = useState<{ label: string; landed: boolean }>(() =>
    prefersReducedMotion()
      ? { label: finalLabel, landed: true }
      : { label: SLOT_LABELS[0], landed: false },
  );

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const timers: number[] = [];
    let at = 350;
    let gap = 55;
    let step = 0;
    while (at < 2300) {
      const label = SLOT_LABELS[step % SLOT_LABELS.length];
      timers.push(window.setTimeout(() => setState({ label, landed: false }), at));
      at += gap;
      gap *= 1.13;
      step += 1;
    }
    timers.push(
      window.setTimeout(() => {
        setState({ label: finalLabel, landed: true });
        buzz([30, 50, 30]);
      }, at),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [finalLabel]);

  return state;
}

export function PersonalityScene({ slide }: SceneProps) {
  const base = getCategoryPalette('PERSONALITY');
  const key = getPersonalityKeyFromSlide(slide);
  const theme = getPersonalityTheme(key ?? undefined);
  const accent = theme.primaryColor ?? base.accent;
  const finalLabel = key ? theme.label : String(slide.value || 'Balanced');
  const { label, landed } = useSlotReel(finalLabel);
  const userCohort = readCohort(slide).find((item) => item.isUser);

  return (
    <SceneShell
      palette={{ ...base, accent }}
      testId="wrapped-scene-personality"
      background={`radial-gradient(circle at 50% 38%, ${accent}66 0%, ${base.bg} 62%)`}
    >
      {landed && <Rays color={accent} opacity={0.22} />}
      {landed && <Confetti colors={[accent, '#FFFFFF', '#FFC93C', '#F472B6']} count={46} />}
      {landed && (
        <div
          className="wr-flash pointer-events-none absolute inset-0 z-30 bg-white"
          aria-hidden="true"
        />
      )}

      <Kicker color={accent}>Your taste personality is…</Kicker>

      <div className="relative z-10 my-4 h-44 w-44">
        {landed ? (
          <div className="wr-pop">
            <PersonalityBadges personality={key ?? finalLabel} primaryColor={accent} />
          </div>
        ) : (
          <div
            className="flex h-full w-full items-center justify-center rounded-full border-4 border-dashed opacity-60 wr-spin"
            style={{ borderColor: accent }}
          >
            <span className="wr-display text-6xl">?</span>
          </div>
        )}
      </div>

      <div className="relative z-10 h-[1.1em] overflow-hidden text-[12vw] sm:text-6xl">
        <p
          key={label}
          data-testid={landed ? 'wrapped-personality-label' : undefined}
          className={`wr-display ${landed ? 'wr-slam' : ''}`}
          style={{ color: landed ? accent : base.ink, opacity: landed ? undefined : 0.55 }}
        >
          {label}
        </p>
      </div>

      {landed && (
        <>
          <Rise delay={500} as="h2" className="relative z-10 mt-4 text-xl font-extrabold">
            {slide.title}
          </Rise>
          <Rise
            delay={750}
            as="p"
            className="relative z-10 mt-2 max-w-xs text-sm"
            style={{ color: base.muted }}
          >
            {slide.description}
          </Rise>
          {userCohort && (
            <Rise
              delay={1100}
              className="relative z-10 mt-5 rounded-2xl px-4 py-3 text-sm font-bold"
              style={{ background: `${accent}2E`, border: `1px solid ${accent}66` }}
            >
              Only <span style={{ color: accent }}>{Math.round(userCohort.percentage)}%</span> of
              the office ({userCohort.count} people) shares your palate.
            </Rise>
          )}
        </>
      )}
    </SceneShell>
  );
}
