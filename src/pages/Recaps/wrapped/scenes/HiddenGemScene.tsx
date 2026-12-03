import type { RecapContrarianMetadata } from '../../../../api/Services/TasteProfileServices';
import { getCategoryPalette } from '../palettes';
import { Kicker, RankChip, Rise, SceneShell } from '../primitives';
import { useAfter } from '../hooks';
import { formatCount } from '../wrappedData';
import type { SceneProps } from './types';
import { MealPhoto } from '../MealPhoto';

const SEARCH_MS = 3400;

export function HiddenGemScene({ slide }: SceneProps) {
  const palette = getCategoryPalette('CONTRARIAN');
  const meta =
    slide.metadata && typeof slide.metadata === 'object' && !Array.isArray(slide.metadata)
      ? (slide.metadata as Partial<RecapContrarianMetadata>)
      : null;
  const mealName = meta?.mealName ?? slide.title;
  const officeOrders = meta?.totalOfficeOrders;
  const found = useAfter(SEARCH_MS);

  return (
    <SceneShell palette={palette} testId="wrapped-scene-hidden-gem" hideWeave={!found}>
      <div className="relative z-10 flex flex-col items-center">
        <Kicker color={palette.accent}>Hidden gem</Kicker>

        <div className="relative my-6 flex items-center justify-center">
          <div
            aria-hidden="true"
            className="absolute inset-[-18px] rounded-full transition-opacity duration-700"
            style={{ boxShadow: `0 0 90px ${palette.accent}`, opacity: found ? 1 : 0 }}
          />
          <MealPhoto
            meal={{ id: meta?.mealId, name: mealName, imageUrl: meta?.imageUrl }}
            size={190}
            testId="wrapped-hidden-gem-photo"
          />
          {found && (
            <span className="wr-pop absolute -right-3 -top-3 text-4xl" aria-hidden="true">
              💎
            </span>
          )}
        </div>

        <h2
          className="wr-display max-w-sm break-words text-[10vw] sm:text-5xl"
          style={{ color: palette.accent }}
          data-testid="wrapped-hidden-gem-name"
        >
          {mealName}
        </h2>

        {found && (
          <>
            <Rise delay={100} as="p" className="mt-5 max-w-xs text-lg font-extrabold">
              {officeOrders !== undefined
                ? `Only ${formatCount(officeOrders)} order${officeOrders === 1 ? '' : 's'} in the whole office.`
                : slide.subtitle}
            </Rise>
            <Rise
              delay={400}
              as="p"
              className="mt-2 max-w-xs text-sm"
              style={{ color: palette.muted }}
            >
              Everyone walked past it. You found it anyway. {slide.description}
            </Rise>
            <RankChip slide={slide} palette={palette} delay={700} />
          </>
        )}
      </div>

      {/* Searchlight: a dark veil with a moving hole that settles on the meal */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-700"
        style={{ opacity: found ? 0 : 1 }}
      >
        <div
          className="wr-spotlight absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(circle at center, transparent 0 70px, rgba(3,8,7,0.6) 110px, rgba(3,8,7,0.97) 170px)',
          }}
        />
      </div>
      {!found && (
        <p
          className="absolute bottom-14 left-0 right-0 z-30 text-xs font-bold uppercase tracking-[0.3em]"
          style={{ color: palette.accent }}
        >
          Searching the menu…
        </p>
      )}
    </SceneShell>
  );
}
