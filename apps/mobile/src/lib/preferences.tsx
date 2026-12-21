import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import { THEMES, type ThemeId } from '@/theme/themes';

import { setHapticsEnabled } from './haptics';

/** Things a person chooses once and expects to stay. They live on this phone and are never sent anywhere. */
export type Preferences = {
  themeId: ThemeId;
  haptics: boolean;
  /** Notify before events that have a reminder. */
  eventReminders: boolean;
  /** Notify for reminders attached to chat messages. */
  chatReminders: boolean;
  /** Whether a song opens with chords shown. */
  chordsByDefault: boolean;
};

const DEFAULTS: Preferences = { themeId: 'violet', haptics: true, eventReminders: true, chatReminders: true, chordsByDefault: true };
const KEY = 'soundcheck.preferences';

/** Reads what was saved and keeps only values of the right type, so an old or damaged copy cannot break the app. */
export function parsePreferences(raw: string | null): Preferences {
  if (!raw) return DEFAULTS;
  let saved: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return DEFAULTS;
    saved = parsed as Record<string, unknown>;
  } catch {
    return DEFAULTS;
  }
  const flag = (name: Exclude<keyof Preferences, 'themeId'>) => (typeof saved[name] === 'boolean' ? saved[name] : DEFAULTS[name]);
  return {
    themeId: typeof saved.themeId === 'string' && saved.themeId in THEMES ? (saved.themeId as ThemeId) : DEFAULTS.themeId,
    haptics: flag('haptics'),
    eventReminders: flag('eventReminders'),
    chatReminders: flag('chatReminders'),
    chordsByDefault: flag('chordsByDefault'),
  };
}

type State = { preferences: Preferences; set: <K extends keyof Preferences>(name: K, value: Preferences[K]) => void };

const PreferencesContext = createContext<State | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(parsePreferences)
      .catch(() => DEFAULTS)
      .then(setPreferences);
  }, []);

  useEffect(() => {
    if (preferences) setHapticsEnabled(preferences.haptics);
  }, [preferences]);

  const set = useCallback<State['set']>((name, value) => {
    setPreferences((current) => {
      const next = { ...(current ?? DEFAULTS), [name]: value };
      AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {
        // Not saving only means the choice resets next launch.
      });
      return next;
    });
  }, []);

  const state = useMemo(() => (preferences ? { preferences, set } : null), [preferences, set]);
  // Wait for the saved choices, so the app never flashes the default theme first.
  if (!state) return null;
  return <PreferencesContext value={state}>{children}</PreferencesContext>;
}

export function usePreferences() {
  const state = use(PreferencesContext);
  if (!state) throw new Error('usePreferences must be used inside PreferencesProvider');
  return state;
}
