import { getCategoryPalette } from '../palettes';
import { Kicker, Rays, Rise, SceneBody, SceneShell } from '../primitives';
import { readCrown } from '../wrappedData';
import { MealPhoto } from '../MealPhoto';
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
    <SceneShell palette={palette} gradientActive={false} testId="wrapped-scene-office-crown">
      {/* ~20% opaque radial highlight behind the featured dish */}
      <div
        aria-hidden="true"
        data-testid="wrapped-crown-radial"
        className="pointer-events-none absolute inset-0 z-0 "
        style={{
          opacity: 0.2,
          background: `radial-gradient(circle at 50% 42%, ${palette.accent} 0%, transparent 62%)`,
        }}
      />
      <Rays color={palette.accent} opacity={0.05} size={1100} />

      <SceneBody>
        <Kicker>The office has spoken</Kicker>
        <Rise delay={150} as="p" className="text-sm font-semibold text-recap-muted">
          The most-ordered meal in the whole building
        </Rise>

        <div className="relative z-10 mb-4 mt-8">
          <div
            className="wr-plate-in rounded-full p-1.5"
            style={{
              background: `conic-gradient(${palette.accent}, #FFF3C4, ${palette.accent}, #8A6A2E, ${palette.accent})`,
              boxShadow: `0 0 70px ${palette.accent}33`,
            }}
          >
            <MealPhoto
              meal={{ id: crown?.mealId, name: mealName, imageUrl: crown?.imageUrl }}
              size={176}
              testId="wrapped-crown-photo"
            />
          </div>
        </div>

        <h2
          className="wr-slam wr-display relative z-10 max-w-sm break-words text-[10vw] text-recap-accent sm:text-5xl"
          style={{ animationDelay: '1500ms' }}
          data-testid="wrapped-crown-meal"
        >
          {mealName}
        </h2>
        <Rise delay={2000} as="p" className="relative z-10 mt-4 max-w-xs text-base font-bold">
          {verdict}
        </Rise>
        <Rise delay={2300} as="p" className="relative z-10 mt-2 max-w-xs text-sm text-recap-muted">
          {slide.description}
        </Rise>
      </SceneBody>
    </SceneShell>
  );
}
