import { createContext, use, useState, type ReactNode } from 'react';

import { useBands } from '@/features/bands/bands-context';

import { newId } from '@/lib/id';

import { SAMPLE_SETLISTS, type Setlist } from './setlists';

type SetlistsState = {
  setlists: Setlist[];
  createSetlist: (name: string, songIds?: string[]) => void;
  renameSetlist: (id: string, name: string) => void;
  deleteSetlist: (id: string) => void;
  togglePin: (id: string) => void;
  toggleSong: (id: string, songId: string) => void;
  moveSong: (id: string, from: number, to: number) => void;
  removeSongEverywhere: (songId: string) => void;
};

const SetlistsContext = createContext<SetlistsState | null>(null);

// Temporary in-memory store, like songs.
export function SetlistsProvider({ children }: { children: ReactNode }) {
  const { currentBand } = useBands();
  const [all, setAll] = useState(SAMPLE_SETLISTS);

  const update = (id: string, change: (setlist: Setlist) => Setlist) => {
    setAll((current) => current.map((setlist) => (setlist.id === id ? change(setlist) : setlist)));
  };

  const state: SetlistsState = {
    setlists: all.filter((setlist) => setlist.bandId === currentBand.id),
    createSetlist: (name, songIds = []) => {
      const created = { id: newId(), bandId: currentBand.id, name, songIds, pinned: false };
      setAll((current) => [...current, created]);
    },
    renameSetlist: (id, name) => update(id, (setlist) => ({ ...setlist, name })),
    deleteSetlist: (id) => setAll((current) => current.filter((setlist) => setlist.id !== id)),
    togglePin: (id) => update(id, (setlist) => ({ ...setlist, pinned: !setlist.pinned })),
    toggleSong: (id, songId) =>
      update(id, (setlist) => ({
        ...setlist,
        songIds: setlist.songIds.includes(songId)
          ? setlist.songIds.filter((item) => item !== songId)
          : [...setlist.songIds, songId],
      })),
    moveSong: (id, from, to) =>
      update(id, (setlist) => {
        const songIds = [...setlist.songIds];
        songIds.splice(to, 0, ...songIds.splice(from, 1));
        return { ...setlist, songIds };
      }),
    removeSongEverywhere: (songId) =>
      setAll((current) =>
        current.map((setlist) => ({ ...setlist, songIds: setlist.songIds.filter((item) => item !== songId) })),
      ),
  };

  return <SetlistsContext value={state}>{children}</SetlistsContext>;
}

export function useSetlists() {
  const state = use(SetlistsContext);
  if (!state) throw new Error('useSetlists must be used inside SetlistsProvider');
  return state;
}
