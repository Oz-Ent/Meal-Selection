import type { ReactNode } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserActivities } from './Activities';

// Mock Lucide icons
jest.mock('lucide-react', () => {
  const actual = jest.requireActual('lucide-react');
  return {
    __esModule: true,
    ...actual,
    ArrowRight: () => <span data-testid="icon-arrow-right" />,
    LogOut: () => <span data-testid="icon-logout" />,
    Check: () => <span data-testid="icon-check" />,
    ChevronRight: () => <span data-testid="icon-chevron-right" />,
    Search: () => <span data-testid="icon-search" />,
    Pencil: () => <span data-testid="icon-pencil" />,
    Loader2: () => <span data-testid="icon-loader" />,
    LoaderCircle: () => <span data-testid="icon-loader-circle" />,
  };
});

// Mock Swiper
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

jest.mock('swiper/modules', () => ({
  Pagination: jest.fn(),
}));

// Mock bottom navbar
jest.mock('../../components/BottomNavbar/BottomNavbar', () => ({
  BottomNavbar: () => <nav data-testid="bottom-navbar">BottomNavbar</nav>,
}));

// Mock auth
const mockAuth = {
  profile: {
    user: {
      id: 10,
      name: 'John Doe',
      email: 'john@example.com',
      roleId: 1,
      roleName: 'employee',
    },
    availability: {
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    },
  },
  token: 'mock-token',
  refreshToken: 'mock-refresh',
  login: jest.fn(),
  logout: jest.fn(),
};

jest.mock('../Auth/useAuth/useAuth', () => ({
  useAuth: () => mockAuth,
}));

// Mock API queries
let mockWeeklySelectionsData: unknown = null;
let mockWeeklySelectionsLoading = false;
const mockUsersData: { id: number; name: string; email: string }[] = [
  { id: 1, name: 'Alice Smith', email: 'alice@example.com' },
  { id: 2, name: 'Bob Jones', email: 'bob@example.com' },
];
const mockAutoSelectMutateAsync = jest.fn();
const mockCreateMealSelectionsMutateAsync = jest.fn();

jest.mock('../../api/useApiQueries', () => ({
  useWeeklySelectionsQuery: () => ({
    data: mockWeeklySelectionsData,
    isLoading: mockWeeklySelectionsLoading,
    isError: false,
  }),
  useUsersQuery: () => ({
    data: mockUsersData,
    isLoading: false,
    isError: false,
  }),
  useWeekScheduleQuery: () => ({
    data: { id: 7, menu: { id: 42, title: 'Standard Menu' }, status: 'ACTIVE' },
    isLoading: false,
  }),
  useMenuDaysQuery: () => ({
    data: [
      { id: 1, day: 'MONDAY' },
      { id: 2, day: 'TUESDAY' },
      { id: 3, day: 'WEDNESDAY' },
      { id: 4, day: 'THURSDAY' },
      { id: 5, day: 'FRIDAY' },
    ],
    isLoading: false,
  }),
  useMenuMealsQuery: () => ({
    data: [
      {
        id: 101,
        menuDayId: 1,
        isActive: true,
        meal: { id: 1, name: 'Jollof Rice', imagePath: null, calories: 600 },
      },
      {
        id: 102,
        menuDayId: 2,
        isActive: true,
        meal: { id: 2, name: 'Waakye', imagePath: null, calories: 650 },
      },
    ],
    isLoading: false,
  }),
  useWeeklyHolidaysQuery: () => ({
    data: [],
    isLoading: false,
  }),
  useAutoSelectMutation: () => ({
    mutateAsync: mockAutoSelectMutateAsync,
    isPending: false,
  }),
  useCreateMealSelectionsMutation: () => ({
    mutateAsync: mockCreateMealSelectionsMutateAsync,
    isPending: false,
  }),
}));

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

describe('UserActivities Banner and Page Component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockWeeklySelectionsData = null;
    mockWeeklySelectionsLoading = false;
    mockAutoSelectMutateAsync.mockResolvedValue({
      mealSelections: {
        MONDAY: { dayMealId: 101, mealID: 1, mealName: 'Jollof Rice', selectionType: 'MEAL' },
        TUESDAY: { dayMealId: 102, mealID: 2, mealName: 'Waakye', selectionType: 'MEAL' },
      },
    });
    mockCreateMealSelectionsMutateAsync.mockResolvedValue({ count: 5 });
  });

  it('renders carousel loading progress indicator when selections are loading', () => {
    mockWeeklySelectionsLoading = true;

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    expect(screen.getByTestId('carousel-loading-indicator')).toBeInTheDocument();
    expect(screen.getByText('Loading your selections...')).toBeInTheDocument();
    expect(screen.queryByText('Time To Plan Your Week!!')).not.toBeInTheDocument();
    expect(screen.queryByTestId('swiper-carousel')).not.toBeInTheDocument();
  });

  it('renders "Time To Plan Your Week!!" banner when user has no meal selections', () => {
    mockWeeklySelectionsData = null;

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    expect(screen.getByText('Time To Plan Your Week!!')).toBeInTheDocument();
    expect(screen.getByTestId('plan-week-wrapper')).toHaveClass('px-4', 'py-2', 'sm:px-6');
    expect(
      screen.getByText('Choose your meals for the upcoming week before the window closes.')
    ).toBeInTheDocument();
    expect(screen.queryByTestId('swiper-carousel')).not.toBeInTheDocument();
  });

  it('renders "Time To Plan Your Week!!" banner when selections object is empty', () => {
    mockWeeklySelectionsData = { mealSelections: {} };

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    expect(screen.getByText('Time To Plan Your Week!!')).toBeInTheDocument();
    expect(screen.queryByTestId('swiper-carousel')).not.toBeInTheDocument();
  });

  it('renders Dark Carousel Banner when user HAS meal selections (object format)', () => {
    mockWeeklySelectionsData = {
      mealSelections: {
        MONDAY: {
          id: 101,
          mealName: 'Jollof Rice with Grilled Chicken',
          mealImagePath: '/images/jollof.jpg',
          selectionType: 'MEAL',
        },
        TUESDAY: {
          id: 102,
          mealName: 'Waakye Deluxe',
          mealImagePath: '/images/waakye.jpg',
          selectionType: 'MEAL',
        },
        WEDNESDAY: {
          id: 103,
          mealName: 'Unavailable',
          selectionType: 'UNAVAILABLE',
        },
      },
    };

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    // Should NOT render the planning banner
    expect(screen.queryByText('Time To Plan Your Week!!')).not.toBeInTheDocument();

    // Should render the carousel and carousel items
    expect(screen.getByTestId('swiper-carousel')).toBeInTheDocument();
    expect(screen.getByText('Jollof Rice with Grilled Chicken')).toBeInTheDocument();
    expect(screen.getByText('Waakye Deluxe')).toBeInTheDocument();
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });

  it('renders Dark Carousel Banner when user HAS meal selections (array format)', () => {
    mockWeeklySelectionsData = [
      {
        id: 201,
        menuDay: { day: 'MONDAY' },
        dayMeal: { meal: { name: 'Fried Rice & Fish', imagePath: '/images/fried-rice.jpg' } },
        selectionType: 'MEAL',
      },
      {
        id: 202,
        menuDay: { day: 'THURSDAY' },
        selectionType: 'HOLIDAY',
      },
    ];

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    expect(screen.queryByText('Time To Plan Your Week!!')).not.toBeInTheDocument();
    expect(screen.getByTestId('swiper-carousel')).toBeInTheDocument();
    expect(screen.getByText('Fried Rice & Fish')).toBeInTheDocument();
    expect(screen.getByText('Holiday')).toBeInTheDocument();
  });

  it('opens meal selection choice modal with gradient Auto Select button on the same line as Select meals', () => {
    mockWeeklySelectionsData = null;

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    const banner = screen.getByText('Time To Plan Your Week!!').closest('div');
    expect(banner).toBeInTheDocument();
    fireEvent.click(banner!);

    // Modal options and Auto Select gradient button should appear
    expect(screen.getByText('Select meals')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Auto Select/i })).toBeInTheDocument();
    expect(screen.getByText('For yourself')).toBeInTheDocument();
    expect(screen.getByText('For another user')).toBeInTheDocument();
  });

  it('runs autoSelect with menuId, opens Confirm Meals modal with Edit Meals button, and passes selections to /select-meal on Edit', async () => {
    mockWeeklySelectionsData = null;

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Time To Plan Your Week!!').closest('div')!);

    const autoSelectBtn = screen.getByRole('button', { name: /Auto Select/i });
    fireEvent.click(autoSelectBtn);

    await waitFor(() => {
      expect(mockAutoSelectMutateAsync).toHaveBeenCalledWith(42);
    });

    // Confirm modal should open with chosen meals and Edit Meals button
    expect(await screen.findByText('Confirm Meals')).toBeInTheDocument();
    expect(screen.getByText('Jollof Rice')).toBeInTheDocument();
    expect(screen.getByText('Waakye')).toBeInTheDocument();

    const editBtn = screen.getByRole('button', { name: /edit selections/i });
    expect(editBtn).toBeInTheDocument();
    fireEvent.click(editBtn);

    expect(mockNavigate).toHaveBeenCalledWith(
      '/select-meal',
      expect.objectContaining({
        state: expect.objectContaining({
          initialSelections: expect.objectContaining({
            1: 101,
            2: 102,
          }),
        }),
      }),
    );
  });

  it('navigates to /select-meal when "For yourself" is clicked', () => {
    mockWeeklySelectionsData = null;

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Time To Plan Your Week!!').closest('div')!);
    fireEvent.click(screen.getByText('For yourself'));

    expect(mockNavigate).toHaveBeenCalledWith('/select-meal');
  });

  it('navigates to /preset-meals when Preset Meals card is clicked', () => {
    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('Preset Meals').closest('button')!);
    expect(mockNavigate).toHaveBeenCalledWith('/preset-meals');
  });

  it('opens logout confirmation modal when logout button is clicked', () => {
    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    const logoutButton = screen.getByRole('button', { name: /sign out/i });
    expect(logoutButton).toBeInTheDocument();
    fireEvent.click(logoutButton);

    expect(screen.getByText(/Sign Out of Account\?/i)).toBeInTheDocument();
  });

  it('shows day name for Monday instead of "Today" when current date is a weekend', () => {
    // 2026-08-29 is Saturday
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-08-29T12:00:00Z'));

    mockWeeklySelectionsData = {
      mealSelections: {
        MONDAY: {
          id: 101,
          mealName: 'Jollof Rice with Chicken',
          selectionType: 'MEAL',
        },
      },
    };

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    expect(screen.getByText('Monday')).toBeInTheDocument();
    expect(screen.queryByText('Today')).not.toBeInTheDocument();

    jest.useRealTimers();
  });

  it('shows "Today" only for the matching weekday when current date is a weekday', () => {
    // 2026-08-26 is Wednesday
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-08-26T12:00:00Z'));

    mockWeeklySelectionsData = {
      mealSelections: {
        MONDAY: {
          id: 101,
          mealName: 'Monday Jollof',
          selectionType: 'MEAL',
        },
        WEDNESDAY: {
          id: 103,
          mealName: 'Wednesday Rice',
          selectionType: 'MEAL',
        },
      },
    };

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>
    );

    expect(screen.getByText('Monday')).toBeInTheDocument();
    expect(screen.getByText('Today')).toBeInTheDocument();
    expect(screen.getByText('Tuesday')).toBeInTheDocument();
    expect(screen.getByText('Thursday')).toBeInTheDocument();
    expect(screen.getByText('Friday')).toBeInTheDocument();

    jest.useRealTimers();
  });

  it('navigates to /select-meal with 1-based startingIndex (Thursday = 4) when Thursday carousel card is tapped', () => {
    mockWeeklySelectionsData = {
      mealSelections: {
        MONDAY: { id: 101, mealName: 'Monday Jollof', selectionType: 'MEAL' },
        THURSDAY: { id: 104, mealName: 'Thursday Banku', selectionType: 'MEAL' },
      },
    };

    render(
      <MemoryRouter>
        <UserActivities />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByText('Thursday Banku').closest('article')!);

    expect(mockNavigate).toHaveBeenCalledWith('/select-meal', {
      state: { startingIndex: 4 },
    });
  });
});
