import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import type {
  RecapTasteOppositeMetadata,
  RecapTasteTwinMetadata,
  RecapTopMealItem,
} from '../../../api/Services/TasteProfileServices';
import TasteTwinBg from '../../../assets/recap/SVG/TasteTwin.svg';
import TasteOppositeBg from '../../../assets/recap/SVG/TasteOpposite.svg';
import { getPersonalityTheme } from '../recapUtils';
import { getFirstAndLastName } from '../wrapped/wrappedData';

export interface FlipCardFaceContext {
  holoX: number;
  holoY: number;
  flipped: boolean;
}

export interface FlipCard3DProps {
  /** Content rendered on the front face (0deg). */
  front: ReactNode | ((ctx: FlipCardFaceContext) => ReactNode);
  /** Content rendered on the back face (180deg). Omit for a non-flippable 3D tilt card. */
  back?: ReactNode | ((ctx: FlipCardFaceContext) => ReactNode);
  /** Locks the card after flipping from front to back once. */
  flipOnce?: boolean;
  initialFlipped?: boolean;
  /** Disables tilting and flipping (e.g. while covered by scratch foil). */
  locked?: boolean;
  /** Allows horizontal swipe gestures to flip (default: true). */
  allowSwipeFlip?: boolean;
  /** Renders subtle holographic + white-overlay gloss sheen over each card face (default: true). */
  sheen?: boolean;
  maxWidthClass?: string;
  aspectClass?: string;
  faceClassName?: string;
  faceStyle?: CSSProperties;
  testId?: string;
  tiltTestId?: string;
  ariaLabel?: string;
  onFlip?: (flipped: boolean) => void;
}

const SWIPE_THRESHOLD_PX = 36;
const TAP_DRAG_LIMIT_PX = 8;

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function CardSheen({ holoX, holoY }: { holoX: number; holoY: number }) {
  return (
    <>
      {/* Subtle holographic projection anchored away from the top-left gloss */}
      <div
        aria-hidden="true"
        data-testid="wrapped-card-holo"
        className="pointer-events-none absolute inset-0 z-20 opacity-25 [backface-visibility:hidden]"
        style={{
          backgroundImage: `
            radial-gradient(
              circle at ${100 - holoX}% ${100 - holoY}%,
              rgba(168, 85, 247, 0.35) 0%,
              rgba(56, 189, 248, 0.25) 32%,
              rgba(250, 204, 21, 0.16) 56%,
              rgba(255, 255, 255, 0) 78%
            )
          `,
          mixBlendMode: 'screen',
        }}
      />

      {/* Clean white-gradient gloss sheen with overlay blend mode */}
      <div
        aria-hidden="true"
        data-testid="wrapped-card-gloss"
        className="pointer-events-none absolute inset-0 z-20 [backface-visibility:hidden]"
        style={{
          backgroundImage: `
            linear-gradient(
              135deg,
              rgba(255, 255, 255, 0.42) 0%,
              rgba(255, 255, 255, 0.18) 26%,
              rgba(255, 255, 255, 0) 52%
            )
          `,
          backgroundPosition: `${holoX}% ${holoY}%`,
          backgroundSize: '140% 140%',
          mixBlendMode: 'overlay',
        }}
      />
    </>
  );
}

/**
 * General 3D card with pointer & deviceorientation tilt, optional holographic + gloss sheen,
 * generic `front` / `back` faces, and optional `flipOnce` lock.
 */
export function FlipCard3D({
  front,
  back,
  flipOnce = false,
  initialFlipped = false,
  locked = false,
  allowSwipeFlip = true,
  sheen = true,
  maxWidthClass = 'max-w-[300px]',
  aspectClass = 'aspect-[874/1245]',
  faceClassName = '',
  faceStyle,
  testId = 'wrapped-3d-card',
  tiltTestId = 'wrapped-3d-card-tilt',
  ariaLabel,
  onFlip,
}: FlipCard3DProps) {
  const hasBack = back !== undefined && back !== null;

  // Cumulative 180-deg steps so swiping left rotates -180deg and swiping right rotates +180deg
  const [flipAngle, setFlipAngle] = useState<number>(initialFlipped && hasBack ? 180 : 0);
  const flipped = Math.abs(Math.round(flipAngle / 180)) % 2 === 1;
  const canFlip = !locked && hasBack && !(flipOnce && flipped);

  // Subtle 3D tilt from device gyroscope or pointer position
  const [tilt, setTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [dragDeltaX, setDragDeltaX] = useState<number>(0);

  const dragStart = useRef<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const suppressClick = useRef(false);
  const permissionRequested = useRef(false);

  const rotateBy = useCallback(
    (deltaDeg: number) => {
      if (!canFlip) return;
      const nextAngle = flipAngle + deltaDeg;
      setFlipAngle(nextAngle);
      const nextFlipped = Math.abs(Math.round(nextAngle / 180)) % 2 === 1;
      onFlip?.(nextFlipped);
    },
    [canFlip, flipAngle, onFlip],
  );

  // Device orientation tilt (rotates slightly in the direction the device rotates)
  useEffect(() => {
    if (locked || typeof window === 'undefined') return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (event.gamma === null && event.beta === null) return;
      const gamma = event.gamma ?? 0;
      const beta = event.beta ?? 45;
      const ry = clamp(gamma * 0.45, -14, 14);
      const rx = clamp(-(beta - 45) * 0.38, -12, 12);
      setTilt({ rx, ry });
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [locked]);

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

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (locked) return;
    requestGyroPermissionIfNeeded();
    dragStart.current = { x: event.clientX, y: event.clientY };
    dragging.current = true;
    suppressClick.current = false;
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (locked) return;

    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && !dragging.current) {
      const px = (event.clientX - rect.left) / rect.width - 0.5;
      const py = (event.clientY - rect.top) / rect.height - 0.5;
      setTilt({ rx: clamp(-py * 18, -11, 11), ry: clamp(px * 22, -13, 13) });
    }

    if (!dragging.current || !dragStart.current) return;
    const dx = event.clientX - dragStart.current.x;
    if (Math.abs(dx) > TAP_DRAG_LIMIT_PX) {
      suppressClick.current = true;
    }
    if (canFlip && allowSwipeFlip) {
      setDragDeltaX(clamp(dx * 0.35, -36, 36));
    }
  };

  const handlePointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !dragStart.current) return;
    const dx = event.clientX - dragStart.current.x;
    dragging.current = false;
    dragStart.current = null;
    setDragDeltaX(0);

    if (canFlip && allowSwipeFlip && Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      rotateBy(dx > 0 ? 180 : -180);
    }
  };

  const handlePointerLeave = () => {
    if (!dragging.current) {
      setTilt({ rx: 0, ry: 0 });
    }
  };

  const handleClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    if (!canFlip) return;
    rotateBy(flipped ? -180 : 180);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!canFlip) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      rotateBy(flipped ? -180 : 180);
    }
  };

  const holoX = clamp(50 + tilt.ry * 2.6 + dragDeltaX * 0.6, 8, 92);
  const holoY = clamp(50 - tilt.rx * 2.6, 8, 92);

  const tiltStyle: CSSProperties = {
    transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
    transition: dragDeltaX !== 0 ? 'none' : 'transform 180ms ease-out',
  };

  const flipStyle: CSSProperties = {
    transform: `rotateY(${flipAngle + dragDeltaX}deg)`,
    transition: dragDeltaX !== 0 ? 'none' : 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
  };

  const frontContent =
    typeof front === 'function' ? front({ holoX, holoY, flipped }) : front;
  const backContent =
    typeof back === 'function' ? back({ holoX: 100 - holoX, holoY, flipped }) : back;

  const baseFaceClass = `absolute inset-0 overflow-hidden rounded-2xl border border-white/20 text-center text-white shadow-2xl [backface-visibility:hidden] [isolation:isolate] ${faceClassName}`;

  return (
    <div
      className={`w-full ${maxWidthClass} [perspective:1200px]`}
      data-interactive={!locked ? '' : undefined}
    >
      <div
        data-testid={tiltTestId}
        className="w-full [transform-style:preserve-3d]"
        style={tiltStyle}
      >
        <div
          role={canFlip ? 'button' : undefined}
          tabIndex={canFlip ? 0 : undefined}
          aria-pressed={canFlip ? flipped : undefined}
          aria-hidden={locked || undefined}
          aria-label={canFlip ? ariaLabel : undefined}
          data-testid={testId}
          data-revealed={locked ? 'false' : 'true'}
          data-flipped={flipped ? 'true' : 'false'}
          data-flip-angle={flipAngle}
          data-flip-locked={flipOnce && flipped ? 'true' : 'false'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerLeave}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={`
            relative w-full ${aspectClass} touch-none select-none
            [transform-style:preserve-3d]
            ${canFlip ? 'cursor-pointer' : ''}
          `}
          style={flipStyle}
        >
          <div
            aria-hidden={locked || flipped}
            className={`${baseFaceClass} [transform:rotateY(0deg)]`}
            style={faceStyle}
          >
            {frontContent}
            {sheen && <CardSheen holoX={holoX} holoY={holoY} />}
          </div>

          {hasBack && (
            <div
              aria-hidden={locked || !flipped}
              className={`${baseFaceClass} [transform:rotateY(180deg)]`}
              style={faceStyle}
            >
              {backContent}
              {sheen && <CardSheen holoX={100 - holoX} holoY={holoY} />}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export interface ITasteCardProps {
  TasteTwin?: Partial<RecapTasteTwinMetadata> | null;
  TasteOpposite?: Partial<RecapTasteOppositeMetadata> | null;
  twinTitle?: string | null;
  twinSimilarity?: number | null;
  twinDescription?: string | null;
  oppositeSimilarity?: number | null;
  oppositeDescription?: string | null;
  userName?: string | null;
  userTopMeal?: RecapTopMealItem | null;
  initialFlipped?: boolean;
  /** True while still covered by the scratch foil so clicks/swipes don't flip prematurely. */
  locked?: boolean;
  onFlip?: (flipped: boolean) => void;
}

interface TasteFaceContentProps {
  bgSrc: string;
  bgTestId: string;
  topTag: string;
  name: string;
  nameTestId: string;
  description: string;
  similarity: number | null;
  similarityTestId?: string;
  roleLabel: string;
}

function TasteFaceContent({
  bgSrc,
  bgTestId,
  topTag,
  name,
  nameTestId,
  description,
  similarity,
  similarityTestId,
  roleLabel,
}: TasteFaceContentProps) {
  const { first: firstName, last: lastName } = getFirstAndLastName(name);

  return (
    <>
      <img
        src={bgSrc}
        alt=""
        aria-hidden="true"
        draggable={false}
        data-testid={bgTestId}
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover"
      />

      {/* Top match tag above the circular emblem */}
      <p className="pointer-events-none absolute inset-x-5 top-[4.8%] z-10 truncate text-[11px] font-bold uppercase tracking-[0.14em] text-white/65 sm:text-xs">
        {topTag}
      </p>

      {/* Name (first & last on separate single lines) + description below the circular emblem */}
      <div className="pointer-events-none absolute inset-x-5 bottom-[13%] top-[56.5%] z-10 flex flex-col items-center justify-center">
        <h2
          data-testid={nameTestId}
          className="w-full text-2xl font-black uppercase leading-[0.95] tracking-tight text-white sm:text-3xl"
        >
          <span className="block max-w-full truncate">{firstName}</span>
          {lastName ? (
            <>
              {' '}
              <span className="block max-w-full truncate">{lastName}</span>
            </>
          ) : null}
        </h2>
        <p className="mt-2 line-clamp-3 max-w-[92%] text-[11px] font-semibold uppercase leading-snug tracking-wide text-white/70 sm:text-xs">
          {description}
        </p>
      </div>

      {/* Bottom ribbon label */}
      <div className="pointer-events-none absolute inset-x-3 bottom-0 z-10 flex h-[7.8%] items-center justify-center">
        <p className="truncate text-[10px] font-black uppercase tracking-[0.08em] text-[#282828] sm:text-[11px]">
          {similarity !== null && (
            <>
              <span data-testid={similarityTestId} aria-label={`${Math.round(similarity)}%`}>
                {Math.round(similarity)}% OVERLAP
              </span>
              <span aria-hidden="true"> • </span>
            </>
          )}
          <span>{roleLabel}</span>
        </p>
      </div>
    </>
  );
}

/** Taste Twin / Taste Opposite 3D flippable card built on top of `FlipCard3D`. */
export default function TasteTwinCard({
  TasteTwin,
  TasteOpposite,
  twinTitle,
  twinSimilarity = null,
  twinDescription = null,
  oppositeSimilarity = null,
  oppositeDescription = null,
  initialFlipped = false,
  locked = false,
  onFlip,
}: ITasteCardProps) {
  const hasTwin = Boolean(TasteTwin?.name || twinTitle);
  const hasOpposite = Boolean(TasteOpposite?.name);

  const twinName = TasteTwin?.name ?? twinTitle ?? 'Taste Twin';
  const twinPersonality = TasteTwin?.personalityType
    ? getPersonalityTheme(TasteTwin.personalityType).label
    : null;
  const twinTopTag = TasteTwin?.sharedTopMeal
    ? `Both love ${TasteTwin.sharedTopMeal}`
    : TasteTwin?.sharedFavoriteProtein
      ? `Team ${TasteTwin.sharedFavoriteProtein}`
      : (twinPersonality ?? 'Taste Twin');

  const oppositeName = TasteOpposite?.name ?? 'Taste Opposite';
  const oppositePersonality = TasteOpposite?.personalityType
    ? getPersonalityTheme(TasteOpposite.personalityType).label
    : null;
  const oppositeTopTag = TasteOpposite?.peerTopMeal
    ? `Loves ${TasteOpposite.peerTopMeal}`
    : TasteOpposite?.peerFavoriteProtein
      ? `Team ${TasteOpposite.peerFavoriteProtein}`
      : (oppositePersonality ?? 'Taste Opposite');

  return (
    <FlipCard3D
      testId="wrapped-taste-card"
      tiltTestId="wrapped-taste-card-tilt"
      initialFlipped={initialFlipped && hasOpposite}
      locked={locked}
      onFlip={onFlip}
      ariaLabel={
        hasTwin && hasOpposite
          ? `Taste twin: ${twinName}. Taste opposite: ${oppositeName}. Tap or swipe to flip.`
          : undefined
      }
      front={
        <TasteFaceContent
          bgSrc={TasteTwinBg}
          bgTestId="wrapped-twin-card-bg"
          topTag={twinTopTag}
          name={twinName}
          nameTestId="wrapped-twin-name"
          description={
            twinDescription || 'Matched across your top meals, protein picks and lunch habits.'
          }
          similarity={twinSimilarity}
          similarityTestId="wrapped-twin-similarity"
          roleLabel="TASTE TWIN"
        />
      }
      back={
        hasOpposite ? (
          <TasteFaceContent
            bgSrc={TasteOppositeBg}
            bgTestId="wrapped-opposite-card-bg"
            topTag={oppositeTopTag}
            name={oppositeName}
            nameTestId="wrapped-opposite-name"
            description={oppositeDescription || 'You two will never fight over the last plate.'}
            similarity={oppositeSimilarity}
            roleLabel="TASTE OPPOSITE"
          />
        ) : undefined
      }
    />
  );
}
