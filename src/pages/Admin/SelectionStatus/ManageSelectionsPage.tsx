import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Ban,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Filter,
  Layers,
  Minus,
  Palmtree,
  Plus,
  Trash2,
  Users,
  Utensils,
  X,
  XCircle,
} from 'lucide-react';

import { NavBar } from '../../../components/NavBar/NavBar';
import Button from '../../../components/Button/Button';
import Badge from '../../../components/Badge/Badge';
import Checkbox from '../../../components/Checkbox/Checkbox';
import SearchBar from '../../../components/SearchBar/SearchBar';
import EmptyState from '../../../components/EmptyState/EmptyState';
import LoadingSpinner from '../../../components/LoadingSpinner/LoadingSpinner';
import NavigationArrows from '../../../components/NavigationArrows/NavigationArrows';
import { BottomToast, type ToastType } from '../../../components/BottomToast/BottomToast';
import { Tabs } from '../../../components/Tabs/Tabs';
import Chip from '../../../components/Chip/Chip';
import SearchChips from '../../../components/SearchChips/SearchChips';

import * as apiQueries from '../../../api/useApiQueries';
import type {
  CreateSelectionRequest,
  FulfillmentStatus,
  Selection,
  SelectionItemType,
  WeeklyGuestSelectionItem,
} from '../../../api/Services/MealSelectionServices';
import type { WeekMenuSchedule } from '../../../api/Services/WeekMenuScheduleServices';
import {
  formatWeekDateRange,
  getDateFromISOWeek,
  getISOWeekAndYear,
} from '../../../utils/dateHelpers';
import { DAY_ORDER, formatDay } from '../../../utils/exportMealReportPdf';
import ActionMenu from '../../../components/ActionMenu/ActionMenu';

export const WEEKDAYS = DAY_ORDER.slice(0, 5);

export type GroupByMode = 'day' | 'user';
export type BatchActionType =
  | 'HOLIDAY'
  | 'UNAVAILABLE'
  | 'DELETE'
  | 'FULFILLED'
  | 'NOT_FULFILLED'
  | 'PENDING'
  | null;

export interface NormalizedSelectionRow {
  id: number;
  createdFor: number | null;
  userName: string;
  userEmail: string;
  isGuest: boolean;
  portionCount: number;
  day: string;
  menuDayId: number;
  weekMenuScheduleId: number;
  dayMealId: number | null;
  mealName: string;
  selectionType: SelectionItemType;
  selectionStatus: string;
  fulfillmentStatus?: FulfillmentStatus;
}

function normalizeSelections(rawSelections: Selection[] | undefined): NormalizedSelectionRow[] {
  if (!Array.isArray(rawSelections)) return [];

  return rawSelections.map((sel) => {
    const isGuest = Boolean(!sel.createdFor && !sel.createdForUser);
    const portionCount = (sel as unknown as { guestCount?: number }).guestCount ?? 1;
    const userName = isGuest
      ? `Guest (${portionCount})`
      : sel.createdForUser?.name || `User #${sel.createdFor ?? sel.id}`;
    const userEmail = sel.createdForUser?.email || '';
    const day = (sel.menuDay?.day || 'MONDAY').toUpperCase();
    const menuDayId = sel.menuDayId ?? sel.menuDay?.id ?? 0;
    const dayMealId = sel.dayMealId ?? sel.dayMeal?.id ?? null;
    const rawType: SelectionItemType =
      sel.selectionType || (dayMealId || sel.dayMeal ? 'MEAL' : 'UNAVAILABLE');

    let mealName = 'No Meal';
    if (rawType === 'HOLIDAY') {
      mealName = 'Holiday (No Meal)';
    } else if (rawType === 'UNAVAILABLE' || rawType === 'NO_MEAL') {
      mealName = 'Unavailable (No Meal)';
    } else {
      mealName = sel.dayMeal?.meal?.name || 'Selected Meal';
    }

    return {
      id: sel.id ?? sel.selectionId ?? 0,
      createdFor: sel.createdFor ?? sel.createdForUser?.id ?? null,
      userName,
      userEmail,
      isGuest,
      portionCount,
      day,
      menuDayId,
      weekMenuScheduleId: sel.weekMenuScheduleId,
      dayMealId: rawType === 'MEAL' ? dayMealId : null,
      mealName,
      selectionType: rawType,
      selectionStatus: sel.selectionStatus || 'PENDING',
      fulfillmentStatus: sel.fulfillmentStatus || 'PENDING',
    };
  });
}

export interface ManageSelectionsContentProps {
  selectedWeek: number;
  selectedYear: number;
  schedule?: WeekMenuSchedule;
  targetDateString?: string;
  guestSelections?: WeeklyGuestSelectionItem[];
  onShowToast?: (type: ToastType, message: string) => void;
}

export function ManageSelectionsContent({
  selectedWeek,
  selectedYear,
  schedule: propSchedule,
  targetDateString: propTargetDateString,
  guestSelections,
  onShowToast,
}: ManageSelectionsContentProps) {

  const [groupBy, setGroupBy] = useState<GroupByMode>('day');
  const [isFiltersExpanded, setIsFiltersExpanded] = useState<boolean>(false);
  const [selectedDayFilter, setSelectedDayFilter] = useState<string>('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'ALL' | SelectionItemType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [pendingBatchAction, setPendingBatchAction] = useState<BatchActionType>(null);
  const [singleDeleteTarget, setSingleDeleteTarget] = useState<NormalizedSelectionRow | null>(null);
  const [singleDeletePortions, setSingleDeletePortions] = useState<number>(1);

  const fallbackTargetDateString = useMemo(
    () => getDateFromISOWeek(selectedWeek, selectedYear).toISOString(),
    [selectedWeek, selectedYear],
  );
  void (propTargetDateString ?? fallbackTargetDateString);

  const weekScheduleQuery =
    typeof apiQueries.useWeekScheduleQuery === 'function'
      ? apiQueries.useWeekScheduleQuery(selectedWeek, selectedYear, {
          enabled: !propSchedule,
        })
      : undefined;
  const currentSchedule = propSchedule ?? weekScheduleQuery?.data;

  const selectionsQuery =
    typeof apiQueries.useSelectionsQuery === 'function'
      ? apiQueries.useSelectionsQuery(
          currentSchedule?.id ? { weekMenuScheduleId: currentSchedule.id } : undefined,
        )
      : undefined;

  const adminOverrideMutation =
    typeof apiQueries.useAdminOverrideSelectionsMutation === 'function'
      ? apiQueries.useAdminOverrideSelectionsMutation()
      : undefined;
  const deleteGuestSelectionMutation =
    typeof apiQueries.useDeleteGuestSelectionMutation === 'function'
      ? apiQueries.useDeleteGuestSelectionMutation()
      : undefined;
  const bulkDeleteGuestSelectionsMutation =
    typeof apiQueries.useBulkDeleteGuestSelectionsMutation === 'function'
      ? apiQueries.useBulkDeleteGuestSelectionsMutation()
      : undefined;
  const adminBatchUpdateMutation =
    typeof apiQueries.useAdminBatchUpdateSelectionsMutation === 'function'
      ? apiQueries.useAdminBatchUpdateSelectionsMutation()
      : undefined;

  const rawSelections = useMemo(() => {
    const list = selectionsQuery?.data ?? [];
    const scheduleFiltered = currentSchedule?.id
      ? list.filter((s) => s.weekMenuScheduleId === currentSchedule.id)
      : list;

    if (guestSelections && guestSelections.length > 0) {
      const existingIds = new Set(scheduleFiltered.map((s) => s.id));
      const extraGuests = (guestSelections as unknown as Selection[]).filter(
        (g) => !existingIds.has(g.id),
      );
      return [...scheduleFiltered, ...extraGuests];
    }
    return scheduleFiltered;
  }, [selectionsQuery?.data, currentSchedule?.id, guestSelections]);

  const allSelections = useMemo(
    () => normalizeSelections(rawSelections),
    [rawSelections],
  );

  const filteredSelections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSelections.filter((item) => {
      if (selectedDayFilter !== 'ALL' && item.day !== selectedDayFilter) {
        return false;
      }
      if (selectedTypeFilter !== 'ALL' && item.selectionType !== selectedTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.userName.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        item.mealName.toLowerCase().includes(q) ||
        item.day.toLowerCase().includes(q) ||
        item.selectionType.toLowerCase().includes(q)
      );
    });
  }, [allSelections, searchQuery, selectedDayFilter, selectedTypeFilter]);

  const groupedByDay = useMemo(() => {
    const map: Record<string, NormalizedSelectionRow[]> = {};
    for (const day of WEEKDAYS) {
      map[day] = [];
    }
    for (const item of filteredSelections) {
      if (!map[item.day]) {
        map[item.day] = [];
      }
      map[item.day].push(item);
    }
    return Object.entries(map).filter(([, list]) => list.length > 0);
  }, [filteredSelections]);

  const groupedByUser = useMemo(() => {
    const map = new Map<string, { label: string; email: string; items: NormalizedSelectionRow[] }>();
    for (const item of filteredSelections) {
      const key = item.isGuest ? `guest-${item.id}` : `user-${item.createdFor ?? item.userName}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(key, {
          label: item.userName,
          email: item.userEmail,
          items: [item],
        });
      }
    }
    return Array.from(map.entries()).map(([key, group]) => ({
      key,
      ...group,
      items: [...group.items].sort(
        (a, b) => DAY_ORDER.indexOf(a.day) - DAY_ORDER.indexOf(b.day),
      ),
    }));
  }, [filteredSelections]);

  const handleToggleSelectOne = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleToggleSelectGroup = (groupItems: NormalizedSelectionRow[]) => {
    const groupIds = groupItems.map((i) => i.id);
    const allGroupSelected = groupIds.every((id) => selectedIds.includes(id));
    if (allGroupSelected) {
      const groupSet = new Set(groupIds);
      setSelectedIds((prev) => prev.filter((id) => !groupSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...groupIds])));
    }
  };

  const selectedItems = useMemo(() => {
    const idSet = new Set(selectedIds);
    return allSelections.filter((item) => idSet.has(item.id));
  }, [allSelections, selectedIds]);

  const isMutating = Boolean(
    adminOverrideMutation?.isPending ||
      adminBatchUpdateMutation?.isPending ||
      deleteGuestSelectionMutation?.isPending ||
      bulkDeleteGuestSelectionsMutation?.isPending,
  );

  const handleExecuteBatchAction = async () => {
    if (!pendingBatchAction || selectedItems.length === 0) return;

    try {
      if (
        pendingBatchAction === 'FULFILLED' ||
        pendingBatchAction === 'NOT_FULFILLED' ||
        pendingBatchAction === 'PENDING'
      ) {
        const selectionIds = selectedItems.map((i) => i.id);
        await adminBatchUpdateMutation?.mutateAsync({
          selectionIds,
          fulfillmentStatus: pendingBatchAction,
        });
        const statusLabel =
          pendingBatchAction === 'FULFILLED'
            ? 'Fulfilled'
            : pendingBatchAction === 'NOT_FULFILLED'
              ? 'Not Fulfilled'
              : 'Pending';
        onShowToast?.(
          'success',
          `Marked ${selectionIds.length} selection${selectionIds.length === 1 ? '' : 's'} as ${statusLabel}.`,
        );
      } else if (pendingBatchAction === 'DELETE') {
        const guestItems = selectedItems.filter((i) => i.isGuest);
        const userItems = selectedItems.filter((i) => !i.isGuest);

        if (guestItems.length > 0) {
          const guestIds = guestItems.map((i) => i.id);
          await bulkDeleteGuestSelectionsMutation?.mutateAsync(guestIds);
        }

        if (userItems.length > 0) {
          const userPayload: CreateSelectionRequest[] = userItems.map((item) => ({
            id: item.id,
            dayMealId: null,
            selectionType: 'UNAVAILABLE',
            createdFor: item.createdFor,
            guestCount: 1,
            weekMenuScheduleId: item.weekMenuScheduleId,
            menuDayId: item.menuDayId,
          }));
          await adminOverrideMutation?.mutateAsync(userPayload);
        }

        onShowToast?.(
          'success',
          `Removed ${selectedItems.length} selection${selectedItems.length === 1 ? '' : 's'}.`,
        );
      } else {
        const targetType: SelectionItemType = pendingBatchAction;
        const payload: CreateSelectionRequest[] = selectedItems.map((item) => ({
          id: item.id,
          dayMealId: null,
          selectionType: targetType,
          createdFor: item.createdFor,
          guestCount: item.portionCount,
          weekMenuScheduleId: item.weekMenuScheduleId,
          menuDayId: item.menuDayId,
        }));
        await adminOverrideMutation?.mutateAsync(payload);
        onShowToast?.(
          'success',
          `Updated ${payload.length} selection${payload.length === 1 ? '' : 's'} to ${
            targetType === 'HOLIDAY' ? 'Holiday (meal nullified)' : 'Unavailable (meal nullified)'
          }.`,
        );
      }

      setSelectedIds([]);
      setPendingBatchAction(null);
      void selectionsQuery?.refetch();
    } catch {
      onShowToast?.('error', 'Failed to apply batch changes. Please try again.');
    }
  };

  const handleConfirmSingleDelete = async () => {
    if (!singleDeleteTarget) return;
    try {
      if (singleDeleteTarget.isGuest) {
        await deleteGuestSelectionMutation?.mutateAsync({
          id: singleDeleteTarget.id,
          count: singleDeletePortions,
        });
      } else {
        await adminOverrideMutation?.mutateAsync([
          {
            id: singleDeleteTarget.id,
            dayMealId: null,
            selectionType: 'UNAVAILABLE',
            createdFor: singleDeleteTarget.createdFor,
            guestCount: 1,
            weekMenuScheduleId: singleDeleteTarget.weekMenuScheduleId,
            menuDayId: singleDeleteTarget.menuDayId,
          },
        ]);
      }
      setSelectedIds((prev) => prev.filter((id) => id !== singleDeleteTarget.id));
      setSingleDeleteTarget(null);
      onShowToast?.('success', 'Selection removed successfully.');
      void selectionsQuery?.refetch();
    } catch {
      onShowToast?.('error', 'Failed to delete selection. Please try again.');
    }
  };

  const renderFulfillmentBadge = (status?: FulfillmentStatus) => {
    if (status === 'FULFILLED') {
      return <Badge variant="success" size="xs" label="Fulfilled" />;
    }
    if (status === 'NOT_FULFILLED') {
      return <Badge variant="danger" size="xs" label="Not Fulfilled" />;
    }
    return null;
  };

  return (
    <div className="flex flex-col gap-3 font-sans text-text-primary">
      {/* Top Controls: Group By, Filters, Search */}
      <div className="shrink-0 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Group By Tabs */}
          <div className="w-full">
            <Tabs
              value={groupBy}
              onChange={(val) => setGroupBy(val as GroupByMode)}
              className="w-auto rounded-xl"
            >
              <Tabs.Options className="gap-1">
                <Tabs.Option
                  value="day"
                  icon={<Calendar size={13} />}
                  data-testid="group-by-day-btn"
                  className="py-1 px-3 text-xs"
                >
                  Group by Day
                </Tabs.Option>
                <Tabs.Option
                  value="user"
                  icon={<Users size={13} />}
                  data-testid="group-by-user-btn"
                  className="py-1 px-3 text-xs"
                >
                  Group by User
                </Tabs.Option>
              </Tabs.Options>
            </Tabs>
          </div>
        </div>

        {/* Search Bar & Filters Toggle */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <SearchBar
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onClear={() => setSearchQuery('')}
              placeholder="Search by user, meal, or day..."
            />
          </div>
          <Button
            variant={isFiltersExpanded ? 'primary' : 'outline'}
            size="sm"
            icon={<Filter size={13} />}
            label={
              <span className="inline-flex items-center gap-1.5">
                <span>Filters</span>
                <ChevronDown
                  size={13}
                  className={`transition-transform duration-200 ${isFiltersExpanded ? 'rotate-180' : ''}`}
                />
              </span>
            }
            onClick={() => setIsFiltersExpanded((prev) => !prev)}
          />
        </div>

        {/* Filters div enclosing SearchChips */}
        <div
          data-testid="filters"
          className={`filters flex flex-col gap-2 ${isFiltersExpanded ? 'flex' : 'hidden'}`}
        >
          {/* Day Filter Chips */}
          <SearchChips>
            {['ALL', ...WEEKDAYS].map((dayKey) => (
              <Chip
                key={dayKey}
                label={dayKey === 'ALL' ? 'All Days' : formatDay(dayKey)}
                size="sm"
                variant="filter"
                selected={selectedDayFilter === dayKey}
                onClick={() => setSelectedDayFilter(dayKey)}
              />
            ))}
          </SearchChips>

          {/* Selection Type Filter Chips */}
          <SearchChips>
            {[
              { key: 'ALL', label: 'All Types' },
              { key: 'MEAL', label: 'Meals' },
              { key: 'UNAVAILABLE', label: 'Unavailable' },
              { key: 'HOLIDAY', label: 'Holiday' },
            ].map((typeItem) => (
              <Chip
                key={typeItem.key}
                label={typeItem.label}
                size="sm"
                variant="filter"
                selected={selectedTypeFilter === typeItem.key}
                onClick={() =>
                  setSelectedTypeFilter(typeItem.key as 'ALL' | SelectionItemType)
                }
              />
            ))}
          </SearchChips>
        </div>
      </div>

      {/* Selections List (Grouped by Day or Grouped by User) */}
      <div className="space-y-3">
        {(selectionsQuery?.isLoading || (!propSchedule && weekScheduleQuery?.isLoading)) ? (
          <div className="flex flex-col items-center justify-center py-12 text-text-secondary">
            <LoadingSpinner />
            <p className="mt-3 text-xs sm:text-sm">Loading week selections...</p>
          </div>
        ) : filteredSelections.length === 0 ? (
          <div className="py-8">
            <EmptyState
              icon={<Layers size={26} className="text-text-muted" />}
              title="No selections found"
              description={
                searchQuery
                  ? `No selections match "${searchQuery}".`
                  : `There are no meal selections recorded for Week ${selectedWeek}, ${selectedYear}.`
              }
            />
          </div>
        ) : groupBy === 'day' ? (
          groupedByDay.map(([dayKey, dayItems]) => {
            const allDaySelected =
              dayItems.length > 0 && dayItems.every((i) => selectedIds.includes(i.id));
            return (
              <div
                key={dayKey}
                data-testid={`day-group-${dayKey}`}
                className="rounded-2xl border border-border bg-surface overflow-hidden shadow-2xs"
              >
                <div className="flex items-center justify-between bg-surface-muted px-4 py-2.5 border-b border-border">
                  <div className="flex items-center gap-2.5">
                    <Checkbox
                      checked={allDaySelected}
                      onChange={() => handleToggleSelectGroup(dayItems)}
                    />
                    <span className="text-xs sm:text-sm font-bold text-text-primary uppercase tracking-wider">
                      {formatDay(dayKey)}
                    </span>
                  </div>
                  <Badge
                    variant="secondary"
                    size="xs"
                    label={`${dayItems.length} selection${dayItems.length === 1 ? '' : 's'}`}
                  />
                </div>

                <div className="divide-y divide-border">
                  {dayItems.map((item) => {
                    const isChecked = selectedIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        data-testid={`selection-row-${item.id}`}
                        className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                          isChecked ? 'bg-primary-light/30' : 'hover:bg-surface-muted/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Checkbox
                            checked={isChecked}
                            onChange={() => handleToggleSelectOne(item.id)}
                          />
                          <div className="min-w-0 flex-1 text-left">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs sm:text-sm font-bold text-text-primary truncate">
                                {item.userName}
                              </span>
                              {renderFulfillmentBadge(item.fulfillmentStatus)}
                            </div>
                            <p className="text-xs text-text-secondary truncate flex items-center gap-1 mt-0.5">
                              <Utensils size={11} className="shrink-0 text-text-muted" />
                              <span>{item.mealName}</span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-label={`Delete selection ${item.id}`}
                          onClick={() => {
                            setSingleDeleteTarget(item);
                            setSingleDeletePortions(item.portionCount);
                          }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-danger hover:scale-110 cursor-pointer"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        ) : (
          groupedByUser.map((userGroup) => {
            const allUserSelected =
              userGroup.items.length > 0 &&
              userGroup.items.every((i) => selectedIds.includes(i.id));
            return (
              <div
                key={userGroup.key}
                data-testid={`user-group-${userGroup.key}`}
                className="rounded-2xl border border-border bg-surface overflow-hidden shadow-2xs"
              >
                <div className="flex items-center justify-between bg-surface-muted px-4 py-2.5 border-b border-border">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Checkbox
                      checked={allUserSelected}
                      onChange={() => handleToggleSelectGroup(userGroup.items)}
                    />
                    <div className="min-w-0 text-left">
                      <span className="text-xs sm:text-sm font-bold text-text-primary truncate block">
                        {userGroup.label}
                      </span>
                      {userGroup.email && (
                        <span className="text-[11px] text-text-secondary truncate block">
                          {userGroup.email}
                        </span>
                      )}
                    </div>
                  </div>
                  <Badge
                    variant="secondary"
                    size="xs"
                    label={`${userGroup.items.length} day${userGroup.items.length === 1 ? '' : 's'}`}
                  />
                </div>

                <div className="divide-y divide-border">
                  {userGroup.items.map((item) => {
                    const isChecked = selectedIds.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        data-testid={`selection-row-${item.id}`}
                        className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                          isChecked ? 'bg-primary-light/30' : 'hover:bg-surface-muted/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <Checkbox
                            checked={isChecked}
                            onChange={() => handleToggleSelectOne(item.id)}
                          />
                          <span className="w-12 text-xs font-bold uppercase text-text-secondary shrink-0 text-left">
                            {item.day.slice(0, 3)}
                          </span>
                          <div className="min-w-0 flex-1 text-left flex items-center gap-2 flex-wrap">
                            <span className="text-xs sm:text-sm font-semibold text-text-primary truncate">
                              {item.mealName}
                            </span>
                            {renderFulfillmentBadge(item.fulfillmentStatus)}
                          </div>
                        </div>

                        <button
                          type="button"
                          aria-label={`Delete selection ${item.id}`}
                          onClick={() => {
                            setSingleDeleteTarget(item);
                            setSingleDeletePortions(item.portionCount);
                          }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-danger/20 bg-danger-light text-danger hover:bg-danger hover:text-white transition-colors cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Floating Bottom Batch Bar & Confirmation Banners */}
      {(selectedIds.length > 0 || pendingBatchAction || singleDeleteTarget) && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex w-[calc(100%-2rem)] max-w-2xl flex-col gap-2.5">
          {/* Inline Confirmation Banner for Batch Modify / Delete */}
          {pendingBatchAction && (
            <div
              data-testid="batch-action-confirm-box"
              className="rounded-2xl border border-warning/40 bg-surface/95 shadow-xl backdrop-blur-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 text-left">
                <AlertTriangle size={18} className="text-warning shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs sm:text-sm font-bold text-text-primary">
                    {pendingBatchAction === 'DELETE'
                      ? `Delete ${selectedIds.length} selection${selectedIds.length === 1 ? '' : 's'}?`
                      : pendingBatchAction === 'HOLIDAY'
                        ? `Change ${selectedIds.length} selection${selectedIds.length === 1 ? '' : 's'} to Holiday?`
                        : pendingBatchAction === 'UNAVAILABLE'
                          ? `Change ${selectedIds.length} selection${selectedIds.length === 1 ? '' : 's'} to Unavailable?`
                          : `Mark ${selectedIds.length} selection${selectedIds.length === 1 ? '' : 's'} as ${
                              pendingBatchAction === 'FULFILLED' ? 'Fulfilled' : 'Not Fulfilled'
                            }?`}
                  </h4>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {pendingBatchAction === 'DELETE'
                      ? 'This will permanently remove the selected meal records for this week.'
                      : pendingBatchAction === 'HOLIDAY' || pendingBatchAction === 'UNAVAILABLE'
                        ? 'This will nullify the selected meals (dayMealId = null) and mark them accordingly.'
                        : `This will update the fulfillment status of the selected meal records to ${
                            pendingBatchAction === 'FULFILLED' ? 'Fulfilled' : 'Not Fulfilled'
                          }.`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  label="Cancel"
                  disabled={isMutating}
                  onClick={() => setPendingBatchAction(null)}
                />
                <Button
                  type="button"
                  variant={pendingBatchAction === 'DELETE' ? 'danger' : 'primary'}
                  size="sm"
                  pending={isMutating}
                  disabled={isMutating}
                  label={
                    pendingBatchAction === 'DELETE'
                      ? 'Confirm Delete'
                      : pendingBatchAction === 'HOLIDAY'
                        ? 'Confirm Holiday'
                        : pendingBatchAction === 'UNAVAILABLE'
                          ? 'Confirm Unavailable'
                          : pendingBatchAction === 'FULFILLED'
                            ? 'Confirm Fulfilled'
                            : 'Confirm Not Fulfilled'
                  }
                  onClick={() => void handleExecuteBatchAction()}
                />
              </div>
            </div>
          )}

          {/* Single Item Delete / Portion Count Prompt */}
          {singleDeleteTarget && (
            <div
              data-testid="single-delete-confirm-box"
              className="rounded-2xl border border-danger/30 bg-surface/95 shadow-xl backdrop-blur-md p-4 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="text-left">
                  <h4 className="text-xs sm:text-sm font-bold text-text-primary">
                    Delete selection for {singleDeleteTarget.userName} ({formatDay(singleDeleteTarget.day)})?
                  </h4>
                  <p className="text-xs text-text-secondary">
                    Dish: {singleDeleteTarget.mealName}
                  </p>
                </div>

                {singleDeleteTarget.portionCount > 1 && (
                  <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-2.5 py-1.5 text-xs">
                    <span className="text-text-secondary font-medium">Portions:</span>
                    <button
                      type="button"
                      aria-label="Decrease delete portions"
                      disabled={singleDeletePortions <= 1}
                      onClick={() => setSingleDeletePortions((p) => Math.max(1, p - 1))}
                      className="flex h-6 w-6 items-center justify-center rounded border border-border"
                    >
                      <Minus size={12} />
                    </button>
                    <span className="font-bold text-text-primary w-5 text-center">
                      {singleDeletePortions}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase delete portions"
                      disabled={singleDeletePortions >= singleDeleteTarget.portionCount}
                      onClick={() =>
                        setSingleDeletePortions((p) =>
                          Math.min(singleDeleteTarget.portionCount, p + 1),
                        )
                      }
                      className="flex h-6 w-6 items-center justify-center rounded border border-border"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  label="Cancel"
                  disabled={isMutating}
                  onClick={() => setSingleDeleteTarget(null)}
                />
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  pending={isMutating}
                  disabled={isMutating}
                  label="Confirm Delete"
                  onClick={() => void handleConfirmSingleDelete()}
                />
              </div>
            </div>
          )}

          {/* Batch Action Floating Toolbar */}
          {selectedIds.length > 0 && (
            <div
              data-testid="manage-selections-batch-bar"
              className="w-full rounded-2xl border border-primary/20 bg-surface/95 text-text-primary p-3.5 sm:p-4 shadow-xl backdrop-blur-md flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-3 duration-200"
            >
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-text-primary">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white text-xs">
                  {selectedIds.length}
                </span>
                <span>
                  selection{selectedIds.length === 1 ? '' : 's'} selected
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="ml-1 text-xs font-medium text-text-secondary underline hover:text-text-primary cursor-pointer"
                >
                  Clear
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <ActionMenu>
                  <ActionMenu.Item
                    label="Mark Fulfilled"
                    icon={<CheckCircle2 size={13} />}
                    onClick={() => setPendingBatchAction('FULFILLED')}
                    disabled={isMutating}
                  />
                  <ActionMenu.Item
                    label="Mark Unfulfilled"
                    icon={<XCircle size={13} />}
                    onClick={() => setPendingBatchAction('NOT_FULFILLED')}
                    disabled={isMutating}
                  />
                  <ActionMenu.Item
                    label="Mark As Holiday"
                    icon={<Palmtree size={13} />}
                    onClick={() => setPendingBatchAction('HOLIDAY')}
                    disabled={isMutating}
                  />
                  <ActionMenu.Item
                    label="Mark Unavailable"
                    icon={<Ban size={13} />}
                    onClick={() => setPendingBatchAction('UNAVAILABLE')}
                    disabled={isMutating}
                  />
                </ActionMenu>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  icon={<Trash2 size={13} />}
                  aria-label={`Delete (${selectedIds.length})`}
                  disabled={isMutating}
                  onClick={() => setPendingBatchAction('DELETE')}
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function ManageSelectionsPage() {
  const [searchParams] = useSearchParams();
  const currentWeekInfo = useMemo(() => getISOWeekAndYear(), []);

  const initialWeek = Number(searchParams.get('week')) || currentWeekInfo.week;
  const initialYear = Number(searchParams.get('year')) || currentWeekInfo.year;

  const [selectedWeek, setSelectedWeek] = useState<number>(initialWeek);
  const [selectedYear, setSelectedYear] = useState<number>(initialYear);
  const [toastState, setToastState] = useState<{
    isOpen: boolean;
    type: ToastType;
    message: string;
  }>({
    isOpen: false,
    type: 'success',
    message: '',
  });

  const handlePrevWeek = () => {
    if (selectedWeek === 1) {
      setSelectedWeek(52);
      setSelectedYear((prev) => prev - 1);
    } else {
      setSelectedWeek((prev) => prev - 1);
    }
  };

  const handleNextWeek = () => {
    if (selectedWeek === 52) {
      setSelectedWeek(1);
      setSelectedYear((prev) => prev + 1);
    } else {
      setSelectedWeek((prev) => prev + 1);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-28 text-text-primary font-sans">
      <NavBar title="Manage Selections" backUrl="/admin/selection-status" />

      <div className="px-4 sm:px-6 pt-4 flex flex-col gap-5">
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-2xs flex flex-col items-center gap-3">
          <NavigationArrows
            ariaSectionName="week"
            prevDisabled={false}
            nextDisabled={false}
            onNextClick={handleNextWeek}
            onPrevClick={handlePrevWeek}
            centerContent={
              <div className="flex flex-col items-center px-8">
                <h2 className="text-2xl font-bold text-text-primary text-center">
                  Week {selectedWeek}
                </h2>
                <span className="text-xs text-text-secondary font-medium">
                  {formatWeekDateRange(selectedWeek, selectedYear)}
                </span>
              </div>
            }
          />
        </div>

        <ManageSelectionsContent
          selectedWeek={selectedWeek}
          selectedYear={selectedYear}
          onShowToast={(type, message) => setToastState({ isOpen: true, type, message })}
        />
      </div>

      <BottomToast
        isOpen={toastState.isOpen}
        onClose={() => setToastState((prev) => ({ ...prev, isOpen: false }))}
        type={toastState.type}
        message={toastState.message}
      />
    </main>
  );
}

export default ManageSelectionsPage;
