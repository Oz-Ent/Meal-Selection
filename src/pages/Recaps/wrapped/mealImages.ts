import type { Meal } from '../../../api/Services/MealServices';
import type { RecapSlideCard } from '../../../api/Services/TasteProfileServices';
import BalancedBadgeImg from '../../../assets/recap/BalancedBadge.webp';
import ExplorerBadgeImg from '../../../assets/recap/ExplorerProfile.webp';
import GoldRingImg from '../../../assets/recap/GoldRing.webp';
import HeavyEaterBadgeImg from '../../../assets/recap/HeavyEaterBadge.webp';
import LoyalistBadgeImg from '../../../assets/recap/Loyalist2Badge.webp';
import LoyaltyBadgeImg from '../../../assets/recap/Loyalty.webp';
import ProteinLoverBadgeImg from '../../../assets/recap/ProteinLoverBadge.webp';
import SpiceMeterBadgeImg from '../../../assets/recap/SpiceMeter.webp';
import SwallowProfileBadgeImg from '../../../assets/recap/SwallowProfileBadge.webp';
import TasteTwinBadgeImg from '../../../assets/recap/TasteTwin.webp';
import TotalMealsBadgeImg from '../../../assets/recap/TotalMeals.webp';
import FlameSvg from '../../../assets/recap/SVG/HeartSVGREcapFlame.svg';
import HeartSvg from '../../../assets/recap/SVG/HeartSVGREcapHeartSVG.svg';
import TasteOppositeSvg from '../../../assets/recap/SVG/TasteOpposite.svg';
import TasteTwinSvg from '../../../assets/recap/SVG/TasteTwin.svg';
import { countedMealsFrom, type HistoryInsights } from './history';

/** All emblem/badge bitmap assets used across Wrapped scenes. */
export const RECAP_EMBLEM_ASSETS: readonly string[] = [
  BalancedBadgeImg,
  ExplorerBadgeImg,
  GoldRingImg,
  HeavyEaterBadgeImg,
  LoyalistBadgeImg,
  LoyaltyBadgeImg,
  ProteinLoverBadgeImg,
  SpiceMeterBadgeImg,
  SwallowProfileBadgeImg,
  TasteTwinBadgeImg,
  TotalMealsBadgeImg,
];

/** All SVG illustration/animation assets used across Wrapped scenes. */
export const RECAP_SVG_ASSETS: readonly string[] = [
  FlameSvg,
  HeartSvg,
  TasteOppositeSvg,
  TasteTwinSvg,
];

export interface MealRef {
  id?: number | null;
  name?: string | null;
  imageUrl?: string | null;
}

export type MealImageResolver = (ref: MealRef) => string[];

const PLACEHOLDER = /placehold\.co/i;
const ASSET_PRELOAD_TIMEOUT_MS = 4500;

/** Cached `Image` elements keyed by URL so warmed emblems, SVGs, Waakye, and top 20 plates stay ready in memory. */
const preloadedAssetCache = new Map<string, HTMLImageElement>();
const inFlightPreloads = new Map<string, Promise<void>>();

const isJsdomEnv = () =>
  typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent ?? '');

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

/** "Banku with Egg and Chicken" -> "banku" — the part before "with". */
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
  const usage = new Map<string, number>();
  for (const meal of withPhotos)
    usage.set(meal.imagePath as string, (usage.get(meal.imagePath as string) ?? 0) + 1);

  const indexed = withPhotos.map((meal) => ({
    meal,
    base: baseDish(meal.name),
    baseTokens: tokens(baseDish(meal.name)),
    tokens: new Set(tokens(meal.name)),
  }));

  // Memoize resolved URL lists per meal reference for O(1) lookups during scene switches/carousels
  const resolvedMap = new Map<string, string[]>();

  return (ref: MealRef) => {
    const cacheKey = `${ref.id ?? ''}|${ref.name ?? ''}|${ref.imageUrl ?? ''}`;
    const cached = resolvedMap.get(cacheKey);
    if (cached) return cached;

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

      const wanted = tokens(name);
      const wantedSet = new Set(wanted);
      const wantedBase = baseDish(name);
      const wantedBaseTokens = tokens(wantedBase);
      if (wanted.length > 0) {
        const scored = indexed
          .map((entry) => {
            const shared = wanted.filter((t) => entry.tokens.has(t)).length;
            if (shared === 0) return null;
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

    resolvedMap.set(cacheKey, candidates);
    return candidates;
  };
}

/** Resolver used when no meal library is available — just trusts the card's own URL. */
export const passthroughResolver: MealImageResolver = (ref) =>
  usable(ref.imageUrl) ? [ref.imageUrl] : [];

/** Returns the cached Image element for a preloaded URL, if available. */
export function getCachedRecapAsset(url: string): HTMLImageElement | undefined {
  return preloadedAssetCache.get(url);
}

/** Clears cached asset entries (intended for tests). */
export function resetRecapAssetCache(): void {
  preloadedAssetCache.clear();
  inFlightPreloads.clear();
}

function loadSingleAsset(url: string): Promise<void> {
  if (preloadedAssetCache.has(url)) return Promise.resolve();
  const existing = inFlightPreloads.get(url);
  if (existing) return existing;

  if (typeof window === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve();
  }

  const img = new Image();
  img.decoding = 'async';

  // In jsdom tests Image.onload never fires without network mocking, so cache synchronously
  if (isJsdomEnv()) {
    img.src = url;
    preloadedAssetCache.set(url, img);
    return Promise.resolve();
  }

  const promise = new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timerId);
      inFlightPreloads.delete(url);
      preloadedAssetCache.set(url, img);
      resolve();
    };

    const timerId = window.setTimeout(finish, ASSET_PRELOAD_TIMEOUT_MS);
    img.onload = () => {
      if (typeof img.decode === 'function') {
        void img.decode().catch(() => undefined).finally(finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = url;

    if (img.complete) {
      finish();
    }
  });

  // Also warm raw SVG responses in the browser HTTP cache
  if (/\.svg(?:$|\?)/i.test(url) && typeof fetch === 'function') {
    void fetch(url).catch(() => undefined);
  }

  inFlightPreloads.set(url, promise);
  return promise;
}

/** Prefetches and caches a list of image/SVG URLs in memory before the story proceeds. */
export function prefetchRecapAssets(urls: string[]): Promise<void> {
  const unique = Array.from(new Set(urls.filter(Boolean)));
  if (unique.length === 0) return Promise.resolve();
  return Promise.all(unique.map(loadSingleAsset)).then(() => undefined);
}

/** Warms the browser cache synchronously/async (non-blocking helper). */
export function preloadImages(urls: string[]): void {
  void prefetchRecapAssets(urls);
}

function readTopMealRefs(card: RecapSlideCard): MealRef[] {
  if (!Array.isArray(card.metadata)) return [];
  return card.metadata
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      id: typeof item.id === 'number' ? item.id : undefined,
      name: typeof item.name === 'string' ? item.name : undefined,
      imageUrl: typeof item.imageUrl === 'string' ? item.imageUrl : undefined,
    }));
}

/** Collects all emblems, SVGs, Waakye, the top 20 favorite meal images, and card dish images for upfront caching. */
export function collectRecapWarmUrls(
  cards: RecapSlideCard[],
  history: HistoryInsights | null,
  resolveMealImage: MealImageResolver,
): string[] {
  const topMealCard = cards.find((c) => c.category === 'TOP_MEAL');
  const topCardMeals = topMealCard ? readTopMealRefs(topMealCard) : [];
  const counted = countedMealsFrom(
    history,
    topCardMeals.map((m, idx) => ({
      id: m.id ?? idx + 1,
      name: m.name ?? '',
      count: 0,
      imageUrl: m.imageUrl ?? null,
    })),
  );

  // Explicitly ensure Waakye and the top 20 meals are resolved & cached up front
  const mealRefs: MealRef[] = [
    { name: 'Waakye' },
    ...counted.slice(0, 20),
    ...topCardMeals.slice(0, 20),
    ...(history?.tallies ?? []).slice(0, 24).map((t) => t.meal),
  ];

  for (const card of cards) {
    if (card.category === 'OFFICE_CROWN' && card.metadata && typeof card.metadata === 'object' && !Array.isArray(card.metadata)) {
      const crown = card.metadata as { mealId?: number; mealName?: string; imageUrl?: string | null };
      mealRefs.push({ id: crown.mealId, name: crown.mealName, imageUrl: crown.imageUrl });
    }
    if (card.category === 'CONTRARIAN' && card.metadata && typeof card.metadata === 'object' && !Array.isArray(card.metadata)) {
      const gem = card.metadata as { mealId?: number; mealName?: string; imageUrl?: string | null };
      mealRefs.push({ id: gem.mealId, name: gem.mealName, imageUrl: gem.imageUrl });
    }
    if (card.category === 'TASTE_TWIN' && card.metadata && typeof card.metadata === 'object' && !Array.isArray(card.metadata)) {
      const twin = card.metadata as { sharedTopMeal?: string | null };
      if (twin.sharedTopMeal) mealRefs.push({ name: twin.sharedTopMeal });
    }
    if (card.category === 'TASTE_OPPOSITE' && card.metadata && typeof card.metadata === 'object' && !Array.isArray(card.metadata)) {
      const opposite = card.metadata as { peerTopMeal?: string | null };
      if (opposite.peerTopMeal) mealRefs.push({ name: opposite.peerTopMeal });
    }
  }

  const mealUrls = mealRefs
    .filter((ref) => ref.id || ref.name || ref.imageUrl)
    .flatMap((ref) => resolveMealImage(ref).slice(0, 2));

  return Array.from(new Set([...RECAP_EMBLEM_ASSETS, ...RECAP_SVG_ASSETS, ...mealUrls]));
}
