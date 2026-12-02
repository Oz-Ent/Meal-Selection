import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
  type UIEvent,
} from 'react';

export type ScrollDirection = 'vertical' | 'horizontal' | 'both';

export interface IScrollAreaProps extends Omit<HTMLAttributes<HTMLElement>, 'style' | 'onScroll'> {
  /** Maximum height of the scrollable viewport (pixels if number, or any CSS length). */
  maxheight?: number | string;
  /** CamelCase alias for maxheight. */
  maxHeight?: number | string;
  /** Maximum width of the scrollable viewport (pixels if number, or any CSS length). */
  maxWidth?: number | string;
  /** Axis along which scrolling is enabled. Defaults to 'vertical'. */
  scrollDirection?: ScrollDirection;
  /** Content rendered inside the scroll area. */
  children: ReactNode;
  /** Additional classes applied to the outer container. */
  className?: string;
  /** Additional classes applied to the inner scrollable viewport. */
  viewportClassName?: string;
  /** Custom inline styles applied to the scrollable viewport. */
  style?: CSSProperties;
  /** Visually hide scrollbars while keeping scroll behavior intact. */
  hideScrollbar?: boolean;
  /** Show subtle CSS mask fades on edges that have remaining overflow content. */
  fadeEdges?: boolean;
  /** Control scroll chaining beyond the scroll boundary. Defaults to 'contain'. */
  overscrollBehavior?: 'contain' | 'auto' | 'none';
  /** Scroll handler attached to the scrollable viewport. */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  /** Optional ref forwarded to the inner scrollable viewport element. */
  viewportRef?: Ref<HTMLDivElement>;
}

const OVERFLOW_CLASSES: Record<ScrollDirection, string> = {
  vertical: 'overflow-y-auto overflow-x-hidden',
  horizontal: 'overflow-x-auto overflow-y-hidden',
  both: 'overflow-auto',
};

const OVERSCROLL_CLASSES: Record<'contain' | 'auto' | 'none', string> = {
  contain: 'overscroll-contain',
  auto: 'overscroll-auto',
  none: 'overscroll-none',
};

const FADE_SIZE_PX = 16;

function buildEdgeMaskStyle(
  scrollDirection: ScrollDirection,
  edges: { start: boolean; end: boolean },
): CSSProperties {
  if (scrollDirection === 'both' || (!edges.start && !edges.end)) {
    return {};
  }

  const direction = scrollDirection === 'horizontal' ? 'to right' : 'to bottom';
  const startStop = edges.start ? `transparent, black ${FADE_SIZE_PX}px` : 'black 0%';
  const endStop = edges.end
    ? `black calc(100% - ${FADE_SIZE_PX}px), transparent`
    : 'black 100%';
  const gradient = `linear-gradient(${direction}, ${startStop}, ${endStop})`;

  return {
    maskImage: gradient,
    WebkitMaskImage: gradient,
  };
}

/**
 * Bounded scroll container supporting vertical, horizontal, or 2D scrolling
 * with optional scrollbar hiding and overflow edge fade masks.
 */
export function ScrollArea({
  maxheight,
  maxHeight,
  maxWidth,
  scrollDirection = 'vertical',
  children,
  className = '',
  viewportClassName = '',
  style,
  hideScrollbar = false,
  fadeEdges = false,
  overscrollBehavior = 'contain',
  onScroll,
  viewportRef,
  ...rest
}: IScrollAreaProps) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({ start: false, end: false });

  useImperativeHandle(viewportRef, () => internalRef.current as HTMLDivElement, []);

  const updateEdgeState = useCallback(() => {
    const el = internalRef.current;
    if (!el || !fadeEdges || scrollDirection === 'both') return;

    const isHorizontal = scrollDirection === 'horizontal';
    const scrollPos = isHorizontal ? el.scrollLeft : el.scrollTop;
    const scrollSize = isHorizontal ? el.scrollWidth : el.scrollHeight;
    const clientSize = isHorizontal ? el.clientWidth : el.clientHeight;

    const nextStart = scrollPos > 1;
    const nextEnd = scrollPos + clientSize < scrollSize - 1;

    setEdges((prev) =>
      prev.start === nextStart && prev.end === nextEnd
        ? prev
        : { start: nextStart, end: nextEnd },
    );
  }, [fadeEdges, scrollDirection]);

  useEffect(() => {
    if (!fadeEdges || scrollDirection === 'both') return;
    const el = internalRef.current;
    if (!el) return;

    const rafId = requestAnimationFrame(updateEdgeState);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(updateEdgeState);
      observer.observe(el);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [fadeEdges, scrollDirection, updateEdgeState, children]);

  const handleScroll = (event: UIEvent<HTMLDivElement>) => {
    if (fadeEdges) {
      updateEdgeState();
    }
    onScroll?.(event);
  };

  const resolvedMaxHeight = maxHeight ?? maxheight;
  const maskStyle = fadeEdges ? buildEdgeMaskStyle(scrollDirection, edges) : {};

  const viewportStyle: CSSProperties = {
    ...(resolvedMaxHeight !== undefined ? { maxHeight: resolvedMaxHeight } : {}),
    ...(maxWidth !== undefined ? { maxWidth } : {}),
    ...maskStyle,
    ...style,
  };

  return (
    <section
      className={`relative flex flex-col overflow-hidden ${className}`.trim()}
      {...rest}
    >
      <div
        ref={internalRef}
        data-testid="scroll-area-viewport"
        data-direction={scrollDirection}
        onScroll={handleScroll}
        style={viewportStyle}
        className={[
          'min-h-0 min-w-0 w-full flex-1',
          OVERFLOW_CLASSES[scrollDirection],
          OVERSCROLL_CLASSES[overscrollBehavior],
          hideScrollbar ? 'scrollbar-none' : '',
          viewportClassName,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {children}
      </div>
    </section>
  );
}

export default ScrollArea;
