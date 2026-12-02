import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Swiper as SwiperType } from 'swiper';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { NavBar } from '../../components/NavBar/NavBar';
import { BottomNavbar } from '../../components/BottomNavbar/BottomNavbar';
import Button from '../../components/Button/Button';
import LoadingSpinner from '../../components/LoadingSpinner/LoadingSpinner';
import * as apiQueries from '../../api/useApiQueries';
import type { RecapCardCategory } from '../../api/Services/TasteProfileServices';
import { RecapStoryDeck } from './RecapStoryDeck';
import {
  CATEGORY_THEMES,
  getRankBadgeMeta,
  type RecapCardTheme,
} from './recapUtils';

export { RecapCard, type RecapCardProps } from './RecapCard';
export { RecapStoryDeck, type RecapStoryDeckProps } from './RecapStoryDeck';
export { CATEGORY_THEMES, getRankBadgeMeta, type RecapCardTheme };

export interface RecapsProps {
  cardColors?: Partial<Record<RecapCardCategory, Partial<RecapCardTheme>>>;
}

export function Recaps({ cardColors }: RecapsProps = {}) {
  const navigate = useNavigate();
  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const [selectedYear] = useState<number>(currentYear);
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const swiperRef = useRef<SwiperType | null>(null);

  const recapQuery =
    typeof apiQueries.useTasteProfileRecapQuery === 'function'
      ? apiQueries.useTasteProfileRecapQuery({ year: selectedYear })
      : undefined;

  const recapData = recapQuery?.data;
  const isLoading = Boolean(recapQuery?.isLoading);
  const isError = Boolean(recapQuery?.isError);

  const slides = useMemo(
    () =>
      Array.isArray(recapData?.cards)
        ? [...recapData.cards].sort((a, b) => a.slideOrder - b.slideOrder)
        : [],
    [recapData],
  );

  const safeSlideIndex =
    slides.length > 0 ? Math.min(activeSlideIndex, slides.length - 1) : 0;

  const goToSlide = (targetIndex: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, targetIndex));
    setActiveSlideIndex(clamped);
    swiperRef.current?.slideTo(clamped);
  };

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col bg-app-bg pb-28 text-text-primary font-sans">
      <NavBar title={`Taste Recap`} backUrl="/activities" />

      <div className="px-4 sm:px-6 h-full pt-4 flex-1 flex flex-col gap-5">
        {isLoading ? (
          <div
            data-testid="recap-loading"
            className="flex min-h-80 w-full flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-surface p-8 shadow-2xs"
            role="status"
          >
            <div className="h-9 w-9">
              <LoadingSpinner />
            </div>
            <p className="text-sm font-medium text-text-secondary">
              Generating your personalized taste recap...
            </p>
          </div>
        ) : isError || !recapData || slides.length === 0 ? (
          <div
            data-testid="recap-empty-state"
            className="mx-auto my-auto w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-2xs flex flex-col items-center gap-4"
          >
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary border border-primary/20">
              <Sparkles size={28} />
            </div>

            <div className="space-y-1.5">
              <h1 className="text-lg sm:text-xl font-bold text-text-primary">
                Recap Not Ready Yet
              </h1>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                Keep selecting your weekly meals to unlock your personalized Taste Profile Recap and office rankings!
              </p>
            </div>

            <div className="pt-2">
              <Button
                variant="primary"
                size="sm"
                icon={<ArrowLeft size={16} />}
                label="Back to Home"
                onClick={() => navigate('/activities')}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Top Mode Bar & User Summary */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 py-2">
              <div className='flex items-center flex-col w-full'>
                <h1 className="text-2xl font-bold text-text-primary">
                  What A Year You've Had
                </h1>
                <p className="text-sm font-semibold  text-text-secondary text-center w-[75%]">
                  Your {selectedYear} taste profile recap. Looking through the year under review
                </p>
              </div>
            </div>
              <RecapStoryDeck
                slides={slides}
                activeSlideIndex={safeSlideIndex}
                onSelectSlide={goToSlide}
                onSlideChange={setActiveSlideIndex}
                onSwiperInit={(swiper) => {
                  swiperRef.current = swiper;
                }}
                cardColors={cardColors}
              />
          </>
        )}
      </div>

      <BottomNavbar />
    </main>
  );
}

export default Recaps;
