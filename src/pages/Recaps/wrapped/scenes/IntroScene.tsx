import { INTRO_PALETTE } from '../palettes';
import { Plate } from '../Plate';
import { Kicker, Rise, SceneShell } from '../primitives';
import type { WrappedSummary } from '../wrappedData';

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
