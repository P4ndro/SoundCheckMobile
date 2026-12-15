import type { QueryClient, QueryKey } from '@tanstack/react-query';
import { Alert } from 'react-native';

const queues = new Map<string, Promise<unknown>>();

/** Runs tasks with the same name one after another, so quick taps reach the server in the order they were made. */
export function enqueue<T>(name: string, task: () => Promise<T>): Promise<T> {
  const next = (queues.get(name) ?? Promise.resolve()).catch(() => {}).then(task);
  queues.set(name, next);
  const clear = () => {
    if (queues.get(name) === next) queues.delete(name);
  };
  next.then(clear, clear);
  return next;
}

type Write<T> = {
  queryClient: QueryClient;
  key: QueryKey;
  /** Shows the change on screen at once. */
  apply: (data: T) => T;
  /** Saves it. Calls with the same `queue` are sent in order. */
  send: () => Promise<unknown>;
  queue: string;
  /** Also refetched when the save succeeds, for data the server changes as a side effect. */
  alsoRefresh?: QueryKey[];
};

/**
 * For quick actions like a tick or a reorder: the screen changes first, the save follows.
 * If the server says no, the screen goes back to what the server has, and the person is told.
 */
export function writeThrough<T>({ queryClient, key, apply, send, queue, alsoRefresh = [] }: Write<T>) {
  // Keeps a refresh that is already on its way from overwriting the change. The data stays as it is.
  void queryClient.cancelQueries({ queryKey: key }, { revert: false });
  queryClient.setQueryData<T>(key, (data) => (data === undefined ? data : apply(data)));

  enqueue(queue, send).then(
    () => alsoRefresh.forEach((other) => void queryClient.invalidateQueries({ queryKey: other })),
    (cause: unknown) => {
      void queryClient.invalidateQueries({ queryKey: key });
      Alert.alert('Change not saved', cause instanceof Error ? cause.message : 'Try again.');
    },
  );
}
