import type { ReactNode } from 'react';

export type InitialsSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
export type InitialsRounded = 'full' | 'xl' | '2xl' | 'lg' | 'md' | 'none';
export type InitialsVariant = 'primary' | 'primary-light' | 'surface';

export interface InitialsProps {
  name?: string | null;
  initials?: string;
  size?: InitialsSize;
  rounded?: InitialsRounded;
  variant?: InitialsVariant;
  fallbackIcon?: ReactNode;
  className?: string;
}

const SIZE_CLASSES: Record<InitialsSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs sm:text-sm',
  md: 'h-10 w-10 text-xs sm:text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-20 w-20 sm:h-24 sm:w-24 text-xl sm:text-2xl',
  '2xl': 'h-28 w-28 text-3xl',
};

const ROUNDED_CLASSES: Record<InitialsRounded, string> = {
  full: 'rounded-full',
  xl: 'rounded-xl',
  '2xl': 'rounded-2xl',
  lg: 'rounded-lg',
  md: 'rounded-md',
  none: 'rounded-none',
};

const VARIANT_CLASSES: Record<InitialsVariant, string> = {
  primary: 'bg-primary text-white font-bold',
  'primary-light': 'bg-primary-light text-primary font-bold border border-primary/20',
  surface: 'bg-surface-muted text-text-primary font-bold border border-border',
};

export function extractInitials(name?: string | null, fallback = 'U'): string {
  if (!name || !name.trim()) return fallback;
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function Initials({
  name,
  initials,
  size = 'md',
  rounded = 'full',
  variant = 'primary',
  fallbackIcon,
  className = '',
}: InitialsProps) {
  const displayInitials = initials ?? (name ? extractInitials(name) : '');

  return (
    <div
      className={`flex shrink-0 items-center justify-center select-none ${SIZE_CLASSES[size]} ${ROUNDED_CLASSES[rounded]} ${VARIANT_CLASSES[variant]} ${className}`.trim()}
    >
      {displayInitials || fallbackIcon || 'U'}
    </div>
  );
}

export default Initials;
