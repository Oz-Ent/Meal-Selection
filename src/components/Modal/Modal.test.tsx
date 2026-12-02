import { render, screen, fireEvent, act } from '@testing-library/react';
import Modal from './Modal';

describe('Modal Component', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    jest.clearAllMocks();
    document.body.style.overflow = 'auto';
  });

  const defaultProps = {
    isOpen: true,
    onClose: jest.fn(),
    variant: 'center' as const,
  };

  it('should not render anything when isOpen is false', () => {
    render(
      <Modal {...defaultProps} isOpen={false}>
        <div data-testid="content">Test Content</div>
      </Modal>,
    );
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('should render children when isOpen is true', () => {
    render(
      <Modal {...defaultProps}>
        <div data-testid="content">Test Content</div>
      </Modal>,
    );
    expect(screen.getByTestId('content')).toBeInTheDocument();
  });

  it('should call onClose when the backdrop is clicked', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose}>
        <div>Test Content</div>
      </Modal>,
    );

    const content = screen.getByText('Test Content');
    const modalContainer = content.parentElement?.parentElement;
    const backdrop = modalContainer?.parentElement;

    if (backdrop) {
      fireEvent.click(backdrop);
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  });

  it('should not call onClose when clicking inside the modal content', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose}>
        <div data-testid="content">Test Content</div>
      </Modal>,
    );

    const contentContainer = screen.getByTestId('content');
    fireEvent.click(contentContainer);

    expect(onClose).not.toHaveBeenCalled();
  });

  it('should call onClose when the Escape key is pressed', () => {
    const onClose = jest.fn();
    render(
      <Modal {...defaultProps} onClose={onClose}>
        <div>Test Content</div>
      </Modal>,
    );

    fireEvent.keyDown(document, { key: 'Escape', code: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('should lock body scroll when open and restore when closed', () => {
    const { unmount } = render(
      <Modal {...defaultProps}>
        <div>Test Content</div>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('should maintain body scroll lock across re-renders with new onClose callbacks and restore on unmount', () => {
    const { rerender, unmount } = render(
      <Modal {...defaultProps} onClose={() => {}}>
        <div>Test Content</div>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    // Rerender with a new function reference
    rerender(
      <Modal {...defaultProps} onClose={() => {}}>
        <div>Updated Content</div>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('should correctly reference count multiple concurrent modals', () => {
    const modal1 = render(
      <Modal {...defaultProps} isOpen={true}>
        <div>Modal 1</div>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    const modal2 = render(
      <Modal {...defaultProps} isOpen={true}>
        <div>Modal 2</div>
      </Modal>,
    );
    expect(document.body.style.overflow).toBe('hidden');

    // Unmount first modal, second is still open
    modal1.unmount();
    expect(document.body.style.overflow).toBe('hidden');

    // Unmount second modal, all closed -> scroll restored
    modal2.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  describe('Close Button', () => {
    it('should render the close button if showCloseButton is true', () => {
      render(
        <Modal {...defaultProps} showCloseButton={true}>
          <div>Test Content</div>
        </Modal>,
      );
      expect(screen.getByRole('button', { name: /close modal/i })).toBeInTheDocument();
    });

    it('should not render the close button if showCloseButton is false or omitted', () => {
      render(
        <Modal {...defaultProps} showCloseButton={false}>
          <div>Test Content</div>
        </Modal>,
      );
      expect(screen.queryByRole('button', { name: /close modal/i })).toBeNull();
    });

    it('should call onClose when the close button is clicked', () => {
      const onClose = jest.fn();
      render(
        <Modal {...defaultProps} onClose={onClose} showCloseButton={true}>
          <div>Test Content</div>
        </Modal>,
      );

      const closeBtn = screen.getByRole('button', { name: /close modal/i });
      fireEvent.click(closeBtn);

      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Enter and Exit Transitions', () => {
    it('animates in with 150ms ease-out transition when isOpen is true for center variant', () => {
      render(
        <Modal {...defaultProps} isOpen={true} variant="center">
          <div data-testid="content">Animated Center</div>
        </Modal>,
      );

      const content = screen.getByTestId('content');
      const dialog = content.parentElement?.parentElement;
      const backdrop = dialog?.parentElement;

      expect(backdrop).toHaveClass('transition-opacity', 'duration-150', 'ease-out', 'opacity-0');
      expect(dialog).toHaveClass('duration-150', 'ease-out', 'opacity-0', 'scale-95', 'translate-y-1');

      act(() => {
        jest.runAllTimers();
      });

      expect(backdrop).toHaveClass('opacity-100');
      expect(dialog).toHaveClass('opacity-100', 'scale-100', 'translate-y-0');
    });

    it('animates in with slide-up transform for bottom variant', () => {
      render(
        <Modal {...defaultProps} isOpen={true} variant="bottom">
          <div data-testid="content">Animated Bottom</div>
        </Modal>,
      );

      const content = screen.getByTestId('content');
      const dialog = content.parentElement?.parentElement;

      expect(dialog).toHaveClass('duration-150', 'ease-out', 'opacity-0', 'translate-y-4');

      act(() => {
        jest.runAllTimers();
      });

      expect(dialog).toHaveClass('opacity-100', 'translate-y-0', 'sm:scale-100');
    });

    it('animates out for 150ms when isOpen changes from true to false before unmounting', () => {
      const onClose = jest.fn();
      const { rerender } = render(
        <Modal {...defaultProps} isOpen={true} onClose={onClose}>
          <div data-testid="content">Closing Content</div>
        </Modal>,
      );

      act(() => {
        jest.runAllTimers();
      });

      const dialog = screen.getByTestId('content').parentElement?.parentElement;
      const backdrop = dialog?.parentElement;
      expect(dialog).toHaveClass('opacity-100', 'scale-100');

      rerender(
        <Modal {...defaultProps} isOpen={false} onClose={onClose}>
          <div data-testid="content">Closing Content</div>
        </Modal>,
      );

      // Still mounted during 150ms exit animation, with closed classes and pointer-events disabled
      expect(screen.getByTestId('content')).toBeInTheDocument();
      expect(backdrop).toHaveClass('opacity-0', 'pointer-events-none');
      expect(dialog).toHaveClass('opacity-0', 'scale-95', 'translate-y-1');
      if (backdrop) {
        fireEvent.click(backdrop);
        expect(onClose).not.toHaveBeenCalled();
      }

      act(() => {
        jest.advanceTimersByTime(149);
      });
      expect(screen.getByTestId('content')).toBeInTheDocument();

      act(() => {
        jest.advanceTimersByTime(1);
      });
      expect(screen.queryByTestId('content')).toBeNull();
    });

    it('cancels exit unmount and animates back in if reopened before 150ms elapses', () => {
      const { rerender } = render(
        <Modal {...defaultProps} isOpen={true}>
          <div data-testid="content">Toggle Content</div>
        </Modal>,
      );

      act(() => {
        jest.runAllTimers();
      });

      rerender(
        <Modal {...defaultProps} isOpen={false}>
          <div data-testid="content">Toggle Content</div>
        </Modal>,
      );

      act(() => {
        jest.advanceTimersByTime(75);
      });
      expect(screen.getByTestId('content')).toBeInTheDocument();

      rerender(
        <Modal {...defaultProps} isOpen={true}>
          <div data-testid="content">Toggle Content</div>
        </Modal>,
      );

      act(() => {
        jest.advanceTimersByTime(150);
      });

      const dialog = screen.getByTestId('content').parentElement?.parentElement;
      expect(screen.getByTestId('content')).toBeInTheDocument();
      expect(dialog).toHaveClass('opacity-100', 'scale-100');
    });
  });
});
