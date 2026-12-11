import { daysBetween } from './dates';
import type { CalendarEvent, Goal } from './types';

export type AgendaItem =
  | { type: 'event'; id: string; date: Date; event: CalendarEvent }
  | { type: 'goal'; id: string; date: Date; goal: Goal };

/** Events plus goal deadlines, oldest first. Pass only the goals that should appear. */
export function buildAgenda(events: CalendarEvent[], goals: Goal[]): AgendaItem[] {
  const items: AgendaItem[] = [
    ...events.map((event): AgendaItem => ({ type: 'event', id: event.id, date: new Date(event.startsAt), event })),
    ...goals.flatMap((goal): AgendaItem[] =>
      goal.deadline ? [{ type: 'goal', id: goal.id, date: new Date(goal.deadline), goal }] : [],
    ),
  ];
  return items.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export const itemsOnDay = (items: AgendaItem[], day: Date) => items.filter((item) => daysBetween(day, item.date) === 0);
