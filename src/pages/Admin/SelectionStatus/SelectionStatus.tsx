import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Loader2,
  Lock,
  Pen,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
  UserCheck,
  UserX,
  Users,
  Utensils,
  X,
  Zap,
} from 'lucide-react';

import { NavBar } from '../../../components/NavBar/NavBar';
import Modal from '../../../components/Modal/Modal';
import { BottomToast, type ToastType } from '../../../components/BottomToast/BottomToast';
import LoadingSpinner from '../../../components/LoadingSpinner/LoadingSpinner';
import Button from '../../../components/Button/Button';
import ButtonCluster from '../../../components/ButtonCluster/ButtonCluster';
import Badge from '../../../components/Badge/Badge';
import EmptyState from '../../../components/EmptyState/EmptyState';
import SearchBar from '../../../components/SearchBar/SearchBar';
import { Card } from '../../../components/Card/Card';
import StatCard from '../../../components/StatCard/StatCard';
import NavigationArrows from '../../../components/NavigationArrows/NavigationArrows';
import Initials from '../../../components/Initials/Initials';

import {
  useActivateWeeklySelectionsMutation,
  useAdminOverrideSelectionsMutation,
  useAutoSelectMutation,
  useBulkDeleteGuestSelectionsMutation,
  useCreateWeekScheduleMutation,
  useCustomNotifyMutation,
  useDeleteGuestSelectionMutation,
  useMenuDaysQuery,
  useMenuMealsQuery,
  useMenusQuery,
  useSubmitWeeklySelectionsMutation,
  useUpdateWeekScheduleMutation,
  useUsersQuery,
  useWeeklyGuestSelectionsQuery,
  useWeeklyHolidaysQuery,
  useWeeklyNoSelectionsQuery,
  useWeeklyWithSelectionsQuery,
  useWeekScheduleQuery,
} from '../../../api/useApiQueries';
import { formatWeekDateRange, getDateFromISOWeek, getISOWeekAndYear } from '../../../utils/dateHelpers';
import { formatPendingUsersForClipboard } from '../../../utils/pendingUsersHelpers';
import type { User } from '../../../api/Services/UserServices';
import {
  mealSelectionService,
  type AutoSelectMealItem,
  type AutoSelectResponse,
  type CreateSelectionRequest,
  type WeeklyGuestSelectionItem,
  type UserWithoutWeeklySelections,
} from '../../../api/Services/MealSelectionServices';
import { DeleteGuestSelectionModal } from './DeleteGuestSelectionModal';
import {
  ViewUserSelectionsModal,
  type WeeklySelectionItemDisplay,
} from './ViewUserSelectionsModal';
import { ManageSelectionsContent, WEEKDAYS } from './ManageSelectionsPage';
import Tabs from '../../../components/Tabs/Tabs';
import Checkbox from '../../../components/Checkbox/Checkbox';

type ActiveStatusTab = 'pending' | 'submitted' | 'guests';
type SelectionStatusViewMode = 'overview' | 'manage';

export function SelectionStatus() {
  const navigate = useNavigate();
  const currentWeekInfo = useMemo(() => getISOWeekAndYear(), []);

  const [selectedWeek, setSelectedWeek] = useState<number>(currentWeekInfo.week);
  const [selectedYear, setSelectedYear] = useState<number>(currentWeekInfo.year);
  const [activeTab, setActiveTab] = useState<ActiveStatusTab>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedGuestIds, setSelectedGuestIds] = useState<number[]>([]);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isBulkGuestDeleteModalOpen, setIsBulkGuestDeleteModalOpen] = useState(false);
  const [targetStatusToSet, setTargetStatusToSet] = useState<'ACTIVE' | 'CLOSED'>('CLOSED');
  const [isCopied, setIsCopied] = useState(false);

  // View state & modals for guest selection deletion and user selection viewing
  const [viewMode, setViewMode] = useState<SelectionStatusViewMode>('overview');
  const [deletingGuestItem, setDeletingGuestItem] = useState<WeeklyGuestSelectionItem | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);

  // Manual Schedule Modal & Activation State
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [selectedMenuIdForSchedule, setSelectedMenuIdForSchedule] = useState<number | null>(null);

  // User Notification State
  const [notifyingUserId, setNotifyingUserId] = useState<number | null>(null);
  const [isBatchNotifying, setIsBatchNotifying] = useState(false);

  // Autoselect For User State & Modals
  const [autoSelectingUserId, setAutoSelectingUserId] = useState<number | null>(null);
  const [activeAutoSelectUser, setActiveAutoSelectUser] = useState<User | null>(null);
  const [isAutoSelectConfirmOpen, setIsAutoSelectConfirmOpen] = useState(false);
  const [isConfirmingAutoSelect, setIsConfirmingAutoSelect] = useState(false);
interface AutoSelectedDayEntry {
  dayMealId?: number | null;
  mealID?: number | null;
  mealName: string;
  mealImagePath?: string | null;
  calories?: number | null;
  selectionType?: WeeklySelectionItemDisplay['selectionType'];
}

type AutoSelectDaySelectionValue = number | 'HOLIDAY' | 'UNAVAILABLE';

  const [autoSelectDisplayItems, setAutoSelectDisplayItems] = useState<WeeklySelectionItemDisplay[]>([]);
  const [autoSelectedByDayId, setAutoSelectedByDayId] = useState<Record<number, AutoSelectDaySelectionValue>>({});
  const [autoSelectedByDayName, setAutoSelectedByDayName] = useState<Record<string, AutoSelectedDayEntry>>({});
  const [savedAutoSelectionsByUser, setSavedAutoSelectionsByUser] = useState<
    Record<
      number,
      {
        displayItems: WeeklySelectionItemDisplay[];
        dayIdMap: Record<number, AutoSelectDaySelectionValue>;
        dayNameMap: Record<string, AutoSelectedDayEntry>;
      }
    >
  >({});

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

  // Queries
  const weekScheduleQuery = useWeekScheduleQuery(selectedWeek, selectedYear);
  const targetDateString = useMemo(() => {
    return getDateFromISOWeek(selectedWeek, selectedYear).toISOString();
  }, [selectedWeek, selectedYear]);

  const noSelectionsQuery = useWeeklyNoSelectionsQuery(targetDateString);
  const withSelectionsQuery = useWeeklyWithSelectionsQuery(targetDateString);
  const guestSelectionsQuery = useWeeklyGuestSelectionsQuery(targetDateString);
  const allUsersQuery = useUsersQuery();
  const menusQuery = useMenusQuery({ enabled: isScheduleModalOpen });

  const currentSchedule = weekScheduleQuery.data;
  const currentMenuId = currentSchedule?.menu?.id ?? 0;
  const menuDaysQuery = useMenuDaysQuery(currentMenuId);
  const menuMealsQuery = useMenuMealsQuery(currentMenuId);
  const holidaysQuery = useWeeklyHolidaysQuery(selectedWeek, selectedYear);

  // Mutations
  const updateScheduleMutation = useUpdateWeekScheduleMutation();
  const submitWeeklyMutation = useSubmitWeeklySelectionsMutation();
  const deleteGuestMutation = useDeleteGuestSelectionMutation();
  const bulkDeleteGuestMutation = useBulkDeleteGuestSelectionsMutation();
  const createWeekScheduleMutation = useCreateWeekScheduleMutation();
  const activateWeeklyMutation = useActivateWeeklySelectionsMutation();
  const customNotifyMutation = useCustomNotifyMutation();
  const adminOverrideMutation = useAdminOverrideSelectionsMutation();
  const autoSelectMutation = useAutoSelectMutation();

  const isScheduleActive = currentSchedule?.status === 'ACTIVE';
  const hasSchedule = Boolean(currentSchedule);

  // Filter only ACTIVE users from all users list
  const allActiveUsers = useMemo<User[]>(() => {
    return allUsersQuery.data ?? [];
  }, [allUsersQuery.data]);

  // Derive users lists based on active user filtering
  const rawPendingUsers = useMemo<UserWithoutWeeklySelections[]>(() => {
    if (!hasSchedule) return [];
    return noSelectionsQuery.data ?? [];
  }, [hasSchedule, noSelectionsQuery.data]);

  const rawSubmittedUsers = useMemo<User[]>(() => {
    if (!hasSchedule) return [];
    return withSelectionsQuery.data ?? [];
  }, [hasSchedule, withSelectionsQuery.data]);

  const rawGuestSelections = useMemo<WeeklyGuestSelectionItem[]>(() => {
    return guestSelectionsQuery.data ?? [];
  }, [guestSelectionsQuery.data]);

  // Search filtering
  const filteredPendingUsers = useMemo<UserWithoutWeeklySelections[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawPendingUsers;
    return rawPendingUsers.filter(
      (u: UserWithoutWeeklySelections) =>
        u.name.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)),
    );
  }, [rawPendingUsers, searchQuery]);

  const filteredSubmittedUsers = useMemo<User[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawSubmittedUsers;
    return rawSubmittedUsers.filter(
      (u: User) =>
        u.name.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)),
    );
  }, [rawSubmittedUsers, searchQuery]);

  const filteredGuestSelections = useMemo<WeeklyGuestSelectionItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawGuestSelections;
    return rawGuestSelections.filter((g: WeeklyGuestSelectionItem) => {
      const day = g.menuDay?.day || '';
      const dish = g.dayMeal?.meal?.name || '';
      const createdBy = g.createdByUser?.name || '';
      return (
        day.toLowerCase().includes(q) ||
        dish.toLowerCase().includes(q) ||
        createdBy.toLowerCase().includes(q)
      );
    });
  }, [rawGuestSelections, searchQuery]);

  // Statistics
  const totalUsersCount = allActiveUsers.length || (rawPendingUsers.length + rawSubmittedUsers.length);
  const pendingCount = hasSchedule ? rawPendingUsers.length : 0;
  const submittedCount = hasSchedule ? rawSubmittedUsers.length : 0;
  const completionPercentage =
    hasSchedule && totalUsersCount > 0 ? Math.round((submittedCount / totalUsersCount) * 100) : 0;

  const totalGuestMealsCount = useMemo(
    () => rawGuestSelections.reduce((sum, g) => sum + (g.guestCount || 1), 0),
    [rawGuestSelections],
  );

  // Handlers for week navigation
  const handlePrevWeek = () => {
    setSelectedUserIds([]);
    setSelectedGuestIds([]);
    if (selectedWeek === 1) {
      setSelectedWeek(52);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedWeek((prev) => prev - 1);
    }
  };

  const handleNextWeek = () => {
    setSelectedUserIds([]);
    setSelectedGuestIds([]);
    if (selectedWeek === 52) {
      setSelectedWeek(1);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedWeek((prev) => prev + 1);
    }
  };

  const handleRefresh = async () => {
    await Promise.all([
      weekScheduleQuery.refetch(),
      noSelectionsQuery.refetch(),
      withSelectionsQuery.refetch(),
      guestSelectionsQuery.refetch(),
      allUsersQuery.refetch(),
    ]);
    showToast('success', 'Selection status refreshed');
  };

  // Open confirmation modal for toggle
  const handleToggleClick = () => {
    if (!currentSchedule) {
      showToast('error', 'Cannot toggle status: No menu is scheduled for this week.');
      return;
    }
    const nextStatus = isScheduleActive ? 'CLOSED' : 'ACTIVE';
    setTargetStatusToSet(nextStatus);
    setIsConfirmModalOpen(true);
  };

  // Confirm status change
  const handleConfirmStatusChange = async () => {
    if (!currentSchedule) return;
    try {
      await updateScheduleMutation.mutateAsync({
        id: currentSchedule.id,
        data: { status: targetStatusToSet },
      });

      if (targetStatusToSet === 'CLOSED') {
        try {
          await submitWeeklyMutation.mutateAsync({
            weekNumber: selectedWeek,
            year: selectedYear,
            status: 'SUBMITTED',
          });
        } catch {
          // Non-blocking submission update
        }
      }

      setIsConfirmModalOpen(false);
      showToast(
        'success',
        targetStatusToSet === 'CLOSED'
          ? `Meal selection for Week ${selectedWeek} has been CLOSED.`
          : `Meal selection for Week ${selectedWeek} is now OPEN.`,
      );
      void weekScheduleQuery.refetch();
      void noSelectionsQuery.refetch();
      void withSelectionsQuery.refetch();
      void guestSelectionsQuery.refetch();
    } catch {
      showToast('error', 'Failed to update selection status. Please try again.');
    }
  };

  // Selection handlers
  const handleToggleSelectUser = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId],
    );
  };

  const isAllSelected =
    filteredPendingUsers.length > 0 &&
    filteredPendingUsers.every((u) => selectedUserIds.includes(u.id));

  const handleToggleSelectAll = () => {
    if (isAllSelected) {
      const visibleIds = new Set(filteredPendingUsers.map((u) => u.id));
      setSelectedUserIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const visibleIds = filteredPendingUsers.map((u) => u.id);
      setSelectedUserIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleClearSelection = () => {
    setSelectedUserIds([]);
  };

  const handleBatchSelectMeals = () => {
    if (selectedUserIds.length === 0) return;
    navigate(
      `/select-meal?forSomeone=true&userIds=${selectedUserIds.join(',')}&week=${selectedWeek}&year=${selectedYear}`,
    );
  };

  // Copy user names list to clipboard
  const handleCopyNames = async () => {
    if (!filteredPendingUsers.length) return;
    const formattedText = formatPendingUsersForClipboard(filteredPendingUsers);
    if (!formattedText) return;
    try {
      await navigator.clipboard.writeText(formattedText);
      setIsCopied(true);
      showToast(
        'success',
        `Copied ${filteredPendingUsers.length} user name${filteredPendingUsers.length === 1 ? '' : 's'} to clipboard!`,
      );
      setTimeout(() => setIsCopied(false), 2500);
    } catch {
      showToast('error', 'Failed to copy names to clipboard.');
    }
  };

  const menuDays = useMemo(() => (Array.isArray(menuDaysQuery.data) ? menuDaysQuery.data : []), [menuDaysQuery.data]);
  const menuDayMeals = useMemo(() => (Array.isArray(menuMealsQuery.data) ? menuMealsQuery.data : []), [menuMealsQuery.data]);
  const weeklyHolidays = useMemo(
    () => (Array.isArray(holidaysQuery.data) ? holidaysQuery.data.filter((h) => !h.isIgnored) : []),
    [holidaysQuery.data],
  );

  const handleCreateSchedule = async () => {
    if (!selectedMenuIdForSchedule) return;
    try {
      const newSchedule = await createWeekScheduleMutation.mutateAsync({
        week: selectedWeek,
        year: selectedYear,
        menuId: selectedMenuIdForSchedule,
      });

      try {
        await activateWeeklyMutation.mutateAsync({
          weekNumber: selectedWeek,
          year: selectedYear,
          weekMenuScheduleId: newSchedule.id,
        });
      } catch {
        // Non-blocking activation
      }

      showToast(
        'success',
        `Menu scheduled and activated for Week ${selectedWeek}!`,
      );
      setIsScheduleModalOpen(false);
      void weekScheduleQuery.refetch();
      void noSelectionsQuery.refetch();
      void withSelectionsQuery.refetch();
    } catch {
      showToast('error', 'Failed to schedule menu. Please try again.');
    }
  };

  const handleExitManageMode = () => {
    setViewMode('overview');
    void noSelectionsQuery.refetch();
    void withSelectionsQuery.refetch();
    void guestSelectionsQuery.refetch();
  };

  const handleActivateSchedule = async () => {
    if (!currentSchedule) return;
    try {
      const res = await activateWeeklyMutation.mutateAsync({
        weekNumber: selectedWeek,
        year: selectedYear,
        weekMenuScheduleId: currentSchedule.id,
      });
      const count = res?.autoSubmittedCount ?? 0;
      showToast(
        'success',
        `Week ${selectedWeek} schedule activated! Auto-submitted presets for ${count} user${count === 1 ? '' : 's'}.`,
      );
      void weekScheduleQuery.refetch();
      void noSelectionsQuery.refetch();
      void withSelectionsQuery.refetch();
      void guestSelectionsQuery.refetch();
    } catch {
      showToast('error', 'Failed to activate weekly selections. Please try again.');
    }
  };

  const handleNotifyUser = async (user: User) => {
    setNotifyingUserId(user.id);
    try {
      await customNotifyMutation.mutateAsync({
        userIds: [user.id],
        type: 'MEAL_UNSELECTED_REMINDER',
        title: 'Meal Selection Reminder',
        message: `Hi ${user.name.split(' ')[0]}, please remember to select your meals for Week ${selectedWeek}!`,
      });
      showToast('success', `Sent reminder notification to ${user.name}.`);
    } catch {
      showToast('error', `Failed to send reminder to ${user.name}.`);
    } finally {
      setNotifyingUserId(null);
    }
  };

  const handleBatchNotifyUsers = async () => {
    if (selectedUserIds.length === 0) return;
    setIsBatchNotifying(true);
    try {
      await customNotifyMutation.mutateAsync({
        userIds: selectedUserIds,
        type: 'MEAL_UNSELECTED_REMINDER',
        title: 'Meal Selection Reminder',
        message: `Please remember to select your meals for Week ${selectedWeek}!`,
      });
      showToast('success', `Sent reminder notifications to ${selectedUserIds.length} users.`);
      setSelectedUserIds([]);
    } catch {
      showToast('error', 'Failed to send batch notifications.');
    } finally {
      setIsBatchNotifying(false);
    }
  };

  const handleAutoSelectForUser = async (user: User) => {
    if (!currentSchedule) {
      showToast('error', 'Please schedule a menu for this week first.');
      return;
    }
    const targetMenuId = currentSchedule.menu?.id;
    if (!targetMenuId) {
      showToast('error', 'No menu found on the active schedule.');
      return;
    }

    setAutoSelectingUserId(user.id);
    let apiResult: AutoSelectResponse | null = null;
    try {
      if (typeof autoSelectMutation?.mutateAsync === 'function') {
        apiResult = await autoSelectMutation.mutateAsync(targetMenuId);
      } else {
        apiResult = await mealSelectionService.autoSelect(targetMenuId);
      }
    } catch {
      apiResult = null;
    }

    const holidaySet = new Set(
      weeklyHolidays
        .map((h) => h.dayName?.toUpperCase())
        .filter((d): d is string => Boolean(d)),
    );

    const parsedByDayName: Record<string, AutoSelectedDayEntry> = {};
    const parsedByDayId: Record<number, AutoSelectDaySelectionValue> = {};

    const applyAutoSelectItem = (item: AutoSelectMealItem, explicitDayKey?: string) => {
      const mDayId = item.menuDayId ?? item.menuDay?.id;
      const matchedMenuDay = mDayId ? menuDays.find((d) => d.id === mDayId) : undefined;
      const dayKey = (
        explicitDayKey ||
        item.menuDay?.day ||
        item.dayName ||
        item.day ||
        matchedMenuDay?.day ||
        ''
      )
        .toString()
        .toUpperCase();

      const dayMealId = item.dayMealId ?? item.dayMeal?.id ?? null;
      const matchedDayMeal = dayMealId
        ? menuDayMeals.find((dm) => dm.id === dayMealId)
        : undefined;
      const mealID =
        item.mealID ?? item.dayMeal?.meal?.id ?? matchedDayMeal?.meal?.id ?? null;
      const selectionType =
        item.selectionType ||
        (dayMealId || item.mealName || matchedDayMeal ? 'MEAL' : undefined);
      const mealName =
        item.mealName ||
        item.dayMeal?.meal?.name ||
        matchedDayMeal?.meal?.name ||
        (selectionType === 'HOLIDAY'
          ? 'Holiday'
          : selectionType === 'UNAVAILABLE' || selectionType === 'NO_MEAL'
            ? 'Unavailable'
            : 'No selection');

      if (dayKey) {
        parsedByDayName[dayKey] = {
          dayMealId,
          mealID,
          mealName,
          mealImagePath:
            item.mealImagePath ??
            item.dayMeal?.meal?.imagePath ??
            matchedDayMeal?.meal?.imagePath ??
            null,
          calories:
            item.calories ??
            item.dayMeal?.meal?.calories ??
            matchedDayMeal?.meal?.calories ??
            null,
          selectionType,
        };
      }

      if (mDayId) {
        if (selectionType === 'HOLIDAY') {
          parsedByDayId[mDayId] = 'HOLIDAY';
        } else if (selectionType === 'UNAVAILABLE' || selectionType === 'NO_MEAL') {
          parsedByDayId[mDayId] = 'UNAVAILABLE';
        } else if (dayMealId) {
          parsedByDayId[mDayId] = dayMealId;
        }
      }
    };

    if (apiResult) {
      if (Array.isArray(apiResult)) {
        for (const item of apiResult as AutoSelectMealItem[]) {
          applyAutoSelectItem(item);
        }
      } else if (typeof apiResult === 'object') {
        const recordObj = apiResult as Record<string, unknown>;
        const sourceMap =
          (recordObj.mealSelections as Record<string, AutoSelectMealItem>) ||
          (Array.isArray(recordObj.selections) ? null : (recordObj as Record<string, AutoSelectMealItem>));

        if (Array.isArray(recordObj.selections)) {
          for (const item of recordObj.selections as AutoSelectMealItem[]) {
            applyAutoSelectItem(item);
          }
        } else if (sourceMap) {
          for (const [key, val] of Object.entries(sourceMap)) {
            if (!val || typeof val !== 'object') continue;
            applyAutoSelectItem(val, key);
          }
        }
      }
    }

    // Default weekdays mapping
    for (const dayName of WEEKDAYS) {
      const dayUpper = dayName.toUpperCase();
      const mDay = menuDays.find((d) => (d.day || '').toUpperCase() === dayUpper);
      if (!mDay) continue;

      if (parsedByDayName[dayUpper]) {
        if (parsedByDayId[mDay.id] === undefined && parsedByDayName[dayUpper].dayMealId) {
          parsedByDayId[mDay.id] = parsedByDayName[dayUpper].dayMealId;
        }
        continue;
      }

      if (holidaySet.has(dayUpper)) {
        parsedByDayId[mDay.id] = 'HOLIDAY';
        parsedByDayName[dayUpper] = {
          mealName: 'Holiday',
          selectionType: 'HOLIDAY',
        };
      } else {
        const availableForDay = menuDayMeals.filter(
          (dm) => dm.menuDayId === mDay.id && dm.isActive,
        );
        if (availableForDay.length > 0) {
          const chosen = availableForDay[0];
          parsedByDayId[mDay.id] = chosen.id;
          parsedByDayName[dayUpper] = {
            dayMealId: chosen.id,
            mealID: chosen.meal?.id ?? null,
            mealName: chosen.meal?.name || 'Meal',
            mealImagePath: chosen.meal?.imagePath ?? null,
            calories: chosen.meal?.calories ?? null,
            selectionType: 'MEAL',
          };
        } else {
          parsedByDayId[mDay.id] = 'UNAVAILABLE';
          parsedByDayName[dayUpper] = {
            mealName: 'Unavailable',
            selectionType: 'UNAVAILABLE',
          };
        }
      }
    }

    const displayList: WeeklySelectionItemDisplay[] = WEEKDAYS.map((dayName) => {
      const meta = parsedByDayName[dayName.toUpperCase()];
      return {
        day: dayName,
        mealName: meta?.mealName || 'No selection',
        mealImagePath: meta?.mealImagePath ?? null,
        calories: meta?.calories ?? null,
        selectionType: meta?.selectionType,
      };
    });

    setActiveAutoSelectUser(user);
    setAutoSelectedByDayId(parsedByDayId);
    setAutoSelectedByDayName(parsedByDayName);
    setAutoSelectDisplayItems(displayList);
    setSavedAutoSelectionsByUser((prev) => ({
      ...prev,
      [user.id]: {
        displayItems: displayList,
        dayIdMap: parsedByDayId,
        dayNameMap: parsedByDayName,
      },
    }));
    setAutoSelectingUserId(null);
    setIsAutoSelectConfirmOpen(true);
  };

  const handleViewGeneratedSelections = (user: User) => {
    const saved = savedAutoSelectionsByUser[user.id];
    if (!saved) return;
    setActiveAutoSelectUser(user);
    setAutoSelectDisplayItems(saved.displayItems);
    setAutoSelectedByDayId(saved.dayIdMap);
    setAutoSelectedByDayName(saved.dayNameMap);
    setIsAutoSelectConfirmOpen(true);
  };

  const handleEditAutoSelections = () => {
    if (!activeAutoSelectUser) return;
    setIsAutoSelectConfirmOpen(false);
    navigate(
      `/select-meal?forSomeone=true&userId=${activeAutoSelectUser.id}&week=${selectedWeek}&year=${selectedYear}`,
      {
        state: {
          initialSelections: autoSelectedByDayId,
          initialDaySelections: autoSelectedByDayName,
        },
      },
    );
  };

  const handleConfirmAutoSelections = async () => {
    if (!activeAutoSelectUser || !currentSchedule) return;
    setIsConfirmingAutoSelect(true);
    try {
      const payload: CreateSelectionRequest[] = [];
      for (const mDay of menuDays) {
        const sel = autoSelectedByDayId[mDay.id];
        if (sel === undefined) continue;
        if (sel === 'HOLIDAY') {
          payload.push({
            dayMealId: null,
            selectionType: 'HOLIDAY',
            createdFor: activeAutoSelectUser.id,
            weekMenuScheduleId: currentSchedule.id,
            menuDayId: mDay.id,
          });
        } else if (sel === 'UNAVAILABLE') {
          payload.push({
            dayMealId: null,
            selectionType: 'UNAVAILABLE',
            createdFor: activeAutoSelectUser.id,
            weekMenuScheduleId: currentSchedule.id,
            menuDayId: mDay.id,
          });
        } else if (typeof sel === 'number') {
          payload.push({
            dayMealId: sel,
            selectionType: 'MEAL',
            createdFor: activeAutoSelectUser.id,
            weekMenuScheduleId: currentSchedule.id,
            menuDayId: mDay.id,
          });
        }
      }

      if (payload.length > 0) {
        await adminOverrideMutation.mutateAsync(payload);
        showToast('success', `Meal selections confirmed for ${activeAutoSelectUser.name}.`);
        void noSelectionsQuery.refetch();
        void withSelectionsQuery.refetch();
      }
      setIsAutoSelectConfirmOpen(false);
    } catch {
      showToast('error', 'Failed to confirm selections. Please try again.');
    } finally {
      setIsConfirmingAutoSelect(false);
    }
  };

  // Guest selection state and handlers
  const isGuestFetching = guestSelectionsQuery.isFetching && !guestSelectionsQuery.isLoading;
  const isGuestActionDisabled =
    deleteGuestMutation.isPending ||
    bulkDeleteGuestMutation.isPending ||
    guestSelectionsQuery.isFetching ||
    allUsersQuery.isFetching;

  const singlePortionGuestItems = useMemo(
    () => filteredGuestSelections.filter((item) => item.guestCount === 1),
    [filteredGuestSelections],
  );

  const isAllGuestSelected =
    singlePortionGuestItems.length > 0 &&
    singlePortionGuestItems.every((item) => selectedGuestIds.includes(item.id));

  const handleToggleSelectGuest = (id: number) => {
    setSelectedGuestIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleSelectAllGuest = () => {
    if (isAllGuestSelected) {
      const visibleSinglePortionIds = new Set(singlePortionGuestItems.map((item) => item.id));
      setSelectedGuestIds((prev) => prev.filter((id) => !visibleSinglePortionIds.has(id)));
    } else {
      const visibleSinglePortionIds = singlePortionGuestItems.map((item) => item.id);
      setSelectedGuestIds((prev) => Array.from(new Set([...prev, ...visibleSinglePortionIds])));
    }
  };

  const handleClearGuestSelection = () => {
    setSelectedGuestIds([]);
  };

  const handleConfirmBulkDeleteGuest = async () => {
    if (selectedGuestIds.length === 0) return;
    try {
      const countToDelete = selectedGuestIds.length;
      const result = await bulkDeleteGuestMutation.mutateAsync(selectedGuestIds);
      setSelectedGuestIds([]);
      setIsBulkGuestDeleteModalOpen(false);
      showToast('success', result.message || `Deleted ${countToDelete} guest selection(s).`);
      void guestSelectionsQuery.refetch();
    } catch {
      showToast('error', 'Failed to delete selected guest meals. Please try again.');
    }
  };

  // Guest selection deletion handling - opens modal for confirmation/portion selection
  const handleGuestDeleteClick = (item: WeeklyGuestSelectionItem) => {
    setDeletingGuestItem(item);
  };

  const handleConfirmDeleteGuestModal = async (
    item: WeeklyGuestSelectionItem,
    count: number,
  ) => {
    try {
      const result = await deleteGuestMutation.mutateAsync({ id: item.id, count });
      setDeletingGuestItem(null);
      showToast('success', result.message || 'Guest selection updated.');
      void guestSelectionsQuery.refetch();
    } catch {
      showToast('error', 'Failed to delete guest selection. Please try again.');
    }
  };

  const isUpdating = updateScheduleMutation.isPending || submitWeeklyMutation.isPending;
  const isLoading =
    weekScheduleQuery.isLoading ||
    noSelectionsQuery.isLoading ||
    withSelectionsQuery.isLoading ||
    guestSelectionsQuery.isLoading;

  const isRefreshing =
    weekScheduleQuery.isFetching ||
    noSelectionsQuery.isFetching ||
    withSelectionsQuery.isFetching ||
    guestSelectionsQuery.isFetching;

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-28 text-text-primary font-sans">
      {/* Top Navigation */}
      <NavBar
        title="Selection Status"
        backUrl="/admin/activities"
        onRefreshClick={handleRefresh}
        isRefreshing={isRefreshing}
      />

      <div className="px-4 sm:px-6 pt-4 flex flex-col gap-5">
        {/* Week Selector Bar */}
        <Card>
          <div className="flex flex-col items-center justify-center p-4 gap-5">
            <div className="flex flex-row items-center gap-2">
              {currentSchedule && (
                <>
                  <div className="flex items-center gap-1.5 uppercase text-sm font-semibold text-text-primary">
                    <span
                      className="truncate max-w-[160px] sm:max-w-[200px]"
                      title={currentSchedule.menu.title}
                    >
                      {currentSchedule.menu.title}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      isScheduleActive ? 'text-primary' : 'text-danger'
                    }`}
                  >
                    <span className="relative flex h-2 w-2 shrink-0">
                      {isScheduleActive && (
                        <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 animate-ping" />
                      )}
                      <span
                        className={`relative inline-flex h-2 w-2 rounded-full ${
                          isScheduleActive ? 'bg-primary animate-pulse' : 'bg-danger'
                        }`}
                      />
                    </span>
                    <span>{isScheduleActive ? 'OPEN' : 'CLOSED'}</span>
                  </span>
                </>
              )}
            </div>

            <NavigationArrows
              ariaSectionName="week"
              prevDisabled={false}
              nextDisabled={false}
              onNextClick={handleNextWeek}
              onPrevClick={handlePrevWeek}
              centerContent={
                <div className="flex flex-col items-center px-8">
                  <h2 className="text-3xl sm:text-3xl font-bold text-text-primary text-center">
                    Week {selectedWeek}
                  </h2>
                  <span className="text-xs text-text-secondary font-medium">
                    {formatWeekDateRange(selectedWeek, selectedYear)}
                  </span>
                </div>
              }
            />

            <div className="flex flex-row items-center justify-center gap-2.5 flex-wrap">
              {viewMode === 'overview' ? (
                <div
                  data-testid="selection-status-menu-1"
                  className="flex flex-row items-center justify-center gap-2.5 flex-wrap"
                >
                  {currentSchedule ? (
                    <Button
                      type="button"
                      variant={isScheduleActive ? 'danger' : 'primary'}
                      icon={isScheduleActive ? <Lock size={18} /> : <Unlock size={18} />}
                      data-testid="toggle-schedule-status-btn"
                      aria-label={isScheduleActive ? 'Close Selection' : 'Reopen Selection'}
                      title={isScheduleActive ? 'Close Selection' : 'Reopen Selection'}
                      disabled={isUpdating || isLoading}
                      pending={isUpdating}
                      onClick={handleToggleClick}
                      className="h-10 w-10 !p-0 !rounded-full"
                    />
                  ) : (
                    <Button
                      type="button"
                      variant="primary"
                      icon={<Utensils size={18} />}
                      data-testid="schedule-menu-btn"
                      aria-label="Schedule Menu"
                      title="Schedule Menu"
                      onClick={() => setIsScheduleModalOpen(true)}
                      className="h-10 w-10 !p-0 !rounded-full"
                    />
                  )}
                  <Button
                    type="button"
                    variant="tertiary"
                    icon={<Pen size={18} />}
                    data-testid="manage-selections-btn"
                    aria-label="Manage Selections"
                    title="Manage Selections"
                    onClick={() => setViewMode('manage')}
                    className="h-10 w-10 !p-0 !rounded-full"
                  />
                </div>
              ) : (
                <div
                  data-testid="selection-status-menu-2"
                  className="flex flex-row items-center justify-center gap-2.5 flex-wrap"
                >
                  <Button
                    type="button"
                    variant="tertiary"
                    icon={<ArrowLeft size={18} />}
                    data-testid="back-to-overview-btn"
                    aria-label="Back to Selections Overview"
                    title="Back to Selections Overview"
                    onClick={handleExitManageMode}
                    className="h-10 w-10 !p-0 !rounded-full"
                  />
                  {currentSchedule ? (
                    <Button
                      type="button"
                      variant="outline"
                      icon={<Zap size={18} className="text-warning" />}
                      data-testid="activate-schedule-btn"
                      aria-label="Activate Schedule"
                      title="Activate schedule and auto-submit presets"
                      disabled={activateWeeklyMutation.isPending}
                      pending={activateWeeklyMutation.isPending}
                      onClick={() => void handleActivateSchedule()}
                      className="h-10 w-10 !p-0 !rounded-full"
                    />
                  ) : (
                    <Button
                      type="button"
                      variant="primary"
                      icon={<Utensils size={18} />}
                      data-testid="manage-schedule-menu-btn"
                      aria-label="Schedule Menu"
                      title="Schedule Menu"
                      onClick={() => setIsScheduleModalOpen(true)}
                      className="h-10 w-10 !p-0 !rounded-full"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>

        {viewMode === 'manage' ? (
          <section data-testid="manage-selections-view" className="flex flex-col gap-3">
            <ManageSelectionsContent
              selectedWeek={selectedWeek}
              selectedYear={selectedYear}
              schedule={currentSchedule}
              targetDateString={targetDateString}
              guestSelections={rawGuestSelections}
              onShowToast={showToast}
            />
          </section>
        ) : (
          <>

        {/* Progress & Summary Metrics */}
        <section className="grid grid-cols-2 gap-3">
          <StatCard
            title="Pending"
            value={isLoading ? '...' : pendingCount}
            subtitle="Users yet to select meals"
            icon={<UserX size={20} />}
            iconVariant="warning"
          />
          <StatCard
            title="Submitted"
            value={isLoading ? '...' : submittedCount}
            subtitle="Completed selections"
            icon={<UserCheck size={20} />}
            iconVariant="primary"
          />
        </section>
          <StatCard
            title="Completion Rate"
            headerRight={
              <span className="text-xs font-bold text-primary">
                {isLoading ? '...' : `${completionPercentage}%`}
              </span>
            }
            progress={completionPercentage}
            subtitle={`${submittedCount} of ${pendingCount+submittedCount} active members`}
          />

        {/* Status Navigation Tabs */}
        <Tabs
          value={activeTab}
          onChange={(val) => {
            setActiveTab(val as ActiveStatusTab);
            setSearchQuery('');
            setSelectedUserIds([]);
            setSelectedGuestIds([]);
          }}
        >
          <Tabs.Options>
            <Tabs.Option
              value="pending"
              count={rawPendingUsers.length}
            >
              Pending
            </Tabs.Option>
            <Tabs.Option
              value="submitted"
              count={rawSubmittedUsers.length}
            >
              Submitted
            </Tabs.Option>
            <Tabs.Option
              value="guests"
              count={totalGuestMealsCount}
            >
              Guests
            </Tabs.Option>
          </Tabs.Options>
        </Tabs>

        {/* Tab 1: Pending Users Section */}
        {activeTab === 'pending' && (
          <section className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Users Without Selections ({filteredPendingUsers.length})
                </h3>
                <p className="text-xs text-text-secondary">
                  Users who haven't completed their meal selection for Week {selectedWeek}.
                </p>
              </div>

              {filteredPendingUsers.length > 0 && (
                <div className="flex items-center gap-2 flex-wrap">
                  <Button
                    variant={isAllSelected ? 'primary' : 'outline'}
                    size="sm"
                    onClick={handleToggleSelectAll}
                    label={isAllSelected ? 'Deselect All' : `Select All (${filteredPendingUsers.length})`}
                  />

                  {selectedUserIds.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<Bell size={14} />}
                      label={`Notify Selected (${selectedUserIds.length})`}
                      pending={isBatchNotifying}
                      disabled={isBatchNotifying}
                      onClick={() => void handleBatchNotifyUsers()}
                    />
                  )}

                  <Button
                    variant="tertiary"
                    size="sm"
                    icon={<Copy size={14} className={isCopied ? 'text-primary' : 'text-text-muted'} />}
                    label={isCopied ? 'Copied!' : 'Copy Names'}
                    onClick={handleCopyNames}
                  />
                </div>
              )}
            </div>

            {/* Search Box */}
            {rawPendingUsers.length > 0 && (
              <SearchBar
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
                placeholder="Search pending users by name or email..."
              />
            )}

            {/* Users List Container */}
            <div className="rounded-2xl border border-border bg-surface shadow-2xs overflow-hidden flex flex-col">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-16 text-text-secondary">
                  <LoadingSpinner />
                  <p className="mt-3 text-xs sm:text-sm">Fetching pending selections...</p>
                </div>
              ) : !currentSchedule ? (
                <div className="py-10 px-4">
                  <EmptyState
                    title={`No Menu Scheduled for Week ${selectedWeek}`}
                    description="There is currently no active menu schedule for this week. Please schedule a menu first."
                    buttonLabel="Schedule a Menu"
                    buttonAction={() => navigate('/admin/menu')}
                  />
                </div>
              ) : rawPendingUsers.length === 0 ? (
                <div className="py-10 px-4">
                  <EmptyState
                    icon={<CheckCircle2 size={28} className="text-primary" />}
                    title="All Selections Submitted! 🎉"
                    description={`Everyone has completed their meal selection for Week ${selectedWeek}, ${selectedYear}.`}
                  />
                </div>
              ) : filteredPendingUsers.length === 0 ? (
                <div className="py-10 px-4">
                  <EmptyState
                    title="No users found"
                    description={`No pending users match "${searchQuery}".`}
                  />
                </div>
              ) : (
                <div className="max-h-[420px] overflow-y-auto divide-y divide-border overscroll-contain">
                  {filteredPendingUsers.map((user: UserWithoutWeeklySelections) => {
                    const isSelected = selectedUserIds.includes(user.id);

                    return (
                      <div
                        key={user.id}
                        className={`flex  sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 transition-colors ${
                          isSelected ? 'bg-primary-light/40 hover:bg-primary-light/50' : 'hover:bg-surface-muted/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Checkbox
                            checked={isSelected}
                            onChange={() => handleToggleSelectUser(user.id)}
                          />
                          <Initials
                            name={user.name}
                            size="sm"
                            rounded="full"
                            variant="primary-light"
                            fallbackIcon={<Users size={16} />}
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-bold text-text-primary truncate">
                              {user.name}
                            </h4>
                          </div>
                        </div>

                        <div className="flex flex-row items-center justify-center gap-1.5 self-end sm:self-center flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<Bell size={13} />}
                            aria-label={`Notify ${user.name}`}
                            title={`Notify ${user.name}`}
                            pending={notifyingUserId === user.id}
                            disabled={notifyingUserId !== null}
                            onClick={() => void handleNotifyUser(user as unknown as User)}
                          />

                          <ButtonCluster
                            size="sm"
                            buttons={[
                              {
                                key: 'autoselect',
                                icon: <Sparkles size={13} />,
                                'aria-label': `Auto Select for ${user.name}`,
                                title: `Auto Select for ${user.name}`,
                                isEnabled: autoSelectingUserId === null,
                                pending: autoSelectingUserId === user.id,
                                onClick: () => void handleAutoSelectForUser(user as unknown as User),
                              },
                              ...(savedAutoSelectionsByUser[user.id]
                                ? [
                                    {
                                      key: 'view',
                                      icon: <Eye size={13} />,
                                      'aria-label': `View selections for ${user.name}`,
                                      title: 'View selections',
                                      onClick: () =>
                                        handleViewGeneratedSelections(user as unknown as User),
                                    },
                                  ]
                                : []),
                              {
                                key: 'manual',
                                icon: <Utensils size={13} />,
                                'aria-label': `Manual Select for ${user.name}`,
                                title: `Manual Select for ${user.name}`,
                                onClick: () =>
                                  navigate(
                                    `/select-meal?forSomeone=true&userId=${user.id}&week=${selectedWeek}&year=${selectedYear}`,
                                  ),
                              },
                            ]}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab 2: Submitted Users Section */}
        {activeTab === 'submitted' && (
          <section className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Users With Submitted Choices ({filteredSubmittedUsers.length})
                </h3>
                <p className="text-xs text-text-secondary">
                  Active users who have submitted their meal choices for Week {selectedWeek}.
                </p>
              </div>
            </div>

            {/* Search Box */}
            {rawSubmittedUsers.length > 0 && (
              <SearchBar
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
                placeholder="Search submitted users by name or email..."
              />
            )}

            <div className="rounded-2xl border border-border bg-surface shadow-2xs overflow-hidden flex flex-col">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-16 text-text-secondary">
                  <LoadingSpinner />
                  <p className="mt-3 text-xs sm:text-sm">Fetching submitted users...</p>
                </div>
              ) : !currentSchedule ? (
                <div className="py-10 px-4">
                  <EmptyState
                    title="No active menu schedule"
                    description="Please schedule a menu first."
                  />
                </div>
              ) : rawSubmittedUsers.length === 0 ? (
                <div className="py-10 px-4">
                  <EmptyState
                    icon={<UserX size={26} className="text-text-muted" />}
                    title="No submissions yet"
                    description={`No users have completed their meal selection for Week ${selectedWeek} yet.`}
                  />
                </div>
              ) : filteredSubmittedUsers.length === 0 ? (
                <div className="py-10 px-4">
                  <EmptyState
                    title="No users found"
                    description={`No submitted users match "${searchQuery}".`}
                  />
                </div>
              ) : (
                <div className="max-h-[420px] overflow-y-auto divide-y divide-border overscroll-contain">
                  {filteredSubmittedUsers.map((user: User) => {
                    return (
                      <div
                        key={user.id}
                        className="flex sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 hover:bg-surface-muted/60 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Initials
                            name={user.name}
                            size="md"
                            rounded="full"
                            variant="primary-light"
                            fallbackIcon={<Users size={16} />}
                          />
                          <div className="min-w-0 flex-1">
                            <h4 className="text-sm font-bold text-text-primary truncate">
                              {user.name}
                            </h4>
                          </div>
                        </div>

                        <ButtonCluster
                          size="sm"
                          buttons={[
                            {
                              key: 'view',
                              icon: <Eye size={13} />,
                              'aria-label': 'View selections',
                              title: 'View selections',
                              onClick: () => setViewingUser(user),
                            },
                            {
                              key: 'edit',
                              icon: <Pencil size={13} />,
                              'aria-label': `Edit for ${user.name}`,
                              title: `Edit for ${user.name}`,
                              onClick: () =>
                                navigate(
                                  `/select-meal?forSomeone=true&userId=${user.id}&week=${selectedWeek}&year=${selectedYear}`,
                                ),
                            },
                          ]}
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* Tab 3: Guest Selections Section */}
        {activeTab === 'guests' && (
          <section className="flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  Guest Meal Selections ({totalGuestMealsCount} portions)
                </h3>
                <p className="text-xs text-text-secondary">
                  All guest meals scheduled for Week {selectedWeek}. Click ✕ to remove or decrement portions.
                </p>
              </div>

              {currentSchedule && (
                <Button
                  variant="primary"
                  icon={<Plus size={14} />}
                  label="Add Guest Selection"
                  onClick={() =>
                    navigate(
                      `/select-meal?isGuest=true&week=${selectedWeek}&year=${selectedYear}`,
                    )
                  }
                />
              )}
            </div>

            {/* Search Box */}
            {rawGuestSelections.length > 0 && (
              <SearchBar
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onClear={() => setSearchQuery('')}
                placeholder="Search guest meals by day, dish or requester..."
              />
            )}

            <div className="rounded-2xl border border-border bg-surface shadow-2xs overflow-hidden flex flex-col relative">
              {/* Progress Indicator for Background Refetching / Mutations */}
              {(isGuestFetching || deleteGuestMutation.isPending || bulkDeleteGuestMutation.isPending) && (
                <div
                  data-testid="guest-fetching-indicator"
                  className="flex items-center justify-center gap-2 bg-primary-light border-b border-primary/20 py-2 px-3 text-xs font-semibold text-primary animate-pulse"
                >
                  <Loader2 size={13} className="animate-spin text-primary shrink-0" />
                  <span>Updating guest selections...</span>
                </div>
              )}

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-16 text-text-secondary">
                  <LoadingSpinner />
                  <p className="mt-3 text-xs sm:text-sm">Fetching guest selections...</p>
                </div>
              ) : !currentSchedule ? (
                <div className="py-10 px-4">
                  <EmptyState
                    title="No active menu schedule"
                    description="Please schedule a menu first."
                  />
                </div>
              ) : rawGuestSelections.length === 0 ? (
                <div className="py-10 px-4">
                  <EmptyState
                    icon={<Users size={28} className="text-text-muted" />}
                    title="No guest selections yet"
                    description={`No guest meals have been selected for Week ${selectedWeek}.`}
                    buttonLabel="Add Guest Selection"
                    buttonAction={() =>
                      navigate(
                        `/select-meal?isGuest=true&week=${selectedWeek}&year=${selectedYear}`,
                      )
                    }
                  />
                </div>
              ) : filteredGuestSelections.length === 0 ? (
                <div className="py-10 px-4">
                  <EmptyState
                    title="No guest selections found"
                    description={`No guest selections match "${searchQuery}".`}
                  />
                </div>
              ) : (
                <>
                  {/* Guest List Header with Select All (1-portion items) */}
                  <div className="flex items-center justify-between border-b border-border bg-surface-muted px-3.5 sm:px-4 py-2 text-xs font-semibold text-text-secondary">
                    <div className="flex items-center gap-2.5">
                      {singlePortionGuestItems.length > 0 ? (
                        <button
                          type="button"
                          onClick={handleToggleSelectAllGuest}
                          disabled={isGuestActionDisabled}
                          className="flex items-center gap-2 text-xs font-medium text-text-primary hover:text-primary cursor-pointer disabled:opacity-50"
                        >
                          <div
                            className={`flex h-4 w-4 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                              isAllGuestSelected
                                ? 'border-primary bg-primary text-white'
                                : 'border-border bg-surface hover:border-border-hover'
                            }`}
                          >
                            {isAllGuestSelected && <Check size={12} strokeWidth={3} />}
                          </div>
                          <span>Select all 1-portion ({singlePortionGuestItems.length})</span>
                        </button>
                      ) : (
                        <span className="text-text-muted">Guest Meals List</span>
                      )}
                    </div>
                    <span className="text-text-muted font-normal">
                      {filteredGuestSelections.length} item{filteredGuestSelections.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="max-h-[420px] overflow-y-auto divide-y divide-border overscroll-contain">
                    {filteredGuestSelections.map((item: WeeklyGuestSelectionItem) => {
                      const dayName = item.menuDay?.day || 'Day';
                      const mealName =
                        item.selectionType === 'MEAL'
                          ? item.dayMeal?.meal?.name || 'Selected Dish'
                          : item.selectionType === 'HOLIDAY'
                          ? 'Holiday'
                          : 'Unavailable';

                      const createdByName = item.createdByUser?.name;
                      const isSelected = selectedGuestIds.includes(item.id);

                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 sm:p-4 hover:bg-surface-muted/60 transition-colors ${
                            isGuestActionDisabled ? 'opacity-70 pointer-events-none' : ''
                          }`}
                        >
                          <div className="flex flex-row items-center justify-between gap-3 min-w-0 w-full">
                            
                            <div className='flex flex-row gap-4'>
                            {item.guestCount === 1 ? (
                              <Checkbox
                              checked={isSelected}
                              onChange={() => handleToggleSelectGuest(item.id)}
                              disabled={isGuestActionDisabled}
                              aria-label={`Select guest meal ${mealName}`}
                              />
                            ) : (
                              <div className="w-4 sm:w-5 shrink-0" />
                            )}

                          <div className='flex flex-col'>
                            <span className="w-12 text-xs font-bold text-text-secondary uppercase shrink-0">
                              {dayName.slice(0, 3)}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="text-sm font-bold text-text-primary whitespace-nowrap truncate">
                                  {mealName}
                                </h4>
                                <Badge
                                  variant="secondary"
                                  size="xs"
                                  label={`${item.guestCount}`}
                                />
                              </div>
                              {createdByName && (
                                <span className="text-xs text-text-muted block truncate">
                                  Created by: {createdByName}
                                </span>
                              )}
                            </div>
                              </div>
                            </div>
                            <Button
                              type="button"
                              iconOnly
                              icon={<X size={15} strokeWidth={2.5} />}
                              variant='danger'
                              onClick={() => handleGuestDeleteClick(item)}
                              disabled={isGuestActionDisabled}
                              aria-label={`Delete guest selection for ${mealName}`}
                              title={
                                item.guestCount > 1
                                  ? 'Choose portions to remove'
                                  : 'Delete this guest selection'
                              }
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* Batch Selection Action Floating Bar (Pending tab only) */}
        {activeTab === 'pending' && selectedUserIds.length > 0 && (
          <div className="sticky bottom-4 z-30 mx-auto w-full max-w-2xl rounded-2xl border border-primary/20 bg-surface/95 text-text-primary p-3.5 sm:p-4 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white text-xs font-bold">
                {selectedUserIds.length}
              </span>
              <span>
                user{selectedUserIds.length === 1 ? '' : 's'} selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearSelection}
                label="Clear"
              />
              <Button
                variant="primary"
                size="sm"
                icon={<Utensils size={14} />}
                label="Select Meals"
                onClick={handleBatchSelectMeals}
              />
            </div>
          </div>
        )}

        {/* Batch Guest Delete Action Floating Bar (Guests tab only) */}
        {activeTab === 'guests' && selectedGuestIds.length > 0 && (
          <div className="sticky bottom-4 z-30 mx-auto w-full max-w-2xl rounded-2xl border border-danger/20 bg-surface/95 text-text-primary p-3.5 sm:p-4 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-600 text-white text-xs font-bold">
                {selectedGuestIds.length}
              </span>
              <span>
                Meal{selectedGuestIds.length === 1 ? '' : 's'} selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleClearGuestSelection}
                disabled={isGuestActionDisabled}
                label="Clear"
              />
              <Button
                variant="danger"
                size="sm"
                disabled={isGuestActionDisabled}
                pending={bulkDeleteGuestMutation.isPending}
                icon={<Trash2 size={14} />}
                label={`Delete`}
                onClick={() => setIsBulkGuestDeleteModalOpen(true)}
              />
            </div>
          </div>
        )}
          </>
        )}
      </div>

      {/* Confirmation Modal for Bulk Guest Delete */}
      <Modal
        isOpen={isBulkGuestDeleteModalOpen}
        onClose={() => !bulkDeleteGuestMutation.isPending && setIsBulkGuestDeleteModalOpen(false)}
        variant="center"
        showCloseButton={!bulkDeleteGuestMutation.isPending}
      >
        <div className="p-4 sm:p-6 text-text-primary font-sans flex flex-col items-center text-center">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-light text-danger">
            <Trash2 size={24} />
          </div>
          <h3 className="mb-2 text-base sm:text-lg font-bold text-text-primary">
            Delete {selectedGuestIds.length} Guest Selection{selectedGuestIds.length === 1 ? '' : 's'}?
          </h3>
          <p className="mb-6 text-xs sm:text-sm text-text-secondary max-w-sm leading-relaxed">
            Are you sure you want to delete {selectedGuestIds.length} selected guest meal{selectedGuestIds.length === 1 ? '' : 's'} for Week {selectedWeek}? This action cannot be undone.
          </p>
          <div className="flex w-full gap-2.5">
            <Button
              variant="outline"
              className="flex-1"
              disabled={bulkDeleteGuestMutation.isPending}
              onClick={() => setIsBulkGuestDeleteModalOpen(false)}
              label="Cancel"
            />
            <Button
              variant="danger"
              className="flex-1"
              disabled={bulkDeleteGuestMutation.isPending}
              pending={bulkDeleteGuestMutation.isPending}
              label="Confirm Delete"
              onClick={handleConfirmBulkDeleteGuest}
            />
          </div>
        </div>
      </Modal>

      {/* Confirmation Modal for Selection Window Toggle */}
      <Modal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        variant="center"
        showCloseButton
      >
        <div className="p-4 sm:p-6 text-text-primary flex flex-col items-center text-center font-sans">
          <div
            className={`mb-4 flex h-14 w-14 items-center justify-center rounded-2xl ${
              targetStatusToSet === 'CLOSED'
                ? 'bg-danger-light text-danger'
                : 'bg-primary-light text-primary'
            }`}
          >
            {targetStatusToSet === 'CLOSED' ? <Lock size={26} /> : <Unlock size={26} />}
          </div>

          <h2 className="mb-2 text-base sm:text-lg font-bold text-text-primary">
            {targetStatusToSet === 'CLOSED'
              ? `Close Selection for Week ${selectedWeek}?`
              : `Reopen Selection for Week ${selectedWeek}?`}
          </h2>

          <p className="mb-6 text-xs sm:text-sm text-text-secondary max-w-sm leading-relaxed">
            {targetStatusToSet === 'CLOSED'
              ? `Closing the selection window will lock meal choices. ${pendingCount} active user(s) have not submitted selections yet.`
              : `Reopening the selection window will allow active users to make or update meal choices for Week ${selectedWeek}.`}
          </p>

          <div className="flex w-full gap-2.5">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => setIsConfirmModalOpen(false)}
              disabled={isUpdating}
              label="Cancel"
            />
            <Button
              variant={targetStatusToSet === 'CLOSED' ? 'danger' : 'primary'}
              className="flex-1"
              onClick={handleConfirmStatusChange}
              disabled={isUpdating}
              pending={isUpdating}
              label={'Confirm'}
            />
          </div>
        </div>
      </Modal>

      {/* Delete Guest Selection Modal for Multi-portion entries */}
      <DeleteGuestSelectionModal
        isOpen={Boolean(deletingGuestItem)}
        onClose={() => setDeletingGuestItem(null)}
        guestItem={deletingGuestItem}
        onConfirm={handleConfirmDeleteGuestModal}
        isDeleting={deleteGuestMutation.isPending}
      />

      {/* View User Selections Modal */}
      <ViewUserSelectionsModal
        isOpen={Boolean(viewingUser)}
        onClose={() => setViewingUser(null)}
        user={viewingUser}
        targetDateString={targetDateString}
        selectedWeek={selectedWeek}
        selectedYear={selectedYear}
      />

      {/* Auto Select Review & Confirm Modal */}
      <ViewUserSelectionsModal
        isOpen={isAutoSelectConfirmOpen}
        onClose={() => setIsAutoSelectConfirmOpen(false)}
        customTitle={`Confirm Meals for ${activeAutoSelectUser?.name || 'User'}`}
        customSubtitle="Please confirm the food choices"
        directSelections={autoSelectDisplayItems}
        showEditButton
        onEdit={handleEditAutoSelections}
        confirmButton={{
          label: 'Confirm & Save',
          onClick: handleConfirmAutoSelections,
          isLoading: isConfirmingAutoSelect,
          disabled: isConfirmingAutoSelect,
        }}
        showCancelButton
      />

      {/* Schedule Week Menu Schedule Modal */}
      <Modal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        variant="center"
        showCloseButton={!createWeekScheduleMutation.isPending}
      >
        <div className="p-5 font-sans text-text-primary flex flex-col gap-4">
          <div className="border-b border-border pb-3">
            <h3 className="text-base font-bold text-text-primary">
              Schedule Menu for Week {selectedWeek} ({selectedYear})
            </h3>
            <p className="text-xs text-text-secondary mt-1">
              Select a menu template to schedule and activate for{' '}
              {formatWeekDateRange(selectedWeek, selectedYear)}.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-text-secondary">
              Available Menus
            </label>
            <select
              value={selectedMenuIdForSchedule ?? ''}
              onChange={(e) => setSelectedMenuIdForSchedule(Number(e.target.value))}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="" disabled>Select a menu to schedule...</option>
              {(menusQuery.data ?? []).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              label="Cancel"
              disabled={createWeekScheduleMutation.isPending}
              onClick={() => setIsScheduleModalOpen(false)}
            />
            <Button
              variant="primary"
              size="sm"
              label="Schedule & Activate"
              disabled={!selectedMenuIdForSchedule || createWeekScheduleMutation.isPending}
              pending={createWeekScheduleMutation.isPending}
              onClick={() => void handleCreateSchedule()}
            />
          </div>
        </div>
      </Modal>

      {/* Bottom Toast Notifications */}
      <BottomToast
        isOpen={toastState.isOpen}
        onClose={() => setToastState((prev) => ({ ...prev, isOpen: false }))}
        type={toastState.type}
        message={toastState.message}
      />
    </main>
  );
}

export default SelectionStatus;
