import { Ban } from 'lucide-react';
import Checkbox from '../Checkbox/Checkbox';

export interface OtherOptionsProps {
  isUnavailableSelected: boolean;
  isGuestMode: boolean;
  isDisabled: boolean;
  shouldDim: boolean;
  mode: 'select' | 'view';
  onToggleUnavailable: () => void;
}

export function OtherOptions({
  isUnavailableSelected,
  isGuestMode,
  isDisabled,
  shouldDim,
  mode,
  onToggleUnavailable,
}: OtherOptionsProps) {
  return (
    <>
      <div className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
        Other options
      </div>

      {/* Option: UNAVAILABLE */}
      <button
        type="button"
        role={isGuestMode ? undefined : 'radio'}
        aria-checked={isUnavailableSelected}
        disabled={isDisabled}
        onClick={onToggleUnavailable}
        className={`flex w-full items-center justify-between p-3 rounded-2xl text-left transition-all ${
          isUnavailableSelected
            ? 'bg-slate-100/90 dark:bg-slate-800/60 border border-slate-300 dark:border-slate-600 shadow-2xs'
            : 'border border-transparent hover:bg-surface-muted/70'
        } ${
          isDisabled
            ? shouldDim
              ? isUnavailableSelected
                ? 'opacity-80 cursor-not-allowed'
                : 'opacity-40 cursor-not-allowed'
              : 'cursor-default'
            : mode === 'select'
            ? 'cursor-pointer'
            : ''
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border transition-colors ${
              isUnavailableSelected
                ? 'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-700 dark:text-slate-100 dark:border-slate-500'
                : 'bg-surface-muted text-text-secondary border-border/50'
            }`}
          >
            <Ban size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <span
              className={`text-sm leading-snug ${
                isUnavailableSelected
                  ? 'font-semibold text-text-primary'
                  : 'font-medium text-text-primary'
              }`}
            >
              Unavailable
            </span>
            <p className="text-[11px] text-text-muted mt-0.5">
              {isGuestMode
                ? 'No guests will be having lunch on this day'
                : 'I will not be having lunch on this day'}
            </p>
          </div>
        </div>

        <span onClick={(event) => event.stopPropagation()}>
          <Checkbox
            checked={isUnavailableSelected}
            onChange={onToggleUnavailable}
            variant="radio"
            color="neutral"
            radioSize="lg"
            disabled={mode === 'view' || isDisabled}
          />
        </span>
      </button>
    </>
  );
}

export default OtherOptions;
