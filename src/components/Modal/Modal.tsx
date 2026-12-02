import { useEffect, useRef, useState } from 'react';
import type { IModal } from '../../utils/interfaces';
import { createPortal } from 'react-dom';
import CloseIcon from '@mui/icons-material/Close';

let activeModalCount = 0;
const MODAL_TRANSITION_MS = 150;

export default function Modal({
  isOpen,
  onClose,
  children,
  variant = 'center',
  showCloseButton = false,
}: IModal) {
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  const onCloseRef = useRef(onClose);

  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setIsMounted(true);
    } else {
      setIsVisible(false);
    }
  }

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      let innerRafId = 0;
      const outerRafId = requestAnimationFrame(() => {
        innerRafId = requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });

      return () => {
        cancelAnimationFrame(outerRafId);
        cancelAnimationFrame(innerRafId);
      };
    }

    if (!isMounted) return;

    const closeTimer = window.setTimeout(() => {
      setIsMounted(false);
    }, MODAL_TRANSITION_MS);

    return () => {
      window.clearTimeout(closeTimer);
    };
  }, [isOpen, isMounted]);

  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };

    document.addEventListener('keydown', handleEscape);
    activeModalCount += 1;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleEscape);
      activeModalCount = Math.max(0, activeModalCount - 1);
      if (activeModalCount === 0) {
        document.body.style.overflow = '';
      }
    };
  }, [isOpen]);

  if (!isMounted) return null;

  const isCenter = variant === 'center';

  return createPortal(
    <div
      className={`fixed inset-0 z-1000 flex ${
        isCenter
          ? 'items-center justify-center p-4 bg-overlay backdrop-blur-xs'
          : 'items-end sm:items-center justify-center p-0 sm:p-4 bg-overlay backdrop-blur-xs'
      } transition-opacity duration-150 ease-out ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      onClick={isOpen ? onClose : undefined}
    >
      <div
        className={`relative flex flex-col bg-surface text-text-primary border border-border overflow-hidden transition-all duration-150 ease-[cubic-bezier(0.16, 0.91, 0.41, 1.01)] ${
          isCenter
            ? `w-fit h-fit max-h-[90vh] max-w-2xl min-w-70 sm:min-w-85 rounded-2xl shadow-2xl m-4 ${
                isVisible ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 translate-y-1'
              }`
            : `max-h-[95vh] w-full sm:max-w-xl sm:rounded-2xl sm:shadow-2xl rounded-t-3xl pb-[env(safe-area-inset-bottom)] ${
                isVisible
                  ? 'translate-y-0 sm:scale-100'
                  : 'translate-y-4 sm:translate-y-1 sm:scale-95'
              }`
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {showCloseButton && (
          <button
            className="absolute z-10 right-4 top-3 flex h-7 w-7 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-surface-muted hover:text-text-primary cursor-pointer"
            onClick={onClose}
            aria-label="Close modal"
          >
            <CloseIcon fontSize="small" />
          </button>
        )}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden p-1.5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
