import { useContext, useMemo, useState } from 'react';
import { QueryClientContext } from '@tanstack/react-query';
import {
  CalendarDays,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import type { UserLeave } from '../../../api/Services/UserServices';
import { userService } from '../../../api/Services/UserServices';
import { Card } from '../../../components/Card/Card';
import Badge from '../../../components/Badge/Badge';
import EmptyState from '../../../components/EmptyState/EmptyState';
import InfoBanner from '../../../components/Banner/InfoBanner';
import StatCard from '../../../components/StatCard/StatCard';
import Button from '../../../components/Button/Button';
import { CalendarPicker } from '../../../components/CalendarPicker/CalendarPicker';
import { BottomToast, type ToastType } from '../../../components/BottomToast/BottomToast';
import { AuthContext } from '../../Auth/AuthContext/AuthContext';
import { useCreateUserLeaveMutation } from '../../../api/useApiQueries';
import { formatDate } from '../../../utils/dateHelpers';

function groupDatesIntoRanges(dates: string[]): Array<{ startDate: string; endDate: string }> {
  if (dates.length === 0) return [];
  const sorted = [...dates].sort();
  const ranges: Array<{ startDate: string; endDate: string }> = [];

  let rangeStart = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i];
    const prevDate = new Date(`${prev}T00:00:00Z`);
    const currDate = new Date(`${curr}T00:00:00Z`);
    const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      prev = curr;
    } else {
      ranges.push({ startDate: rangeStart, endDate: prev });
      rangeStart = curr;
      prev = curr;
    }
  }
  ranges.push({ startDate: rangeStart, endDate: prev });
  return ranges;
}

interface AccountLeaveCardProps {
  leaves: UserLeave[];
  upcomingOrActiveLeaves: UserLeave[];
  totalLeaveDays: number;
  variant?: 'card' | 'section';
}

interface AccountLeaveCardViewProps extends AccountLeaveCardProps {
  currentUser: { id: number; name?: string } | null;
  mutateLeaveAsync?: ReturnType<typeof useCreateUserLeaveMutation>['mutateAsync'];
}

export const AccountLeaveCard = (props: AccountLeaveCardProps) => {
  const auth = useContext(AuthContext);
  const queryClient = useContext(QueryClientContext);
  const currentUser = auth?.profile?.user
    ? { id: auth.profile.user.id, name: auth.profile.user.name }
    : null;

  if (queryClient) {
    return <AccountLeaveCardWithQuery {...props} currentUser={currentUser} />;
  }

  return <AccountLeaveCardView {...props} currentUser={currentUser} />;
};

const AccountLeaveCardWithQuery = (
  props: AccountLeaveCardProps & { currentUser: { id: number; name?: string } | null },
) => {
  const createUserLeaveMutation = useCreateUserLeaveMutation();
  return <AccountLeaveCardView {...props} mutateLeaveAsync={createUserLeaveMutation.mutateAsync} />;
};

const AccountLeaveCardView = ({
  leaves = [],
  upcomingOrActiveLeaves = [],
  totalLeaveDays = 0,
  variant = 'card',
  currentUser,
  mutateLeaveAsync,
}: AccountLeaveCardViewProps) => {

  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [selectedDates, setSelectedDates] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: ToastType; message: string } | null>(null);

  const isCurrentlyOnLeave = upcomingOrActiveLeaves.some((leave) => {
    const now = new Date();
    const start = new Date(leave.startDate);
    const end = new Date(leave.endDate);
    return now >= start && now <= end;
  });

  const existingUnavailableDateSet = useMemo(() => {
    const set = new Set<string>();
    for (const leave of leaves) {
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const curr = new Date(start);
      while (curr <= end) {
        set.add(curr.toISOString().split('T')[0]);
        curr.setDate(curr.getDate() + 1);
      }
    }
    return set;
  }, [leaves]);

  const handleSaveAvailability = async () => {
    if (selectedDates.length === 0) return;
    const targetUserId = currentUser?.id || leaves[0]?.userId;
    if (!targetUserId) {
      setToast({ type: 'error', message: 'Unable to identify current user account.' });
      return;
    }

    setIsSubmitting(true);
    const ranges = groupDatesIntoRanges(selectedDates);

    try {
      for (const range of ranges) {
        if (mutateLeaveAsync) {
          await mutateLeaveAsync({
            userId: targetUserId,
            data: {
              startDate: range.startDate,
              endDate: range.endDate,
            },
          });
        } else {
          await userService.createUserLeave(targetUserId, {
            startDate: range.startDate,
            endDate: range.endDate,
          });
        }
      }

      const dayCount = selectedDates.length;
      setToast({
        type: 'success',
        message: `Marked unavailable for ${dayCount} ${dayCount === 1 ? 'day' : 'days'}.`,
      });
      setSelectedDates([]);
      setIsCalendarOpen(false);
    } catch {
      setToast({ type: 'error', message: 'Failed to update availability. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const availabilityContent = (
    <div className="flex flex-col gap-4">
      {/* Availability Status Badge Row */}
      <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
        <span className="text-xs font-semibold text-text-secondary">Current Availability</span>
        <div className="flex items-center gap-2">
          {isCurrentlyOnLeave ? (
            <Badge
              variant="warning"
              icon={<AlertTriangle className="h-3.5 w-3.5" />}
              label="Currently On Leave"
            />
          ) : (
            <Badge
              variant="success"
              icon={<CheckCircle2 className="h-3.5 w-3.5" />}
              label="Available for Meals"
            />
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            icon={<CalendarDays className="h-3.5 w-3.5" />}
            label="Edit Availability"
            onClick={() => setIsCalendarOpen(true)}
          />
        </div>
      </div>

      {/* Leave Summary Counters */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard
          title="Upcoming / Active"
          value={upcomingOrActiveLeaves.length}
        />
        <StatCard
          title="Total Leave Days"
          value={`${totalLeaveDays} ${totalLeaveDays === 1 ? 'Day' : 'Days'}`}
        />
      </div>

      {/* Leave Records List */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold text-text-secondary uppercase tracking-wider">
          Scheduled Leave History
        </h4>

        {leaves.length === 0 ? (
          <EmptyState
            icon={<Clock className="h-6 w-6" />}
            title="No leave records found"
            description="When leaves are approved in DigiHR, they will appear here and pause meal planning automatically."
          />
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-surface-muted/40">
            {leaves.slice(0, 5).map((leave) => {
              const isPast = new Date(leave.endDate) < new Date();
              return (
                <div key={leave.id} className="flex items-center justify-between p-3 sm:px-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold ${
                        isPast
                          ? 'bg-surface-muted text-text-muted'
                          : 'bg-primary-light text-primary'
                      }`}
                    >
                      {leave.daysCount}d
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-text-primary">
                        <span>{formatDate(leave.startDate)}</span>
                        <ArrowRight className="h-3 w-3 text-text-muted" />
                        <span>{formatDate(leave.endDate)}</span>
                      </div>
                      <span className="text-[11px] text-text-muted block">
                        {leave.daysCount} {leave.daysCount === 1 ? 'day' : 'days'} scheduled
                      </span>
                    </div>
                  </div>

                  <Badge
                    variant={isPast ? 'neutral' : 'success'}
                    size="xs"
                    label={isPast ? 'Completed' : 'Scheduled'}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Info notice */}
      <InfoBanner
        icon={<ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />}
        variant="info"
        description="Leave days automatically exempt you from meal prep and catering on selected dates. If your schedule changes, update your leave in DigiHR."
      />
    </div>
  );

  return (
    <>
      {variant === 'section' ? (
        <section className="flex flex-col gap-4 border-t border-border pt-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-primary shadow-2xs">
              <CalendarDays className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-text-primary">
                Leave Days &amp; Availability
              </h3>
              <p className="text-xs text-text-secondary">
                Synced automatically from DigiHR records
              </p>
            </div>
          </div>
          {availabilityContent}
        </section>
      ) : (
        <Card
          header={{
            title: 'Leave Days & Availability',
            subtitle: 'Synced automatically from DigiHR records',
            icon: <CalendarDays className="h-4 w-4" />,
          }}
        >
          {availabilityContent}
        </Card>
      )}

      {/* User Availability Calendar Modal */}
      <CalendarPicker
        isOpen={isCalendarOpen}
        onClose={() => {
          setSelectedDates([]);
          setIsCalendarOpen(false);
        }}
        onSave={handleSaveAvailability}
        saveLabel="Save"
        title="Manage My Availability"
        description="Tap days on the calendar to mark yourself unavailable for meal catering."
        selectedDates={selectedDates}
        onChange={setSelectedDates}
        highlightedDates={existingUnavailableDateSet}
        highlightedLabel="On Leave"
        disabled={isSubmitting}
        isSaving={isSubmitting}
      />

      <BottomToast
        isOpen={Boolean(toast)}
        type={toast?.type ?? 'success'}
        message={toast?.message ?? ''}
        onClose={() => setToast(null)}
      />
    </>
  );
};
