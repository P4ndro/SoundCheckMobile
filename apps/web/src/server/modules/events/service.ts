import type { EventInput, RsvpStatus } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';

import * as repository from './repository';

export async function listEvents(actor: Actor, bandId: string, since?: Date) {
  await requireBandPermission(actor, bandId, 'event:read');
  return repository.list(bandId, since);
}

export async function getEvent(actor: Actor, bandId: string, eventId: string) {
  await requireBandPermission(actor, bandId, 'event:read');
  const event = await repository.find(bandId, eventId);
  if (!event) throw notFound('Event');
  return event;
}

export async function createEvent(actor: Actor, bandId: string, input: EventInput, id?: string) {
  await requireBandPermission(actor, bandId, 'event:write');
  return repository.insert(bandId, actor.id, input, id);
}

export async function updateEvent(actor: Actor, bandId: string, eventId: string, input: EventInput) {
  await requireBandPermission(actor, bandId, 'event:write');
  const event = await repository.update(bandId, eventId, input);
  if (!event) throw notFound('Event');
  return event;
}

export async function respondToEvent(actor: Actor, bandId: string, eventId: string, status: RsvpStatus) {
  await requireBandPermission(actor, bandId, 'event:write');
  const event = await repository.respond(bandId, eventId, actor.id, status);
  if (!event) throw notFound('Event');
  return event;
}

export async function deleteEvent(actor: Actor, bandId: string, eventId: string) {
  await requireBandPermission(actor, bandId, 'event:delete');
  if (!(await repository.remove(bandId, eventId))) throw notFound('Event');
}
