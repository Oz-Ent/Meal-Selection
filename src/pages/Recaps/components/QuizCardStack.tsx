import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface QuizCardItem {
  key: string | number;
  content: ReactNode;
  /** Optional custom background artwork URL (SVG/image) for this card */
  backgroundSrc?: string;
  /** Optional CSS background value while custom artwork isn't provided */
  background?: string;
}

export interface QuizCardStackProps {
  cards: QuizCardItem[];
  activeIndex: number;
  onIndexChange?: (nextIndex: number) => void;
  /** Allows browsing backward/forward across stacked cards via swipe or arrow controls */
  allowBrowse?: boolean;
  /** Optional accent color for the counter badge and subtle border highlights */
  accentColor?: string;
  /** Shows subtle placeholder backs for upcoming cards (true) or renders their content in the stack */
  previewAsBack?: boolean;
  testId?: string;
}

const SWIPE_THRESHOLD_PX = 36;
const TAP_DRAG_LIMIT_PX = 8;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

/**
 * 3D tilted, stackable quiz card deck inspired by 3DCard:
 * supports pointer + deviceorientation 3D tilt, white overlay gloss, subtle holographic sheen,
 * peeking stacked cards when multiple cards exist, and a `(X of Y)` counter badge.
 */
export function QuizCardStack({
  cards,
  activeIndex,
  onIndexChange,
  allowBrowse = false,
  accentColor = '#FACC15',
  previewAsBack = true,
  testId = 'wrapped-quiz-stack',
}: QuizCardStackProps) {
  const safeTotal = cards.length;
  const safeIndex = safeTotal > 0 ? clamp(activeIndex, 0, safeTotal - 1) : 0;

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [dragDeltaX, setDragDeltaX] = useState(0);

  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const permissionRequested = useRef(false);

  // Subtle device orientation tilt (matching 3DCard)
  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null && event.beta === null) return;
      const gamma = event.gamma ?? 0;
      const beta = event.beta ?? 45;
      const ry = clamp(gamma * 0.4, -12, 12);
      const rx = clamp(-(beta - 45) * 0.34, -10, 10);
      setTilt({ rx, ry });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  const requestGyroPermissionIfNeeded = () => {
    if (permissionRequested.current || typeof DeviceOrientationEvent === 'undefined') return;
    const devOrient = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof devOrient.requestPermission === 'function') {
      permissionRequested.current = true;
      void devOrient.requestPermission().catch(() => undefined);
    }
  };

  const stepBy = (delta: number) => {
    if (!allowBrowse || !onIndexChange || safeTotal <= 1) return;
    const next = (safeIndex + delta + safeTotal) % safeTotal;
    onIndexChange(next);
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    requestGyroPermissionIfNeeded();
    if (!allowBrowse || safeTotal <= 1) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('button, a, input, [role="button"]')) return;

    dragStart.current = { x: event.clientX, y: event.clientY };
    dragging.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && !dragging.current) {
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      setTilt({ rx: clamp(-py * 16, -10, 10), ry: clamp(px * 20, -12, 12) });
    }

    if (!allowBrowse || !dragging.current || !dragStart.current) return;
    const dx = event.clientX - dragStart.current.x;
    if (Math.abs(dx) > TAP_DRAG_LIMIT_PX) {
      setDragDeltaX(clamp(dx * 0.38, -42, 42));
    }
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !dragStart.current) return;
    const dx = event.clientX - dragStart.current.x;
    dragging.current = false;
    dragStart.current = null;
    setDragDeltaX(0);

    if (allowBrowse && Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      stepBy(dx < 0 ? 1 : -1);
    }
  };

  const handlePointerLeave = () => {
    if (!dragging.current) {
      setTilt({ rx: 0, ry: 0 });
    }
  };

  if (safeTotal === 0) return null;

  const isStackable = safeTotal > 1;
  const maxBehind = allowBrowse
    ? Math.min(2, safeTotal - 1)
    : Math.min(2, safeTotal - 1 - safeIndex);

  const behindOffsets = Array.from({ length: maxBehind }, (_, idx) => maxBehind - idx);
  const activeCard = cards[safeIndex];
  const holoX = clamp(50 + tilt.ry * 2.5 + dragDeltaX * 0.4, 8, 92);
  const holoY = clamp(50 - tilt.rx * 2.5, 8, 92);

  const cardTiltStyle: CSSProperties = {
    transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(${dragDeltaX.toFixed(1)}px, 0, 0) rotate(${(dragDeltaX * 0.12).toFixed(2)}deg)`,
    transition: dragDeltaX !== 0 ? 'none' : 'transform 200ms ease-out',
  };

  return (
    <div
      className="mx-auto flex w-full max-w-[310px] flex-col items-center"
      data-testid={testId}
      data-interactive
    >
      <div className="relative w-full aspect-[874/1245] [perspective:1200px]">
        {/* Peeking cards behind the active card to show stack depth */}
        {isStackable &&
          behindOffsets.map((depth) => {
            const cardIdx = (safeIndex + depth) % safeTotal;
            const behindCard = cards[cardIdx];
            const shiftX = -depth * 11;
            const shiftY = depth * 4;
            const rot = -depth * 3.2;
            const scale = 1 - depth * 0.035;

            return (
              <div
                key={`stack-${behindCard.key}`}
                aria-hidden="true"
                data-testid={`${testId}-behind-${depth}`}
                className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl border border-white/15 shadow-xl transition-all duration-300"
                style={{
                  zIndex: 10 - depth,
                  opacity: depth === 1 ? 0.85 : 0.62,
                  background: behindCard.background ?? '#1F1F26',
                  transform: `translate3d(${shiftX}px, ${shiftY}px, 0) rotate(${rot}deg) scale(${scale})`,
                }}
              >
                {behindCard.backgroundSrc && (
                  <img
                    src={behindCard.backgroundSrc}
                    alt=""
                    draggable={false}
                    className="h-full w-full select-none object-cover opacity-50"
                  />
                )}
                {!previewAsBack && (
                  <div className="flex h-full w-full flex-col p-5 opacity-45">
                    {behindCard.content}
                  </div>
                )}
              </div>
            );
          })}

        {/* Active interactive front 3D card */}
        <div
          data-testid={`${testId}-active-tilt`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerLeave}
          className="relative z-20 h-full w-full [transform-style:preserve-3d]"
          style={cardTiltStyle}
        >
          <div
            data-testid={`${testId}-active-card`}
            className={`relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/25 p-5 text-white shadow-2xl [isolation:isolate] ${
              allowBrowse && isStackable ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
            style={{
              background:
                activeCard.background ??
                'linear-gradient(160deg, rgba(30, 30, 38, 0.96) 0%, rgba(18, 18, 22, 0.98) 100%)',
            }}
          >
            {/* Optional user-designed SVG/image background slot */}
            {activeCard.backgroundSrc && (
              <img
                src={activeCard.backgroundSrc}
                alt=""
                aria-hidden="true"
                draggable={false}
                data-testid={`${testId}-card-bg`}
                className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
              />
            )}

            {/* Subtle holographic projection (screen blend, clear of top-left gloss) */}
            <div
              aria-hidden="true"
              data-testid="wrapped-quiz-card-holo"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage: `radial-gradient(circle at ${100 - holoX}% ${100 - holoY}%, rgba(168, 85, 247, 0.35) 0%, rgba(56, 189, 248, 0.25) 32%, rgba(250, 204, 21, 0.16) 56%, rgba(255, 255, 255, 0) 78%)`,
                mixBlendMode: 'screen',
              }}
            />

            {/* Clean white-gradient gloss sheen (overlay blend) */}
            <div
              aria-hidden="true"
              data-testid="wrapped-quiz-card-gloss"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(135deg, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0.16) 26%, rgba(255, 255, 255, 0) 52%)',
                backgroundPosition: `${holoX}% ${holoY}%`,
                backgroundSize: '140% 140%',
                mixBlendMode: 'overlay',
              }}
            />

            {/* Stack counter badge (e.g. "1 of 3") */}
            {isStackable && (
              <div className="relative z-10 mb-2 flex items-center justify-end">
                <span
                  data-testid={`${testId}-counter`}
                  className="rounded-full border border-white/20 bg-black/35 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white/90 tabular-nums"
                  style={{ borderColor: `${accentColor}55` }}
                >
                  {safeIndex + 1} of {safeTotal}
                </span>
              </div>
            )}

            {/* Active card body */}
            <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-between">
              {activeCard.content}
            </div>
          </div>
        </div>
      </div>

      {/* Browse arrows + dot indicators (matching stacked card deck navigation) */}
      {allowBrowse && isStackable && (
        <div className="mt-4 flex items-center justify-center gap-4">
          <button
            type="button"
            aria-label="Previous answer card"
            data-testid={`${testId}-prev`}
            onClick={() => stepBy(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-1.5" aria-hidden="true">
            {cards.map((card, i) => (
              <span
                key={card.key}
                className="h-1.5 rounded-full transition-all duration-200"
                style={{
                  width: i === safeIndex ? 18 : 6,
                  backgroundColor: i === safeIndex ? accentColor : 'rgba(255,255,255,0.3)',
                }}
              />
            ))}
          </div>

          <button
            type="button"
            aria-label="Next answer card"
            data-testid={`${testId}-next`}
            onClick={() => stepBy(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}
