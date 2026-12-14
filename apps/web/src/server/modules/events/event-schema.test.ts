import { createEventSchema, rsvpSchema } from '@soundcheck/shared';
import { describe, expect, it } from 'vitest';

const event = {
  title: 'Club Night',
  kind: 'gig',
  startsAt: '2027-01-10T18:00:00.000Z',
  location: 'Mtatsminda',
  notes: '',
  setlistId: null,
  reminderMinutes: 60,
};

describe('event schemas', () => {
  it('accepts a full event, with or without an id from the device', () => {
    expect(createEventSchema.safeParse(event).success).toBe(true);
    expect(createEventSchema.safeParse({ ...event, id: '00000000-0000-4000-8000-000000000001' }).success).toBe(true);
  });

  it('rejects unknown fields, bad dates and unknown kinds', () => {
    expect(createEventSchema.safeParse({ ...event, bandId: 'x' }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...event, startsAt: 'tomorrow' }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...event, kind: 'party' }).success).toBe(false);
  });

  it('keeps the reminder within a week', () => {
    expect(createEventSchema.safeParse({ ...event, reminderMinutes: 10_081 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...event, reminderMinutes: -1 }).success).toBe(false);
    expect(createEventSchema.safeParse({ ...event, reminderMinutes: null }).success).toBe(true);
  });

  it('lets an RSVP carry only a status, never a user', () => {
    expect(rsvpSchema.safeParse({ status: 'going' }).success).toBe(true);
    expect(rsvpSchema.safeParse({ status: 'going', userId: 'x' }).success).toBe(false);
    expect(rsvpSchema.safeParse({ status: 'later' }).success).toBe(false);
  });
});
