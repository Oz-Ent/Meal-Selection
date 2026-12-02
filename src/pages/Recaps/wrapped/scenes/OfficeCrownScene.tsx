import { getCategoryPalette } from '../palettes';
import { Kicker, Rays, Rise, SceneShell } from '../primitives';
import { readCrown } from '../wrappedData';
import type { SceneProps } from './types';

export function OfficeCrownScene({ slide }: SceneProps) {
  const palette = getCategoryPalette('OFFICE_CROWN');
  const crown = readCrown(slide);
  const mealName = crown?.mealName ?? slide.title;
  const userCount = crown?.userOrderCount ?? 0;

  const verdict = crown?.isUserTopMeal
    ? 'Your #1 too. Great minds eat alike.'
    : userCount > 0
      ? `You had it ${userCount} time${userCount === 1 ? '' : 's'}. Respectfully, you had other plans.`
      : 'You never touched it. Bold. Iconic, even.';

  return (
    <SceneShell
      palette={palette}
      testId="wrapped-scene-office-crown"
      background={`radial-gradient(circle at 50% 40%, #3B2A10 0%, ${palette.bg} 60%)`}
    >
      <Rays color={palette.accent} opacity={0.2} size={1100} />

      <Kicker color={palette.accent}>The office has spoken</Kicker>
      <Rise delay={150} as="p" className="text-sm font-semibold" style={{ color: palette.muted }}>
        The most-ordered meal in the whole building
      </Rise>

      <div className="relative z-10 mb-4 mt-20">
        <span className="wr-crown absolute -top-16 left-1/2 z-10 block text-7xl" aria-hidden="true">
          <span className="block -translate-x-1/2">👑</span>
        </span>
        <div
          className="wr-pop h-40 w-40 overflow-hidden rounded-full border-[6px]"
          style={{
            borderColor: palette.accent,
            boxShadow: `0 0 60px ${palette.accent}88`,
            background: '#2A1F0E',
          }}
        >
          {crown?.imageUrl ? (
            <img src={crown.imageUrl} alt={mealName} className="h-full w-full object-cover" />
          ) : (
            <span
              className="flex h-full w-full items-center justify-center text-7xl"
              aria-hidden="true"
            >
              🍛
            </span>
          )}
        </div>
      </div>

      <h2
        className="wr-slam wr-display relative z-10 max-w-sm break-words text-[10vw] sm:text-5xl"
        style={{ color: palette.accent, animationDelay: '1500ms' }}
        data-testid="wrapped-crown-meal"
      >
        {mealName}
      </h2>
      <Rise delay={2000} as="p" className="relative z-10 mt-4 max-w-xs text-base font-bold">
        {verdict}
      </Rise>
      <Rise
        delay={2300}
        as="p"
        className="relative z-10 mt-2 max-w-xs text-sm"
        style={{ color: palette.muted }}
      >
        {slide.description}
      </Rise>
    </SceneShell>
  );
}
