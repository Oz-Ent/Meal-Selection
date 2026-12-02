import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UserManagement } from './UserManagement';

jest.mock('../../../components/BottomNavbar/BottomNavbar', () => ({
  BottomNavbar: () => <nav data-testid="bottom-navbar">BottomNavbar</nav>,
}));

const mockUpdateUserMutateAsync = jest.fn().mockResolvedValue({});
const mockCreateUserLeaveMutateAsync = jest.fn().mockResolvedValue({});

const mockUsers = [
  {
    id: 1,
    name: 'Alice Johnson',
    email: 'alice@example.com',
    referenceEmail: 'alice.ref@example.com',
    status: 'ACTIVE',
    roleId: 5,
    referenceId: 1001,
    role: { name: 'user' },
  },
  {
    id: 2,
    name: 'Bob Manager',
    email: 'bob@example.com',
    referenceEmail: 'bob.ref@example.com',
    status: 'ACTIVE',
    roleId: 2,
    referenceId: 1002,
    role: { name: 'manager' },
  },
];

const mockLeaves = [
  {
    id: 10,
    userId: 1,
    startDate: '2026-10-15',
    endDate: '2026-10-16',
    daysCount: 2,
    createdAt: '2026-10-01T00:00:00Z',
  },
];

jest.mock('../../../api/useApiQueries', () => ({
  useUsersQuery: () => ({
    data: mockUsers,
    isLoading: false,
    isFetching: false,
    refetch: jest.fn(),
  }),
  useRolesQuery: () => ({
    data: [
      { id: 1, name: 'admin' },
      { id: 2, name: 'manager' },
      { id: 3, name: 'hr' },
      { id: 4, name: 'worker' },
      { id: 5, name: 'user' },
    ],
    isLoading: false,
    refetch: jest.fn(),
  }),
  useUpdateUserMutation: () => ({
    mutateAsync: mockUpdateUserMutateAsync,
    isPending: false,
  }),
  useCreateUserLeaveMutation: () => ({
    mutateAsync: mockCreateUserLeaveMutateAsync,
    isPending: false,
  }),
  useUserLeavesQuery: () => ({
    data: mockLeaves,
    isLoading: false,
  }),
}));

describe('UserManagement Page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders users table with names, emails, and role dropdowns', () => {
    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    expect(screen.getByText('User Management')).toBeInTheDocument();
    expect(screen.getByText('Alice Johnson')).toBeInTheDocument();
    expect(screen.getByText('Bob Manager')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Role for Alice Johnson' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Role for Bob Manager' })).toBeInTheDocument();
  });

  it('opens confirmation modal when a new role is selected and updates role on confirm', async () => {
    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const roleDropdown = screen.getByRole('button', { name: 'Role for Alice Johnson' });
    fireEvent.click(roleDropdown);

    const adminOption = screen.getByRole('option', { name: 'Admin' });
    fireEvent.click(adminOption);

    expect(screen.getByText('Confirm Role Change')).toBeInTheDocument();
    expect(screen.getByText(/Are you sure you want to change/i)).toBeInTheDocument();

    const confirmBtn = screen.getByRole('button', { name: 'Confirm' });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(mockUpdateUserMutateAsync).toHaveBeenCalledWith({
        id: 1,
        data: { roleId: 1 },
      });
    });
  });

  it('opens user details modal with availability calendar when a user row is clicked and marks selected days unavailable', async () => {
    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByTestId('user-row-1'));

    expect(screen.getByText('Availability Calendar')).toBeInTheDocument();

    // Select two days on the calendar
    const dayButtons = screen.getAllByRole('button', { name: /^Select \d{4}-\d{2}-\d{2}$/ });
    fireEvent.click(dayButtons[0]);
    fireEvent.click(dayButtons[1]);

    const saveBtn = screen.getByRole('button', { name: /Save/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockCreateUserLeaveMutateAsync).toHaveBeenCalled();
    });
  });

  it('constrains the users table with fixed layout so columns do not overflow the screen', () => {
    render(
      <MemoryRouter>
        <UserManagement />
      </MemoryRouter>,
    );

    const table = screen.getByRole('table');
    expect(table).toHaveClass('w-full', 'table-fixed');

    const roleHeader = screen.getByRole('columnheader', { name: 'Role' });
    expect(roleHeader).toHaveClass('w-36', 'sm:w-44');
  });
});
