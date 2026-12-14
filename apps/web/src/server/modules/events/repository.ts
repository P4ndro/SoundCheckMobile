import { randomUUID } from 'node:crypto';

import type { EventAttendeeDto, EventDto, EventInput, RsvpStatus } from '@soundcheck/shared';
import { and, asc, eq, gte, inArray, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { uniqueViolation } from '@/server/db/errors';
import { eventAttendees, events } from '@/server/db/schema';
import { conflict } from '@/server/http/errors';
import * as setlistRepository from '@/server/modules/setlists/repository';

type EventRow = typeof events.$inferSelect;

/** Most events one response may carry. `hasMore` tells the device to ask again. */
export const PAGE_SIZE = 500;

function toDto(row: EventRow, attendees: EventAttendeeDto[]): EventDto {
  return {
    id: row.id,
    bandId: row.bandId,
    title: row.title,
    kind: row.kind,
    startsAt: row.startsAt.toISOString(),
    location: row.location,
    notes: row.notes,
    setlistId: row.setlistId,
    reminderMinutes: row.reminderMinutes,
    attendees: row.deletedAt ? [] : attendees,
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

async function attendeesFor(eventIds: string[]) {
  const byEvent = new Map<string, EventAttendeeDto[]>();
  if (eventIds.length === 0) return byEvent;
  const rows = await db
    .select({ eventId: eventAttendees.eventId, userId: eventAttendees.userId, status: eventAttendees.status })
    .from(eventAttendees)
    .where(inArray(eventAttendees.eventId, eventIds))
    .orderBy(asc(eventAttendees.respondedAt), asc(eventAttendees.userId));
  for (const { eventId, ...attendee } of rows) byEvent.set(eventId, [...(byEvent.get(eventId) ?? []), attendee]);
  return byEvent;
}

// Every query names the band as well as the event, so an id from another band matches nothing.
const live = (bandId: string, eventId: string) =>
  and(eq(events.id, eventId), eq(events.bandId, bandId), isNull(events.deletedAt));

/** Same rules as songs: with `since` it includes deleted events, and the bound is inclusive. */
export async function list(bandId: string, since?: Date) {
  const rows = await db
    .select()
    .from(events)
    .where(
      since
        ? and(eq(events.bandId, bandId), gte(events.updatedAt, since))
        : and(eq(events.bandId, bandId), isNull(events.deletedAt)),
    )
    .orderBy(asc(events.updatedAt), asc(events.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  const attendees = await attendeesFor(page.map((row) => row.id));
  return { events: page.map((row) => toDto(row, attendees.get(row.id) ?? [])), hasMore: rows.length > PAGE_SIZE };
}

export async function find(bandId: string, eventId: string) {
  const [row] = await db.select().from(events).where(live(bandId, eventId)).limit(1);
  if (!row) return undefined;
  return toDto(row, (await attendeesFor([row.id])).get(row.id) ?? []);
}

/** An id that is already taken is a retry only when the same person made it in the same band. */
async function retryOf(bandId: string, actorId: string, eventId: string) {
  const [row] = await db.select({ createdBy: events.createdBy }).from(events).where(live(bandId, eventId)).limit(1);
  const event = row?.createdBy === actorId ? await find(bandId, eventId) : undefined;
  if (!event) throw conflict('That id is already in use.');
  return event;
}

export async function insert(bandId: string, actorId: string, input: EventInput, id?: string) {
  await setlistRepository.assertInBand(bandId, input.setlistId);
  const eventId = id ?? randomUUID();
  try {
    const [row] = await db
      .insert(events)
      .values({ ...input, startsAt: new Date(input.startsAt), id: eventId, bandId, createdBy: actorId })
      .returning();
    if (!row) throw new Error('The event was not created.');
    return { event: toDto(row, []), created: true };
  } catch (error) {
    if (!id || !uniqueViolation(error)) throw error;
    return { event: await retryOf(bandId, actorId, eventId), created: false };
  }
}

export async function update(bandId: string, eventId: string, input: EventInput) {
  await setlistRepository.assertInBand(bandId, input.setlistId);
  const [row] = await db
    .update(events)
    .set({ ...input, startsAt: new Date(input.startsAt) })
    .where(live(bandId, eventId))
    .returning();
  if (!row) return undefined;
  return toDto(row, (await attendeesFor([row.id])).get(row.id) ?? []);
}

/** The caller's own answer. It marks the event changed, so other devices pick it up. */
export async function respond(bandId: string, eventId: string, userId: string, status: RsvpStatus) {
  const [row] = await db.select({ id: events.id }).from(events).where(live(bandId, eventId)).limit(1);
  if (!row) return undefined;
  const now = new Date();
  await db.batch([
    db
      .insert(eventAttendees)
      .values({ eventId, userId, status, respondedAt: now })
      .onConflictDoUpdate({ target: [eventAttendees.eventId, eventAttendees.userId], set: { status, respondedAt: now } }),
    db.update(events).set({ updatedAt: now }).where(eq(events.id, eventId)),
  ]);
  return find(bandId, eventId);
}

/** Soft delete: the row stays so devices that were offline learn about it. */
export async function remove(bandId: string, eventId: string) {
  const now = new Date();
  const [row] = await db
    .update(events)
    .set({ deletedAt: now, updatedAt: now })
    .where(live(bandId, eventId))
    .returning({ id: events.id });
  return row;
}
