export type Member = { name: string; instrument: string };

export type Band = {
  id: string;
  name: string;
  genre: string;
  city: string;
  bio: string;
  color: string;
  members: Member[];
};

/** Picked in turn for new bands, so each one gets its own avatar color. */
export const BAND_COLORS = ['#9d6bff', '#22c1ff', '#1ed92f', '#ff8a2a', '#ff4d5e', '#ff5ca8'] as const;

// Stands in for the signed-in person until accounts exist.
export const CURRENT_USER = { name: 'Sandro', instrument: 'Bass' };

export const SAMPLE_BANDS: [Band, ...Band[]] = [
  {
    id: 'magistros',
    name: 'Magistros',
    genre: '',
    city: '',
    bio: '',
    color: '#9d6bff',
    members: [CURRENT_USER],
  },
  // Made up, so band switching can be tried.
  {
    id: 'night-buses',
    name: 'Night Buses',
    genre: 'Pop',
    city: '',
    bio: 'Demo band.',
    color: '#22c1ff',
    members: [CURRENT_USER],
  },
];
