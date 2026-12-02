import type { ReactNode } from 'react';
import type {
  RecapCardCategory,
  RecapPersonalityCohortItem,
  RecapSlideCard,
  RecapTasteTwinMetadata,
  RecapTopMealItem,
} from '../../api/Services/TasteProfileServices';
import {
  CATEGORY_THEMES,
  getPersonalityTheme,
  type RecapCardTheme,
} from './recapUtils';
import LoyaltyBadgeImg from '../../assets/recap/Loyalty.webp';
import SpiceMeterBadgeImg from '../../assets/recap/SpiceMeter.webp';
import ExplorerBadgeImg from '../../assets/recap/ExplorerProfile.webp';
import SwallowProfileBadgeImg from '../../assets/recap/SwallowProfileBadge.webp';
import { OverviewBadge } from './badges/OverviewBadge';
import { TasteTwinBadge } from './badges/TasteTwinBadge';
import { PersonalityBadges } from './badges/PersonalityBadges';
import { TopMealBadge } from './badges/TopMealBadge';

export { OverviewBadge, TasteTwinBadge, PersonalityBadges, TopMealBadge };

export const CATEGORY_BADGE_IMAGES: Partial<Record<RecapCardCategory, string>> = {
  LOYALTY: LoyaltyBadgeImg,
  SPICE: SpiceMeterBadgeImg,
  EXPLORER: ExplorerBadgeImg,
  SWALLOW: SwallowProfileBadgeImg,
  OFFICE_CROWN: LoyaltyBadgeImg,
  PROTEIN_CHAMPION: LoyaltyBadgeImg,
  CONTRARIAN: LoyaltyBadgeImg,
  TASTE_OPPOSITE: LoyaltyBadgeImg,
};

export interface RecapCardProps {
  slide: RecapSlideCard;
  isActive?: boolean;
  index?: number;
  totalSlides?: number;
  colors?: Partial<RecapCardTheme>;
  /** Optional custom badge image or ReactNode override for this card */
  badgeImage?: string | ReactNode;
}

export function RecapCard({
  slide,
  isActive = true,
  colors,
  badgeImage,
}: RecapCardProps) {
  const personalityCohort =
    slide.category === 'PERSONALITY' && Array.isArray(slide.metadata)
      ? (slide.metadata as RecapPersonalityCohortItem[])
      : [];
  const personalityKey =
    slide.category === 'PERSONALITY'
      ? personalityCohort.find((item) => item.isUser)?.type || slide.value || ''
      : null;
  const personalityTheme = personalityKey ? getPersonalityTheme(personalityKey) : null;
  const defaultTheme =
    personalityTheme || CATEGORY_THEMES[slide.category] || CATEGORY_THEMES.OVERVIEW;

  const theme: RecapCardTheme = {
    gradient: colors?.gradient || defaultTheme.gradient,
    blendGradient: colors?.blendGradient || defaultTheme.blendGradient,
    badgeBg: colors?.badgeBg || defaultTheme.badgeBg,
    label: colors?.label || (personalityTheme?.label ?? defaultTheme.label),
    primaryColor: colors?.primaryColor || defaultTheme.primaryColor,
  };

  const topMealsList =
    slide.category === 'TOP_MEAL' && Array.isArray(slide.metadata)
      ? (slide.metadata as RecapTopMealItem[])
      : [];

  // Render the central badge graphic using existing category/badge assets or Loyalty.webp for new badge slides
  const renderCentralBadge = () => {
    // 1. Explicit override passed as badgeImage
    if (badgeImage) {
      if (typeof badgeImage === 'string') {
        return (
          <div className="relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center">
            <img src={badgeImage} alt={`${theme.label} badge`} className="h-full w-full object-contain filter" />
          </div>
        );
      }
      return <>{badgeImage}</>;
    }

    // 2. Overview: Use OverviewBadge with gold [#E7B766FF] count overlay
    if (slide.category === 'OVERVIEW') {
      return <OverviewBadge mealsCount={slide.value} />;
    }

    // 3. Taste Twin: Use TasteTwinBadge with gold [#E7B766FF] initials from metadata.name
    if (slide.category === 'TASTE_TWIN') {
      const twinName =
        slide.metadata && !Array.isArray(slide.metadata)
          ? (slide.metadata as Partial<RecapTasteTwinMetadata>).name ?? null
          : null;
      return <TasteTwinBadge name={twinName} />;
    }

    // 4. Personality: Use PersonalityBadges component with internal switch-case
    if (slide.category === 'PERSONALITY') {
      return <PersonalityBadges personality={personalityKey} primaryColor={theme.primaryColor} />;
    }

    // 5. Top Meal: Use TopMealBadge component with gold ring and centered meal image from metadata array
    if (slide.category === 'TOP_MEAL') {
      const topMeal = topMealsList[0];
      return <TopMealBadge imageUrl={topMeal?.imageUrl ?? null} alt={topMeal?.name || slide.title} />;
    }

    // 6. Category illustrated images (existing + Loyalty.webp placeholder on new non-chart cards)
    const categoryImg = CATEGORY_BADGE_IMAGES[slide.category];
    if (categoryImg) {
      return (
        <div className="relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center">
          <img src={categoryImg} alt={`${theme.label} badge`} className="h-full w-full object-contain filter" />
        </div>
      );
    }

    // 7. Data/chart slides (e.g. PERSONALITY_MAP) stay blank for dedicated chart UI
    return null;
  };

  // Top-down gradient: blends from original theme color at the top down into the card surface color
  const backgroundClasses = colors?.gradient
    ? `bg-gradient-to-b ${colors.gradient} to-surface`
    : `bg-gradient-to-b ${theme.blendGradient || 'from-primary/20 via-surface/85 to-surface'}`;

  return (
    <article
      data-testid={`recap-slide-${slide.id}`}
      data-active={isActive ? 'true' : 'false'}
      className={`relative flex min-h-[460px] w-full flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface ${backgroundClasses} p-6 sm:p-8 text-text-primary shadow-xs transition-all duration-300 ease-out ${
        isActive ? 'scale-100 opacity-100' : 'scale-[0.93] opacity-75'
      }`}
    >
      {/* Polar Lines Rayburst Meeting in the Center (Repeated polar array overlay) */}
      <div
        aria-hidden="true"
        data-testid="recap-polar-rays"
        className="pointer-events-none absolute inset-0 recap-polar-rays mix-blend-overlay"
      />

      {/* Decorative Active White Diagonal Shimmer */}
      {isActive && (
        <span
          aria-hidden="true"
          data-testid="recap-active-shimmer"
          className="pointer-events-none absolute -inset-[100%] bg-gradient-to-r from-transparent via-white/35 dark:via-white/10 to-transparent animate-recap-shimmer-diagonal"
        />
      )}

      {/* Ambient Top Glow using original category primary accent */}
      <div
        aria-hidden="true"
        style={{ backgroundColor: theme.primaryColor || '#00633d' }}
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-56 w-72 rounded-full opacity-20 blur-3xl"
      />

      {/* Card Header: Category Badge */}
      <span
        className={`inline-flex items-center justify-center uppercase gap-1.5 text-xs font-semibold ${theme.badgeBg}`}
      >
        {theme.label}
      </span>

      {/* Card Center Content: Centered Trophy / Badge Visual & Text */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-between h-full text-center">
        {/* Top Centered Title & Subtitle */}
        <div className="py-2 max-w-md">
          <h2 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-text-primary">
            {slide.title}
          </h2>
          <p className="text-xs font-medium text-text-secondary">
            {slide.description}
          </p>
        </div>

        {/* Centered Graphic Badge Shield Container */}
        <div className="relative flex items-center justify-center">
          {/* Ambient Inner Glow */}
          <div
            aria-hidden="true"
            style={{ backgroundColor: theme.primaryColor || '#00633d' }}
            className="pointer-events-none absolute h-36 w-36 rounded-full opacity-25 blur-xl"
          />

          {renderCentralBadge()}
        </div>

        {/* Achievement Stat Counter */}
        <div className="space-y-0.5">
          {slide.value !== undefined && slide.value !== '' && (
            <p
              data-testid={isActive ? 'recap-slide-value' : `recap-slide-value-${slide.id}`}
              className="text-xl font-black tracking-tight text-text-primary"
            >
              {slide.value} {slide.unit}
            </p>
          )}
          {slide.subtitle && (
            <p className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              {slide.subtitle}
            </p>
          )}
        </div>

        {/* Contextual Top Meals details if TOP_MEAL */}
        {slide.category === 'TOP_MEAL' && topMealsList.length > 0 && (
          <div className="w-full max-w-md mt-1 space-y-1.5 rounded-2xl border border-border bg-surface/80 p-3 text-left shadow-2xs backdrop-blur-xs">
            {topMealsList.slice(0, 5).map((meal) => (
              <div key={meal.id} className="flex items-center justify-between gap-2 text-xs text-text-secondary">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="truncate font-medium text-text-primary">
                    {meal.name}
                  </span>
                </div>
                <span className="shrink-0 font-bold text-text-primary">{meal.count}</span>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* Card Footer: Progress Pill / Percentile */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-2 pt-3 text-xs text-text-secondary">
        <div className="flex flex-wrap items-center gap-2">
          {slide.percentile !== null &&
            slide.percentile !== undefined &&
            slide.category !== 'TASTE_TWIN' &&
            slide.category !== 'TASTE_OPPOSITE' && (
              <span className="rounded-lg bg-surface-muted border border-border px-2.5 py-1 font-semibold text-text-primary">
                {slide.category === 'PERSONALITY' || slide.category === 'PERSONALITY_MAP'
                  ? `${Math.round(slide.percentile)}% of the office`
                  : `Top ${Math.max(1, Math.round(slide.percentile))}% in the office`}
              </span>
            )}
        </div>
      </div>
    </article>
  );
}

export default RecapCard;
