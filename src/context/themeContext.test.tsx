import { act, fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from './themeContext';
import { useTheme } from '../hooks/useTheme';

function ThemeConsumer() {
  const { theme, setTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme-value">{theme}</span>
      <button type="button" onClick={toggleTheme}>
        Toggle
      </button>
      <button type="button" onClick={() => setTheme('dark')}>
        SetDark
      </button>
      <button type="button" onClick={() => setTheme('system')}>
        SetSystem
      </button>
    </div>
  );
}

describe('ThemeProvider and useTheme', () => {
  let changeListeners: Array<() => void> = [];
  let matchesDark = false;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    changeListeners = [];
    matchesDark = false;

    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: jest.fn().mockImplementation((query: string) => ({
        matches: matchesDark,
        media: query,
        addEventListener: (_: string, listener: () => void) => {
          changeListeners.push(listener);
        },
        removeEventListener: (_: string, listener: () => void) => {
          changeListeners = changeListeners.filter((item) => item !== listener);
        },
      })),
    });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('provides fallback defaults when used outside ThemeProvider', () => {
    render(<ThemeConsumer />);
    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    fireEvent.click(screen.getByText('Toggle'));
    fireEvent.click(screen.getByText('SetDark'));
    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
  });

  it('restores saved dark theme from localStorage and cycles light -> dark -> system -> light', () => {
    jest.useFakeTimers();
    localStorage.setItem('meal_app_theme', 'dark');

    render(
      <ThemeProvider>
        <ThemeConsumer />
      </ThemeProvider>,
    );

    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveClass('dark');

    // dark -> system (with light OS preference)
    fireEvent.click(screen.getByText('Toggle'));
    expect(screen.getByTestId('theme-value')).toHaveTextContent('system');
    expect(document.documentElement).not.toHaveClass('dark');

    // Simulate OS switching to dark mode while in system theme
    matchesDark = true;
    act(() => {
      changeListeners.forEach((fn) => fn());
      jest.advanceTimersByTime(150);
    });
    expect(document.documentElement).toHaveClass('dark');

    // system -> light
    fireEvent.click(screen.getByText('Toggle'));
    expect(screen.getByTestId('theme-value')).toHaveTextContent('light');
    expect(localStorage.getItem('meal_app_theme')).toBe('light');

    // light -> dark
    fireEvent.click(screen.getByText('Toggle'));
    expect(screen.getByTestId('theme-value')).toHaveTextContent('dark');
    expect(document.documentElement).toHaveClass('dark');

    act(() => {
      jest.advanceTimersByTime(150);
    });
  });
});
