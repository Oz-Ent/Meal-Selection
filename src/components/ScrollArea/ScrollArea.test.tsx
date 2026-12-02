import { createRef } from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { ScrollArea } from './ScrollArea';

describe('ScrollArea Component', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('renders children and defaults to vertical scrolling with overscroll-contain', () => {
    render(
      <ScrollArea maxheight={240}>
        <div>Scrollable Item</div>
      </ScrollArea>,
    );

    expect(screen.getByText('Scrollable Item')).toBeInTheDocument();

    const viewport = screen.getByTestId('scroll-area-viewport');
    expect(viewport).toHaveAttribute('data-direction', 'vertical');
    expect(viewport).toHaveClass('overflow-y-auto', 'overflow-x-hidden', 'overscroll-contain');
    expect(viewport).toHaveStyle({ maxHeight: '240px' });
  });

  it('supports horizontal and both scroll directions', () => {
    const { rerender } = render(
      <ScrollArea scrollDirection="horizontal" maxWidth="100%">
        <div>Row Content</div>
      </ScrollArea>,
    );

    const viewport = screen.getByTestId('scroll-area-viewport');
    expect(viewport).toHaveAttribute('data-direction', 'horizontal');
    expect(viewport).toHaveClass('overflow-x-auto', 'overflow-y-hidden');
    expect(viewport).toHaveStyle({ maxWidth: '100%' });

    rerender(
      <ScrollArea scrollDirection="both" maxHeight="50vh" maxWidth={600}>
        <div>Grid Content</div>
      </ScrollArea>,
    );

    expect(viewport).toHaveAttribute('data-direction', 'both');
    expect(viewport).toHaveClass('overflow-auto');
    expect(viewport).toHaveStyle({ maxHeight: '50vh', maxWidth: '600px' });
  });

  it('applies hideScrollbar and custom container/viewport classes', () => {
    render(
      <ScrollArea
        scrollDirection="horizontal"
        hideScrollbar
        className="rounded-2xl border border-border"
        viewportClassName="flex gap-2 p-2"
        aria-label="Meal categories"
      >
        <span>Chip 1</span>
      </ScrollArea>,
    );

    const container = screen.getByRole('region', { name: 'Meal categories' });
    expect(container).toHaveClass('overflow-hidden', 'rounded-2xl', 'border', 'border-border');

    const viewport = screen.getByTestId('scroll-area-viewport');
    expect(viewport).toHaveClass('scrollbar-none', 'flex', 'gap-2', 'p-2');
  });

  it('forwards viewportRef and fires onScroll handler', () => {
    const viewportRef = createRef<HTMLDivElement>();
    const handleScroll = jest.fn();

    render(
      <ScrollArea scrollDirection="vertical" maxheight={200} viewportRef={viewportRef} onScroll={handleScroll}>
        <div>Scrollable Content</div>
      </ScrollArea>,
    );

    const viewport = screen.getByTestId('scroll-area-viewport');
    expect(viewportRef.current).toBe(viewport);

    fireEvent.scroll(viewport);
    expect(handleScroll).toHaveBeenCalledTimes(1);
  });

  it('applies dynamic CSS edge masks when fadeEdges is true and content overflows', () => {
    jest.useFakeTimers();

    render(
      <ScrollArea scrollDirection="vertical" maxheight={100} fadeEdges>
        <div style={{ height: 400 }}>Tall Content</div>
      </ScrollArea>,
    );

    const viewport = screen.getByTestId('scroll-area-viewport');

    Object.defineProperty(viewport, 'scrollHeight', { configurable: true, value: 400 });
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 100 });
    Object.defineProperty(viewport, 'scrollTop', { configurable: true, writable: true, value: 0 });

    act(() => {
      jest.runAllTimers();
    });

    // At top with remaining content below -> fade bottom edge only
    expect(viewport.style.maskImage).toBe(
      'linear-gradient(to bottom, black 0%, black calc(100% - 16px), transparent)',
    );

    // Scrolled into the middle -> fade both edges
    viewport.scrollTop = 100;
    fireEvent.scroll(viewport);
    expect(viewport.style.maskImage).toBe(
      'linear-gradient(to bottom, transparent, black 16px, black calc(100% - 16px), transparent)',
    );

    // Scrolled to bottom -> fade top edge only
    viewport.scrollTop = 300;
    fireEvent.scroll(viewport);
    expect(viewport.style.maskImage).toBe(
      'linear-gradient(to bottom, transparent, black 16px, black 100%)',
    );
  });

  it('applies horizontal edge masks when fadeEdges is true in horizontal mode', () => {
    jest.useFakeTimers();

    render(
      <ScrollArea scrollDirection="horizontal" maxWidth={200} fadeEdges>
        <div style={{ width: 600 }}>Wide Content</div>
      </ScrollArea>,
    );

    const viewport = screen.getByTestId('scroll-area-viewport');

    Object.defineProperty(viewport, 'scrollWidth', { configurable: true, value: 600 });
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(viewport, 'scrollLeft', { configurable: true, writable: true, value: 50 });

    act(() => {
      jest.runAllTimers();
    });

    expect(viewport.style.maskImage).toBe(
      'linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent)',
    );
  });
});
