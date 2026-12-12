import { render, screen } from '@testing-library/react';
import { Initials } from './Initials';
import { extractInitials } from './extractInitials';

describe('Initials Component', () => {
  describe('extractInitials', () => {
    it('extracts two letter initials for multiple words', () => {
      expect(extractInitials('John Doe')).toBe('JD');
      expect(extractInitials('Alice Bob Charlie')).toBe('AB');
    });

    it('extracts first two letters for single word names', () => {
      expect(extractInitials('Single')).toBe('SI');
    });

    it('handles empty or null names with fallback', () => {
      expect(extractInitials('')).toBe('U');
      expect(extractInitials(null)).toBe('U');
      expect(extractInitials(undefined, 'FB')).toBe('FB');
    });
  });

  describe('rendering', () => {
    it('renders initials from name', () => {
      render(<Initials name="John Doe" />);
      expect(screen.getByText('JD')).toBeInTheDocument();
    });

    it('renders provided initials prop directly', () => {
      render(<Initials initials="XZ" />);
      expect(screen.getByText('XZ')).toBeInTheDocument();
    });

    it('applies rounded and size classes', () => {
      const { container } = render(
        <Initials name="John Doe" size="lg" rounded="xl" variant="primary" />,
      );
      const el = container.firstChild as HTMLElement;
      expect(el).toHaveClass('h-12', 'w-12', 'rounded-xl', 'bg-primary');
    });

    it('renders fallback icon when neither name nor initials are provided', () => {
      render(<Initials fallbackIcon={<span data-testid="fallback-icon">Icon</span>} />);
      expect(screen.getByTestId('fallback-icon')).toBeInTheDocument();
    });
  });
});
