import apiClient from '../axios';

export type TastePersonality =
  | 'BALANCED'
  | 'EXPLORER'
  | 'LOYALIST'
  | 'COMFORT_SEEKER'
  | 'PROTEIN_LOVER'
  | 'HEALTH_CONSCIOUS'
  | 'SPICE_CHASER'
  | 'HEAVY_EATER'
  | 'ADVENTUROUS';

export type RecapMetricKey =
  | 'loyalty'
  | 'explorer'
  | 'swallow'
  | 'spice'
  | 'volume';

export type RecapCardCategory =
  | 'OVERVIEW'
  | 'PERSONALITY'
  | 'PERSONALITY_MAP'
  | 'TOP_MEAL'
  | 'OFFICE_CROWN'
  | 'PROTEIN_CHAMPION'
  | 'CONTRARIAN'
  | 'LOYALTY'
  | 'EXPLORER'
  | 'SWALLOW'
  | 'SPICE'
  | 'TASTE_TWIN'
  | 'TASTE_OPPOSITE';

export interface TopMealDetail {
  id: number;
  name: string;
  foodCode: string;
  count: number;
  imageUrl?: string | null;
}

/**
 * Shared base contract across all Recap sections, rankings, and story slides.
 * `rank` is a 1-based number (or null if non-ranked) — no redundant boolean flags.
 */
export interface RecapStatBase {
  title: string;
  subtitle: string;
  description: string;
  rank: number | null;
  totalParticipants: number;
}

export interface RecapPersonalityCohortItem {
  type: TastePersonality;
  name: string;
  count: number;
  percentage: number;
  isUser: boolean;
}

export interface RecapTopMealItem {
  id: number;
  name: string;
  count: number;
  imageUrl: string | null;
}

export interface RecapOfficeCrownMetadata {
  mealId: number;
  mealName: string;
  imageUrl: string | null;
  userOrderCount: number;
  isUserTopMeal: boolean;
}

export interface RecapProteinChampionMetadata {
  proteinCode: string;
  userCount: number;
  shareOfPlatesPercentage: number;
}

export interface RecapContrarianMetadata {
  mealId: number;
  mealName: string;
  imageUrl: string | null;
  totalOfficeOrders: number;
}

export interface RecapTasteTwinMetadata {
  userId: number;
  name: string;
  personalityType: TastePersonality;
  sharedTopMeal: string | null;
  sharedFavoriteProtein: string | null;
}

export interface RecapTasteOppositeMetadata {
  userId: number;
  name: string;
  personalityType: TastePersonality;
  peerTopMeal: string | null;
  peerFavoriteProtein: string | null;
}

/**
 * Standardized Spotify-Wrapped story slide card (extends `RecapStatBase`).
 */
export interface RecapSlideCard<TMetadata = unknown> extends RecapStatBase {
  id: string;
  category: RecapCardCategory;
  slideOrder: number;
  value: string | number;
  unit: string;
  percentile: number | null;
  officeAverage: number | null;
  metadata?: TMetadata;
}

export interface StoredTasteProfileMetrics {
  supergroups: Record<string, number>;
  bases: Record<string, number>;
  variations: Record<string, number>;
  meals: Record<string, number>;
  proteins: Record<string, number>;
  accompaniments: Record<string, number>;
  modifiers: Record<string, number>;
  preparations: Record<string, number>;
  combinations: Record<string, number>;
  uniqueMeals: number;
  repeatedMeals: number;
  diversityScore: number;
  consistencyScore: number;
  uniqueMealIds: number[];
  topMeals: TopMealDetail[];
  swallowCount?: number;
  swallowRatio?: number;
}

export interface TasteProfileRecapResponse {
  message?: string;
  cards: RecapSlideCard[];
}

export interface TasteProfile {
  userId: number;
  calendarYear: number;
  totalMealsSelected: number;
  metrics: StoredTasteProfileMetrics;
  personalityType: TastePersonality | string;
  favoriteProtein: string | null;
  favoriteCombination?: string | null;
  updatedAt: string;
}

export interface TasteProfileRecapParams {
  year?: number;
  userId?: number;
}

export const tasteProfileService = {
  getRecap: async (params?: TasteProfileRecapParams): Promise<TasteProfileRecapResponse> => {
    const response = await apiClient.get<TasteProfileRecapResponse>(
      '/users/taste-profiles/recap',
      { params },
    );
    return response.data;
  },

  getByUserId: async (id: number, params?: { year?: number }): Promise<TasteProfile> => {
    const response = await apiClient.get<TasteProfile>(
      `/users/taste-profiles/by-user/${id}`,
      { params },
    );
    return response.data;
  },

  getAll: async (params?: { year?: number }): Promise<TasteProfile[]> => {
    const response = await apiClient.get<TasteProfile[]>('/users/taste-profiles', {
      params,
    });
    return response.data;
  },

  recomputeByUserId: async (id: number, params?: { year?: number }): Promise<TasteProfile> => {
    const response = await apiClient.put<TasteProfile>(
      `/users/taste-profiles/by-user/${id}`,
      null,
      { params },
    );
    return response.data;
  },

  syncAll: async (params?: { year?: number }): Promise<{ syncedCount?: number; message?: string }> => {
    const response = await apiClient.get<{ syncedCount?: number; message?: string }>(
      '/users/taste-profiles/sync',
      { params },
    );
    return response.data;
  },

  syncByUser: async (
    userId: number,
    params?: { year?: number },
  ): Promise<{ message?: string; profile?: TasteProfile }> => {
    const response = await apiClient.get<{ message?: string; profile?: TasteProfile }>(
      `/users/taste-profiles/sync/${userId}`,
      { params },
    );
    return response.data;
  },
};
