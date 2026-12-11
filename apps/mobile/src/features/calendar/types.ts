import type { SymbolViewProps } from 'expo-symbols';

export const EVENT_KINDS = {
  gig: { label: 'Gig', color: '#ff5ca8' },
  rehearsal: { label: 'Rehearsal', color: '#22c1ff' },
  meeting: { label: 'Meeting', color: '#a78bfa' },
} as const;

export type EventKind = keyof typeof EVENT_KINDS;

export type CalendarEvent = {
  id: string;
  bandId: string;
  title: string;
  kind: EventKind;
  /** ISO timestamp. */
  startsAt: string;
  location: string;
  notes: string;
  setlistId: string | null;
};

export type EventInput = Omit<CalendarEvent, 'id' | 'bandId'>;

export type GoalTask = { id: string; title: string; done: boolean };

/** What a goal measures. Setlist goals read song status; the others are updated by hand. */
type GoalBody =
  | { kind: 'setlist'; setlistId: string }
  | { kind: 'count'; target: number; progress: number }
  | { kind: 'checklist'; tasks: GoalTask[] };

export type GoalKind = GoalBody['kind'];

export type GoalInput = {
  title: string;
  /** ISO timestamp, or null for an open-ended goal. */
  deadline: string | null;
} & GoalBody;

export type Goal = GoalInput & { id: string; bandId: string; createdAt: string };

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
