import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';

export interface TabsProps {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  className?: string;
  variant?: 'segmented' | 'pills' | 'underline';
}

export interface TabsOptionsProps {
  children: ReactNode;
  className?: string;
}

export interface TabsOptionProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'value'> {
  value: string;
  icon?: ReactNode;
  badge?: number | string;
  count?: number | string;
  children?: ReactNode;
  disabled?: boolean;
  className?: string;
}

interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
  variant?: 'segmented' | 'pills' | 'underline';
  hasMeasuredIndicator: boolean;
  setHasMeasuredIndicator: (measured: boolean) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error('Tabs.Option must be used inside a Tabs component.');
  }

  return context;
}

function TabsRoot({
  value,
  onChange,
  children,
  className = '',
  variant = 'segmented',
}: TabsProps) {
  const [hasMeasuredIndicator, setHasMeasuredIndicator] = useState(false);

  return (
    <TabsContext.Provider
      value={{
        value,
        onChange,
        variant,
        hasMeasuredIndicator,
        setHasMeasuredIndicator,
      }}
    >
      <div
        className={[
          'flex flex-row w-full rounded-2xl bg-surface-muted border border-border transition-colors',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

function Options({ children, className = '' }: TabsOptionsProps) {
  const { value, setHasMeasuredIndicator } = useTabsContext();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({
    left: 0,
    width: 0,
    ready: false,
    animate: false,
  });

  const measureActiveOption = useCallback(
    (animate: boolean) => {
      const track = trackRef.current;
      if (!track) return;

      const activeEl = track.querySelector<HTMLButtonElement>('[aria-selected="true"]');
      if (!activeEl || activeEl.offsetWidth <= 0) {
        return;
      }

      const nextLeft = activeEl.offsetLeft;
      const nextWidth = activeEl.offsetWidth;

      setHasMeasuredIndicator(true);
      setIndicator((prev) => {
        if (prev.ready && prev.left === nextLeft && prev.width === nextWidth) {
          return prev;
        }
        return {
          left: nextLeft,
          width: nextWidth,
          ready: true,
          animate: prev.ready ? animate : false,
        };
      });
    },
    [setHasMeasuredIndicator],
  );

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      measureActiveOption(true);
    });

    let observer: ResizeObserver | undefined;
    const track = trackRef.current;
    if (track && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        measureActiveOption(false);
      });
      observer.observe(track);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [value, children, measureActiveOption]);

  return (
    <div className="w-full overflow-x-auto scrollbar-none">
      <div
        ref={trackRef}
        data-testid="tabs-options-track"
        className={[
          'relative flex min-w-full w-max items-center gap-1 p-1',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {indicator.ready && (
          <div
            data-testid="tabs-active-indicator"
            aria-hidden="true"
            style={{
              width: `${indicator.width}px`,
              transform: `translateX(${indicator.left}px)`,
            }}
            className={[
              'pointer-events-none absolute top-1 bottom-1 left-0 z-0 rounded-xl bg-surface shadow-xs',
              indicator.animate ? 'transition-[transform,width] duration-200 ease-out' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        )}
        {children}
      </div>
    </div>
  );
}

function Option({
  value,
  children,
  icon,
  badge,
  count,
  disabled = false,
  className = '',
  ...restProps
}: TabsOptionProps) {
  const { value: selectedValue, onChange, hasMeasuredIndicator } = useTabsContext();
  const isSelected = selectedValue === value;
  const badgeValue = badge !== undefined ? badge : count;

  return (
    <button
      type="button"
      onClick={() => onChange(value)}
      disabled={disabled}
      aria-selected={isSelected}
      className={[
        'relative z-10 flex-1 rounded-xl px-3 py-2 flex items-center justify-center gap-2',
        'text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors duration-200 select-none',
        'cursor-pointer',
        isSelected
          ? hasMeasuredIndicator
            ? 'bg-transparent text-text-primary font-bold'
            : 'bg-surface text-text-primary shadow-xs font-bold'
          : 'bg-transparent text-text-secondary hover:text-text-primary hover:bg-surface/50',
        disabled && 'cursor-not-allowed opacity-50',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...restProps}
    >
      {icon && <span className="shrink-0 flex items-center">{icon}</span>}
      {children && <span>{children}</span>}
      {badgeValue !== undefined && (
        <span
          className={[
            'rounded-full px-1.5 py-0.2 text-[10px] font-bold shrink-0 transition-colors',
            isSelected
              ? 'bg-primary-light text-primary'
              : 'bg-surface text-text-muted',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {badgeValue}
        </span>
      )}
    </button>
  );
}

export const Tabs = Object.assign(TabsRoot, {
  Options,
  Option,
});

export default Tabs;
