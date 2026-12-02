import { INTRO_PALETTE, BRAND } from '../palettes';
import { Kicker, Rise, SceneShell } from '../primitives';
import type { WrappedSummary } from '../wrappedData';

export function Plate({ size = 200 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <radialGradient id="wr-plate-rim" cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9E2CF" />
        </radialGradient>
      </defs>
      <ellipse cx="100" cy="186" rx="70" ry="9" fill="rgba(0,0,0,0.28)" />
      <circle cx="100" cy="100" r="88" fill="url(#wr-plate-rim)" />
      <circle cx="100" cy="100" r="66" fill="#F4EEDD" stroke="#E2D8BE" strokeWidth="2" />
      {/* jollof mound */}
      <circle cx="86" cy="96" r="30" fill="#E4572E" />
      <circle cx="74" cy="86" r="6" fill="#F08A4B" />
      <circle cx="96" cy="80" r="5" fill="#F08A4B" />
      <circle cx="92" cy="108" r="6" fill="#C2410C" />
      {/* plantain slices */}
      <ellipse
        cx="128"
        cy="84"
        rx="14"
        ry="9"
        fill={BRAND.plantain}
        transform="rotate(-25 128 84)"
      />
      <ellipse cx="132" cy="106" rx="14" ry="9" fill="#F5B024" transform="rotate(15 132 106)" />
      {/* greens */}
      <path d="M104 128 q14 -14 30 -4 q-12 14 -30 4z" fill={BRAND.leaf} />
      <path d="M78 130 q10 -10 22 -2 q-9 10 -22 2z" fill="#16A34A" />
    </svg>
  );
}

export function IntroScene({ summary }: { summary: WrappedSummary }) {
  const palette = INTRO_PALETTE;
  const yearText = `${summary.year} `.repeat(8);

  return (
    <SceneShell palette={palette} testId="wrapped-scene-intro">
      {/* Giant year marquee behind everything */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-0 flex -rotate-12 scale-125 flex-col justify-center gap-2 opacity-[0.13]"
      >
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="whitespace-nowrap">
            <div
              className={`wr-display wr-outline inline-block text-[22vh] ${row % 2 === 0 ? 'wr-marquee-left' : 'wr-marquee-right'}`}
              style={{ WebkitTextStroke: `2px ${palette.accent}` }}
            >
              {yearText}
              {yearText}
            </div>
          </div>
        ))}
      </div>

      <Kicker color={palette.accent}>Edziban Wrapped</Kicker>

      <div className="relative mb-4 mt-12">
        <div className="absolute -top-12 left-1/2 flex -translate-x-1/2 gap-4" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="wr-steam block h-10 w-2 rounded-full"
              style={{ background: 'rgba(255,255,255,0.55)', animationDelay: `${1.1 + i * 0.45}s` }}
            />
          ))}
        </div>
        <div className="wr-drop" style={{ animationDelay: '250ms' }}>
          <div className="wr-float">
            <Plate size={190} />
          </div>
        </div>
      </div>

      <Rise delay={900} as="h1" className="wr-display text-[13vw] sm:text-6xl">
        Your {summary.year}
        <br />
        <span style={{ color: palette.accent }}>on a plate.</span>
      </Rise>

      <Rise
        delay={1300}
        as="p"
        className="mt-4 max-w-xs text-sm font-medium"
        style={{ color: palette.muted }}
      >
        {summary.firstName ? `${summary.firstName}, we` : 'We'} counted every scoop, every spoon,
        every "one more please". Let's talk about it.
      </Rise>

      <p
        className="wr-blink absolute bottom-10 left-0 right-0 text-xs font-bold uppercase tracking-[0.3em]"
        style={{ color: palette.accent }}
      >
        Tap to dig in →
      </p>
    </SceneShell>
  );
}
