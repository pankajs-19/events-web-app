import { Platform, type ViewStyle } from 'react-native';

export const Palette = {
  // Exact existing color palette preserved (obsidian, warm amber, alabaster/white)
  obsidian: '#111113',
  obsidianSoft: '#1C1C20',
  obsidianMuted: '#27272A',

  primary: '#111113',
  primarySoft: 'rgba(255, 255, 255, 0.56)',
  primaryDark: '#09090B',

  accent: '#2563EB',
  accentWarm: '#C87D28',
  accentWarmSoft: 'rgba(253, 246, 236, 0.72)',

  danger: '#C2413B',
  dangerSoft: 'rgba(253, 242, 242, 0.72)',
  success: '#1D6F42',
  successSoft: 'rgba(240, 249, 244, 0.72)',
  warning: '#D98A1F',

  surface: 'rgba(255, 255, 255, 0.62)',
  surfaceSolid: '#FFFFFF',
  surfaceGlass: 'rgba(255, 255, 255, 0.44)',
  surfaceSubtle: 'rgba(255, 255, 255, 0.34)',
  surfaceMuted: 'rgba(17, 17, 19, 0.06)',
  surfacePressed: 'rgba(17, 17, 19, 0.11)',

  border: 'rgba(255, 255, 255, 0.72)',
  borderSubtle: 'rgba(17, 17, 19, 0.09)',
  borderStrong: 'rgba(17, 17, 19, 0.16)',
  divider: 'rgba(17, 17, 19, 0.08)',

  textPrimary: '#111113',
  textSecondary: '#3F3F46',
  textMuted: '#686873',
  textOnPrimary: '#FFFFFF',

  overlayBackdrop: 'rgba(10, 10, 14, 0.34)',
} as const;

export const Radii = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const SIDEBAR_WIDTH = 408;
export const WIDE_LAYOUT_BREAKPOINT = 820;

export const Elevation: Record<'card' | 'floating' | 'sheet', ViewStyle> = {
  card: Platform.select<ViewStyle>({
    web: {
      boxShadow:
        '0 4px 16px rgba(17, 17, 19, 0.08), inset 1px 1px 0 rgba(255, 255, 255, 0.85)',
    } as ViewStyle,
    default: {
      shadowColor: '#111113',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.09,
      shadowRadius: 8,
      elevation: 3,
    },
  }),
  floating: Platform.select<ViewStyle>({
    web: {
      boxShadow:
        '0 18px 44px rgba(17, 17, 19, 0.14), 0 4px 12px rgba(17, 17, 19, 0.06), 0 0 0 0.5px rgba(17, 17, 19, 0.08), inset 1px 1px 0 rgba(255, 255, 255, 0.92), inset -1px -1px 0 rgba(255, 255, 255, 0.42), inset 0 2px 12px rgba(255, 255, 255, 0.34)',
    } as ViewStyle,
    default: {
      shadowColor: '#111113',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.14,
      shadowRadius: 18,
      elevation: 7,
    },
  }),
  sheet: Platform.select<ViewStyle>({
    web: {
      boxShadow:
        '0 20px 52px rgba(17, 17, 19, 0.18), 0 4px 12px rgba(17, 17, 19, 0.07), 0 0 0 0.5px rgba(17, 17, 19, 0.08), inset 1px 1px 0 rgba(255, 255, 255, 0.92), inset -1px -1px 0 rgba(255, 255, 255, 0.42)',
    } as ViewStyle,
    default: {
      shadowColor: '#111113',
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.15,
      shadowRadius: 18,
      elevation: 10,
    },
  }),
};

/**
 * Liquid-glass material presets (directional light sheen, deep blur + saturation,
 * double specular inset rim bevels) while keeping the existing color palette intact.
 */
export const Glass: Record<'panel' | 'bar' | 'card' | 'pill' | 'orb' | 'dark', ViewStyle> = {
  panel: Platform.select<ViewStyle>({
    web: {
      backgroundColor: 'rgba(255, 255, 255, 0.46)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255, 255, 255, 0.66) 0%, rgba(255, 255, 255, 0.32) 48%, rgba(255, 255, 255, 0.50) 100%)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.74)',
      backdropFilter: 'blur(32px) saturate(200%)',
      WebkitBackdropFilter: 'blur(32px) saturate(200%)',
      ...Elevation.floating,
    } as ViewStyle,
    default: {
      backgroundColor: 'rgba(255, 255, 255, 0.88)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.82)',
      ...Elevation.floating,
    },
  }),
  bar: Platform.select<ViewStyle>({
    web: {
      backgroundColor: 'rgba(255, 255, 255, 0.42)',
      backgroundImage:
        'linear-gradient(135deg, rgba(255, 255, 255, 0.70) 0%, rgba(255, 255, 255, 0.28) 52%, rgba(255, 255, 255, 0.54) 100%)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.80)',
      backdropFilter: 'blur(30px) saturate(210%)',
      WebkitBackdropFilter: 'blur(30px) saturate(210%)',
      boxShadow:
        '0 14px 36px rgba(17, 17, 19, 0.14), 0 2px 8px rgba(17, 17, 19, 0.06), 0 0 0 0.5px rgba(17, 17, 19, 0.09), inset 1px 1px 0 rgba(255, 255, 255, 0.96), inset -1px -1px 0 rgba(255, 255, 255, 0.50), inset 0 1px 10px rgba(255, 255, 255, 0.38)',
    } as ViewStyle,
    default: {
      backgroundColor: 'rgba(255, 255, 255, 0.88)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.84)',
      ...Elevation.floating,
    },
  }),
  card: Platform.select<ViewStyle>({
    web: {
      backgroundColor: 'rgba(255, 255, 255, 0.32)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255, 255, 255, 0.56) 0%, rgba(255, 255, 255, 0.20) 55%, rgba(255, 255, 255, 0.38) 100%)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.68)',
      boxShadow:
        '0 2px 10px rgba(17, 17, 19, 0.05), 0 0 0 0.5px rgba(17, 17, 19, 0.06), inset 1px 1px 0 rgba(255, 255, 255, 0.86), inset -1px -1px 0 rgba(255, 255, 255, 0.36)',
    } as ViewStyle,
    default: {
      backgroundColor: 'rgba(255, 255, 255, 0.72)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.75)',
    },
  }),
  pill: Platform.select<ViewStyle>({
    web: {
      backgroundColor: 'rgba(255, 255, 255, 0.54)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0.38) 60%, rgba(255, 255, 255, 0.60) 100%)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.86)',
      boxShadow:
        '0 2px 8px rgba(17, 17, 19, 0.08), inset 1px 1px 0 rgba(255, 255, 255, 0.96), inset -1px -1px 0 rgba(255, 255, 255, 0.42)',
    } as ViewStyle,
    default: {
      backgroundColor: 'rgba(255, 255, 255, 0.84)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.86)',
    },
  }),
  orb: Platform.select<ViewStyle>({
    web: {
      backgroundColor: 'rgba(255, 255, 255, 0.18)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255, 255, 255, 0.44) 0%, rgba(255, 255, 255, 0.10) 55%, rgba(255, 255, 255, 0.26) 100%)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.46)',
      backdropFilter: 'blur(20px) saturate(190%)',
      WebkitBackdropFilter: 'blur(20px) saturate(190%)',
      boxShadow:
        '0 6px 18px rgba(0, 0, 0, 0.22), inset 1px 1px 0 rgba(255, 255, 255, 0.72), inset -1px -1px 0 rgba(255, 255, 255, 0.22)',
    } as ViewStyle,
    default: {
      backgroundColor: 'rgba(17, 17, 19, 0.52)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.36)',
    },
  }),
  dark: Platform.select<ViewStyle>({
    web: {
      backgroundColor: 'rgba(17, 17, 19, 0.68)',
      backgroundImage:
        'linear-gradient(145deg, rgba(255, 255, 255, 0.16) 0%, rgba(17, 17, 19, 0.58) 48%, rgba(255, 255, 255, 0.08) 100%)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.24)',
      backdropFilter: 'blur(24px) saturate(185%)',
      WebkitBackdropFilter: 'blur(24px) saturate(185%)',
      boxShadow:
        '0 12px 32px rgba(0, 0, 0, 0.28), inset 1px 1px 0 rgba(255, 255, 255, 0.28), inset -1px -1px 0 rgba(255, 255, 255, 0.08)',
    } as ViewStyle,
    default: {
      backgroundColor: 'rgba(17, 17, 19, 0.86)',
      borderWidth: 1,
      borderColor: 'rgba(255, 255, 255, 0.18)',
      ...Elevation.floating,
    },
  }),
};
