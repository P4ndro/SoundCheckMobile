import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

/** Leaving, removing and changing roles. The server decides who is allowed; these only ask. */
export function useMemberActions(bandId: string) {
  const queryClient = useQueryClient();
  const done = () => queryClient.invalidateQueries({ queryKey: ['bands'] });
  return {
    remove: useMutation({
      mutationFn: (userId: string) => api<void>(`/bands/${bandId}/members/${userId}`, { method: 'DELETE' }),
      onSuccess: done,
    }),
    setRole: useMutation({
      mutationFn: ({ userId, role }: { userId: string; role: 'admin' | 'member' }) =>
        api<unknown>(`/bands/${bandId}/members/${userId}`, { method: 'PUT', body: { role } }),
      onSuccess: done,
    }),
  };
}
