import type { WrappedScene, WrappedSummary } from '../wrappedData';
import { FinaleScene } from './FinaleScene';
import { HiddenGemScene } from './HiddenGemScene';
import { IntroScene } from './IntroScene';
import { OfficeCrownScene } from './OfficeCrownScene';
import { OverviewScene } from './OverviewScene';
import { PersonalityMapScene } from './PersonalityMapScene';
import { PersonalityScene } from './PersonalityScene';
import { StatScene } from './StatScene';
import { TasteOppositeScene } from './TasteOppositeScene';
import { TasteTwinScene } from './TasteTwinScene';
import { TopMealScene } from './TopMealScene';
import { PlateWallScene } from './PlateWallScene';
import { ThisOrThatScene } from './ThisOrThatScene';
import { WeekdaysScene } from './WeekdaysScene';
import { CalendarScene } from './CalendarScene';
import { FuelScene } from './FuelScene';
import { FirstLastScene } from './FirstLastScene';

export function SceneRenderer({
  scene,
  summary,
  onUnlock,
  onReplay,
  onClose,
}: {
  scene: WrappedScene;
  summary: WrappedSummary;
  onUnlock: () => void;
  onReplay: () => void;
  onClose: () => void;
}) {
  if (scene.kind === 'intro') return <IntroScene summary={summary} />;
  if (scene.kind === 'finale')
    return <FinaleScene summary={summary} onReplay={onReplay} onClose={onClose} />;
  if (scene.kind === 'insight') {
    const insightProps = { summary, onUnlock };
    switch (scene.insight) {
      case 'plate-wall':
        return <PlateWallScene {...insightProps} />;
      case 'this-or-that':
        return <ThisOrThatScene {...insightProps} />;
      case 'weekdays':
        return <WeekdaysScene {...insightProps} />;
      case 'calendar':
        return <CalendarScene {...insightProps} />;
      case 'fuel':
        return <FuelScene {...insightProps} />;
      case 'first-last':
        return <FirstLastScene {...insightProps} />;
    }
  }

  const props = { slide: scene.slide, summary, onUnlock };
  switch (scene.slide.category) {
    case 'OVERVIEW':
      return <OverviewScene {...props} />;
    case 'PERSONALITY':
      return <PersonalityScene {...props} />;
    case 'PERSONALITY_MAP':
      return <PersonalityMapScene {...props} />;
    case 'TOP_MEAL':
      return <TopMealScene {...props} />;
    case 'OFFICE_CROWN':
      return <OfficeCrownScene {...props} />;
    case 'CONTRARIAN':
      return <HiddenGemScene {...props} />;
    case 'TASTE_TWIN':
      return <TasteTwinScene {...props} />;
    case 'TASTE_OPPOSITE':
      return <TasteOppositeScene {...props} />;
    default:
      return <StatScene {...props} />;
  }
}
