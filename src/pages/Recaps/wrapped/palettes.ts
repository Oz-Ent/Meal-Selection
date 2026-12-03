import type { RecapCardCategory } from '../../../api/Services/TasteProfileServices';

/**
 * Food-market palette: plantain yellow, pepper red, palm-oil orange, leaf green, kente gold.
 * Each scene owns its colours so the story feels like it changes rooms.
 */
export interface ScenePalette {
  bg: string;
  ink: string;
  accent: string;
  muted: string;
  /** Colours for the woven band at the top/bottom of the scene */
  weave: [string, string, string, string];
}

export const BRAND = {
  green: '#00633d',
  deepGreen: '#06281b',
  gold: '#E7B766',
  plantain: '#FFC93C',
  pepper: '#E4572E',
  leaf: '#00A36C',
  cream: '#F7F3E8',
  night: '#0A0A0A',
} as const;

const DEFAULT_WEAVE: ScenePalette['weave'] = [
  BRAND.plantain,
  BRAND.pepper,
  BRAND.leaf,
  BRAND.night,
];

export const INTRO_PALETTE: ScenePalette = {
  bg: BRAND.deepGreen,
  ink: BRAND.cream,
  accent: BRAND.plantain,
  muted: 'rgba(247, 243, 232, 0.65)',
  weave: DEFAULT_WEAVE,
};

export const FINALE_PALETTE: ScenePalette = {
  bg: '#0B0B0B',
  ink: BRAND.cream,
  accent: BRAND.gold,
  muted: 'rgba(247, 243, 232, 0.6)',
  weave: [BRAND.gold, BRAND.pepper, BRAND.leaf, '#0B0B0B'],
};

export const CATEGORY_PALETTES: Record<RecapCardCategory, ScenePalette> = {
  OVERVIEW: {
    bg: BRAND.plantain,
    ink: '#1B1405',
    accent: BRAND.pepper,
    muted: 'rgba(27, 20, 5, 0.65)',
    weave: [BRAND.pepper, '#1B1405', BRAND.leaf, '#FFF3C4'],
  },
  PERSONALITY: {
    bg: '#0E0B1F',
    ink: '#F5F3FF',
    accent: '#A78BFA',
    muted: 'rgba(245, 243, 255, 0.62)',
    weave: ['#A78BFA', BRAND.plantain, '#F472B6', '#0E0B1F'],
  },
  PERSONALITY_MAP: {
    bg: '#120F2E',
    ink: '#EEF2FF',
    accent: '#A78BFA',
    muted: 'rgba(238, 242, 255, 0.6)',
    weave: ['#A78BFA', '#38BDF8', BRAND.plantain, '#120F2E'],
  },
  TOP_MEAL: {
    bg: BRAND.pepper,
    ink: '#FFF5E6',
    accent: BRAND.plantain,
    muted: 'rgba(255, 245, 230, 0.75)',
    weave: [BRAND.plantain, '#7A1F0E', BRAND.leaf, '#FFF5E6'],
  },
  OFFICE_CROWN: {
    bg: '#17110A',
    ink: '#FFF8E7',
    accent: BRAND.gold,
    muted: 'rgba(255, 248, 231, 0.6)',
    weave: [BRAND.gold, '#7C2D12', BRAND.gold, '#17110A'],
  },
  PROTEIN_CHAMPION: {
    bg: '#F2E8D5',
    ink: '#2B1A0E',
    accent: '#B0413E',
    muted: 'rgba(43, 26, 14, 0.62)',
    weave: ['#B0413E', '#2B1A0E', BRAND.plantain, '#F2E8D5'],
  },
  CONTRARIAN: {
    bg: '#030807',
    ink: '#ECFEFF',
    accent: '#2DD4BF',
    muted: 'rgba(236, 254, 255, 0.55)',
    weave: ['#2DD4BF', '#030807', '#2DD4BF', '#134E4A'],
  },
  LOYALTY: {
    bg: '#9F1239',
    ink: '#FFE4EC',
    accent: BRAND.plantain,
    muted: 'rgba(255, 228, 236, 0.72)',
    weave: [BRAND.plantain, '#4C0519', '#FDA4AF', '#9F1239'],
  },
  EXPLORER: {
    bg: '#0B3B5C',
    ink: '#F0F9FF',
    accent: '#7DD3FC',
    muted: 'rgba(240, 249, 255, 0.65)',
    weave: ['#7DD3FC', BRAND.plantain, '#082F49', '#F0F9FF'],
  },
  SWALLOW: {
    bg: '#1F4D2B',
    ink: '#F3EEDC',
    accent: '#E8D9A8',
    muted: 'rgba(243, 238, 220, 0.66)',
    weave: ['#E8D9A8', '#0F2A17', BRAND.plantain, '#1F4D2B'],
  },
  SPICE: {
    bg: '#1A0505',
    ink: '#FFF1EC',
    accent: '#FF3B1F',
    muted: 'rgba(255, 241, 236, 0.6)',
    weave: ['#FF3B1F', BRAND.plantain, '#7F1D1D', '#1A0505'],
  },
  TASTE_TWIN: {
    bg: '#2E1065',
    ink: '#FAF5FF',
    accent: '#F0ABFC',
    muted: 'rgba(250, 245, 255, 0.65)',
    weave: ['#F0ABFC', BRAND.plantain, '#7C3AED', '#2E1065'],
  },
  TASTE_OPPOSITE: {
    bg: '#111827',
    ink: '#FFFFFF',
    accent: '#FB923C',
    muted: 'rgba(255, 255, 255, 0.65)',
    weave: ['#FB923C', '#1E3A8A', '#FB923C', '#1E3A8A'],
  },
};

export function getCategoryPalette(category: RecapCardCategory): ScenePalette {
  return CATEGORY_PALETTES[category] ?? INTRO_PALETTE;
}

/** Rooms for the history-powered scenes */
export const INSIGHT_PALETTES = {
  'plate-wall': {
    bg: '#FFF3DC',
    ink: '#2A1606',
    accent: '#E4572E',
    muted: 'rgba(42, 22, 6, 0.62)',
    weave: [BRAND.pepper, '#2A1606', BRAND.leaf, BRAND.plantain],
  },
  'this-or-that': {
    bg: '#0F172A',
    ink: '#F8FAFC',
    accent: BRAND.plantain,
    muted: 'rgba(248, 250, 252, 0.62)',
    weave: [BRAND.plantain, '#38BDF8', BRAND.pepper, '#0F172A'],
  },
  weekdays: {
    bg: '#004D30',
    ink: '#F4FFF8',
    accent: BRAND.plantain,
    muted: 'rgba(244, 255, 248, 0.66)',
    weave: [BRAND.plantain, BRAND.pepper, '#00331F', '#F4FFF8'],
  },
  calendar: {
    bg: '#14101F',
    ink: '#F7F3E8',
    accent: '#34D399',
    muted: 'rgba(247, 243, 232, 0.58)',
    weave: ['#34D399', BRAND.plantain, '#6D28D9', '#14101F'],
  },
  fuel: {
    bg: '#FF6B1A',
    ink: '#1F0A00',
    accent: '#FFF1C1',
    muted: 'rgba(31, 10, 0, 0.66)',
    weave: ['#1F0A00', BRAND.plantain, '#B91C1C', '#FFF1C1'],
  },
  'first-last': {
    bg: '#0B1D3A',
    ink: '#F0F6FF',
    accent: '#FDBA74',
    muted: 'rgba(240, 246, 255, 0.62)',
    weave: ['#FDBA74', '#60A5FA', BRAND.plantain, '#0B1D3A'],
  },
} satisfies Record<string, ScenePalette>;
