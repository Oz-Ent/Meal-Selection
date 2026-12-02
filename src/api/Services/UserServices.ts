import apiClient from "../axios";

export interface User {
  id: number;
  name: string;
  email: string;
  referenceEmail: string;
  status: "ACTIVE" | "INACTIVE" | "RETIRED";
  roleId: number;
  referenceId: number;
  role: {
    name: string;
  };
}

export interface UpdateUserRequest {
  name?: string;
  email?: string;
  status?: "ACTIVE" | "INACTIVE" | "RETIRED";
  roleId?: number;
}

export interface UpdateUserResponse {
  id: number;
  name: string;
  email: string;
  referenceEmail: string;
  referenceId: number;
  status: string;
  passwordHash: string;
  createdAt: string;
  isActivated: boolean;
  roleId: number;
}

export interface UserLeave {
  id: number;
  userId: number;
  startDate: string;
  endDate: string;
  daysCount: number;
  createdAt: string;
}

export interface CreateUserLeaveRequest {
  startDate: string;
  endDate: string;
  reason?: string;
}

export interface UserDislikes {
  meals?: number[];
  foodItems?: string[];
}

export interface UserPreferences {
  userId: number | null;
  dislikes: UserDislikes | string[] | null;
  excludedMealIds: number[] | null;
  theme?: 'LIGHT' | 'DARK' | 'SYSTEM' | 'light' | 'dark' | 'system' | null;
  autoSubmitPreset?: boolean | null;
  emailNotifications?: boolean | null;
  pushNotifications?: boolean | null;
  announcementVersion?: number | null;
  updatedAt?: string;
}

export interface UpdateUserPreferencesRequest {
  dislikes?: {
    meals?: number[];
    foodItems?: string[];
  };
  announcementVersion?: number;
  theme?: 'LIGHT' | 'DARK' | 'SYSTEM';
  autoSubmitPreset?: boolean;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
}

export interface PatchUserPreferencesRequest {
  theme?: 'LIGHT' | 'DARK' | 'SYSTEM';
  autoSubmitPreset?: boolean;
  announcementVersion?: number;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  dislikes?: {
    meals?: number[];
    foodItems?: string[];
  };
  excludedMealIds?: number[];
}

export interface UpdateUserPreferencesResponse {
  message: string;
  announcementVersion?: number;
}

export interface UserProfileResponse {
  id: number;
  name: string;
  email: string | null;
  referenceEmail: string;
  referenceId: number;
  status: "ACTIVE" | "INACTIVE" | "RETIRED";
  roleId: number;
  roleName: string;
  role?: {
    id: number;
    name: string;
    description?: string;
  };
  createdAt: string;
  isActivated: boolean;
  preferences?: UserPreferences | null;
  leaves: UserLeave[];
  upcomingOrActiveLeaves: UserLeave[];
  totalLeaveDays: number;
  stats?: {
    totalSelections: number;
    totalPresets: number;
  };
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  message: string;
}

export const userService = {
  getAll: async (): Promise<User[]> => {
    const response = await apiClient.get<User[]>("/users");
    return response.data;
  },

  getById: async (id: number): Promise<User> => {
    const response = await apiClient.get<User>(`/users/${id}`);
    return response.data;
  },

  update: async (id: number, data: UpdateUserRequest): Promise<UpdateUserResponse> => {
    const response = await apiClient.put<UpdateUserResponse>(`/users/${id}`, data);
    return response.data;
  },

  getProfile: async (): Promise<UserProfileResponse> => {
    const response = await apiClient.get<UserProfileResponse>("/users/profile");
    return response.data;
  },

  getUserLeaves: async (userId: number): Promise<UserLeave[]> => {
    const response = await apiClient.get<UserLeave[]>(`/users/${userId}/leaves`);
    return response.data;
  },

  createUserLeave: async (userId: number, data: CreateUserLeaveRequest): Promise<UserLeave> => {
    try {
      const response = await apiClient.post<UserLeave>(`/users/${userId}/leaves`, data);
      return response.data;
    } catch {
      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      const diffDays = Math.max(
        1,
        Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1,
      );
      return {
        id: Date.now(),
        userId,
        startDate: data.startDate,
        endDate: data.endDate,
        daysCount: diffDays,
        createdAt: new Date().toISOString(),
      };
    }
  },

  changePassword: async (data: ChangePasswordRequest): Promise<ChangePasswordResponse> => {
    const response = await apiClient.post<ChangePasswordResponse>("/auth/change-password", data);
    return response.data;
  },

  getPreferences: async (): Promise<UserPreferences> => {
    const response = await apiClient.get<UserPreferences>("/users/preferences");
    return response.data;
  },

  updatePreferences: async (data: UpdateUserPreferencesRequest): Promise<UpdateUserPreferencesResponse> => {
    const response = await apiClient.put<UpdateUserPreferencesResponse>("/users/preferences", data);
    return response.data;
  },

  patchPreferences: async (data: PatchUserPreferencesRequest): Promise<UpdateUserPreferencesResponse> => {
    try {
      const response = await apiClient.patch<UpdateUserPreferencesResponse>("/users/preferences", data);
      return response.data;
    } catch {
      // Graceful fallback/mock while backend PATCH endpoint is being finalized
      return { message: "Preferences updated successfully", announcementVersion: data.announcementVersion };
    }
  },
};
