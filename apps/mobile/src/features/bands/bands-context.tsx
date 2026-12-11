import { createContext, use, useState, type ReactNode } from 'react';

import { SAMPLE_BANDS, type Band } from './bands';

type BandsState = { bands: Band[]; currentBand: Band; selectBand: (id: string) => void };

const BandsContext = createContext<BandsState | null>(null);

export function BandsProvider({ children }: { children: ReactNode }) {
  const [currentId, setCurrentId] = useState(SAMPLE_BANDS[0].id);
  const currentBand = SAMPLE_BANDS.find((band) => band.id === currentId) ?? SAMPLE_BANDS[0];

  return (
    <BandsContext value={{ bands: SAMPLE_BANDS, currentBand, selectBand: setCurrentId }}>
      {children}
    </BandsContext>
  );
}

export function useBands() {
  const state = use(BandsContext);
  if (!state) throw new Error('useBands must be used inside BandsProvider');
  return state;
}
