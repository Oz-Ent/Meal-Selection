import { render, screen, fireEvent } from '@testing-library/react';
import { MealSelectionView } from './MealSelectionView';
import type { MenuDay, MenuDayMeal } from '../../api/Services/MenuServices';
import type { HolidayItem } from '../../api/Services/HolidayServices';

jest.mock('../../api/useApiQueries', () => ({
  useMealDetailsQuery: () => ({ data: null, isPending: false, isError: false }),
}));

const mockMenuDays: MenuDay[] = [
  { id: 1, day: 'MONDAY' },
  { id: 2, day: 'TUESDAY' },
];

const mockMenuDayMeals: MenuDayMeal[] = [
  {
    id: 101,
    menuDayId: 1,
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    meal: {
      id: 1,
      name: 'Banku & Tilapia',
      imagePath: 'banku.png',
      foodCode: 'BT1',
      calories: 550,
      description: 'Delicious Banku',
    },
  },
  {
    id: 102,
    menuDayId: 1,
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    meal: {
      id: 2,
      name: 'Jollof Rice',
      imagePath: 'jollof.png',
      foodCode: 'JR1',
      calories: 600,
      description: 'Spicy Jollof',
    },
  },
  {
    id: 201,
    menuDayId: 2,
    isActive: true,
    createdAt: '2026-01-01',
    updatedAt: '2026-01-01',
    meal: {
      id: 3,
      name: 'Fried Rice & Chicken',
      imagePath: 'friedrice.png',
      foodCode: 'FR1',
      calories: 650,
      description: 'Golden Fried Rice',
    },
  },
];

const mockHolidays: HolidayItem[] = [
  {
    id: 1,
    title: 'Independence Day',
    date: '2026-03-06',
    dayName: 'TUESDAY',
    source: 'PUBLIC',
    isCompany: false,
  },
];

describe('MealSelectionView Component', () => {
  it('renders dishes and Unavailable option without a user-selectable Holiday option', () => {
    const handleSelectionChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
      />,
    );

    expect(screen.getByText('Banku & Tilapia')).toBeInTheDocument();
    expect(screen.getByText('Jollof Rice')).toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /Holiday/i })).not.toBeInTheDocument();
    expect(screen.queryByText('Holiday')).not.toBeInTheDocument();
  });

  it('hides other options (Unavailable) when showOtherOptions is false', () => {
    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={jest.fn()}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
        showOtherOptions={false}
      />,
    );

    expect(screen.getByText('Banku & Tilapia')).toBeInTheDocument();
    expect(screen.getByText('Jollof Rice')).toBeInTheDocument();
    expect(screen.queryByText('Unavailable')).not.toBeInTheDocument();
    expect(screen.queryByText('Holiday')).not.toBeInTheDocument();
    expect(screen.queryByText('Other options')).not.toBeInTheDocument();
  });

  it('selects a dish when clicked and toggles off when clicked again', () => {
    const handleSelectionChange = jest.fn();

    const { rerender } = render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
      />,
    );

    const bankuRadio = screen.getByRole('radio', { name: /Banku & Tilapia/i });
    fireEvent.click(bankuRadio);
    expect(handleSelectionChange).toHaveBeenCalledWith(1, 101);

    // Rerender with Banku selected
    rerender(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 1: 101 }}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
      />,
    );

    // Clicking again deselects
    fireEvent.click(bankuRadio);
    expect(handleSelectionChange).toHaveBeenCalledWith(1, undefined);
  });

  it('selects Unavailable option and does not expose Holiday selection', () => {
    const handleSelectionChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
      />,
    );

    const unavailableRadio = screen.getByRole('radio', { name: /Unavailable/i });
    fireEvent.click(unavailableRadio);
    expect(handleSelectionChange).toHaveBeenCalledWith(1, 'UNAVAILABLE');
    expect(screen.queryByRole('radio', { name: /Holiday/i })).not.toBeInTheDocument();
  });

  it('navigates to next and previous days', () => {
    const handleDayIndexChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={jest.fn()}
        currentDayIndex={0}
        onDayIndexChange={handleDayIndexChange}
      />,
    );

    const nextBtn = screen.getByRole('button', { name: 'Next' });
    fireEvent.click(nextBtn);
    expect(handleDayIndexChange).toHaveBeenCalledWith(1);
  });

  it('calls onClearAllSelections and triggers toast when clear all button is clicked', () => {
    const handleClearAllSelections = jest.fn();
    const handleToast = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 1: 101, 2: 201 }}
        onSelectionChange={jest.fn()}
        onClearAllSelections={handleClearAllSelections}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
        onToast={handleToast}
      />,
    );

    const clearBtn = screen.getByRole('button', { name: 'Clear all selections' });
    fireEvent.click(clearBtn);

    expect(handleClearAllSelections).toHaveBeenCalledTimes(1);
    expect(handleToast).toHaveBeenCalledWith('success', 'All choices have been cleared.');
  });

  it('shows holiday banner and disables selection on auto-marked holiday days', () => {
    const handleSelectionChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 2: 'HOLIDAY' }}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={1} // Tuesday has holiday
        onDayIndexChange={jest.fn()}
        weeklyHolidays={mockHolidays}
      />,
    );

    expect(screen.getAllByText('Independence Day').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Public Holiday')).toBeInTheDocument();

    const friedRiceRadio = screen.getByRole('radio', { name: /Fried Rice & Chicken/i });
    expect(friedRiceRadio).toBeDisabled();

    const unavailableRadio = screen.getByRole('radio', { name: /Unavailable/i });
    expect(unavailableRadio).toBeDisabled();

    fireEvent.click(friedRiceRadio);
    fireEvent.click(unavailableRadio);
    expect(handleSelectionChange).not.toHaveBeenCalled();
  });

  it('preserves endpoint-determined holiday days when clearing all selections without custom clear handler', () => {
    const handleSelectionChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 1: 101, 2: 'HOLIDAY' }}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
        weeklyHolidays={mockHolidays}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Clear all selections' }));

    expect(handleSelectionChange).toHaveBeenCalledWith(1, undefined);
    expect(handleSelectionChange).not.toHaveBeenCalledWith(2, undefined);
  });

  it('shows past day locked banner and disables selection on past days', () => {
    const handleSelectionChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 1: 'UNAVAILABLE' }}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
        pastDayIds={[1]}
      />,
    );

    expect(screen.getByText('Past Day')).toBeInTheDocument();
    expect(screen.getByText('Locked')).toBeInTheDocument();
    expect(screen.getByText(/This day has passed. Selections for this day cannot be modified./i)).toBeInTheDocument();

    const bankuRadio = screen.getByRole('radio', { name: /Banku & Tilapia/i });
    expect(bankuRadio).toBeDisabled();

    const unavailableRadio = screen.getByRole('radio', { name: /Unavailable/i });
    expect(unavailableRadio).toBeDisabled();
  });

  it('shows Closed for Today banner and 10 AM message when current day is closed', () => {
    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 1: 'UNAVAILABLE' }}
        onSelectionChange={jest.fn()}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
        pastDayIds={[1]}
        todayDayId={1}
      />,
    );

    expect(screen.getByText('Closed for Today')).toBeInTheDocument();
    expect(screen.getByText('Locked')).toBeInTheDocument();
    expect(
      screen.getByText(/Meal selection for today closed at 10:00 AM. Selections cannot be modified./i),
    ).toBeInTheDocument();
  });

  it('shows closed schedule banner and disables selection when isScheduleClosed is true', () => {

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={jest.fn()}
        currentDayIndex={0}
        onDayIndexChange={jest.fn()}
        isScheduleClosed={true}
        closedMessage="Meal selection for this week is closed."
      />,
    );

    expect(screen.getByText('Meal Selection Closed')).toBeInTheDocument();
    expect(screen.getByText('Meal selection for this week is closed.')).toBeInTheDocument();

    const bankuRadio = screen.getByRole('radio', { name: /Banku & Tilapia/i });
    expect(bankuRadio).toBeDisabled();
  });

  it('respects 1-based startingIndex prop (Monday=1, Tuesday=2) and overrides today default', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T12:00:00Z')); // Tuesday (day 2)

    // Parent passes startingIndex={1} -> Monday overrides today's Tuesday
    const { rerender } = render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={jest.fn()}
        startingIndex={1}
      />,
    );

    expect(screen.getByText('Monday')).toBeInTheDocument();
    expect(screen.getByText('Banku & Tilapia')).toBeInTheDocument();

    // Parent passes startingIndex={2} -> Tuesday
    rerender(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={jest.fn()}
        startingIndex={2}
      />,
    );

    expect(screen.getByText('Tuesday')).toBeInTheDocument();
    expect(screen.getByText('Fried Rice & Chicken')).toBeInTheDocument();

    jest.useRealTimers();
  });

  it('defaults to today weekday (Monday=1, Tuesday=2, etc.) when startingIndex is omitted', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-01T12:00:00Z')); // Tuesday -> 2

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{}}
        onSelectionChange={jest.fn()}
      />,
    );

    expect(screen.getByText('Tuesday')).toBeInTheDocument();
    expect(screen.getByText('Fried Rice & Chicken')).toBeInTheDocument();

    jest.useRealTimers();
  });

  it('does not disable selection or render holiday banner when holiday is overridden (isIgnored: true) or stale', () => {
    const handleSelectionChange = jest.fn();

    render(
      <MealSelectionView
        menuDays={mockMenuDays}
        menuDayMeals={mockMenuDayMeals}
        selections={{ 2: 'HOLIDAY' }}
        onSelectionChange={handleSelectionChange}
        currentDayIndex={1}
        weeklyHolidays={[
          {
            ...mockHolidays[0],
            isOverridden: true,
            isIgnored: true,
          },
        ]}
      />,
    );

    expect(screen.queryByText('Public Holiday')).not.toBeInTheDocument();
    const friedRiceRadio = screen.getByRole('radio', { name: /Fried Rice & Chicken/i });
    expect(friedRiceRadio).not.toBeDisabled();

    fireEvent.click(friedRiceRadio);
    expect(handleSelectionChange).toHaveBeenCalledWith(2, 201);
  });
});


