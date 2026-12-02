import type { TastePersonality } from '../../../api/Services/TasteProfileServices';
import LoyaltyBadgeImg from '../../../assets/recap/Loyalty.webp';
import ExplorerBadgeImg from '../../../assets/recap/ExplorerProfile.webp';
import BalancedBadgeImg from '../../../assets/recap/BalancedBadge.webp';
import LoyalistBadgeImg from '../../../assets/recap/Loyalist2Badge.webp';
import ProteinLoverBadgeImg from '../../../assets/recap/ProteinLoverBadge.webp';
import SpiceChaserBadgeImg from '../../../assets/recap/SpiceMeter.webp';
import HeavyEaterBadgeImg from '../../../assets/recap/HeavyEaterBadge.webp';
import {
  PERSONALITY_COLORS,
  getPersonalityMainColor,
  getPersonalityTheme,
  normalizePersonalityKey,
} from '../recapUtils';

export { PERSONALITY_COLORS, getPersonalityMainColor, getPersonalityTheme, normalizePersonalityKey };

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
 * - Comfort Seeker: purple (#7c3aed)
 * - Balanced: blue (#0284c7)
 */
export function PersonalityBadges({
  personality,
  className = '',
  primaryColor,
}: PersonalityBadgeProps) {
  const normalized = normalizePersonalityKey(personality);
  const mainColor = primaryColor || getPersonalityMainColor(personality);

  const renderBadgeContent = () => {
    switch (normalized) {
      case 'LOYALIST':
        return {
          label: 'The Loyalist',
          image: LoyalistBadgeImg,
          color: PERSONALITY_COLORS.LOYALIST, // gold
        };

      case 'EXPLORER':
        return {
          label: 'Explorer',
          image: ExplorerBadgeImg,
          color: PERSONALITY_COLORS.EXPLORER, // blue
        };

      case 'BALANCED':
        return {
          label: 'Balanced',
          image: BalancedBadgeImg,
          color: PERSONALITY_COLORS.BALANCED, // blue
        };

      case 'SPICE_CHASER':
        return {
          label: 'Spice Chaser',
          image: SpiceChaserBadgeImg,
          color: PERSONALITY_COLORS.SPICE_CHASER, // red
        };

      case 'PROTEIN_LOVER':
        return {
          label: 'Protein Lover',
          image: ProteinLoverBadgeImg,
          color: PERSONALITY_COLORS.PROTEIN_LOVER, // green
        };

      case 'HEALTH_CONSCIOUS':
        return {
          label: 'Health Conscious',
          image: LoyaltyBadgeImg,
          color: PERSONALITY_COLORS.HEALTH_CONSCIOUS, // red
        };

      case 'HEAVY_EATER':
        return {
          label: 'Heavy Eater',
          image: HeavyEaterBadgeImg,
          color: PERSONALITY_COLORS.HEAVY_EATER, // green
        };

      case 'COMFORT_SEEKER':
        return {
          label: 'Comfort Seeker',
          image: LoyaltyBadgeImg,
          color: PERSONALITY_COLORS.COMFORT_SEEKER, // purple
        };

      default:
        return {
          label: 'Taste Personality',
          image: LoyaltyBadgeImg,
          color: PERSONALITY_COLORS.LOYALIST, // gold fallback
        };
    }
  };

  const badge = renderBadgeContent();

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
