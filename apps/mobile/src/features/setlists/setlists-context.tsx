import type { SetlistDto } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, type ReactNode } from 'react';

import { useCurrentBand } from '@/features/bands/bands-context';
import { api } from '@/lib/api';
import { newId } from '@/lib/id';
import { writeThrough } from '@/lib/optimistic';

import type { Setlist } from './setlists';

type SetlistsState = {
  /** The current band's setlists, by name. */
  setlists: Setlist[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Forms wait for the server, and get its error. */
  createSetlist: (name: string, songIds?: string[]) => Promise<void>;
  renameSetlist: (id: string, name: string) => Promise<void>;
  /** Quick actions show at once and save in the background. */
  deleteSetlist: (id: string) => void;
  togglePin: (id: string) => void;
  toggleSong: (id: string, songId: string) => void;
  moveSong: (id: string, from: number, to: number) => void;
};

const SetlistsContext = createContext<SetlistsState | null>(null);
const NONE: Setlist[] = [];

function toSetlist({ id, bandId, name, songIds, pinned }: SetlistDto): Setlist {
  return { id, bandId, name, songIds, pinned };
}

const byName = (a: Setlist, b: Setlist) => a.name.localeCompare(b.name);

export function SetlistsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const key = ['setlists', bandId] as const;
  const path = `/bands/${bandId}/setlists`;

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      const { setlists } = await api<{ setlists: SetlistDto[] }>(path);
      return setlists.map(toSetlist).sort(byName);
    },
  });

  // Read from the cache, not from this render, so two quick taps both see the first one's result.
  const read = () => queryClient.getQueryData<Setlist[]>(key) ?? NONE;
  const find = (id: string) => read().find((setlist) => setlist.id === id);
  const replace = (setlist: Setlist) =>
    queryClient.setQueryData<Setlist[]>(key, (list) =>
      (list ?? []).some((item) => item.id === setlist.id)
        ? (list ?? []).map((item) => (item.id === setlist.id ? setlist : item)).sort(byName)
        : [...(list ?? []), setlist].sort(byName),
    );

  const change = (id: string, apply: (setlist: Setlist) => Setlist, send: () => Promise<unknown>) =>
    writeThrough<Setlist[]>({
      queryClient,
      key,
      apply: (list) => list.map((setlist) => (setlist.id === id ? apply(setlist) : setlist)),
      send,
      queue: `setlist:${id}`,
    });

  const saveSongs = (id: string, songIds: string[]) =>
    change(
      id,
      (setlist) => ({ ...setlist, songIds }),
      () => api(`${path}/${id}/songs`, { method: 'PUT', body: { songIds } }),
    );

  const state: SetlistsState = {
    setlists: query.data ?? NONE,
    isLoading: query.isPending,
    error: query.data ? null : query.error,
    refetch: () => void query.refetch(),
    createSetlist: async (name, songIds = []) => {
      // The id is made here, so a retried request cannot create the setlist twice.
      const created = await api<SetlistDto>(path, { method: 'POST', body: { id: newId(), name, pinned: false, songIds } });
      replace(toSetlist(created));
    },
    renameSetlist: async (id, name) => {
      const current = find(id);
      if (!current) return;
      replace(toSetlist(await api<SetlistDto>(`${path}/${id}`, { method: 'PUT', body: { name, pinned: current.pinned } })));
    },
    deleteSetlist: (id) =>
      writeThrough<Setlist[]>({
        queryClient,
        key,
        apply: (list) => list.filter((setlist) => setlist.id !== id),
        send: () => api(`${path}/${id}`, { method: 'DELETE' }),
        queue: `setlist:${id}`,
        // The server clears the setlist from events and goals that used it.
        alsoRefresh: [['events', bandId], ['goals', bandId]],
      }),
    togglePin: (id) => {
      const current = find(id);
      if (!current) return;
      const pinned = !current.pinned;
      change(
        id,
        (setlist) => ({ ...setlist, pinned }),
        () => api(`${path}/${id}`, { method: 'PUT', body: { name: current.name, pinned } }),
      );
    },
    toggleSong: (id, songId) => {
      const current = find(id);
      if (!current) return;
      saveSongs(
        id,
        current.songIds.includes(songId) ? current.songIds.filter((item) => item !== songId) : [...current.songIds, songId],
      );
    },
    moveSong: (id, from, to) => {
      const current = find(id);
      if (!current) return;
      const songIds = [...current.songIds];
      songIds.splice(to, 0, ...songIds.splice(from, 1));
      saveSongs(id, songIds);
    },
  };

  return <SetlistsContext value={state}>{children}</SetlistsContext>;
}

export function useSetlists() {
  const state = use(SetlistsContext);
  if (!state) throw new Error('useSetlists must be used inside SetlistsProvider');
  return state;
}
