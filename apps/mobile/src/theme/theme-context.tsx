import { createContext, use, type ReactNode } from 'react';

import { usePreferences } from '@/lib/preferences';

import { THEMES, type Theme, type ThemeId } from './themes';

type ThemeState = { theme: Theme; themeId: ThemeId; setThemeId: (id: ThemeId) => void };

const ThemeContext = createContext<ThemeState | null>(null);

/** The chosen theme is one of the saved preferences, so it survives closing the app. */
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const { preferences, set } = usePreferences();
  const themeId = preferences.themeId;
  return (
    <ThemeContext value={{ theme: THEMES[themeId], themeId, setThemeId: (id) => set('themeId', id) }}>{children}</ThemeContext>
  );
}

export function useTheme() {
  const state = use(ThemeContext);
  if (!state) throw new Error('useTheme must be used inside AppThemeProvider');
  return state;
}
