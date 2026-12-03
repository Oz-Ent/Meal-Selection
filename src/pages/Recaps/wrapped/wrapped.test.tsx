import { fireEvent, render, screen } from '@testing-library/react';
import { WrappedPlayer } from './WrappedPlayer';
import { DEMO_RECAP } from './demoRecap';
import {
  buildGuessOptions,
  buildSceneList,
  buildSummary,
  getFirstName,
  guessVerdict,
  ordinal,
  toNumber,
} from './wrappedData';
import { getSceneConfig, isOverviewGuessable } from './scenes/sceneConfig';
import { buildMealImageResolver, passthroughResolver } from './mealImages';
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
    expect(ordinal(1)).toBe('1st');
    expect(ordinal(12)).toBe('12th');
    expect(ordinal(23)).toBe('23rd');
  });

  it('wraps the API cards with an intro and a finale, in slide order', () => {
    const scenes = buildSceneList([...DEMO_RECAP.cards].reverse());
    expect(scenes[0].kind).toBe('intro');
    expect(scenes[scenes.length - 1].kind).toBe('finale');
    expect(scenes[1]).toMatchObject({ kind: 'card', id: 'overview' });
    expect(scenes).toHaveLength(DEMO_RECAP.cards.length + 2);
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
      'TASTE_OPPOSITE',
      'finale',
    ];

    expected.forEach((sceneName, i) => {
      fireEvent.click(screen.getByTestId(`recap-progress-segment-${i}`));
      expect(screen.getByTestId('wrapped-stage')).toHaveAttribute('data-scene', sceneName);
    });

    expect(screen.getByTestId('wrapped-poster')).toHaveTextContent('186');
    fireEvent.click(screen.getByTestId('wrapped-close'));
    expect(onClose).toHaveBeenCalled();
  });

  it('shows the opposite face-off and the crown verdict', () => {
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
    expect(screen.getByTestId('wrapped-crown-meal')).toHaveTextContent('Waakye');
    expect(screen.getByText(/You had it 31 times/)).toBeInTheDocument();

    goTo('TASTE_OPPOSITE');
    const scene = screen.getByTestId('wrapped-scene-taste-opposite');
    expect(scene).toHaveTextContent('Kwame');
    expect(scene).toHaveTextContent('Kojo Asante');
    expect(scene).toHaveTextContent('VS');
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

    goTo('TASTE_OPPOSITE');
    const scene = screen.getByTestId('wrapped-scene-taste-opposite');
    expect(scene.querySelector('img[src$="apimpalava.webp"]')).not.toBeNull();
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
      'plate-wall',
      'this-or-that',
      'weekdays',
      'calendar',
      'fuel',
      'first-last',
    ]);
    const ids = buildSceneList(DEMO_RECAP.cards, summary.insights).map((s) => s.id);
    expect(ids.indexOf('insight-plate-wall')).toBe(ids.indexOf('overview') + 1);
    expect(ids.indexOf('insight-this-or-that')).toBe(ids.indexOf('top_meal') + 1);
    expect(ids).toHaveLength(DEMO_RECAP.cards.length + 2 + 6);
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

  it('lets you tap a plate on the wall for its story', () => {
    renderStory();
    goTo('plate-wall', DEMO_HISTORY);
    fireEvent.click(screen.getByTestId('wrapped-wall-plate-0'));
    const detail = screen.getByTestId('wrapped-wall-detail');
    expect(detail).toHaveTextContent('Jollof with Grilled Chicken');
    expect(detail).toHaveTextContent(/first on \d+ Jan/);
  });

  it('plays three rounds of This or That and shows a score', () => {
    jest.useFakeTimers();
    try {
      renderStory();
      goTo('this-or-that', DEMO_HISTORY);
      for (let round = 0; round < 3; round += 1) {
        fireEvent.click(screen.getByTestId('wrapped-tot-left'));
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

  it('renders fuel and first/last scenes', () => {
    renderStory();
    goTo('fuel', DEMO_HISTORY);
    expect(screen.getByTestId('wrapped-scene-fuel')).toHaveTextContent('Heaviest hitter');
    goTo('first-last', DEMO_HISTORY);
    expect(screen.getByTestId('wrapped-first-plate')).toHaveTextContent('5 Jan');
    expect(screen.getByTestId('wrapped-scene-first-last')).toHaveTextContent('Milestone plates');
  });
});
