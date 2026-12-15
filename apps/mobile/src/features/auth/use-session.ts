import { useAuth } from '@clerk/expo';
import type { ProfileDto, ProfileInput } from '@soundcheck/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { api } from '@/lib/api';

const ME_KEY = ['me'] as const;

/** The signed-in person's own profile, from our API. */
export function useMe() {
  const { isSignedIn } = useAuth();
  return useQuery({ queryKey: ME_KEY, queryFn: () => api<ProfileDto>('/me'), enabled: Boolean(isSignedIn) });
}

export function useSaveProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileInput) => api<ProfileDto>('/me', { method: 'PUT', body: input }),
    onSuccess: (profile) => queryClient.setQueryData(ME_KEY, profile),
  });
}

export type Session =
  | { status: 'loading' | 'signed-out' | 'needs-profile' | 'ready' }
  | { status: 'error'; error: Error; retry: () => void };

/**
 * Where the person stands: not known yet, signed out, signed in but without a profile, or ready.
 * A failed request is its own state, so a server problem is never mistaken for being signed out.
 */
export function useSession(): Session {
  const { isLoaded, isSignedIn } = useAuth();
  const me = useMe();

  if (!isLoaded) return { status: 'loading' };
  if (!isSignedIn) return { status: 'signed-out' };
  if (me.data) return { status: me.data.onboarded ? 'ready' : 'needs-profile' };
  if (me.isError) return { status: 'error', error: me.error, retry: () => void me.refetch() };
  return { status: 'loading' };
}

/** The signed-in person's profile, for screens that only exist once they are signed in. */
export function useCurrentUser(): ProfileDto {
  const { data } = useMe();
  if (!data) throw new Error('useCurrentUser needs a signed-in profile');
  return data;
}
