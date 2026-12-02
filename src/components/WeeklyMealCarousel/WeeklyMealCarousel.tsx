import { useState, useEffect } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import { Utensils } from 'lucide-react';
import UnavailableIcon from '../../assets/UnavailableIcon.webp';
import CalendarBadge from '../CalendarBadge/CalendarBadge';

export interface CarouselMealItem {
  day: string;
  dayName: string;
  mealName: string;
  imageUrl: string;
  hasSelection: boolean;
  isUnavailable: boolean;
  isHoliday: boolean;
  isToday: boolean;
}

export interface WeeklyMealCarouselProps {
  items?: CarouselMealItem[];
  defaultIndex?: number;
  onEdit?: (index: number) => void;
  isLoading?: boolean;
}

export interface CarouselCardProps {
  item: CarouselMealItem;
  label: string;
  day: string;
  index: number;
  isActive: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  onEdit?: (index: number) => void;
}

function CarouselCard({
  item,
  day,
  index,
  isActive,
  isFirst = false,
  isLast = false,
  onEdit,
}: CarouselCardProps) {
  const isStretchedFirst = isFirst && isActive;
  const isStretchedLast = isLast && isActive;

  const stretchClasses = isStretchedFirst
    ? 'w-[calc(100%+1.25rem)] -ml-5 sm:w-[calc(100%+1.75rem)] sm:-ml-7'
    : isStretchedLast
      ? 'w-[calc(100%+1.25rem)] sm:w-[calc(100%+1.75rem)]'
      : 'w-full';

  const renderVisualContent = () => {
    if (item.isHoliday) {
      return (
        <div className="w-[90%] flex items-center justify-center">
          <CalendarBadge date={item.dayName || item.day} />
        </div>
      );
    }
    if (item.isUnavailable) {
      return (
        <img
          src={UnavailableIcon}
          alt={item.mealName || 'Unavailable'}
          className="h-full w-full object-cover"
        />
      );
    }
    if (item.imageUrl) {
      return (
        <img
          src={item.imageUrl}
          alt={item.mealName || 'Meal'}
          className="h-full w-full object-cover"
        />
      );
    }
    return <Utensils size={40} className="text-text-muted" />;
  };

  return (
    <article
      onClick={() => onEdit?.(index)}
      data-testid={`carousel-card-${index}`}
      data-is-stretched={isStretchedFirst || isStretchedLast ? 'true' : 'false'}
      className={`group flex min-h-72 flex-col justify-between rounded-3xl border border-border bg-surface p-5 text-text-primary shadow-xs transition-all duration-300 ease-out cursor-pointer hover:shadow-md ${stretchClasses} ${
        isActive ? 'scale-100 opacity-100' : 'scale-[0.95] opacity-75'
      }`}
    >
      <div className="flex flex-1 items-center justify-center">
        <div
          className="relative flex h-50 w-50 items-center justify-center overflow-hidden rounded-full"
        >
          {renderVisualContent()}
        </div>
      </div>

      <div className="flex flex-col py-2 w-full text-center">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {day}
        </span>
        <span className="text-base text-center font-bold text-text-primary leading-snug line-clamp-2">
          {item.mealName}
        </span>
      </div>
    </article>
  );
}

export function WeeklyMealCarousel({
  items = [],
  defaultIndex = 0,
  onEdit,
}: WeeklyMealCarouselProps) {
  const initialIndex = items.length
    ? Math.min(Math.max(defaultIndex, 0), items.length - 1)
    : 0;
  const [activeIndex, setActiveIndex] = useState(initialIndex);

  useEffect(() => {
    setActiveIndex(initialIndex);
  }, [initialIndex]);

  if (items.length === 0) {
    return null;
  }

  const hasMultipleItems = items.length > 1;

  return (
    <section aria-label="Weekly meal selections" className="w-full overflow-hidden py-1">
      <Swiper
        centeredSlides
        loop={false}
        slidesPerView={1.22}
        spaceBetween={8}
        initialSlide={initialIndex}
        slideToClickedSlide
        grabCursor
        onSlideChange={(swiper: SwiperType) => setActiveIndex(swiper.activeIndex)}
        className="w-full !overflow-visible"
      >
        {items.map((item, index) => (
          <SwiperSlide key={`${item.dayName}-${index}`} className="!flex !h-auto">
            <CarouselCard
              item={item}
              day={item.day}
              index={index}
              label={item.mealName}
              isActive={activeIndex === index}
              isFirst={hasMultipleItems && index === 0}
              isLast={hasMultipleItems && index === items.length - 1}
              onEdit={onEdit}
            />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
}
