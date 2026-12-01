import { readLocal, writeLocal } from '../shared/localStore';

// The signed-in pages are dark by default. The owner can switch the workspace to light (white).
// It is kept in this browser for now; upgrade path: save it with the account's preferences.
export const homeThemes = ['dark', 'light'] as const;
export type HomeTheme = (typeof homeThemes)[number];

const homeThemeKey = 'stocksavvy:home-theme';

export const loadHomeTheme = () =>
  readLocal<HomeTheme>(homeThemeKey, value => value === 'light' ? 'light' : 'dark');

export const saveHomeTheme = (theme: HomeTheme) => writeLocal(homeThemeKey, theme);
