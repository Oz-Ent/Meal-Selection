import type { RecapSlideCard } from '../../../../api/Services/TasteProfileServices';
import { readTwin, toNumber, type WrappedScene } from '../wrappedData';
import type { InsightKind } from '../history';

export interface SceneConfig {
  /** How long the scene stays up before auto-advancing (once unlocked). */
  duration: number;
  /** Gated scenes wait for the viewer to interact before the timer starts. */
  gated: boolean;
}

const DEFAULT_DURATION = 10000;

const CARD_DURATIONS: Partial<Record<RecapSlideCard['category'], number>> = {
  OVERVIEW: 11500,
  PERSONALITY: 12500,
  PERSONALITY_MAP: 11000,
  TOP_MEAL: 13500,
  OFFICE_CROWN: 11500,
  CONTRARIAN: 12000,
  TASTE_TWIN: 13500,
  TASTE_OPPOSITE: 12500,
};

const INSIGHT_CONFIG: Record<InsightKind, SceneConfig> = {
  // The game waits for all rounds, then lingers on the score
  'this-or-that': { duration: 5500, gated: true },
  weekdays: { duration: 13500, gated: false },
  calendar: { duration: 14500, gated: false },
  'first-last': { duration: 11500, gated: false },
};

/** The plate-count guess only makes sense once there's a real number to guess. */
export function isOverviewGuessable(slide: RecapSlideCard): boolean {
  const total = toNumber(slide.value);
  return total !== null && total >= 3;
}

export function getSceneConfig(scene: WrappedScene): SceneConfig {
  if (scene.kind === 'intro') return { duration: 8000, gated: false };
  if (scene.kind === 'finale') return { duration: Number.POSITIVE_INFINITY, gated: true };
  if (scene.kind === 'insight') return INSIGHT_CONFIG[scene.insight];

  const { slide } = scene;
  const duration = CARD_DURATIONS[slide.category] ?? DEFAULT_DURATION;
  if (slide.category === 'OVERVIEW') return { duration, gated: isOverviewGuessable(slide) };
  if (slide.category === 'TASTE_TWIN') return { duration, gated: Boolean(readTwin(slide)?.name) };
  return { duration, gated: false };
}
