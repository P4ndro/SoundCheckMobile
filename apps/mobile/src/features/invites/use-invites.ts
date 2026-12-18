import type { BandSummaryDto, InviteDto, InvitePreviewDto } from '@soundcheck/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

/** The band's current invite code. Any member can read it. */
export function useInvite(bandId: string) {
  return useQuery({ queryKey: ['invite', bandId], queryFn: () => api<InviteDto>(`/bands/${bandId}/invite`) });
}

/** Stops the old code and starts a new one. The server allows owners and admins only. */
export function useReplaceInvite(bandId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<InviteDto>(`/bands/${bandId}/invite`, { method: 'POST' }),
    onSuccess: (invite) => queryClient.setQueryData(['invite', bandId], invite),
  });
}

/** What a code leads to. Only asked for once the code looks complete. */
export function useInvitePreview(code: string | null) {
  return useQuery({
    queryKey: ['invite-preview', code],
    queryFn: () => api<InvitePreviewDto>(`/invites/${code}`),
    enabled: code !== null,
    retry: false,
  });
}

export function useJoinBand() {
  return useMutation({ mutationFn: (code: string) => api<BandSummaryDto>(`/invites/${code}/join`, { method: 'POST' }) });
}
