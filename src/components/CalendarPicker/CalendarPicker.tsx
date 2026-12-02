import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, parseDateSafe } from '../../utils/dateHelpers';
import Modal from '../Modal/Modal';
import Button from '../Button/Button';

const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toIsoDateStr(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export interface CalendarPickerProps {
  /** Selected ISO date strings (YYYY-MM-DD) */
  selectedDates: string[];
  /** Callback fired whenever selected dates change */
  onChange: (dates: string[]) => void;
  /** Optional dates already marked/unavailable (YYYY-MM-DD) */
  highlightedDates?: Set<string> | string[];
  /** Label for highlighted dates in the legend */
  highlightedLabel?: string;
  /** Label for selected dates in the legend */
  selectedLabel?: string;
  /** Initial year to display (defaults to current year) */
  initialYear?: number;
  /** Initial 0-indexed month to display (defaults to current month) */
  initialMonth?: number;
  /** Whether to show the "Fill range" shortcut when range is at least 2 days */
  allowRangeFill?: boolean;
  /** Whether to display the legend below the calendar grid */
  showLegend?: boolean;
  /** Disable date selection interactions */
  disabled?: boolean;
  /** Optional container className */
  className?: string;

  // Modal integration props
  /** Whether the calendar picker is presented inside a modal */
  isOpen?: boolean;
  /** Callback fired when closing the modal */
  onClose?: () => void;
  /** Callback fired when clicking the save button in modal mode */
  onSave?: () => void;
  /** Title displayed in the modal header */
  title?: string;
  /** Description displayed in the modal header */
  description?: string;
  /** Button label for saving (defaults to "Save") */
  saveLabel?: string;
  /** Whether save action is pending */
  isSaving?: boolean;
}

export function CalendarPicker({
  selectedDates,
  onChange,
  highlightedDates,
  highlightedLabel = 'Unavailable',
  selectedLabel = 'Selected',
  initialYear,
  initialMonth,
  allowRangeFill = true,
  showLegend = true,
  disabled = false,
  className = '',
  isOpen,
  onClose,
  onSave,
  title = 'Manage Availability',
  description,
  saveLabel = 'Save',
  isSaving = false,
}: CalendarPickerProps) {
  const now = useMemo(() => new Date(), []);
  const [calendarYear, setCalendarYear] = useState<number>(initialYear ?? now.getFullYear());
  const [calendarMonth, setCalendarMonth] = useState<number>(initialMonth ?? now.getMonth());

  const highlightedSet = useMemo<Set<string>>(() => {
    if (!highlightedDates) return new Set();
    if (highlightedDates instanceof Set) return highlightedDates;
    return new Set(highlightedDates);
  }, [highlightedDates]);

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1).getDay();
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; dateStr: string | null }> = [];

    for (let i = 0; i < firstDayOfMonth; i++) {
      cells.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        dateStr: toIsoDateStr(calendarYear, calendarMonth, d),
      });
    }
    return cells;
  }, [calendarYear, calendarMonth]);

  const calendarMonthLabel = useMemo(() => {
    return formatDate(new Date(Date.UTC(calendarYear, calendarMonth, 1)), {
      month: 'long',
      year: 'numeric',
      day: undefined,
    });
  }, [calendarYear, calendarMonth]);

  const rangeDiffDays = useMemo(() => {
    if (selectedDates.length < 2) return 0;
    const sorted = [...selectedDates].sort();
    const start = parseDateSafe(sorted[0]);
    const end = parseDateSafe(sorted[sorted.length - 1]);
    if (!start || !end) return 0;
    return Math.round((end.getTime() - start.getTime()) / 86400000);
  }, [selectedDates]);

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear((y) => y - 1);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear((y) => y + 1);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const handleToggleDate = (dateStr: string) => {
    if (disabled || isSaving) return;
    const next = selectedDates.includes(dateStr)
      ? selectedDates.filter((d) => d !== dateStr)
      : [...selectedDates, dateStr].sort();
    onChange(next);
  };

  const handleSelectRangeBetweenEndpoints = () => {
    if (disabled || isSaving || selectedDates.length < 2 || rangeDiffDays < 2) return;
    const sorted = [...selectedDates].sort();
    const startStr = sorted[0];
    const endStr = sorted[sorted.length - 1];
    const cur = parseDateSafe(startStr) ?? new Date(`${startStr}T00:00:00Z`);
    const end = parseDateSafe(endStr) ?? new Date(`${endStr}T00:00:00Z`);
    const filled: string[] = [];
    let safety = 0;
    while (cur <= end && safety < 366) {
      const y = cur.getUTCFullYear();
      const m = String(cur.getUTCMonth() + 1).padStart(2, '0');
      const d = String(cur.getUTCDate()).padStart(2, '0');
      filled.push(`${y}-${m}-${d}`);
      cur.setUTCDate(cur.getUTCDate() + 1);
      safety++;
    }
    onChange(filled);
  };

  const calendarGrid = (
    <div className={`rounded-2xl border border-border bg-surface-elevated p-3.5 ${className}`.trim()}>
      {/* Month Navigation Header */}
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          aria-label="Previous Month"
          onClick={handlePrevMonth}
          className="p-1.5 rounded-lg hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-xs sm:text-sm font-bold text-text-primary">
          {calendarMonthLabel}
        </span>
        <button
          type="button"
          aria-label="Next Month"
          onClick={handleNextMonth}
          className="p-1.5 rounded-lg hover:bg-surface-muted text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {/* Weekday Headers */}
      <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
        {WEEKDAY_LABELS.map((dayName) => (
          <span
            key={dayName}
            className="text-[11px] font-bold uppercase text-text-muted py-1"
          >
            {dayName}
          </span>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {calendarDays.map((cell, index) => {
          if (!cell.day || !cell.dateStr) {
            return <div key={`empty-${index}`} className="h-9" />;
          }

          const dateStr = cell.dateStr;
          const isHighlighted = highlightedSet.has(dateStr);
          const isSelected = selectedDates.includes(dateStr);

          return (
            <button
              key={dateStr}
              type="button"
              disabled={disabled || isSaving}
              aria-label={`Select ${dateStr}`}
              aria-pressed={isSelected}
              onClick={() => handleToggleDate(dateStr)}
              className={`h-9 rounded-lg text-xs font-semibold flex items-center justify-center transition-all cursor-pointer relative disabled:opacity-50 disabled:cursor-not-allowed ${
                isSelected
                  ? 'bg-primary text-white font-bold shadow-2xs ring-2 ring-primary/30'
                  : isHighlighted
                    ? 'bg-warning-light text-warning-dark border border-warning/40'
                    : 'hover:bg-surface-muted text-text-primary'
              }`}
            >
              <span>{cell.day}</span>
              {isHighlighted && !isSelected && (
                <span
                  className="absolute bottom-1 h-1 w-1 rounded-full bg-warning-dark"
                  title={`Already marked ${highlightedLabel.toLowerCase()}`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Legend & Fill range */}
      {showLegend && (
        <div className="mt-3 pt-2.5 border-t border-border flex items-center justify-between flex-wrap gap-2 text-[11px] text-text-secondary">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-primary inline-block" />
              <span>
                {selectedLabel} ({selectedDates.length})
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-warning-light border border-warning/50 inline-block" />
              <span>{highlightedLabel}</span>
            </span>
          </div>

          {allowRangeFill && selectedDates.length >= 2 && rangeDiffDays >= 2 && (
            <button
              type="button"
              disabled={disabled || isSaving}
              onClick={handleSelectRangeBetweenEndpoints}
              className="text-xs font-semibold text-primary hover:underline cursor-pointer disabled:opacity-50"
            >
              Fill range ({selectedDates[0]} → {selectedDates[selectedDates.length - 1]})
            </button>
          )}
        </div>
      )}
    </div>
  );

  if (isOpen === undefined) {
    return calendarGrid;
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose || (() => {})}
      variant="center"
      showCloseButton={!isSaving}
    >
      <div className="p-5 font-sans text-text-primary flex flex-col gap-4 max-h-[85vh] overflow-y-auto">
        <div className="border-b border-border pb-3">
          <h3 className="text-base font-bold text-text-primary">{title}</h3>
          {description && (
            <p className="text-xs text-text-secondary mt-1">
              {description}
            </p>
          )}
        </div>

        {calendarGrid}

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
          {selectedDates.length > 0 ? (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-medium text-text-secondary hover:text-text-primary cursor-pointer underline"
            >
              Clear selection ({selectedDates.length})
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {onClose && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                label="Cancel"
                disabled={isSaving}
                onClick={onClose}
              />
            )}
            <Button
              type="button"
              variant="primary"
              size="sm"
              label={saveLabel}
              disabled={selectedDates.length === 0 || isSaving}
              pending={isSaving}
              onClick={onSave}
            />
          </div>
        </div>
      </div>
    </Modal>
  );
}

export default CalendarPicker;
