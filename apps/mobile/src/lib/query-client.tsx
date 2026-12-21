import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { ReactNode } from 'react';

import { ApiError } from './api';

const DAY = 24 * 60 * 60 * 1000;
/** Change this whenever the shape of saved data changes, so an old saved copy is dropped instead of misread. */
const CACHE_VERSION = '3';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Kept as long as the saved copy, so a restored cache is not thrown away at once.
      gcTime: DAY,
      // A 4xx answer will not change by asking again. Network trouble might.
      retry: (failures, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failures < 2,
    },
  },
});

// The saved copy lets the app open with data while offline. It is plain storage inside the app's own sandbox.
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'soundcheck-query-cache', throttleTime: 1_000 });

export function QueryProvider({ children }: { children: ReactNode }) {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: DAY, buster: CACHE_VERSION }}>
      {children}
    </PersistQueryClientProvider>
  );
}

/** Forgets everything fetched for the signed-in person, in memory and on disk. */
export async function clearLocalData() {
  queryClient.clear();
  await persister.removeClient();
}
