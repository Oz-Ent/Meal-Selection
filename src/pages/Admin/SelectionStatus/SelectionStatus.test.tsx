import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { SelectionStatus } from './SelectionStatus';
import {
  useActivateWeeklySelectionsMutation,
  useAdminBatchUpdateSelectionsMutation,
  useAdminOverrideSelectionsMutation,
  useAutoSelectMutation,
  useBulkDeleteGuestSelectionsMutation,
  useCreateWeekScheduleMutation,
  useCustomNotifyMutation,
  useDeleteGuestSelectionMutation,
  useMenuDaysQuery,
  useMenuMealsQuery,
  useMenusQuery,
  useSelectionsQuery,
  useSubmitWeeklySelectionsMutation,
  useUpdateWeekScheduleMutation,
  useUsersQuery,
  useWeeklyGuestSelectionsQuery,
  useWeeklyHolidaysQuery,
  useWeeklyNoSelectionsQuery,
  useWeeklySelectionsQuery,
  useWeeklyWithSelectionsQuery,
  useWeekScheduleQuery,
} from '../../../api/useApiQueries';

jest.mock('../../../api/useApiQueries', () => ({
  useWeekScheduleQuery: jest.fn(),
  useWeeklyNoSelectionsQuery: jest.fn(),
  useWeeklyWithSelectionsQuery: jest.fn(),
  useWeeklyGuestSelectionsQuery: jest.fn(),
  useWeeklySelectionsQuery: jest.fn(),
  useSelectionsQuery: jest.fn(),
  useUsersQuery: jest.fn(),
  useUpdateWeekScheduleMutation: jest.fn(),
  useSubmitWeeklySelectionsMutation: jest.fn(),
  useDeleteGuestSelectionMutation: jest.fn(),
  useBulkDeleteGuestSelectionsMutation: jest.fn(),
  useAdminOverrideSelectionsMutation: jest.fn(),
  useMenusQuery: jest.fn(),
  useMenuDaysQuery: jest.fn(),
  useMenuMealsQuery: jest.fn(),
  useWeeklyHolidaysQuery: jest.fn(),
  useCreateWeekScheduleMutation: jest.fn(),
  useActivateWeeklySelectionsMutation: jest.fn(),
  useAdminBatchUpdateSelectionsMutation: jest.fn(),
  useCustomNotifyMutation: jest.fn(),
  useAutoSelectMutation: jest.fn(),
}));

const mockUpdateSchedule = jest.fn();
const mockSubmitWeekly = jest.fn();
const mockDeleteGuest = jest.fn();
const mockBulkDeleteGuest = jest.fn();
const mockAdminOverrideSelections = jest.fn();
const mockAdminBatchUpdate = jest.fn();
const mockActivateWeekly = jest.fn();
const mockCustomNotify = jest.fn();
const mockRefetchSchedule = jest.fn();
const mockRefetchNoSelections = jest.fn();
const mockRefetchWithSelections = jest.fn();
const mockRefetchGuestSelections = jest.fn();
const mockRefetchSelections = jest.fn();
const mockRefetchUsers = jest.fn();

const sampleSchedule = {
  id: 1,
  week: 34,
  year: 2026,
  status: 'ACTIVE',
  menu: { id: 10, title: 'Hub Standard Menu' },
};

const samplePendingUsers = [
  { id: 1, name: 'Alice Smith', email: 'alice@example.com' },
  { id: 2, name: 'Bob Johnson', email: 'bob@example.com' },
  { id: 3, name: 'Charlie Brown', email: 'charlie@example.com' },
];

const sampleSubmittedUsers = [
  { id: 4, name: 'David Lee', email: 'david@example.com', status: 'ACTIVE' },
];

const sampleAllUsers = [
  { id: 1, name: 'Alice Smith', email: 'alice@example.com', status: 'ACTIVE' },
  { id: 2, name: 'Bob Johnson', email: 'bob@example.com', status: 'ACTIVE' },
  { id: 3, name: 'Charlie Brown', email: 'charlie@example.com', status: 'ACTIVE' },
  { id: 4, name: 'David Lee', email: 'david@example.com', status: 'ACTIVE' },
];

const sampleGuestSelections = [
  {
    id: 101,
    guestCount: 1,
    weekMenuScheduleId: 1,
    selectionStatus: 'SUBMITTED',
    selectionType: 'MEAL',
    createdByUser: { id: 4, name: 'David Lee' },
    menuDay: { id: 1, day: 'MONDAY' },
    dayMeal: {
      id: 50,
      meal: {
        id: 10,
        name: 'Jollof Rice & Chicken',
        imagePath: '/images/jollof.jpg',
        calories: 650,
      },
    },
  },
  {
    id: 102,
    guestCount: 3,
    weekMenuScheduleId: 1,
    selectionStatus: 'SUBMITTED',
    selectionType: 'MEAL',
    createdByUser: { id: 4, name: 'David Lee' },
    menuDay: { id: 2, day: 'TUESDAY' },
    dayMeal: {
      id: 51,
      meal: {
        id: 11,
        name: 'Fried Rice & Beef',
        imagePath: '/images/fried_rice.jpg',
        calories: 700,
      },
    },
  },
];

const sampleSelectionsByDate = [
  {
    id: 501,
    createdBy: 4,
    createdFor: 4,
    weekMenuScheduleId: 1,
    menuDayId: 1,
    dayMealId: 50,
    selectionStatus: 'SUBMITTED',
    selectionType: 'MEAL',
    createdByUser: { id: 4, name: 'David Lee', email: 'david@example.com' },
    createdForUser: { id: 4, name: 'David Lee', email: 'david@example.com' },
    menuDay: { id: 1, day: 'MONDAY' },
    dayMeal: { id: 50, meal: { id: 10, name: 'Jollof Rice & Chicken' } },
    createdAt: '2026-08-20T00:00:00Z',
    updatedAt: '2026-08-20T00:00:00Z',
  },
  {
    id: 502,
    createdBy: 4,
    createdFor: 4,
    weekMenuScheduleId: 1,
    menuDayId: 2,
    dayMealId: 51,
    selectionStatus: 'SUBMITTED',
    selectionType: 'MEAL',
    createdByUser: { id: 4, name: 'David Lee', email: 'david@example.com' },
    createdForUser: { id: 4, name: 'David Lee', email: 'david@example.com' },
    menuDay: { id: 2, day: 'TUESDAY' },
    dayMeal: { id: 51, meal: { id: 11, name: 'Fried Rice & Beef' } },
    createdAt: '2026-08-20T00:00:00Z',
    updatedAt: '2026-08-20T00:00:00Z',
  },
  {
    id: 503,
    createdBy: 1,
    createdFor: 1,
    weekMenuScheduleId: 1,
    menuDayId: 1,
    dayMealId: 50,
    selectionStatus: 'PENDING',
    selectionType: 'MEAL',
    createdByUser: { id: 1, name: 'Alice Smith', email: 'alice@example.com' },
    createdForUser: { id: 1, name: 'Alice Smith', email: 'alice@example.com' },
    menuDay: { id: 1, day: 'MONDAY' },
    dayMeal: { id: 50, meal: { id: 10, name: 'Jollof Rice & Chicken' } },
    createdAt: '2026-08-20T00:00:00Z',
    updatedAt: '2026-08-20T00:00:00Z',
  },
];

describe('SelectionStatus Admin Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    (useWeekScheduleQuery as jest.Mock).mockReturnValue({
      data: sampleSchedule,
      isLoading: false,
      refetch: mockRefetchSchedule,
    });

    (useWeeklyNoSelectionsQuery as jest.Mock).mockReturnValue({
      data: samplePendingUsers,
      isLoading: false,
      refetch: mockRefetchNoSelections,
    });

    (useWeeklyWithSelectionsQuery as jest.Mock).mockReturnValue({
      data: sampleSubmittedUsers,
      isLoading: false,
      refetch: mockRefetchWithSelections,
    });

    (useWeeklyGuestSelectionsQuery as jest.Mock).mockReturnValue({
      data: sampleGuestSelections,
      isLoading: false,
      refetch: mockRefetchGuestSelections,
    });

    (useWeeklySelectionsQuery as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
    });

    (useSelectionsQuery as jest.Mock).mockReturnValue({
      data: sampleSelectionsByDate,
      isLoading: false,
      refetch: mockRefetchSelections,
    });

    (useUsersQuery as jest.Mock).mockReturnValue({
      data: sampleAllUsers,
      isLoading: false,
      refetch: mockRefetchUsers,
    });

    (useUpdateWeekScheduleMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockUpdateSchedule,
      isPending: false,
    });

    (useSubmitWeeklySelectionsMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockSubmitWeekly,
      isPending: false,
    });

    (useDeleteGuestSelectionMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockDeleteGuest.mockResolvedValue({
        deleted: true,
        remainingCount: 0,
        message: 'Guest selection removed.',
      }),
      isPending: false,
    });

    (useBulkDeleteGuestSelectionsMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockBulkDeleteGuest.mockResolvedValue({
        deletedCount: 1,
        message: 'Deleted 1 guest selection(s).',
      }),
      isPending: false,
    });

    (useAdminOverrideSelectionsMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockAdminOverrideSelections.mockResolvedValue({
        updated: 2,
      }),
      isPending: false,
    });

    (useMenusQuery as jest.Mock).mockReturnValue({
      data: [{ id: 10, title: 'Hub Standard Menu' }],
      isLoading: false,
    });

    (useMenuDaysQuery as jest.Mock).mockReturnValue({
      data: [
        { id: 1, day: 'MONDAY' },
        { id: 2, day: 'TUESDAY' },
        { id: 3, day: 'WEDNESDAY' },
        { id: 4, day: 'THURSDAY' },
        { id: 5, day: 'FRIDAY' },
      ],
      isLoading: false,
    });

    (useMenuMealsQuery as jest.Mock).mockReturnValue({
      data: [
        { id: 50, menuDayId: 1, isActive: true, meal: { id: 10, name: 'Jollof Rice' } },
        { id: 51, menuDayId: 2, isActive: true, meal: { id: 11, name: 'Fried Rice & Beef' } },
      ],
      isLoading: false,
    });

    (useWeeklyHolidaysQuery as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
    });

    (useCreateWeekScheduleMutation as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue({ id: 1 }),
      isPending: false,
    });

    (useActivateWeeklySelectionsMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockActivateWeekly.mockResolvedValue({ autoSubmittedCount: 3 }),
      isPending: false,
    });

    (useAdminBatchUpdateSelectionsMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockAdminBatchUpdate.mockResolvedValue({ updated: 2 }),
      isPending: false,
    });

    (useCustomNotifyMutation as jest.Mock).mockReturnValue({
      mutateAsync: mockCustomNotify.mockResolvedValue({ message: 'Sent' }),
      isPending: false,
    });

    (useAutoSelectMutation as jest.Mock).mockReturnValue({
      mutateAsync: jest.fn().mockResolvedValue([
        { menuDayId: 1, dayMealId: 50, mealName: 'Jollof Rice' },
      ]),
      isPending: false,
    });
  });

  const TestSelectMealTarget = () => {
    const location = useLocation();
    return (
      <div data-testid="select-meal-route">
        <span>Select Meal Route</span>
        <span data-testid="search-params">{location.search}</span>
      </div>
    );
  };

  const renderComponent = () =>
    render(
      <MemoryRouter initialEntries={['/admin/selection-status']}>
        <Routes>
          <Route path="/admin/selection-status" element={<SelectionStatus />} />
          <Route path="/select-meal" element={<TestSelectMealTarget />} />
        </Routes>
      </MemoryRouter>,
    );

  it('renders the header, week details, scheduled menu, and pending users', () => {
    renderComponent();

    expect(screen.getByText('Selection Status')).toBeInTheDocument();
    expect(screen.getByText('Hub Standard Menu')).toBeInTheDocument();
    expect(screen.getByText('OPEN')).toBeInTheDocument();
    expect(screen.getAllByText('Pending Users').length).toBeGreaterThan(0);
    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.getByText('Bob Johnson')).toBeInTheDocument();
    expect(screen.getByText('Charlie Brown')).toBeInTheDocument();
  });

  it('calculates metrics correctly for unscheduled weeks as 0/0 and 0%', () => {
    (useWeekScheduleQuery as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      refetch: mockRefetchSchedule,
    });
    (useWeeklyNoSelectionsQuery as jest.Mock).mockReturnValue({
      data: [],
      isLoading: false,
      refetch: mockRefetchNoSelections,
    });

    renderComponent();

    expect(screen.getAllByText(/no menu scheduled/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /schedule a menu/i })).toBeInTheDocument();

    // Check completion rate and metrics
    expect(screen.getByText('0%')).toBeInTheDocument();
    expect(screen.getByText(/0 of 4|0 of 40/)).toBeInTheDocument();
  });

  it('filters pending users by search query', () => {
    renderComponent();

    const searchInput = screen.getByPlaceholderText(/search pending users/i);
    fireEvent.change(searchInput, { target: { value: 'alice' } });

    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.queryByText('Bob Johnson')).not.toBeInTheDocument();
    expect(screen.queryByText('Charlie Brown')).not.toBeInTheDocument();
  });

  it('navigates to select-meal with week and year when clicking Select for User', () => {
    renderComponent();

    const selectButtons = screen.getAllByRole('button', { name: /manual select/i });
    fireEvent.click(selectButtons[0]);

    expect(screen.getByTestId('select-meal-route')).toBeInTheDocument();
    const search = screen.getByTestId('search-params').textContent;
    expect(search).toContain('forSomeone=true');
    expect(search).toContain('userId=1');
    expect(search).toContain('week=');
    expect(search).toContain('year=');
  });

  it('allows switching to Submitted tab and viewing submitted user selections', () => {
    renderComponent();

    const submittedTab = screen.getByRole('button', { name: /submitted/i });
    fireEvent.click(submittedTab);

    // David Lee is submitted (active user not in pending list)
    expect(screen.getByText('David Lee')).toBeInTheDocument();

    // Click "View Selections" opens modal
    const viewBtn = screen.getByRole('button', { name: /view selections/i });
    fireEvent.click(viewBtn);

    expect(screen.getAllByText(/david lee/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /edit selections/i })).toBeInTheDocument();
  });

  it('allows switching to Guests tab, opens confirmation modal for single portion and multi-portions', async () => {
    renderComponent();

    const guestTab = screen.getByRole('button', { name: /guests/i });
    fireEvent.click(guestTab);

    const jollofHeading = screen.getByText('Jollof Rice & Chicken');
    expect(jollofHeading).toBeInTheDocument();
    expect(within(jollofHeading.parentElement!).getByText('1')).toBeInTheDocument();
    const friedRiceHeading = screen.getByText('Fried Rice & Beef');
    expect(friedRiceHeading).toBeInTheDocument();
    expect(within(friedRiceHeading.parentElement!).getByText('3')).toBeInTheDocument();

    // Click delete on 1-portion item -> opens confirmation modal
    const deleteButtons = screen.getAllByRole('button', { name: /delete guest selection/i });
    fireEvent.click(deleteButtons[0]);

    expect(screen.getByText(/delete guest selection/i)).toBeInTheDocument();
    expect(screen.getByText(/this action cannot be undone/i)).toBeInTheDocument();

    // Confirm deletion
    const confirmSingleDeleteBtn = screen.getByRole('button', { name: /delete selection/i });
    fireEvent.click(confirmSingleDeleteBtn);

    await waitFor(() => {
      expect(mockDeleteGuest).toHaveBeenCalledWith({ id: 101, count: 1 });
    });

    // Click delete on 3-portion item -> opens modal to choose portions to delete
    fireEvent.click(deleteButtons[1]);

    expect(screen.getByText(/remove guest selections/i)).toBeInTheDocument();
    expect(screen.getByText(/portions to delete/i)).toBeInTheDocument();

    // Increase to 2 portions and delete
    const plusBtn = screen.getByRole('button', { name: /increase portions to delete/i });
    fireEvent.click(plusBtn);

    const confirmDeleteBtn = screen.getByRole('button', { name: /delete \(2\)/i });
    fireEvent.click(confirmDeleteBtn);

    await waitFor(() => {
      expect(mockDeleteGuest).toHaveBeenCalledWith({ id: 102, count: 2 });
    });
  });

  it('copies pending user names to clipboard and respects search filter', async () => {
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockImplementation(() => Promise.resolve()),
      },
    });

    renderComponent();

    const copyButton = screen.getByRole('button', { name: /copy names/i });
    fireEvent.click(copyButton);

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        `*_Those who haven't made selection for this week_*\n*Alice*\n*Bob*\n*Charlie*`,
      );
    });
  });

  it('allows selecting individual users, toggling select all, and navigating to batch select meals with week params', () => {
    renderComponent();

    // Select a single user
    fireEvent.click(screen.getAllByRole('checkbox')[0]);

    const batchBtn = screen.getByRole('button', { name: /select meals/i });
    const batchBar = batchBtn.closest('div.sticky');
    expect(batchBar).toHaveTextContent(/1\s*user selected/i);

    // Click "Select All"
    fireEvent.click(screen.getByRole('button', { name: /select all/i }));

    expect(batchBar).toHaveTextContent(/3\s*users selected/i);
    expect(screen.getByRole('button', { name: /deselect all/i })).toBeInTheDocument();

    // Navigate to batch meal selection
    fireEvent.click(batchBtn);

    expect(screen.getByTestId('select-meal-route')).toBeInTheDocument();
    const search = screen.getByTestId('search-params').textContent;
    expect(search).toContain('forSomeone=true');
    expect(search).toContain('userIds=1,2,3');
    expect(search).toContain('week=');
    expect(search).toContain('year=');
  });

  it('shows a progress indicator on the Guests tab when guest selections are refetching', () => {
    (useWeeklyGuestSelectionsQuery as jest.Mock).mockReturnValue({
      data: sampleGuestSelections,
      isLoading: false,
      isFetching: true,
      refetch: mockRefetchGuestSelections,
    });

    renderComponent();

    const guestTab = screen.getByRole('button', { name: /guests/i });
    fireEvent.click(guestTab);

    expect(screen.getByTestId('guest-fetching-indicator')).toBeInTheDocument();
    expect(screen.getByText(/updating guest selections\.\.\./i)).toBeInTheDocument();
  });

  it('allows checking 1-portion guest meals and performing bulk deletion with confirmation modal', async () => {
    renderComponent();

    const guestTab = screen.getByRole('button', { name: /guests/i });
    fireEvent.click(guestTab);

    // 1-portion item has a checkbox (Jollof Rice & Chicken)
    const select1PortionBtn = screen.getByRole('checkbox');
    expect(select1PortionBtn).toBeInTheDocument();

    // Check the box for Jollof Rice (id: 101)
    fireEvent.click(select1PortionBtn);

    // Floating action bar appears
    const deleteSelectedBtn = screen.getByRole('button', { name: /^delete$/i });
    expect(deleteSelectedBtn).toBeInTheDocument();
    expect(deleteSelectedBtn.closest('div.sticky')).toHaveTextContent(/1\s*meal selected/i);

    // Clicking delete selected opens confirmation modal
    fireEvent.click(deleteSelectedBtn);

    expect(screen.getByText(/delete 1 guest selection\?/i)).toBeInTheDocument();
    expect(screen.getByText(/are you sure you want to delete 1 selected guest meal/i)).toBeInTheDocument();

    // Click confirm delete
    const confirmDeleteBtn = screen.getByRole('button', { name: /confirm delete/i });
    fireEvent.click(confirmDeleteBtn);

    await waitFor(() => {
      expect(mockBulkDeleteGuest).toHaveBeenCalledWith([101]);
    });
  });

  it('switches to inline Manage Selections view from Menu 1 pencil button, groups by day/user, selects count, and batch modifies to Holiday/Unavailable or deletes', async () => {
    renderComponent();

    const manageBtn = screen.getByTestId('manage-selections-btn');
    expect(manageBtn).toBeInTheDocument();
    fireEvent.click(manageBtn);

    expect(screen.getByTestId('manage-selections-view')).toBeInTheDocument();
    expect(screen.getByTestId('selection-status-menu-2')).toBeInTheDocument();
    expect(screen.queryByTestId('selection-status-menu-1')).not.toBeInTheDocument();

    // Default grouped by Day (MONDAY and TUESDAY groups visible)
    expect(screen.getByTestId('day-group-MONDAY')).toBeInTheDocument();
    expect(screen.getByTestId('day-group-TUESDAY')).toBeInTheDocument();

    // Switch to Group by User
    fireEvent.click(screen.getByTestId('group-by-user-btn'));
    expect(screen.getByTestId('user-group-user-4')).toBeInTheDocument();
    expect(screen.getByTestId('user-group-user-1')).toBeInTheDocument();

    // Select 2 selections using the checkboxes directly
    const user4Box = within(screen.getByTestId('user-group-user-4')).getAllByRole('checkbox');
    const user1Box = within(screen.getByTestId('user-group-user-1')).getAllByRole('checkbox');
    fireEvent.click(user4Box[1]); // item 501
    fireEvent.click(user1Box[1]); // item 502

    const batchBar = screen.getByTestId('manage-selections-batch-bar');
    expect(batchBar).toHaveTextContent(/2\s*selections selected/i);
    expect(batchBar.parentElement).toHaveClass('fixed', 'bottom-4');

    // Batch modify selected to Holiday via ActionMenu (nullifying dayMealId)
    fireEvent.click(within(batchBar).getByRole('button', { name: /Open options menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Mark As Holiday/i }));
    expect(screen.getByTestId('batch-action-confirm-box')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Holiday/i }));

    await waitFor(() => {
      expect(mockAdminOverrideSelections).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            id: 501,
            dayMealId: null,
            selectionType: 'HOLIDAY',
          }),
          expect.objectContaining({
            id: 503,
            dayMealId: null,
            selectionType: 'HOLIDAY',
          }),
        ]),
      );
    });

    // Deselect item 503, leaving only 501 selected, and batch delete
    fireEvent.click(user1Box[1]);
    fireEvent.click(screen.getByRole('button', { name: /Delete \(1\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Delete/i }));

    await waitFor(() => {
      expect(mockAdminOverrideSelections).toHaveBeenCalledWith([
        expect.objectContaining({
          id: 503,
          dayMealId: null,
          selectionType: 'UNAVAILABLE',
        }),
      ]);
    });
  });

  it('notifies a pending user when clicking the notify bell icon', async () => {
    renderComponent();

    const notifyButtons = screen.getAllByRole('button', { name: /Notify/i });
    expect(notifyButtons.length).toBeGreaterThan(0);

    fireEvent.click(notifyButtons[0]);

    await waitFor(() => {
      expect(mockCustomNotify).toHaveBeenCalledWith(
        expect.objectContaining({
          userIds: [samplePendingUsers[0].id],
          type: 'MEAL_UNSELECTED_REMINDER',
        }),
      );
    });
  });

  it('activates week menu schedule from Menu 2 in manage mode and auto-submits presets', async () => {
    renderComponent();

    // Switch to inline manage selections mode
    fireEvent.click(screen.getByTestId('manage-selections-btn'));
    expect(screen.getByTestId('manage-selections-view')).toBeInTheDocument();

    const activateBtn = screen.getByTestId('activate-schedule-btn');
    expect(activateBtn).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Activate Schedule/i })).toHaveLength(1);
    expect(activateBtn).toBeInTheDocument();

    fireEvent.click(activateBtn);

    await waitFor(() => {
      expect(mockActivateWeekly).toHaveBeenCalledWith(
        expect.objectContaining({
          year: 2026,
          weekMenuScheduleId: sampleSchedule.id,
        }),
      );
    });
  });

  it('renders joined auto select and manual select icon buttons without text in pending user rows', () => {
    renderComponent();

    const autoSelectBtn = screen.getByRole('button', {
      name: `Auto Select for ${samplePendingUsers[0].name}`,
    });
    const manualSelectBtn = screen.getByRole('button', {
      name: `Manual Select for ${samplePendingUsers[0].name}`,
    });

    expect(autoSelectBtn).toBeInTheDocument();
    expect(manualSelectBtn).toBeInTheDocument();
    expect(autoSelectBtn).toHaveClass('rounded-l-xl', 'rounded-r-none', 'border-r-0');
    expect(manualSelectBtn).toHaveClass('rounded-r-xl', 'rounded-l-none');
  });

  it('allows changing fulfillment status in inline manage selections view and excludes weekend chips', async () => {
    renderComponent();

    fireEvent.click(screen.getByTestId('manage-selections-btn'));
    expect(screen.getByTestId('manage-selections-view')).toBeInTheDocument();
    expect(screen.getByTestId('filters')).toBeInTheDocument();

    // Verify weekend chips are not rendered
    expect(screen.queryByText(/Saturday/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sunday/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Monday/i).length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: /^Friday$/i })).toBeInTheDocument();

    // Select items using checkboxes inside the modal groups
    const mondayBoxes = within(screen.getByTestId('day-group-MONDAY')).getAllByRole('checkbox');
    const tuesdayBoxes = within(screen.getByTestId('day-group-TUESDAY')).getAllByRole('checkbox');
    fireEvent.click(mondayBoxes[1]);
    fireEvent.click(tuesdayBoxes[1]);

    // Mark as Fulfilled via ActionMenu
    const batchBar = screen.getByTestId('manage-selections-batch-bar');
    fireEvent.click(within(batchBar).getByRole('button', { name: /Open options menu/i }));
    fireEvent.click(screen.getByRole('menuitem', { name: /Mark Fulfilled/i }));
    expect(screen.getByTestId('batch-action-confirm-box')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Confirm Fulfilled/i }));

    await waitFor(() => {
      expect(mockAdminBatchUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          selectionIds: [501, 502],
          fulfillmentStatus: 'FULFILLED',
        }),
      );
    });
  });

  it('toggles between Menu 1 (overview) and Menu 2 (manage) with rounded icon buttons and back arrow navigation', () => {
    renderComponent();

    const menu1 = screen.getByTestId('selection-status-menu-1');
    const lockBtn = within(menu1).getByTestId('toggle-schedule-status-btn');
    const pencilBtn = within(menu1).getByTestId('manage-selections-btn');

    expect(lockBtn).toHaveClass('!rounded-full');
    expect(lockBtn).toHaveAttribute('aria-label', 'Close Selection');
    expect(pencilBtn).toHaveClass('!rounded-full');
    expect(screen.getAllByText('Pending Users').length).toBeGreaterThan(0);

    // Clicking pencil enters manage mode and swaps Menu 1 for Menu 2
    fireEvent.click(pencilBtn);

    expect(screen.queryByTestId('selection-status-menu-1')).not.toBeInTheDocument();
    expect(screen.getByTestId('manage-selections-view')).toBeInTheDocument();
    expect(screen.queryByText('Yet to submit choices')).not.toBeInTheDocument();

    const menu2 = screen.getByTestId('selection-status-menu-2');
    const backBtn = within(menu2).getByTestId('back-to-overview-btn');
    const activateBtn = within(menu2).getByTestId('activate-schedule-btn');
    expect(backBtn).toHaveClass('!rounded-full');
    expect(activateBtn).toHaveClass('!rounded-full');

    // Clicking left arrow returns to overview mode and Menu 1
    fireEvent.click(backBtn);

    expect(screen.queryByTestId('manage-selections-view')).not.toBeInTheDocument();
    expect(screen.getByTestId('selection-status-menu-1')).toBeInTheDocument();
    expect(screen.getByText('Yet to submit choices')).toBeInTheDocument();
  });

  it('switches Menu 1 lock icon to Unlock when closed, and renders Schedule Menu icon in both menus when unscheduled', () => {
    // 1) Closed schedule -> Unlock button ("Reopen Selection")
    (useWeekScheduleQuery as jest.Mock).mockReturnValue({
      data: { ...sampleSchedule, status: 'CLOSED' },
      isLoading: false,
      isFetching: false,
      refetch: jest.fn(),
    });

    const { unmount } = renderComponent();
    expect(screen.getByTestId('toggle-schedule-status-btn')).toHaveAttribute(
      'aria-label',
      'Reopen Selection',
    );
    unmount();

    // 2) Unscheduled week -> Schedule Menu icon button in both Menu 1 and Menu 2
    (useWeekScheduleQuery as jest.Mock).mockReturnValue({
      data: null,
      isLoading: false,
      isFetching: false,
      refetch: jest.fn(),
    });

    renderComponent();
    const menu1ScheduleBtn = screen.getByTestId('schedule-menu-btn');
    expect(menu1ScheduleBtn).toHaveClass('!rounded-full');
    expect(screen.queryByTestId('toggle-schedule-status-btn')).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId('manage-selections-btn'));
    const menu2ScheduleBtn = screen.getByTestId('manage-schedule-menu-btn');
    expect(menu2ScheduleBtn).toHaveClass('!rounded-full');
    expect(screen.queryByTestId('activate-schedule-btn')).not.toBeInTheDocument();
  });
});
