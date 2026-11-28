/**
 * TibuWise — premium dark navy design system.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#0F1629',
    background: '#F0F2F9',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E4E8F4',
    textSecondary: '#6E7491',
    primary: '#141B34',
    primaryLight: '#E6E9F5',
    accent: '#5046E5',
    accentLight: '#EDEAFD',
    accentSoft: '#7B74F0',
    white: '#FFFFFF',
    danger: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
    cardDark: '#141B34',
    cardDarkText: '#FFFFFF',
    cardDarkSecondary: '#8B92B0',
    border: '#E2E5F0',
    online: '#10B981',
    offline: '#EF4444',
    glass: 'rgba(255,255,255,0.85)',
    shadow: '#0F1629',
  },
  dark: {
    text: '#E8ECF4',
    background: '#0B0F1A',
    backgroundElement: '#151B2B',
    backgroundSelected: '#1E2538',
    textSecondary: '#6E7491',
    primary: '#5046E5',
    primaryLight: '#1A1D35',
    accent: '#6B63F6',
    accentLight: '#1D1A3A',
    accentSoft: '#8880F8',
    white: '#FFFFFF',
    danger: '#EF4444',
    success: '#10B981',
    warning: '#F59E0B',
    cardDark: '#151B2B',
    cardDarkText: '#E8ECF4',
    cardDarkSecondary: '#6E7491',
    border: '#1E2538',
    online: '#10B981',
    offline: '#EF4444',
    glass: 'rgba(21,27,43,0.85)',
    shadow: '#000000',
  },
} as const;

export type ThemeColor = keyof (typeof Colors)['light'] & keyof (typeof Colors)['dark'];

export const Fonts = Platform.select({
  ios: { sans: 'system-ui', serif: 'ui-serif', rounded: 'ui-rounded', mono: 'ui-monospace' },
  default: { sans: 'normal', serif: 'serif', rounded: 'normal', mono: 'monospace' },
  web: { sans: 'var(--font-display)', serif: 'var(--font-serif)', rounded: 'var(--font-rounded)', mono: 'var(--font-mono)' },
});

export const Spacing = {
  half: 2, one: 4, two: 8, three: 16, four: 24, five: 32, six: 64,
} as const;

export const Radius = {
  sm: 10, md: 14, lg: 20, xl: 24, pill: 100,
} as const;

export const Shadow = {
  sm: Platform.select({
    ios: { shadowColor: '#0F1629', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.04, shadowRadius: 8 },
    android: { elevation: 2 },
  }),
  md: Platform.select({
    ios: { shadowColor: '#0F1629', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 16 },
    android: { elevation: 6 },
  }),
  lg: Platform.select({
    ios: { shadowColor: '#0F1629', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 24 },
    android: { elevation: 12 },
  }),
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
