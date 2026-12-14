import type { SongInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';

import * as repository from './repository';

// Routes only translate HTTP. The rules live here: check permission first, then touch data.

export async function listSongs(actor: Actor, bandId: string, since?: Date) {
  await requireBandPermission(actor, bandId, 'song:read');
  const { rows, hasMore } = await repository.list(bandId, since);
  return { songs: rows.map(repository.toDto), hasMore };
}

export async function getSong(actor: Actor, bandId: string, songId: string) {
  await requireBandPermission(actor, bandId, 'song:read');
  const row = await repository.find(bandId, songId);
  if (!row) throw notFound('Song');
  return repository.toDto(row);
}

export async function createSong(actor: Actor, bandId: string, input: SongInput, id?: string) {
  await requireBandPermission(actor, bandId, 'song:write');
  const { row, created } = await repository.insert(bandId, actor.id, input, id);
  return { song: repository.toDto(row), created };
}

export async function updateSong(actor: Actor, bandId: string, songId: string, input: SongInput) {
  await requireBandPermission(actor, bandId, 'song:write');
  const row = await repository.update(bandId, songId, input);
  if (!row) throw notFound('Song');
  return repository.toDto(row);
}

export async function deleteSong(actor: Actor, bandId: string, songId: string) {
  await requireBandPermission(actor, bandId, 'song:delete');
  if (!(await repository.remove(bandId, songId))) throw notFound('Song');
}
