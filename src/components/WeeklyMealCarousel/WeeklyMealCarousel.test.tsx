import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WeeklyMealCarousel, type CarouselMealItem } from './WeeklyMealCarousel';

jest.mock('swiper/react', () => ({
  Swiper: ({ children, className }: { children?: ReactNode; className?: string }) => (
    <div data-testid="swiper-carousel" className={className}>
      {children}
    </div>
  ),
  SwiperSlide: ({ children, className }: { children?: ReactNode; className?: string }) => (
    <div data-testid="swiper-slide" className={className}>
      {children}
    </div>
  ),
}));

const sampleItems: CarouselMealItem[] = [
  {
    day: 'Today',
    dayName: 'Monday',
    mealName: 'Indomie Noodles Fried Egg And Sausages- Chopped Kpakpo Shito',
    imageUrl: '/images/indomie.jpg',
    hasSelection: true,
    isUnavailable: false,
    isHoliday: false,
    isToday: true,
  },
  {
    day: 'Tuesday',
    dayName: 'Tuesday',
    mealName: 'Assorted Fried Rice With Chicken Wings',
    imageUrl: '/images/fried-rice.jpg',
    hasSelection: true,
    isUnavailable: false,
    isHoliday: false,
    isToday: false,
  },
  {
    day: 'Wednesday',
    dayName: 'Wednesday',
    mealName: 'Chicken Wrap With Fries And Chicken Wings',
    imageUrl: '',
    hasSelection: true,
    isUnavailable: false,
    isHoliday: false,
    isToday: false,
  },
  {
    day: 'Thursday',
    dayName: 'Thursday',
    mealName: 'Unavailable',
    imageUrl: '',
    hasSelection: true,
    isUnavailable: true,
    isHoliday: false,
    isToday: false,
  },
  {
    day: 'Friday',
    dayName: 'Friday',
    mealName: 'Holiday',
    imageUrl: '',
    hasSelection: true,
    isUnavailable: false,
    isHoliday: true,
    isToday: false,
  },
];

describe('WeeklyMealCarousel Component', () => {
  it('renders swipable carousel slides with surface cards', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={0} />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('swiper-carousel')).toBeInTheDocument();
    expect(screen.getAllByTestId('swiper-slide')).toHaveLength(5);
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Tuesday')).toBeInTheDocument();
    expect(
      screen.getByText('Indomie Noodles Fried Egg And Sausages- Chopped Kpakpo Shito'),
    ).toBeInTheDocument();
  });

  it('triggers onEdit callback with clicked card index', () => {
    const handleEdit = jest.fn();
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={0} onEdit={handleEdit} />
      </MemoryRouter>,
    );

    const tuesdayCard = screen.getByText('Tuesday').closest('article');
    expect(tuesdayCard).not.toBeNull();
    tuesdayCard?.click();

    expect(handleEdit).toHaveBeenCalledWith(1);
  });

  it('renders unavailable webp icon for unavailable days', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={0} />
      </MemoryRouter>,
    );

    const unavailableImg = screen.getByAltText('Unavailable');
    expect(unavailableImg).toBeInTheDocument();
    expect(unavailableImg).toHaveAttribute('src');
  });

  it('renders CalendarBadge for holiday days', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={0} />
      </MemoryRouter>,
    );

    const holidayCalendarBadge = screen.getByAltText('Calendar Date');
    expect(holidayCalendarBadge).toBeInTheDocument();
  });

  it('stretches the first card width when it is active (index 0)', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={0} />
      </MemoryRouter>,
    );

    const firstCard = screen.getByTestId('carousel-card-0');
    expect(firstCard).toHaveAttribute('data-is-stretched', 'true');
    expect(firstCard).toHaveClass('w-[calc(100%+1.25rem)]', '-ml-5', 'sm:w-[calc(100%+1.75rem)]', 'sm:-ml-7');
  });

  it('does not stretch the first card width when it is inactive', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={1} />
      </MemoryRouter>,
    );

    const firstCard = screen.getByTestId('carousel-card-0');
    expect(firstCard).toHaveAttribute('data-is-stretched', 'false');
    expect(firstCard).toHaveClass('w-full');
    expect(firstCard).not.toHaveClass('-ml-5');
  });

  it('keeps middle cards normal width when they are active', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={2} />
      </MemoryRouter>,
    );

    const middleCard = screen.getByTestId('carousel-card-2');
    expect(middleCard).toHaveAttribute('data-is-stretched', 'false');
    expect(middleCard).toHaveClass('w-full');
    expect(middleCard).not.toHaveClass('-ml-5');
  });

  it('stretches the final card width when it is active', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={sampleItems} defaultIndex={4} />
      </MemoryRouter>,
    );

    const lastCard = screen.getByTestId('carousel-card-4');
    expect(lastCard).toHaveAttribute('data-is-stretched', 'true');
    expect(lastCard).toHaveClass('w-[calc(100%+1.25rem)]', 'sm:w-[calc(100%+1.75rem)]');
    expect(lastCard).not.toHaveClass('-ml-5');
  });

  it('keeps card at normal width without stretching when there is only one item', () => {
    render(
      <MemoryRouter>
        <WeeklyMealCarousel items={[sampleItems[0]]} defaultIndex={0} />
      </MemoryRouter>,
    );

    const onlyCard = screen.getByTestId('carousel-card-0');
    expect(onlyCard).toHaveAttribute('data-is-stretched', 'false');
    expect(onlyCard).toHaveClass('w-full');
    expect(onlyCard).not.toHaveClass('-ml-5');
  });
});
