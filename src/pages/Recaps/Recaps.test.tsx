import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Recaps, RecapCard } from './Recaps';
import { RecapsHub } from './RecapsHub';
import type { RecapSlideCard, TasteProfileRecapResponse } from '../../api/Services/TasteProfileServices';

jest.mock('../../components/BottomNavbar/BottomNavbar', () => ({
  BottomNavbar: () => <nav data-testid="bottom-navbar">BottomNavbar</nav>,
}));

// jsdom has no canvas; the scratch card falls back to its reveal button
beforeAll(() => {
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

let mockRecapData: TasteProfileRecapResponse | undefined = undefined;
let mockRecapLoading = false;
let mockRecapError = false;
let lastRequestedRecapYear: number | undefined = undefined;

jest.mock('../../api/useApiQueries', () => ({
  useMealsQuery: () => ({
    data: {
      message: 'ok',
      meals: [
        {
          id: 12,
          name: 'Jollof Rice & Grilled Chicken',
          imagePath: 'https://example.supabase.co/meals/jollofgrilledchicken.webp',
          isActive: true,
        },
        { id: 15, name: 'Waakye', imagePath: 'https://example.supabase.co/meals/waakye.webp', isActive: true },
      ],
    },
  }),
  useYearMealHistoryQuery: () => ({ data: undefined, isLoading: false, isError: false }),
  useTasteProfileRecapQuery: (params?: { year?: number }) => {
    lastRequestedRecapYear = params?.year;
    return {
      data: mockRecapData,
      isLoading: mockRecapLoading,
      isError: mockRecapError,
    };
  },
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
    lastRequestedRecapYear = undefined;
  });

  it('renders Preparing wrapped inside the merged intro page while loading, then activates let’s dig in when ready', () => {
    mockRecapLoading = true;
    const { rerender } = render(
      <MemoryRouter>
        <Recaps />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('wrapped-scene-intro')).toBeInTheDocument();
    expect(screen.getByTestId('recap-loading')).toHaveTextContent(/Preparing/i);
    expect(screen.getByTestId('recap-loading')).toHaveTextContent(/wrapped/i);
    expect(screen.queryByTestId('intro-dig-in')).not.toBeInTheDocument();
    expect(screen.queryByText(/Cooking up your year/i)).not.toBeInTheDocument();

    mockRecapLoading = false;
    rerender(
      <MemoryRouter>
        <Recaps />
      </MemoryRouter>,
    );
    expect(screen.getByTestId('intro-ready')).toHaveTextContent(/let's dig in/i);
    expect(screen.getByTestId('intro-dig-in')).toBeInTheDocument();
  });

  const renderPage = () =>
    render(
      <MemoryRouter initialEntries={['/recaps']}>
        <Routes>
          <Route path="/recaps" element={<Recaps />} />
          <Route path="/activities" element={<p>Home screen</p>} />
        </Routes>
      </MemoryRouter>,
    );

  const stage = () => screen.getByTestId('wrapped-stage');

  it('opens the full-screen Wrapped player on the intro scene', () => {
    renderPage();

    expect(screen.getByTestId('wrapped-player')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /Edziban Wrapped/i })).toBeInTheDocument();
    expect(stage()).toHaveAttribute('data-scene', 'intro');
    // intro + 4 cards + finale
    expect(screen.getAllByRole('tab')).toHaveLength(6);
    expect(screen.getByTestId('recap-progress-segment-0')).toHaveAttribute('aria-selected', 'true');
  });

  it('plays the plate-count guessing game and reveals the real total', () => {
    renderPage();
    fireEvent.click(screen.getByTestId('wrapped-next'));

    expect(stage()).toHaveAttribute('data-scene', 'OVERVIEW');
    const overviewGuess = screen.getByTestId('wrapped-scene-overview-guess');
    expect(overviewGuess).toBeInTheDocument();
    expect(overviewGuess).toHaveAttribute('data-gradient-colors', '#1D4ED8,#3B82F6,#60A5FA');
    expect(screen.getByTestId('wrapped-overview-quiz-stack-active-card')).toBeInTheDocument();
    expect(screen.queryByTestId('wrapped-overview-quiz-stack-counter')).not.toBeInTheDocument();
    expect(screen.queryByTestId('wrapped-overview-quiz-stack-behind-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('wrapped-quiz-card-holo')).toBeInTheDocument();
    expect(screen.getByTestId('wrapped-quiz-card-gloss')).toBeInTheDocument();

    const guessButtons = Array.from(
      overviewGuess.querySelectorAll<HTMLButtonElement>('[data-testid^="wrapped-guess-"]'),
    );
    expect(guessButtons).toHaveLength(3);
    expect(new Set(guessButtons.map((btn) => btn.style.background)).size).toBe(1);

    expect(screen.getByTestId('wrapped-guess-142')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('wrapped-guess-142'));
    expect(screen.getByTestId('wrapped-guess-verdict')).toHaveTextContent(/Nailed it/i);
    expect(screen.getByTestId('wrapped-total-meals')).toHaveAttribute('aria-label', '142');
  });

  it('jumps between pages via the progress segments and the keyboard', () => {
    renderPage();

    fireEvent.click(screen.getByTestId('recap-progress-segment-3'));
    expect(screen.getByTestId('recap-progress-segment-3')).toHaveAttribute('aria-selected', 'true');
    expect(stage()).toHaveAttribute('data-scene', 'TOP_MEAL');

    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(stage()).toHaveAttribute('data-scene', 'PERSONALITY');

    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(stage()).toHaveAttribute('data-scene', 'TOP_MEAL');
  });

  it('auto-advances, but waits on interactive scenes until the viewer answers', () => {
    jest.useFakeTimers();
    try {
      renderPage();

      act(() => {
        jest.advanceTimersByTime(8200);
      });
      expect(stage()).toHaveAttribute('data-scene', 'OVERVIEW');

      // The guess scene is gated: no amount of waiting moves it on
      act(() => {
        jest.advanceTimersByTime(30000);
      });
      expect(stage()).toHaveAttribute('data-scene', 'OVERVIEW');

      fireEvent.click(screen.getByTestId('wrapped-guess-142'));
      act(() => {
        jest.advanceTimersByTime(11700);
      });
      expect(stage()).toHaveAttribute('data-scene', 'PERSONALITY');
    } finally {
      jest.useRealTimers();
    }
  });

  it('pauses the story from the pause button', () => {
    jest.useFakeTimers();
    try {
      renderPage();
      expect(screen.getByTestId('wrapped-player')).not.toHaveTextContent(/Edziban Wrapped 2026/i);
      fireEvent.click(screen.getByTestId('wrapped-pause'));
      expect(screen.getByTestId('wrapped-paused')).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(20000);
      });
      expect(stage()).toHaveAttribute('data-scene', 'intro');
    } finally {
      jest.useRealTimers();
    }
  });

  it('reveals the taste twin from the scratch card fallback button', () => {
    renderPage();
    fireEvent.click(screen.getByTestId('recap-progress-segment-4'));

    expect(stage()).toHaveAttribute('data-scene', 'TASTE_TWIN');
    expect(screen.getByTestId('wrapped-scratch-foil')).toBeInTheDocument();
    expect(screen.getByTestId('wrapped-taste-card')).toHaveAttribute('data-revealed', 'false');

    fireEvent.click(screen.getByTestId('wrapped-twin-reveal'));
    expect(screen.queryByTestId('wrapped-scratch-foil')).not.toBeInTheDocument();
    expect(screen.getByTestId('wrapped-taste-card')).toHaveAttribute('data-revealed', 'true');
    expect(screen.getByTestId('wrapped-twin-name')).toHaveTextContent('Fritz Adomako');
    expect(screen.getByTestId('wrapped-twin-similarity')).toHaveAttribute('aria-label', '88%');
    expect(screen.getByText(/Both love Waakye/i)).toBeInTheDocument();
  });

  it('ends on a shareable poster and closes back to home', () => {
    renderPage();
    fireEvent.click(screen.getByTestId('recap-progress-segment-5'));

    expect(screen.getByTestId('wrapped-scene-finale')).toBeInTheDocument();
    const poster = screen.getByTestId('wrapped-poster');
    expect(poster).toHaveTextContent('142');
    expect(poster).toHaveTextContent('The Loyalist');
    expect(poster).toHaveTextContent('Jollof Rice & Grilled Chicken');
    expect(poster).toHaveTextContent('Fritz Adomako');
    expect(screen.getByTestId('wrapped-share')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('wrapped-close'));
    expect(screen.getByText('Home screen')).toBeInTheDocument();
  });

  it('closes on Escape', () => {
    renderPage();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByText('Home screen')).toBeInTheDocument();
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
      { personality: 'COMFORT_SEEKER', expectedColor: '#0284c7' }, // blue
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

  it('renders central RecapsHub with only the 2026 card, navigates to 2026 recap, and closes back to hub', () => {
    render(
      <MemoryRouter initialEntries={['/account/recaps']}>
        <Routes>
          <Route path="/account" element={<p>Account Home</p>} />
          <Route path="/account/recaps" element={<RecapsHub />} />
          <Route path="/account/recaps/:year" element={<Recaps backUrl="/account/recaps" />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { name: 'Recaps' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Your Yearly Recaps' })).toBeInTheDocument();
    const card2026 = screen.getByTestId('recap-year-card-2026');
    expect(card2026).toBeInTheDocument();
    expect(screen.queryByTestId('recap-year-card-2025')).not.toBeInTheDocument();

    // Open 2026 recap
    fireEvent.click(card2026);
    expect(screen.getByTestId('wrapped-player')).toBeInTheDocument();
    expect(lastRequestedRecapYear).toBe(2026);

    // Close returns to central RecapsHub
    fireEvent.click(screen.getByTestId('wrapped-close'));
    expect(screen.getByTestId('recap-year-card-2026')).toBeInTheDocument();
  });
});
