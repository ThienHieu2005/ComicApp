export const readerThemes = {
  light: {
    background: '#FFFFFF',
    text: '#222222',
    muted: '#6B6591',
    panel: '#FFFFFF',
    border: '#E4DFF7',
  },
  sepia: {
    background: '#F4ECD8',
    text: '#3B3226',
    muted: '#75664E',
    panel: '#FBF5E8',
    border: '#E0D4BD',
  },
  dark: {
    background: '#15102E',
    text: '#D8D2F0',
    muted: '#A89FD6',
    panel: '#1E1650',
    border: '#2E2570',
  },
};
export type ReaderTheme = typeof readerThemes.light;
export type ThemeName = keyof typeof readerThemes;
