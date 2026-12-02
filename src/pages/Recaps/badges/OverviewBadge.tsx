import type { ReactNode } from 'react';
import TotalMealsImg from  '../../../assets/recap/TotalMeals.webp';

export interface OverviewBadgeProps {
  mealsCount?: number | string;
  className?: string;
  children?: ReactNode;
}


export function OverviewBadge({
  mealsCount,
  className = '',
}: OverviewBadgeProps) {
  const displayCount = mealsCount !== undefined && mealsCount !== '' ? mealsCount : 0;

  return (
    <div
      data-testid="recap-overview-badge"
      className={`relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center select-none ${className}`}
    >
      <img
        src={TotalMealsImg}
        alt="Total Meals Selected"
        className="h-full w-full object-contain pointer-events-none drop-shadow-sm"
      />
      
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <span
          className="text-4xl font-black tracking-tight mix-blend-multiply text-center  text-shadow-[-1px_-1px_1px_rgba(0,0,0,0.4),_1px_1px_1px_rgba(255,255,255,0.8)]"
          style={{ color: '#267745ff' }}
        >
          {displayCount}
        </span>
      </div>
    </div>
  );
}

export default OverviewBadge;
