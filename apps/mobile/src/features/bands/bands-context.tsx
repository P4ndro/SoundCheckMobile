import AsyncStorage from '@react-native-async-storage/async-storage';
import type { BandDetailDto, BandInput, BandMemberDto, BandSummaryDto } from '@soundcheck/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, useEffect, useState, type ReactNode } from 'react';

import { api } from '@/lib/api';

const BANDS_KEY = ['bands'] as const;
const SELECTED_BAND_KEY = 'soundcheck-selected-band';

type BandsState = {
  bands: BandSummaryDto[];
  /** The band being looked at. Null only while the person is in no band at all. */
  currentBand: BandSummaryDto | null;
  /** True until the first answer arrives. A saved copy counts as an answer. */
  isLoading: boolean;
  /** Set only when there is nothing to show, so being offline with a saved copy is not an error. */
  error: Error | null;
  refetch: () => void;
  selectBand: (id: string) => void;
  createBand: (input: BandInput) => Promise<void>;
};

const BandsContext = createContext<BandsState | null>(null);

export function BandsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: BANDS_KEY,
    queryFn: async () => (await api<{ bands: BandSummaryDto[] }>('/bands')).bands,
  });
  const bands = query.data ?? [];

  // The last band looked at is reopened next time. An id that no longer matches a band is ignored.
  const [selectedId, setSelectedId] = useState<string | null>(null);
  useEffect(() => {
    AsyncStorage.getItem(SELECTED_BAND_KEY)
      .then(setSelectedId)
      .catch(() => {});
  }, []);

  const selectBand = (id: string) => {
    setSelectedId(id);
    AsyncStorage.setItem(SELECTED_BAND_KEY, id).catch(() => {});
  };

  const create = useMutation({
    mutationFn: (input: BandInput) => api<BandSummaryDto>('/bands', { method: 'POST', body: input }),
    onSuccess: async (band) => {
      selectBand(band.id);
      await queryClient.invalidateQueries({ queryKey: BANDS_KEY });
    },
  });

  const state: BandsState = {
    bands,
    currentBand: bands.find((band) => band.id === selectedId) ?? bands[0] ?? null,
    isLoading: query.isPending,
    error: query.data ? null : query.error,
    refetch: () => void query.refetch(),
    selectBand,
    createBand: async (input) => {
      await create.mutateAsync(input);
    },
  };

  return <BandsContext value={state}>{children}</BandsContext>;
}

export function useBands() {
  const state = use(BandsContext);
  if (!state) throw new Error('useBands must be used inside BandsProvider');
  return state;
}

/** For screens that only exist while the person is in a band. */
export function useCurrentBand() {
  const { currentBand } = useBands();
  if (!currentBand) throw new Error('useCurrentBand needs a band, but the person is in none');
  return currentBand;
}

/** The members of the current band, with an empty list until they arrive. */
export function useBandMembers(): BandMemberDto[] {
  const { currentBand } = useBands();
  const id = currentBand?.id;
  const { data } = useQuery({
    queryKey: [...BANDS_KEY, id],
    queryFn: () => api<BandDetailDto>(`/bands/${id}`),
    enabled: Boolean(id),
  });
  return data?.members ?? [];
}
