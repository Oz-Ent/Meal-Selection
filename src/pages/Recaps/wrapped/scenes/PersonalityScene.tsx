import { useState } from 'react';
import { FlipCard3D } from '../../components/3DCard';
import { PersonalityBadges } from '../../badges/PersonalityBadges';
import { getPersonalityTheme } from '../../recapUtils';
import { getCategoryPalette } from '../palettes';
import { Kicker, Rays, SceneBody, SceneShell } from '../primitives';
import { buzz } from '../hooks';
import {
  getPersonalityKeyFromSlide,
  hasRevealedPersonality,
  markPersonalityRevealed,
} from '../wrappedData';
import type { SceneProps } from './types';

const GREY_RING_COLOR = '#A1A1AA';

function cleanPersonalityDescription(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(
      /\b(?:you are\s+)?1\s+of\s+\d+\s+[^.!?\n]*?(?:eaters?|diners?|people|colleagues)\.?/gi,
      '',
    )
    .replace(
      /\byou are\s+(?:an?\s+)?(?:health\s+conscious|explorer|spice\s+chaser|(?:the\s+)?loyalist|heavy\s+eater|protein\s+lover|comfort\s+seeker|balanced)\b[^.!?\n]*\.?/gi,
      '',
    )
    .replace(/\s{2,}/g, ' ')
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

export function PersonalityScene({ slide, summary }: SceneProps) {
  const palette = getCategoryPalette('PERSONALITY');
  const key = getPersonalityKeyFromSlide(slide);
  const theme = getPersonalityTheme(key ?? undefined);
  const badgeColor = theme.primaryColor ?? palette.accent;
  const finalLabel = key ? theme.label : String(slide.value || 'Balanced');
  const description = cleanPersonalityDescription(slide.description);
  const revealKey = `${summary.year}:${slide.id}`;

  const [revealed, setRevealed] = useState<boolean>(() => hasRevealedPersonality(revealKey));

  const handleFlip = (nextFlipped: boolean) => {
    if (!nextFlipped) return;
    markPersonalityRevealed(revealKey);
    setRevealed(true);
    buzz([30, 50, 30]);
  };

  return (
    <SceneShell palette={palette} gradientActive={false} testId="wrapped-scene-personality">
      {/* Grey radial gradient behind the card */}
      <div
        aria-hidden="true"
        data-testid="wrapped-personality-radial"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-700"
        style={{
          opacity: revealed ? 0.85 : 0.45,
          background:
            'radial-gradient(circle at 50% 48%, rgba(161, 161, 170, 0.42) 0%, rgba(113, 113, 122, 0.16) 38%, transparent 70%)',
        }}
      />
      {revealed && <Rays color={GREY_RING_COLOR} opacity={0.18} size={960} />}

      <SceneBody>
        <div className="relative z-10 flex w-full flex-col items-center">
          <Kicker color="#FFFFFF">Your taste personality is…</Kicker>

          <FlipCard3D
            testId="wrapped-personality-card"
            tiltTestId="wrapped-personality-card-tilt"
            flipOnce
            initialFlipped={revealed}
            onFlip={handleFlip}
            ariaLabel={
              revealed
                ? `${finalLabel}. ${slide.description ?? ''}`
                : 'Tap card to reveal your taste personality'
            }
            faceStyle={{
              background:
                'linear-gradient(160deg, rgba(28, 28, 35, 0.96) 0%, rgba(16, 16, 20, 0.98) 100%)',
            }}
            front={
              <div className="relative flex h-full w-full flex-col items-center justify-between px-6 py-7">
                <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-zinc-400">
                  Mystery palate
                </span>

                <div
                  className="flex h-36 w-36 items-center justify-center rounded-full border border-white/15"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(161, 161, 170, 0.24) 0%, rgba(255,255,255,0.03) 72%)',
                    boxShadow: '0 0 38px rgba(161, 161, 170, 0.2)',
                  }}
                >
                  <span
                    data-testid="wrapped-personality-question"
                    className="wr-display select-none text-[112px] leading-none text-recap-primary"
                  >
                    ?
                  </span>
                </div>

                <span className="text-xs font-extrabold uppercase tracking-[0.22em] text-zinc-300">
                  Tap card to reveal
                </span>
              </div>
            }
            back={
              <div className="relative flex h-full w-full flex-col items-center justify-between px-5 py-6">
                {/* Inner grey radial aura behind revealed personality */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 34%, rgba(161, 161, 170, 0.24) 0%, transparent 64%)',
                  }}
                />

                <span className="relative z-10 text-[10px] font-bold uppercase tracking-[0.22em] text-zinc-400">
                  {slide.subtitle || 'Taste personality'}
                </span>

                <div className="relative z-10 my-1 flex w-full items-center justify-center">
                  <PersonalityBadges
                    personality={key ?? finalLabel}
                    primaryColor={badgeColor}
                    className="!h-32 !w-32"
                  />
                </div>

                <div className="relative z-10 flex flex-col items-center">
                  <h2
                    data-testid="wrapped-personality-label"
                    className="wr-display text-3xl leading-none text-recap-primary"
                  >
                    {finalLabel}
                  </h2>
                  {description && (
                    <p
                      data-testid="wrapped-personality-description"
                      className="mt-2 line-clamp-4 max-w-[92%] text-xs font-medium leading-relaxed text-recap-subtle"
                    >
                      {description}
                    </p>
                  )}
                </div>


              </div>
            }
          />
        </div>
      </SceneBody>
    </SceneShell>
  );
}
