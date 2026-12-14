import { z } from 'zod';

export const EVENT_KINDS = ['gig', 'rehearsal', 'meeting'] as const;
export type EventKind = (typeof EVENT_KINDS)[number];

export const RSVP_STATUSES = ['going', 'maybe', 'no'] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export const eventInputSchema = z.strictObject({
  title: z.string().trim().min(1).max(80),
  kind: z.enum(EVENT_KINDS),
  startsAt: z.iso.datetime(),
  location: z.string().trim().max(120),
  notes: z.string().max(2_000),
  /** The setlist the band plays, or null. */
  setlistId: z.uuid().nullable(),
  /** Minutes before the start to remind the band, or null for no reminder. */
  reminderMinutes: z.number().int().min(0).max(10_080).nullable(),
});
export type EventInput = z.infer<typeof eventInputSchema>;

/** Creating accepts an id made on the device, so a retry cannot make a second event. */
export const createEventSchema = eventInputSchema.extend({ id: z.uuid().optional() });

/** Only ever about the caller: nobody can answer for someone else. */
export const rsvpSchema = z.strictObject({ status: z.enum(RSVP_STATUSES) });

export type EventAttendeeDto = { userId: string; status: RsvpStatus };

export type EventDto = EventInput & {
  id: string;
  bandId: string;
  attendees: EventAttendeeDto[];
  updatedAt: string;
  deletedAt: string | null;
};
