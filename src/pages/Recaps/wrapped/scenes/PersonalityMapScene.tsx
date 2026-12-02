import { getPersonalityTheme } from '../../recapUtils';
import { getCategoryPalette } from '../palettes';
import { Kicker, Rise, SceneShell } from '../primitives';
import { readCohort } from '../wrappedData';
import type { SceneProps } from './types';

export function PersonalityMapScene({ slide }: SceneProps) {
  const palette = getCategoryPalette('PERSONALITY_MAP');
  const cohort = [...readCohort(slide)].sort((a, b) => b.percentage - a.percentage);
  const maxPct = Math.max(1, ...cohort.map((c) => c.percentage));

  return (
    <SceneShell palette={palette} testId="wrapped-scene-personality-map">
      <Kicker color={palette.accent}>The office palate map</Kicker>
      <Rise delay={100} as="h2" className="wr-display text-[9vw] sm:text-4xl">
        {slide.title}
      </Rise>
      <Rise delay={250} as="p" className="mt-2 max-w-xs text-sm" style={{ color: palette.muted }}>
        {slide.subtitle || slide.description}
      </Rise>

      {cohort.length > 0 ? (
        <div className="mt-6 flex max-w-[330px] flex-wrap items-end justify-center gap-x-2.5 gap-y-3">
          {cohort.map((item, i) => {
            const color = getPersonalityTheme(item.type).primaryColor ?? palette.accent;
            const size = 46 + Math.sqrt(item.percentage / maxPct) * 58;
            return (
              <div
                key={`${item.type}-${i}`}
                className="wr-pop flex flex-col items-center"
                style={{ animationDelay: `${450 + i * 140}ms` }}
              >
                <div
                  className="flex flex-col items-center justify-center rounded-full text-center font-extrabold"
                  style={{
                    width: size,
                    height: size,
                    background: item.isUser ? color : `${color}55`,
                    boxShadow: item.isUser
                      ? `0 0 0 4px ${palette.bg}, 0 0 0 7px ${color}, 0 0 40px ${color}`
                      : 'none',
                    color: '#FFFFFF',
                  }}
                >
                  <span className="text-base leading-none">{Math.round(item.percentage)}%</span>
                  {item.isUser && (
                    <span className="mt-1 text-[10px] uppercase tracking-widest">You</span>
                  )}
                </div>
                <span className="mt-1.5 max-w-[90px] text-[10px] font-bold uppercase leading-tight tracking-wide">
                  {item.name}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        <p
          className="wr-slam wr-display mt-8 text-7xl"
          style={{ color: palette.accent, animationDelay: '400ms' }}
        >
          {slide.value} {slide.unit}
        </p>
      )}

      {slide.percentile !== null && slide.percentile !== undefined && (
        <Rise
          delay={1400}
          as="p"
          className="mt-6 text-sm font-bold"
          style={{ color: palette.accent }}
        >
          {Math.round(slide.percentile)}% of the office
        </Rise>
      )}
    </SceneShell>
  );
}
