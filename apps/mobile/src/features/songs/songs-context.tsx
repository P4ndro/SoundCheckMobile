import type { SongDto } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, type ReactNode } from 'react';

import { useCurrentBand } from '@/features/bands/bands-context';
import { api } from '@/lib/api';
import { newId } from '@/lib/id';

import type { Song, SongInput } from './types';

type SongsState = {
  /** The current band's songs, most recently changed first. */
  songs: Song[];
  /** True until the first answer arrives. A saved copy counts as an answer. */
  isLoading: boolean;
  /** Set only when there is nothing to show. */
  error: Error | null;
  refetch: () => void;
  /** These wait for the server, and throw its error so the form can show it. */
  addSong: (input: SongInput) => Promise<void>;
  updateSong: (id: string, input: SongInput) => Promise<void>;
  deleteSong: (id: string) => Promise<void>;
};

const SongsContext = createContext<SongsState | null>(null);
const NONE: Song[] = [];

function toSong({ deletedAt: _deletedAt, ...song }: SongDto): Song {
  return { ...song, parts: [] };
}

export function SongsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const key = ['songs', bandId] as const;
  const path = `/bands/${bandId}/songs`;

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      // One page holds up to 500 songs. Paging comes with offline sync.
      const { songs } = await api<{ songs: SongDto[] }>(path);
      return songs.map(toSong).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
  });

  const change = (apply: (songs: Song[]) => Song[]) => queryClient.setQueryData<Song[]>(key, (songs) => apply(songs ?? []));

  const state: SongsState = {
    songs: query.data ?? NONE,
    isLoading: query.isPending,
    error: query.data ? null : query.error,
    refetch: () => void query.refetch(),
    addSong: async (input) => {
      // The id is made here, so a retried request cannot create the song twice.
      const song = toSong(await api<SongDto>(path, { method: 'POST', body: { id: newId(), ...input } }));
      change((songs) => [song, ...songs.filter((item) => item.id !== song.id)]);
    },
    updateSong: async (id, input) => {
      const song = toSong(await api<SongDto>(`${path}/${id}`, { method: 'PUT', body: input }));
      change((songs) => songs.map((item) => (item.id === id ? song : item)));
    },
    deleteSong: async (id) => {
      await api<void>(`${path}/${id}`, { method: 'DELETE' });
      change((songs) => songs.filter((item) => item.id !== id));
      // The server took the song out of every setlist, so the setlists are fetched again.
      await queryClient.invalidateQueries({ queryKey: ['setlists', bandId] });
    },
  };

  return <SongsContext value={state}>{children}</SongsContext>;
}

export function useSongs() {
  const state = use(SongsContext);
  if (!state) throw new Error('useSongs must be used inside SongsProvider');
  return state;
}
