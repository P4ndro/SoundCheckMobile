import type { SetlistInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';

import * as repository from './repository';

export async function listSetlists(actor: Actor, bandId: string, since?: Date) {
  await requireBandPermission(actor, bandId, 'setlist:read');
  return repository.list(bandId, since);
}

export async function getSetlist(actor: Actor, bandId: string, setlistId: string) {
  await requireBandPermission(actor, bandId, 'setlist:read');
  const setlist = await repository.find(bandId, setlistId);
  if (!setlist) throw notFound('Setlist');
  return setlist;
}

export async function createSetlist(actor: Actor, bandId: string, input: SetlistInput, songIds: string[], id?: string) {
  await requireBandPermission(actor, bandId, 'setlist:write');
  return repository.insert(bandId, actor.id, input, songIds, id);
}

export async function updateSetlist(actor: Actor, bandId: string, setlistId: string, input: SetlistInput) {
  await requireBandPermission(actor, bandId, 'setlist:write');
  const setlist = await repository.updateDetails(bandId, setlistId, input);
  if (!setlist) throw notFound('Setlist');
  return setlist;
}

export async function setSetlistSongs(actor: Actor, bandId: string, setlistId: string, songIds: string[]) {
  await requireBandPermission(actor, bandId, 'setlist:write');
  const setlist = await repository.replaceSongs(bandId, setlistId, songIds);
  if (!setlist) throw notFound('Setlist');
  return setlist;
}

export async function deleteSetlist(actor: Actor, bandId: string, setlistId: string) {
  await requireBandPermission(actor, bandId, 'setlist:delete');
  if (!(await repository.remove(bandId, setlistId))) throw notFound('Setlist');
}
