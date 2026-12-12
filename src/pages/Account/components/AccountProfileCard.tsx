import {
  User,
  Mail,
  Calendar,
  Pencil,
  CheckCircle2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import type {
  UpdateUserRequest,
  UserProfileResponse,
} from '../../../api/Services/UserServices';

import Button from '../../../components/Button/Button';
import Modal from '../../../components/Modal/Modal';
import InputField from '../../../components/InputField/InputField';
import Initials from '../../../components/Initials/Initials';
import NavBar from '../../../components/NavBar/NavBar';
import { AccountLeaveCard } from './AccountLeaveCard';
import { buildFallbackProfile, useAccountContext } from '../accountContextStore';

import { useUpdateUserProfileMutation } from '../../../api/useApiQueries';
import { validateEmail } from '../../../helpers/emailValidation';
import { getErrorMessage } from '../../../helpers/errorMessageHelper';

interface AccountProfileCardProps {
  profile?: UserProfileResponse;
}

interface DetailContainterProps{
  header: string
  value: string
  icon: React.ReactNode
}
function DetailContainer({header, value, icon}: DetailContainterProps){
  return(
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3.5 shadow-2xs">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-elevated text-primary shadow-2xs">
              {icon}
            </div>

            <div className="min-w-0 flex-1">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">
                {header}
              </span>

              <span
                className="block truncate text-xs font-semibold text-text-primary sm:text-sm"
                title={value}
              >
                {value}
              </span>
            </div>
          </div>
  )
}
export const AccountProfileCard = ({
  profile: propProfile,
}: AccountProfileCardProps = {}) => {
  const navigate = useNavigate();
  const accountCtx = useAccountContext();
  const profile = propProfile ?? accountCtx?.profile ?? buildFallbackProfile();

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [isTouched, setIsTouched] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const [form, setForm] = useState<UpdateUserRequest>({
    email: profile.email ?? '',
    name: profile.name,
  });

  const userUpdateMutation = useUpdateUserProfileMutation();

  const emailValidation = useMemo(() => {
    return validateEmail(form.email);
  }, [form.email]);

  const isFormValid = emailValidation.isValid;

  const handleOpenEdit = () => {
    setForm({
      email: profile.email ?? '',
      name: profile.name,
    });
    setIsTouched(false);
    setApiError(null);
    setEditModalOpen(true);
  };

  const handleCloseEdit = () => {
    if (userUpdateMutation.isPending) return;

    setEditModalOpen(false);
  };

  const handleProfileUpdate = async () => {
    setIsTouched(true);
    if (!isFormValid || userUpdateMutation.isPending) return;

    try {
      setApiError(null);
      await userUpdateMutation.mutateAsync({
        id: profile.id,
        data: {
          ...form,
          email: form.email?.trim() ?? '',
        },
      });

      setEditModalOpen(false);
    } catch (error: unknown) {
      setApiError(
        getErrorMessage(
          error,
          'Failed to update email address. Please try again.'
        )
      );
    }
  };

  const memberSince = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        year: 'numeric',
      })
    : null;

  const roleLabel = profile.roleName
    ? profile.roleName.split('.')[0].charAt(0).toUpperCase() + profile.roleName.split('.')[0].slice(1)
    : 'User';

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-12 text-text-primary font-sans">
      <NavBar
        title="Profile"
        backUrl="/account"
        onBackClick={() => navigate('/account')}
        onRefreshClick={accountCtx?.refetch}
        isRefreshing={accountCtx?.isFetching}
      />

      <div className="flex flex-1 flex-col">
        {/* Top Banner with Gradient */}
        <div className="h-28 sm:h-36 w-full bg-gradient-to-br from-primary via-primary-hover to-secondary" />

        {/* Profile Header (Avatar, Edit Button, Name & Email) */}
        <div className="px-4 sm:px-6 pt-0 pb-4 bg-surface border-b border-border">
          {/* Top Row: Avatar overlapping the banner + Edit Profile Button on the right */}
          <div className="flex items-end justify-between -mt-10 sm:-mt-12 mb-3">
            {/* Avatar with surface border and initials */}
            <Initials
              name={profile.name}
              size="xl"
              rounded="xl"
              variant="primary"
              className="border-4 border-surface shadow-md font-black"
            />

            {/* Edit Profile Button on the right */}
            <Button
              aria-label="Edit Profile"
              label="Edit profile"
              variant="outline"
              size="sm"
              icon={<Pencil className="h-3.5 w-3.5" />}
              onClick={handleOpenEdit}
              className="rounded-xl font-semibold shadow-2xs hover:bg-surface-muted cursor-pointer"
            />
          </div>

          {/* User Identity: Name & Email */}
          <div className="space-y-0.5">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              {profile.name}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-text-muted">
              {profile.email || profile.referenceEmail}
            </p>
          </div>
        </div>

        {/* Page Body: Detailed Info + Availability */}
        <div className="flex-1 px-4 sm:px-6 py-6 flex flex-col gap-6">
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
            <DetailContainer
              header="Work / Reference Email"
              value={profile.referenceEmail || ''}
              icon={<Mail className="h-4 w-4" />}
            />
            <DetailContainer
              header="Primary Account Email"
              value={profile.email || ''}
              icon={<User className="h-4 w-4" />}
            />
            <DetailContainer
              header="Role"
              value={roleLabel}
              icon={<User className="h-4 w-4" />}
            />
            <DetailContainer
              header="Member Since"
              value={memberSince || 'Active Member'}
              icon={<Calendar className="h-4 w-4" />}
            />
          </section>

          <AccountLeaveCard
            variant="section"
            leaves={profile.leaves ?? []}
            upcomingOrActiveLeaves={profile.upcomingOrActiveLeaves ?? []}
            totalLeaveDays={profile.totalLeaveDays ?? 0}
          />
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Modal
        isOpen={editModalOpen}
        onClose={handleCloseEdit}
      >
        <div className="flex flex-col gap-6 p-4">
          {/* Modal Header */}
          <div>
            <h2 className="text-lg font-semibold text-text-primary">
              Edit Account Details
            </h2>

            <p className="text-xs text-text-secondary">
              Update your account email address.
            </p>
          </div>

          {/* Form */}
          <div className="flex flex-col gap-4">
            <InputField
              label="Name"
              value={form.name ?? ''}
              disabled
              onChange={() => {}}
            />

            <div>
              <InputField
                label="Email"
                type="email"
                placeholder="e.g. name@domain.com"
                value={form.email ?? ''}
                error={isTouched && !emailValidation.isValid}
                errorMessage={emailValidation.error}
                onChange={(e) => {
                  setIsTouched(true);
                  setApiError(null);
                  setForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }));
                }}
              />

              {emailValidation.suggestion && (
                <div className="mt-1.5 flex items-center justify-between rounded-lg border border-warning/30 bg-warning-light px-2.5 py-1.5 text-xs text-warning-dark">
                  <span>
                    Did you mean <strong>{emailValidation.suggestion}</strong>?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        email: emailValidation.suggestion,
                      }));
                      setIsTouched(true);
                    }}
                    className="ml-2 font-semibold text-warning-dark underline hover:opacity-80 cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              )}

              {isTouched && emailValidation.isValid && !emailValidation.suggestion && (
                <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Valid email address ready for notifications</span>
                </div>
              )}
            </div>

            {apiError && (
              <p className="rounded-lg border border-danger/30 bg-danger-light p-2.5 text-xs text-danger">
                {apiError}
              </p>
            )}

            <Button
              label={userUpdateMutation.isPending ? 'Saving Changes...' : 'Save Changes'}
              pending={userUpdateMutation.isPending}
              disabled={!isFormValid || userUpdateMutation.isPending}
              onClick={handleProfileUpdate}
            />
          </div>
        </div>
      </Modal>
    </main>
  );
};

export default AccountProfileCard;