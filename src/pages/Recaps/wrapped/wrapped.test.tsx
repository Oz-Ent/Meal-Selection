import { fireEvent, render, screen } from '@testing-library/react';
import { GradientBackground } from '../components/GradientBackground';
import { WrappedPlayer } from './WrappedPlayer';
import { DEMO_RECAP } from './demoRecap';
import {
  buildGuessOptions,
  buildSceneList,
  buildSummary,
  getFirstAndLastName,
  getFirstName,
  guessVerdict,
  ordinal,
  resetPersonalityReveals,
  toNumber,
} from './wrappedData';
import { getSceneConfig, isOverviewGuessable } from './scenes/sceneConfig';
import {
  DEFAULT_RECAP_MUSIC_URL,
  PERSONALITY_MUSIC_URLS,
  isRecapAudioUnavailable,
  resetRecapAudioCache,
  resolveRecapMusicUrl,
} from './personalityMusic';
import {
  requestDeviceSensorPermissions,
  resetDeviceSensorPermissionCache,
} from './useDeviceTilt';
import {
  RECAP_EMBLEM_ASSETS,
  RECAP_SVG_ASSETS,
  buildMealImageResolver,
  collectRecapWarmUrls,
  getCachedRecapAsset,
  passthroughResolver,
  resetRecapAssetCache,
} from './mealImages';
import { MealImageContext } from './mealImageContext';
import { MealPhoto } from './MealPhoto';
import type { Meal } from '../../../api/Services/MealServices';
import { act } from '@testing-library/react';
import {
  buildHistoryInsights,
  buildThisOrThatRounds,
  isoWeekMonday,
  type HistoryInsights,
} from './history';
import { buildDemoHistory } from './demoHistory';

const DEMO_HISTORY = buildHistoryInsights(buildDemoHistory(2026), 2026);

/** Position of a scene in the story, so tests don't hard-code indices. */
function sceneIndex(name: string, history: HistoryInsights | null = null): number {
  const summary = buildSummary(DEMO_RECAP.cards, 2026, 'Kwame Mensah', history);
  return buildSceneList(DEMO_RECAP.cards, summary.insights).findIndex(
    (s) =>
      (s.kind === 'card' ? s.slide.category : s.kind === 'insight' ? s.insight : s.kind) === name,
  );
}

const goTo = (name: string, history: HistoryInsights | null = null) =>
  fireEvent.click(screen.getByTestId(`recap-progress-segment-${sceneIndex(name, history)}`));

// jsdom has no canvas; the scratch card falls back to its reveal button
beforeAll(() => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

beforeEach(() => {
  resetPersonalityReveals();
  resetRecapAssetCache();
});

describe('wrappedData helpers', () => {
  it('builds guess options that always contain the answer, with no duplicates', () => {
    for (const answer of [3, 7, 42, 142, 186, 999]) {
      const options = buildGuessOptions(answer);
      expect(options).toContain(answer);
      expect(new Set(options).size).toBe(options.length);
      expect(options.length).toBe(3);
    }
    // deterministic: same answer, same order
    expect(buildGuessOptions(186)).toEqual(buildGuessOptions(186));
  });

  it('gives a verdict for exact, low and high guesses', () => {
    expect(guessVerdict(10, 10)).toMatch(/Nailed it/);
    expect(guessVerdict(5, 10)).toMatch(/more than you thought/);
    expect(guessVerdict(20, 10)).toMatch(/humbler/);
  });

  it('parses numbers and names defensively', () => {
    expect(toNumber(12)).toBe(12);
    expect(toNumber('1,204')).toBe(1204);
    expect(toNumber('Inferno')).toBeNull();
    expect(toNumber(null)).toBeNull();
    expect(getFirstName('  Ama   Owusu ')).toBe('Ama');
    expect(getFirstName('')).toBeNull();
    expect(getFirstAndLastName('Fritz Kwame Adomako')).toEqual({
      first: 'Fritz',
      last: 'Adomako',
    });
    expect(getFirstAndLastName('  Ama ')).toEqual({ first: 'Ama', last: '' });
    expect(getFirstAndLastName('')).toEqual({ first: '', last: '' });
    expect(ordinal(1)).toBe('1st');
    expect(ordinal(12)).toBe('12th');
    expect(ordinal(23)).toBe('23rd');
  });

  it('wraps the API cards with an intro and a finale, in slide order, combining twin and opposite into one scene', () => {
    const scenes = buildSceneList([...DEMO_RECAP.cards].reverse());
    expect(scenes[0].kind).toBe('intro');
    expect(scenes[scenes.length - 1].kind).toBe('finale');
    expect(scenes[1]).toMatchObject({ kind: 'card', id: 'overview' });
    expect(scenes.some((s) => s.id === 'taste_opposite')).toBe(false);
    expect(scenes).toHaveLength(DEMO_RECAP.cards.length + 1);
  });

  it('summarises the year for the poster', () => {
    const summary = buildSummary(DEMO_RECAP.cards, 2026, 'Kwame Mensah');
    expect(summary).toMatchObject({
      year: 2026,
      firstName: 'Kwame',
      totalMeals: 186,
      officeAverage: 131,
      personalityKey: 'LOYALIST',
      personalityLabel: 'The Loyalist',
      twinName: 'Ama Owusu',
      twinSimilarity: 88,
      oppositeName: 'Kojo Asante',
      spice: 'Inferno',
    });
    expect(summary.topMeals[0].name).toBe('Jollof with Grilled Chicken');
    // Office Crown's rank belongs to the meal, so the best personal placement is the hidden gem
    expect(summary.bestRank).toEqual({ label: 'Hidden-gem hunter', rank: 1, total: 84 });
  });

  it('gates only the interactive scenes', () => {
    const scenes = buildSceneList(DEMO_RECAP.cards);
    const gated = scenes.filter((s) => getSceneConfig(s).gated).map((s) => s.id);
    expect(gated).toEqual(['overview', 'taste_twin', 'finale']);
    expect(isOverviewGuessable({ ...DEMO_RECAP.cards[0], value: 1 })).toBe(false);
  });
});

describe('WrappedPlayer with every card category', () => {
  it('plays through all scenes without crashing', () => {
    const onClose = jest.fn();
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        userName="Kwame Mensah"
        onClose={onClose}
        autoAdvance={false}
      />,
    );

    const expected = [
      'intro',
      'OVERVIEW',
      'PERSONALITY',
      'PERSONALITY_MAP',
      'TOP_MEAL',
      'this-or-that',
      'OFFICE_CROWN',
      'CONTRARIAN',
      'LOYALTY',
      'EXPLORER',
      'SWALLOW',
      'SPICE',
      'PROTEIN_CHAMPION',
      'TASTE_TWIN',
      'finale',
    ];

    expected.forEach((sceneName, i) => {
      fireEvent.click(screen.getByTestId(`recap-progress-segment-${i}`));
      const stage = screen.getByTestId('wrapped-stage');
      expect(stage).toHaveAttribute('data-scene', sceneName);
      if (
        sceneName === 'intro' ||
        sceneName === 'OFFICE_CROWN' ||
        sceneName === 'PERSONALITY_MAP' ||
        sceneName === 'PERSONALITY'
      ) {
        expect(stage.querySelector('[data-testid="gradient-background-glow"]')).toBeNull();
      } else {
        expect(stage.querySelector('[data-testid="gradient-background-glow"]')).toHaveClass(
          'gb-pulse',
        );
      }
    });

    const poster = screen.getByTestId('wrapped-poster');
    expect(poster).toHaveTextContent('186');
    expect(poster).toHaveTextContent('Jollof w/ Grilled Chicken');
    const initialsEl = screen.getByTestId('wrapped-poster-initials');
    expect(initialsEl.tagName).toBe('SPAN');
    expect(initialsEl).toHaveTextContent('KM');
    expect(initialsEl.style.filter).toMatch(/^url\(#initials-thermal-/);
    expect(screen.getByTestId('wrapped-scene-finale')).not.toHaveTextContent(/Send it to/i);
    fireEvent.click(screen.getByTestId('wrapped-close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('renders 2 0 2 6 physics SVG digits behind the intro foreground copy and responds to orientation/motion', () => {
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        userName="Kwame Mensah"
        onClose={jest.fn()}
        autoAdvance={false}
      />,
    );

    const intro = screen.getByTestId('wrapped-scene-intro');
    expect(intro).toHaveTextContent(/Your recap is ready/i);
    expect(intro).toHaveTextContent(/let's dig in/i);

    const physicsLayer = screen.getByTestId('intro-year-physics');
    expect(physicsLayer).toHaveClass('z-0');
    expect(screen.getByTestId('intro-year-digit-0')).toHaveAttribute('data-digit', '2');
    expect(screen.getByTestId('intro-year-digit-1')).toHaveAttribute('data-digit', '0');
    expect(screen.getByTestId('intro-year-digit-2')).toHaveAttribute('data-digit', '2');
    expect(screen.getByTestId('intro-year-digit-3')).toHaveAttribute('data-digit', '6');
    const digit0 = screen.getByTestId('intro-year-digit-0');
    expect(parseInt(digit0.style.width, 10)).toBeGreaterThanOrEqual(180);
    expect(digit0.querySelector('ellipse, rect')).toBeNull();
    const digitTexts = digit0.querySelectorAll('text');
    expect(digitTexts.length).toBeGreaterThanOrEqual(2);
    digitTexts.forEach((node) => {
      expect(node).not.toHaveAttribute('stroke');
    });
    expect(screen.getByTestId('intro-year-inner-shadow-0')).toHaveStyle({
      mixBlendMode: 'overlay',
    });

    act(() => {
      const orient = new Event('deviceorientation') as Event & { beta: number; gamma: number };
      orient.gamma = 35;
      orient.beta = 45;
      window.dispatchEvent(orient);

      const motion = new Event('devicemotion') as Event & {
        acceleration: { x: number; y: number; z: number };
      };
      motion.acceleration = { x: 14, y: -12, z: 0 };
      window.dispatchEvent(motion);
    });
  });

  it('reveals the taste twin card after unscratching, flips to taste opposite on click, and shows the crown verdict', () => {
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        userName="Kwame Mensah"
        onClose={jest.fn()}
        autoAdvance={false}
      />,
    );

    goTo('OFFICE_CROWN');
    const crownScene = screen.getByTestId('wrapped-scene-office-crown');
    expect(crownScene).toHaveAttribute('data-gradient-active', 'false');
    expect(crownScene.querySelector('[data-testid="gradient-background-glow"]')).toBeNull();
    expect(crownScene).not.toHaveTextContent('👑');
    expect(screen.getByTestId('wrapped-crown-radial')).toHaveStyle({ opacity: '0.2' });
    expect(screen.queryByTestId('wrapped-crown-embers')).not.toBeInTheDocument();
    expect(screen.getByTestId('wrapped-crown-meal')).toHaveTextContent('Waakye');
    expect(screen.getByText(/You had it 31 times/)).toBeInTheDocument();

    goTo('TOP_MEAL');
    expect(screen.getByTestId('favorite-meals-carousel')).toBeInTheDocument();
    expect(
      screen.getByText(/Scroll through your 20 favourite meals of the year/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('favorite-meal-rank')).toHaveTextContent('1');
    expect(screen.getByTestId('favorite-meal-name')).toHaveTextContent('Jollof w/ Grilled Chicken');
    fireEvent.click(screen.getByTestId('favorite-meal-item-1'));
    expect(screen.getByTestId('favorite-meal-rank')).toHaveTextContent('2');
    expect(screen.getByTestId('favorite-meal-name')).toHaveTextContent('Waakye');

    // Clicking outside the carousel band on the stage advances the recap to the next slide
    fireEvent.click(screen.getByTestId('favorite-meals-info'));
    expect(screen.getByTestId('wrapped-stage')).not.toHaveAttribute('data-scene', 'TOP_MEAL');

    goTo('TASTE_TWIN');
    const lockedCard = screen.getByTestId('wrapped-taste-card');
    expect(screen.getByTestId('wrapped-scratch-foil')).toBeInTheDocument();
    expect(lockedCard).toHaveAttribute('data-revealed', 'false');
    // Clicking while still covered by foil does not flip
    fireEvent.click(lockedCard);
    expect(lockedCard).toHaveAttribute('data-flipped', 'false');

    fireEvent.click(screen.getByTestId('wrapped-twin-reveal'));
    expect(screen.queryByTestId('wrapped-scratch-foil')).not.toBeInTheDocument();

    const card = screen.getByTestId('wrapped-taste-card');
    expect(card).toHaveAttribute('data-revealed', 'true');
    expect(card).toHaveAttribute('data-flipped', 'false');
    expect(screen.getAllByTestId('wrapped-card-holo')).toHaveLength(2);
    expect(screen.getAllByTestId('wrapped-card-gloss')).toHaveLength(2);
    expect(screen.getByTestId('wrapped-twin-card-bg')).toBeInTheDocument();
    expect(screen.getByTestId('wrapped-twin-name')).toHaveTextContent('Ama Owusu');
    expect(screen.getByTestId('wrapped-twin-similarity')).toHaveAttribute('aria-label', '88%');
    expect(card).toHaveTextContent('Both love Jollof');
    expect(card).toHaveTextContent('88% OVERLAP');
    expect(card).toHaveTextContent('TASTE TWIN');
    expect(screen.getByTestId('wrapped-scene-taste-twin')).toHaveTextContent('Swipe the card');
    expect(screen.getByTestId('wrapped-scene-taste-twin')).not.toHaveTextContent(/Go find|Go say hi/i);

    const swipe = (fromX: number, toX: number) => {
      const makeEvent = (type: string, clientX: number) =>
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
          clientX,
          clientY: 120,
          pointerId: 1,
        });
      fireEvent(card, makeEvent('pointerdown', fromX));
      fireEvent(card, makeEvent('pointermove', toX));
      fireEvent(card, makeEvent('pointerup', toX));
    };

    // Swipe right flips positively (+180deg)
    swipe(40, 160);
    expect(card).toHaveAttribute('data-flipped', 'true');
    expect(card).toHaveAttribute('data-flip-angle', '180');
    expect(screen.getByTestId('wrapped-opposite-card-bg')).toBeInTheDocument();
    expect(screen.getByTestId('wrapped-opposite-name')).toHaveTextContent('Kojo Asante');
    expect(card).toHaveTextContent('Loves Apim with Palava Sauce');
    expect(card).toHaveTextContent('6% OVERLAP');
    expect(card).toHaveTextContent('TASTE OPPOSITE');

    // Swipe left flips negatively (-180deg back to 0)
    swipe(160, 40);
    expect(card).toHaveAttribute('data-flipped', 'false');
    expect(card).toHaveAttribute('data-flip-angle', '0');

    // Device rotation tilts the card slightly in the direction of rotation
    act(() => {
      const orient = new Event('deviceorientation') as Event & { beta: number; gamma: number };
      orient.gamma = 20;
      orient.beta = 35;
      window.dispatchEvent(orient);
    });
    expect(screen.getByTestId('wrapped-taste-card-tilt').style.transform).toContain('rotateY(9.00deg)');
  });

  it('renders PersonalitySpheres with percentage-based sizing on a grey gradient background', () => {
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        userName="Kwame Mensah"
        onClose={jest.fn()}
        autoAdvance={false}
      />,
    );

    goTo('PERSONALITY_MAP');
    const scene = screen.getByTestId('wrapped-scene-personality-map');
    expect(scene).toHaveAttribute('data-gradient-colors', '#52525B,#71717A,#3F3F46');

    const space = screen.getByTestId('personality-spheres');
    expect(space).toBeInTheDocument();
    expect(space).not.toHaveAttribute('data-interactive');

    const explorer = screen.getByTestId('personality-sphere-explorer');
    expect(explorer).toHaveAttribute('data-interactive');
    const comfortSeeker = screen.getByTestId('personality-sphere-comfort_seeker');
    const loyaliest = screen.getByTestId('personality-sphere-loyalist');

    expect(explorer).toHaveClass('flex-col', 'items-center', 'justify-center', 'rounded-full');
    expect(explorer).toHaveTextContent('Explorer');
    expect(explorer).toHaveTextContent('25%');
    expect(explorer.style.background).toContain('#141416');
    expect(explorer.style.border).toBe('');
    expect(loyaliest.style.border).toBe('');
    expect(explorer.style.boxShadow).not.toContain('18px 36px');
    expect(explorer.querySelector('img[alt="Explorer"]')).not.toHaveClass('drop-shadow-md');
    expect(screen.getByText('Explorer')).not.toHaveClass('truncate');
    expect(explorer.querySelector('[data-testid="personality-sphere-shine"]')).toHaveStyle({
      mixBlendMode: 'overlay',
    });
    expect(explorer.querySelector('img[alt="Explorer"]')).toBeInTheDocument();
    const balancedImg = screen.getByAltText('Balanced').getAttribute('src');
    expect(comfortSeeker.querySelector('img[alt="Comfort Seeker"]')).toHaveAttribute(
      'src',
      balancedImg,
    );
    expect(loyaliest).toHaveAttribute('data-user', 'true');
    expect(loyaliest).toHaveTextContent('You');
    expect(Number(explorer.getAttribute('data-size'))).toBeGreaterThan(
      Number(comfortSeeker.getAttribute('data-size')),
    );

    goTo('PERSONALITY');
    const personalityScene = screen.getByTestId('wrapped-scene-personality');
    expect(personalityScene).toHaveAttribute('data-gradient-colors', '#71717A,#D4D4D8,#FFFFFF');
    expect(screen.queryByTestId('wrapped-personality-embers')).not.toBeInTheDocument();
    expect(screen.getByTestId('wrapped-personality-radial')).toBeInTheDocument();
    expect(screen.getByTestId('wrapped-personality-question')).toHaveTextContent('?');
    expect(screen.getByTestId('wrapped-personality-question')).toHaveClass('text-recap-primary');
    const personalityCard = screen.getByTestId('wrapped-personality-card');
    expect(personalityCard).toHaveAttribute('data-flipped', 'false');
    expect(personalityCard).toHaveAttribute('data-flip-locked', 'false');

    fireEvent.click(personalityCard);
    expect(personalityCard).toHaveAttribute('data-flipped', 'true');
    expect(personalityCard).toHaveAttribute('data-flip-angle', '180');
    expect(personalityCard).toHaveAttribute('data-flip-locked', 'true');
    expect(screen.getByTestId('wrapped-personality-label')).toHaveTextContent('The Loyalist');
    expect(screen.getByTestId('wrapped-personality-label')).toHaveClass('text-recap-primary');
    expect(screen.getByTestId('recap-personality-badge')).toHaveClass('!h-32', '!w-32');
    expect(screen.getByTestId('wrapped-personality-description')).toHaveClass('text-recap-subtle');
    expect(screen.getByTestId('wrapped-personality-description')).toBeInTheDocument();
    expect(personalityScene).not.toHaveTextContent(/shares your palate/i);

    // Once flipped, tapping again cannot flip it back
    fireEvent.click(personalityCard);
    expect(personalityCard).toHaveAttribute('data-flipped', 'true');
    expect(personalityCard).toHaveAttribute('data-flip-angle', '180');

    // Navigating away and back without refreshing keeps it revealed & locked
    goTo('TOP_MEAL');
    goTo('PERSONALITY');
    const revisitedCard = screen.getByTestId('wrapped-personality-card');
    expect(revisitedCard).toHaveAttribute('data-flipped', 'true');
    expect(revisitedCard).toHaveAttribute('data-flip-locked', 'true');

    goTo('EXPLORER');
    const explorerScene = screen.getByTestId('wrapped-scene-stat-explorer');
    const badgeImg = screen.getByAltText('Explorer badge');
    expect(screen.getByTestId('wrapped-explorer-badge')).toBeInTheDocument();
    expect(badgeImg).toHaveClass('wr-spin-slow');
    expect(explorerScene.querySelector('.wr-pin')).toBeNull();
    expect(explorerScene.querySelector('svg')).toBeNull();
    const explorerRankChip = screen.getByTestId('wrapped-rank-chip');
    expect(explorerRankChip).toHaveClass(
      'bg-transparent',
      'border',
      'border-zinc-400/50',
      'text-white',
    );
    expect(explorerRankChip).not.toHaveTextContent('📍');
    expect(explorerRankChip).not.toHaveTextContent('👑');
    expect(explorerRankChip).not.toHaveTextContent('🏅');

    goTo('SWALLOW');
    const swallowScene = screen.getByTestId('wrapped-scene-stat-swallow');
    expect(screen.getByTestId('wrapped-swallow-badge')).toBeInTheDocument();
    expect(screen.getByAltText('Swallow badge')).toBeInTheDocument();
    expect(swallowScene.querySelector('svg')).toBeNull();

    goTo('CONTRARIAN');
    const hiddenGemScene = screen.getByTestId('wrapped-scene-hidden-gem');
    expect(hiddenGemScene).toHaveAttribute('data-gradient-colors', '#FFFFFF,#60A5FA,#2563EB');
    expect(hiddenGemScene).not.toHaveTextContent('💎');
    const hiddenGemGlow = screen.getByTestId('wrapped-hidden-gem-plate-glow');
    expect(hiddenGemGlow.querySelector('clipPath circle')).not.toBeNull();
    expect(hiddenGemGlow.querySelector('feComponentTransfer feFuncB')).not.toBeNull();
    expect(hiddenGemGlow.querySelector('.wr-flame-slide')).not.toBeNull();

    goTo('PROTEIN_CHAMPION');
    const proteinScene = screen.getByTestId('wrapped-scene-stat-protein_champion');
    expect(proteinScene).toHaveAttribute('data-gradient-colors', '#084916ff,#16A34A,#ffc343ff');
    const proteinCard = screen.getByTestId('wrapped-protein-card');
    expect(proteinCard).toHaveAttribute('data-flipped', 'false');
    expect(proteinCard).not.toHaveAttribute('role', 'button');
    expect(screen.getByTestId('wrapped-protein-badge-img')).toBeInTheDocument();
    expect(screen.queryByTestId('wrapped-protein-value')).not.toBeInTheDocument();
    expect(proteinCard).toHaveTextContent('Chicken, every time');
    expect(proteinCard).toHaveTextContent('58% of your plates');
    expect(proteinCard.querySelector('[data-testid="wrapped-card-holo"]')).not.toBeNull();
    expect(proteinCard.querySelector('[data-testid="wrapped-card-gloss"]')).not.toBeNull();
    // Clicking the card does not flip it (and since it's non-flippable, story click-through stays open)
    fireEvent.pointerDown(proteinCard, { clientX: 20, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(proteinCard, { clientX: 180, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(proteinCard, { clientX: 180, clientY: 50, pointerId: 1 });
    expect(proteinCard).toHaveAttribute('data-flipped', 'false');
    expect(proteinCard).toHaveAttribute('data-flip-angle', '0');
    expect(screen.getByTestId('wrapped-rank-chip')).toBeInTheDocument();

    goTo('LOYALTY');
    const loyaltyScene = screen.getByTestId('wrapped-scene-stat-loyalty');
    expect(loyaltyScene).not.toHaveTextContent('💛');
    expect(loyaltyScene).not.toHaveTextContent('❤️');
    expect(screen.getByTestId('wrapped-loyalty-heart-img')).toBeInTheDocument();
    expect(screen.getByTestId('wrapped-loyalty-ambient-echo')).toHaveClass('wr-heart-echo-loop');
    expect(loyaltyScene.querySelector('.wr-heartbeat')).toBeNull();
    expect(loyaltyScene.querySelector('svg')).toBeNull();
    expect(screen.queryAllByTestId('wrapped-loyalty-click-echo')).toHaveLength(0);

    fireEvent.click(screen.getByTestId('wrapped-loyalty-heart'));
    fireEvent.click(screen.getByTestId('wrapped-loyalty-heart'));
    expect(screen.getByTestId('wrapped-stage')).toHaveAttribute('data-scene', 'LOYALTY');
    expect(screen.getAllByTestId('wrapped-loyalty-click-echo')).toHaveLength(2);
  });

  it('strips redundant personality copy, centers badge, and shows Taste Personality footer', () => {
    const customCards = DEMO_RECAP.cards.map((card) =>
      card.category === 'PERSONALITY'
        ? {
            ...card,
            title: 'You are a Health Conscious',
            value: 'HEALTH_CONSCIOUS',
            description: 'You are 1 of 17 health conscious eaters',
            metadata: null,
          }
        : card,
    );

    render(
      <WrappedPlayer cards={customCards} year={2026} onClose={jest.fn()} autoAdvance={false} />,
    );
    fireEvent.click(screen.getByTestId('recap-progress-segment-2'));
    const card = screen.getByTestId('wrapped-personality-card');
    fireEvent.click(card);

    expect(screen.getByTestId('wrapped-personality-label')).toHaveTextContent('Health Conscious');
    expect(screen.getByTestId('wrapped-scene-personality')).not.toHaveTextContent(
      /You are a Health Conscious/i,
    );
    expect(screen.getByTestId('wrapped-scene-personality')).not.toHaveTextContent(
      /1 of 17 health conscious eaters/i,
    );
    expect(screen.getByTestId('wrapped-scene-personality')).not.toHaveTextContent(/Unlocked for/i);
    expect(screen.getByTestId('wrapped-scene-personality')).toHaveTextContent(/Taste Personality/);
  });

  it('replays from the finale', () => {
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        onClose={jest.fn()}
        autoAdvance={false}
      />,
    );
    goTo('finale');
    fireEvent.click(screen.getByTestId('wrapped-replay'));
    expect(screen.getByTestId('wrapped-stage')).toHaveAttribute('data-scene', 'intro');
  });
});

describe('meal photo resolver', () => {
  const lib = (id: number, name: string, file: string | null, isActive = true): Meal => ({
    id,
    name,
    imagePath: file ? `https://cdn.test/meals/${file}` : null,
    isActive,
    description: null,
    createdAt: '',
    updatedAt: '',
    foodCode: `F${id}`,
    calories: null,
  });
  const meals = [
    lib(38, 'Jollof with Grilled Chicken', 'jollofgrilledchicken.webp'),
    lib(40, 'Jollof with Pork', 'jollofgrilledchicken.webp'),
    lib(41, 'Jollof with Fish', 'jolloffish.webp'),
    lib(61, 'Banku with Grilled Tilapia', 'bankugrilledtilapia.webp'),
    lib(87, 'Banku with Fried Pork', '4d98f56a-486f-412d-b3bc-3519f922db72.webp', false),
    lib(171, 'Banku with Egg and Chicken', null),
    lib(83, 'Waakye', 'waakye.webp'),
    lib(99, 'Placeholder Meal', null),
  ];
  const resolve = buildMealImageResolver(meals);
  const files = (urls: string[]) => urls.map((u) => u.split('/').pop());

  it('trusts the card image first, then the meal id', () => {
    expect(files(resolve({ imageUrl: 'https://cdn.test/meals/own.webp', id: 83 }))).toEqual([
      'own.webp',
      'waakye.webp',
    ]);
    expect(files(resolve({ id: 61 }))[0]).toBe('bankugrilledtilapia.webp');
  });

  it('matches a bare dish name to the most-used photo of that dish', () => {
    expect(files(resolve({ name: 'Jollof Rice' }))[0]).toBe('jollofgrilledchicken.webp');
    expect(files(resolve({ name: 'waakye' }))).toEqual(['waakye.webp']);
  });

  it('borrows a sibling photo for dishes without one, preferring curated active photos', () => {
    expect(files(resolve({ id: 171 }))[0]).toBe('bankugrilledtilapia.webp');
  });

  it('ignores placeholders and returns nothing for unknown dishes', () => {
    expect(resolve({ imageUrl: 'https://placehold.co/150x150?text=Meal' })).toEqual([]);
    expect(resolve({ name: 'Pizza' })).toEqual([]);
    expect(passthroughResolver({ name: 'Waakye' })).toEqual([]);
  });

  it('collects emblems, SVGs, Waakye, and top 20 meals, gating let’s dig in until cached', async () => {
    expect(RECAP_EMBLEM_ASSETS.length).toBe(8);
    expect(RECAP_SVG_ASSETS.length).toBe(4);

    const top20Meals = Array.from({ length: 24 }, (_, idx) =>
      lib(200 + idx, `Dish ${idx + 1}`, `dish-${idx + 1}.webp`),
    );
    const customResolve = buildMealImageResolver([...meals, ...top20Meals]);
    const customHistory = buildHistoryInsights(
      [
        {
          id: 1,
          week: 1,
          year: 2026,
          startDate: '2026-01-05',
          endDate: '2026-01-09',
          status: 'COMPLETED',
          selection: {
            mealSelections: {
              MONDAY: {
                selectionType: 'MEAL',
                mealID: top20Meals[0].id,
                mealName: top20Meals[0].name,
                mealImagePath: top20Meals[0].imagePath,
                calories: 600,
              },
              TUESDAY: {
                selectionType: 'MEAL',
                mealID: top20Meals[1].id,
                mealName: top20Meals[1].name,
                mealImagePath: top20Meals[1].imagePath,
                calories: 550,
              },
            },
          },
        } as unknown as ReturnType<typeof buildDemoHistory>[number],
      ],
      2026,
    );

    const warmUrls = collectRecapWarmUrls(DEMO_RECAP.cards, customHistory, customResolve);
    expect(warmUrls).toContain('https://cdn.test/meals/waakye.webp');
    expect(warmUrls).toContain('https://cdn.test/meals/dish-1.webp');

    let finishPreload!: () => void;
    const preloadSpy = jest.fn(
      () =>
        new Promise<void>((res) => {
          finishPreload = res;
        }),
    );

    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        onClose={jest.fn()}
        autoAdvance={false}
        resolveMealImage={customResolve}
        history={customHistory}
        preloadAssets={preloadSpy}
      />,
    );

    expect(preloadSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('recap-loading')).toHaveTextContent(/Preparing/i);
    expect(screen.queryByTestId('intro-dig-in')).not.toBeInTheDocument();

    // Forward advance is blocked while assets are still caching
    fireEvent.click(screen.getByTestId('wrapped-next'));
    expect(screen.getByTestId('wrapped-stage')).toHaveAttribute('data-scene', 'intro');

    await act(async () => {
      finishPreload();
    });

    expect(screen.getByTestId('intro-ready')).toHaveTextContent(/let's dig in/i);
    expect(screen.getByTestId('intro-dig-in')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('wrapped-next'));
    expect(screen.getByTestId('wrapped-stage')).toHaveAttribute('data-scene', 'OVERVIEW');
  });

  it('populates the asset cache map for preloaded meal & emblem URLs', () => {
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        onClose={jest.fn()}
        autoAdvance={false}
        resolveMealImage={resolve}
      />,
    );

    expect(getCachedRecapAsset('https://cdn.test/meals/waakye.webp')).toBeDefined();
    expect(getCachedRecapAsset('https://cdn.test/meals/jollofgrilledchicken.webp')).toBeDefined();
  });
});

describe('MealPhoto', () => {
  it('falls back through candidates, then to the illustration', () => {
    const resolver = () => ['https://cdn.test/a.webp', 'https://cdn.test/b.webp'];
    render(
      <MealImageContext.Provider value={resolver}>
        <MealPhoto meal={{ name: 'Waakye' }} size={80} testId="photo" />
      </MealImageContext.Provider>,
    );
    const first = screen.getByTestId('photo');
    expect(first).toHaveAttribute('src', 'https://cdn.test/a.webp');
    fireEvent.error(first);
    expect(screen.getByTestId('photo')).toHaveAttribute('src', 'https://cdn.test/b.webp');
    fireEvent.error(screen.getByTestId('photo'));
    expect(screen.getByTestId('photo')).toHaveAttribute('data-photo', 'illustration');
  });

  it('shows real plates in the story when the library knows the dish', () => {
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        onClose={jest.fn()}
        autoAdvance={false}
        resolveMealImage={buildMealImageResolver([
          {
            id: 1,
            name: 'Apim with Palava Sauce',
            imagePath: 'https://cdn.test/meals/apimpalava.webp',
            isActive: true,
            description: null,
            createdAt: '',
            updatedAt: '',
            foodCode: 'A1',
            calories: null,
          },
        ])}
      />,
    );
    goTo('OFFICE_CROWN');
    expect(screen.getByTestId('wrapped-crown-photo')).toHaveAttribute(
      'src',
      expect.stringContaining('waakye.webp'),
    );
  });

  it('renders rising blurred polygon embers instead of fire emojis on the spice slide and despawns them after their lifetime', () => {
    jest.useFakeTimers();
    try {
      render(
        <WrappedPlayer
          cards={DEMO_RECAP.cards}
          year={2026}
          onClose={jest.fn()}
          autoAdvance={false}
        />,
      );

      goTo('SPICE');
      const scene = screen.getByTestId('wrapped-scene-stat-spice');
      expect(scene).not.toHaveTextContent('🔥');
      expect(scene).not.toHaveTextContent('🌶');

      const flame = screen.getByTestId('wrapped-spice-flame');
      expect(flame.querySelector('clipPath path')).not.toBeNull();
      expect(flame.querySelector('linearGradient[spreadMethod="repeat"]')).not.toBeNull();
      expect(flame.querySelector('feComponentTransfer feFuncR')).not.toBeNull();
      expect(flame.querySelector('feTurbulence')).not.toBeNull();
      expect(flame.querySelector('.wr-flame-slide')).not.toBeNull();
      const overlaySvg = flame.querySelector<SVGSVGElement>('svg[style*="overlay"]');
      expect(overlaySvg).not.toBeNull();

      act(() => {
        jest.advanceTimersByTime(3000);
      });
      expect(scene.querySelector('.wr-shake')).toBeNull();

      const layer = screen.getByTestId('wrapped-spice-embers');
      const initialEmbers = screen.getAllByTestId('wrapped-spice-ember');
      expect(initialEmbers.length).toBeGreaterThan(0);

      initialEmbers.forEach((ember) => {
        expect(ember.querySelector('polygon')).not.toBeNull();
        expect(ember.style.filter).toContain('blur(');
      });

      const beforeCount = initialEmbers.length;
      fireEvent.animationEnd(initialEmbers[0]);
      expect(screen.getAllByTestId('wrapped-spice-ember')).toHaveLength(beforeCount - 1);

      act(() => {
        jest.advanceTimersByTime(300);
      });
      expect(screen.getAllByTestId('wrapped-spice-ember').length).toBeGreaterThanOrEqual(
        beforeCount,
      );
      expect(layer).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('year history', () => {
  it('maps ISO weeks to Mondays', () => {
    expect(isoWeekMonday(2026, 1).toISOString().slice(0, 10)).toBe('2025-12-29');
    expect(isoWeekMonday(2026, 10).toISOString().slice(0, 10)).toBe('2026-03-02');
  });

  it('turns weekly selections into plates, favourites and streaks', () => {
    const history = DEMO_HISTORY!;
    expect(history.plates).toBeGreaterThan(150);
    expect(history.tallies[0].meal.name).toBe('Jollof with Grilled Chicken');
    expect(history.weekdays[0].top?.meal.name).toBe('Waakye');
    expect(history.weekdays[4].top?.meal.name).toBe('Fufu with Goat Light Soup');
    expect(history.holidays).toBeGreaterThan(3);
    expect(history.longestStreak).toBeGreaterThanOrEqual(5);
    expect(history.calories).toBeGreaterThan(100000);
    expect(history.firstPlate?.date.toISOString().slice(0, 10)).toBe('2026-01-05');
    expect(buildHistoryInsights([], 2026)).toBeNull();
  });

  it('builds This or That rounds with a clear winner each time', () => {
    const rounds = buildThisOrThatRounds(
      buildSummary(DEMO_RECAP.cards, 2026, 'Kwame', DEMO_HISTORY).counted,
    );
    expect(rounds).toHaveLength(3);
    rounds.forEach((r) => expect(r.left.count).not.toBe(r.right.count));
  });

  it('adds the photo scenes to the story when history is available', () => {
    const summary = buildSummary(DEMO_RECAP.cards, 2026, 'Kwame', DEMO_HISTORY);
    expect(summary.insights).toEqual([
      'this-or-that',
      'weekdays',
      'calendar',
      'first-last',
    ]);
    const ids = buildSceneList(DEMO_RECAP.cards, summary.insights).map((s) => s.id);
    expect(ids).not.toContain('insight-plate-wall');
    expect(ids).not.toContain('insight-fuel');
    expect(ids.indexOf('insight-this-or-that')).toBe(ids.indexOf('top_meal') + 1);
    expect(ids).toHaveLength(DEMO_RECAP.cards.length + 1 + 4);
  });
});

describe('history scenes', () => {
  const renderStory = () =>
    render(
      <WrappedPlayer
        cards={DEMO_RECAP.cards}
        year={2026}
        userName="Kwame Mensah"
        onClose={jest.fn()}
        autoAdvance={false}
        history={DEMO_HISTORY}
      />,
    );

  it('plays three rounds of This or That and shows a score', () => {
    jest.useFakeTimers();
    try {
      renderStory();
      goTo('this-or-that', DEMO_HISTORY);
      expect(screen.getByTestId('wrapped-tot-quiz-stack-behind-1')).toBeInTheDocument();
      for (let round = 0; round < 3; round += 1) {
        expect(screen.getByTestId('wrapped-tot-quiz-stack-counter')).toHaveTextContent(
          `${round + 1} of 3`,
        );
        const leftOption = screen.getByTestId('wrapped-tot-left');
        expect(leftOption).not.toHaveClass('wr-tile-in');
        fireEvent.click(leftOption);
        act(() => {
          jest.advanceTimersByTime(1600);
        });
      }
      expect(screen.getByTestId('wrapped-tot-score')).toHaveTextContent(/\d\/3/);
    } finally {
      jest.useRealTimers();
    }
  });

  it('switches weekday plates and scrubs the calendar', () => {
    renderStory();
    goTo('weekdays', DEMO_HISTORY);
    fireEvent.click(screen.getByTestId('wrapped-weekday-4'));
    const detail = screen.getByTestId('wrapped-weekday-detail');
    expect(detail).toHaveTextContent('Fridays are for');
    expect(detail).toHaveTextContent('Fufu with Goat Light Soup');

    goTo('calendar', DEMO_HISTORY);
    fireEvent.pointerDown(screen.getByTestId('wrapped-cal-2026-01-05'));
    expect(screen.getByTestId('wrapped-cal-detail')).toHaveTextContent('5 Jan');
  });

  it('renders first/last scene', () => {
    renderStory();
    goTo('first-last', DEMO_HISTORY);
    expect(screen.getByTestId('wrapped-first-plate')).toHaveTextContent('5 Jan');
    expect(screen.getByTestId('wrapped-scene-first-last')).toHaveTextContent('Milestone plates');
  });

  it('omits bottom gradient layers when GradientBackground active is false', () => {
    const { rerender } = render(
      <GradientBackground active={false} testId="gb-toggle">
        <span>Content</span>
      </GradientBackground>,
    );
    expect(screen.getByTestId('gb-toggle')).toHaveAttribute('data-gradient-active', 'false');
    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.queryByTestId('gradient-background-glow')).not.toBeInTheDocument();

    rerender(
      <GradientBackground active testId="gb-toggle">
        <span>Content</span>
      </GradientBackground>,
    );
    expect(screen.getByTestId('gb-toggle')).toHaveAttribute('data-gradient-active', 'true');
    expect(screen.getByTestId('gradient-background-glow')).toBeInTheDocument();
  });

  it('supports optional ember boolean and emberColors directly on GradientBackground', () => {
    const customColors = ['#38BDF8', '#93C5FD'];
    const { rerender } = render(
      <GradientBackground testId="gb-ember">
        <span>No embers yet</span>
      </GradientBackground>,
    );
    expect(screen.queryByTestId('wrapped-spice-embers')).not.toBeInTheDocument();

    rerender(
      <GradientBackground ember emberColors={customColors} testId="gb-ember">
        <span>With embers</span>
      </GradientBackground>,
    );
    const emberLayer = screen.getByTestId('wrapped-spice-embers');
    expect(emberLayer).toBeInTheDocument();
    const polygons = emberLayer.querySelectorAll('polygon');
    expect(polygons.length).toBeGreaterThan(0);
    polygons.forEach((poly) => {
      expect(customColors).toContain(poly.getAttribute('fill'));
    });
  });

  it('maps each personality type to a URL, loads music when wrapped is ready, and toggles mute cleanly', () => {
    expect(resolveRecapMusicUrl('EXPLORER')).toBe(PERSONALITY_MUSIC_URLS.EXPLORER);
    expect(resolveRecapMusicUrl('SPICE_CHASER')).toBe(PERSONALITY_MUSIC_URLS.SPICE_CHASER);
    expect(resolveRecapMusicUrl(null)).toBe(DEFAULT_RECAP_MUSIC_URL);
    expect(resolveRecapMusicUrl('LOYALIST', 'https://cdn.test/custom.mp3')).toBe(
      'https://cdn.test/custom.mp3',
    );

    const playMock = jest.fn().mockResolvedValue(undefined);
    const pauseMock = jest.fn();
    const createdAudios: Array<{ src: string; loop: boolean; volume: number }> = [];
    const OriginalAudio = window.Audio;

    class MockAudio {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      paused = true;
      constructor(src: string) {
        this.src = src;
        createdAudios.push(this);
      }
      play = () => {
        this.paused = false;
        return playMock();
      };
      pause = () => {
        this.paused = true;
        pauseMock();
      };
      removeAttribute = jest.fn();
    }

    window.Audio = MockAudio as unknown as typeof Audio;
    try {
      const { unmount } = render(
        <WrappedPlayer
          cards={DEMO_RECAP.cards}
          year={2026}
          userName="Kwame Mensah"
          onClose={jest.fn()}
          autoAdvance={false}
        />,
      );

      expect(createdAudios).toHaveLength(1);
      expect(createdAudios[0].loop).toBe(true);
      expect(createdAudios[0].src).toBe(PERSONALITY_MUSIC_URLS.LOYALIST);
      expect(playMock).toHaveBeenCalledTimes(1);

      const muteBtn = screen.getByTestId('wrapped-mute');
      expect(muteBtn).toHaveAttribute('aria-label', 'Mute background music');
      fireEvent.click(muteBtn);
      expect(muteBtn).toHaveAttribute('aria-label', 'Unmute background music');
      expect(pauseMock).toHaveBeenCalled();

      unmount();
    } finally {
      window.Audio = OriginalAudio;
    }

    expect(getSceneConfig({ kind: 'intro', id: 'intro' }).duration).toBe(8000);
  });

  it('does not crash or retry playback when a music link fails with NotSupportedError or media error', async () => {
    resetRecapAudioCache();
    expect(isRecapAudioUnavailable('https://cdn.test/missing.mp3')).toBe(false);

    const notSupportedErr = new Error('The media resource indicated by the src attribute was not suitable.');
    notSupportedErr.name = 'NotSupportedError';
    const playMock = jest.fn().mockRejectedValue(notSupportedErr);
    const listeners = new Map<string, () => void>();
    const OriginalAudio = window.Audio;

    class FailingAudio {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      paused = true;
      error: { code: number } | null = null;
      constructor(src: string) {
        this.src = src;
      }
      addEventListener = (event: string, cb: () => void) => {
        listeners.set(event, cb);
      };
      removeEventListener = (event: string) => {
        listeners.delete(event);
      };
      play = () => playMock();
      pause = jest.fn();
      removeAttribute = jest.fn();
    }

    window.Audio = FailingAudio as unknown as typeof Audio;
    try {
      const { unmount } = render(
        <WrappedPlayer
          cards={DEMO_RECAP.cards}
          year={2026}
          userName="Kwame Mensah"
          musicUrl="https://cdn.test/missing.mp3"
          onClose={jest.fn()}
          autoAdvance={false}
        />,
      );

      await act(async () => {
        await Promise.resolve();
      });
      expect(playMock).toHaveBeenCalledTimes(1);

      // Tapping after a failed media source should navigate normally without re-triggering play()
      fireEvent.click(screen.getByTestId('wrapped-next'));
      fireEvent.pointerDown(window);
      expect(playMock).toHaveBeenCalledTimes(1);

      // Triggering a late media error listener should also be safe
      act(() => {
        listeners.get('error')?.();
      });

      expect(screen.getByTestId('wrapped-player')).toBeInTheDocument();
      unmount();
    } finally {
      window.Audio = OriginalAudio;
    }
  });

  it('requests iOS motion/orientation permission across gestures without locking out after failed non-gesture calls', async () => {
    resetDeviceSensorPermissionCache();
    const requestOrientationPermission = jest
      .fn<Promise<'granted' | 'denied'>, []>()
      .mockRejectedValueOnce(new DOMException('Requires user gesture', 'NotAllowedError'))
      .mockResolvedValueOnce('granted');

    const winRecord = window as unknown as Record<string, unknown>;
    const hadDeviceOrient = 'DeviceOrientationEvent' in window;
    const originalOrientCtor = winRecord.DeviceOrientationEvent;
    const devOrient = (hadDeviceOrient
      ? originalOrientCtor
      : function MockDeviceOrientationEvent() {}) as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    const originalOrientRequest = devOrient.requestPermission;
    devOrient.requestPermission = requestOrientationPermission;
    winRecord.DeviceOrientationEvent = devOrient;

    try {
      render(
        <WrappedPlayer
          cards={DEMO_RECAP.cards}
          year={2026}
          userName="Kwame Mensah"
          onClose={jest.fn()}
          autoAdvance={false}
        />,
      );

      // First call simulates rejected non-gesture prompt; should allow retry on next tap
      await act(async () => {
        const res = await requestDeviceSensorPermissions();
        expect(res).toBe('denied');
      });

      // Second tap (via stage click) retries and grants permission
      fireEvent.click(screen.getByTestId('wrapped-stage'));
      await act(async () => {
        await Promise.resolve();
      });
      expect(requestOrientationPermission).toHaveBeenCalledTimes(2);
    } finally {
      if (originalOrientRequest) {
        devOrient.requestPermission = originalOrientRequest;
      } else {
        delete devOrient.requestPermission;
      }
      if (!hadDeviceOrient) {
        delete winRecord.DeviceOrientationEvent;
      }
      resetDeviceSensorPermissionCache();
    }
  });

  it('unlocks autoplay-blocked music on iOS touchend/click gestures', async () => {
    const blockedErr = new Error('play() failed because the user did not interact first.');
    blockedErr.name = 'NotAllowedError';
    const playMock = jest
      .fn()
      .mockRejectedValueOnce(blockedErr)
      .mockResolvedValue(undefined);
    const OriginalAudio = window.Audio;

    class AutoplayBlockedAudio {
      src: string;
      loop = false;
      preload = '';
      volume = 1;
      paused = true;
      error = null;
      constructor(src: string) {
        this.src = src;
      }
      addEventListener = jest.fn();
      removeEventListener = jest.fn();
      play = () => {
        this.paused = false;
        return playMock();
      };
      pause = jest.fn();
      removeAttribute = jest.fn();
    }

    window.Audio = AutoplayBlockedAudio as unknown as typeof Audio;
    try {
      const { unmount } = render(
        <WrappedPlayer
          cards={DEMO_RECAP.cards}
          year={2026}
          userName="Kwame Mensah"
          onClose={jest.fn()}
          autoAdvance={false}
        />,
      );

      await act(async () => {
        await Promise.resolve();
      });
      expect(playMock).toHaveBeenCalledTimes(1);

      fireEvent.touchEnd(window);
      await act(async () => {
        await Promise.resolve();
      });
      expect(playMock).toHaveBeenCalledTimes(2);
      unmount();
    } finally {
      window.Audio = OriginalAudio;
    }
  });
});
