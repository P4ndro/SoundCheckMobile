import type { FavoritesDto } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useCurrentBand } from '@/features/bands/bands-context';
import { api } from '@/lib/api';
import { writeThrough } from '@/lib/optimistic';

const NONE: string[] = [];

/** The songs this person marked with a heart in the current band. Personal: bandmates never see them. */
export function useFavorites() {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const key = ['favorites', bandId] as const;

  const query = useQuery({ queryKey: key, queryFn: async () => (await api<FavoritesDto>(`/bands/${bandId}/favorites`)).songIds });
  const ids = query.data ?? NONE;

  return {
    isFavorite: (songId: string) => ids.includes(songId),
    /** Shows the heart at once and saves in the background. A refusal puts the screen back. */
    toggle: (songId: string) => {
      const on = !ids.includes(songId);
      writeThrough<string[]>({
        queryClient,
        key,
        apply: (current) => (on ? [...current.filter((id) => id !== songId), songId] : current.filter((id) => id !== songId)),
        send: () => api(`/bands/${bandId}/songs/${songId}/favorite`, { method: 'PUT', body: { on } }),
        queue: `favorites:${bandId}`,
        alsoRefresh: [key],
      });
    },
  };
}
