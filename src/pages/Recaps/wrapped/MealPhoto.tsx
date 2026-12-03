import { useState, type CSSProperties } from 'react';
import type { MealRef } from './mealImages';
import { useMealImages } from './mealImageContext';
import { Plate } from './Plate';

/**
 * A real meal photo, shown as a round plate.
 * Most library photos are cut-out plates on a transparent background, so a circular crop
 * keeps them identical while turning the odd square photo into a matching round one.
 * Steps through fallback candidates on error, then draws the illustrated plate.
 */
export function MealPhoto({
  meal,
  size,
  className = '',
  style,
  shadow = true,
  testId,
}: {
  meal: MealRef | null | undefined;
  size: number;
  className?: string;
  style?: CSSProperties;
  shadow?: boolean;
  testId?: string;
}) {
  const candidates = useMealImages(meal);
  const [failed, setFailed] = useState<string[]>([]);
  const src = candidates.find((url) => !failed.includes(url));

  const dropShadow = shadow ? 'drop-shadow(0 18px 28px rgba(0,0,0,0.45))' : undefined;

  if (!src) {
    return (
      <div
        data-testid={testId}
        data-photo="illustration"
        className={`flex items-center justify-center ${className}`}
        style={{ width: size, height: size, filter: dropShadow, ...style }}
      >
        <Plate size={size} />
      </div>
    );
  }

  return (
    <img
      key={src}
      src={src}
      alt={meal?.name ?? 'Meal'}
      data-testid={testId}
      data-photo="real"
      draggable={false}
      decoding="async"
      onError={() => setFailed((prev) => [...prev, src])}
      className={`select-none rounded-full object-cover ${className}`}
      style={{ width: size, height: size, filter: dropShadow, ...style }}
    />
  );
}
