import { createContext, use, useState, type ReactNode } from 'react';

import { useBands } from '@/features/bands/bands-context';

import { newId } from '@/lib/id';

import { SAMPLE_SONGS } from './sample-songs';
import type { Song, SongInput } from './types';

type SongsState = {
  songs: Song[];
  addSong: (input: SongInput) => void;
  updateSong: (id: string, input: SongInput) => void;
  deleteSong: (id: string) => void;
};

const SongsContext = createContext<SongsState | null>(null);

// Temporary in-memory store. TanStack Query and the API replace it later.
export function SongsProvider({ children }: { children: ReactNode }) {
  const { currentBand } = useBands();
  const [allSongs, setSongs] = useState(SAMPLE_SONGS);
  // Everything outside this provider only ever sees the active band's songs.
  const songs = allSongs.filter((song) => song.bandId === currentBand.id);

  const addSong = (input: SongInput) => {
    const created: Song = {
      ...input,
      id: newId(),
      bandId: currentBand.id,
      parts: [],
      updatedAt: new Date().toISOString(),
    };
    setSongs((current) => [created, ...current]);
  };

  const updateSong = (id: string, input: SongInput) => {
    const updatedAt = new Date().toISOString();
    setSongs((current) => current.map((song) => (song.id === id ? { ...song, ...input, updatedAt } : song)));
  };

  const deleteSong = (id: string) => setSongs((current) => current.filter((song) => song.id !== id));

  return <SongsContext value={{ songs, addSong, updateSong, deleteSong }}>{children}</SongsContext>;
}

export function useSongs() {
  const state = use(SongsContext);
  if (!state) throw new Error('useSongs must be used inside SongsProvider');
  return state;
}
