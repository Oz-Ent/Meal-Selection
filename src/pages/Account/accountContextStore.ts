import { createContext, useContext } from 'react';
import type { UserProfileResponse } from '../../api/Services/UserServices';
import type { IAuthUser } from '../../utils/interfaces/IAuthUser';
import { Roles } from '../../utils/Enums/Roles';

export interface AccountContextValue {
  profile: UserProfileResponse;
  isLoading: boolean;
  isFetching: boolean;
  error: unknown;
  refetch: () => Promise<unknown>;
}

export const AccountContext = createContext<AccountContextValue | null>(null);

export function useAccountContext(): AccountContextValue | null {
  return useContext(AccountContext);
}

export function buildFallbackProfile(authContextProfile?: IAuthUser | null): UserProfileResponse {
  const user = authContextProfile?.user;
  return {
    id: user?.id ?? 0,
    name: user?.name ?? 'User',
    email: user?.email ?? null,
    referenceEmail: user?.email ?? '',
    referenceId: user?.id ?? 0,
    status: 'ACTIVE',
    roleId: user?.roleId ?? Roles.user,
    roleName: user?.roleName ?? 'Employee',
    createdAt: new Date().toISOString(),
    isActivated: true,
    leaves: [],
    upcomingOrActiveLeaves: [],
    totalLeaveDays: 0,
  };
}
