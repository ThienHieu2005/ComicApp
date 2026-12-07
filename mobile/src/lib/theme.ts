import { useStore } from 'zustand';
import { appearanceSettings } from '../stores/appearance';

const dark = {
  background: '#120B33',
  surface: '#1E1650',
  elevated: '#2E2570',
  ink: '#EDE9FF',
  muted: '#A89FD6',
  primary: '#3B2A8F',
  primaryForeground: '#B8A8FF',
  primarySoft: '#2A205D',
  onPrimary: '#FFFFFF',
  accent: '#F5C26B',
  brandDeep: '#1A1245',
  brandGradientEnd: '#3B2A8F',
  border: '#2E2570',
  gold: '#F5C26B',
  danger: '#FF8294',
  dangerSoft: '#3B1D45',
  hero: '#1E1650',
};
export const palettes = {
  dark,
  light: {
    background: '#F7F5FF',
    surface: '#FFFFFF',
    elevated: '#F0EDFA',
    ink: '#1F1B3A',
    muted: '#6B6591',
    primary: '#3B2A8F',
    primaryForeground: '#3B2A8F',
    primarySoft: '#EEE9FF',
    onPrimary: '#FFFFFF',
    accent: '#9B86E0',
    brandDeep: '#1A1245',
    brandGradientEnd: '#5A46B5',
    border: '#E4DFF7',
    gold: '#A66D16',
    danger: '#E5566D',
    dangerSoft: '#FDECEF',
    hero: '#EEE9FF',
  },
};
export function useColors() {
  return useStore(appearanceSettings.store, (state) => palettes[state.mode]);
}
export function useAppThemeMode() {
  return useStore(appearanceSettings.store, (state) => state.mode);
}
export const spacing = { xs: 6, sm: 12, md: 16, lg: 20, xl: 32 };
export const radius = { sm: 10, md: 20, lg: 24, pill: 999 };
export const typography = {
  title: { fontSize: 23, lineHeight: 31, fontWeight: '700' as const, letterSpacing: -0.4 },
  heading: { fontSize: 18, lineHeight: 26, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 24 },
  small: { fontSize: 12, lineHeight: 19 },
};
