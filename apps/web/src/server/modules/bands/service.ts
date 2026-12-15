import type { BandInput, BandUpdate } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';
import { removeAvatar, storeAvatar } from '@/server/storage/avatars';

import * as repository from './repository';

export const listMyBands = (actor: Actor) => repository.listForUser(actor.id);

export const createBand = (actor: Actor, input: BandInput) => repository.create(actor.id, input);

export async function getBand(actor: Actor, bandId: string) {
  await requireBandPermission(actor, bandId, 'band:read');
  const band = await repository.detail(bandId, actor.id);
  if (!band) throw notFound('Band');
  return band;
}

export async function updateBand(actor: Actor, bandId: string, input: BandUpdate) {
  const role = await requireBandPermission(actor, bandId, 'band:update');
  const band = await repository.update(bandId, input, role);
  if (!band) throw notFound('Band');
  return band;
}

export async function replaceBandAvatar(actor: Actor, bandId: string, request: Request) {
  const role = await requireBandPermission(actor, bandId, 'band:update');
  const url = await storeAvatar(request, 'bands', bandId);
  const result = await repository.setAvatar(bandId, url, role);
  if (!result) throw notFound('Band');
  await removeAvatar(result.previousUrl);
  return result.band;
}

export async function removeBandAvatar(actor: Actor, bandId: string) {
  const role = await requireBandPermission(actor, bandId, 'band:update');
  const result = await repository.setAvatar(bandId, null, role);
  if (!result) throw notFound('Band');
  await removeAvatar(result.previousUrl);
  return result.band;
}
