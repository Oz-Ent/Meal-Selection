import type { RecapSlideCard } from '../../../../api/Services/TasteProfileServices';
import { readTwin, toNumber, type WrappedScene } from '../wrappedData';
import type { InsightKind } from '../history';

export interface SceneConfig {
  /** How long the scene stays up before auto-advancing (once unlocked). */
  duration: number;
  /** Gated scenes wait for the viewer to interact before the timer starts. */
  gated: boolean;
}

const DEFAULT_DURATION = 8000;

const CARD_DURATIONS: Partial<Record<RecapSlideCard['category'], number>> = {
  OVERVIEW: 9000,
  PERSONALITY: 10000,
  PERSONALITY_MAP: 8500,
  TOP_MEAL: 11000,
  OFFICE_CROWN: 9000,
  CONTRARIAN: 9500,
  TASTE_TWIN: 9000,
  TASTE_OPPOSITE: 8000,
};

const INSIGHT_CONFIG: Record<InsightKind, SceneConfig> = {
  'plate-wall': { duration: 10000, gated: false },
  // The game waits for all rounds, then lingers on the score
  'this-or-that': { duration: 4000, gated: true },
  weekdays: { duration: 11000, gated: false },
  calendar: { duration: 12000, gated: false },
  fuel: { duration: 9000, gated: false },
  'first-last': { duration: 9000, gated: false },
};

/** The plate-count guess only makes sense once there's a real number to guess. */
export function isOverviewGuessable(slide: RecapSlideCard): boolean {
  const total = toNumber(slide.value);
  return total !== null && total >= 3;
}

export function getSceneConfig(scene: WrappedScene): SceneConfig {
  if (scene.kind === 'intro') return { duration: 6000, gated: false };
  if (scene.kind === 'finale') return { duration: Number.POSITIVE_INFINITY, gated: true };
  if (scene.kind === 'insight') return INSIGHT_CONFIG[scene.insight];

  const { slide } = scene;
  const duration = CARD_DURATIONS[slide.category] ?? DEFAULT_DURATION;
  if (slide.category === 'OVERVIEW') return { duration, gated: isOverviewGuessable(slide) };
  if (slide.category === 'TASTE_TWIN') return { duration, gated: Boolean(readTwin(slide)?.name) };
  return { duration, gated: false };
}
