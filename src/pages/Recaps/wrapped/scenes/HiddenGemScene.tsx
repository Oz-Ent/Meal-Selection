import type { RecapContrarianMetadata } from '../../../../api/Services/TasteProfileServices';
import { ThermalShaderShape, type ThermalLut } from '../../components/ThermalShaderShape';
import { getCategoryPalette } from '../palettes';
import { Kicker, RankChip, Rise, SceneBody, SceneShell } from '../primitives';
import { useAfter } from '../hooks';
import { formatCount } from '../wrappedData';
import type { SceneProps } from './types';
import { MealPhoto } from '../MealPhoto';

const SEARCH_MS = 3400;

const HIDDEN_GEM_LUT: ThermalLut = {
  r: '0.08 0.15 0.38 0.76 0.94 0.95 0.96 0.96 0.97',
  g: '0.08 0.39 0.65 0.87 0.96 0.97 0.97 0.98 0.98',
  b: '0.09 0.92 0.98 1.00 1.00 1.00 1.00 1.00 1.00',
  a: '0.15 0.82 0.98 1.00 1.00 1.00 1.00 1.00 1.00',
};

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
      <SceneBody>
      <div className="relative z-10 flex flex-col items-center">
        <Kicker color={palette.accent}>Hidden gem</Kicker>

        <div className="relative my-6 flex items-center justify-center">
          <ThermalShaderShape
            testId="wrapped-hidden-gem-plate-glow"
            viewBox="0 0 500 500"
            lut={HIDDEN_GEM_LUT}
            stripePeriod={550}
            blurStdDev={4.5}
            grainOpacity={0.2}
            heightMap={{
              baseFill: '#B2B2B2',
              deepErode: 10,
              deepBlur: 48,
              edgeErode: 4,
              edgeBlur: 14,
            }}
            className="!absolute left-1/2 top-1/2 h-[216px] w-[216px] -translate-x-1/2 -translate-y-1/2 transition-opacity duration-700"
            style={{ opacity: found ? 1 : 0 }}
            renderShape={(props) => <circle cx="250" cy="250" r="228" {...props} />}
          />
          <div className="relative z-10">
            <MealPhoto
              meal={{ id: meta?.mealId, name: mealName, imageUrl: meta?.imageUrl }}
              size={190}
              testId="wrapped-hidden-gem-photo"
            />
          </div>
        </div>

        <h2
          className="wr-display max-w-sm break-words text-[10vw] text-recap-accent sm:text-5xl"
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
            <Rise delay={400} as="p" className="mt-2 max-w-xs text-sm text-recap-muted">
              Everyone walked past it. You found it anyway. {slide.description}
            </Rise>
            <RankChip slide={slide} palette={palette} delay={700} />
          </>
        )}
      </div>
      </SceneBody>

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
        <p className="absolute bottom-14 left-0 right-0 z-30 text-xs font-bold uppercase tracking-[0.3em] text-recap-accent">
          Searching the menu…
        </p>
      )}
    </SceneShell>
  );
}
