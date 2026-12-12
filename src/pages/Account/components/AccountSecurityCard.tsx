import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Lock, KeyRound, CheckCircle2, AlertCircle } from 'lucide-react';
import { useChangePasswordMutation } from '../../../api/useApiQueries';
import PasswordField from '../../../components/PasswordField/PasswordField';
import Button from '../../../components/Button/Button';
import NavBar from '../../../components/NavBar/NavBar';
import PasswordValidationChecklist from '../../../components/PasswordField/PasswordValidationChecklist';
import { useAccountContext } from '../accountContextStore';

export const AccountSecurityCard = () => {
  const navigate = useNavigate();
  const accountCtx = useAccountContext();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const changePasswordMutation = useChangePasswordMutation();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!currentPassword) {
      setErrorMessage('Please enter your current password.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('New passwords do not match.');
      return;
    }

    try {
      const response = await changePasswordMutation.mutateAsync({
        currentPassword,
        newPassword,
      });

      setSuccessMessage(response.message || 'Password successfully updated!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: unknown) {
      let msg = 'Failed to change password. Please verify your current password.';
      if (axios.isAxiosError<{ message?: string }>(err)) {
        msg = err.response?.data?.message || err.message || msg;
      } else if (err instanceof Error) {
        msg = err.message || msg;
      }
      setErrorMessage(msg);
    }
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-12 text-text-primary font-sans">
      <NavBar
        title="Account Settings"
        backUrl="/account"
        onBackClick={() => navigate('/account')}
      />

      <div className="flex flex-1 flex-col gap-6 px-4 sm:px-6 py-6">
        <section className="flex flex-1 flex-col gap-5 rounded-2xl border border-border bg-surface p-4 sm:p-6 shadow-2xs">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-surface-elevated text-primary shadow-2xs">
                <Lock className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-base font-bold text-text-primary">Security &amp; Password</h2>
                <p className="text-xs text-text-secondary">
                  {accountCtx?.profile?.email
                    ? `Update credentials for ${accountCtx.profile.email}`
                    : 'Update your account credentials'}
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-1 flex-col justify-between gap-6">
            <div className="space-y-4">
              {/* Error Feedback */}
              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-xl bg-danger-light p-3 text-xs text-danger-dark border border-danger/20">
                  <AlertCircle className="h-4 w-4 shrink-0 text-danger mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Success Feedback */}
              {successMessage && (
                <div className="flex items-start gap-2.5 rounded-xl bg-success-light p-3 text-xs text-success-dark border border-success/20">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-success mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {/* Current Password */}
              <PasswordField
                id="current-password-input"
                label="Current Password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />

              {/* New Password & Confirm Password Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <PasswordField
                  id="new-password-input"
                  label="New Password"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />

                <PasswordField
                  id="confirm-password-input"
                  label="Confirm New Password"
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <PasswordValidationChecklist password={newPassword} collapse={true} />
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                type="submit"
                disabled={!currentPassword || !newPassword || !confirmPassword || changePasswordMutation.isPending}
                variant="primary"
                pending={changePasswordMutation.isPending}
                icon={<KeyRound className="h-3.5 w-3.5" />}
                label="Change Password"
              />
            </div>
          </form>
        </section>
      </div>
    </main>
  );
};
