import { daysFromNow } from './dates';
import type { CalendarEvent, Goal } from './types';

export const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    id: 'rehearsal-1',
    bandId: 'magistros',
    title: 'Weekly rehearsal',
    kind: 'rehearsal',
    startsAt: daysFromNow(2, 19),
    location: 'Studio 12',
    notes: '',
    setlistId: 'rehearsal',
  },
  {
    id: 'meeting-1',
    bandId: 'magistros',
    title: 'Plan the spring shows',
    kind: 'meeting',
    startsAt: daysFromNow(5, 18, 30),
    location: 'Call',
    notes: '',
    setlistId: null,
  },
  {
    id: 'gig-1',
    bandId: 'magistros',
    title: 'Friday night set',
    kind: 'gig',
    startsAt: daysFromNow(12, 21),
    location: 'Cafe Linville',
    notes: 'Soundcheck at 19:30.',
    setlistId: 'general',
  },
  {
    id: 'rehearsal-0',
    bandId: 'magistros',
    title: 'Weekly rehearsal',
    kind: 'rehearsal',
    startsAt: daysFromNow(-5, 19),
    location: 'Studio 12',
    notes: '',
    setlistId: null,
  },
];

export const SAMPLE_GOALS: Goal[] = [
  {
    id: 'goal-gig-ready',
    bandId: 'magistros',
    title: 'Get the General setlist gig-ready',
    kind: 'setlist',
    setlistId: 'general',
    deadline: daysFromNow(11),
    createdAt: daysFromNow(-20),
  },
  {
    id: 'goal-rehearse',
    bandId: 'magistros',
    title: 'Rehearse 8 times before March',
    kind: 'count',
    target: 8,
    progress: 3,
    deadline: daysFromNow(60),
    createdAt: daysFromNow(-14),
  },
  {
    id: 'goal-demo',
    bandId: 'magistros',
    title: 'Record a demo',
    kind: 'checklist',
    tasks: [
      { id: 'demo-1', title: 'Pick three songs', done: true },
      { id: 'demo-2', title: 'Book a studio day', done: true },
      { id: 'demo-3', title: 'Record bass tracks', done: false },
      { id: 'demo-4', title: 'Mix and master', done: false },
    ],
    deadline: daysFromNow(40),
    createdAt: daysFromNow(-10),
  },
];
