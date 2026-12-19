import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Check, Loader2, AlertCircle } from 'lucide-react';
import { NavBar } from '../../components/NavBar/NavBar';
import Modal from '../../components/Modal/Modal';
import { SuccessModal } from './SuccessModal';
import { MiscSuccessfulSelectionModal } from './MiscSuccessfulSelectionModal';
import { SelectPresetModal } from './SelectPresetModal';
import { TitleBar } from '../../components/TitleBar/TitleBar';
import { BottomToast, type ToastType } from '../../components/BottomToast/BottomToast';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import NotificationBanner from '../../components/NotificationBanner/NotificationBanner';
import { MealSelectionView, type DaySelectionValue, type GuestDaySelection } from '../../components/MealSelectionView/MealSelectionView';
import SearchBar from '../../components/SearchBar/SearchBar';
import { navigateBack } from '../../utils/navigation';
import {
  ViewUserSelectionsModal,
  type WeeklySelectionItemDisplay,
} from '../Admin/SelectionStatus/ViewUserSelectionsModal';

import { useQueryClient } from '@tanstack/react-query';
// API Services
import { type User } from '../../api/Services/UserServices';
import { type MenuDay } from '../../api/Services/MenuServices';
import { type CreateSelectionRequest } from '../../api/Services/MealSelectionServices';
import { presetService, type Preset, type CreatePresetItemData } from '../../api/Services/PresetServices';
import {
  useAdminOverrideSelectionsMutation,
  useCreateMealSelectionsMutation,
  useCreatePresetMutation,
  useMenuDaysQuery,
  useMenuMealsQuery,
  useUserLeavesQuery,
  useUserProfileQuery,
  useUsersQuery,
  useWeeklyHolidaysQuery,
  useWeeklySelectionsQuery,
  useWeekScheduleQuery,
} from '../../api/useApiQueries';
import { queryKeys } from '../../api/queryKeys';

// Helpers
import {
  getActiveMenuDayIndex,
  getDateForDayOfWeek,
  getDateFromISOWeek,
  getISOWeekAndYear,
  isMenuDayPast,
  isMenuDayToday,
  resolveMenuDayArrayIndex,
} from '../../utils/dateHelpers';
import { useAuth } from '../Auth/useAuth/useAuth';
import { isAdminRole } from '../../utils/Enums/Roles';
import { FALLBACK_MEAL_IMAGE_URL } from '../../helpers/mealDefaults';

export interface OverviewMeal {
  title: string;
  imageUrl?: string;
}

export interface PresetDraftState {
  enabled: boolean;
  name: string;
  isCustomName: boolean;
}

export type PresetDraftAction =
  | { type: 'SET_ENABLED'; payload: boolean }
  | { type: 'SET_NAME'; payload: string }
  | { type: 'SYNC_DEFAULT_NAME'; payload: string }
  | { type: 'RESET'; payload?: { defaultName?: string } };

function presetDraftReducer(
  state: PresetDraftState,
  action: PresetDraftAction,
): PresetDraftState {
  switch (action.type) {
    case 'SET_ENABLED':
      return {
        ...state,
        enabled: action.payload,
      };
    case 'SET_NAME':
      return {
        ...state,
        name: action.payload,
        isCustomName: true,
      };
    case 'SYNC_DEFAULT_NAME':
      if (state.isCustomName) return state;
      return {
        ...state,
        name: action.payload,
      };
    case 'RESET':
      return {
        enabled: false,
        name: action.payload?.defaultName || '',
        isCustomName: false,
      };
    default:
      return state;
  }
}

export interface SelectMealPageProps {
  startingIndex?: number;
  initialSelections?: Record<number, DaySelectionValue>;
}

export default function SelectMealPage({
  startingIndex,
  initialSelections,
}: SelectMealPageProps = {}) {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const isForSomeone = searchParams.get('forSomeone') === 'true';
  const isGuest = searchParams.get('isGuest') === 'true';
  const userIdParam = searchParams.get('userId');
  const userIdsParam = searchParams.get('userIds');
  const { profile } = useAuth();
  const isAdminOrHr = isAdminRole(profile?.user);

  const routeState = (location.state as {
    startingIndex?: number;
    initialSelections?: Record<number, DaySelectionValue>;
    initialDaySelections?: Record<
      string,
      {
        dayMealId?: number | null;
        mealID?: number | null;
        mealName: string;
        selectionType?: 'MEAL' | 'UNAVAILABLE' | 'HOLIDAY';
      }
    >;
  } | null) ?? null;

  const effectiveStartingIndex = routeState?.startingIndex ?? startingIndex;
  const effectiveInitialSelections = initialSelections ?? routeState?.initialSelections;
  const effectiveInitialDaySelections = routeState?.initialDaySelections;

  const [currentDayIndex, setCurrentDayIndex] = useState(() =>
    effectiveStartingIndex !== undefined &&
    Number.isInteger(effectiveStartingIndex) &&
    effectiveStartingIndex >= 1
      ? Math.max(effectiveStartingIndex - 1, 0)
      : 0,
  );
  const [selections, setSelections] = useState<Record<number, DaySelectionValue>>(() =>
    effectiveInitialSelections ? { ...effectiveInitialSelections } : {},
  );
  const [existingSelectionIds, setExistingSelectionIds] = useState<Record<number, number>>({});
  const [guestSelections, setGuestSelections] = useState<Record<number, GuestDaySelection>>({});
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPresetModalOpen, setIsPresetModalOpen] = useState(false);
  const [presetDraft, presetDraftDispatch] = useReducer(presetDraftReducer, {
    enabled: false,
    name: '',
    isCustomName: false,
  });
  const [toast, setToast] = useState<{
    isOpen: boolean;
    type: ToastType;
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [selectedUsers, setSelectedUsers] = useState<User[]>([]);
  const [tempModalSelectedUsers, setTempModalSelectedUsers] = useState<User[]>([]);
  const [isUserModalOpen, setIsUserModalOpen] = useState(
    isForSomeone && !userIdParam && !userIdsParam,
  );

  const defaultWeekInfo = useMemo(() => getISOWeekAndYear(), []);
  const weekParam = searchParams.get('week');
  const yearParam = searchParams.get('year');
  const week = useMemo(() => {
    if (weekParam) {
      const parsed = parseInt(weekParam, 10);
      if (!isNaN(parsed) && parsed >= 1 && parsed <= 53) return parsed;
    }
    return defaultWeekInfo.week;
  }, [weekParam, defaultWeekInfo.week]);

  const year = useMemo(() => {
    if (yearParam) {
      const parsed = parseInt(yearParam, 10);
      if (!isNaN(parsed) && parsed >= 2000 && parsed <= 2100) return parsed;
    }
    return defaultWeekInfo.year;
  }, [yearParam, defaultWeekInfo.year]);

  const usersQuery = useUsersQuery();
  const weekMenuScheduleQuery = useWeekScheduleQuery(week, year);
  const weeklyHolidaysQuery = useWeeklyHolidaysQuery(week, year);

  const currentUserId = profile?.user?.id;
  const targetUserId = isGuest || selectedUsers.length > 1
    ? undefined
    : selectedUsers.length === 1
      ? selectedUsers[0].id
      : currentUserId;
  const isBatchMode = !isGuest && selectedUsers.length > 1;

  const draftStorageKey = useMemo(() => {
    const userIdentifier = isGuest ? 'guest' : (targetUserId || currentUserId || 'me');
    return `draft_meal_selections_${userIdentifier}_${week}_${year}`;
  }, [isGuest, targetUserId, currentUserId, week, year]);

  const hasRestoredDraftRef = useRef(false);

  useEffect(() => {
    if (hasRestoredDraftRef.current) return;
    const hasPassedInitial = Boolean(
      (effectiveInitialSelections && Object.keys(effectiveInitialSelections).length > 0) ||
      (effectiveInitialDaySelections && Object.keys(effectiveInitialDaySelections).length > 0)
    );
    if (hasPassedInitial) {
      hasRestoredDraftRef.current = true;
      return;
    }

    try {
      const saved = localStorage.getItem(draftStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          if (isGuest) {
            setGuestSelections((prev) => (Object.keys(prev).length === 0 ? parsed : prev));
          } else {
            setSelections((prev) => (Object.keys(prev).length === 0 ? parsed : prev));
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
    hasRestoredDraftRef.current = true;
  }, [draftStorageKey, effectiveInitialDaySelections, effectiveInitialSelections, isGuest]);

  useEffect(() => {
    if (!hasRestoredDraftRef.current || isConfirmed) return;
    try {
      if (isGuest) {
        if (Object.keys(guestSelections).length > 0) {
          localStorage.setItem(draftStorageKey, JSON.stringify(guestSelections));
        } else {
          localStorage.removeItem(draftStorageKey);
        }
      } else {
        if (Object.keys(selections).length > 0) {
          localStorage.setItem(draftStorageKey, JSON.stringify(selections));
        } else {
          localStorage.removeItem(draftStorageKey);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }, [draftStorageKey, guestSelections, isConfirmed, isGuest, selections]);

  const userProfileQuery = useUserProfileQuery();
  const userLeavesQuery = useUserLeavesQuery(targetUserId);

  const userLeaves = useMemo(() => {
    if (isGuest) return [];
    if (targetUserId && targetUserId !== currentUserId) {
      return userLeavesQuery.data ?? [];
    }
    return userLeavesQuery.data ?? userProfileQuery.data?.leaves ?? [];
  }, [isGuest, targetUserId, currentUserId, userLeavesQuery.data, userProfileQuery.data?.leaves]);

  const menuId = weekMenuScheduleQuery.data?.menu?.id ?? 0;
  const menuDaysQuery = useMenuDaysQuery(menuId);
  const menuDayMealsQuery = useMenuMealsQuery(menuId, targetUserId);

  const createMealSelectionsMutation = useCreateMealSelectionsMutation();
  const adminOverrideSelectionsMutation = useAdminOverrideSelectionsMutation();
  const createPresetMutation = useCreatePresetMutation();

  const users = useMemo(
    () => (Array.isArray(usersQuery.data) ? usersQuery.data : []),
    [usersQuery.data],
  );
  const weekMenuSchedule = weekMenuScheduleQuery.data;
  const defaultPresetName = useMemo(() => {
    const menuTitle = weekMenuSchedule?.menu?.title || 'Menu';
    return `Week ${week} ${menuTitle} Preset`;
  }, [week, weekMenuSchedule?.menu?.title]);

  useEffect(() => {
    presetDraftDispatch({ type: 'SYNC_DEFAULT_NAME', payload: defaultPresetName });
  }, [defaultPresetName]);

  const menuDays: MenuDay[] = useMemo(
    () => (Array.isArray(menuDaysQuery.data) ? menuDaysQuery.data : []),
    [menuDaysQuery.data],
  );
  const menuDayMeals = useMemo(
    () => (Array.isArray(menuDayMealsQuery.data) ? menuDayMealsQuery.data : []),
    [menuDayMealsQuery.data],
  );
  const weeklyHolidays = useMemo(
    () =>
      Array.isArray(weeklyHolidaysQuery.data)
        ? weeklyHolidaysQuery.data.filter((holiday) => !holiday.isIgnored)
        : [],
    [weeklyHolidaysQuery.data],
  );

  const menuDayMealsById = useMemo(
    () => new Map(menuDayMeals.map((dayMeal) => [dayMeal.id, dayMeal])),
    [menuDayMeals],
  );

  const holidayDayNames = useMemo(
    () =>
      new Set(
        weeklyHolidays
          .map((holiday) => holiday.dayName?.toUpperCase())
          .filter((dayName): dayName is string => Boolean(dayName)),
      ),
    [weeklyHolidays],
  );

  const isScheduleClosed = Boolean(weekMenuSchedule && weekMenuSchedule.status !== 'ACTIVE');

  // Determine which menu days are in the past for this scheduled week
  const pastDayIds = useMemo(() => {
    if (!menuDays.length) return [];
    return menuDays
      .filter((day) => day.day && isMenuDayPast(week, year, day.day))
      .map((day) => day.id);
  }, [menuDays, week, year]);

  const todayDayId = useMemo(() => {
    if (!menuDays.length) return undefined;
    return menuDays.find((day) => day.day && isMenuDayToday(week, year, day.day))?.id;
  }, [menuDays, week, year]);

  const pastDayIdSet = useMemo(() => new Set(pastDayIds), [pastDayIds]);

  // Determine which menu days are on approved leave for target user
  const leaveDayIds = useMemo(() => {
    if (!menuDays.length || !userLeaves.length || isGuest) return [];
    return menuDays
      .filter((day) => {
        if (!day.day) return false;
        const dayDate = getDateForDayOfWeek(week, year, day.day);
        dayDate.setUTCHours(0, 0, 0, 0);
        const dayTime = dayDate.getTime();
        return userLeaves.some((leave) => {
          const leaveStart = new Date(leave.startDate);
          leaveStart.setUTCHours(0, 0, 0, 0);
          const leaveEnd = new Date(leave.endDate);
          leaveEnd.setUTCHours(23, 59, 59, 999);
          return dayTime >= leaveStart.getTime() && dayTime <= leaveEnd.getTime();
        });
      })
      .map((day) => day.id);
  }, [menuDays, userLeaves, isGuest, week, year]);

  const leaveDayIdSet = useMemo(() => new Set(leaveDayIds), [leaveDayIds]);

  const isUserOnFullWeekLeave = useMemo(() => {
    if (isGuest || !targetUserId || !menuDays.length) return false;
    return menuDays.length > 0 && menuDays.every((day) => leaveDayIdSet.has(day.id));
  }, [isGuest, targetUserId, menuDays, leaveDayIdSet]);

  const targetWeekDateString = useMemo(() => {
    return getDateFromISOWeek(week, year).toISOString().split('T')[0];
  }, [week, year]);
  const weeklySelectionsQuery = useWeeklySelectionsQuery(targetUserId, targetWeekDateString);

  const isTargetUserSelfSelected = useMemo(() => {
    if (isGuest || !targetUserId || targetUserId === currentUserId) return false;
    const userSelections = weeklySelectionsQuery.data?.mealSelections;
    if (!userSelections || Object.keys(userSelections).length === 0) return false;
    const createdById = weeklySelectionsQuery.data?.createdById;
    const createdForId = weeklySelectionsQuery.data?.createdForId ?? targetUserId;
    return createdById !== null && createdById === createdForId;
  }, [isGuest, targetUserId, currentUserId, weeklySelectionsQuery.data]);

  const isTargetUserBlockedFromSelection = useMemo(() => {
    if (isGuest || !targetUserId || targetUserId === currentUserId) return false;
    const userSelections = weeklySelectionsQuery.data?.mealSelections;
    if (!userSelections || Object.keys(userSelections).length === 0) return false;

    // 1. If user self-selected, nobody (including admin) can override/edit
    if (isTargetUserSelfSelected) return true;

    // 2. If selected on their behalf, admin CAN edit/override, but regular user cannot
    if (!isAdminOrHr) return true;

    return false;
  }, [isGuest, targetUserId, currentUserId, weeklySelectionsQuery.data, isTargetUserSelfSelected, isAdminOrHr]);

  const initializedUserIdRef = useRef<number | undefined>(undefined);
  const hasInitializedDayIndexRef = useRef(false);
  const lastAppliedStartingIndexRef = useRef<number | undefined>(undefined);

  // Set initial day index using startingIndex (1 = Monday ... 5 = Friday), today's active menu day, or first upcoming day
  useEffect(() => {
    if (!menuDays.length) return;
    if (
      hasInitializedDayIndexRef.current &&
      lastAppliedStartingIndexRef.current === effectiveStartingIndex
    ) {
      return;
    }
    lastAppliedStartingIndexRef.current = effectiveStartingIndex;

    if (
      effectiveStartingIndex !== undefined &&
      Number.isInteger(effectiveStartingIndex) &&
      effectiveStartingIndex >= 1
    ) {
      setCurrentDayIndex(resolveMenuDayArrayIndex(effectiveStartingIndex, menuDays));
      hasInitializedDayIndexRef.current = true;
      return;
    }

    const todayIdx = getActiveMenuDayIndex(week, year, menuDays);
    if (todayIdx >= 0) {
      setCurrentDayIndex(todayIdx);
    } else {
      const firstUpcomingIndex = menuDays.findIndex((d) => !pastDayIdSet.has(d.id));
      if (firstUpcomingIndex > 0) {
        setCurrentDayIndex(firstUpcomingIndex);
      }
    }
    hasInitializedDayIndexRef.current = true;
  }, [effectiveStartingIndex, menuDays, pastDayIdSet, week, year]);

  // Apply initialDaySelections or initialSelections when menuDays and menuDayMeals load
  useEffect(() => {
    if (!menuDays.length) return;
    const hasDirectInitial =
      effectiveInitialSelections && Object.keys(effectiveInitialSelections).length > 0;
    const hasDayInitial =
      effectiveInitialDaySelections && Object.keys(effectiveInitialDaySelections).length > 0;
    if (!hasDirectInitial && !hasDayInitial) return;

    setSelections((prev) => {
      const next: Record<number, DaySelectionValue> = { ...prev };
      if (hasDirectInitial && effectiveInitialSelections) {
        for (const [dayIdStr, val] of Object.entries(effectiveInitialSelections)) {
          next[Number(dayIdStr)] = val;
        }
      }
      if (hasDayInitial && effectiveInitialDaySelections) {
        for (const day of menuDays) {
          if (next[day.id] !== undefined) continue;
          const dayUpper = day.day?.toUpperCase();
          if (!dayUpper) continue;
          const meta = effectiveInitialDaySelections[dayUpper];
          if (!meta) continue;
          if (meta.selectionType === 'HOLIDAY') {
            next[day.id] = 'HOLIDAY';
          } else if (meta.selectionType === 'UNAVAILABLE') {
            next[day.id] = 'UNAVAILABLE';
          } else if (meta.dayMealId) {
            next[day.id] = meta.dayMealId;
          } else if (menuDayMeals.length > 0) {
            const matchedMeal = menuDayMeals.find(
              (dm) =>
                dm.menuDayId === day.id &&
                dm.isActive &&
                (dm.meal?.id === meta.mealID ||
                  dm.meal?.name?.toLowerCase() === meta.mealName.toLowerCase()),
            );
            if (matchedMeal) {
              next[day.id] = matchedMeal.id;
            }
          }
        }
      }
      return next;
    });
  }, [effectiveInitialDaySelections, effectiveInitialSelections, menuDayMeals, menuDays]);

  const confirmModalSelections = useMemo<WeeklySelectionItemDisplay[]>(() => {
    return menuDays.map((day) => {
      const dayName = day.day || `Day ${day.id}`;
      if (isGuest) {
        const daySel = guestSelections[day.id];
        if (!daySel || daySel.nonMeal === 'UNAVAILABLE') {
          return {
            day: dayName,
            mealName: 'Unavailable',
            selectionType: 'UNAVAILABLE',
            isGuest: true,
          };
        }
        if (daySel.nonMeal === 'HOLIDAY') {
          return {
            day: dayName,
            mealName: 'Holiday',
            selectionType: 'HOLIDAY',
            isGuest: true,
          };
        }
        const activeItems = Object.entries(daySel.mealQuantities)
          .filter(([, qty]) => qty > 0)
          .map(([dayMealIdStr, qty]) => {
            const m = menuDayMealsById.get(Number(dayMealIdStr))?.meal;
            return {
              mealName: m?.name || 'Meal',
              quantity: qty,
              mealImagePath: m?.imagePath || null,
              calories: m?.calories || null,
            };
          });

        const firstMeal = activeItems[0];
        return {
          day: dayName,
          mealName:
            activeItems.map((i) => `${i.quantity}x ${i.mealName}`).join(', ') || 'No selection',
          mealImagePath: firstMeal?.mealImagePath,
          calories: firstMeal?.calories,
          selectionType: activeItems.length > 0 ? 'MEAL' : undefined,
          isGuest: true,
          guestQuantities: activeItems,
        };
      }

      const sel = selections[day.id];
      if (sel === 'UNAVAILABLE') {
        return {
          day: dayName,
          mealName: 'Unavailable',
          selectionType: 'UNAVAILABLE',
        };
      }
      if (sel === 'HOLIDAY') {
        return {
          day: dayName,
          mealName: 'Holiday',
          selectionType: 'HOLIDAY',
        };
      }
      if (typeof sel === 'number') {
        const mealObj = menuDayMealsById.get(sel)?.meal;
        return {
          day: dayName,
          mealName: mealObj?.name || 'Unknown meal',
          mealImagePath: mealObj?.imagePath,
          calories: mealObj?.calories,
          selectionType: 'MEAL',
        };
      }
      return {
        day: dayName,
        mealName: 'No selection',
      };
    });
  }, [menuDays, isGuest, guestSelections, selections, menuDayMealsById]);

  // Synchronize target users from URL query params
  useEffect(() => {
    if (!users.length) return;
    if (userIdsParam) {
      const ids = userIdsParam
        .split(',')
        .map((id) => Number(id.trim()))
        .filter((id) => !isNaN(id));
      const matched = users.filter((u) => ids.includes(u.id));
      if (matched.length > 0) {
        setSelectedUsers(matched);
      }
    } else if (userIdParam) {
      const target = users.find((u) => u.id === Number(userIdParam));
      if (target) {
        setSelectedUsers([target]);
      }
    }
  }, [userIdParam, userIdsParam, users]);

  const targetKey = useMemo(() => {
    if (isGuest) return 'GUEST';
    if (selectedUsers.length > 0) {
      return selectedUsers
        .map((u) => u.id)
        .sort((a, b) => a - b)
        .join(',');
    }
    return `SELF_${currentUserId ?? 0}`;
  }, [isGuest, selectedUsers, currentUserId]);

  const prevTargetKeyRef = useRef<string>(targetKey);

  const getInitialDefaultSelections = useCallback((): Record<number, DaySelectionValue> => {
    const defaultSelections: Record<number, DaySelectionValue> = {};
    for (const day of menuDays) {
      const hasHoliday = Boolean(day.day && holidayDayNames.has(day.day.toUpperCase()));
      if (hasHoliday) {
        defaultSelections[day.id] = 'HOLIDAY';
      } else if (pastDayIdSet.has(day.id) || leaveDayIdSet.has(day.id)) {
        defaultSelections[day.id] = 'UNAVAILABLE';
      }
    }
    return defaultSelections;
  }, [menuDays, holidayDayNames, pastDayIdSet, leaveDayIdSet]);

  // Reset selections and existing IDs whenever target user(s) or guest mode changes
  useEffect(() => {
    if (prevTargetKeyRef.current !== targetKey) {
      prevTargetKeyRef.current = targetKey;
      initializedUserIdRef.current = undefined;
      setSelections(getInitialDefaultSelections());
      setGuestSelections({});
      setExistingSelectionIds({});
      const firstUpcomingIndex = menuDays.findIndex((d) => !pastDayIdSet.has(d.id));
      setCurrentDayIndex(firstUpcomingIndex >= 0 ? firstUpcomingIndex : 0);
    }
  }, [targetKey, getInitialDefaultSelections, menuDays, pastDayIdSet]);

  // Pre-populate holidays, past days, and leave days defaults into selections,
  // and clear stale HOLIDAY values if a holiday was overridden to a working day
  useEffect(() => {
    if (!menuDays.length || weeklyHolidaysQuery.isLoading) return;
    if (isGuest) {
      setGuestSelections((prev) => {
        let updated = false;
        const next = { ...prev };
        for (const day of menuDays) {
          const hasHoliday = Boolean(day.day && holidayDayNames.has(day.day.toUpperCase()));
          if (hasHoliday && next[day.id]?.nonMeal !== 'HOLIDAY') {
            next[day.id] = { mealQuantities: {}, nonMeal: 'HOLIDAY' };
            updated = true;
          } else if (!hasHoliday && next[day.id]?.nonMeal === 'HOLIDAY') {
            if (pastDayIdSet.has(day.id)) {
              next[day.id] = { mealQuantities: {}, nonMeal: 'UNAVAILABLE' };
            } else {
              delete next[day.id];
            }
            updated = true;
          } else if (pastDayIdSet.has(day.id) && !next[day.id]) {
            next[day.id] = { mealQuantities: {}, nonMeal: 'UNAVAILABLE' };
            updated = true;
          }
        }
        return updated ? next : prev;
      });
    } else {
      setSelections((prev) => {
        let updated = false;
        const next = { ...prev };
        for (const day of menuDays) {
          const hasHoliday = Boolean(day.day && holidayDayNames.has(day.day.toUpperCase()));
          if (hasHoliday && next[day.id] !== 'HOLIDAY') {
            next[day.id] = 'HOLIDAY';
            updated = true;
          } else if (!hasHoliday && next[day.id] === 'HOLIDAY') {
            if (pastDayIdSet.has(day.id) || leaveDayIdSet.has(day.id)) {
              next[day.id] = 'UNAVAILABLE';
            } else {
              delete next[day.id];
            }
            updated = true;
          } else if ((pastDayIdSet.has(day.id) || leaveDayIdSet.has(day.id)) && next[day.id] !== 'UNAVAILABLE' && next[day.id] !== 'HOLIDAY') {
            next[day.id] = 'UNAVAILABLE';
            updated = true;
          }
        }
        return updated ? next : prev;
      });
    }
  }, [isGuest, menuDays, holidayDayNames, pastDayIdSet, leaveDayIdSet, weeklyHolidaysQuery.isLoading]);

  // Pre-populate existing weekly selections if available for a single target user
  useEffect(() => {
    if (!menuDays.length || !menuDayMeals.length) return;
    if (isBatchMode || isGuest || !targetUserId) {
      initializedUserIdRef.current = targetUserId;
      return;
    }
    if (initializedUserIdRef.current === targetUserId) return;
    if (weeklySelectionsQuery.isLoading || weeklySelectionsQuery.isFetching) return;

    const hasPassedInitial = Boolean(
      (effectiveInitialSelections && Object.keys(effectiveInitialSelections).length > 0) ||
        (effectiveInitialDaySelections && Object.keys(effectiveInitialDaySelections).length > 0),
    );
    if (hasPassedInitial) {
      initializedUserIdRef.current = targetUserId;
      return;
    }

    const userMealSelections = weeklySelectionsQuery.data?.mealSelections;
    if (!userMealSelections || Object.keys(userMealSelections).length === 0) {
      initializedUserIdRef.current = targetUserId;
      return;
    }

    initializedUserIdRef.current = targetUserId;
    const loadedExistingIds: Record<number, number> = {};
    const next: Record<number, DaySelectionValue> = getInitialDefaultSelections();
    const normalizedSelections = new Map(
      Object.entries(userMealSelections).map(([key, value]) => [key.toUpperCase(), value]),
    );

    for (const day of menuDays) {
      const dayUpper = day.day?.toUpperCase();
      if (!dayUpper) continue;
      const existingSelection = normalizedSelections.get(dayUpper);

      if (!existingSelection) {
        // If past day with no previous selection, default to holiday or unavailable
        if (pastDayIdSet.has(day.id) && next[day.id] === undefined) {
          const isHolidayDay = holidayDayNames.has(dayUpper);
          next[day.id] = isHolidayDay ? 'HOLIDAY' : 'UNAVAILABLE';
        }
        continue;
      }

      if (existingSelection.id) {
        loadedExistingIds[day.id] = existingSelection.id;
      }

      // Skip holiday days from being overwritten by regular selection
      const isHolidayDay = holidayDayNames.has(dayUpper);
      if (isHolidayDay) {
        next[day.id] = 'HOLIDAY';
        continue;
      }

      if (existingSelection.selectionType === 'UNAVAILABLE') {
        next[day.id] = 'UNAVAILABLE';
      } else if (existingSelection.selectionType === 'HOLIDAY') {
        if (pastDayIdSet.has(day.id)) {
          next[day.id] = 'HOLIDAY';
        }
      } else if (existingSelection.mealID || existingSelection.mealName) {
        const matchingMeal = menuDayMeals.find(
          (item) =>
            item.menuDayId === day.id &&
            item.isActive &&
            (item.meal?.id === existingSelection.mealID ||
              (existingSelection.mealName &&
                item.meal?.name?.trim().toLowerCase() ===
                  existingSelection.mealName.trim().toLowerCase())),
        );
        if (matchingMeal) {
          next[day.id] = matchingMeal.id;
        }
      }
    }

    setExistingSelectionIds(loadedExistingIds);
    setSelections(next);
  }, [
    isBatchMode,
    isGuest,
    targetUserId,
    weeklySelectionsQuery.data,
    weeklySelectionsQuery.isLoading,
    weeklySelectionsQuery.isFetching,
    menuDays,
    menuDayMeals,
    holidayDayNames,
    pastDayIdSet,
    getInitialDefaultSelections,
    effectiveInitialSelections,
    effectiveInitialDaySelections,
  ]);

  const handleSelectionChange = useCallback((menuDayId: number, value: DaySelectionValue | undefined) => {
    setSelections((prev) => {
      if (value === undefined) {
        const next = { ...prev };
        delete next[menuDayId];
        return next;
      }
      return {
        ...prev,
        [menuDayId]: value,
      };
    });
  }, []);

  const handleGuestMealQuantityChange = useCallback((menuDayId: number, dayMealId: number, qty: number) => {
    setGuestSelections((prev) => {
      const currentDay = prev[menuDayId] || { mealQuantities: {} };
      const nextQuantities = { ...currentDay.mealQuantities };
      if (qty <= 0) {
        delete nextQuantities[dayMealId];
      } else {
        nextQuantities[dayMealId] = qty;
      }
      return {
        ...prev,
        [menuDayId]: {
          mealQuantities: nextQuantities,
          nonMeal: undefined,
        },
      };
    });
  }, []);

  const handleGuestNonMealChange = useCallback((menuDayId: number, nonMeal: 'UNAVAILABLE' | 'HOLIDAY' | undefined) => {
    setGuestSelections((prev) => {
      if (!nonMeal) {
        const next = { ...prev };
        delete next[menuDayId];
        return next;
      }
      return {
        ...prev,
        [menuDayId]: {
          mealQuantities: {},
          nonMeal,
        },
      };
    });
  }, []);

  const handleClearDaySelection = useCallback((menuDayId: number) => {
    if (isGuest) {
      setGuestSelections((prev) => {
        const next = { ...prev };
        delete next[menuDayId];
        return next;
      });
    } else {
      setSelections((prev) => {
        const next = { ...prev };
        delete next[menuDayId];
        return next;
      });
    }
  }, [isGuest]);

  const handleClearAllSelections = useCallback(() => {
    try {
      localStorage.removeItem(draftStorageKey);
    } catch {
      // Ignore
    }
    if (isGuest) {
      const defaultGuest: Record<number, GuestDaySelection> = {};
      for (const day of menuDays) {
        const hasHoliday = Boolean(day.day && holidayDayNames.has(day.day.toUpperCase()));
        if (hasHoliday) {
          defaultGuest[day.id] = { mealQuantities: {}, nonMeal: 'HOLIDAY' };
        } else if (pastDayIdSet.has(day.id)) {
          defaultGuest[day.id] = { mealQuantities: {}, nonMeal: 'UNAVAILABLE' };
        }
      }
      setGuestSelections(defaultGuest);
    } else {
      setSelections(getInitialDefaultSelections());
    }
  }, [isGuest, menuDays, holidayDayNames, pastDayIdSet, getInitialDefaultSelections, draftStorageKey]);

  const isGuestDayComplete = useCallback((dayId: number) => {
    const daySel = guestSelections[dayId];
    if (!daySel) return false;
    if (daySel.nonMeal === 'UNAVAILABLE' || daySel.nonMeal === 'HOLIDAY') return true;
    return Object.values(daySel.mealQuantities).some((qty) => qty > 0);
  }, [guestSelections]);

  const isSelectionComplete = useMemo(() => {
    if (!menuDays.length) return false;
    return isGuest
      ? menuDays.every((d) => isGuestDayComplete(d.id))
      : menuDays.every((d) => selections[d.id] !== undefined);
  }, [isGuest, menuDays, isGuestDayComplete, selections]);

  const selectedCount = useMemo(() => {
    return isGuest
      ? menuDays.filter((d) => isGuestDayComplete(d.id)).length
      : menuDays.filter((d) => selections[d.id] !== undefined).length;
  }, [isGuest, menuDays, isGuestDayComplete, selections]);

  const handleApplyPreset = async (preset: Preset) => {
    if (isScheduleClosed && !isAdminOrHr) {
      setToast({
        isOpen: true,
        type: 'error',
        message: 'Meal selection for this week is closed.',
      });
      setIsPresetModalOpen(false);
      return;
    }

    if (isTargetUserBlockedFromSelection) {
      setToast({
        isOpen: true,
        type: 'error',
        message: isTargetUserSelfSelected
          ? `${selectedUsers[0]?.name || 'The selected user'} has selected their meals for themselves and cannot be modified.`
          : `${selectedUsers[0]?.name || 'The selected user'} already has meal selections made on their behalf.`,
      });
      setIsPresetModalOpen(false);
      return;
    }

    try {
      const detailedPreset = await queryClient.fetchQuery({
        queryKey: queryKeys.preset(preset.id),
        queryFn: () => presetService.getWithDetails(preset.id),
      });
      const newSelections: Record<number, DaySelectionValue> = {
        ...getInitialDefaultSelections(),
        ...selections,
      };

      const presetDayMealIdsByDayId = new Map<number, number>();

      if (Array.isArray(detailedPreset.presetItems) && detailedPreset.presetItems.length > 0) {
        for (const item of detailedPreset.presetItems) {
          if (item.menuDayId && item.dayMealId) {
            presetDayMealIdsByDayId.set(item.menuDayId, item.dayMealId);
          } else if (item.menuDay?.day && item.dayMealId) {
            const matchedDay = menuDays.find(
              (d) => d.day?.toUpperCase() === item.menuDay?.day?.toUpperCase(),
            );
            if (matchedDay) {
              presetDayMealIdsByDayId.set(matchedDay.id, item.dayMealId);
            }
          }
        }
      }

      // Fallback: check items object (keyed by day name)
      const presetRecord = detailedPreset as { items?: Record<string, { dayMealId?: number }> } | undefined;
      if (
        presetDayMealIdsByDayId.size === 0 &&
        presetRecord?.items &&
        typeof presetRecord.items === 'object' &&
        menuDays.length > 0
      ) {
        for (const [dayName, item] of Object.entries(presetRecord.items)) {
          const itemObj = item as { dayMealId?: number };
          if (itemObj?.dayMealId) {
            const matchedDay = menuDays.find(
              (d) => d.day?.toUpperCase() === dayName.toUpperCase(),
            );
            if (matchedDay) {
              presetDayMealIdsByDayId.set(matchedDay.id, itemObj.dayMealId);
            }
          }
        }
      }

      for (const day of menuDays) {
        const isHoliday = Boolean(day.day && holidayDayNames.has(day.day.toUpperCase()));
        if (isHoliday) {
          newSelections[day.id] = 'HOLIDAY';
          continue;
        }

        // Past days cannot be changed by applying a preset
        if (pastDayIdSet.has(day.id)) {
          if (newSelections[day.id] === undefined) {
            newSelections[day.id] = 'UNAVAILABLE';
          }
          continue;
        }

        const presetMealId = presetDayMealIdsByDayId.get(day.id);
        if (presetMealId !== undefined) {
          newSelections[day.id] = presetMealId;
        } else {
          // Preset has no meal choice for this day -> automatically mark as UNAVAILABLE
          newSelections[day.id] = 'UNAVAILABLE';
        }
      }

      setSelections(newSelections);
      setToast({
        isOpen: true,
        type: 'success',
        message: `${preset.name || 'Preset'} combo applied successfully!`,
      });
      setIsPresetModalOpen(false);
    } catch {
      setToast({
        isOpen: true,
        type: 'error',
        message: `Something went wrong while applying ${preset.name || 'preset'} preset meal. Please try again.`,
      });
    }
  };

  const submitSelections = async () => {
    if (!weekMenuSchedule || (!isGuest && selectedUsers.length === 0 && !currentUserId)) {
      setToast({
        isOpen: true,
        type: 'error',
        message: 'Something went wrong while submitting choices. Please try again.',
      });
      setIsConfirmModalOpen(false);
      return;
    }

    if (isScheduleClosed && !isAdminOrHr) {
      setToast({
        isOpen: true,
        type: 'error',
        message: 'Meal selection for this week is closed.',
      });
      setIsConfirmModalOpen(false);
      return;
    }

    if (isTargetUserBlockedFromSelection) {
      setToast({
        isOpen: true,
        type: 'error',
        message: isTargetUserSelfSelected
          ? `${selectedUsers[0]?.name || 'The selected user'} has selected their meals for themselves and cannot be modified.`
          : `${selectedUsers[0]?.name || 'The selected user'} already has meal selections made on their behalf.`,
      });
      setIsConfirmModalOpen(false);
      return;
    }

    const payload: CreateSelectionRequest[] = [];

    if (isGuest) {
      for (const mDay of menuDays) {
        const daySel = guestSelections[mDay.id];
        if (!daySel) continue;
        if (daySel.nonMeal === 'UNAVAILABLE') {
          payload.push({
            dayMealId: null,
            selectionType: 'UNAVAILABLE',
            createdFor: null,
            guestCount: 1,
            weekMenuScheduleId: weekMenuSchedule.id,
            menuDayId: mDay.id,
          });
        } else if (daySel.nonMeal === 'HOLIDAY') {
          payload.push({
            dayMealId: null,
            selectionType: 'HOLIDAY',
            createdFor: null,
            guestCount: 1,
            weekMenuScheduleId: weekMenuSchedule.id,
            menuDayId: mDay.id,
          });
        } else {
          for (const [dayMealIdStr, qty] of Object.entries(daySel.mealQuantities)) {
            if (qty > 0) {
              payload.push({
                dayMealId: Number(dayMealIdStr),
                selectionType: 'MEAL',
                createdFor: null,
                guestCount: qty,
                weekMenuScheduleId: weekMenuSchedule.id,
                menuDayId: mDay.id,
              });
            }
          }
        }
      }

      if (menuDays.length === 0 || !isSelectionComplete || payload.length === 0) {
        setToast({
          isOpen: true,
          type: 'error',
          message: `Please make a choice for all ${menuDays.length || 5} days (meal, unavailable, or holiday) before submitting.`,
        });
        setIsConfirmModalOpen(false);
        return;
      }
    } else {
      const targetUserIds = selectedUsers.length > 0
        ? selectedUsers.map((user) => user.id)
        : currentUserId
          ? [currentUserId]
          : [];

      for (const uid of targetUserIds) {
        for (const mDay of menuDays) {
          const selection = selections[mDay.id];
          if (selection === undefined) continue;

          const existingId =
            !isBatchMode && uid === targetUserId
              ? existingSelectionIds[mDay.id]
              : undefined;

          if (selection === 'UNAVAILABLE') {
            payload.push({
              ...(existingId ? { id: existingId } : {}),
              dayMealId: null,
              selectionType: 'UNAVAILABLE',
              createdFor: uid,
              weekMenuScheduleId: weekMenuSchedule.id,
              menuDayId: mDay.id,
            });
          } else if (selection === 'HOLIDAY') {
            payload.push({
              ...(existingId ? { id: existingId } : {}),
              dayMealId: null,
              selectionType: 'HOLIDAY',
              createdFor: uid,
              weekMenuScheduleId: weekMenuSchedule.id,
              menuDayId: mDay.id,
            });
          } else {
            payload.push({
              ...(existingId ? { id: existingId } : {}),
              dayMealId: typeof selection === 'number' ? selection : null,
              selectionType: 'MEAL',
              createdFor: uid,
              weekMenuScheduleId: weekMenuSchedule.id,
              menuDayId: mDay.id,
            });
          }
        }
      }

      const expectedCount = menuDays.length * targetUserIds.length;

      if (menuDays.length === 0 || !isSelectionComplete || payload.length !== expectedCount) {
        setToast({
          isOpen: true,
          type: 'error',
          message: `Please make a choice for all ${menuDays.length || 5} days (meal, unavailable, or holiday) before submitting.`,
        });
        setIsConfirmModalOpen(false);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const shouldUseAdminOverride = isAdminOrHr && (selectedUsers.length > 0 || isGuest);
      if (shouldUseAdminOverride) {
        await adminOverrideSelectionsMutation.mutateAsync(payload);
      } else {
        await createMealSelectionsMutation.mutateAsync(payload);
      }

      if (presetDraft.enabled && !isGuest && (targetUserId || currentUserId) && menuId) {
        const presetItems: CreatePresetItemData[] = [];
        for (const [mDayIdStr, val] of Object.entries(selections)) {
          if (typeof val === 'number') {
            presetItems.push({
              menuDayId: Number(mDayIdStr),
              dayMealId: val,
            });
          }
        }

        if (presetItems.length > 0) {
          const presetTitle = presetDraft.name.trim() || defaultPresetName;

          try {
            await createPresetMutation.mutateAsync({
              name: presetTitle,
              menuId,
              userId: targetUserId || currentUserId,
              presetItems,
            });
          } catch (presetErr) {
            console.error('Failed to create preset from selections:', presetErr);
          }
        }
      }

      try {
        localStorage.removeItem(draftStorageKey);
      } catch {
        // Ignore storage errors
      }
      setIsConfirmed(true);
      setIsConfirmModalOpen(false);
      presetDraftDispatch({ type: 'RESET', payload: { defaultName: defaultPresetName } });
    } catch (error) {
      const err = error as {
        response?: { data?: { message?: string; error?: string } };
        message?: string;
      };
      console.error('Failed to submit selections:', error);
      setIsConfirmModalOpen(false);
      const errorMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        'Something went wrong while submitting choices. Please try again.';
      setToast({
        isOpen: true,
        type: 'error',
        message: errorMessage,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const overviewMeals = useMemo(() => {
    if (isGuest) {
      return menuDays.reduce<Record<string, OverviewMeal>>((mealsByDay, day) => {
        const daySel = guestSelections[day.id];
        const dayKey = day.day || `Day ${day.id}`;
        if (!daySel) return mealsByDay;

        if (daySel.nonMeal === 'UNAVAILABLE') {
          mealsByDay[dayKey] = {
            title: 'Unavailable',
            imageUrl: FALLBACK_MEAL_IMAGE_URL,
          };
        } else if (daySel.nonMeal === 'HOLIDAY') {
          mealsByDay[dayKey] = {
            title: 'Holiday',
            imageUrl: FALLBACK_MEAL_IMAGE_URL,
          };
        } else {
          const mealEntries = Object.entries(daySel.mealQuantities).filter(([, qty]) => qty > 0);
          if (mealEntries.length > 0) {
            const firstMeal = menuDayMealsById.get(Number(mealEntries[0][0]))?.meal;
            const titles = mealEntries
              .map(([mid, q]) => {
                const m = menuDayMealsById.get(Number(mid))?.meal;
                return `${q}x ${m?.name || 'Meal'}`;
              })
              .join(', ');
            mealsByDay[dayKey] = {
              title: titles,
              imageUrl: firstMeal?.imagePath || FALLBACK_MEAL_IMAGE_URL,
            };
          }
        }
        return mealsByDay;
      }, {});
    }

    return menuDays.reduce<Record<string, OverviewMeal>>((mealsByDay, day) => {
      const selection = selections[day.id];
      if (selection === undefined) return mealsByDay;

      const dayKey = day.day || `Day ${day.id}`;

      if (selection === 'UNAVAILABLE') {
        mealsByDay[dayKey] = {
          title: 'Unavailable',
          imageUrl: FALLBACK_MEAL_IMAGE_URL,
        };
      } else if (selection === 'HOLIDAY') {
        mealsByDay[dayKey] = {
          title: 'Holiday',
          imageUrl: FALLBACK_MEAL_IMAGE_URL,
        };
      } else {
        const meal = menuDayMealsById.get(selection)?.meal;

        mealsByDay[dayKey] = {
          title: meal?.name || 'Meal',
          imageUrl: meal?.imagePath || FALLBACK_MEAL_IMAGE_URL,
        };
      }

      return mealsByDay;
    }, {});
  }, [isGuest, guestSelections, selections, menuDays, menuDayMealsById]);

  const isLoading =
    weekMenuScheduleQuery.isLoading ||
    menuDaysQuery.isLoading ||
    menuDayMealsQuery.isLoading ||
    weeklyHolidaysQuery.isLoading;

  const filteredUsersForModal = useMemo(() => {
    return users.filter((u) => {
      const query = userSearchTerm.trim().toLowerCase();
      if (!query) return true;
      const name = (u.name || '').toLowerCase();
      const email = (u.email || '').toLowerCase();
      const refEmail = (u.referenceEmail || '').toLowerCase();
      return name.includes(query) || email.includes(query) || refEmail.includes(query);
    });
  }, [users, userSearchTerm]);

  const isAllModalSelected =
    filteredUsersForModal.length > 0 &&
    filteredUsersForModal.every((u) => tempModalSelectedUsers.some((selected) => selected.id === u.id));

  const handleToggleSelectAllModal = () => {
    if (isAllModalSelected) {
      const visibleIds = new Set(filteredUsersForModal.map((u) => u.id));
      setTempModalSelectedUsers((prev) => prev.filter((u) => !visibleIds.has(u.id)));
    } else {
      const existingIds = new Set(tempModalSelectedUsers.map((u) => u.id));
      const newlyAdded = filteredUsersForModal.filter((u) => !existingIds.has(u.id));
      setTempModalSelectedUsers((prev) => [...prev, ...newlyAdded]);
    }
  };

  const handleToggleModalUser = (user: User) => {
    if (!isAdminOrHr) {
      setTempModalSelectedUsers([user]);
      return;
    }
    setTempModalSelectedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      if (exists) {
        return prev.filter((u) => u.id !== user.id);
      }
      return [...prev, user];
    });
  };

  return (
    <div className="min-h-screen w-full max-w-5xl mx-auto bg-app-bg text-text-primary flex flex-col font-sans relative pb-28">
      <div className="sr-only">
        <TitleBar />
      </div>

      {/* Full Page Header */}
      <NavBar
        title="Select Meal"
        backUrl="/activities"
        actionButton={{
          label: `Save ${menuDays.length > 0 ? `(${selectedCount}/${menuDays.length})` : ''}`,
          icon: isSubmitting ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <Check size={16} strokeWidth={2.5} />
          ),
          onClick: () => setIsConfirmModalOpen(true),
          disabled:
            !isSelectionComplete ||
            isSubmitting ||
            isLoading ||
            (isScheduleClosed && !isAdminOrHr) ||
            isTargetUserBlockedFromSelection ||
            isUserOnFullWeekLeave,
        }}
        banner={
          <>
            {/* Schedule Closed Notice */}
            {isScheduleClosed && (
              <NotificationBanner
                variant="closed"
                attached
                title="Meal Selection Closed"
                description={`Meal selection for this week is currently ${weekMenuSchedule?.status ? weekMenuSchedule.status.toLowerCase() : 'closed'}.`}
              />
            )}

            {/* User On Full Week Leave Notice */}
            {isUserOnFullWeekLeave && (
              <NotificationBanner
                variant="warning"
                attached
                title="Approved Leave Active"
                description={
                  selectedUsers.length === 1 && selectedUsers[0].id !== currentUserId
                    ? `${selectedUsers[0].name} is on approved leave for all ${menuDays.length} days of Week ${week}. Meal selection is unavailable.`
                    : `You are on approved leave for all ${menuDays.length} days of Week ${week}. Meal selection is unavailable.`
                }
              />
            )}

            {/* Target User Self Selected Notice */}
            {isTargetUserSelfSelected && isForSomeone && !isGuest && !isUserOnFullWeekLeave && (
              <NotificationBanner
                variant="warning"
                attached
                description={`${selectedUsers[0]?.name || 'Selected user'} has selected their meals for themselves and cannot be edited.`}
              />
            )}

            {/* Target User Blocked for Regular Users Notice */}
            {!isAdminOrHr && !isTargetUserSelfSelected && isTargetUserBlockedFromSelection && isForSomeone && !isGuest && !isUserOnFullWeekLeave && (
              <NotificationBanner
                variant="warning"
                attached
                description={`${selectedUsers[0]?.name || 'Selected user'} already has meal selections made on their behalf.`}
              />
            )}

            {/* Guest Selection Mode Notice */}
            {isGuest && (
              <NotificationBanner
                variant="guest"
                attached
                title="Selecting for: Guests"
                description="Selecting meals for visiting guests."
              />
            )}

            {/* Selecting for Other Users Notice */}
            {selectedUsers.length > 0 && !isGuest && (
              <NotificationBanner
                variant="guest"
                attached
                title={
                  selectedUsers.length === 1
                    ? `Selecting for: ${selectedUsers[0].name}`
                    : `Selecting for: ${selectedUsers.length} Users (${selectedUsers.map((u) => u.name).slice(0, 2).join(', ')}${selectedUsers.length > 2 ? ` +${selectedUsers.length - 2} more` : ''})`
                }
                action={
                  <button
                    type="button"
                    onClick={() => {
                      setTempModalSelectedUsers(selectedUsers);
                      setIsUserModalOpen(true);
                    }}
                    className="text-xs font-bold text-primary underline hover:opacity-80 transition-opacity cursor-pointer shrink-0"
                  >
                    Change
                  </button>
                }
              />
            )}
          </>
        }
      />

      {/* Loading Progress Indicator */}
      {isLoading && (
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 py-16">
          <div className="h-8 w-8">
            <LoadingSpinner />
          </div>
          <p className="text-sm text-slate-500">Loading meals...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && menuDays.length === 0 && (
        <div className="flex flex-col items-center justify-center px-8 pt-20 text-center">
          <p className="text-sm font-medium text-slate-500 max-w-xs leading-relaxed">
            No active menu schedule found for this week.
          </p>
        </div>
      )}

      {/* Reusable Meal Selection View Component */}
      {!isLoading && menuDays.length > 0 && (
        <MealSelectionView
          menuDays={menuDays}
          menuDayMeals={menuDayMeals}
          selections={selections}
          onSelectionChange={handleSelectionChange}
          onClearDaySelection={handleClearDaySelection}
          onClearAllSelections={handleClearAllSelections}
          startingIndex={effectiveStartingIndex}
          currentDayIndex={currentDayIndex}
          onDayIndexChange={setCurrentDayIndex}
          weeklyHolidays={weeklyHolidays}
          showPresetButton={true}
          onPresetClick={() => setIsPresetModalOpen(true)}
          onToast={(type, message) => setToast({ isOpen: true, type, message })}
          isGuestMode={isGuest}
          guestSelections={guestSelections}
          onGuestMealQuantityChange={handleGuestMealQuantityChange}
          onGuestNonMealChange={handleGuestNonMealChange}
          pastDayIds={pastDayIds}
          leaveDayIds={leaveDayIds}
          todayDayId={todayDayId}
          isScheduleClosed={isScheduleClosed && !isAdminOrHr}
          mode={
            isScheduleClosed && !isAdminOrHr
              ? 'view'
              : isUserOnFullWeekLeave
              ? 'view'
              : isTargetUserBlockedFromSelection
              ? 'view'
              : 'select'
          }
        />
      )}

      {/* Full Week Leave Modal */}
      <Modal
        isOpen={isUserOnFullWeekLeave}
        onClose={() => navigateBack(navigate, '/activities')}
        variant="center"
        showCloseButton={true}
      >
        <div className="p-6 text-center space-y-4 text-text-primary font-sans">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-warning-light text-warning-dark">
            <AlertCircle size={28} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-text-primary">User On Leave</h3>
            <p className="mt-2 text-xs sm:text-sm text-text-secondary leading-relaxed">
              {selectedUsers.length === 1 && selectedUsers[0].id !== currentUserId
                ? `${selectedUsers[0].name} is on approved leave for all ${menuDays.length} days of Week ${week}. Meal selection is unavailable.`
                : `You are on approved leave for all ${menuDays.length} days of Week ${week}. Meal selection is unavailable.`}
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigateBack(navigate, '/activities')}
              className="px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-xl bg-primary text-white hover:bg-primary-hover transition-colors shadow-2xs cursor-pointer"
            >
              Go Back
            </button>
          </div>
        </div>
      </Modal>

      {/* Select Preset Modal */}
      <SelectPresetModal
        isOpen={isPresetModalOpen}
        onClose={() => setIsPresetModalOpen(false)}
        menuId={menuId}
        userId={currentUserId}
        onApplyPreset={handleApplyPreset}
      />

      {/* User Selection Modal */}
      <Modal
        isOpen={isUserModalOpen}
        onClose={() => setIsUserModalOpen(false)}
        variant="bottom"
        showCloseButton={true}
      >
        <div className="p-4 pt-6 flex flex-col w-full text-text-primary font-sans">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-bold text-text-primary text-left">
              {isAdminOrHr ? 'Select user(s)' : 'Select user'}
            </h3>
            {isAdminOrHr && filteredUsersForModal.length > 0 && (
              <button
                type="button"
                onClick={handleToggleSelectAllModal}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                {isAllModalSelected ? 'Deselect All' : `Select All (${filteredUsersForModal.length})`}
              </button>
            )}
          </div>

          <SearchBar
            value={userSearchTerm}
            onChange={(e) => setUserSearchTerm(e.target.value)}
            onClear={() => setUserSearchTerm('')}
            placeholder="Search User"
            className="mb-3 w-full"
          />

          <div className="w-full flex-1 overflow-y-auto max-h-[50vh] divide-y divide-border pr-1 space-y-1">
            {filteredUsersForModal.map((user) => {
              const isSelected = tempModalSelectedUsers.some((u) => u.id === user.id);
              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => handleToggleModalUser(user)}
                  className={`flex w-full items-center justify-between p-3 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-primary-light/40 hover:bg-primary-light/50' : 'hover:bg-surface-muted'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                    <div
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                        isSelected
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-surface text-transparent'
                      }`}
                    >
                      <Check size={12} strokeWidth={3} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-text-primary truncate">{user.name}</p>
                      <p className="text-xs text-text-muted truncate">{user.email || user.referenceEmail}</p>
                    </div>
                  </div>
                </button>
              );
            })}
            {filteredUsersForModal.length === 0 && (
              <p className="text-sm text-text-muted py-6 text-center">No users found.</p>
            )}
          </div>

          <button
            type="button"
            disabled={tempModalSelectedUsers.length === 0}
            onClick={() => {
              setSelectedUsers(tempModalSelectedUsers);
              setIsUserModalOpen(false);
            }}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-semibold text-white shadow-xs transition-opacity hover:bg-primary-hover disabled:opacity-50 cursor-pointer"
          >
            <ArrowRight size={18} />
            <span>
              Continue{tempModalSelectedUsers.length > 0 ? ` (${tempModalSelectedUsers.length} user${tempModalSelectedUsers.length === 1 ? '' : 's'})` : ''}
            </span>
          </button>
        </div>
      </Modal>

      {/* Confirm Modal */}
      <ViewUserSelectionsModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        customTitle="Confirm Meals"
        customSubtitle={
          isGuest ? (
            <>
              Please confirm the food choices for{' '}
              <span className="font-semibold text-text-primary">guests</span> for this week.
            </>
          ) : selectedUsers.length > 1 ? (
            <>
              Please confirm that you want to set these food choices for{' '}
              <span className="font-semibold text-text-primary">
                {selectedUsers.length} selected users
              </span>{' '}
              ({selectedUsers.map((u) => u.name).slice(0, 3).join(', ')}
              {selectedUsers.length > 3 ? ` +${selectedUsers.length - 3} more` : ''}) for this week.
            </>
          ) : selectedUsers.length === 1 ? (
            <>
              Please confirm that you are satisfied with the food choices for{' '}
              <span className="font-semibold text-text-primary">{selectedUsers[0].name}</span> for this week.
            </>
          ) : (
            'Please confirm that you are satisfied with your food choices for this week.'
          )
        }
        directSelections={confirmModalSelections}
        showSaveAsPresetCheckbox={!isGuest && selectedUsers.length <= 1}
        saveAsPresetChecked={presetDraft.enabled}
        onSaveAsPresetChange={(checked) =>
          presetDraftDispatch({ type: 'SET_ENABLED', payload: checked })
        }
        presetName={presetDraft.name}
        onPresetNameChange={(name) =>
          presetDraftDispatch({ type: 'SET_NAME', payload: name })
        }
        defaultPresetName={defaultPresetName}
        confirmButton={{
          label: 'Confirm',
          onClick: submitSelections,
          isLoading: isSubmitting,
          disabled: isSubmitting,
        }}
        showCancelButton
      />

      {/* Success Modal */}
      {isConfirmed && (
        currentUserId === 122 ? (
          <MiscSuccessfulSelectionModal
            onClose={() => {
              setIsConfirmed(false);
              navigate('/activities');
            }}
          />
        ) : (
          <SuccessModal
            selectedMeals={overviewMeals}
            targetName={
              isGuest
                ? 'guests'
                : selectedUsers.length > 1
                  ? `${selectedUsers.length} users`
                  : selectedUsers[0]
                    ? selectedUsers[0].name
                    : undefined
            }
            onClose={() => {
              setIsConfirmed(false);
              navigate('/activities');
            }}
          />
        )
      )}

      {/* Bottom Toast Banner */}
      <BottomToast
        isOpen={toast.isOpen}
        type={toast.type}
        message={toast.message}
        onClose={() => setToast((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
