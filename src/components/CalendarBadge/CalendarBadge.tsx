import calendarIcon from '../../assets/CalendarIcon.webp';
import { extractDateParts } from '../../utils/dateHelpers';

export interface CalendarBadgeProps {
  /**
   * Can be:
   * - A date string or ISO date ("2026-11-04")
   * - "Today" or a weekday name ("Wednesday", "THURSDAY")
   * - A Date object
   * - An object with { day, week, year }
   */
  date?: string | Date | { week?: number; year?: number; day?: string; dayName?: string; createdAt?: string } | null;
  /** Optional week context if passing weekday name */
  week?: number;
  /** Optional year context if passing weekday name */
  year?: number;
  className?: string;
  showMonth?: boolean;
}

export default function CalendarBadge({
  date,
  week,
  year,
  className = '',
  showMonth = true,
}: CalendarBadgeProps) {
  const parts = extractDateParts(date, { week, year });

  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <img
        src={calendarIcon}
        alt="Calendar Date"
        className="w-full h-auto object-contain pointer-events-none"
      />
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-3 text-center leading-none">
        {showMonth && (
          <span className="text-sm font-black uppercase tracking-wider text-primary">
            {parts.month}
          </span>
        )}
        <span className="text-6xl font-extrabold text-slate-900 tracking-tight">
          {parts.date}
        </span>
      </div>
    </div>
  );
}
