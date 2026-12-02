import type { ReactNode } from 'react';
import GoldRingImg from '../../../assets/recap/GoldRing.webp';

export interface TopMealBadgeProps {
  imageUrl?: string | null;
  alt?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * TopMealBadge component: displays the top meal's image framed by a gold ring
 * graphic (GoldRing.webp), with the image placed directly on top, inset, and perfectly centered.
 * Uses exact fieldKey `imageUrl` without fallback graphics.
 */
export function TopMealBadge({
  imageUrl,
  alt = 'Top Meal',
  className = '',
  children,
}: TopMealBadgeProps) {
  return (
    <div
      data-testid="recap-top-meal-badge"
      className={`relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center select-none ${className}`}
    >
      {/* Gold Ring Frame */}
      <img
        src={GoldRingImg}
        alt="Gold Ring Frame"
        className="h-full w-full object-contain pointer-events-none drop-shadow-md select-none"
      />

      {/* Top Meal image placed directly on top inset, perfectly centered */}
      {(children || imageUrl) && (
        <div
          data-testid="recap-top-meal-image-container"
          className="absolute inset-[6%] flex items-center justify-center overflow-hidden rounded-full shadow-inner"
        >
          {children ? (
            children
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt={alt}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

export default TopMealBadge;
