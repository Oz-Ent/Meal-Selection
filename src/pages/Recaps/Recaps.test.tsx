import type { ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Recaps, RecapCard } from './Recaps';
import type { RecapSlideCard, TasteProfileRecapResponse } from '../../api/Services/TasteProfileServices';

jest.mock('swiper/react', () => ({
  Swiper: ({ children, className }: { children?: ReactNode; className?: string }) => (
    <div data-testid="recap-swiper" className={className}>
      {children}
    </div>
  ),
  SwiperSlide: ({ children, className }: { children?: ReactNode; className?: string }) => (
    <div data-testid="recap-swiper-slide" className={className}>
      {children}
    </div>
  ),
}));

jest.mock('../../components/BottomNavbar/BottomNavbar', () => ({
  BottomNavbar: () => <nav data-testid="bottom-navbar">BottomNavbar</nav>,
}));

let mockRecapData: TasteProfileRecapResponse | undefined = undefined;
let mockRecapLoading = false;
let mockRecapError = false;

jest.mock('../../api/useApiQueries', () => ({
  useTasteProfileRecapQuery: () => ({
    data: mockRecapData,
    isLoading: mockRecapLoading,
    isError: mockRecapError,
  }),
}));

const sampleRecapResponse: TasteProfileRecapResponse = {
  cards: [
    {
      id: 'overview',
      slideOrder: 1,
      category: 'OVERVIEW',
      title: '142 Meals Selected',
      subtitle: 'Office Meal Attendance',
      description: 'You selected 142 meals compared to the office average of 110.',
      rank: 1,
      totalParticipants: 85,
      value: 142,
      unit: 'meals',
      percentile: 2,
      officeAverage: 110,
      metadata: {
        uniqueMeals: 18,
        repeatedMeals: 124,
      },
    },
    {
      id: 'personality',
      slideOrder: 2,
      category: 'PERSONALITY',
      title: 'The Ride-or-Die Diner',
      subtitle: 'Your Taste Personality',
      description: 'When you find perfection, why look elsewhere?',
      rank: 2,
      totalParticipants: 85,
      value: 'Loyalist',
      unit: 'personality',
      percentile: 14,
      officeAverage: null,
      metadata: [
        { type: 'EXPLORER', name: 'Explorer', count: 18, percentage: 21, isUser: false },
        { type: 'LOYALIST', name: 'Loyalist', count: 12, percentage: 14, isUser: true },
      ],
    },
    {
      id: 'top_meal',
      slideOrder: 3,
      category: 'TOP_MEAL',
      title: 'Jollof Rice & Grilled Chicken',
      subtitle: 'Your #1 Most Ordered Meal',
      description: 'You ordered Jollof Rice & Grilled Chicken 48 times.',
      rank: 1,
      totalParticipants: 62,
      value: 48,
      unit: 'orders',
      percentile: null,
      officeAverage: null,
      metadata: [
        {
          id: 12,
          name: 'Jollof Rice & Grilled Chicken',
          count: 48,
          imageUrl: null,
        },
        {
          id: 15,
          name: 'Waakye Special',
          count: 31,
          imageUrl: null,
        },
      ],
    },
    {
      id: 'taste_twin',
      slideOrder: 4,
      category: 'TASTE_TWIN',
      title: 'Your Office Taste Twin is Fritz Adomako',
      subtitle: '88% palate similarity',
      description: 'You and Fritz Adomako share an 88% overlap in meal choices!',
      rank: 1,
      totalParticipants: 84,
      value: 88,
      unit: '%',
      percentile: 88,
      officeAverage: null,
      metadata: {
        userId: 93,
        name: 'Fritz Adomako',
        personalityType: 'HEALTH_CONSCIOUS',
        sharedTopMeal: 'Waakye',
        sharedFavoriteProtein: 'Chicken',
      },
    },
  ],
};

describe('Recaps Page (Multi-Card / Multi-Page Taste Profile Wrapped)', () => {
  beforeEach(() => {
    mockRecapData = sampleRecapResponse;
    mockRecapLoading = false;
    mockRecapError = false;
  });

  it('renders loading indicator while recap data is fetching', () => {
    mockRecapLoading = true;
    render(
      <MemoryRouter>
        <Recaps />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('recap-loading')).toBeInTheDocument();
  });

  it('renders swipable multi-card story deck with peeking cards and navigates through slides', () => {
    render(
      <MemoryRouter>
        <Recaps />
      </MemoryRouter>,
    );

    expect(screen.getByText(/What A Year You've Had/i)).toBeInTheDocument();
    expect(screen.getByTestId('recap-story-deck')).toBeInTheDocument();
    expect(screen.getByTestId('recap-swiper')).toBeInTheDocument();
    expect(screen.getAllByTestId('recap-swiper-slide')).toHaveLength(4);

    // Slide 1 is active (`scale-100 opacity-100`), Slide 2 peeks (`scale-[0.93] opacity-75`)
    const slide1 = screen.getByTestId('recap-slide-overview');
    const slide2 = screen.getByTestId('recap-slide-personality');
    expect(slide1).toHaveAttribute('data-active', 'true');
    expect(slide2).toHaveAttribute('data-active', 'false');

    // Navigate to Slide 2 via progress segment
    fireEvent.click(screen.getByTestId('recap-progress-segment-1'));
    expect(slide2).toHaveAttribute('data-active', 'true');

    // Jump directly to Slide 4 (Taste Twin) via progress bar segment
    fireEvent.click(screen.getByTestId('recap-progress-segment-3'));
    const slide4 = screen.getByTestId('recap-slide-taste_twin');
    expect(slide4).toHaveAttribute('data-active', 'true');
  });

  it('renders story deck with progress bar segments and interactive slide controls', () => {
    render(
      <MemoryRouter>
        <Recaps />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('recap-story-deck')).toBeInTheDocument();
    expect(screen.getByTestId('recap-progress-segment-0')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('recap-progress-segment-1')).toHaveAttribute('aria-selected', 'false');

    // Clicking segment updates active segment
    fireEvent.click(screen.getByTestId('recap-progress-segment-1'));
    expect(screen.getByTestId('recap-progress-segment-1')).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByTestId('recap-progress-segment-0')).toHaveAttribute('aria-selected', 'false');
  });

  it('auto-scrolls with time and ends at the final slide', () => {
    jest.useFakeTimers();
    try {
      render(
        <MemoryRouter>
          <Recaps />
        </MemoryRouter>,
      );

      expect(screen.getByTestId('recap-progress-segment-0')).toHaveAttribute('aria-selected', 'true');

      // Advance by 4500ms
      act(() => {
        jest.advanceTimersByTime(4500);
      });
      expect(screen.getByTestId('recap-progress-segment-1')).toHaveAttribute('aria-selected', 'true');

      // Advance to slide 2
      act(() => {
        jest.advanceTimersByTime(4500);
      });
      expect(screen.getByTestId('recap-progress-segment-2')).toHaveAttribute('aria-selected', 'true');

      // Advance to final slide (index 3)
      act(() => {
        jest.advanceTimersByTime(4500);
      });
      expect(screen.getByTestId('recap-progress-segment-3')).toHaveAttribute('aria-selected', 'true');

      // Advancing further keeps it at the final slide (auto scroll ends)
      act(() => {
        jest.advanceTimersByTime(9000);
      });
      expect(screen.getByTestId('recap-progress-segment-3')).toHaveAttribute('aria-selected', 'true');
    } finally {
      jest.useRealTimers();
    }
  });

  it('supports custom colors prop on RecapCard', () => {
    render(
      <RecapCard
        slide={sampleRecapResponse.cards[0]}
        index={0}
        totalSlides={4}
        isActive
        colors={{
          gradient: 'from-pink-600 to-purple-900',
          badgeBg: 'bg-pink-500/20 text-pink-100 border-pink-300/30',
          label: 'Custom Highlight',
        }}
      />,
    );

    const card = screen.getByTestId('recap-slide-overview');
    expect(card).toHaveClass('from-pink-600');
    expect(screen.getByText('Custom Highlight')).toBeInTheDocument();
  });

  it('properly applies the main color for each personality on the personality card and badge', () => {
    const personalityTests = [
      { personality: 'EXPLORER', expectedColor: '#0284c7' }, // blue
      { personality: 'SPICE_CHASER', expectedColor: '#dc2626' }, // red
      { personality: 'LOYALIST', expectedColor: '#E7B766' }, // gold
      { personality: 'HEALTH_CONSCIOUS', expectedColor: '#dc2626' }, // red
      { personality: 'HEAVY_EATER', expectedColor: '#16a34a' }, // green
      { personality: 'PROTEIN_LOVER', expectedColor: '#16a34a' }, // green
      { personality: 'COMFORT_SEEKER', expectedColor: '#7c3aed' }, // purple
      { personality: 'BALANCED', expectedColor: '#0284c7' }, // blue
    ];

    for (const { personality, expectedColor } of personalityTests) {
      const { unmount } = render(
        <RecapCard
          slide={{
            id: `personality-${personality}`,
            slideOrder: 2,
            category: 'PERSONALITY',
            title: personality,
            subtitle: 'Your Taste Personality',
            description: 'Personality description',
            rank: null,
            totalParticipants: 10,
            value: personality,
            unit: '',
            percentile: null,
            officeAverage: null,
          }}
          isActive
        />,
      );

      const badge = screen.getByTestId('recap-personality-badge');
      expect(badge).toHaveAttribute('data-personality-color', expectedColor);

      unmount();
    }
  });

  it('renders TopMealBadge with gold ring and centered inset meal image from metadata array and extracts TasteTwin initials from metadata.name', () => {
    const topMealSlide: RecapSlideCard = {
      id: 'slide-top-meal',
      slideOrder: 3,
      category: 'TOP_MEAL',
      title: 'Waakye',
      subtitle: 'You ordered Waakye 26 times — #9 among 55 office fans!',
      description: 'It accounted for 13% of all your meals in 2026.',
      rank: 9,
      totalParticipants: 55,
      value: 26,
      unit: 'orders',
      percentile: null,
      officeAverage: null,
      metadata: [
        {
          id: 83,
          name: 'Waakye',
          count: 26,
          imageUrl:
            'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/meals/waakye.webp',
        },
        {
          id: 67,
          name: 'Fufu with Goat Light Soup',
          count: 19,
          imageUrl:
            'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/meals/fufusoup.webp',
        },
      ],
    };

    const { unmount } = render(<RecapCard slide={topMealSlide} isActive />);

    const badge = screen.getByTestId('recap-top-meal-badge');
    expect(badge).toBeInTheDocument();

    const goldRingImg = screen.getByAltText('Gold Ring Frame');
    expect(goldRingImg).toBeInTheDocument();

    const imageContainer = screen.getByTestId('recap-top-meal-image-container');
    expect(imageContainer).toBeInTheDocument();
    expect(imageContainer).toHaveClass('absolute', 'inset-[6%]', 'rounded-full');

    const mealImg = screen.getByAltText('Waakye');
    expect(mealImg).toBeInTheDocument();
    expect(mealImg).toHaveAttribute(
      'src',
      'https://rqjzrmhpyhuzbgcxeuhc.supabase.co/storage/v1/object/public/MealAppImages/meals/waakye.webp',
    );
    expect(screen.getByText('Fufu with Goat Light Soup')).toBeInTheDocument();
    expect(screen.getByText('19')).toBeInTheDocument();

    unmount();

    // Taste Twin initials come directly from metadata.name (e.g. "Fritz Adomako" -> "FA")
    render(
      <RecapCard
        slide={{
          id: 'slide-taste-twin',
          slideOrder: 10,
          category: 'TASTE_TWIN',
          title: 'Your Office Taste Twin is Fritz Adomako',
          subtitle: '83% palate similarity · You both love Waakye',
          description: 'Matched across your top meals, protein picks, and lunch habits.',
          rank: 1,
          totalParticipants: 57,
          value: 83,
          unit: '%',
          percentile: 83,
          officeAverage: null,
          metadata: {
            userId: 93,
            name: 'Fritz Adomako',
            personalityType: 'HEALTH_CONSCIOUS',
            sharedTopMeal: 'Waakye',
            sharedFavoriteProtein: 'Chicken',
          },
        }}
        isActive
      />,
    );

    expect(screen.getByText('FA')).toBeInTheDocument();
    expect(screen.getByAltText('Taste twin: Fritz Adomako')).toBeInTheDocument();
  });

  it('renders Loyalty.webp on new badge cards, leaves chart/data cards like PERSONALITY_MAP blank, and shows empty state when cards are empty', () => {
    const newBadgeCategories = [
      { category: 'OFFICE_CROWN' as const, label: 'Office Crown badge' },
      { category: 'PROTEIN_CHAMPION' as const, label: 'Protein Champion badge' },
      { category: 'CONTRARIAN' as const, label: 'Hidden Gem badge' },
      { category: 'TASTE_OPPOSITE' as const, label: 'Palate Opposite badge' },
    ];

    for (const { category, label } of newBadgeCategories) {
      const { unmount } = render(
        <RecapCard
          slide={{
            id: `slide-${category}`,
            slideOrder: 1,
            category,
            title: `${category} Title`,
            subtitle: `${category} Subtitle`,
            description: 'Description',
            rank: 1,
            totalParticipants: 50,
            value: 10,
            unit: 'items',
            percentile: category === 'PROTEIN_CHAMPION' ? 4 : null,
            officeAverage: null,
          }}
          isActive
        />,
      );

      expect(screen.getByAltText(label)).toBeInTheDocument();
      if (category === 'PROTEIN_CHAMPION') {
        expect(screen.getByText('Top 4% in the office')).toBeInTheDocument();
      }
      unmount();
    }

    // PERSONALITY_MAP (chart/data field) leaves central badge graphic blank
    const { unmount: unmountMap } = render(
      <RecapCard
        slide={{
          id: 'slide-personality-map',
          slideOrder: 3,
          category: 'PERSONALITY_MAP',
          title: 'The 2026 Office Palate Map',
          subtitle: 'Explorers lead the office',
          description: 'Breakdown across colleagues',
          rank: 1,
          totalParticipants: 50,
          value: 4,
          unit: 'personalities',
          percentile: 18,
          officeAverage: null,
        }}
        isActive
      />,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText('18% of the office')).toBeInTheDocument();
    unmountMap();

    // Zero-meal users with cards: [] render empty state instead of synthetic fallback cards
    mockRecapData = {
      message: 'No meals selected',
      cards: [],
    };
    render(
      <MemoryRouter>
        <Recaps />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('recap-empty-state')).toBeInTheDocument();
  });
});
