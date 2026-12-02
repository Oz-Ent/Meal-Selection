import { Bookmark, ChevronLeft, ChevronRight, CircleX, Shuffle } from 'lucide-react';

export interface FloatingBottomBarProps {
  currentDayName: string;
  isFirstDay: boolean;
  isFinalDay: boolean;
  onPrevDay: () => void;
  onNextDay: () => void;
  canClear: boolean;
  onClearAll: () => void;
  canShuffle: boolean;
  onShuffleClick: () => void;
  showPresetButton: boolean;
  onPresetClick?: () => void;
}

export function FloatingBottomBar({
  currentDayName,
  isFirstDay,
  isFinalDay,
  onPrevDay,
  onNextDay,
  canClear,
  onClearAll,
  canShuffle,
  onShuffleClick,
  showPresetButton,
  onPresetClick,
}: FloatingBottomBarProps) {
  return (
    <footer className="fixed bottom-4 left-1/2 -translate-x-1/2 w-full max-w-md md:max-w-lg px-4 flex items-center gap-2 z-20">
      {/* Pill 1: Day Navigation */}
      <div className="flex-1 flex items-center justify-between bg-surface rounded-2xl border border-border px-3 py-2 shadow-md text-xs font-bold text-text-primary">
        <button
          type="button"
          aria-label="Previous day navigation"
          disabled={isFirstDay}
          onClick={onPrevDay}
          className="p-1 text-text-secondary disabled:opacity-25 hover:bg-surface-muted rounded-lg transition-colors cursor-pointer"
        >
          <ChevronLeft size={18} />
        </button>

        <span className="capitalize">{currentDayName}</span>

        <button
          type="button"
          aria-label="Next"
          disabled={isFinalDay}
          onClick={onNextDay}
          className="p-1 text-text-secondary disabled:opacity-25 hover:bg-surface-muted rounded-lg transition-colors cursor-pointer"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {/* Pill 2: Clear Selection */}
      {canClear && (
        <button
          type="button"
          aria-label="Clear all selections"
          onClick={onClearAll}
          className="w-11 h-11 shrink-0 flex items-center justify-center bg-surface rounded-2xl border border-border shadow-md text-text-secondary hover:text-text-primary active:scale-95 transition-transform cursor-pointer"
        >
          <CircleX size={18} />
        </button>
      )}

      {/* Pill 3: Random Selection */}
      {canShuffle && (
        <button
          type="button"
          aria-label="Choose a random meal"
          onClick={onShuffleClick}
          className="w-11 h-11 shrink-0 flex items-center justify-center bg-surface rounded-2xl border border-border shadow-md text-text-secondary hover:text-text-primary active:scale-95 transition-transform cursor-pointer"
        >
          <Shuffle size={18} />
        </button>
      )}

      {/* Pill 4: Presets / Bookmark */}
      {showPresetButton && (
        <button
          type="button"
          aria-label="Presets"
          onClick={onPresetClick}
          className="w-11 h-11 shrink-0 flex items-center justify-center bg-surface rounded-2xl border border-border shadow-md text-text-secondary hover:text-text-primary active:scale-95 transition-transform cursor-pointer"
        >
          <Bookmark size={18} />
        </button>
      )}
    </footer>
  );
}

export default FloatingBottomBar;
