import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Account } from './Account';
import { AccountLayout } from './AccountContext';
import { AccountProfileCard } from './components/AccountProfileCard';
import { AccountPreferencesCard } from './components/AccountPreferencesCard';
import { AccountSecurityCard } from './components/AccountSecurityCard';
import UserPreferencesCard from './components/UserPreferencesCard';
import { RecapsHub } from '../Recaps/RecapsHub';
import { Recaps } from '../Recaps/Recaps';

const mockProfile = {
  id: 101,
  name: 'Jane Doe',
  email: 'jane.doe@personal.com',
  referenceEmail: 'jane.doe@seneca.com',
  referenceId: 101,
  status: 'ACTIVE',
  roleId: 2,
  roleName: 'Admin',
  createdAt: '2025-01-15T10:00:00Z',
  isActivated: true,
  preferences: {
    userId: 101,
    dislikes: ['Pork', 'Mushrooms'],
    excludedMealIds: [],
    updatedAt: '2025-02-01T10:00:00Z',
  },
  leaves: [
    {
      id: 1,
      userId: 101,
      startDate: '2027-09-01T00:00:00Z',
      endDate: '2027-09-05T00:00:00Z',
      daysCount: 5,
      createdAt: '2026-08-20T00:00:00Z',
    },
  ],
  upcomingOrActiveLeaves: [
    {
      id: 1,
      userId: 101,
      startDate: '2027-09-01T00:00:00Z',
      endDate: '2027-09-05T00:00:00Z',
      daysCount: 5,
      createdAt: '2026-08-20T00:00:00Z',
    },
  ],
  totalLeaveDays: 5,
  stats: {
    totalSelections: 24,
    totalPresets: 3,
  },
};

const mockMutateAsync = jest.fn();
const mockLogout = jest.fn();
const mockRefetch = jest.fn();

jest.mock('../Auth/useAuth/useAuth', () => ({
  useAuth: () => ({
    profile: {
      user: {
        id: 101,
        email: 'jane.doe@seneca.com',
        name: 'Jane Doe',
        roleId: 2,
        roleName: 'Admin',
      },
    },
    token: 'fake-token',
    refreshToken: 'fake-refresh-token',
    logout: mockLogout,
  }),
}));

const mockUpdatePreferencesMutation = jest.fn();

jest.mock('../../api/useApiQueries', () => ({
  useUserProfileQuery: () => ({
    data: mockProfile,
    isLoading: false,
    isFetching: false,
    error: null,
    refetch: mockRefetch,
  }),
  useUserPreferencesQuery: () => ({
    data: mockProfile.preferences,
    isLoading: false,
    error: null,
  }),
  useUpdateUserPreferencesMutation: () => ({
    mutateAsync: mockUpdatePreferencesMutation,
    isPending: false,
  }),
  usePatchUserPreferencesMutation: () => ({
    mutateAsync: mockUpdatePreferencesMutation,
    isPending: false,
  }),
  useFoodLibraryQuery: () => ({
    data: [
      { id: 1, name: 'Pork', foodCode: 'PK', foodGroup: 'PROTEIN' },
      { id: 2, name: 'Mushrooms', foodCode: 'MS', foodGroup: 'BASE' },
    ],
    isLoading: false,
  }),
  useMealsQuery: () => ({
    data: {
      message: 'Meals fetched',
      meals: [],
    },
    isLoading: false,
  }),
  useChangePasswordMutation: () => ({
    mutateAsync: mockMutateAsync,
    isPending: false,
  }),
  useUpdateUserProfileMutation: () => ({
    mutateAsync: jest.fn(),
    isPending: false,
  }),
  useCreateUserLeaveMutation: () => ({
    mutateAsync: jest.fn(),
    isPending: false,
  }),
  useTasteProfileRecapQuery: () => ({
    data: { message: 'Empty', cards: [] },
    isLoading: false,
    isError: false,
  }),
  useYearMealHistoryQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
  }),
}));

jest.mock('../../api/Services/AuthServices', () => ({
  authService: {
    logout: jest.fn().mockResolvedValue({ message: 'Logged out' }),
  },
}));

function renderAccountRoutes(initialEntry = '/account') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/account" element={<AccountLayout />}>
          <Route index element={<Account />} />
          <Route path="profile" element={<AccountProfileCard />} />
          <Route path="dietary-preferences" element={<AccountPreferencesCard />} />
          <Route path="account-settings" element={<AccountSecurityCard />} />
          <Route path="settings" element={<UserPreferencesCard />} />
          <Route path="recaps" element={<RecapsHub />} />
          <Route path="recaps/:year" element={<Recaps backUrl="/account/recaps" />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('Account Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders account summary and navigation items linking to each sub-page', () => {
    renderAccountRoutes('/account');

    expect(screen.getByRole('heading', { name: /Account & Settings/i })).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('jane.doe@personal.com')).toBeInTheDocument();
    expect(screen.getByText('Admin')).toBeInTheDocument();

    expect(screen.getByRole('link', { name: /Profile/i })).toHaveAttribute('href', '/account/profile');
    expect(screen.getByRole('link', { name: /Dietary Preferences/i })).toHaveAttribute(
      'href',
      '/account/dietary-preferences',
    );
    expect(screen.getByRole('link', { name: /Account Settings/i })).toHaveAttribute(
      'href',
      '/account/account-settings',
    );
    expect(screen.getByRole('link', { name: /^Settings$/i })).toHaveAttribute('href', '/account/settings');
    expect(screen.getByRole('link', { name: /Recaps/i })).toHaveAttribute('href', '/account/recaps');
  });

  it('passes account context to Profile page including availability and navigates back via NavBar', () => {
    renderAccountRoutes('/account');

    fireEvent.click(screen.getByRole('link', { name: /Profile/i }));

    expect(screen.getByRole('heading', { name: 'Profile' })).toBeInTheDocument();
    expect(screen.getByText('Jane Doe')).toBeInTheDocument();
    expect(screen.getByText('jane.doe@seneca.com')).toBeInTheDocument();
    expect(screen.getByText(/Leave Days & Availability/i)).toBeInTheDocument();
    expect(screen.getByText('5 Days')).toBeInTheDocument();
    expect(screen.getByText(/Available for Meals/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: /Account & Settings/i })).toBeInTheDocument();
  });

  it('passes preferences and stats context to Dietary Preferences page and navigates back', async () => {
    mockUpdatePreferencesMutation.mockResolvedValueOnce({ message: 'Updated' });

    renderAccountRoutes('/account');

    fireEvent.click(screen.getByRole('link', { name: /Dietary Preferences/i }));

    expect(screen.getByRole('heading', { name: 'Dietary Preferences' })).toBeInTheDocument();
    expect(screen.getByText('Pork')).toBeInTheDocument();
    expect(screen.getByText('Mushrooms')).toBeInTheDocument();
    expect(screen.getByText('Presets')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Configure/i }));
    expect(screen.getByText(/Manage Meal Preferences/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Save Preferences/i }));

    await waitFor(() => {
      expect(mockUpdatePreferencesMutation).toHaveBeenCalled();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: /Account & Settings/i })).toBeInTheDocument();
  });

  it('navigates to Account Settings page with context and submits password change', async () => {
    mockMutateAsync.mockResolvedValueOnce({ message: 'Password successfully updated!' });

    renderAccountRoutes('/account');

    fireEvent.click(screen.getByRole('link', { name: /Account Settings/i }));

    expect(screen.getByRole('heading', { name: 'Account Settings' })).toBeInTheDocument();
    expect(screen.getByText(/Update credentials for jane\.doe@personal\.com/i)).toBeInTheDocument();

    const submitBtn = screen.getByRole('button', { name: /Change Password/i });
    expect(submitBtn).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText(/Enter current password/i), {
      target: { value: 'OldPass123!' },
    });
    fireEvent.change(screen.getByPlaceholderText(/At least 6 characters/i), {
      target: { value: 'NewPass123!' },
    });
    fireEvent.change(screen.getByPlaceholderText(/Re-enter new password/i), {
      target: { value: 'NewPass123!' },
    });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledWith({
        currentPassword: 'OldPass123!',
        newPassword: 'NewPass123!',
      });
    });

    expect(await screen.findByText(/Password successfully updated!/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: /Account & Settings/i })).toBeInTheDocument();
  });

  it('navigates to Settings page and returns to Account on Back click', () => {
    renderAccountRoutes('/account');

    fireEvent.click(screen.getByRole('link', { name: /^Settings$/i }));

    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument();
    expect(screen.getByText('Theme Appearance')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(screen.getByRole('heading', { name: /Account & Settings/i })).toBeInTheDocument();
  });

  it('navigates from Account Recaps item to central RecapsHub with only 2026 card and opens the 2026 recap', () => {
    renderAccountRoutes('/account');

    fireEvent.click(screen.getByRole('link', { name: /Recaps/i }));

    expect(screen.getByRole('heading', { name: 'Recaps' })).toBeInTheDocument();
    expect(screen.getByTestId('recap-year-card-2026')).toBeInTheDocument();
    expect(screen.queryByTestId('recap-year-card-2025')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('recap-year-card-2026'));
    expect(screen.getByRole('heading', { name: /Edziban Wrapped 2026/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to Recaps/i }));
    expect(screen.getByTestId('recap-year-card-2026')).toBeInTheDocument();
  });

  it('opens logout confirmation modal and logs out user', async () => {
    renderAccountRoutes('/account');

    const signOutBtns = screen.getAllByRole('button', { name: /Sign Out/i });
    fireEvent.click(signOutBtns[0]);

    expect(screen.getByText(/Sign Out of Account\?/i)).toBeInTheDocument();

    const allSignOutBtns = screen.getAllByRole('button', { name: /Sign Out/i });
    const modalConfirmBtn = allSignOutBtns[allSignOutBtns.length - 1];
    fireEvent.click(modalConfirmBtn);

    await waitFor(() => {
      expect(mockLogout).toHaveBeenCalled();
    });
  });
});
