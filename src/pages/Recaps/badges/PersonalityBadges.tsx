import type { TastePersonality } from '../../../api/Services/TasteProfileServices';
import LoyaltyBadgeImg from '../../../assets/recap/Loyalty.webp';
import { getPersonalityMainColor } from '../recapUtils';
import { getPersonalityBadgeMeta } from './personalityBadgeMeta';

export interface PersonalityBadgeProps {
  /** Personality type code (e.g. "LOYALIST", "EXPLORER") or title/name */
  personality?: TastePersonality | string | number | null;
  className?: string;
  primaryColor?: string;
}

/**
 * PersonalityBadges component: returns a different badge graphic based on the
 * personality submitted via an internal switch-case.
 *
 * Rewritten main color mapping:
 * - Explorer: blue (#0284c7)
 * - Spice Chaser: red (#dc2626)
 * - Loyalist: gold (#E7B766)
 * - Health Conscious: red (#dc2626)
 * - Heavy Eater: green (#16a34a)
 * - Protein Lover: green (#16a34a)
 * - Comfort Seeker: blue (#0284c7)
 * - Balanced: blue (#0284c7)
 */
export function PersonalityBadges({
  personality,
  className = '',
  primaryColor,
}: PersonalityBadgeProps) {
  const mainColor = primaryColor || getPersonalityMainColor(personality);
  const badge = getPersonalityBadgeMeta(personality);

  return (
    <div
      data-testid="recap-personality-badge"
      data-personality-color={mainColor}
      className={`relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center select-none ${className}`}
    >
      {/* Subtle ambient glow matching the personality's main color */}
      <div
        className="absolute inset-0 rounded-full opacity-25 blur-xl pointer-events-none transition-colors duration-500"
        style={{ backgroundColor: mainColor }}
      />
      <img
        src={badge.image || LoyaltyBadgeImg}
        alt={badge.label}
        className="relative h-full w-full object-contain pointer-events-none drop-shadow-md"
      />
    </div>
  );
}

export default PersonalityBadges;
