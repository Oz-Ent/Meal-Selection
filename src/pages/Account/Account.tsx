import { useState } from 'react';
import { LogOut, AlertCircle, Utensils, Settings, UserCircle, Rewind, User } from 'lucide-react';
import { BottomNavbar } from '../../components/BottomNavbar/BottomNavbar';
import { useUserProfileQuery } from '../../api/useApiQueries';
import { useAuth } from '../Auth/useAuth/useAuth';
import { TitleBar } from '../../components/TitleBar/TitleBar';
import { LogoutConfirmModal } from './components/LogoutConfirmModal';
import Button from '../../components/Button/Button';
import PageHeader from '../../components/PageHeader/PageHeader';
import MenuItem from '../../components/MenuItem/MenuItem';
import Initials from '../../components/Initials/Initials';
import Badge from '../../components/Badge/Badge';
import { buildFallbackProfile, useAccountContext } from './accountContextStore';

export function Account() {
  const accountCtx = useAccountContext();
  const { profile: authContextProfile } = useAuth();
  const standaloneProfileQuery = useUserProfileQuery({ enabled: !accountCtx });
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const currentProfile =
    accountCtx?.profile ??
    standaloneProfileQuery.data ??
    buildFallbackProfile(authContextProfile);

  const isLoading = accountCtx ? accountCtx.isLoading : standaloneProfileQuery.isLoading;
  const isFetching = accountCtx ? accountCtx.isFetching : standaloneProfileQuery.isFetching;
  const error = accountCtx ? accountCtx.error : standaloneProfileQuery.error;
  const refetch = accountCtx ? accountCtx.refetch : standaloneProfileQuery.refetch;

  const roleLabel = currentProfile.roleName
    ? currentProfile.roleName.split('.')[0].charAt(0).toUpperCase() +
      currentProfile.roleName.split('.')[0].slice(1)
    : 'User';

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg text-text-primary font-sans">
      {/* Top Bar Header */}
      <TitleBar isLoading={isLoading || isFetching} refetchAction={() => refetch()} />

      {/* Main Container */}
      <div className="flex-1 px-4 sm:px-6 py-6 flex flex-col gap-6">
        
        <PageHeader
          title="Account & Settings"
          description="Manage your personal profile, leave schedule, dietary preferences, and security settings."
        />

        {/* Compact Account Summary Header */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
          <div className="flex items-center gap-3.5 min-w-0">
            <Initials
              name={currentProfile.name}
              size="lg"
              rounded="xl"
              variant="primary"
              className="font-bold shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-text-primary truncate">
                  {currentProfile.name}
                </h2>
                <Badge variant="primary" size="xs" label={roleLabel} />
              </div>
              <p className="text-xs sm:text-sm text-text-muted truncate">
                {currentProfile.email || currentProfile.referenceEmail}
              </p>
            </div>
          </div>
        </div>

        {/* Error Alert if query fails */}
        {Boolean(error) && (
          <div className="flex items-start gap-3 rounded-2xl bg-warning-light p-4 text-xs text-warning-dark border border-warning/30 shadow-xs">
            <AlertCircle className="h-5 w-5 shrink-0 text-warning mt-0.5" />
            <div>
              <span className="font-bold block text-sm">Unable to sync latest account details</span>
              <span>Showing cached session profile. Please check your network connection.</span>
            </div>
          </div>
        )}

        {/* Account Navigation Links */}
        <section
          aria-label="Account navigation"
          className="overflow-hidden rounded-2xl border border-border bg-surface divide-y divide-border shadow-2xs"
        >
          <MenuItem label="Profile" icon={<User className="h-4 w-4" />} to="profile" />
          <MenuItem
            label="Dietary Preferences"
            icon={<Utensils className="h-4 w-4" />}
            to="dietary-preferences"
          />
          <MenuItem
            label="Account Settings"
            icon={<UserCircle className="h-4 w-4" />}
            to="account-settings"
          />
          <MenuItem label="Settings" icon={<Settings className="h-4 w-4" />} to="settings" />
          <MenuItem label="Recaps" icon={<Rewind className="h-4 w-4" />} to="recaps" />
        </section>

        {/* Sign Out Action */}
        <div className="flex items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-4 shadow-2xs">
          <div>
            <h3 className="text-sm font-bold text-text-primary">Sign Out</h3>
          </div>
          <Button
            variant="danger"
            icon={<LogOut className="h-3.5 w-3.5" />}
            label="Sign Out"
            onClick={() => setIsLogoutModalOpen(true)}
          />
        </div>
        {/* App Version & Footer */}
        <div className="text-center pt-2 pb-4 text-xs text-text-muted mt-auto">
          Edziban Meal Planning System • Version 1.0.0
        </div>
      </div>

      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        onClose={() => setIsLogoutModalOpen(false)}
      />

      {/* Bottom Navigation Bar */}
      <BottomNavbar activeTab="account" />
    </div>
  );
}

export default Account;
