import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';

import * as repository from './repository';

export async function listFavorites(actor: Actor, bandId: string) {
  await requireBandPermission(actor, bandId, 'song:read');
  return { songIds: await repository.listIds(bandId, actor.id) };
}

/** Anyone who can see a song can favorite it: it changes nothing for the band. */
export async function setFavorite(actor: Actor, bandId: string, songId: string, on: boolean) {
  await requireBandPermission(actor, bandId, 'song:read');
  if (!(await repository.set(bandId, songId, actor.id, on))) throw notFound('Song');
}
