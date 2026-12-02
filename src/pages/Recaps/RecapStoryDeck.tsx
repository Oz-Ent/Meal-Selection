import { useEffect, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import type { Swiper as SwiperType } from 'swiper';
import 'swiper/css';
import type {
  RecapCardCategory,
  RecapSlideCard,
} from '../../api/Services/TasteProfileServices';
import { RecapCard } from './RecapCard';
import type { RecapCardTheme } from './recapUtils';

export interface RecapStoryDeckProps {
  slides: RecapSlideCard[];
  activeSlideIndex: number;
  onSelectSlide: (index: number) => void;
  onSlideChange: (index: number) => void;
  onSwiperInit?: (swiper: SwiperType) => void;
  cardColors?: Partial<Record<RecapCardCategory, Partial<RecapCardTheme>>>;
  autoScrollDelay?: number;
  enableAutoScroll?: boolean;
}

export function RecapStoryDeck({
  slides,
  activeSlideIndex,
  onSelectSlide,
  onSlideChange,
  onSwiperInit,
  cardColors,
  autoScrollDelay = 4500,
  enableAutoScroll = true,
}: RecapStoryDeckProps) {
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!enableAutoScroll || isPaused || activeSlideIndex >= slides.length - 1) {
      return;
    }

    const timer = setTimeout(() => {
      onSelectSlide(activeSlideIndex + 1);
    }, autoScrollDelay);

    return () => clearTimeout(timer);
  }, [activeSlideIndex, slides.length, autoScrollDelay, enableAutoScroll, isPaused, onSelectSlide]);

  return (
    <section
      data-testid="recap-story-deck"
      className="flex w-full flex-col gap-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
    >
      {/* Segmented Story Progress Bars */}
      <div
        className="grid w-[50%] gap-1 mx-auto"
        style={{
          gridTemplateColumns: `repeat(${slides.length}, minmax(0, 1fr))`,
        }}
        role="tablist"
        aria-label="Recap story pages"
      >
        {slides.map((slide, idx) => {
          const isActive = idx === activeSlideIndex;
          const isPassed = idx < activeSlideIndex;
          return (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-label={`Slide ${idx + 1}: ${slide.title}`}
              data-testid={`recap-progress-segment-${idx}`}
              onClick={() => onSelectSlide(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                isActive
                  ? 'bg-primary scale-y-125'
                  : isPassed
                    ? 'bg-text-muted/30'
                    : 'bg-border hover:bg-text-muted/40'
              }`}
            />
          );
        })}
      </div>

      {/* Full-Width Swipable Non-Looping Peeking Story Cards Carousel */}
      <div className="-mx-4 sm:-mx-6 overflow-hidden py-1">
        <Swiper
          centeredSlides
          loop={false}
          slidesPerView={1.22}
          spaceBetween={12}
          initialSlide={activeSlideIndex}
          slideToClickedSlide
          grabCursor
          onSwiper={onSwiperInit}
          onSlideChange={(swiper: SwiperType) => onSlideChange(swiper.activeIndex)}
          className="w-full"
        >
          {slides.map((slide, idx) => (
            <SwiperSlide key={slide.id} className="!flex !h-auto">
              <RecapCard
                slide={slide}
                isActive={idx === activeSlideIndex}
                index={idx}
                totalSlides={slides.length}
                colors={cardColors?.[slide.category]}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </section>
  );
}

export default RecapStoryDeck;
