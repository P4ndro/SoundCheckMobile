export const STATUSES = {
  idea: { label: 'Idea', color: '#ff4d4d' },
  rehearsing: { label: 'Rehearsing', color: '#ffc21a' },
  ready: { label: 'Ready', color: '#1ed92f' },
};

export type SongStatus = keyof typeof STATUSES;

export type Part = { member: string; instrument: string; tab: string };

export type Song = {
  id: string;
  bandId: string;
  title: string;
  genre: string;
  status: SongStatus;
  durationSeconds: number;
  key: string;
  bpm: number | null;
  tuning: string;
  notes: string;
  /** Lines starting with "# " are section names. Chords go in brackets: "[Em]word". */
  lyrics: string;
  parts: Part[];
  updatedAt: string;
};

/** The fields a person can edit. */
export type SongInput = Pick<
  Song,
  'title' | 'genre' | 'status' | 'durationSeconds' | 'key' | 'bpm' | 'tuning' | 'lyrics' | 'notes'
>;
