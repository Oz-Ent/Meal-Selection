import type { TastePersonality } from '../../../api/Services/TasteProfileServices';
import LoyaltyBadgeImg from '../../../assets/recap/Loyalty.webp';
import ExplorerBadgeImg from '../../../assets/recap/ExplorerProfile.webp';
import BalancedBadgeImg from '../../../assets/recap/BalancedBadge.webp';
import LoyalistBadgeImg from '../../../assets/recap/Loyalist2Badge.webp';
import ProteinLoverBadgeImg from '../../../assets/recap/ProteinLoverBadge.webp';
import SpiceChaserBadgeImg from '../../../assets/recap/SpiceMeter.webp';
import HeavyEaterBadgeImg from '../../../assets/recap/HeavyEaterBadge.webp';
import { PERSONALITY_COLORS, normalizePersonalityKey } from '../recapUtils';

export interface PersonalityBadgeMeta {
  label: string;
  image: string;
  color: string;
}

export function getPersonalityBadgeMeta(
  personality?: TastePersonality | string | number | null,
): PersonalityBadgeMeta {
  const normalized = normalizePersonalityKey(personality);
  switch (normalized) {
    case 'LOYALIST':
      return {
        label: 'The Loyalist',
        image: LoyalistBadgeImg,
        color: PERSONALITY_COLORS.LOYALIST,
      };
    case 'EXPLORER':
    case 'ADVENTUROUS':
      return {
        label: 'Explorer',
        image: ExplorerBadgeImg,
        color: PERSONALITY_COLORS.EXPLORER,
      };
    case 'BALANCED':
      return {
        label: 'Balanced',
        image: BalancedBadgeImg,
        color: PERSONALITY_COLORS.BALANCED,
      };
    case 'SPICE_CHASER':
      return {
        label: 'Spice Chaser',
        image: SpiceChaserBadgeImg,
        color: PERSONALITY_COLORS.SPICE_CHASER,
      };
    case 'PROTEIN_LOVER':
      return {
        label: 'Protein Lover',
        image: ProteinLoverBadgeImg,
        color: PERSONALITY_COLORS.PROTEIN_LOVER,
      };
    case 'HEALTH_CONSCIOUS':
      return {
        label: 'Health Conscious',
        image: LoyaltyBadgeImg,
        color: PERSONALITY_COLORS.HEALTH_CONSCIOUS,
      };
    case 'HEAVY_EATER':
      return {
        label: 'Heavy Eater',
        image: HeavyEaterBadgeImg,
        color: PERSONALITY_COLORS.HEAVY_EATER,
      };
    case 'COMFORT_SEEKER':
      return {
        label: 'Comfort Seeker',
        image: BalancedBadgeImg,
        color: PERSONALITY_COLORS.COMFORT_SEEKER,
      };
    default:
      return {
        label: 'Taste Personality',
        image: LoyaltyBadgeImg,
        color: PERSONALITY_COLORS.LOYALIST,
      };
  }
}
