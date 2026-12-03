import type { Meal } from '../../../api/Services/MealServices';

/**
 * Finds real meal photos for Wrapped.
 *
 * Recap cards only sometimes carry an `imageUrl`, and some (taste twin, palate opposite)
 * only give a meal *name* like "Jollof Rice". We resolve every reference against the
 * full meal library, best match first, and return several candidates so the UI can
 * step down the list if a photo fails to load (e.g. a deleted file in storage).
 */

export interface MealRef {
  id?: number | null;
  name?: string | null;
  imageUrl?: string | null;
}

export type MealImageResolver = (ref: MealRef) => string[];

const PLACEHOLDER = /placehold\.co/i;

/** Words that describe the side or protein rather than the dish itself. */
const STOPWORDS = new Set(['with', 'and', 'the', 'a', 'of', 'in', 'on', 'special', 'plain']);

/** Local names that the menu spells differently. */
const SYNONYMS: Record<string, string> = {
  kontomire: 'palava',
  palaver: 'palava',
  checkcheck: 'check',
  wings: 'wing',
  eggs: 'egg',
  sausages: 'sausage',
  kokonte: 'konkonte',
  tz: 'tuozaafi',
};

export function normaliseMealName(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/check[\s-]*check/g, 'checkcheck')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokens(name: string): string[] {
  return normaliseMealName(name)
    .split(' ')
    .filter((t) => t && !STOPWORDS.has(t))
    .map((t) => SYNONYMS[t] ?? t);
}

/** "Banku with Egg and Chicken" → "banku" — the part before "with". */
function baseDish(name: string): string {
  return normaliseMealName(name).split(' with ')[0];
}

/** One-off admin uploads are stored under a UUID; the curated, consistent library uses dish names. */
const isAdHocUpload = (url: string) =>
  /\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.\w+$/i.test(url);

const usable = (url?: string | null): url is string => Boolean(url && !PLACEHOLDER.test(url));

export function buildMealImageResolver(meals: Meal[] | undefined | null): MealImageResolver {
  const withPhotos = (meals ?? []).filter((m) => usable(m.imagePath));
  const byId = new Map<number, Meal>();
  const byName = new Map<string, Meal>();
  for (const meal of meals ?? []) byId.set(meal.id, meal);
  for (const meal of withPhotos) {
    const key = normaliseMealName(meal.name);
    if (!byName.has(key)) byName.set(key, meal);
  }
  // How many dishes share each photo — the curated library reuses one shot across variants
  const usage = new Map<string, number>();
  for (const meal of withPhotos)
    usage.set(meal.imagePath as string, (usage.get(meal.imagePath as string) ?? 0) + 1);

  const indexed = withPhotos.map((meal) => ({
    meal,
    base: baseDish(meal.name),
    baseTokens: tokens(baseDish(meal.name)),
    tokens: new Set(tokens(meal.name)),
  }));

  return (ref: MealRef) => {
    const candidates: string[] = [];
    const push = (url?: string | null) => {
      if (usable(url) && !candidates.includes(url)) candidates.push(url);
    };

    push(ref.imageUrl);
    const byIdMeal = ref.id ? byId.get(ref.id) : undefined;
    push(byIdMeal?.imagePath);

    const name = ref.name ?? byIdMeal?.name;
    if (name) {
      push(byName.get(normaliseMealName(name))?.imagePath);

      // Fuzzy: score every photo by shared words, strongly preferring the same base dish
      const wanted = tokens(name);
      const wantedSet = new Set(wanted);
      const wantedBase = baseDish(name);
      const wantedBaseTokens = tokens(wantedBase);
      if (wanted.length > 0) {
        const scored = indexed
          .map((entry) => {
            const shared = wanted.filter((t) => entry.tokens.has(t)).length;
            if (shared === 0) return null;
            // Same dish if the bases match, or one base is fully contained in the other name
            // ("Jollof Rice" ↔ "Jollof with Grilled Chicken", "Banku with Egg" ↔ "Banku with Okro Stew")
            const sameBase =
              entry.base === wantedBase ||
              (entry.baseTokens.length > 0 && entry.baseTokens.every((t) => wantedSet.has(t))) ||
              (wantedBaseTokens.length > 0 && wantedBaseTokens.every((t) => entry.tokens.has(t)));
            const url = entry.meal.imagePath as string;
            const score =
              shared / Math.max(wanted.length, entry.tokens.size) +
              (sameBase ? 1 : 0) +
              (entry.meal.isActive ? 0.2 : 0) +
              (isAdHocUpload(url) ? -0.3 : 0) +
              Math.min(usage.get(url) ?? 1, 10) * 0.01;
            return { url, score, sameBase };
          })
          .filter(
            (x): x is { url: string; score: number; sameBase: boolean } => x !== null && x.sameBase,
          )
          .sort((a, b) => b.score - a.score);
        scored.slice(0, 3).forEach((s) => push(s.url));
      }
    }

    return candidates;
  };
}

/** Resolver used when no meal library is available — just trusts the card's own URL. */
export const passthroughResolver: MealImageResolver = (ref) =>
  usable(ref.imageUrl) ? [ref.imageUrl] : [];

/** Warms the browser cache so reveals don't pop in half-loaded. */
export function preloadImages(urls: string[]): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;
  for (const url of urls) {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}
