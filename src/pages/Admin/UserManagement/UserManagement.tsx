import { useMemo, useState } from 'react';
import {
  Shield,
  UserCheck,
  Users,
  Check,
} from 'lucide-react';

import { NavBar } from '../../../components/NavBar/NavBar';
import { BottomNavbar } from '../../../components/BottomNavbar/BottomNavbar';
import Modal from '../../../components/Modal/Modal';
import Button from '../../../components/Button/Button';
import Initials from '../../../components/Initials/Initials';
import Badge from '../../../components/Badge/Badge';
import SearchBar from '../../../components/SearchBar/SearchBar';
import LoadingSpinner from '../../../components/LoadingSpinner/LoadingSpinner';
import EmptyState from '../../../components/EmptyState/EmptyState';
import StatCard from '../../../components/StatCard/StatCard';
import { BottomToast, type ToastType } from '../../../components/BottomToast/BottomToast';
import { SelectDropdown, type SelectOption } from '../../../components/Dropdown/SelectDropdown';
import { CalendarPicker } from '../../../components/CalendarPicker/CalendarPicker';

import {
  useCreateUserLeaveMutation,
  useRolesQuery,
  useUpdateUserMutation,
  useUserLeavesQuery,
  useUsersQuery,
} from '../../../api/useApiQueries';
import type { User, UserLeave } from '../../../api/Services/UserServices';
import { Role } from '../../../utils/Enums/Roles';
import { formatDate } from '../../../utils/dateHelpers';

interface RoleOptionItem {
  id: number;
  name: string;
  label: string;
}

const DEFAULT_ROLES: RoleOptionItem[] = [
  { id: Role.admin, name: 'admin', label: 'Admin' },
  { id: Role.manager, name: 'manager', label: 'Manager' },
  { id: Role.hr, name: 'hr', label: 'HR' },
  { id: Role.worker, name: 'worker', label: 'Worker' },
  { id: Role.user, name: 'user', label: 'User' },
];

function formatRoleLabel(name?: string, roleId?: number): string {
  if (name) {
    const clean = name.split('.')[0].trim();
    if (clean.toLowerCase() === 'hr') return 'HR';
    return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
  }
  const matched = DEFAULT_ROLES.find((r) => r.id === roleId);
  return matched ? matched.label : 'User';
}



/**
 * Groups sorted ISO date strings (YYYY-MM-DD) into contiguous [startDate, endDate] ranges.
 */
function groupDatesIntoRanges(dates: string[]): Array<{ startDate: string; endDate: string }> {
  if (dates.length === 0) return [];
  const sorted = [...dates].sort();
  const ranges: Array<{ startDate: string; endDate: string }> = [];

  let rangeStart = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    const prevDate = new Date(`${prev}T00:00:00Z`);
    const currDate = new Date(`${curr}T00:00:00Z`);
    const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      prev = curr;
    } else {
      ranges.push({ startDate: rangeStart, endDate: prev });
      rangeStart = curr;
      prev = curr;
    }
  }
  ranges.push({ startDate: rangeStart, endDate: prev });
  return ranges;
}

export function UserManagement() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    user: User;
    oldRoleId: number;
    oldRoleLabel: string;
    newRoleId: number;
    newRoleLabel: string;
  } | null>(null);

  const [selectedDates, setSelectedDates] = useState<string[]>([]);

  const [toastState, setToastState] = useState<{
    isOpen: boolean;
    type: ToastType;
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const showToast = (type: ToastType, message: string) => {
    setToastState({ isOpen: true, type, message });
  };

  // Queries & Mutations
  const usersQuery = useUsersQuery();
  const rolesQuery = useRolesQuery();
  const updateUserMutation = useUpdateUserMutation();
  const createUserLeaveMutation = useCreateUserLeaveMutation();
  const userLeavesQuery = useUserLeavesQuery(selectedUser?.id);

  const users = useMemo<User[]>(
    () => (Array.isArray(usersQuery.data) ? usersQuery.data : []),
    [usersQuery.data],
  );

  const roleOptions = useMemo<SelectOption<string>[]>(() => {
    const apiRoles = Array.isArray(rolesQuery.data) ? rolesQuery.data : [];
    if (apiRoles.length > 0) {
      return apiRoles.map((r) => ({
        value: String(r.id),
        label: formatRoleLabel(r.name, r.id),
      }));
    }
    return DEFAULT_ROLES.map((r) => ({
      value: String(r.id),
      label: r.label,
    }));
  }, [rolesQuery.data]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const refEmail = (u.referenceEmail || '').toLowerCase();
      const roleLabel = formatRoleLabel(u.role?.name, u.roleId).toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        refEmail.includes(q) ||
        roleLabel.includes(q)
      );
    });
  }, [users, searchQuery]);

  const activeUsersCount = useMemo(
    () => users.filter((u) => u.status === 'ACTIVE').length,
    [users],
  );

  // Build set of already-unavailable ISO dates for the selected user
  const userLeaves: UserLeave[] = useMemo(
    () => (Array.isArray(userLeavesQuery.data) ? userLeavesQuery.data : []),
    [userLeavesQuery.data],
  );

  const existingUnavailableDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const leave of userLeaves) {
      if (!leave.startDate) continue;
      const startStr = leave.startDate.split('T')[0];
      const endStr = (leave.endDate || leave.startDate).split('T')[0];
      const cur = new Date(`${startStr}T00:00:00Z`);
      const end = new Date(`${endStr}T00:00:00Z`);
      let safety = 0;
      while (cur <= end && safety < 366) {
        const y = cur.getUTCFullYear();
        const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
        const d = String(cur.getUTCDate()).padStart(2, '0');
        set.add(`${y}-${m}-${d}`);
        cur.setUTCDate(cur.getUTCDate() + 1);
        safety++;
      }
    }
    return set;
  }, [userLeaves]);

  const handleOpenUserModal = (user: User) => {
    setSelectedUser(user);
    setSelectedDates([]);
  };

  const handleCloseUserModal = () => {
    if (createUserLeaveMutation.isPending) return;
    setSelectedUser(null);
    setSelectedDates([]);
  };

  const handleRoleSelect = (user: User, newRoleValue: string) => {
    const newRoleId = Number(newRoleValue);
    if (isNaN(newRoleId) || newRoleId === user.roleId) return;

    const oldRoleLabel = formatRoleLabel(user.role?.name, user.roleId);
    const newRoleOption = roleOptions.find((opt) => Number(opt.value) === newRoleId);
    const newRoleLabel = newRoleOption ? newRoleOption.label : formatRoleLabel(undefined, newRoleId);

    setPendingRoleChange({
      user,
      oldRoleId: user.roleId,
      oldRoleLabel,
      newRoleId,
      newRoleLabel,
    });
  };

  const handleConfirmRoleChange = async () => {
    if (!pendingRoleChange) return;
    try {
      await updateUserMutation.mutateAsync({
        id: pendingRoleChange.user.id,
        data: { roleId: pendingRoleChange.newRoleId },
      });

      // If this user is currently open in the details modal, keep their role in sync
      if (selectedUser && selectedUser.id === pendingRoleChange.user.id) {
        setSelectedUser({
          ...selectedUser,
          roleId: pendingRoleChange.newRoleId,
          role: { name: pendingRoleChange.newRoleLabel.toLowerCase() },
        });
      }

      showToast(
        'success',
        `Updated ${pendingRoleChange.user.name}'s role to ${pendingRoleChange.newRoleLabel}.`,
      );
      setPendingRoleChange(null);
    } catch {
      showToast('error', 'Failed to update user role. Please try again.');
    }
  };

  const handleMarkUnavailable = async () => {
    if (!selectedUser || selectedDates.length === 0) return;

    const ranges = groupDatesIntoRanges(selectedDates);
    try {
      for (const range of ranges) {
        await createUserLeaveMutation.mutateAsync({
          userId: selectedUser.id,
          data: {
            startDate: range.startDate,
            endDate: range.endDate,
          },
        });
      }

      const dayCount = selectedDates.length;
      showToast(
        'success',
        `Marked ${selectedUser.name} unavailable for ${dayCount} ${dayCount === 1 ? 'day' : 'days'}.`,
      );
      setSelectedDates([]);
    } catch {
      showToast('error', 'Failed to mark user unavailable. Please try again.');
    }
  };

  const handleRefresh = async () => {
    await Promise.all([usersQuery.refetch(), rolesQuery.refetch()]);
    showToast('success', 'Users list refreshed');
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl min-w-0 flex-col bg-app-bg pb-28 text-text-primary font-sans overflow-x-hidden">
      <NavBar
        title="User Management"
        backUrl="/admin/activities"
        onRefreshClick={handleRefresh}
        isRefreshing={usersQuery.isFetching}
      />

      <div className="px-4 sm:px-6 pt-4 flex flex-col gap-5 min-w-0">
        {/* Summary Metrics */}
        <section className="grid grid-cols-2 sm:grid-cols-2 gap-3">
          <StatCard
            title="Total Users"
            value={usersQuery.isLoading ? '...' : users.length}
            subtitle="Registered accounts"
            icon={<Users size={20} />}
            iconVariant="primary"
          />
          <StatCard
            title="Active Users"
            value={usersQuery.isLoading ? '...' : activeUsersCount}
            subtitle="Eligible for meal planning"
            icon={<UserCheck size={20} />}
            iconVariant="primary"
          />
        </section>

        {/* Search & Table Header */}
        <section className="flex flex-col gap-3 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-text-primary">
                All Users ({filteredUsers.length})
              </h2>
              <p className="text-xs text-text-secondary">
                Tap a user row to view details and schedule unavailability, or use the role dropdown to change roles.
              </p>
            </div>
          </div>

          <SearchBar
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onClear={() => setSearchQuery('')}
            placeholder="Search users by name, email, or role..."
          />

          {/* Users Table Card */}
          <div className="w-full min-w-0 rounded-2xl border border-border bg-surface shadow-2xs overflow-hidden">
            {usersQuery.isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 text-text-secondary">
                <LoadingSpinner />
                <p className="mt-3 text-xs sm:text-sm">Loading users...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="py-10 px-4">
                <EmptyState
                  title="No users found"
                  description={
                    searchQuery
                      ? `No users match "${searchQuery}".`
                      : 'No users are currently registered.'
                  }
                />
              </div>
            ) : (
              <div className="w-full overflow-x-auto">
                <table className="w-full table-fixed text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-muted/60 text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      <th className="py-3 px-3 sm:px-4">User</th>
                      <th className="py-3 px-3 sm:px-4 w-36 sm:w-44">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-sm">
                    {filteredUsers.map((user) => {
                      return (
                        <tr
                          key={user.id}
                          data-testid={`user-row-${user.id}`}
                          onClick={() => handleOpenUserModal(user)}
                          className="hover:bg-surface-muted/60 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-3 sm:px-4 min-w-0">
                            <p className="font-bold text-text-primary truncate">{user.name}</p>
                          </td>

                          <td
                            className="py-3.5 px-3 sm:px-4"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <SelectDropdown
                              aria-label={`Role for ${user.name}`}
                              value={String(user.roleId)}
                              options={roleOptions}
                              onChange={(newVal) => handleRoleSelect(user, newVal)}
                              className="w-full"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Role Change Confirmation Modal */}
      <Modal
        isOpen={Boolean(pendingRoleChange)}
        onClose={() => !updateUserMutation.isPending && setPendingRoleChange(null)}
        variant="center"
        showCloseButton={!updateUserMutation.isPending}
      >
        {pendingRoleChange && (
          <div className="p-5 font-sans text-text-primary flex flex-col gap-4 max-w-sm mx-auto">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                <Shield size={20} />
              </div>
              <div>
                <h3 className="text-base font-bold text-text-primary">Confirm Role Change</h3>
                <p className="text-xs text-text-secondary">
                  Update permissions for {pendingRoleChange.user.name}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              Are you sure you want to change{' '}
              <strong className="text-text-primary">{pendingRoleChange.user.name}</strong>&apos;s role
              from <strong className="text-text-primary">{pendingRoleChange.oldRoleLabel}</strong> to{' '}
              <strong className="text-primary">{pendingRoleChange.newRoleLabel}</strong>?
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                label="Cancel"
                disabled={updateUserMutation.isPending}
                onClick={() => setPendingRoleChange(null)}
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                label="Confirm"
                pending={updateUserMutation.isPending}
                disabled={updateUserMutation.isPending}
                onClick={handleConfirmRoleChange}
              />
            </div>
          </div>
        )}
      </Modal>

      {/* User Details & Unavailability Calendar Modal */}
      <Modal
        isOpen={Boolean(selectedUser)}
        onClose={handleCloseUserModal}
        variant="center"
        showCloseButton={!createUserLeaveMutation.isPending}
      >
        {selectedUser && (
          <div className="p-5 font-sans text-text-primary flex flex-col gap-5 max-h-[85vh] overflow-y-auto">
            {/* User Header & Details */}
            <div className="flex items-start gap-3.5 border-b border-border pb-4">
              <Initials
                name={selectedUser.name}
                size="lg"
                rounded="xl"
                variant="primary"
                className="shadow-2xs"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-text-primary truncate">
                    {selectedUser.name}
                  </h3>
                </div>
                <div className="mt-1.5 flex flex-col text-xs text-text-secondary">
                  <span className="flex items-center gap-1 truncate">
                    <span>{formatRoleLabel(selectedUser.role?.name, selectedUser.roleId)}</span>
                    <span>•</span>
                    <span>{formatRoleLabel(selectedUser.status)}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Calendar Section for Marking Unavailability */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                    Availability Calendar
                  </h4>
                  <p className="text-xs text-text-secondary mt-0.5">
                    Tap a day or multiple days to mark {selectedUser.name.split(' ')[0]} unavailable.
                  </p>
                </div>
              </div>

              <CalendarPicker
                key={selectedUser.id}
                selectedDates={selectedDates}
                onChange={setSelectedDates}
                highlightedDates={existingUnavailableDateSet}
                highlightedLabel="Unavailable"
                disabled={createUserLeaveMutation.isPending}
              />

              {/* Action Bar for Selected Dates */}
              <div className="flex items-center justify-between gap-2">
                {selectedDates.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedDates([])}
                    className="text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer"
                  >
                    Clear selection
                  </button>
                )}

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  label="Save"
                  disabled={selectedDates.length === 0 || createUserLeaveMutation.isPending}
                  pending={createUserLeaveMutation.isPending}
                  onClick={handleMarkUnavailable}
                />
              </div>

              {/* Existing Unavailability / Leave Periods */}
              {userLeaves.length > 0 && (
                <div className="mt-1 space-y-2">
                  <h5 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                    Scheduled Unavailability
                  </h5>
                  <div className="divide-y divide-border rounded-xl border border-border bg-surface-muted/40 max-h-36 overflow-y-auto">
                    {userLeaves.map((leave) => (
                      <div
                        key={leave.id}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Check size={13} className="text-primary shrink-0" />
                          <span className="font-semibold text-text-primary">
                            {formatDate(leave.startDate)}
                            {leave.endDate && leave.endDate !== leave.startDate
                              ? ` – ${formatDate(leave.endDate)}`
                              : ''}
                          </span>
                        </div>
                        <Badge
                          variant="warning"
                          size="xs"
                          label={`${leave.daysCount || 1} ${(leave.daysCount || 1) === 1 ? 'day' : 'days'}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <BottomToast
        isOpen={toastState.isOpen}
        onClose={() => setToastState((prev) => ({ ...prev, isOpen: false }))}
        type={toastState.type}
        message={toastState.message}
      />

      <BottomNavbar activeTab="admin" />
    </main>
  );
}

export default UserManagement;
