import { useState, useMemo } from 'react';
import type { MenuDay, MenuDayMeal } from '../../api/Services/MenuServices';
import type { HolidayItem } from '../../api/Services/HolidayServices';
import { getDefaultStartingDay, resolveMenuDayArrayIndex } from '../../utils/dateHelpers';
import MealButton from '../MealButton/MealButton';
import MealDetailsModal from './MealDetailsModal';
import Badge from '../Badge/Badge';
import DayBanner from './DayBanner';
import OtherOptions from './OtherOptions';
import FloatingBottomBar from './FloatingBottomBar';
import RandomMealDrawer from './RandomMealDrawer';

export type DaySelectionValue = number | 'UNAVAILABLE' | 'HOLIDAY';

export interface GuestDaySelection {
  mealQuantities: Record<number, number>; // dayMealId -> quantity
  nonMeal?: 'UNAVAILABLE' | 'HOLIDAY';
}

export interface MealSelectionViewProps {
  menuDays: MenuDay[];
  menuDayMeals: MenuDayMeal[];
  selections: Record<number, DaySelectionValue>; // menuDayId -> mealId | 'UNAVAILABLE' | 'HOLIDAY'
  onSelectionChange: (menuDayId: number, value: DaySelectionValue | undefined) => void;
  onClearDaySelection?: (menuDayId: number) => void;
  onClearAllSelections?: () => void;
  /** 1-based weekday index (1 = Monday ... 5 = Friday) to open to; defaults to today's weekday. */
  startingIndex?: number;
  initialDayIndex?: number;
  currentDayIndex?: number;
  onDayIndexChange?: (index: number) => void;
  weeklyHolidays?: HolidayItem[];
  showPresetButton?: boolean;
  showOtherOptions?: boolean;
  onPresetClick?: () => void;
  onToast?: (type: 'success' | 'error', message: string) => void;
  mode?: 'select' | 'view';
  isGuestMode?: boolean;
  guestSelections?: Record<number, GuestDaySelection>;
  onGuestMealQuantityChange?: (menuDayId: number, dayMealId: number, quantity: number) => void;
  onGuestNonMealChange?: (menuDayId: number, nonMeal: 'UNAVAILABLE' | undefined) => void;
  pastDayIds?: number[];
  leaveDayIds?: number[];
  isScheduleClosed?: boolean;
  closedMessage?: string;
  todayDayId?: number;
  dimDisabledMeals?: boolean;
}

export function MealSelectionView({
  menuDays,
  menuDayMeals,
  selections,
  onSelectionChange,
  onClearDaySelection,
  onClearAllSelections,
  startingIndex,
  initialDayIndex,
  currentDayIndex: controlledDayIndex,
  onDayIndexChange,
  weeklyHolidays = [],
  showPresetButton = false,
  showOtherOptions = true,
  onPresetClick,
  onToast,
  mode = 'select',
  isGuestMode = false,
  guestSelections = {},
  onGuestMealQuantityChange,
  onGuestNonMealChange,
  pastDayIds = [],
  leaveDayIds = [],
  todayDayId,
  isScheduleClosed = false,
  closedMessage,
  dimDisabledMeals = true,
}: MealSelectionViewProps) {
  // Navigation State (1-based startingIndex: 1 = Monday ... 5 = Friday, defaulting to today's weekday)
  const effectiveStartingIndex = startingIndex ?? getDefaultStartingDay();
  const resolvedInitialArrayIndex = useMemo(
    () =>
      startingIndex === undefined && initialDayIndex !== undefined
        ? initialDayIndex
        : resolveMenuDayArrayIndex(effectiveStartingIndex, menuDays),
    [effectiveStartingIndex, initialDayIndex, menuDays, startingIndex],
  );

  const [internalDayIndex, setInternalDayIndex] = useState(resolvedInitialArrayIndex);
  const [prevStartingIndex, setPrevStartingIndex] = useState(startingIndex);
  const [prevMenuDaysLength, setPrevMenuDaysLength] = useState(menuDays.length);

  if (
    startingIndex !== prevStartingIndex ||
    (prevMenuDaysLength === 0 && menuDays.length > 0)
  ) {
    setPrevStartingIndex(startingIndex);
    setPrevMenuDaysLength(menuDays.length);
    setInternalDayIndex(resolvedInitialArrayIndex);
  }

  const currentDayIndex = controlledDayIndex ?? internalDayIndex;

  const handleDayIndexChange = (index: number) => {
    if (controlledDayIndex === undefined) {
      setInternalDayIndex(index);
    }
    onDayIndexChange?.(index);
  };

  // Drawer & Modal States
  const [randomDrawerOpen, setRandomDrawerOpen] = useState(false);
  const [detailsModalOpen, setDetailsModalOpen] = useState(false);
  const [selectedFoodCode, setSelectedFoodCode] = useState<string | null>(null);

  // Active Day Derivations
  const currentDay = menuDays[currentDayIndex];
  const currentDayMeals = useMemo(
    () => (currentDay ? menuDayMeals.filter((item) => item.menuDayId === currentDay.id && item.isActive) : []),
    [currentDay, menuDayMeals],
  );

  const selectedChoice = currentDay ? selections[currentDay.id] : undefined;
  const currentDayGuest = currentDay ? guestSelections[currentDay.id] : undefined;

  const isUnavailableSelected = isGuestMode
    ? currentDayGuest?.nonMeal === 'UNAVAILABLE'
    : selectedChoice === 'UNAVAILABLE';
  const isHolidaySelected = isGuestMode
    ? currentDayGuest?.nonMeal === 'HOLIDAY'
    : selectedChoice === 'HOLIDAY';

  const currentDayName = currentDay?.day
    ? currentDay.day.charAt(0).toUpperCase() + currentDay.day.slice(1).toLowerCase()
    : 'Monday';

  const activeHoliday = useMemo(() => {
    if (!currentDay || !weeklyHolidays.length) return null;
    return (
      weeklyHolidays.find(
        (h) => h.dayName?.toUpperCase() === currentDay.day?.toUpperCase(),
      ) ?? null
    );
  }, [currentDay, weeklyHolidays]);

  const isHolidayDay = Boolean(activeHoliday) || isHolidaySelected;
  const isPastDay = Boolean(currentDay && pastDayIds.includes(currentDay.id));
  const isLeaveDay = Boolean(currentDay && leaveDayIds.includes(currentDay.id));
  const isTodayClosed = Boolean(isPastDay && currentDay?.id === todayDayId);
  const isDayDisabled = mode === 'view' || isHolidayDay || isPastDay || isLeaveDay || isScheduleClosed;
  const shouldDim = dimDisabledMeals && isDayDisabled;

  const totalGuestMealsToday = useMemo(() => {
    if (!isGuestMode || !currentDayGuest?.mealQuantities) return 0;
    return Object.values(currentDayGuest.mealQuantities).reduce((sum, q) => sum + (q || 0), 0);
  }, [isGuestMode, currentDayGuest]);

  const toggleUnavailable = () => {
    if (mode !== 'select' || isDayDisabled || !currentDay) return;

    if (isGuestMode) {
      onGuestNonMealChange?.(currentDay.id, isUnavailableSelected ? undefined : 'UNAVAILABLE');
    } else if (isUnavailableSelected) {
      if (onClearDaySelection) {
        onClearDaySelection(currentDay.id);
      } else {
        onSelectionChange(currentDay.id, undefined);
      }
    } else {
      onSelectionChange(currentDay.id, 'UNAVAILABLE');
    }
  };

  const handleClearAll = () => {
    if (isScheduleClosed) return;
    if (onClearAllSelections) {
      onClearAllSelections();
    } else {
      for (const day of menuDays) {
        const isHoliday =
          weeklyHolidays.some((h) => h.dayName?.toUpperCase() === day.day?.toUpperCase()) ||
          selections[day.id] === 'HOLIDAY' ||
          guestSelections[day.id]?.nonMeal === 'HOLIDAY';
        if (pastDayIds.includes(day.id) || leaveDayIds.includes(day.id) || isHoliday) continue;
        if (onClearDaySelection) {
          onClearDaySelection(day.id);
        } else {
          onSelectionChange(day.id, undefined);
        }
      }
    }
    onToast?.('success', 'All choices have been cleared.');
  };

  return (
    <>
      <main className="flex-1 px-4 pt-4 overflow-y-auto font-sans">
        {/* Contextual Status Banner */}
        <DayBanner
          isScheduleClosed={isScheduleClosed}
          closedMessage={closedMessage}
          activeHoliday={activeHoliday}
          isLeaveDay={isLeaveDay}
          isPastDay={isPastDay}
          isTodayClosed={isTodayClosed}
        />

        {/* Guest Mode Summary Header */}
        {isGuestMode && currentDay && (
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-bold text-text-secondary uppercase tracking-wider">
              {currentDayName} Guest Dishes
            </span>
            {totalGuestMealsToday > 0 && (
              <Badge
                variant="primary"
                size="sm"
                label={`${totalGuestMealsToday} meal${totalGuestMealsToday === 1 ? '' : 's'} selected`}
              />
            )}
          </div>
        )}

        {/* Dish List & Options Container */}
        <div
          role={isGuestMode ? undefined : 'radiogroup'}
          aria-label={`${currentDayName} meal choices`}
          className="bg-surface rounded-3xl border border-border p-2 shadow-2xs space-y-1"
        >
          {currentDayMeals.map((meal) => {
            const isSelected = isGuestMode
              ? (currentDayGuest?.mealQuantities?.[meal.id] ?? 0) > 0
              : selectedChoice === meal.id;
            const quantity = isGuestMode ? (currentDayGuest?.mealQuantities?.[meal.id] ?? 0) : 0;

            return (
              <MealButton
                key={meal.id}
                meal={meal}
                isSelected={isSelected}
                isDisabled={isDayDisabled}
                isDimmed={shouldDim}
                isGuestMode={isGuestMode}
                quantity={quantity}
                onQuantityChange={(newQty) => {
                  if (isDayDisabled || !currentDay) return;
                  onGuestMealQuantityChange?.(currentDay.id, meal.id, newQty);
                }}
                onLongPress={(foodCode) => {
                  setSelectedFoodCode(foodCode);
                  setDetailsModalOpen(true);
                }}
                onSelect={() => {
                  if (isDayDisabled || !currentDay) return;

                  if (isSelected) {
                    if (isGuestMode) {
                      onGuestMealQuantityChange?.(currentDay.id, meal.id, 0);
                    } else if (onClearDaySelection) {
                      onClearDaySelection(currentDay.id);
                    } else {
                      onSelectionChange(currentDay.id, undefined);
                    }
                  } else {
                    if (isGuestMode) {
                      onGuestMealQuantityChange?.(currentDay.id, meal.id, 1);
                    } else {
                      onSelectionChange(currentDay.id, meal.id);
                    }
                  }
                }}
              />
            );
          })}

          {currentDayMeals.length === 0 && !isHolidayDay && (
            <div className="p-6 text-center text-text-muted text-sm">
              No specific meal options configured for this day.
            </div>
          )}

          {/* Other Options (Unavailable) */}
          {showOtherOptions && (
            <OtherOptions
              isUnavailableSelected={isUnavailableSelected}
              isGuestMode={isGuestMode}
              isDisabled={isDayDisabled}
              shouldDim={shouldDim}
              mode={mode}
              onToggleUnavailable={toggleUnavailable}
            />
          )}
        </div>
      </main>

      {/* Long-Press Meal Details Modal */}
      <MealDetailsModal
        isOpen={detailsModalOpen}
        foodCode={selectedFoodCode}
        onClose={() => {
          setDetailsModalOpen(false);
          setSelectedFoodCode(null);
        }}
      />

      {/* Bottom Floating Bar */}
      <FloatingBottomBar
        currentDayName={currentDayName}
        isFirstDay={currentDayIndex === 0}
        isFinalDay={currentDayIndex === menuDays.length - 1}
        onPrevDay={() => handleDayIndexChange(Math.max(0, currentDayIndex - 1))}
        onNextDay={() => handleDayIndexChange(Math.min(menuDays.length - 1, currentDayIndex + 1))}
        canClear={mode === 'select' && !isScheduleClosed}
        onClearAll={handleClearAll}
        canShuffle={mode !== 'view' && !isHolidayDay && !isPastDay && !isScheduleClosed && currentDayMeals.length > 0}
        onShuffleClick={() => setRandomDrawerOpen(true)}
        showPresetButton={showPresetButton && mode === 'select' && !isScheduleClosed}
        onPresetClick={onPresetClick}
      />

      {/* Random Meal SpinWheel Drawer */}
      <RandomMealDrawer
        isOpen={randomDrawerOpen}
        onClose={() => setRandomDrawerOpen(false)}
        dayMeals={currentDayMeals}
        onSelectMeal={(dayMealId) => {
          if (currentDay) {
            onSelectionChange(currentDay.id, dayMealId);
          }
        }}
      />
    </>
  );
}

export default MealSelectionView;
