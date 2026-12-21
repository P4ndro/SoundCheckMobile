import { useAuth } from '@clerk/expo';
import * as Notifications from 'expo-notifications';
import { useCallback } from 'react';

import { clearLocalData } from '@/lib/query-client';

/** Signs out, then forgets the saved copy of that person's data and their pending reminders on this phone. */
export function useSignOut() {
  const { signOut } = useAuth();
  return useCallback(async () => {
    await signOut();
    await clearLocalData();
    await Notifications.cancelAllScheduledNotificationsAsync();
  }, [signOut]);
}
