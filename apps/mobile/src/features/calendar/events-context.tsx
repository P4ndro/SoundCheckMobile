import type { EventDto, RsvpStatus } from '@soundcheck/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { createContext, use, type ReactNode } from 'react';

import { useCurrentUser } from '@/features/auth/use-session';
import { useCurrentBand } from '@/features/bands/bands-context';
import { api } from '@/lib/api';
import { newId } from '@/lib/id';
import { writeThrough } from '@/lib/optimistic';

import type { CalendarEvent, EventInput } from './types';

type EventsState = {
  /** The current band's events, soonest first. */
  events: CalendarEvent[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
  /** Forms wait for the server, and get its error. */
  addEvent: (input: EventInput) => Promise<void>;
  updateEvent: (id: string, input: EventInput) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  /** The signed-in person's own answer. Shows at once and saves in the background. */
  respond: (id: string, status: RsvpStatus) => void;
};

const EventsContext = createContext<EventsState | null>(null);
const NONE: CalendarEvent[] = [];

function toEvent({ deletedAt: _deletedAt, updatedAt: _updatedAt, ...event }: EventDto): CalendarEvent {
  return event;
}

const bySoonest = (a: CalendarEvent, b: CalendarEvent) => a.startsAt.localeCompare(b.startsAt) || a.id.localeCompare(b.id);

export function EventsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const { id: bandId } = useCurrentBand();
  const me = useCurrentUser();
  const key = ['events', bandId] as const;
  const path = `/bands/${bandId}/events`;

  const query = useQuery({
    queryKey: key,
    queryFn: async () => {
      // One page holds up to 500 events. Paging comes with offline sync.
      const { events } = await api<{ events: EventDto[] }>(path);
      return events.map(toEvent).sort(bySoonest);
    },
  });

  const put = (event: CalendarEvent) =>
    queryClient.setQueryData<CalendarEvent[]>(key, (list) =>
      [...(list ?? []).filter((item) => item.id !== event.id), event].sort(bySoonest),
    );

  const state: EventsState = {
    events: query.data ?? NONE,
    isLoading: query.isPending,
    error: query.data ? null : query.error,
    refetch: () => void query.refetch(),
    addEvent: async (input) => {
      // The id is made here, so a retried request cannot create the event twice.
      put(toEvent(await api<EventDto>(path, { method: 'POST', body: { id: newId(), ...input } })));
    },
    updateEvent: async (id, input) => {
      put(toEvent(await api<EventDto>(`${path}/${id}`, { method: 'PUT', body: input })));
    },
    deleteEvent: async (id) => {
      await api<void>(`${path}/${id}`, { method: 'DELETE' });
      queryClient.setQueryData<CalendarEvent[]>(key, (list) => (list ?? []).filter((item) => item.id !== id));
    },
    respond: (id, status) =>
      writeThrough<CalendarEvent[]>({
        queryClient,
        key,
        apply: (list) =>
          list.map((event) =>
            event.id === id
              ? { ...event, attendees: [...event.attendees.filter((who) => who.userId !== me.id), { userId: me.id, status }] }
              : event,
          ),
        send: () => api(`${path}/${id}/rsvp`, { method: 'PUT', body: { status } }),
        queue: `rsvp:${id}`,
      }),
  };

  return <EventsContext value={state}>{children}</EventsContext>;
}

export function useEvents() {
  const state = use(EventsContext);
  if (!state) throw new Error('useEvents must be used inside EventsProvider');
  return state;
}
