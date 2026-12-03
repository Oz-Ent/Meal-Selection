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

    fireEvent.click(screen.getByTestId('recap-progress-segment-5'));
    expect(screen.getByTestId('wrapped-crown-meal')).toHaveTextContent('Waakye');
    expect(screen.getByText(/You had it 31 times/)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('recap-progress-segment-13'));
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
    fireEvent.click(screen.getByTestId('recap-progress-segment-14'));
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
    fireEvent.click(screen.getByTestId('recap-progress-segment-5'));
    expect(screen.getByTestId('wrapped-crown-photo')).toHaveAttribute(
      'src',
      expect.stringContaining('waakye.webp'),
    );

    fireEvent.click(screen.getByTestId('recap-progress-segment-13'));
    const scene = screen.getByTestId('wrapped-scene-taste-opposite');
    expect(scene.querySelector('img[src$="apimpalava.webp"]')).not.toBeNull();
  });
});
