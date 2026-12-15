import type { SongDto, SongInput, SongStatus } from '@soundcheck/shared';

export type { SongInput, SongStatus };

/** How each status looks. The statuses themselves are defined once, in the shared package. */
export const STATUSES: Record<SongStatus, { label: string; color: string }> = {
  idea: { label: 'Idea', color: '#ff4d4d' },
  rehearsing: { label: 'Rehearsing', color: '#ffc21a' },
  ready: { label: 'Ready', color: '#1ed92f' },
};

export type Part = { member: string; instrument: string; tab: string };

/**
 * A song as the screens use it. Lyrics: lines starting with "# " are section names,
 * and chords go in brackets: "[Em]word".
 */
export type Song = Omit<SongDto, 'deletedAt'> & {
  /** Per-member parts and tabs. Not stored by the API yet, so always empty. */
  parts: Part[];
};
