import type { MealSelectionFilter } from './Services/MealSelectionServices';

export const queryKeys = {
  meals: ['meals'] as const,
  mealDetails: (foodCode: string) => ['meal-details', foodCode] as const,
  foodLibrary: ['food-library'] as const,
  menus: ['menus'] as const,
  menu: (menuId: number) => ['menus', menuId] as const,
  menuDays: (menuId: number) => ['menus', menuId, 'days'] as const,
  menuMeals: (menuId: number, userId?: number) => ['menus', menuId, userId, 'meals'] as const,
  weekSchedules: ['week-menu-schedules'] as const,
  weekSchedule: (week: number, year: number) =>
    ['week-menu-schedules', 'by-week-year', week, year] as const,
  users: ['users'] as const,
  roles: ['roles'] as const,
  presets: ['presets'] as const,
  preset: (presetId: number) => ['presets', presetId] as const,
  presetsByUser: (userId: number) => ['presets', 'by-user', userId] as const,
  weeklySelections: (userId: number, date: string) =>
    ['meal-selections', 'weekly', userId, date] as const,
  selections: (filter?: MealSelectionFilter) =>
    ['meal-selections', 'all', filter] as const,
  weeklyMealReport: (date: string) => ['meal-selections', 'weekly-report', date] as const,
  weeklyNoSelections: (date: string) => ['meal-selections', 'weekly-no-selections', date] as const,
  weeklyWithSelections: (date: string) =>
    ['meal-selections', 'weekly-with-selections', date] as const,
  weeklyGuestSelections: (date: string) => ['meal-selections', 'weekly-guest', date] as const,
  holidays: (year?: number) => ['holidays', year] as const,
  weeklyHolidays: (week: number, year: number) => ['holidays', 'weekly', week, year] as const,
  userProfile: () => ['user', 'profile'] as const,
  userLeaves: (userId: number) => ['users', userId, 'leaves'] as const,
  userPreferences: () => ['user', 'preferences'] as const,
  weeklyHistory: (params?: unknown) => ['meal-selections', 'history', params] as const,
  userWeeklyHistory: (userId?: number, params?: unknown) =>
    ['meal-selections', 'history', 'by-user', userId, params] as const,
  budgets: (params?: unknown) => ['budgets', params] as const,
  activeBudget: (date?: string) => ['budgets', 'active', date] as const,
  expenditures: (params?: unknown) => ['expenditures', params] as const,
  activeExpenditure: (date?: string) => ['expenditures', 'active', date] as const,
  analyticsDashboard: (params?: unknown) => ['analytics', 'dashboard', params] as const,
  tasteProfileRecap: (params?: { year?: number; userId?: number }) =>
    ['taste-profiles', 'recap', params] as const,
  tasteProfileByUser: (userId: number, year?: number) =>
    ['taste-profiles', 'by-user', userId, year] as const,
  tasteProfiles: (year?: number) => ['taste-profiles', 'all', year] as const,
};
