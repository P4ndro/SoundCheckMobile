import { createContext, use, useState, type ReactNode } from 'react';

import { THEMES, type Theme, type ThemeId } from './themes';

type ThemeState = { theme: Theme; themeId: ThemeId; setThemeId: (id: ThemeId) => void };

const ThemeContext = createContext<ThemeState | null>(null);

// The choice lives in memory for now; persist it once AsyncStorage is added.
export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<ThemeId>('violet');
  return (
    <ThemeContext value={{ theme: THEMES[themeId], themeId, setThemeId }}>{children}</ThemeContext>
  );
}

export function useTheme() {
  const state = use(ThemeContext);
  if (!state) throw new Error('useTheme must be used inside AppThemeProvider');
  return state;
}
