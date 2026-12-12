import { render, screen, fireEvent, act } from '@testing-library/react';
import { Tabs } from './Tabs';

describe('Tabs Component', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  it('uses Tabs.Options and Tabs.Option without duplicate List/Tab aliases', () => {
    expect((Tabs as unknown as Record<string, unknown>).List).toBeUndefined();
    expect((Tabs as unknown as Record<string, unknown>).Tab).toBeUndefined();
    expect(Tabs.Options).toBeDefined();
    expect(Tabs.Option).toBeDefined();
  });

  it('renders tab options without borders and keeps padding inside the scrollable track so shadow-xs is not clipped', () => {
    render(
      <Tabs value="first" onChange={jest.fn()}>
        <Tabs.Options>
          <Tabs.Option value="first" count={3}>
            First
          </Tabs.Option>
          <Tabs.Option value="second" badge={5}>
            Second
          </Tabs.Option>
        </Tabs.Options>
      </Tabs>,
    );

    const firstTab = screen.getByRole('button', { name: /First/i });
    const secondTab = screen.getByRole('button', { name: /Second/i });

    expect(firstTab).toHaveAttribute('aria-selected', 'true');
    expect(firstTab).toHaveClass('shadow-xs');
    expect(firstTab.className).not.toMatch(/\bborder(-1|-border)?\b/);
    expect(secondTab.className).not.toMatch(/\bborder(-1|-border)?\b/);

    const track = screen.getByTestId('tabs-options-track');
    expect(track).toHaveClass('relative', 'p-1', 'min-w-full', 'w-max');
    expect(track.parentElement).toHaveClass('overflow-x-auto', 'scrollbar-none');
  });

  it('slides the active indicator with shadow-xs when the active tab index changes', () => {
    jest.useFakeTimers();

    const { rerender } = render(
      <Tabs value="one" onChange={jest.fn()}>
        <Tabs.Options>
          <Tabs.Option value="one">One</Tabs.Option>
          <Tabs.Option value="two">Two</Tabs.Option>
          <Tabs.Option value="three">Three</Tabs.Option>
        </Tabs.Options>
      </Tabs>,
    );

    const oneTab = screen.getByRole('button', { name: 'One' });
    const twoTab = screen.getByRole('button', { name: 'Two' });
    const threeTab = screen.getByRole('button', { name: 'Three' });

    Object.defineProperty(oneTab, 'offsetLeft', { configurable: true, value: 4 });
    Object.defineProperty(oneTab, 'offsetWidth', { configurable: true, value: 90 });
    Object.defineProperty(twoTab, 'offsetLeft', { configurable: true, value: 98 });
    Object.defineProperty(twoTab, 'offsetWidth', { configurable: true, value: 110 });
    Object.defineProperty(threeTab, 'offsetLeft', { configurable: true, value: 212 });
    Object.defineProperty(threeTab, 'offsetWidth', { configurable: true, value: 120 });

    act(() => {
      jest.runAllTimers();
    });

    const indicator = screen.getByTestId('tabs-active-indicator');
    expect(indicator).toHaveClass('bg-surface', 'shadow-xs');
    expect(indicator).toHaveStyle({ width: '90px', transform: 'translateX(4px)' });

    rerender(
      <Tabs value="three" onChange={jest.fn()}>
        <Tabs.Options>
          <Tabs.Option value="one">One</Tabs.Option>
          <Tabs.Option value="two">Two</Tabs.Option>
          <Tabs.Option value="three">Three</Tabs.Option>
        </Tabs.Options>
      </Tabs>,
    );

    act(() => {
      jest.runAllTimers();
    });

    expect(indicator).toHaveClass('transition-[transform,width]', 'duration-200', 'ease-out');
    expect(indicator).toHaveStyle({ width: '120px', transform: 'translateX(212px)' });
  });

  it('calls onChange with selected option value and respects disabled state', () => {
    const handleChange = jest.fn();

    render(
      <Tabs value="one" onChange={handleChange}>
        <Tabs.Options>
          <Tabs.Option value="one">One</Tabs.Option>
          <Tabs.Option value="two">Two</Tabs.Option>
          <Tabs.Option value="disabled" disabled>
            Disabled
          </Tabs.Option>
        </Tabs.Options>
      </Tabs>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Two' }));
    expect(handleChange).toHaveBeenCalledWith('two');

    fireEvent.click(screen.getByRole('button', { name: 'Disabled' }));
    expect(handleChange).toHaveBeenCalledTimes(1);
  });
});
