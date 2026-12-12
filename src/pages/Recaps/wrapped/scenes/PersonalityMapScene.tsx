import { PersonalitySpheres } from '../../components/PersonalitySpheres';
import { getCategoryPalette } from '../palettes';
import { Kicker, Rise, SceneShell } from '../primitives';
import { readCohort } from '../wrappedData';
import type { SceneProps } from './types';

export function PersonalityMapScene({ slide }: SceneProps) {
  const palette = getCategoryPalette('PERSONALITY_MAP');
  const cohort = readCohort(slide);

  return (
    <SceneShell palette={palette} gradientActive={false} testId="wrapped-scene-personality-map">
      <div className="flex h-full min-h-0 w-full flex-1 flex-col items-center pt-16 sm:pt-20">
        <div className="shrink-0 px-4">
          <Kicker>The office palate map</Kicker>
          <Rise delay={100} as="h2" className="wr-display text-[8.5vw] sm:text-4xl">
            {slide.title}
          </Rise>
          <Rise delay={250} as="p" className="mx-auto mt-2 max-w-xs text-sm text-recap-muted">
            {slide.subtitle || slide.description}
          </Rise>
        </div>

        {cohort.length > 0 ? (
          <PersonalitySpheres cohort={cohort} className="mt-2" />
        ) : (
          <div className="flex flex-1 items-center justify-center px-6">
            <p
              className="wr-slam wr-display text-7xl text-recap-accent"
              style={{ animationDelay: '400ms' }}
            >
              {slide.value} {slide.unit}
            </p>
          </div>
        )}

        {slide.percentile !== null && slide.percentile !== undefined && (
          <Rise
            delay={1000}
            as="p"
            className="shrink-0 px-4 pb-5 pt-2 text-sm font-bold text-recap-accent"
          >
            {Math.round(slide.percentile)}% of the office
          </Rise>
        )}
      </div>
    </SceneShell>
  );
}
