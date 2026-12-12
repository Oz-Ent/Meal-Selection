import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { MealPhoto } from '../wrapped/MealPhoto';
import type { CountedMeal } from '../wrapped/history';

const MAX_CAROUSEL_MEALS = 20;
const DEFAULT_STAGE_WIDTH = 420;
const DRAG_SENSITIVITY = 110;
const WHEEL_SENSITIVITY = 200;
const DRAG_CLICK_THRESHOLD = 6;
const SNAP_DELAY_MS = 140;

export interface FavoriteMealsCarouselProps {
  meals: CountedMeal[];
  initialIndex?: number;
  /** Optional controlled 0-based active index. */
  activeIndex?: number;
  /** Called with the 0-based active index and meal whenever the active plate changes. */
  onChange?: (activeIndex: number, meal: CountedMeal) => void;
  className?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const mod = (n: number, m: number) => ((n % m) + m) % m;

function shortestDelta(from: number, to: number, count: number): number {
  let delta = mod(to, count) - mod(from, count);
  if (delta > count / 2) delta -= count;
  if (delta < -count / 2) delta += count;
  return delta;
}

function arcTransformForOffset(
  offset: number,
  arcRadius: number,
  angleStepDeg: number,
): CSSProperties {
  const abs = Math.abs(offset);
  const angleDeg = offset * angleStepDeg;
  const radians = (angleDeg * Math.PI) / 180;

  const translateX = Number((arcRadius * Math.sin(radians)).toFixed(2));
  const translateY = Number((arcRadius * (1 - Math.cos(radians))).toFixed(2));
  const rotateDeg = offset === 0 ? 0 : Number((angleDeg * 0.6).toFixed(2));

  const scale = Number(
    Math.max(0.68, 1.25 - Math.min(abs, 1) * 0.41 - Math.max(0, abs - 1) * 0.12).toFixed(3),
  );
  const opacity = Number(clamp(1 - Math.max(0, abs - 1.5) * 0.55, 0, 1).toFixed(3));

  return {
    transform: `translate(-50%, -50%) translate3d(${translateX}px, ${translateY}px, 0px) rotate(${rotateDeg}deg) scale(${scale})`,
    opacity,
    zIndex: Math.round(50 - abs * 6),
  };
}

/**
 * Pure curved-arc plate carousel (top 20 meals max).
 * Reports the active 0-based index via `onChange` so parent pages own and style all meal text.
 */
export function FavoriteMealsCarousel({
  meals,
  initialIndex = 0,
  activeIndex,
  onChange,
  className = '',
}: FavoriteMealsCarouselProps) {
  const visibleMeals = useMemo(() => meals.slice(0, MAX_CAROUSEL_MEALS), [meals]);
  const count = visibleMeals.length;

  const [virtualPosition, setVirtualPosition] = useState(() =>
    count > 0 ? clamp(activeIndex ?? initialIndex, 0, count - 1) : 0,
  );
  const [isInteracting, setIsInteracting] = useState(false);
  const [stageWidth, setStageWidth] = useState(DEFAULT_STAGE_WIDTH);

  const stripRef = useRef<HTMLDivElement | null>(null);
  const positionRef = useRef(virtualPosition);
  const lastReportedIndexRef = useRef<number | null>(null);
  const dragLastX = useRef<number | null>(null);
  const dragDistance = useRef(0);
  const dragStartedOnPlate = useRef(false);
  const suppressNextClick = useRef(false);
  const suppressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wheelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;
    const measure = () => {
      if (el.clientWidth > 0) setStageWidth(el.clientWidth);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (wheelTimer.current) clearTimeout(wheelTimer.current);
      if (suppressTimer.current) clearTimeout(suppressTimer.current);
    };
  }, []);

  const updatePosition = useCallback((next: number) => {
    positionRef.current = next;
    setVirtualPosition(next);
  }, []);

  const snapToNearest = useCallback(() => {
    updatePosition(Math.round(positionRef.current));
    setIsInteracting(false);
  }, [updatePosition]);

  // Sync optional controlled `activeIndex` along the shortest circular arc
  useEffect(() => {
    if (activeIndex === undefined || count <= 0) return;
    const currentSlot = Math.round(positionRef.current);
    const currentIndex = mod(currentSlot, count);
    const targetIndex = mod(activeIndex, count);
    if (currentIndex === targetIndex) return;

    const delta = shortestDelta(currentIndex, targetIndex, count);
    lastReportedIndexRef.current = targetIndex;
    updatePosition(currentSlot + delta);
  }, [activeIndex, count, updatePosition]);

  const baseSlot = Math.round(virtualPosition);
  const safeIndex = count > 0 ? mod(baseSlot, count) : 0;
  const activeMeal = visibleMeals[safeIndex] ?? null;

  useEffect(() => {
    if (!activeMeal || !onChange) return;
    if (lastReportedIndexRef.current === safeIndex) return;
    lastReportedIndexRef.current = safeIndex;
    onChange(safeIndex, activeMeal);
  }, [activeMeal, onChange, safeIndex]);

  const stepBy = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      updatePosition(Math.round(positionRef.current) + delta);
      setIsInteracting(false);
    },
    [count, updatePosition],
  );

  useEffect(() => {
    const el = stripRef.current;
    if (!el) return;

    const onWheel = (event: globalThis.WheelEvent) => {
      if (count <= 1) return;
      const primaryDelta =
        Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(primaryDelta) < 2) return;

      event.preventDefault();
      setIsInteracting(true);
      updatePosition(positionRef.current + primaryDelta / WHEEL_SENSITIVITY);

      if (wheelTimer.current) clearTimeout(wheelTimer.current);
      wheelTimer.current = setTimeout(snapToNearest, SNAP_DELAY_MS);
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [count, snapToNearest, updatePosition]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || count <= 1) return;

    dragLastX.current = event.clientX;
    dragDistance.current = 0;
    dragStartedOnPlate.current = Boolean(
      (event.target as Element | null)?.closest('button[data-meal-plate]'),
    );
    suppressNextClick.current = false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setIsInteracting(true);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (dragLastX.current === null) return;
    const dx = dragLastX.current - event.clientX;
    dragLastX.current = event.clientX;
    dragDistance.current += Math.abs(dx);
    if (dragStartedOnPlate.current && dragDistance.current > DRAG_CLICK_THRESHOLD) {
      suppressNextClick.current = true;
    }
    updatePosition(positionRef.current + dx / DRAG_SENSITIVITY);
  };

  const handlePointerUp = () => {
    if (dragLastX.current === null) return;
    dragLastX.current = null;
    dragStartedOnPlate.current = false;
    snapToNearest();
    if (suppressNextClick.current) {
      if (suppressTimer.current) clearTimeout(suppressTimer.current);
      suppressTimer.current = setTimeout(() => {
        suppressNextClick.current = false;
      }, 0);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      stepBy(-1);
    }
  };

  const selectSlot = (slot: number) => {
    if (suppressNextClick.current) {
      suppressNextClick.current = false;
      return;
    }
    updatePosition(slot);
    setIsInteracting(false);
  };

  if (!activeMeal) {
    return (
      <div
        data-testid="favorite-meals-empty"
        className="flex items-center justify-center px-6 py-12 text-center text-sm text-white/65"
      >
        No favorite meals recorded for this year yet.
      </div>
    );
  }

  const isCompact = stageWidth < 520;
  const plateSize = isCompact ? 136 : 168;
  const arcRadius = isCompact ? 480 : 680;
  const angleStepDeg = isCompact ? 19.5 : 17;

  const visibleCount = Math.min(count, 7);
  const startSlot = baseSlot - Math.floor((visibleCount - 1) / 2);
  const slots = Array.from({ length: visibleCount }, (_, i) => startSlot + i);

  const activePlateBox = Math.round(plateSize * 1.25);

  return (
    <div
      ref={stripRef}
      tabIndex={0}
      role="region"
      aria-label="Favorite meals carousel"
      data-testid="favorite-meals-carousel"
      data-interactive
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={`relative flex w-full shrink-0 select-none items-center justify-center overflow-x-clip overflow-y-visible outline-none touch-none ${className}`}
    >
      {/* In-flow spacer matching the centered active plate so the flexbox hugs the carousel height */}
      <div
        aria-hidden="true"
        className="pointer-events-none shrink-0"
        style={{ width: activePlateBox, height: activePlateBox }}
      />

      {slots.map((slot) => {
        const mealIndex = mod(slot, count);
        const meal = visibleMeals[mealIndex];
        const offset = slot - virtualPosition;
        const isActive = slot === baseSlot;
        const transformStyle = arcTransformForOffset(offset, arcRadius, angleStepDeg);

        return (
          <button
            key={slot}
            type="button"
            data-meal-plate
            aria-label={`Rank #${mealIndex + 1}: ${meal.name}`}
            aria-pressed={isActive}
            data-testid={`favorite-meal-item-${mealIndex}`}
            data-active={isActive ? 'true' : 'false'}
            onClick={() => selectSlot(slot)}
            className={`
              absolute left-1/2 top-1/2 flex cursor-pointer items-center justify-center
              overflow-hidden rounded-full bg-transparent
              ${
                isInteracting
                  ? 'transition-none'
                  : 'transition-[transform,opacity,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
              }
              focus-visible:outline-2 focus-visible:outline-white/70
            `}
            style={{
              width: plateSize,
              height: plateSize,
              ...transformStyle,
              boxShadow: isActive
                ? '0 22px 44px rgba(0, 0, 0, 0.58), 0 0 0 2px rgba(231, 183, 102, 0.6), 0 0 34px rgba(231, 183, 102, 0.24)'
                : '0 10px 22px rgba(0, 0, 0, 0.42)',
            }}
          >
            <MealPhoto meal={meal} size={plateSize} shadow={false} />
          </button>
        );
      })}
    </div>
  );
}

export default FavoriteMealsCarousel;
