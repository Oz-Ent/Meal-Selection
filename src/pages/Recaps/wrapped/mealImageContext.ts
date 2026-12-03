import { createContext, useContext, useMemo } from 'react';
import { passthroughResolver, type MealImageResolver, type MealRef } from './mealImages';

export const MealImageContext = createContext<MealImageResolver>(passthroughResolver);

/** Ordered photo candidates for a meal (best first). Empty when we have nothing real. */
export function useMealImages(ref: MealRef | null | undefined): string[] {
  const resolve = useContext(MealImageContext);
  const id = ref?.id ?? null;
  const name = ref?.name ?? null;
  const imageUrl = ref?.imageUrl ?? null;
  return useMemo(
    () =>
      id === null && name === null && imageUrl === null ? [] : resolve({ id, name, imageUrl }),
    [resolve, id, name, imageUrl],
  );
}

export function useMealImageResolver(): MealImageResolver {
  return useContext(MealImageContext);
}
