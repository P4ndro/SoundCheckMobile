import { createContext, use, useState, type ReactNode } from 'react';

import { SAMPLE_SONGS } from './sample-songs';
import type { NewSong, Song } from './types';

type SongsState = { songs: Song[]; addSong: (song: NewSong) => void };

const SongsContext = createContext<SongsState | null>(null);

// Temporary in-memory store. TanStack Query and the API replace it later.
export function SongsProvider({ children }: { children: ReactNode }) {
  const [songs, setSongs] = useState(SAMPLE_SONGS);

  const addSong = (song: NewSong) => {
    const created: Song = {
      ...song,
      id: `local-${Date.now()}`,
      tuning: 'Standard',
      notes: '',
      lyrics: '',
      parts: [],
      updatedAt: new Date().toISOString(),
    };
    setSongs((current) => [created, ...current]);
  };

  return <SongsContext value={{ songs, addSong }}>{children}</SongsContext>;
}

export function useSongs() {
  const state = use(SongsContext);
  if (!state) throw new Error('useSongs must be used inside SongsProvider');
  return state;
}
