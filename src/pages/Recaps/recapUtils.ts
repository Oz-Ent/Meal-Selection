import type {
  RecapCardCategory,
  RecapStatBase,
  TastePersonality,
} from '../../api/Services/TasteProfileServices';

export interface RecapCardTheme {
  gradient: string;
  badgeBg: string;
  label: string;
  /** Primary accent color from original theme (e.g. #00633d) for top-down blend */
  primaryColor?: string;
  /** Top-to-bottom gradient fading from the category's theme color down to the card surface color */
  blendGradient?: string;
}

/**
 * Main color definitions for each taste personality:
 * - Explorer: blue
 * - Spice Chaser: red
 * - Loyalist: gold
 * - Health Conscious: red
 * - Heavy Eater: green
 * - Protein Lover: green
 * - Comfort Seeker: purple
 * - Balanced: blue
 */
export const PERSONALITY_COLORS = {
  EXPLORER: '#0284c7', // blue
  SPICE_CHASER: '#dc2626', // red
  LOYALIST: '#E7B766', // gold
  HEALTH_CONSCIOUS: '#dc2626', // red
  HEAVY_EATER: '#16a34a', // green
  PROTEIN_LOVER: '#16a34a', // green
  COMFORT_SEEKER: '#7c3aed', // purple
  BALANCED: '#0284c7', // blue
} as const;

export function normalizePersonalityKey(personality?: TastePersonality | string | number | null): string {
  return (personality !== null && personality !== undefined ? String(personality) : '')
    .trim()
    .toUpperCase()
    .replace(/^THE\s+/, '')
    .replace(/\s+/g, '_');
}

export function getPersonalityMainColor(personality?: TastePersonality | string | number | null): string {
  const key = normalizePersonalityKey(personality);
  switch (key) {
    case 'EXPLORER':
    case 'ADVENTUROUS':
      return PERSONALITY_COLORS.EXPLORER;
    case 'SPICE_CHASER':
      return PERSONALITY_COLORS.SPICE_CHASER;
    case 'LOYALIST':
      return PERSONALITY_COLORS.LOYALIST;
    case 'HEALTH_CONSCIOUS':
      return PERSONALITY_COLORS.HEALTH_CONSCIOUS;
    case 'HEAVY_EATER':
      return PERSONALITY_COLORS.HEAVY_EATER;
    case 'PROTEIN_LOVER':
      return PERSONALITY_COLORS.PROTEIN_LOVER;
    case 'COMFORT_SEEKER':
      return PERSONALITY_COLORS.COMFORT_SEEKER;
    case 'BALANCED':
      return PERSONALITY_COLORS.BALANCED;
    default:
      return PERSONALITY_COLORS.LOYALIST;
  }
}

export function getPersonalityTheme(personality?: TastePersonality | string | number | null): RecapCardTheme {
  const key = normalizePersonalityKey(personality);
  switch (key) {
    case 'EXPLORER':
    case 'ADVENTUROUS':
      return {
        gradient: 'from-[#0369a1] via-[#0284c7] to-[#0c4a6e]',
        blendGradient:
          'from-[#0284c7]/25 via-surface/80 to-surface dark:from-[#0284c7]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-sky-800 dark:text-sky-100',
        label: 'Explorer',
        primaryColor: PERSONALITY_COLORS.EXPLORER,
      };

    case 'SPICE_CHASER':
      return {
        gradient: 'from-[#b91c1c] via-[#dc2626] to-[#7f1d1d]',
        blendGradient:
          'from-[#dc2626]/25 via-surface/80 to-surface dark:from-[#dc2626]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-red-800 dark:text-red-100',
        label: 'Spice Chaser',
        primaryColor: PERSONALITY_COLORS.SPICE_CHASER,
      };

    case 'LOYALIST':
      return {
        gradient: 'from-[#b45309] via-[#E7B766] to-[#78350f]',
        blendGradient:
          'from-[#E7B766]/25 via-surface/80 to-surface dark:from-[#E7B766]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-amber-800 dark:text-amber-100',
        label: 'The Loyalist',
        primaryColor: PERSONALITY_COLORS.LOYALIST,
      };

    case 'HEALTH_CONSCIOUS':
      return {
        gradient: 'from-[#991b1b] via-[#dc2626] to-[#7f1d1d]',
        blendGradient:
          'from-[#dc2626]/25 via-surface/80 to-surface dark:from-[#dc2626]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-red-800 dark:text-red-100',
        label: 'Health Conscious',
        primaryColor: PERSONALITY_COLORS.HEALTH_CONSCIOUS,
      };

    case 'HEAVY_EATER':
      return {
        gradient: 'from-[#15803d] via-[#16a34a] to-[#14532d]',
        blendGradient:
          'from-[#16a34a]/25 via-surface/80 to-surface dark:from-[#16a34a]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-green-800 dark:text-green-100',
        label: 'Heavy Eater',
        primaryColor: PERSONALITY_COLORS.HEAVY_EATER,
      };

    case 'PROTEIN_LOVER':
      return {
        gradient: 'from-[#047857] via-[#10b981] to-[#064e3b]',
        blendGradient:
          'from-[#16a34a]/25 via-surface/80 to-surface dark:from-[#16a34a]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-emerald-800 dark:text-emerald-100',
        label: 'Protein Lover',
        primaryColor: PERSONALITY_COLORS.PROTEIN_LOVER,
      };

    case 'COMFORT_SEEKER':
      return {
        gradient: 'from-[#6d28d9] via-[#7c3aed] to-[#4c1d95]',
        blendGradient:
          'from-[#7c3aed]/25 via-surface/80 to-surface dark:from-[#7c3aed]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-purple-800 dark:text-purple-100',
        label: 'Comfort Seeker',
        primaryColor: PERSONALITY_COLORS.COMFORT_SEEKER,
      };

    case 'BALANCED':
      return {
        gradient: 'from-[#0369a1] via-[#0284c7] to-[#0c4a6e]',
        blendGradient:
          'from-[#0284c7]/25 via-surface/80 to-surface dark:from-[#0284c7]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-sky-800 dark:text-sky-100',
        label: 'Balanced',
        primaryColor: PERSONALITY_COLORS.BALANCED,
      };

    default:
      return {
        gradient: 'from-[#b45309] via-[#E7B766] to-[#78350f]',
        blendGradient:
          'from-[#E7B766]/25 via-surface/80 to-surface dark:from-[#E7B766]/35 dark:via-surface/90 dark:to-surface',
        badgeBg: 'text-amber-800 dark:text-amber-100',
        label: 'Taste Personality',
        primaryColor: PERSONALITY_COLORS.LOYALIST,
      };
  }
}

export const CATEGORY_THEMES: Record<RecapCardCategory, RecapCardTheme> = {
  OVERVIEW: {
    gradient: 'from-[#00633d] via-[#0d8a5e] to-[#134e4a]',
    blendGradient: 'from-[#00633d]/25 via-surface/80 to-surface dark:from-[#00633d]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-emerald-800 dark:text-emerald-100',
    label: 'Overview',
    primaryColor: '#00633d',
  },
  PERSONALITY: {
    gradient: 'from-[#4f46e5] via-[#6366f1] to-[#312e81]',
    blendGradient: 'from-[#4f46e5]/25 via-surface/80 to-surface dark:from-[#4f46e5]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-indigo-800 dark:text-indigo-100',
    label: 'Taste Personality',
    primaryColor: '#4f46e5',
  },
  PERSONALITY_MAP: {
    gradient: 'from-[#4f46e5] via-[#6366f1] to-[#312e81]',
    blendGradient: 'from-[#4f46e5]/25 via-surface/80 to-surface dark:from-[#4f46e5]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-indigo-800 dark:text-indigo-100',
    label: 'Office Palate Map',
    primaryColor: '#4f46e5',
  },
  TOP_MEAL: {
    gradient: 'from-[#b45309] via-[#d97706] to-[#78350f]',
    blendGradient: 'from-[#b45309]/25 via-surface/80 to-surface dark:from-[#b45309]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-amber-800 dark:text-amber-100',
    label: 'Top Meal',
    primaryColor: '#b45309',
  },
  OFFICE_CROWN: {
    gradient: 'from-[#b45309] via-[#E7B766] to-[#78350f]',
    blendGradient: 'from-[#E7B766]/25 via-surface/80 to-surface dark:from-[#E7B766]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-amber-800 dark:text-amber-100',
    label: 'Office Crown',
    primaryColor: '#E7B766',
  },
  PROTEIN_CHAMPION: {
    gradient: 'from-[#047857] via-[#10b981] to-[#064e3b]',
    blendGradient: 'from-[#16a34a]/25 via-surface/80 to-surface dark:from-[#16a34a]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-emerald-800 dark:text-emerald-100',
    label: 'Protein Champion',
    primaryColor: '#16a34a',
  },
  CONTRARIAN: {
    gradient: 'from-[#0f766e] via-[#14b8a6] to-[#134e4a]',
    blendGradient: 'from-[#0f766e]/25 via-surface/80 to-surface dark:from-[#0f766e]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-teal-800 dark:text-teal-100',
    label: 'Hidden Gem',
    primaryColor: '#0f766e',
  },
  LOYALTY: {
    gradient: 'from-[#be123c] via-[#e11d48] to-[#881337]',
    blendGradient: 'from-[#be123c]/25 via-surface/80 to-surface dark:from-[#be123c]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-rose-800 dark:text-rose-100',
    label: 'Meal Loyalty',
    primaryColor: '#be123c',
  },
  EXPLORER: {
    gradient: 'from-[#0369a1] via-[#0284c7] to-[#0c4a6e]',
    blendGradient: 'from-[#0369a1]/25 via-surface/80 to-surface dark:from-[#0369a1]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-sky-800 dark:text-sky-100',
    label: 'Menu Explorer',
    primaryColor: '#0369a1',
  },
  SWALLOW: {
    gradient: 'from-[#15803d] via-[#16a34a] to-[#14532d]',
    blendGradient: 'from-[#15803d]/25 via-surface/80 to-surface dark:from-[#15803d]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-green-800 dark:text-green-100',
    label: 'Swallow Champion',
    primaryColor: '#15803d',
  },
  SPICE: {
    gradient: 'from-[#b91c1c] via-[#dc2626] to-[#7f1d1d]',
    blendGradient: 'from-[#b91c1c]/25 via-surface/80 to-surface dark:from-[#b91c1c]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-red-800 dark:text-red-100',
    label: 'Spice Level',
    primaryColor: '#b91c1c',
  },
  TASTE_TWIN: {
    gradient: 'from-[#6d28d9] via-[#7c3aed] to-[#4c1d95]',
    blendGradient: 'from-[#6d28d9]/25 via-surface/80 to-surface dark:from-[#6d28d9]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-violet-800 dark:text-violet-100',
    label: 'Taste Twin',
    primaryColor: '#6d28d9',
  },
  TASTE_OPPOSITE: {
    gradient: 'from-[#c2410c] via-[#ea580c] to-[#7c2d12]',
    blendGradient: 'from-[#c2410c]/25 via-surface/80 to-surface dark:from-[#c2410c]/35 dark:via-surface/90 dark:to-surface',
    badgeBg: 'text-orange-800 dark:text-orange-100',
    label: 'Palate Opposite',
    primaryColor: '#c2410c',
  },
};

export interface RankBadgeMeta {
  isFirstPlace: boolean;
  isTopThree: boolean;
  label: string;
  subLabel: string;
}

export function getRankBadgeMeta(
  stat: Pick<RecapStatBase, 'rank' | 'totalParticipants'>,
): RankBadgeMeta | null {
  if (stat.rank === null) return null;

  const isFirstPlace = stat.rank === 1;
  const isTopThree = stat.rank <= 3;

  if (isFirstPlace) {
    return {
      isFirstPlace: true,
      isTopThree: true,
      label: '#1 in the Office',
      subLabel:
        stat.totalParticipants > 0 ? `Ranked #1 of ${stat.totalParticipants}` : 'Ranked #1',
    };
  }

  return {
    isFirstPlace: false,
    isTopThree,
    label: isTopThree
      ? `Top 3 (#${stat.rank} of ${stat.totalParticipants})`
      : `#${stat.rank} of ${stat.totalParticipants}`,
    subLabel: `Ranked #${stat.rank} of ${stat.totalParticipants}`,
  };
}
