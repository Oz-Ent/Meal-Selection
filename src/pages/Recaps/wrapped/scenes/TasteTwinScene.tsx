import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import TasteTwinCard from '../../components/3DCard';
import { getCategoryPalette } from '../palettes';
import { Confetti, Kicker, Rise, SceneBody, SceneShell } from '../primitives';
import { buzz } from '../hooks';
import { readOpposite, readTwin, toNumber } from '../wrappedData';
import type { SceneProps } from './types';

const CARD_W = 280;
const CARD_H = 399;
const BRUSH = 34;
const CLEAR_THRESHOLD = 0.5;

/** Foil the viewer scratches off with a finger. Falls back to a button where canvas isn't available. */
function ScratchFoil({ onCleared, accent }: { onCleared: () => void; accent: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const strokes = useRef(0);
  const done = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = CARD_W * ratio;
    canvas.height = CARD_H * ratio;
    ctx.scale(ratio, ratio);

    const foil = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
    foil.addColorStop(0, '#C9C3D9');
    foil.addColorStop(0.35, '#F5F3FF');
    foil.addColorStop(0.6, '#A9A1C2');
    foil.addColorStop(1, '#E9E5F5');
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, CARD_W, CARD_H);

    // sparkle speckles
    for (let i = 0; i < 120; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? accent : 'rgba(255,255,255,0.8)';
      ctx.globalAlpha = 0.35;
      ctx.fillRect((i * 97) % CARD_W, (i * 53) % CARD_H, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2E1065';
    ctx.font = '900 22px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH HERE', CARD_W / 2, CARD_H / 2 - 10);
  }, [accent]);

  const scratch = (event: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx || done.current) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CARD_W;
    const y = ((event.clientY - rect.top) / rect.height) * CARD_H;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, BRUSH, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';

    strokes.current += 1;
    if (strokes.current % 6 === 0) {
      buzz(6);
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      let clear = 0;
      let sampled = 0;
      for (let i = 3; i < data.length; i += 4 * 24) {
        sampled += 1;
        if (data[i] === 0) clear += 1;
      }
      if (sampled > 0 && clear / sampled >= CLEAR_THRESHOLD) {
        done.current = true;
        onCleared();
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="wrapped-scratch-foil"
      className="absolute inset-0 z-20 h-full w-full cursor-grab touch-none rounded-2xl"
      onPointerDown={(e) => {
        drawing.current = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        scratch(e);
      }}
      onPointerMove={(e) => {
        if (drawing.current) scratch(e);
      }}
      onPointerUp={() => {
        drawing.current = false;
      }}
      onPointerCancel={() => {
        drawing.current = false;
      }}
    />
  );
}

export function TasteTwinScene({ slide, summary, onUnlock }: SceneProps) {
  const twin = slide.category === 'TASTE_TWIN' ? readTwin(slide) ?? summary.twin : summary.twin;
  const opposite =
    slide.category === 'TASTE_OPPOSITE'
      ? readOpposite(slide) ?? summary.opposite
      : summary.opposite;

  const twinName = twin?.name ?? (slide.category === 'TASTE_TWIN' ? null : summary.twinName);
  const twinSimilarity =
    slide.category === 'TASTE_TWIN' ? toNumber(slide.value) : summary.twinSimilarity;
  const twinDescription =
    slide.category === 'TASTE_TWIN' ? slide.description : summary.twinDescription;
  const oppositeSimilarity =
    slide.category === 'TASTE_OPPOSITE' ? toNumber(slide.value) : summary.oppositeSimilarity;
  const oppositeDescription =
    slide.category === 'TASTE_OPPOSITE' ? slide.description : summary.oppositeDescription;

  const hasTwin = Boolean(twinName);
  const [revealed, setRevealed] = useState(!hasTwin);
  const [flipped, setFlipped] = useState(!hasTwin && Boolean(opposite?.name));

  const palette = getCategoryPalette(flipped ? 'TASTE_OPPOSITE' : 'TASTE_TWIN');

  const reveal = useCallback(() => {
    setRevealed(true);
    buzz([40, 60, 40]);
    onUnlock();
  }, [onUnlock]);

  return (
    <SceneShell palette={palette} testId="wrapped-scene-taste-twin">
      {revealed && hasTwin && (
        <Confetti colors={[palette.accent, '#FFFFFF', '#FFC93C', '#7C3AED']} count={50} />
      )}

      <SceneBody>
        <Kicker color="#FFFFFF">
          {flipped ? 'And on the other side of the menu' : 'Somebody here eats exactly like you'}
        </Kicker>

        {!revealed && (
          <Rise delay={100} as="h2" className="wr-display mb-4 text-[8.5vw] text-white sm:text-4xl">
            Who could that be
          </Rise>
        )}

        {/* The actual TasteTwinCard sits under the scratch foil so scratching reveals it directly */}
        <div
          className="wr-pop relative z-10 w-full max-w-[300px]"
          style={{ animationDelay: '200ms' }}
          data-interactive
        >
          <TasteTwinCard
            TasteTwin={twin}
            TasteOpposite={opposite}
            twinTitle={slide.category === 'TASTE_TWIN' ? slide.title : null}
            twinSimilarity={twinSimilarity}
            twinDescription={twinDescription}
            oppositeSimilarity={oppositeSimilarity}
            oppositeDescription={oppositeDescription}
            userName={summary.firstName}
            userTopMeal={summary.topMeals[0] ?? null}
            initialFlipped={!hasTwin && Boolean(opposite?.name)}
            locked={!revealed}
            onFlip={(next) => {
              setFlipped(next);
              buzz(12);
            }}
          />

          {!revealed && <ScratchFoil onCleared={reveal} accent={palette.accent} />}
        </div>

        {!revealed ? (
          <button
            type="button"
            data-interactive
            data-testid="wrapped-twin-reveal"
            onClick={reveal}
            className="mt-4 rounded-full px-5 py-2 text-xs font-bold uppercase tracking-widest text-white"
          >
            I can't wait — just tell me
          </button>
        ) : (
          Boolean(opposite?.name) && (
            <Rise
              delay={700}
              as="p"
              className="relative z-10 mt-4 max-w-xs text-xs font-bold uppercase tracking-widest text-white sm:text-sm"
            >
              Swipe the card
            </Rise>
          )
        )}
      </SceneBody>
    </SceneShell>
  );
}
