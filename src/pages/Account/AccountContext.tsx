import { type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { useUserProfileQuery } from '../../api/useApiQueries';
import { useAuth } from '../Auth/useAuth/useAuth';
import { AccountContext, buildFallbackProfile } from './accountContextStore';

export function AccountProvider({ children }: { children?: ReactNode }) {
  const { profile: authContextProfile } = useAuth();
  const { data: userProfile, isLoading, isFetching, error, refetch } = useUserProfileQuery();

  const currentProfile = userProfile ?? buildFallbackProfile(authContextProfile);

  return (
    <AccountContext.Provider
      value={{
        profile: currentProfile,
        isLoading,
        isFetching,
        error,
        refetch,
      }}
    >
      {children ?? <Outlet />}
    </AccountContext.Provider>
  );
}

export function AccountLayout() {
  return <AccountProvider />;
}

export default AccountLayout;
