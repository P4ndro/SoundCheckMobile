import type { EventDto, EventInput, EventKind, GoalDto, GoalInput, GoalKind, GoalTaskDto } from '@soundcheck/shared';
import type { SymbolViewProps } from 'expo-symbols';

export const EVENT_KINDS: Record<EventKind, { label: string; color: string }> = {
  gig: { label: 'Gig', color: '#ff5ca8' },
  rehearsal: { label: 'Rehearsal', color: '#22c1ff' },
  meeting: { label: 'Meeting', color: '#a78bfa' },
};

/** What the API stores for an event, minus the bookkeeping the screens do not need. */
export type CalendarEvent = Omit<EventDto, 'deletedAt' | 'updatedAt'>;

export type { EventInput, EventKind };

export type { GoalInput, GoalKind };

/** Like Omit, but applied to each member of a union, so the members keep their own fields. */
type OmitFromEach<T, Keys extends PropertyKey> = T extends unknown ? Omit<T, Keys> : never;

/** What the API stores for a goal, minus the bookkeeping the screens do not need. A setlist goal loses its setlist when that setlist is deleted. */
export type Goal = OmitFromEach<GoalDto, 'deletedAt' | 'updatedAt'>;
export type GoalTask = GoalTaskDto;

export const GOAL_KINDS: Record<GoalKind, { label: string; hint: string; icon: SymbolViewProps['name'] }> = {
  setlist: {
    label: 'Setlist',
    hint: 'Get every song in a setlist to Ready',
    icon: { ios: 'music.note.list', android: 'queue_music' },
  },
  count: {
    label: 'Counter',
    hint: 'Count things, like rehearsals or gigs',
    icon: { ios: 'number', android: 'tag' },
  },
  checklist: {
    label: 'Checklist',
    hint: 'Tick off steps, like recording a demo',
    icon: { ios: 'checklist', android: 'checklist' },
  },
};
