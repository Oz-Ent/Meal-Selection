import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Check, ChevronRight } from 'lucide-react';

import Modal from '../../components/Modal/Modal';
import { BottomNavbar } from '../../components/BottomNavbar/BottomNavbar';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import {
  WeeklyMealCarousel,
  type CarouselMealItem,
} from '../../components/WeeklyMealCarousel/WeeklyMealCarousel';
import ClockIllustration from '../../assets/Clock Illustration.svg';
import ChipsIcon from '../../assets/chips.svg';

import { useAuth } from '../Auth/useAuth/useAuth';
import { days } from '../../utils/Enums/DayOfWeek';
import {
  getActiveDayIndex,
  getISOWeekAndYear,
  resolveStartingDayIndex,
} from '../../utils/dateHelpers';
import { isAdminRole } from '../../utils/Enums/Roles';
import {
  useAutoSelectMutation,
  useCreateMealSelectionsMutation,
  useMenuDaysQuery,
  useUsersQuery,
  useWeeklySelectionsQuery,
  useWeekScheduleQuery,
} from '../../api/useApiQueries';
import type { User } from '../../api/Services/UserServices';
import type {
  CreateSelectionRequest,
  SelectionType,
  WeeklyUserMealSelection,
} from '../../api/Services/MealSelectionServices';
import type { DaySelectionValue } from '../../components/MealSelectionView/MealSelectionView';
import {
  ViewUserSelectionsModal,
  type WeeklySelectionItemDisplay,
} from '../Admin/SelectionStatus/ViewUserSelectionsModal';
import { TitleBar } from '../../components/TitleBar/TitleBar';
import MenuCard from '../../components/MenuCard/MenuCard';
import Button from '../../components/Button/Button';
import SearchBar from '../../components/SearchBar/SearchBar';
import { getMenuCardsForRole } from '../../config/activitiesConfig';


export interface AutoSelectedDayMeta {
  dayMealId?: number | null;
  mealID?: number | null;
  mealName: string;
  mealImagePath?: string | null;
  calories?: number | null;
  selectionType?: SelectionType;
}

export function UserActivities() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const userId = profile?.user?.id;
  const menuCards = getMenuCardsForRole(profile?.user);
  const today = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const { week, year } = useMemo(() => getISOWeekAndYear(), []);

  const selectionsQuery = useWeeklySelectionsQuery(userId, today);
  const weekScheduleQuery = useWeekScheduleQuery(week, year);
  const menuId = weekScheduleQuery?.data?.menu?.id ?? 0;


  const autoSelectMutation = useAutoSelectMutation();
  const createMealSelectionsMutation = useCreateMealSelectionsMutation();

  const [isSelectionOpen, setIsSelectionOpen] = useState(false);
  const [isUserPickerOpen, setIsUserPickerOpen] = useState(false);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [selectedUserForPicker, setSelectedUserForPicker] = useState<User | null>(null);

  const usersQuery = useUsersQuery({ enabled: isUserPickerOpen });
  const users = usersQuery?.data ?? [];

  const [isAutoSelecting, setIsAutoSelecting] = useState(false);
  const menuDaysQuery = useMenuDaysQuery(menuId, {
    enabled: (isSelectionOpen || isAutoSelecting) && menuId > 0,
  });
  const menuDays = useMemo(() => menuDaysQuery?.data ?? [], [menuDaysQuery?.data]);
  const [isAutoSelectConfirmOpen, setIsAutoSelectConfirmOpen] = useState(false);
  const [isConfirmingAutoSelect, setIsConfirmingAutoSelect] = useState(false);
  const [autoSelectDisplayItems, setAutoSelectDisplayItems] = useState<
    WeeklySelectionItemDisplay[]
  >([]);
  const [autoSelectedByDayId, setAutoSelectedByDayId] = useState<
    Record<number, DaySelectionValue>
  >({});
  const [autoSelectedByDayName, setAutoSelectedByDayName] = useState<
    Record<string, AutoSelectedDayMeta>
  >({});

  const todayIndex = useMemo(() => getActiveDayIndex(new Date()), []);
  const defaultCarouselIndex = useMemo(
    () => resolveStartingDayIndex(undefined, days.length, todayIndex),
    [todayIndex],
  );

  const carouselItems: CarouselMealItem[] = useMemo(() => {
    const rawData = selectionsQuery.data;
    if (!rawData) {
      return days.map((day, index) => ({
        day: index === todayIndex ? 'Today' : day,
        dayName: day,
        mealName: 'No Meal Selected',
        imageUrl: '',
        hasSelection: false,
        isUnavailable: false,
        isHoliday: false,
        isToday: index === todayIndex,
      }));
    }

    type RawWeeklySelectionItem = WeeklyUserMealSelection & {
      menuDay?: { day?: string };
      dayName?: string;
      day?: string;
      dayMeal?: { meal?: { name?: string; imagePath?: string } };
      meal?: { name?: string; imagePath?: string };
    };

    const selectionsMap: Partial<Record<string, WeeklyUserMealSelection>> =
      rawData.mealSelections ??
      (Array.isArray(rawData)
        ? Object.fromEntries(
            (rawData as RawWeeklySelectionItem[]).map((item) => [
              (item.menuDay?.day || item.dayName || item.day || '').toUpperCase(),
              {
                ...item,
                mealName: item.mealName || item.dayMeal?.meal?.name || item.meal?.name || '',
                mealImagePath: item.mealImagePath || item.dayMeal?.meal?.imagePath || item.meal?.imagePath || '',
              },
            ]),
          )
        : (rawData as unknown as Partial<Record<string, WeeklyUserMealSelection>>));

    return days.map((day, index) => {
      const selection = selectionsMap[day.toUpperCase()];
      const isToday = index === todayIndex;
      const selectionType = selection?.selectionType || (selection?.mealName ? 'MEAL' : undefined);
      const isUnavailable = selectionType === 'UNAVAILABLE' || selectionType === 'NO_MEAL';
      const isHoliday = selectionType === 'HOLIDAY';

      let mealName = 'No Meal Selected';
      if (isUnavailable) {
        mealName = 'Unavailable';
      } else if (isHoliday) {
        mealName = 'Holiday';
      } else if (
        selection?.mealName &&
        selection.mealName !== 'No Meal Selected' &&
        selection.mealName !== 'Not Selected'
      ) {
        mealName = selection.mealName;
      }

      const imageUrl = selection?.mealImagePath || '';
      const hasSelection = Boolean(
        isUnavailable ||
        isHoliday ||
        (selection?.mealName &&
          selection.mealName !== 'No Meal Selected' &&
          selection.mealName !== 'Not Selected')
      );

      return {
        day: isToday ? 'Today' : day,
        dayName: day,
        mealName,
        imageUrl,
        hasSelection,
        isUnavailable,
        isHoliday,
        isToday,
      };
    });
  }, [todayIndex, selectionsQuery.data]);

  const hasSelections = useMemo(() => {
    return carouselItems.some((item) => item.hasSelection);
  }, [carouselItems]);

  const isAdminOrHr = isAdminRole(profile?.user);

  const openGuestSelection = () => {
    setIsSelectionOpen(false);
    navigate('/select-meal?isGuest=true');
  };

  const openSelfSelection = () => {
    setIsSelectionOpen(false);
    navigate('/select-meal');
  };

  const openOtherUserSelection = () => {
    setIsSelectionOpen(false);
    setUserSearchTerm('');
    setSelectedUserForPicker(null);
    setIsUserPickerOpen(true);
  };

  const autoSelect = useCallback(
    async (targetMenuId: number) => {
      setIsAutoSelecting(true);
      try {
        const apiResult = await autoSelectMutation.mutateAsync(targetMenuId);
        type AutoSelectRawItem = WeeklyUserMealSelection & {
          dayMealId?: number;
          menuDayId?: number;
          menuDay?: { day?: string };
          dayName?: string;
          day?: string;
        };
        const selections: Partial<
          Record<string, WeeklyUserMealSelection & { dayMealId?: number; menuDayId?: number }>
        > = Array.isArray(apiResult)
          ? Object.fromEntries(
              (apiResult as AutoSelectRawItem[]).map((i) => [
                (i.menuDay?.day || i.dayName || i.day || '').toUpperCase(),
                i,
              ]),
            )
          : ((
              apiResult as
                | { mealSelections?: Partial<Record<string, AutoSelectRawItem>> }
                | undefined
            )?.mealSelections ??
              (apiResult as Partial<Record<string, AutoSelectRawItem>> | undefined) ??
              {});

        const parsedByDayName: Record<string, AutoSelectedDayMeta> = {};
        const parsedByDayId: Record<number, DaySelectionValue> = {};

        const menuDayMap = new Map(
          menuDays.map((d) => [(d.day || '').toUpperCase(), d.id]),
        );

        for (const day of days) {
          const dayUpper = day.toUpperCase();
          const item = selections?.[dayUpper];
          if (!item) continue;

          const selectionType = item.selectionType || 'MEAL';
          parsedByDayName[dayUpper] = {
            dayMealId: item.dayMealId ?? null,
            mealID: item.mealID ?? null,
            mealName: item.mealName || 'Meal',
            mealImagePath: item.mealImagePath ?? null,
            calories: item.calories ?? null,
            selectionType,
          };

          const mDayId = item.menuDayId ?? menuDayMap.get(dayUpper);
          if (mDayId) {
            if (selectionType === 'HOLIDAY' || selectionType === 'UNAVAILABLE') {
              parsedByDayId[mDayId] = selectionType;
            } else if (item.dayMealId) {
              parsedByDayId[mDayId] = item.dayMealId;
            }
          }
        }

        const displayList: WeeklySelectionItemDisplay[] = days.map((dayName) => {
          const meta = parsedByDayName[dayName.toUpperCase()];
          return {
            day: dayName,
            mealName: meta?.mealName || 'No selection',
            mealImagePath: meta?.mealImagePath ?? null,
            calories: meta?.calories ?? null,
            selectionType: meta?.selectionType,
          };
        });

        setAutoSelectedByDayId(parsedByDayId);
        setAutoSelectedByDayName(parsedByDayName);
        setAutoSelectDisplayItems(displayList);
        setIsSelectionOpen(false);
        setIsAutoSelectConfirmOpen(true);
      } catch (err) {
        console.error('Failed to auto-select meals:', err);
      } finally {
        setIsAutoSelecting(false);
      }
    },
    [autoSelectMutation, menuDays],
  );

  const handleAutoSelect = async () => {
    await autoSelect(menuId);
  };

  const handleEditAutoSelections = () => {
    setIsAutoSelectConfirmOpen(false);
    navigate('/select-meal', {
      state: {
        initialSelections: autoSelectedByDayId,
        initialDaySelections: autoSelectedByDayName,
      },
    });
  };

  const handleConfirmAutoSelections = async () => {
    setIsConfirmingAutoSelect(true);
    try {
      const scheduleId = weekScheduleQuery?.data?.id;
      if (scheduleId && userId && menuDays.length > 0) {
        const payload: CreateSelectionRequest[] = [];
        for (const mDay of menuDays) {
          const sel = autoSelectedByDayId[mDay.id];
          if (sel === undefined) continue;
          if (sel === 'HOLIDAY' || sel === 'UNAVAILABLE') {
            payload.push({
              dayMealId: null,
              selectionType: sel,
              createdFor: userId,
              weekMenuScheduleId: scheduleId,
              menuDayId: mDay.id,
            });
          } else if (typeof sel === 'number') {
            payload.push({
              dayMealId: sel,
              selectionType: 'MEAL',
              createdFor: userId,
              weekMenuScheduleId: scheduleId,
              menuDayId: mDay.id,
            });
          }
        }
        if (payload.length > 0) {
          await createMealSelectionsMutation.mutateAsync(payload);
        }
      }
      setIsAutoSelectConfirmOpen(false);
    } finally {
      setIsConfirmingAutoSelect(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-28 text-text-primary font-sans">
      {/* Top Bar Header */}
      <TitleBar />
      <div className="flex-col flex gap-3 h-full">
        <button
          type="button"
          data-testid="recap-banner"
          onClick={() => navigate('/recaps')}
          className="group relative flex w-full items-center justify-between overflow-hidden bg-gradient-to-r from-[#004e2b] via-[#134025] to-[#00dd39] px-4 py-3 text-left text-white shadow-xs transition-all hover:shadow-md active:scale-[0.99] cursor-pointer"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-recap-shimmer"
          />
          <div className="relative z-10 flex items-center gap-3">
            <div>
              <span className="block text-sm font-bold tracking-tight text-white">
                What A Year It's Been. See your Recap!
              </span>
            </div>
          </div>
          <ChevronRight
            size={18}
            className="relative z-10 shrink-0 text-white/90 transition-transform group-hover:translate-x-0.5"
          />
        </button>

        <section className="w-full">
          {selectionsQuery.isLoading ? (
            /* Loading Progress Indicator */
            <div className="px-4 py-2 sm:px-6">
              <div
                data-testid="carousel-loading-indicator"
                className="flex min-h-36.25 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-6 shadow-xs"
                role="status"
                aria-label="Loading selections"
              >
                <div className="h-8 w-8">
                  <LoadingSpinner />
                </div>
                <p className="text-sm font-medium text-text-secondary">Loading your selections...</p>
              </div>
            </div>
          ) : !hasSelections ? (
            /* When user HAS NO MEALS SELECTED / needs to plan */
            <div className="px-4 py-2 sm:px-6" data-testid="plan-week-wrapper">
              <div
                onClick={() => setIsSelectionOpen(true)}
                className="relative flex min-h-36.25 items-center justify-between rounded-2xl border border-border bg-surface p-4 shadow-xs overflow-hidden cursor-pointer transition-all hover:border-border-hover hover:shadow-sm"
              >
                {/* Chips SVG icon top left */}
                <img
                  src={ChipsIcon}
                  alt=""
                  className="absolute top-3 left-3.5 h-10 w-10 object-contain"
                />

                <div className="flex flex-col justify-center pt-8 max-w-50 sm:max-w-md">
                  <h1 className="text-base sm:text-lg font-bold text-text-primary leading-snug">
                    Time To Plan Your Week!!
                  </h1>
                  <p className="mt-1 text-xs sm:text-sm text-text-secondary leading-relaxed">
                    Choose your meals for the upcoming week before the window closes.
                  </p>
                </div>

                {/* 3D Clock Illustration right */}
                <div className="shrink-0 pl-2">
                  <img
                    src={ClockIllustration}
                    alt="Clock Illustration"
                    className="h-24 w-24 sm:h-28 sm:w-28 object-contain"
                  />
                </div>
              </div>
            </div>
          ) : (
            <WeeklyMealCarousel
              items={carouselItems}
              defaultIndex={defaultCarouselIndex}
              onEdit={(index) =>
                navigate('/select-meal', { state: { startingIndex: index + 1 } })
              }
            />
          )}
        </section>
      </div>

      <div className="px-4 sm:px-6 pt-4 flex flex-col gap-5">
        {/* Activities Section */}
        <section className="w-full">
          <h2 className="mb-3 text-base font-bold text-text-primary">Activities</h2>
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {menuCards.map((card) => (
              <MenuCard
                key={card.id}
                label={card.label}
                subtitle={card.subtitle}
                icon={card.icon}
                path={card.path}
                onClick={card.actionKey === 'select-meals' ? () => setIsSelectionOpen(true) : undefined}
              />
            ))}
          </div>
        </section>
      </div>

      {/* Select Meals Choice Sheet Modal */}
      <Modal
        isOpen={isSelectionOpen}
        onClose={() => setIsSelectionOpen(false)}
        variant="bottom"
        showCloseButton
      >
        <section className="p-4 py-8 flex flex-col items-center text-center font-sans text-text-primary">
          {/* <div className="flex h-24 w-24 items-center justify-center">
            <img src={MenuIcon} alt="Menu" className="h-full w-full object-contain" />
          </div> */}
          <div className="mb-3 flex w-full items-center justify-between gap-3">
            <h2 className="text-left text-base font-bold text-text-primary">Select meals</h2>
            <Button
              type="button"
              variant="gradient"
              size="sm"
              label="Auto Select"
              pending={isAutoSelecting}
              disabled={isAutoSelecting}
              onClick={() => void handleAutoSelect()}
            />
          </div>

          <button
            type="button"
            onClick={openSelfSelection}
            className="mb-2 flex w-full items-center justify-between rounded-xl border border-border bg-surface-muted px-4 py-3.5 text-left text-sm font-medium hover:bg-surface transition-colors cursor-pointer"
          >
            <span>For yourself</span>
            <ChevronRight size={18} className="text-text-muted" />
          </button>
          <button
            type="button"
            onClick={openOtherUserSelection}
            className="flex w-full items-center justify-between rounded-xl border border-border bg-surface-muted px-4 py-3.5 text-left text-sm font-medium hover:bg-surface transition-colors cursor-pointer"
          >
            <span>For another user</span>
            <ChevronRight size={18} className="text-text-muted" />
          </button>
          {isAdminOrHr && (
            <button
              type="button"
              onClick={openGuestSelection}
              className="mt-2 flex w-full items-center justify-between rounded-xl border border-border bg-surface-muted px-4 py-3.5 text-left text-sm font-medium hover:bg-surface transition-colors cursor-pointer"
            >
              <span>For guests</span>
              <ChevronRight size={18} className="text-text-muted" />
            </button>
          )}
        </section>
      </Modal>


      <ViewUserSelectionsModal
        isOpen={isAutoSelectConfirmOpen}
        onClose={() => setIsAutoSelectConfirmOpen(false)}
        customTitle="Confirm Meals"
        customSubtitle="Please confirm the food choices"
        directSelections={autoSelectDisplayItems}
        showEditButton
        onEdit={handleEditAutoSelections}
        confirmButton={{
          label: 'Confirm',
          onClick: handleConfirmAutoSelections,
          isLoading: isConfirmingAutoSelect,
          disabled: isConfirmingAutoSelect,
        }}
        showCancelButton
      />

      <Modal
        isOpen={isUserPickerOpen}
        onClose={() => setIsUserPickerOpen(false)}
        variant="bottom"
        showCloseButton
      >
        <section className="p-4 pt-6 flex flex-col font-sans w-full text-text-primary">
          <h2 className="mb-3 text-base font-bold text-text-primary">Select user</h2>

          <SearchBar
            value={userSearchTerm}
            onChange={(e) => setUserSearchTerm(e.target.value)}
            onClear={() => setUserSearchTerm('')}
            placeholder="Search User"
            className="mb-3 w-full"
          />

          <div className="w-full flex-1 overflow-y-auto max-h-[50vh] divide-y divide-border pr-1 space-y-1">
            {users
              .filter((u) => {
                const query = userSearchTerm.trim().toLowerCase();
                if (!query) return true;
                const name = (u.name || '').toLowerCase();
                const email = (u.email || '').toLowerCase();
                const refEmail = (u.referenceEmail || '').toLowerCase();
                return (
                  name.includes(query) ||
                  email.includes(query) ||
                  refEmail.includes(query)
                );
              })
              .map((user) => {
                const isSelected = selectedUserForPicker?.id === user.id;
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => setSelectedUserForPicker(user)}
                    className={`flex w-full items-center justify-between p-3 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-surface-muted font-semibold' : 'hover:bg-surface-muted/50'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-text-primary">{user.name}</p>
                      <p className="text-xs text-text-secondary">{user.email || user.referenceEmail}</p>
                    </div>
                    {isSelected && <Check size={18} className="text-primary shrink-0" />}
                  </button>
                );
              })}
            {users.length === 0 && (
              <p className="text-sm text-text-muted py-6 text-center">No users found.</p>
            )}
          </div>

          <div className="mt-4">
            <Button
              type="button"
              variant="primary"
              disabled={!selectedUserForPicker}
              className="w-full"
              icon={<ArrowRight size={18} />}
              label="Continue"
              onClick={() => {
                if (selectedUserForPicker) {
                  setIsUserPickerOpen(false);
                  navigate(`/select-meal?userId=${selectedUserForPicker.id}`);
                }
              }}
            />
          </div>
        </section>
      </Modal>

      {/* Bottom Navigation Bar */}
      <BottomNavbar activeTab="home" />
    </main>
  );
}

export default UserActivities;
