import { Ban, Sparkles } from 'lucide-react';
import InfoBanner from '../Banner/InfoBanner';
import Badge from '../Badge/Badge';
import type { HolidayItem } from '../../api/Services/HolidayServices';

export interface DayBannerProps {
  isScheduleClosed?: boolean;
  closedMessage?: string;
  activeHoliday?: HolidayItem | null;
  isLeaveDay?: boolean;
  isPastDay?: boolean;
  isTodayClosed?: boolean;
}

export function DayBanner({
  isScheduleClosed,
  closedMessage,
  activeHoliday,
  isLeaveDay,
  isPastDay,
  isTodayClosed,
}: DayBannerProps) {
  if (isScheduleClosed && closedMessage) {
    return (
      <InfoBanner
        className="mb-3"
        variant="danger"
        icon={<Ban size={20} />}
        title="Meal Selection Closed"
        description={closedMessage}
      />
    );
  }

  if (activeHoliday) {
    return (
      <InfoBanner
        className="mb-3"
        variant="warning"
        icon={<Sparkles size={20} />}
        title={
          <span className="flex items-center gap-2 flex-wrap">
            {activeHoliday.title}
            <Badge
              variant="warning"
              size="xs"
              label={activeHoliday.source === 'COMPANY' ? 'Company Holiday' : 'Public Holiday'}
            />
          </span>
        }
        description="This day is recognized as a holiday. Menu selection is closed and automatically set to Holiday."
      />
    );
  }

  if (isLeaveDay && !isScheduleClosed) {
    return (
      <InfoBanner
        className="mb-3"
        variant="warning"
        icon={<Ban size={18} />}
        title={
          <span className="flex items-center gap-2">
            On Approved Leave
            <Badge variant="warning" size="xs" label="Unavailable" />
          </span>
        }
        description="This day is within an approved leave period. Automatically set to Unavailable."
      />
    );
  }

  if (isPastDay && !isScheduleClosed) {
    return (
      <InfoBanner
        className="mb-3"
        variant="info"
        icon={<Ban size={18} />}
        title={
          <span className="flex items-center gap-2">
            {isTodayClosed ? 'Closed for Today' : 'Past Day'}
            <Badge variant="neutral" size="xs" label="Locked" />
          </span>
        }
        description={
          isTodayClosed
            ? 'Meal selection for today closed at 10:00 AM. Selections cannot be modified.'
            : 'This day has passed. Selections for this day cannot be modified.'
        }
      />
    );
  }

  return null;
}

export default DayBanner;
