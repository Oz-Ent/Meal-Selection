import { getPersonalityTheme } from '../../recapUtils';
import { getCategoryPalette } from '../palettes';
import { Initials } from '../primitives';
import { MealPhoto } from '../MealPhoto';
import type { MealRef } from '../mealImages';
import { readOpposite } from '../wrappedData';
import type { SceneProps } from './types';

const ORANGE = '#EA580C';
const BLUE = '#1E3A8A';

function Side({
  label,
  name,
  personality,
  meal,
  protein,
  bg,
  className,
  align,
  plate,
}: {
  label: string;
  name: string | null;
  personality: string | null;
  meal: string | null;
  protein: string | null;
  bg: string;
  className: string;
  align: 'top' | 'bottom';
  plate: MealRef | null;
}) {
  return (
    <div
      className={`relative flex flex-1 flex-col items-center px-6 text-center text-white ${align === 'top' ? 'justify-end pb-14 pt-20' : 'justify-start pb-16 pt-14'} ${className}`}
      style={{ background: bg }}
    >
      {plate && align === 'bottom' && (
        <div className="wr-plate-slide-right mb-3" style={{ animationDelay: '300ms' }}>
          <MealPhoto meal={plate} size={110} />
        </div>
      )}
      <p className="text-[11px] font-bold uppercase tracking-[0.3em] opacity-80">{label}</p>
      <div className="mt-3 flex items-center gap-3">
        <Initials name={name ?? label} bg="rgba(255,255,255,0.18)" fg="#FFFFFF" size={56} />
        <div className="min-w-0 text-left">
          <p className="wr-display max-w-[200px] break-words text-2xl">{name ?? label}</p>
          {personality && <p className="text-xs font-bold opacity-80">{personality}</p>}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2 text-xs font-bold">
        {meal && <span className="rounded-full bg-black/20 px-3 py-1">🍛 {meal}</span>}
        {protein && <span className="rounded-full bg-black/20 px-3 py-1">🍗 {protein}</span>}
      </div>
      {plate && align === 'top' && (
        <div className="wr-plate-slide-left mt-3" style={{ animationDelay: '200ms' }}>
          <MealPhoto meal={plate} size={110} />
        </div>
      )}
    </div>
  );
}

export function TasteOppositeScene({ slide, summary }: SceneProps) {
  const palette = getCategoryPalette('TASTE_OPPOSITE');
  const opposite = readOpposite(slide);
  const theirPersonality = opposite?.personalityType
    ? getPersonalityTheme(opposite.personalityType).label
    : null;

  return (
    <div
      data-testid="wrapped-scene-taste-opposite"
      className="wr-scene-in relative flex h-full w-full flex-col overflow-hidden"
      style={{ background: palette.bg, color: palette.ink }}
    >
      <Side
        label="You"
        name={summary.firstName ?? 'You'}
        personality={summary.personalityLabel}
        meal={summary.topMeals[0]?.name ?? null}
        protein={null}
        plate={summary.topMeals[0] ?? null}
        bg={`linear-gradient(160deg, ${ORANGE}, #9A3412)`}
        className="wr-split-left"
        align="top"
      />
      <Side
        label="Your palate opposite"
        name={opposite?.name ?? null}
        personality={theirPersonality}
        meal={opposite?.peerTopMeal ?? null}
        protein={opposite?.peerFavoriteProtein ?? null}
        plate={opposite?.peerTopMeal ? { name: opposite.peerTopMeal } : null}
        bg={`linear-gradient(200deg, ${BLUE}, #172554)`}
        className="wr-split-right"
        align="bottom"
      />

      <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
        <div
          className="wr-vs wr-display flex h-24 w-24 items-center justify-center rounded-full border-4 border-white text-4xl text-white shadow-2xl"
          style={{ background: '#111827', animationDelay: '700ms' }}
        >
          VS
        </div>
      </div>

      <p
        className="wr-rise absolute inset-x-6 bottom-6 z-10 text-center text-xs font-semibold text-white/80"
        style={{ animationDelay: '1200ms' }}
      >
        {slide.description || 'You two would never fight over the last plate.'}
      </p>
    </div>
  );
}
