import { formatDuration } from '@/features/songs/format';
import type { Song } from '@/features/songs/types';

export type Setlist = {
  id: string;
  bandId: string;
  name: string;
  /** In playing order. */
  songIds: string[];
  pinned: boolean;
};

export function setlistSongs(setlist: Setlist, songs: Song[]) {
  return setlist.songIds.flatMap((id) => songs.find((song) => song.id === id) ?? []);
}

export function setlistSummary(songs: Song[]) {
  const seconds = songs.reduce((total, song) => total + song.durationSeconds, 0);
  if (songs.length === 0) return 'No songs yet';
  return `${songs.length} ${songs.length === 1 ? 'song' : 'songs'} · ${formatDuration(seconds)}`;
}
