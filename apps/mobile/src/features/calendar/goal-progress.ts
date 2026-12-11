import { useSetlists } from '@/features/setlists/setlists-context';
import { setlistSongs, type Setlist } from '@/features/setlists/setlists';
import { useSongs } from '@/features/songs/songs-context';
import type { Song } from '@/features/songs/types';

import { daysBetween } from './dates';
import type { Goal } from './types';

export type Progress = {
  done: number;
  total: number;
  /** 0 to 1. */
  fraction: number;
  complete: boolean;
  label: string;
};

export function goalProgress(goal: Goal, songs: Song[], setlists: Setlist[]): Progress {
  let done = 0;
  let total = 0;
  let label = '';

  switch (goal.kind) {
    case 'setlist': {
      const setlist = setlists.find((candidate) => candidate.id === goal.setlistId);
      const items = setlist ? setlistSongs(setlist, songs) : [];
      total = items.length;
      done = items.filter((song) => song.status === 'ready').length;
      label = total === 0 ? 'No songs yet' : `${done} of ${total} songs ready`;
      break;
    }
    case 'count':
      done = goal.progress;
      total = goal.target;
      label = `${done} of ${total}`;
      break;
    case 'checklist':
      done = goal.tasks.filter((task) => task.done).length;
      total = goal.tasks.length;
      label = total === 0 ? 'No tasks yet' : `${done} of ${total} tasks`;
      break;
  }

  return { done, total, fraction: total === 0 ? 0 : Math.min(1, done / total), complete: total > 0 && done >= total, label };
}

export type Pace = 'done' | 'on-track' | 'behind' | 'overdue';

/** Compares progress with how much of the time until the deadline has passed. Null without a deadline. */
export function goalPace(goal: Goal, progress: Progress, now = new Date()): Pace | null {
  if (progress.complete) return 'done';
  if (!goal.deadline) return null;

  const deadline = new Date(goal.deadline);
  if (daysBetween(now, deadline) < 0) return 'overdue';

  const start = new Date(goal.createdAt).getTime();
  const span = deadline.getTime() - start;
  const elapsed = span > 0 ? Math.min(1, Math.max(0, (now.getTime() - start) / span)) : 1;
  // A little slack, so being a few percent behind does not count as behind.
  return progress.fraction + 0.15 >= elapsed ? 'on-track' : 'behind';
}

/** Progress for any goal of the current band. */
export function useGoalProgress() {
  const { songs } = useSongs();
  const { setlists } = useSetlists();
  return (goal: Goal) => goalProgress(goal, songs, setlists);
}
