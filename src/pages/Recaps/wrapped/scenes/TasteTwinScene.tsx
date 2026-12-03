import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { getCategoryPalette } from '../palettes';
import { Confetti, CountUp, Initials, Kicker, Rise, SceneShell } from '../primitives';
import { buzz } from '../hooks';
import { getFirstName, readTwin, toNumber } from '../wrappedData';
import type { SceneProps } from './types';
import { MealPhoto } from '../MealPhoto';

const CARD_W = 280;
const CARD_H = 150;
const BRUSH = 24;
const CLEAR_THRESHOLD = 0.42;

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
    for (let i = 0; i < 90; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? accent : 'rgba(255,255,255,0.8)';
      ctx.globalAlpha = 0.35;
      ctx.fillRect((i * 97) % CARD_W, (i * 53) % CARD_H, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#2E1065';
    ctx.font = '900 22px Poppins, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SCRATCH HERE', CARD_W / 2, CARD_H / 2 - 8);
    ctx.font = '600 12px Poppins, sans-serif';
    ctx.fillText('use your finger ✨', CARD_W / 2, CARD_H / 2 + 18);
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
      if (sampled > 0 && clear / sampled > CLEAR_THRESHOLD) {
        done.current = true;
        onCleared();
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="wrapped-scratch-foil"
      className="absolute inset-0 h-full w-full cursor-grab touch-none rounded-2xl"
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

function SimilarityRing({ value, color, track }: { value: number; color: string; track: string }) {
  const r = 52;
  const full = 2 * Math.PI * r;
  const target = full * (1 - Math.max(0, Math.min(100, value)) / 100);
  return (
    <div className="relative h-36 w-36">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke={track} strokeWidth="10" />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={full}
          className="wr-ring"
          style={{
            ['--wr-ring-full' as string]: `${full}`,
            ['--wr-ring-target' as string]: `${target}`,
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <CountUp
          value={value}
          suffix="%"
          delay={300}
          duration={1800}
          className="wr-display text-4xl"
          testId="wrapped-twin-similarity"
        />
        <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">match</span>
      </div>
    </div>
  );
}

export function TasteTwinScene({ slide, onUnlock }: SceneProps) {
  const palette = getCategoryPalette('TASTE_TWIN');
  const twin = readTwin(slide);
  const name = twin?.name ?? null;
  const similarity = toNumber(slide.value);
  const [revealed, setRevealed] = useState(!name);

  const reveal = useCallback(() => {
    setRevealed(true);
    buzz([40, 60, 40]);
    onUnlock();
  }, [onUnlock]);

  return (
    <SceneShell
      palette={palette}
      testId="wrapped-scene-taste-twin"
      background={`radial-gradient(circle at 50% 30%, #6D28D9 0%, ${palette.bg} 65%)`}
    >
      {revealed && name && (
        <Confetti colors={[palette.accent, '#FFFFFF', '#FFC93C', '#7C3AED']} count={50} />
      )}

      <Kicker color={palette.accent}>Somebody here eats exactly like you</Kicker>

      {!revealed ? (
        <>
          <Rise delay={100} as="h2" className="wr-display text-[10vw] sm:text-5xl">
            Meet your
            <br />
            taste twin.
          </Rise>
          <div
            className="wr-pop relative mt-8 overflow-hidden rounded-2xl shadow-2xl"
            style={{
              width: CARD_W,
              height: CARD_H,
              background: '#FAF5FF',
              animationDelay: '400ms',
            }}
            data-interactive
          >
            <div className="flex h-full w-full flex-col items-center justify-center px-4 text-[#2E1065]">
              <span className="wr-display break-words text-3xl">{name}</span>
            </div>
            <ScratchFoil onCleared={reveal} accent={palette.accent} />
          </div>
          <button
            type="button"
            data-interactive
            data-testid="wrapped-twin-reveal"
            onClick={reveal}
            className="mt-5 rounded-full border-2 px-5 py-2 text-xs font-bold uppercase tracking-widest"
            style={{ borderColor: palette.accent, color: palette.accent }}
          >
            I can't wait — just tell me
          </button>
        </>
      ) : (
        <>
          <div
            className="wr-pop relative z-10 mt-2 flex items-center"
            style={{ animationDelay: '100ms' }}
          >
            <Initials name={name} bg={palette.accent} fg={palette.bg} size={96} />
            {twin?.sharedTopMeal && (
              <div className="-ml-5 rounded-full" style={{ boxShadow: `0 0 0 4px ${palette.bg}` }}>
                <MealPhoto
                  meal={{ name: twin.sharedTopMeal }}
                  size={96}
                  shadow={false}
                  testId="wrapped-twin-meal-photo"
                />
              </div>
            )}
          </div>
          <h2
            className="wr-slam wr-display relative z-10 mt-4 max-w-sm break-words text-[11vw] sm:text-5xl"
            style={{ animationDelay: '250ms' }}
            data-testid="wrapped-twin-name"
          >
            {name ?? slide.title}
          </h2>
          {similarity !== null && similarity <= 100 && (
            <div className="wr-rise relative z-10 mt-4" style={{ animationDelay: '500ms' }}>
              <SimilarityRing
                value={similarity}
                color={palette.accent}
                track="rgba(255,255,255,0.12)"
              />
            </div>
          )}
          <Rise delay={900} className="relative z-10 mt-4 flex flex-wrap justify-center gap-2">
            {twin?.sharedTopMeal && (
              <span
                className="rounded-full px-3 py-1.5 text-xs font-bold"
                style={{ background: 'rgba(255,255,255,0.14)' }}
              >
                🍛 Both obsessed with {twin.sharedTopMeal}
              </span>
            )}
            {twin?.sharedFavoriteProtein && (
              <span
                className="rounded-full px-3 py-1.5 text-xs font-bold"
                style={{ background: 'rgba(255,255,255,0.14)' }}
              >
                🍗 Team {twin.sharedFavoriteProtein}
              </span>
            )}
          </Rise>
          {name && (
            <Rise
              delay={1300}
              as="p"
              className="relative z-10 mt-5 max-w-xs text-sm font-bold"
              style={{ color: palette.accent }}
            >
              Go find {getFirstName(name)}. Lunch together is basically destiny.
            </Rise>
          )}
        </>
      )}
    </SceneShell>
  );
}
