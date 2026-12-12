import { fireEvent, render, screen } from '@testing-library/react';
import { GradientBackground } from './components/GradientBackground';
import { FavoriteMealsCarousel } from './components/FavoriteMealsCarousel';
import { FavoriteMealsScene } from './wrapped/scenes/FavoriteMealsScene';
import { DEMO_RECAP } from './wrapped/demoRecap';
import { buildDemoHistory } from './wrapped/demoHistory';
import { buildSummary } from './wrapped/wrappedData';
import { MealImageContext } from './wrapped/mealImageContext';
import { buildHistoryInsights, type CountedMeal } from './wrapped/history';

const sampleMeals: CountedMeal[] = [
  { id: 1, name: 'Jollof with Grilled Chicken', count: 48, imageUrl: null },
  { id: 2, name: 'Waakye', count: 31, imageUrl: null },
  { id: 3, name: 'Banku with Grilled Tilapia', count: 24, imageUrl: null },
  { id: 4, name: 'Fufu with Goat Light Soup', count: 19, imageUrl: null },
];

describe('GradientBackground', () => {
  it('renders a constant dark-grey background, bottom glow transitioning to black, pulse class, and children', () => {
    render(
      <GradientBackground colors={['#2563eb', '#60a5fa']}>
        <p>Inside gradient</p>
      </GradientBackground>,
    );

    const root = screen.getByTestId('gradient-background');
    expect(root).toHaveStyle({ backgroundColor: '#141416' });
    expect(root).toHaveAttribute('data-gradient-colors', '#2563eb,#60a5fa');
    expect(screen.getByText('Inside gradient')).toBeInTheDocument();

    const glow = screen.getByTestId('gradient-background-glow');
    expect(glow).toHaveClass('gb-pulse');
    expect(glow.style.backgroundImage).toContain('#2563eb');
    expect(glow.style.backgroundImage).toContain('#60a5fa');
    expect(glow.style.backgroundImage).toContain('transparent');
  });

  it('accepts a single color prop and can disable pulsing', () => {
    render(
      <GradientBackground color="#e11d48" pulse={false}>
        <span>Single color</span>
      </GradientBackground>,
    );

    const glow = screen.getByTestId('gradient-background-glow');
    expect(glow).not.toHaveClass('gb-pulse');
    expect(glow.style.backgroundImage).toContain('#e11d48');
    expect(glow.style.backgroundImage).toContain('transparent');
  });
});

describe('FavoriteMealsCarousel', () => {
  it('centers the active meal on a looping horizontal arc and notifies onChange with active index', () => {
    const onChange = jest.fn();
    render(
      <MealImageContext.Provider value={() => []}>
        <FavoriteMealsCarousel meals={sampleMeals} onChange={onChange} />
      </MealImageContext.Provider>,
    );

    const carousel = screen.getByTestId('favorite-meals-carousel');
    expect(carousel).toHaveAttribute('data-interactive');
    expect(screen.queryByTestId('favorite-meals-info')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(0, sampleMeals[0]);

    const item0 = screen.getByTestId('favorite-meal-item-0');
    const item1 = screen.getByTestId('favorite-meal-item-1');
    const item3 = screen.getByTestId('favorite-meal-item-3');
    expect(item0).toHaveAttribute('data-active', 'true');
    expect(item0.style.transform).toContain('rotate(0deg)');
    expect(item0.style.transform).toContain('scale(1.25)');
    expect(item1.style.transform).toContain('rotate(11.7deg)');
    expect(item3.style.transform).toContain('rotate(-11.7deg)');

    // Loops backward from #1 (index 0) to #4 (index 3)
    fireEvent.keyDown(carousel, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(3, sampleMeals[3]);
    expect(screen.getByTestId('favorite-meal-item-3')).toHaveAttribute('data-active', 'true');

    // Loops forward from index 3 back to index 0
    fireEvent.keyDown(carousel, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(0, sampleMeals[0]);

    // Horizontal swipe left advances to index 1
    const makePointer = (type: string, clientX: number) =>
      Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
        clientX,
        clientY: 160,
        button: 0,
        pointerId: 1,
      });
    fireEvent(carousel, makePointer('pointerdown', 240));
    fireEvent(carousel, makePointer('pointermove', 120));
    fireEvent(carousel, makePointer('pointerup', 120));

    expect(onChange).toHaveBeenLastCalledWith(1, sampleMeals[1]);
    expect(screen.getByTestId('favorite-meal-item-1')).toHaveAttribute('data-active', 'true');

    // Jump by clicking another plate on the arc
    fireEvent.click(screen.getByTestId('favorite-meal-item-2'));
    expect(onChange).toHaveBeenLastCalledWith(2, sampleMeals[2]);
    expect(screen.getByTestId('favorite-meal-item-2')).toHaveAttribute('data-active', 'true');
  });

  it('limits displayed meals to the top 20', () => {
    const onChange = jest.fn();
    const manyMeals: CountedMeal[] = Array.from({ length: 28 }, (_, i) => ({
      id: i + 1,
      name: `Meal ${i + 1}`,
      count: 50 - i,
      imageUrl: null,
    }));

    render(
      <MealImageContext.Provider value={() => []}>
        <FavoriteMealsCarousel meals={manyMeals} onChange={onChange} />
      </MealImageContext.Provider>,
    );

    const carousel = screen.getByTestId('favorite-meals-carousel');
    fireEvent.keyDown(carousel, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(19, manyMeals[19]);
    expect(screen.getByTestId('favorite-meal-item-19')).toHaveAttribute('data-active', 'true');
  });

  it('renders an empty state when no meals exist', () => {
    render(
      <MealImageContext.Provider value={() => []}>
        <FavoriteMealsCarousel meals={[]} />
      </MealImageContext.Provider>,
    );

    expect(screen.getByTestId('favorite-meals-empty')).toBeInTheDocument();
  });
});

describe('FavoriteMealsScene', () => {
  it('renders ranked favorite meals full-width and updates scene text via onChange', () => {
    const topSlide = DEMO_RECAP.cards.find((card) => card.category === 'TOP_MEAL')!;
    const summary = buildSummary(
      DEMO_RECAP.cards,
      2026,
      'Kwame Mensah',
      buildHistoryInsights(buildDemoHistory(2026), 2026),
    );

    render(
      <MealImageContext.Provider value={() => []}>
        <FavoriteMealsScene slide={topSlide} summary={summary} onUnlock={jest.fn()} />
      </MealImageContext.Provider>,
    );

    expect(screen.getByTestId('wrapped-scene-top-meal')).toBeInTheDocument();
    expect(
      screen.getByText(/Scroll through your 20 favourite meals of the year/),
    ).toBeInTheDocument();
    expect(screen.getByTestId('favorite-meal-item-0').style.transform).toContain('scale(1.25)');
    expect(screen.getByTestId('favorite-meal-rank')).toHaveTextContent('1');
    expect(screen.getByTestId('favorite-meal-name')).toHaveTextContent('Jollof w/ Grilled Chicken');
    expect(screen.getByTestId('favorite-meal-count')).toHaveTextContent('63 orders');

    fireEvent.click(screen.getByTestId('favorite-meal-item-1'));
    expect(screen.getByTestId('favorite-meal-rank')).toHaveTextContent('2');
    expect(screen.getByTestId('favorite-meal-name')).toHaveTextContent('Waakye');
  });
});
