import {
  budgetService,
  expenditureService,
  type CreateBudgetDto,
  type UpdateBudgetDto,
  type CreateExpenditureDto,
  type UpdateExpenditureDto,
} from './Services/BudgetServices';
import {
  analyticsService,
} from './Services/AnalyticsServices';
import type { FoodArrivalPayload } from './Services/MealSelectionServices';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  authService,
  type GeneratePasswordTokenRequest,
  type LoginRequest,
  type OnboardingRequest,
  type RegisterRequest,
  type ResetPasswordRequest,
  type VerifyOTPRequest,
} from './Services/AuthServices';
import {
  foodLibraryService,
  type CreateFoodItemRequest,
  type FoodGroup,
} from './Services/FoodLibraryServices';
import {
  mealService,
  type CreateMealRequest,
  type UpdateMealRequest,
} from './Services/MealServices';
import {
  mealSelectionService,
  type AdminBatchUpdateSelectionsPayload,
  type ActivateWeeklySelectionsPayload,
  type CreateSelectionRequest,
  type MealSelectionFilter,
  type ReplaceWeeklyMealsBatchRequest,
  type ReplaceWeeklyMealRequest,
  type UserWeeklyHistoryItem,
  type WeeklyHistoryFilterParams,
} from './Services/MealSelectionServices';
import {
  notificationService,
  type CustomNotifyPayload,
} from './Services/NotificationServices';
import {
  menuService,
  type AssignMealsRequest,
  type CreateMenuRequest,
  type UpdateMenuRequest,
} from './Services/MenuServices';
import {
  presetService,
  type CreatePresetRequest,
  type UpdatePresetRequest,
} from './Services/PresetServices';
import {
  roleService,
} from './Services/RoleServices';
import {
  userService,
  type ChangePasswordRequest,
  type CreateUserLeaveRequest,
  type PatchUserPreferencesRequest,
  type UpdateUserPreferencesRequest,
  type UpdateUserRequest,
  type UserLeave,
} from './Services/UserServices';
import {
  weekMenuScheduleService,
  type CreateWeekMenuScheduleRequest,
  type UpdateWeekMenuScheduleRequest,
} from './Services/WeekMenuScheduleServices';
import {
  holidayService,
  type CreateHolidayRequest,
  type UpdateHolidayRequest,
  type HolidayOverrideRequest,
} from './Services/HolidayServices';
import { queryKeys } from './queryKeys';

export const useMealsQuery = () =>
  useQuery({ queryKey: queryKeys.meals, queryFn: mealService.getAll });

export const useFoodLibraryQuery = () =>
  useQuery({ queryKey: queryKeys.foodLibrary, queryFn: foodLibraryService.getAll });

export const useFoodLibraryByGroupQuery = (foodGroup: FoodGroup) =>
  useQuery({
    queryKey: [...queryKeys.foodLibrary, foodGroup],
    queryFn: () => foodLibraryService.getByFoodGroup(foodGroup),
  });

export const useMenusQuery = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.menus,
    queryFn: menuService.getAll,
    enabled: options?.enabled ?? true,
  });

export const useMenuQuery = (menuId: number) =>
  useQuery({
    queryKey: queryKeys.menu(menuId),
    queryFn: () => menuService.getById(menuId),
    enabled: Number.isInteger(menuId) && menuId > 0,
  });

export const useMenuDaysQuery = (menuId: number, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.menuDays(menuId),
    queryFn: () => menuService.getDays(menuId),
    enabled: Number.isInteger(menuId) && menuId > 0 && (options?.enabled ?? true),
  });

export const useMenuMealsQuery = (
  menuId: number,
  userId?: number,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.menuMeals(menuId, userId),
    queryFn: () => menuService.getMeals(menuId, userId),
    enabled: Number.isInteger(menuId) && menuId > 0 && (options?.enabled ?? true),
  });

export const useMealDetailsQuery = (foodCode: string | null | undefined) =>
  useQuery({
    queryKey: queryKeys.mealDetails(foodCode ?? ''),
    queryFn: () => mealService.getDetails(foodCode!),
    enabled: Boolean(foodCode),
  });
export const useWeekSchedulesQuery = () =>
  useQuery({ queryKey: queryKeys.weekSchedules, queryFn: weekMenuScheduleService.getAll });

export const useWeekScheduleQuery = (
  week: number,
  year: number,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.weekSchedule(week, year),
    queryFn: () => weekMenuScheduleService.getByWeekYear(week, year),
    enabled: (options?.enabled ?? true) && Number.isInteger(week) && Number.isInteger(year),
    retry: false,
  });

export const useUsersQuery = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.users,
    queryFn: userService.getAll,
    enabled: options?.enabled ?? true,
  });

export const useRolesQuery = () =>
  useQuery({ queryKey: queryKeys.roles, queryFn: roleService.getAll });

export const usePresetsQuery = () =>
  useQuery({ queryKey: queryKeys.presets, queryFn: presetService.getAll });

export const usePresetsByUserQuery = (userId: number | undefined) =>
  useQuery({
    queryKey: queryKeys.presetsByUser(userId ?? 0),
    queryFn: () => presetService.getByUser(userId!),
    enabled: Boolean(userId),
  });

export const usePresetWithDetailsQuery = (presetId: number | undefined) =>
  useQuery({
    queryKey: queryKeys.preset(presetId ?? 0),
    queryFn: () => presetService.getWithDetails(presetId!),
    enabled: Boolean(presetId),
  });

export const useWeeklySelectionsQuery = (userId: number | undefined, date: string) =>
  useQuery({
    queryKey: queryKeys.weeklySelections(userId ?? 0, date),
    queryFn: () => mealSelectionService.getWeeklyByUser(userId!, date),
    enabled: Boolean(userId),
  });

export const useSelectionsQuery = (
  filter?: MealSelectionFilter,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.selections(filter),
    queryFn: () => mealSelectionService.getAll(filter),
    enabled: options?.enabled ?? true,
  });

export const useWeeklyMealReportQuery = (date: string) =>
  useQuery({
    queryKey: queryKeys.weeklyMealReport(date),
    queryFn: () => mealSelectionService.getWeekly(date),
    enabled: Boolean(date),
    retry: false,
  });

export const useWeeklyNoSelectionsQuery = (date: string, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.weeklyNoSelections(date),
    queryFn: () => mealSelectionService.getWeeklyNoSelections(date),
    enabled: options?.enabled ?? Boolean(date),
  });

export const useWeeklyWithSelectionsQuery = (date: string, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.weeklyWithSelections(date),
    queryFn: () => mealSelectionService.getWeeklyWithSelections(date),
    enabled: options?.enabled ?? Boolean(date),
  });

export const useWeeklyGuestSelectionsQuery = (date: string, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.weeklyGuestSelections(date),
    queryFn: () => mealSelectionService.getWeeklyGuestSelections(date),
    enabled: options?.enabled ?? Boolean(date),
  });

export const useWeeklyHistoryQuery = (
  params?: WeeklyHistoryFilterParams,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.weeklyHistory(params),
    queryFn: () => mealSelectionService.getWeeklyHistory(params),
    enabled: options?.enabled ?? true,
  });

export const useUserWeeklyHistoryQuery = (
  userId?: number,
  params?: WeeklyHistoryFilterParams,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.userWeeklyHistory(userId, params),
    queryFn: () => mealSelectionService.getUserWeeklyHistory(userId, params),
    enabled: options?.enabled ?? true,
  });

/** Every week of the signed-in user's selections for one year (follows pagination). Feeds Wrapped. */
export const useYearMealHistoryQuery = (year: number, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.userWeeklyHistory(undefined, { year, scope: 'full-year' }),
    queryFn: async () => {
      const weeks: UserWeeklyHistoryItem[] = [];
      for (let page = 1; page <= 10; page += 1) {
        const response = await mealSelectionService.getUserWeeklyHistory(undefined, {
          year,
          page,
          limit: 60,
          order: 'asc',
        });
        weeks.push(...(response?.data ?? []));
        if (!response?.pagination?.hasNextPage) break;
      }
      return weeks;
    },
    enabled: options?.enabled ?? true,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

export const useCreateMealMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data, imageFile }: { data: CreateMealRequest; imageFile?: File | null }) =>
      mealService.create(data, imageFile),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
};

export const useUpdateMealMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
      imageFile,
    }: {
      id: number;
      data: UpdateMealRequest;
      imageFile?: File | null;
    }) => mealService.update(id, data, imageFile),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
};

export const useDeleteMealsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (mealIds: number[]) =>
      Promise.all(mealIds.map((mealId) => mealService.delete(mealId))),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
};

export const useCreateMenuMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMenuRequest) => menuService.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.menus }),
  });
};

export const useCreateMenuWithAssignmentsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      menu,
      mealIdsByDay,
    }: {
      menu: CreateMenuRequest;
      mealIdsByDay: Record<string, number[]>;
    }) => {
      const createdMenu = await menuService.create(menu);
      const menuDays = await queryClient.fetchQuery({
        queryKey: queryKeys.menuDays(createdMenu.id),
        queryFn: () => menuService.getDays(createdMenu.id),
      });
      const assignments = menuDays.map((day) => ({
        menuDayId: day.id,
        meals: mealIdsByDay[day.day] ?? [],
      }));
      await menuService.assignMeals(assignments);
      return createdMenu;
    },
    onSuccess: (createdMenu) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.menus });
      void queryClient.invalidateQueries({ queryKey: queryKeys.menuDays(createdMenu.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.menuMeals(createdMenu.id) });
    },
  });
};

export const useUpdateMenuMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateMenuRequest }) =>
      menuService.update(id, data),
    onSuccess: (_, { id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.menus });
      void queryClient.invalidateQueries({ queryKey: queryKeys.menu(id) });
    },
  });
};

export const useDeleteMenuMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (menuId: number) => menuService.delete(menuId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.menus }),
  });
};

export const useAssignMealsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ assignments }: { menuId: number; assignments: AssignMealsRequest[] }) =>
      menuService.assignMeals(assignments),
    onSuccess: (_, { menuId }) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.menuMeals(menuId) }),
  });
};

export const useToggleMenuMealStatusMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean; menuId: number }) =>
      menuService.toggleMealStatus(id, isActive),
    onSuccess: (_, { menuId }) =>
      queryClient.invalidateQueries({ queryKey: queryKeys.menuMeals(menuId) }),
  });
};

export const useCreateWeekScheduleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateWeekMenuScheduleRequest) => weekMenuScheduleService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.weekSchedules });
      queryClient.invalidateQueries({ queryKey: ['week-schedule'] });
    },
  });
};

export const useUpdateWeekScheduleMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateWeekMenuScheduleRequest }) =>
      weekMenuScheduleService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.weekSchedules });
      queryClient.invalidateQueries({ queryKey: ['week-schedule'] });
    },
  });
};

export const useCreateMealSelectionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSelectionRequest[]) => mealSelectionService.createBatch(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meal-selections'] }),
  });
};

export const useAdminOverrideSelectionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateSelectionRequest[]) => mealSelectionService.adminOverride(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meal-selections'] }),
  });
};

export const useReplaceWeeklyMealMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ReplaceWeeklyMealRequest) => mealSelectionService.replaceWeeklyMeal(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meal-selections'] }),
  });
};

export const useReplaceWeeklyMealsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ReplaceWeeklyMealsBatchRequest) =>
      mealSelectionService.replaceWeeklyMeals(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['meal-selections'] }),
  });
};

export const useSubmitWeeklySelectionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      weekNumber,
      year,
      status,
    }: {
      weekNumber: number;
      year: number;
      status?: 'PENDING' | 'SUBMITTED';
    }) => mealSelectionService.submitWeekly(weekNumber, year, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['meal-selections'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.weekSchedules });
    },
  });
};

export const useCreatePresetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePresetRequest) => presetService.create(data),
    onSuccess: (createdPreset) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.presets });
      if (createdPreset?.id) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.preset(createdPreset.id) });
      }
    },
  });
};

export const useUpdatePresetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdatePresetRequest }) =>
      presetService.update(id, data),
    onSuccess: (_, { id }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.presets });
      void queryClient.invalidateQueries({ queryKey: queryKeys.preset(id) });
    },
  });
};

export const useDeletePresetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => presetService.delete(id),
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.presets });
      queryClient.removeQueries({ queryKey: queryKeys.preset(id) });
    },
  });
};

export const useSetDefaultPresetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => presetService.setDefault(id),
    onSuccess: (_, id) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.presets });
      void queryClient.invalidateQueries({ queryKey: queryKeys.preset(id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.userPreferences() });
    },
  });
};

export const useLoginMutation = () =>
  useMutation({ mutationFn: (data: LoginRequest) => authService.login(data) });

export const useRegisterMutation = () =>
  useMutation({ mutationFn: (data: RegisterRequest) => authService.register(data) });

export const useOnboardingMutation = () =>
  useMutation({ mutationFn: (data: OnboardingRequest) => authService.onboarding(data) });

export const useGeneratePasswordTokenMutation = () =>
  useMutation({
    mutationFn: (data: GeneratePasswordTokenRequest) => authService.generatePasswordToken(data),
  });

export const useVerifyOtpMutation = () =>
  useMutation({ mutationFn: (data: VerifyOTPRequest) => authService.verifyOtp(data) });

export const useResetPasswordMutation = () =>
  useMutation({ mutationFn: (data: ResetPasswordRequest) => authService.resetPassword(data) });

export const useCreateFoodItemMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateFoodItemRequest) => foodLibraryService.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.foodLibrary }),
  });
};

export const useHolidaysQuery = (year?: number) =>
  useQuery({
    queryKey: queryKeys.holidays(year),
    queryFn: () => holidayService.getAll(year),
  });

export const useWeeklyHolidaysQuery = (
  week: number,
  year: number,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.weeklyHolidays(week, year),
    queryFn: () => holidayService.getWeeklyHolidays(week, year),
    enabled: week > 0 && year > 0 && (options?.enabled ?? true),
  });

export const useCreateHolidayMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateHolidayRequest) => holidayService.create(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    },
  });
};

export const useUpdateHolidayMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateHolidayRequest }) =>
      holidayService.update(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    },
  });
};

export const useDeleteHolidayMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => holidayService.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    },
  });
};

export const useHolidayOverridesQuery = (year?: number) =>
  useQuery({
    queryKey: ['holidays', 'overrides', year],
    queryFn: () => holidayService.getOverrides(year),
  });

export const useCreateHolidayOverrideMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: HolidayOverrideRequest) => holidayService.createOrUpdateOverride(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    },
  });
};

export const useDeleteHolidayOverrideMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => holidayService.deleteOverride(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['holidays'] });
    },
  });
};

export const useUserProfileQuery = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.userProfile(),
    queryFn: () => userService.getProfile(),
    enabled: options?.enabled ?? true,
  });

export const useUserLeavesQuery = (userId: number | undefined, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.userLeaves(userId ?? 0),
    queryFn: () => userService.getUserLeaves(userId!),
    enabled: (options?.enabled ?? true) && Boolean(userId),
  });

export const useUpdateUserProfileMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateUserRequest }) => userService.update(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.userProfile() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.users });
    },
  });
};

export const useUpdateUserMutation = useUpdateUserProfileMutation;

export const useCreateUserLeaveMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, data }: { userId: number; data: CreateUserLeaveRequest }) =>
      userService.createUserLeave(userId, data),
    onSuccess: (createdLeave, { userId }) => {
      queryClient.setQueryData<UserLeave[]>(queryKeys.userLeaves(userId), (prev) => {
        const existing = Array.isArray(prev) ? prev : [];
        return [createdLeave, ...existing];
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.userLeaves(userId) });
    },
  });
};

export const useUserPreferencesQuery = (options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.userPreferences(),
    queryFn: () => userService.getPreferences(),
    enabled: options?.enabled ?? true,
  });

export const useUpdateUserPreferencesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateUserPreferencesRequest) => userService.updatePreferences(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.userPreferences() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.userProfile() });
    },
  });
};

export const usePatchUserPreferencesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: PatchUserPreferencesRequest) => userService.patchPreferences(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.userPreferences() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.userProfile() });
    },
  });
};

export const useUpdateAnnouncementVersionMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (announcementVersion: number) =>
      userService.patchPreferences({ announcementVersion }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.userPreferences() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.userProfile() });
    },
  });
};

export const useChangePasswordMutation = () => {
  return useMutation({
    mutationFn: (data: ChangePasswordRequest) => userService.changePassword(data),
  });
};

export const useDeleteGuestSelectionMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, count }: { id: number; count?: number }) =>
      mealSelectionService.deleteGuestSelection(id, count),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['meal-selections'] });
    },
  });
};

export const useBulkDeleteGuestSelectionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => mealSelectionService.bulkDeleteGuestSelections(ids),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['meal-selections'] });
    },
  });
};

// --- Budgets ---
export const useBudgetsQuery = (params?: { date?: string; startDate?: string; endDate?: string }) =>
  useQuery({
    queryKey: queryKeys.budgets(params),
    queryFn: () => budgetService.getAll(params),
  });

export const useActiveBudgetQuery = (date?: string) =>
  useQuery({
    queryKey: queryKeys.activeBudget(date),
    queryFn: () => budgetService.getActive(date),
  });

export const useCreateBudgetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBudgetDto) => budgetService.create(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};

export const useUpdateBudgetMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateBudgetDto }) =>
      budgetService.update(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['budgets'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};

// --- Expenditures ---
export const useExpendituresQuery = (params?: { date?: string; startDate?: string; endDate?: string }) =>
  useQuery({
    queryKey: queryKeys.expenditures(params),
    queryFn: () => expenditureService.getAll(params),
  });

export const useActiveExpenditureQuery = (date?: string) =>
  useQuery({
    queryKey: queryKeys.activeExpenditure(date),
    queryFn: () => expenditureService.getActive(date),
  });

export const useCreateExpenditureMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateExpenditureDto) => expenditureService.create(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenditures'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};

export const useUpdateExpenditureMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateExpenditureDto }) =>
      expenditureService.update(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenditures'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};

// --- Analytics ---
export const useAnalyticsDashboardQuery = (params?: { date?: string; budgetId?: number }) =>
  useQuery({
    queryKey: queryKeys.analyticsDashboard(params),
    queryFn: () => analyticsService.getDashboard(params),
  });

// --- Food Arrival & Fulfillment ---
export const useFoodArrivalMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: FoodArrivalPayload) => mealSelectionService.notifyFoodArrival(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['meal-selections'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
};


// --- Auto Select ---
export const useAutoSelectMutation = () => {
  return useMutation({
    mutationFn: (menuId: number) => mealSelectionService.autoSelect(menuId),
  });
};

export const useAdminBatchUpdateSelectionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: AdminBatchUpdateSelectionsPayload) =>
      mealSelectionService.adminBatchUpdate(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['meal-selections'] });
      void queryClient.invalidateQueries({ queryKey: ['selections'] });
    },
  });
};

export const useActivateWeeklySelectionsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: ActivateWeeklySelectionsPayload) =>
      mealSelectionService.activateWeekly(data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['week-menu-schedule'] });
      void queryClient.invalidateQueries({ queryKey: ['weekMenuSchedule'] });
      void queryClient.invalidateQueries({ queryKey: ['meal-selections'] });
      void queryClient.invalidateQueries({ queryKey: ['selections'] });
      void queryClient.invalidateQueries({ queryKey: ['weekly-selections'] });
    },
  });
};

export const useCustomNotifyMutation = () => {
  return useMutation({
    mutationFn: (data: CustomNotifyPayload) => notificationService.customNotify(data),
  });
};

export const useNotifyUnselectedReminderMutation = () => {
  return useMutation({
    mutationFn: (data?: { weekMenuScheduleId?: number }) =>
      notificationService.notifyUnselectedReminder(data),
  });
};


// --- Taste Profiles & Recap (Wrapped) ---
import {
  tasteProfileService,
  type TasteProfileRecapParams,
} from './Services/TasteProfileServices';

export const useTasteProfileRecapQuery = (
  params?: TasteProfileRecapParams,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.tasteProfileRecap(params),
    queryFn: () => tasteProfileService.getRecap(params),
    enabled: options?.enabled ?? true,
  });

export const useTasteProfileByUserQuery = (
  userId: number | undefined,
  year?: number,
  options?: { enabled?: boolean },
) =>
  useQuery({
    queryKey: queryKeys.tasteProfileByUser(userId ?? 0, year),
    queryFn: () => tasteProfileService.getByUserId(userId!, year ? { year } : undefined),
    enabled: (options?.enabled ?? true) && Boolean(userId),
  });

export const useTasteProfilesQuery = (year?: number, options?: { enabled?: boolean }) =>
  useQuery({
    queryKey: queryKeys.tasteProfiles(year),
    queryFn: () => tasteProfileService.getAll(year ? { year } : undefined),
    enabled: options?.enabled ?? true,
  });

export const useRecomputeTasteProfileMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, year }: { userId: number; year?: number }) =>
      tasteProfileService.recomputeByUserId(userId, year ? { year } : undefined),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['taste-profiles'] });
    },
  });
};

export const useSyncAllTasteProfilesMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (params?: { year?: number }) => tasteProfileService.syncAll(params),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['taste-profiles'] });
    },
  });
};

export const useSyncUserTasteProfileMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, year }: { userId: number; year?: number }) =>
      tasteProfileService.syncByUser(userId, year ? { year } : undefined),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['taste-profiles'] });
    },
  });
};
