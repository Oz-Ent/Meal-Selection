import { YearPhysicsDigits } from '../../components/YearPhysicsDigits';
import { INTRO_PALETTE } from '../palettes';
import { Rise, SceneBody, SceneShell } from '../primitives';
import type { WrappedSummary } from '../wrappedData';

export function IntroScene({
  summary,
  preparing = false,
}: {
  summary: WrappedSummary;
  preparing?: boolean;
}) {
  const palette = INTRO_PALETTE;

  return (
    <SceneShell palette={palette} gradientActive={false} testId="wrapped-scene-intro">
      {/* Background physics layer: 2 0 2 6 SVG digits with gravity, tilt & shake */}
      <YearPhysicsDigits year={summary.year} />

      {/* Higher z-index foreground layer so text never interferes with digit collisions */}
      <SceneBody className="pointer-events-none relative z-20">
        <div
          data-testid={preparing ? 'recap-loading' : 'intro-ready'}
          role={preparing ? 'status' : undefined}
          className="flex flex-col items-center rounded-3xl h-full px-6 py-6"
        >
          {preparing ? (
            <>
              <h1 className="wr-display max-w-md text-[11vw] leading-[0.95] drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)] sm:text-6xl">
                Preparing
                <br />
                <span className="text-recap-accent">wrapped…</span>
              </h1>
              <p className="mt-4 max-w-xs text-xs font-semibold text-recap-secondary sm:text-sm">
                Warming up your badges, animations and favorite plates
              </p>
            </>
          ) : (
            <Rise
              delay={250}
              as="h1"
              className="wr-display max-w-md text-[11vw] leading-[0.95] drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)] sm:text-6xl"
            >
              Your recap is ready,
              <br/>
              <span className="text-recap-accent">Let's dig in</span>
            </Rise>
          )}
        </div>
      </SceneBody>

      {preparing ? (
        <p
          data-testid="intro-preparing"
          className="pointer-events-none absolute bottom-10 left-0 right-0 z-20 text-xs font-bold uppercase tracking-[0.3em] text-recap-muted drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
        >
          Preparing wrapped…
        </p>
      ) : (
        <p
          data-testid="intro-dig-in"
          className="wr-blink pointer-events-none absolute bottom-10 left-0 right-0 z-20 text-xs font-bold uppercase tracking-[0.3em] text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]"
        >
          Tap to dig in →
        </p>
      )}
    </SceneShell>
  );
}
