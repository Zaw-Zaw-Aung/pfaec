export type ColorThemeId =
  | 'Ocean'
  | 'Forest'
  | 'Sunset'
  | 'Violet'
  | 'Rose'
  | 'Amber'
  | 'Midnight'
  | 'Aurora';

export type ColorPalette = {
  id: ColorThemeId;
  name: string;
  tagline: string;
  accent: string;
  accentDark: string;
  accentSoft: string;
  swatches: [string, string, string];
};

export const COLOR_THEMES: Record<ColorThemeId, ColorPalette> = {
  Ocean: {
    id: 'Ocean',
    name: 'Ocean',
    tagline: 'Calm teal waters',
    accent: '#0F766E',
    accentDark: '#2DD4BF',
    accentSoft: '#CCFBF1',
    swatches: ['#0F766E', '#14B8A6', '#99F6E4'],
  },
  Forest: {
    id: 'Forest',
    name: 'Forest',
    tagline: 'Deep green canopy',
    accent: '#15803D',
    accentDark: '#4ADE80',
    accentSoft: '#DCFCE7',
    swatches: ['#14532D', '#22C55E', '#86EFAC'],
  },
  Sunset: {
    id: 'Sunset',
    name: 'Sunset',
    tagline: 'Warm orange glow',
    accent: '#EA580C',
    accentDark: '#FB923C',
    accentSoft: '#FFEDD5',
    swatches: ['#9A3412', '#F97316', '#FDBA74'],
  },
  Violet: {
    id: 'Violet',
    name: 'Violet',
    tagline: 'Soft royal purple',
    accent: '#7C3AED',
    accentDark: '#C4B5FD',
    accentSoft: '#EDE9FE',
    swatches: ['#5B21B6', '#8B5CF6', '#DDD6FE'],
  },
  Rose: {
    id: 'Rose',
    name: 'Rose',
    tagline: 'Bold blush pink',
    accent: '#E11D48',
    accentDark: '#FB7185',
    accentSoft: '#FFE4E6',
    swatches: ['#9F1239', '#F43F5E', '#FECDD3'],
  },
  Amber: {
    id: 'Amber',
    name: 'Amber',
    tagline: 'Golden honey light',
    accent: '#D97706',
    accentDark: '#FBBF24',
    accentSoft: '#FEF3C7',
    swatches: ['#92400E', '#F59E0B', '#FDE68A'],
  },
  Midnight: {
    id: 'Midnight',
    name: 'Midnight',
    tagline: 'Cool night sky',
    accent: '#0284C7',
    accentDark: '#38BDF8',
    accentSoft: '#E0F2FE',
    swatches: ['#0C4A6E', '#0EA5E9', '#7DD3FC'],
  },
  Aurora: {
    id: 'Aurora',
    name: 'Aurora',
    tagline: 'Northern lights',
    accent: '#4F46E5',
    accentDark: '#A78BFA',
    accentSoft: '#E0E7FF',
    swatches: ['#312E81', '#6366F1', '#C4B5FD'],
  },
};

export const COLOR_THEME_LIST = Object.values(COLOR_THEMES);
