import { createContext, use, useState, type ReactNode } from 'react';

import { newId } from '@/lib/id';

import { BAND_COLORS, CURRENT_USER, SAMPLE_BANDS, type Band } from './bands';

type NewBand = Pick<Band, 'name' | 'genre' | 'city'>;

type BandsState = {
  bands: Band[];
  currentBand: Band;
  selectBand: (id: string) => void;
  /** Adds the band with the current person as its only member, and switches to it. */
  createBand: (input: NewBand) => void;
};

const BandsContext = createContext<BandsState | null>(null);

export function BandsProvider({ children }: { children: ReactNode }) {
  const [bands, setBands] = useState<[Band, ...Band[]]>(SAMPLE_BANDS);
  const [currentId, setCurrentId] = useState(SAMPLE_BANDS[0].id);
  const currentBand = bands.find((band) => band.id === currentId) ?? bands[0];

  const createBand = (input: NewBand) => {
    const band: Band = {
      ...input,
      id: newId(),
      bio: '',
      color: BAND_COLORS[bands.length % BAND_COLORS.length],
      members: [CURRENT_USER],
    };
    setBands((current) => [...current, band]);
    setCurrentId(band.id);
  };

  return <BandsContext value={{ bands, currentBand, selectBand: setCurrentId, createBand }}>{children}</BandsContext>;
}

export function useBands() {
  const state = use(BandsContext);
  if (!state) throw new Error('useBands must be used inside BandsProvider');
  return state;
}
