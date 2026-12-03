import type { RecapSlideCard } from '../../../../api/Services/TasteProfileServices';
import type { WrappedSummary } from '../wrappedData';

export interface SceneProps {
  slide: RecapSlideCard;
  summary: WrappedSummary;
  /** Gated scenes call this once the viewer has interacted, which starts the auto-advance timer. */
  onUnlock: () => void;
}

export interface InsightSceneProps {
  summary: WrappedSummary;
  onUnlock: () => void;
}
