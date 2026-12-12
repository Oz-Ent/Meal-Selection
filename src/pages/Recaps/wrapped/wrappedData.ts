import type {
  RecapCardCategory,
  RecapOfficeCrownMetadata,
  RecapPersonalityCohortItem,
  RecapSlideCard,
  RecapTasteOppositeMetadata,
  RecapTasteTwinMetadata,
  RecapTopMealItem,
} from '../../../api/Services/TasteProfileServices';
import { getPersonalityTheme, normalizePersonalityKey } from '../recapUtils';
import {
  availableInsights,
  countedMealsFrom,
  type CountedMeal,
  type HistoryInsights,
  type InsightKind,
} from './history';

/* ------------------------------------------------------------------
 * Scene list
 * ------------------------------------------------------------------ */

export type WrappedScene =
  | { kind: 'intro'; id: 'intro' }
  | { kind: 'card'; id: string; slide: RecapSlideCard }
  | { kind: 'insight'; id: string; insight: InsightKind }
  | { kind: 'finale'; id: 'finale' };

/** Where each extra scene slots in: right after the first of these cards that exists. */
const INSIGHT_ANCHORS: Record<InsightKind, RecapCardCategory[]> = {
  'this-or-that': ['TOP_MEAL', 'OVERVIEW'],
  weekdays: ['CONTRARIAN', 'OFFICE_CROWN', 'TOP_MEAL'],
  calendar: ['LOYALTY', 'EXPLORER', 'CONTRARIAN'],
  'first-last': ['PROTEIN_CHAMPION', 'SPICE', 'SWALLOW', 'EXPLORER'],
};

const INSIGHT_ORDER: InsightKind[] = [
  'this-or-that',
  'weekdays',
  'calendar',
  'first-last',
];

export function buildSceneList(
  cards: RecapSlideCard[],
  insights: InsightKind[] = [],
): WrappedScene[] {
  // Taste Twin & Taste Opposite share a single flippable card scene
  const hasTwin = cards.some((card) => card.category === 'TASTE_TWIN');
  const ordered = [...cards]
    .filter((card) => !(hasTwin && card.category === 'TASTE_OPPOSITE'))
    .sort((a, b) => a.slideOrder - b.slideOrder);
  const after = new Map<string, InsightKind[]>();
  const unplaced: InsightKind[] = [];
  for (const insight of INSIGHT_ORDER.filter((kind) => insights.includes(kind))) {
    const anchor = INSIGHT_ANCHORS[insight]
      .map((category) => ordered.find((card) => card.category === category))
      .find(Boolean);
    if (anchor) after.set(anchor.id, [...(after.get(anchor.id) ?? []), insight]);
    else unplaced.push(insight);
  }
  const toScene = (insight: InsightKind): WrappedScene => ({
    kind: 'insight',
    id: `insight-${insight}`,
    insight,
  });

  return [
    { kind: 'intro', id: 'intro' },
    ...ordered.flatMap((slide) => [
      { kind: 'card' as const, id: slide.id, slide },
      ...(after.get(slide.id) ?? []).map(toScene),
    ]),
    ...unplaced.map(toScene),
    { kind: 'finale', id: 'finale' },
  ];
}

/* ------------------------------------------------------------------
 * Safe metadata readers — the API returns `metadata` as unknown
 * ------------------------------------------------------------------ */

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value.replace(/,/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asObject<T>(metadata: unknown): Partial<T> | null {
  return metadata && typeof metadata === 'object' && !Array.isArray(metadata)
    ? (metadata as Partial<T>)
    : null;
}

export const readCohort = (slide?: RecapSlideCard): RecapPersonalityCohortItem[] =>
  slide && Array.isArray(slide.metadata) ? (slide.metadata as RecapPersonalityCohortItem[]) : [];

export const readTopMeals = (slide?: RecapSlideCard): RecapTopMealItem[] =>
  slide && Array.isArray(slide.metadata) ? (slide.metadata as RecapTopMealItem[]) : [];

export const readTwin = (slide?: RecapSlideCard) =>
  asObject<RecapTasteTwinMetadata>(slide?.metadata);

export const readOpposite = (slide?: RecapSlideCard) =>
  asObject<RecapTasteOppositeMetadata>(slide?.metadata);

export const readCrown = (slide?: RecapSlideCard) =>
  asObject<RecapOfficeCrownMetadata>(slide?.metadata);

export function findCard(
  cards: RecapSlideCard[],
  category: RecapCardCategory,
): RecapSlideCard | undefined {
  return cards.find((card) => card.category === category);
}

/* ------------------------------------------------------------------
 * Year summary (feeds the finale + share poster)
 * ------------------------------------------------------------------ */

export interface WrappedSummary {
  year: number;
  fullName: string | null;
  firstName: string | null;
  totalMeals: number | null;
  officeAverage: number | null;
  personalityKey: string | null;
  personalityLabel: string | null;
  personalityTitle: string | null;
  personalityColor: string;
  topMeals: RecapTopMealItem[];
  twin: Partial<RecapTasteTwinMetadata> | null;
  twinName: string | null;
  twinSimilarity: number | null;
  twinDescription: string | null;
  opposite: Partial<RecapTasteOppositeMetadata> | null;
  oppositeName: string | null;
  oppositeSimilarity: number | null;
  oppositeDescription: string | null;
  spice: string | null;
  bestRank: { label: string; rank: number; total: number } | null;
  /** Day-by-day history, when we could load it */
  history: HistoryInsights | null;
  /** Meals with how often they were ordered — history when available, else the top-meals card */
  counted: CountedMeal[];
  insights: InsightKind[];
}

export function getFirstName(name?: string | null): string | null {
  if (!name) return null;
  const first = name.trim().split(/\s+/)[0];
  return first ? first : null;
}

export function getFirstAndLastName(name?: string | null): { first: string; last: string } {
  if (!name) return { first: '', last: '' };
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: '', last: '' };
  if (parts.length === 1) return { first: parts[0], last: '' };
  return { first: parts[0], last: parts[parts.length - 1] };
}

export function getPersonalityKeyFromSlide(slide?: RecapSlideCard): string | null {
  if (!slide) return null;
  const fromCohort = readCohort(slide).find((item) => item.isUser)?.type;
  const raw = fromCohort ?? slide.value;
  const key = normalizePersonalityKey(raw as string);
  return key || null;
}

export function buildSummary(
  cards: RecapSlideCard[],
  year: number,
  userName?: string | null,
  history: HistoryInsights | null = null,
): WrappedSummary {
  const overview = findCard(cards, 'OVERVIEW');
  const personality = findCard(cards, 'PERSONALITY');
  const topMeal = findCard(cards, 'TOP_MEAL');
  const twin = findCard(cards, 'TASTE_TWIN');
  const opposite = findCard(cards, 'TASTE_OPPOSITE');
  const spice = findCard(cards, 'SPICE');

  const personalityKey = getPersonalityKeyFromSlide(personality);
  const personalityTheme = personalityKey ? getPersonalityTheme(personalityKey) : null;

  let topMeals = readTopMeals(topMeal);
  if (topMeals.length === 0 && topMeal) {
    topMeals = [
      { id: 0, name: topMeal.title, count: toNumber(topMeal.value) ?? 0, imageUrl: null },
    ];
  }

  // Best office placement across every ranked card — bragging rights for the poster
  const ranked = cards
    .filter(
      (card) =>
        card.rank !== null &&
        card.rank > 0 &&
        card.totalParticipants > 1 &&
        card.category !== 'OFFICE_CROWN' && // that rank belongs to the meal, not the viewer
        card.category !== 'TASTE_TWIN' &&
        card.category !== 'TASTE_OPPOSITE' &&
        card.category !== 'PERSONALITY' &&
        card.category !== 'PERSONALITY_MAP',
    )
    .sort((a, b) => (a.rank ?? 0) / a.totalParticipants - (b.rank ?? 0) / b.totalParticipants);
  const best = ranked[0];
  const counted = countedMealsFrom(history, topMeals);

  return {
    year,
    fullName: userName?.trim() || null,
    firstName: getFirstName(userName),
    totalMeals: toNumber(overview?.value),
    officeAverage: toNumber(overview?.officeAverage),
    personalityKey,
    personalityLabel: personalityTheme?.label ?? (personality ? String(personality.value) : null),
    personalityTitle: personality?.title ?? null,
    personalityColor: personalityTheme?.primaryColor ?? '#E7B766',
    topMeals,
    twin: readTwin(twin),
    twinName: readTwin(twin)?.name ?? null,
    twinSimilarity: toNumber(twin?.value),
    twinDescription: twin?.description ?? null,
    opposite: readOpposite(opposite),
    oppositeName: readOpposite(opposite)?.name ?? null,
    oppositeSimilarity: toNumber(opposite?.value),
    oppositeDescription: opposite?.description ?? null,
    spice: spice
      ? `${spice.value}${spice.unit && spice.unit !== '%' ? ` ${spice.unit}` : spice.unit}`
      : null,
    bestRank: best
      ? {
          label: CATEGORY_SHORT_LABELS[best.category] ?? best.subtitle ?? best.title,
          rank: best.rank as number,
          total: best.totalParticipants,
        }
      : null,
    history,
    counted,
    insights: availableInsights(history, counted),
  };
}

export const CATEGORY_SHORT_LABELS: Partial<Record<RecapCardCategory, string>> = {
  OVERVIEW: 'Plates cleared',
  TOP_MEAL: 'Top-meal superfan',
  OFFICE_CROWN: 'Crown loyalist',
  PROTEIN_CHAMPION: 'Protein champion',
  CONTRARIAN: 'Hidden-gem hunter',
  LOYALTY: 'Meal loyalty',
  EXPLORER: 'Menu explorer',
  SWALLOW: 'Swallow champion',
  SPICE: 'Spice tolerance',
};

/* ------------------------------------------------------------------
 * Guess game — deterministic so the same user always sees the same choices
 * ------------------------------------------------------------------ */

export function buildGuessOptions(answer: number): number[] {
  const low = Math.max(1, Math.round(answer * 0.58));
  const high = Math.round(answer * 1.47) + 1;
  const options = Array.from(new Set([low, answer, high]));
  // Rotate by a value derived from the answer so the correct one isn't always in the middle
  const shift = answer % options.length;
  return [...options.slice(shift), ...options.slice(0, shift)];
}

export function guessVerdict(guess: number, answer: number): string {
  if (guess === answer) return 'Nailed it. You know yourself.';
  if (guess < answer) return 'Way more than you thought.';
  return 'Not quite… the appetite was humbler.';
}

/* ------------------------------------------------------------------
 * Formatting
 * ------------------------------------------------------------------ */

export function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function ordinal(n: number): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

/** A seeded pseudo-random number in [0, 1) — keeps confetti & pin layouts stable between renders. */
export function seeded(index: number, salt = 1): number {
  const x = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/* ------------------------------------------------------------------
 * One-time per-browser-load personality card reveal state
 * ------------------------------------------------------------------ */

const revealedPersonalitySlides = new Set<string>();

export const hasRevealedPersonality = (key: string): boolean =>
  revealedPersonalitySlides.has(key);

export const markPersonalityRevealed = (key: string): void => {
  revealedPersonalitySlides.add(key);
};

export const resetPersonalityReveals = (): void => {
  revealedPersonalitySlides.clear();
};
