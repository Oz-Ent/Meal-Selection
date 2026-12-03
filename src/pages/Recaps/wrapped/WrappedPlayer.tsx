import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import type { RecapSlideCard } from '../../../api/Services/TasteProfileServices';
import { SceneRenderer } from './scenes';
import { getSceneConfig } from './scenes/sceneConfig';
import {
  buildSceneList,
  buildSummary,
  readCrown,
  readOpposite,
  readTopMeals,
  readTwin,
} from './wrappedData';
import { MealImageContext } from './mealImageContext';
import { INSIGHT_LABELS, type HistoryInsights } from './history';
import {
  passthroughResolver,
  preloadImages,
  type MealImageResolver,
  type MealRef,
} from './mealImages';
import './wrapped.css';

const TICK_MS = 100;
const HOLD_MS = 220;

/* ------------------------------------------------------------------
 * Segmented progress bar — owns its own timer so the stage never re-renders per tick
 * ------------------------------------------------------------------ */

function StoryProgress({
  count,
  index,
  duration,
  running,
  onComplete,
  onSelect,
  labels,
}: {
  count: number;
  index: number;
  duration: number;
  running: boolean;
  onComplete: () => void;
  onSelect: (index: number) => void;
  labels: string[];
}) {
  const [elapsed, setElapsed] = useState(0);
  const elapsedRef = useRef(0);
  const completeRef = useRef(onComplete);
  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!running || !Number.isFinite(duration)) return;
    const timer = window.setInterval(() => {
      elapsedRef.current = Math.min(duration, elapsedRef.current + TICK_MS);
      setElapsed(elapsedRef.current);
      if (elapsedRef.current >= duration) {
        window.clearInterval(timer);
        completeRef.current();
      }
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [running, duration]);

  const fraction = Number.isFinite(duration) && duration > 0 ? Math.min(1, elapsed / duration) : 0;

  return (
    <div className="flex gap-1" role="tablist" aria-label="Wrapped story pages" data-interactive>
      {Array.from({ length: count }).map((_, i) => {
        const fill = i < index ? 1 : i === index ? fraction : 0;
        return (
          <button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Page ${i + 1}: ${labels[i] ?? ''}`}
            data-testid={`recap-progress-segment-${i}`}
            onClick={() => onSelect(i)}
            className="relative h-1 flex-1 overflow-hidden rounded-full bg-white/30 py-0"
          >
            <span
              className="wr-progress-fill absolute inset-0 rounded-full bg-white"
              style={{ transform: `scaleX(${fill})`, transition: 'transform 100ms linear' }}
            />
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------
 * The player
 * ------------------------------------------------------------------ */

export interface WrappedPlayerProps {
  cards: RecapSlideCard[];
  year: number;
  userName?: string | null;
  onClose: () => void;
  /** Disable to keep every scene up until the viewer taps (handy for demos). */
  autoAdvance?: boolean;
  /** Finds real photos for meals; defaults to trusting each card's own imageUrl. */
  resolveMealImage?: MealImageResolver;
  /** The viewer's day-by-day selections for the year; unlocks the extra photo scenes. */
  history?: HistoryInsights | null;
}

/** Every meal the story will show, so we can warm the image cache up front. */
function collectMealRefs(cards: RecapSlideCard[], history: HistoryInsights | null): MealRef[] {
  const refs: MealRef[] = (history?.tallies ?? []).slice(0, 24).map((t) => t.meal);
  for (const card of cards) {
    if (card.category === 'TOP_MEAL') refs.push(...readTopMeals(card));
    if (card.category === 'OFFICE_CROWN') {
      const crown = readCrown(card);
      refs.push({ id: crown?.mealId, name: crown?.mealName, imageUrl: crown?.imageUrl });
    }
    if (
      card.category === 'CONTRARIAN' &&
      card.metadata &&
      typeof card.metadata === 'object' &&
      !Array.isArray(card.metadata)
    ) {
      const gem = card.metadata as { mealId?: number; mealName?: string; imageUrl?: string | null };
      refs.push({ id: gem.mealId, name: gem.mealName, imageUrl: gem.imageUrl });
    }
    if (card.category === 'TASTE_TWIN') refs.push({ name: readTwin(card)?.sharedTopMeal });
    if (card.category === 'TASTE_OPPOSITE') refs.push({ name: readOpposite(card)?.peerTopMeal });
  }
  return refs.filter((r) => r.id || r.name || r.imageUrl);
}

export function WrappedPlayer({
  cards,
  year,
  userName,
  onClose,
  autoAdvance = true,
  resolveMealImage = passthroughResolver,
  history = null,
}: WrappedPlayerProps) {
  const summary = useMemo(
    () => buildSummary(cards, year, userName, history),
    [cards, year, userName, history],
  );
  const scenes = useMemo(() => buildSceneList(cards, summary.insights), [cards, summary.insights]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [unlockedIndex, setUnlockedIndex] = useState<number | null>(null);
  const [playKey, setPlayKey] = useState(0);

  const holdTimer = useRef<number | null>(null);
  const wasHolding = useRef(false);

  const last = scenes.length - 1;
  const scene = scenes[Math.min(index, last)];
  const config = getSceneConfig(scene);
  const unlocked = !config.gated || unlockedIndex === index;
  const running = autoAdvance && !paused && unlocked && index < last;

  const goTo = useCallback(
    (target: number) => {
      const clamped = Math.max(0, Math.min(last, target));
      setIndex(clamped);
      setUnlockedIndex(null);
      setPlayKey((k) => k + 1);
    },
    [last],
  );
  const next = useCallback(() => {
    if (index < last) goTo(index + 1);
  }, [goTo, index, last]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);
  const unlock = useCallback(() => setUnlockedIndex(index), [index]);
  const replay = useCallback(() => goTo(0), [goTo]);

  // Warm the cache so plates land fully loaded when their scene arrives
  useEffect(() => {
    const first = collectMealRefs(cards, history)
      .map((ref) => resolveMealImage(ref)[0])
      .filter((url): url is string => Boolean(url));
    preloadImages(Array.from(new Set(first)));
  }, [cards, history, resolveMealImage]);

  // Lock page scroll while the story is open
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  // Keyboard controls for desktop
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') next();
      else if (event.key === 'ArrowLeft') prev();
      else if (event.key === 'Escape') onClose();
      else if (event.key === ' ' || event.key.toLowerCase() === 'p') {
        event.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, onClose]);

  const isInteractiveTarget = (target: EventTarget | null) =>
    target instanceof Element && Boolean(target.closest('[data-interactive]'));

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (isInteractiveTarget(event.target)) return;
    wasHolding.current = false;
    holdTimer.current = window.setTimeout(() => {
      wasHolding.current = true;
      setPaused(true);
    }, HOLD_MS);
  };

  const endHold = () => {
    if (holdTimer.current !== null) {
      window.clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (wasHolding.current) setPaused(false);
  };

  const onStageClick = (event: MouseEvent<HTMLDivElement>) => {
    if (wasHolding.current) {
      wasHolding.current = false;
      return;
    }
    if (isInteractiveTarget(event.target)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    if (rect.width > 0 && x < rect.width * 0.3) prev();
    else next();
  };

  const labels = scenes.map((s) =>
    s.kind === 'intro'
      ? 'Intro'
      : s.kind === 'finale'
        ? 'Your poster'
        : s.kind === 'insight'
          ? INSIGHT_LABELS[s.insight]
          : s.slide.title,
  );

  return (
    <MealImageContext.Provider value={resolveMealImage}>
      <div
        className="wr-root fixed inset-0 z-[100] flex items-center justify-center bg-black"
        data-testid="wrapped-player"
        role="dialog"
        aria-modal="true"
        aria-label={`Edziban Wrapped ${year}`}
      >
        {/* Desktop arrows, outside the phone frame */}
        <button
          type="button"
          aria-label="Previous"
          data-testid="wrapped-prev"
          onClick={prev}
          disabled={index === 0}
          className="absolute left-[calc(50%-290px)] top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-0 sm:flex"
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          aria-label="Next"
          data-testid="wrapped-next"
          onClick={next}
          disabled={index === last}
          className="absolute right-[calc(50%-290px)] top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-0 sm:flex"
        >
          <ChevronRight />
        </button>

        <div className="relative h-full w-full overflow-hidden sm:h-[min(100%,880px)] sm:max-w-[440px] sm:rounded-[28px] sm:shadow-[0_0_80px_rgba(255,255,255,0.08)]">
          {/* Stage */}
          <div
            className="absolute inset-0"
            data-testid="wrapped-stage"
            data-scene={
              scene.kind === 'card'
                ? scene.slide.category
                : scene.kind === 'insight'
                  ? scene.insight
                  : scene.kind
            }
            onPointerDown={onPointerDown}
            onPointerUp={endHold}
            onPointerCancel={endHold}
            onPointerLeave={endHold}
            onClick={onStageClick}
            onContextMenu={(e) => e.preventDefault()}
          >
            <SceneRenderer
              key={`${scene.id}-${playKey}`}
              scene={scene}
              summary={summary}
              onUnlock={unlock}
              onReplay={replay}
              onClose={onClose}
            />
          </div>

          {/* Chrome: progress + controls */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-40 bg-gradient-to-b from-black/55 via-black/20 to-transparent px-3 pb-8 pt-[max(12px,env(safe-area-inset-top))]">
            <div className="pointer-events-auto">
              <StoryProgress
                key={`${index}-${playKey}`}
                count={scenes.length}
                index={index}
                duration={config.duration}
                running={running}
                onComplete={next}
                onSelect={goTo}
                labels={labels}
              />
            </div>
            <div className="mt-3 flex items-center justify-between text-white">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] drop-shadow">
                Edziban Wrapped <span className="opacity-70">{year}</span>
              </p>
              <div className="pointer-events-auto flex items-center gap-1" data-interactive>
                <button
                  type="button"
                  aria-label={paused ? 'Play' : 'Pause'}
                  data-testid="wrapped-pause"
                  onClick={() => setPaused((p) => !p)}
                  className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/15"
                >
                  {paused ? <Play size={18} /> : <Pause size={18} />}
                </button>
                <button
                  type="button"
                  aria-label="Close Wrapped"
                  data-testid="wrapped-close"
                  onClick={onClose}
                  className="flex h-9 w-9 items-center justify-center rounded-full transition hover:bg-white/15"
                >
                  <X size={20} />
                </button>
              </div>
            </div>
          </div>

          {paused && (
            <div
              className="pointer-events-none absolute left-1/2 top-[max(72px,calc(env(safe-area-inset-top)+60px))] z-40 -translate-x-1/2 rounded-full bg-black/60 px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-white"
              data-testid="wrapped-paused"
            >
              Paused
            </div>
          )}
        </div>
      </div>
    </MealImageContext.Provider>
  );
}

export default WrappedPlayer;
