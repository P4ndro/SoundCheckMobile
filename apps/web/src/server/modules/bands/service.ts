import type { BandInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { notFound } from '@/server/http/errors';

import * as repository from './repository';

export const listMyBands = (actor: Actor) => repository.listForUser(actor.id);

export const createBand = (actor: Actor, input: BandInput) => repository.create(actor.id, input);

export async function getBand(actor: Actor, bandId: string) {
  await requireBandPermission(actor, bandId, 'band:read');
  const band = await repository.detail(bandId, actor.id);
  if (!band) throw notFound('Band');
  return band;
}
