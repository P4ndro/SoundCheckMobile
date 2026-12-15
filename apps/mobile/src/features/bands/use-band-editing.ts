import type { BandSummaryDto, BandUpdate } from '@soundcheck/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

/** Changes the current band's details and picture. Only owners and admins are allowed, and the server checks. */
export function useBandEditing(bandId: string) {
  const queryClient = useQueryClient();
  const done = () => queryClient.invalidateQueries({ queryKey: ['bands'] });
  return {
    save: useMutation({
      mutationFn: (input: BandUpdate) => api<BandSummaryDto>(`/bands/${bandId}`, { method: 'PUT', body: input }),
      onSuccess: done,
    }),
    uploadAvatar: useMutation({
      mutationFn: (picture: Blob) => api<BandSummaryDto>(`/bands/${bandId}/avatar`, { method: 'PUT', body: picture }),
      onSuccess: done,
    }),
    removeAvatar: useMutation({
      mutationFn: () => api<BandSummaryDto>(`/bands/${bandId}/avatar`, { method: 'DELETE' }),
      onSuccess: done,
    }),
  };
}
