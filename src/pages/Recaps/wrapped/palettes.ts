import type { RecapCardCategory } from '../../../api/Services/TasteProfileServices';

/**
 * Food-market palette: plantain yellow, pepper red, palm-oil orange, leaf green, kente gold.
 * Every scene sits on the constant dark-grey canvas (#141416) with its own bottom-border gradient.
 */
export interface ScenePalette {
  bg: string;
  ink: string;
  accent: string;
  muted: string;
  /** Bottom-border gradient colours transitioning into black */
  gradient: string[];
  /** Colours for decorative accents / woven strips */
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
  darkBase: '#141416',
} as const;

const DEFAULT_WEAVE: ScenePalette['weave'] = [
  BRAND.plantain,
  BRAND.pepper,
  BRAND.leaf,
  BRAND.night,
];

export const INTRO_PALETTE: ScenePalette = {
  bg: BRAND.darkBase,
  ink: BRAND.cream,
  accent: BRAND.leaf,
  muted: 'rgba(247, 243, 232, 0.68)',
  gradient: [BRAND.green, BRAND.leaf, BRAND.plantain],
  weave: DEFAULT_WEAVE,
};

export const FINALE_PALETTE: ScenePalette = {
  bg: BRAND.darkBase,
  ink: BRAND.cream,
  accent: BRAND.cream,
  muted: 'rgba(247, 243, 232, 0.65)',
  gradient: ['#7928e2ff', BRAND.gold, BRAND.pepper],
  weave: [BRAND.gold, BRAND.pepper, BRAND.leaf, '#0B0B0B'],
};

export const CATEGORY_PALETTES: Record<RecapCardCategory, ScenePalette> = {
  OVERVIEW: {
    bg: BRAND.darkBase,
    ink: BRAND.cream,
    accent: BRAND.plantain,
    muted: 'rgba(247, 243, 232, 0.7)',
    gradient: ['#1D4ED8', '#3B82F6', '#60A5FA'],
    weave: [BRAND.pepper, '#1B1405', BRAND.leaf, '#FFF3C4'],
  },
  PERSONALITY: {
    bg: BRAND.darkBase,
    ink: '#FFFFFF',
    accent: '#FFFFFF',
    muted: '#A1A1AA',
    gradient: ['#71717A', '#D4D4D8', '#FFFFFF'],
    weave: ['#FFFFFF', '#D4D4D8', '#71717A', '#18181B'],
  },
  PERSONALITY_MAP: {
    bg: BRAND.darkBase,
    ink: '#F4F4F5',
    accent: '#D4D4D8',
    muted: 'rgba(244, 244, 245, 0.65)',
    gradient: ['#52525B', '#71717A', '#3F3F46'],
    weave: ['#71717A', '#A1A1AA', '#52525B', '#18181B'],
  },
  TOP_MEAL: {
    bg: BRAND.darkBase,
    ink: '#FFF8E7',
    accent: BRAND.gold,
    muted: 'rgba(255, 248, 231, 0.72)',
    gradient: ['#92400E', '#CA8A04', '#E7B766'],
    weave: [BRAND.gold, '#92400E', BRAND.plantain, '#FFF8E7'],
  },
  OFFICE_CROWN: {
    bg: BRAND.darkBase,
    ink: '#FFF8E7',
    accent: BRAND.gold,
    muted: 'rgba(255, 248, 231, 0.68)',
    gradient: ['#52525B', '#71717A', '#3F3F46'],
    weave: ['#71717A', '#A1A1AA', '#52525B', '#18181B'],
  },
  PROTEIN_CHAMPION: {
    bg: BRAND.darkBase,
    ink: '#ECFDF5',
    accent: '#4ADE80',
    muted: 'rgba(236, 253, 245, 0.7)',
    gradient: ['#084916ff', '#16A34A', '#ffc343ff'],
    weave: ['#16A34A', '#06281B', '#4ADE80', '#ECFDF5'],
  },
  CONTRARIAN: {
    bg: BRAND.darkBase,
    ink: '#F8FAFC',
    accent: '#60A5FA',
    muted: 'rgba(248, 250, 252, 0.72)',
    gradient: ['#FFFFFF', '#60A5FA', '#2563EB'],
    weave: ['#FFFFFF', '#60A5FA', '#2563EB', '#0F172A'],
  },
  LOYALTY: {
    bg: BRAND.darkBase,
    ink: '#FFE4EC',
    accent: '#FB7185',
    muted: 'rgba(255, 228, 236, 0.7)',
    gradient: ['#9F1239', '#FB7185'],
    weave: [BRAND.plantain, '#4C0519', '#FDA4AF', '#9F1239'],
  },
  EXPLORER: {
    bg: BRAND.darkBase,
    ink: '#F0F9FF',
    accent: '#38BDF8',
    muted: 'rgba(240, 249, 255, 0.68)',
    gradient: ['#0369A1', '#84d5f8ff', '#fcde7dff'],
    weave: ['#7DD3FC', BRAND.plantain, '#082F49', '#F0F9FF'],
  },
  SWALLOW: {
    bg: BRAND.darkBase,
    ink: '#F3EEDC',
    accent: '#34D399',
    muted: 'rgba(243, 238, 220, 0.68)',
    gradient: ['#166534', '#34D399', BRAND.gold],
    weave: ['#E8D9A8', '#0F2A17', BRAND.plantain, '#1F4D2B'],
  },
  SPICE: {
    bg: BRAND.darkBase,
    ink: '#FFF1EC',
    accent: '#FF3B1F',
    muted: 'rgba(255, 241, 236, 0.68)',
    gradient: ['#991B1B', '#FF3B1F', BRAND.plantain],
    weave: ['#FF3B1F', BRAND.plantain, '#7F1D1D', '#1A0505'],
  },
  TASTE_TWIN: {
    bg: BRAND.darkBase,
    ink: '#FAF5FF',
    accent: '#F0ABFC',
    muted: 'rgba(250, 245, 255, 0.68)',
    gradient: ['#6D28D9', '#C026D3', '#F0ABFC'],
    weave: ['#F0ABFC', BRAND.plantain, '#7C3AED', '#2E1065'],
  },
  TASTE_OPPOSITE: {
    bg: BRAND.darkBase,
    ink: '#FFFFFF',
    accent: '#FB923C',
    muted: 'rgba(255, 255, 255, 0.68)',
    gradient: ['#EA580C', '#2563EB'],
    weave: ['#FB923C', '#1E3A8A', '#FB923C', '#1E3A8A'],
  },
};

export function getCategoryPalette(category: RecapCardCategory): ScenePalette {
  return CATEGORY_PALETTES[category] ?? INTRO_PALETTE;
}

/** Rooms for the history-powered scenes */
export const INSIGHT_PALETTES = {
  'plate-wall': {
    bg: BRAND.darkBase,
    ink: BRAND.cream,
    accent: '#FB923C',
    muted: 'rgba(247, 243, 232, 0.68)',
    gradient: ['#C2410C', '#FB923C', BRAND.plantain],
    weave: [BRAND.pepper, '#2A1606', BRAND.leaf, BRAND.plantain],
  },
  'this-or-that': {
    bg: BRAND.darkBase,
    ink: '#F8FAFC',
    accent: BRAND.plantain,
    muted: 'rgba(248, 250, 252, 0.68)',
    gradient: ['#1D4ED8', '#38BDF8', BRAND.plantain],
    weave: [BRAND.plantain, '#38BDF8', BRAND.pepper, '#0F172A'],
  },
  weekdays: {
    bg: BRAND.darkBase,
    ink: '#F4FFF8',
    accent: BRAND.plantain,
    muted: 'rgba(244, 255, 248, 0.68)',
    gradient: ['#047857', '#10B981', BRAND.plantain],
    weave: [BRAND.plantain, BRAND.pepper, '#00331F', '#F4FFF8'],
  },
  calendar: {
    bg: BRAND.darkBase,
    ink: '#F7F3E8',
    accent: '#34D399',
    muted: 'rgba(247, 243, 232, 0.65)',
    gradient: ['#059669', '#34D399', '#6D28D9'],
    weave: ['#34D399', BRAND.plantain, '#6D28D9', '#14101F'],
  },
  'first-last': {
    bg: BRAND.darkBase,
    ink: '#F0F6FF',
    accent: '#FDBA74',
    muted: 'rgba(240, 246, 255, 0.68)',
    gradient: ['#1D4ED8', '#60A5FA', '#FDBA74'],
    weave: ['#FDBA74', '#60A5FA', BRAND.plantain, '#0B1D3A'],
  },
} satisfies Record<string, ScenePalette>;
