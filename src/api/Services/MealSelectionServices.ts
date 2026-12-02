import apiClient from '../axios';
import type { User } from './UserServices';

export type FulfillmentStatus = 'PENDING' | 'FULFILLED' | 'NOT_FULFILLED';

export type SelectionStatusType =
  | 'PENDING'
  | 'SUBMITTED'
  | 'CONFIRMED'
  | 'LOCKED'
  | 'CANCELLED';

export type SelectionItemType = 'MEAL' | 'NO_MEAL' | 'UNAVAILABLE' | 'HOLIDAY';
export type SelectionType = SelectionItemType;

export interface Selection {
  id: number;
  selectionId?: number;
  createdBy: number;
  createdFor: number;
  weekMenuScheduleId: number;
  menuDayId?: number;
  dayMealId?: number | null;
  selectionStatus: SelectionStatusType;
  selectionType?: SelectionItemType;
  fulfillmentStatus?: FulfillmentStatus;
  fulfilledAt?: string | null;
  fulfillmentNote?: string | null;
  createdByUser: {
    id: number;
    name: string;
    email: string;
  };
  createdForUser: {
    id: number;
    name: string;
    email: string;
  };
  menuDay: {
    id: number;
    day: string;
  };
  dayMeal: {
    id: number;
    meal: {
      id: number;
      name: string;
    };
  } | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSelectionRequest {
  id?: number;
  dayMealId?: number | null;
  selectionType?: SelectionItemType;
  createdFor: number | null;
  guestCount?: number;
  weekMenuScheduleId: number;
  menuDayId: number;
}

export interface SubmitSelectionsResponse {
  created?: number;
  updated?: number;
  count?: number;
  message?: string;
}

export interface ReplaceWeeklyMealRequest {
  weekNumber: number;
  year: number;
  unavailableDayMealId: number;
  replacementDayMealId: number;
}

export interface ReplaceWeeklyMealResponse {
  affectedSelections: number;
  affectedHeadcount: number;
}

export interface ReplaceWeeklyMealsBatchRequest {
  weekNumber: number;
  year: number;
  replacements: Array<{
    unavailableDayMealId: number;
    replacementDayMealId: number;
  }>;
}

export interface UpdateSelectionRequest {
  dayMealId?: number | null;
  selectionType?: SelectionItemType;
  createdBy?: number;
  createdFor?: number;
  weekMenuScheduleId?: number;
  menuDayId?: number;
}

export interface BatchUpdateItem {
  id: number;
  dayMealId?: number | null;
  selectionType?: SelectionItemType;
  createdFor?: number | null;
  weekMenuScheduleId?: number;
  menuDayId?: number;
  data?: UpdateSelectionRequest;
}

export interface MealSelectionFilter {
  createdBy?: number;
  createdFor?: number;
  week?: number;
  weekMenuScheduleId?: number;
  mealId?: number;
  day?: string;
  menuId?: number;
}

export interface WeeklyUserMealSelection {
  id: number;
  selectionId?: number;
  dayMealId?: number | null;
  menuDayId?: number;
  weekMenuScheduleId?: number;
  mealName: string;
  mealID: number | null;
  mealImagePath: string | null;
  foodCode: string;
  calories: number | null;
  selectionType?: SelectionItemType;
  selectionStatus?: SelectionStatusType;
  fulfillmentStatus?: FulfillmentStatus;
  fulfilledAt?: string | null;
  fulfillmentNote?: string | null;
}

export interface WeeklyUserSelections {
  createdById: number;
  createdBy: string;
  createdForId: number;
  createdFor: string;
  selectionStatus: SelectionStatusType;
  mealSelections: Partial<Record<string, WeeklyUserMealSelection>>;
}

export interface UserWithoutWeeklySelections {
  id: number;
  name: string;
  email: string;
}

export interface WeeklyReportUser {
  selectionId?: number;
  id: number | null;
  name: string;
  createdForName: string | null;
  createdByName: string | null;
  isGuest: boolean;
  quantity: number;
  guestCount?: number;
  fulfillmentStatus?: FulfillmentStatus;
  fulfilledAt?: string | null;
  fulfillmentNote?: string | null;
}

export interface WeeklyReportMeal {
  id: number;
  dayMealId?: number;
  mealId?: number;
  name: string;
  meal?: string;
  mealName?: string;
  mealDescription?: string | null;
  imagePath: string | null;
  calories: number | null;
  foodCode: string;
  count: number;
  quantity?: number;
  totalOrders?: number;
  fulfilledCount?: number;
  notFulfilledCount?: number;
  pendingFulfillmentCount?: number;
  users: WeeklyReportUser[];
}

export interface WeeklyReportHoliday {
  id?: number;
  title: string;
  description?: string | null;
  isCompany?: boolean;
  source?: string;
}

export interface WeeklyReportDay {
  total: number;
  isHoliday?: boolean;
  holidayTitle?: string | null;
  holiday?: WeeklyReportHoliday | null;
  response: WeeklyReportMeal[];
}

export type WeeklyMealReport = Record<string, WeeklyReportDay>;

export interface WeeklyHistoryFilterParams {
  page?: number;
  limit?: number;
  startWeek?: number;
  fromWeek?: number;
  startYear?: number;
  fromYear?: number;
  endWeek?: number;
  toWeek?: number;
  endYear?: number;
  toYear?: number;
  year?: number;
  order?: 'asc' | 'desc';
  userId?: number;
}

export interface HistoryPagination {
  page: number;
  limit: number;
  totalWeeks: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface WeeklyHistoryReportItem {
  weekMenuScheduleId: number;
  week: number;
  year: number;
  menu: {
    id: number;
    title: string;
  };
  status: string;
  totalResponses: number;
  selections: WeeklyMealReport;
}

export interface WeeklyHistoryReportResponse {
  pagination: HistoryPagination;
  data: WeeklyHistoryReportItem[];
}

export interface UserWeeklyHistoryItem {
  weekMenuScheduleId: number;
  week: number;
  year: number;
  menu: {
    id: number;
    title: string;
  };
  status: string;
  selection: WeeklyUserSelections;
}

export interface UserWeeklyHistoryResponse {
  pagination: HistoryPagination;
  data: UserWeeklyHistoryItem[];
}

export interface WeeklyGuestSelectionItem {
  id: number;
  selectionId?: number;
  guestCount: number;
  weekMenuScheduleId: number;
  selectionStatus: string;
  selectionType: SelectionItemType;
  fulfillmentStatus?: FulfillmentStatus;
  fulfilledAt?: string | null;
  fulfillmentNote?: string | null;
  createdByUser?: {
    id: number;
    name: string;
  };
  createdForUser?: {
    id: number;
    name: string;
  };
  menuDay: {
    id: number;
    day: string;
  };
  dayMeal?: {
    id: number;
    meal: {
      id: number;
      name: string;
      imagePath?: string;
      calories?: number;
      foodCode?: string;
    };
  };
}

export interface AdminBatchUpdateSelectionsPayload {
  selectionIds: number[];
  dayMealId?: number | null;
  selectionType?: SelectionItemType;
  selectionStatus?: SelectionStatusType;
  fulfillmentStatus?: FulfillmentStatus;
  fulfillmentNote?: string | null;
  guestCount?: number;
}

export interface ActivateWeeklySelectionsPayload {
  weekNumber?: number;
  year?: number;
  weekMenuScheduleId?: number;
}

export interface ActivateWeeklySelectionsResponse {
  message: string;
  scheduleId?: number;
  week?: number;
  year?: number;
  activated?: boolean;
  autoSubmittedCount?: number;
}

export interface FoodArrivalPayload {
  weekMenuScheduleId?: number;
  menuDayId?: number;
  unfulfilledSelectionIds?: number[];
  note?: string;
}

export interface FoodArrivalResponse {
  weekMenuScheduleId?: number;
  menuDayId?: number;
  message?: string;
  fulfilledCount: number;
  notFulfilledCount?: number;
  unfulfilledCount?: number;
  unfulfilledSelectionIds?: number[];
  notification?: {
    success?: boolean;
    message?: string;
    totalTargeted?: number;
    day?: string;
    weekMenuScheduleId?: number;
    menuDayId?: number;
    excludedSelectionIds?: number[];
    sent?: number;
    failed?: number;
  };
}

export interface AutoSelectParams {
  menuId: number;
  userId?: number;
  weekMenuScheduleId?: number;
}

export interface AutoSelectMealItem {
  id?: number;
  menuDayId?: number;
  dayMealId?: number | null;
  createdFor?: number;
  weekMenuScheduleId?: number;
  day?: string;
  dayName?: string;
  mealID?: number | null;
  mealName?: string;
  mealImagePath?: string | null;
  calories?: number | null;
  selectionType?: SelectionItemType;
  menuDay?: {
    id: number;
    day: string;
  };
  dayMeal?: {
    id: number;
    meal?: {
      id: number;
      name: string;
      imagePath?: string | null;
      calories?: number | null;
    };
  } | null;
}

export type AutoSelectResponse =
  | AutoSelectMealItem[]
  | {
      mealSelections?: Partial<
        Record<string, WeeklyUserMealSelection & { dayMealId?: number; menuDayId?: number }>
      >;
      selections?: AutoSelectMealItem[];
      data?: AutoSelectMealItem[] | Partial<Record<string, WeeklyUserMealSelection>>;
    }
  | Partial<Record<string, WeeklyUserMealSelection & { dayMealId?: number; menuDayId?: number }>>;

export const mealSelectionService = {
  getAll: async (filter?: MealSelectionFilter): Promise<Selection[]> => {
    const response = await apiClient.get<Selection[]>('/meal-selections', {
      params: filter,
    });
    return response.data;
  },

  getById: async (id: number): Promise<Selection> => {
    const response = await apiClient.get<Selection>(`/meal-selections/${id}`);
    return response.data;
  },

  getByDateRange: async (startDate: string, endDate: string): Promise<Selection[]> => {
    const response = await apiClient.get<Selection[]>('/meal-selections/date-range', {
      params: { startDate, endDate },
    });
    return response.data;
  },

  getByFilter: async (params: {
    userId?: number;
    mealId?: number;
    day?: string;
    menuId?: number;
  }): Promise<Selection[]> => {
    const response = await apiClient.get<Selection[]>('/meal-selections/filter', { params });
    return response.data;
  },

  getByUser: async (id: number): Promise<Selection[]> => {
    const response = await apiClient.get<Selection[]>(`/meal-selections/by-user/${id}`);
    return response.data;
  },

  getByMeal: async (id: number): Promise<Selection[]> => {
    const response = await apiClient.get<Selection[]>(`/meal-selections/by-meal/${id}`);
    return response.data;
  },

  getWeekly: async (date: string): Promise<WeeklyMealReport> => {
    const response = await apiClient.get<WeeklyMealReport>('/meal-selections/weekly', {
      params: { date },
    });
    return response.data;
  },

  getWeeklyByUser: async (id: number, date: string): Promise<WeeklyUserSelections> => {
    const response = await apiClient.get<WeeklyUserSelections>(
      `/meal-selections/weekly/by-user/${id}`,
      {
        params: { date },
      },
    );
    return response.data;
  },

  getWeeklyNoSelections: async (date: string): Promise<UserWithoutWeeklySelections[]> => {
    const response = await apiClient.get<UserWithoutWeeklySelections[]>(
      '/meal-selections/weekly/no-selections',
      {
        params: { date },
      },
    );
    return response.data;
  },

  getWeeklyWithSelections: async (date: string): Promise<User[]> => {
    const response = await apiClient.get<User[]>(
      '/meal-selections/weekly/with-selections',
      {
        params: { date },
      },
    );
    return response.data;
  },

  getWeeklyGuestSelections: async (date: string): Promise<WeeklyGuestSelectionItem[]> => {
    const response = await apiClient.get<WeeklyGuestSelectionItem[]>(
      '/meal-selections/weekly/guest',
      {
        params: { date },
      },
    );
    return response.data;
  },

  deleteGuestSelection: async (
    id: number,
    count?: number,
  ): Promise<{ deleted: boolean; remainingCount: number; message: string }> => {
    const response = await apiClient.delete<{
      deleted: boolean;
      remainingCount: number;
      message: string;
    }>(`/meal-selections/guest/${id}`, {
      params: count ? { count } : undefined,
    });
    return response.data;
  },

  bulkDeleteGuestSelections: async (
    ids: number[],
  ): Promise<{ deletedCount: number; message: string }> => {
    const response = await apiClient.delete<{
      deletedCount: number;
      message: string;
    }>('/meal-selections/guest/bulk', {
      data: { ids },
    });
    return response.data;
  },

  getWeeklyHistory: async (params?: WeeklyHistoryFilterParams): Promise<WeeklyHistoryReportResponse> => {
    const response = await apiClient.get<WeeklyHistoryReportResponse>(
      '/meal-selections/history',
      { params },
    );
    return response.data;
  },

  getUserWeeklyHistory: async (
    userId?: number,
    params?: WeeklyHistoryFilterParams,
  ): Promise<UserWeeklyHistoryResponse> => {
    const url = userId
      ? `/meal-selections/history/by-user/${userId}`
      : '/meal-selections/history/user';
    const response = await apiClient.get<UserWeeklyHistoryResponse>(url, { params });
    return response.data;
  },

  create: async (data: CreateSelectionRequest): Promise<Selection> => {
    const response = await apiClient.post<Selection>('/meal-selections', data);
    return response.data;
  },

  createBatch: async (data: CreateSelectionRequest[]): Promise<SubmitSelectionsResponse> => {
    const response = await apiClient.put<SubmitSelectionsResponse>('/meal-selections/batch', data);
    return response.data;
  },

  update: async (id: number, data: UpdateSelectionRequest): Promise<Selection> => {
    const response = await apiClient.put<Selection>(`/meal-selections/${id}`, data);
    return response.data;
  },

  updateBatch: async (data: BatchUpdateItem[]): Promise<Selection[]> => {
    const response = await apiClient.put<Selection[]>('/meal-selections/batch', data);
    return response.data;
  },

  submit: async (
    dataOrIds: CreateSelectionRequest[] | number[],
  ): Promise<SubmitSelectionsResponse> => {
    const payload =
      Array.isArray(dataOrIds) && typeof dataOrIds[0] === 'number'
        ? { selectionIds: dataOrIds }
        : dataOrIds;
    const response = await apiClient.patch<SubmitSelectionsResponse>(
      '/meal-selections/submit',
      payload,
    );
    return response.data;
  },

  submitWeekly: async (
    weekNumber: number,
    year: number,
    status: 'PENDING' | 'SUBMITTED' = 'SUBMITTED',
  ): Promise<{ message: string }> => {
    const response = await apiClient.patch<{ message: string }>('/meal-selections/submit-weekly', {
      weekNumber,
      year,
      status,
    });
    return response.data;
  },

  adminOverride: async (data: CreateSelectionRequest[]): Promise<{ updated: number }> => {
    const response = await apiClient.put<{ updated: number }>('/meal-selections/override', data);
    return response.data;
  },

  replaceWeeklyMeal: async (data: ReplaceWeeklyMealRequest): Promise<ReplaceWeeklyMealResponse> => {
    const response = await apiClient.patch<ReplaceWeeklyMealResponse>(
      '/meal-selections/replace-weekly-meal',
      data,
    );
    return response.data;
  },

  replaceWeeklyMeals: async (
    data: ReplaceWeeklyMealsBatchRequest,
  ): Promise<ReplaceWeeklyMealResponse> => {
    const response = await apiClient.patch<ReplaceWeeklyMealResponse>(
      '/meal-selections/replace-weekly-meals',
      data,
    );
    return response.data;
  },

  notifyFoodArrival: async (data: FoodArrivalPayload): Promise<FoodArrivalResponse> => {
    const response = await apiClient.post<FoodArrivalResponse>(
      '/meal-selections/food-arrival',
      data,
    );
    return response.data;
  },

  autoSelect: async (
    menuIdOrParams: number | AutoSelectParams,
  ): Promise<AutoSelectResponse> => {
    const params: AutoSelectParams =
      typeof menuIdOrParams === 'number' ? { menuId: menuIdOrParams } : menuIdOrParams;
    const response = await apiClient.get<AutoSelectResponse>('/meal-selections/auto-select', {
      params,
    });
    return response.data;
  },

  adminBatchUpdate: async (
    data: AdminBatchUpdateSelectionsPayload,
  ): Promise<{ message?: string; updatedCount?: number }> => {
    const response = await apiClient.patch<{ message?: string; updatedCount?: number }>(
      '/meal-selections/admin/batch',
      data,
    );
    return response.data;
  },

  activateWeekly: async (
    data: ActivateWeeklySelectionsPayload,
  ): Promise<ActivateWeeklySelectionsResponse> => {
    const response = await apiClient.post<ActivateWeeklySelectionsResponse>(
      '/meal-selections/weekly/activate',
      data,
    );
    return response.data;
  },
};

export const autoSelect = (
  menuIdOrParams: number | AutoSelectParams,
): Promise<AutoSelectResponse> => mealSelectionService.autoSelect(menuIdOrParams);
