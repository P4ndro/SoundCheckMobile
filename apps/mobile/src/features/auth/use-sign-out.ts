import { useAuth } from '@clerk/expo';
import { useCallback } from 'react';

import { clearLocalData } from '@/lib/query-client';

/** Signs out, then forgets the saved copy of that person's data on this phone. */
export function useSignOut() {
  const { signOut } = useAuth();
  return useCallback(async () => {
    await signOut();
    await clearLocalData();
  }, [signOut]);
}
