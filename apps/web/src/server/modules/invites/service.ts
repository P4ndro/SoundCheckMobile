import { inviteCodeSchema, type BandSummaryDto, type InviteDto, type InvitePreviewDto } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { uniqueViolation } from '@/server/db/errors';
import { conflict, notFound } from '@/server/http/errors';
import { rateLimit } from '@/server/http/rate-limit';
import * as bands from '@/server/modules/bands/repository';

import { generateInviteCode } from './code';
import * as repository from './repository';

const ATTEMPTS = 5;

/** Guessing codes is the one way to attack invites, so every try costs one of a few per minute. */
const TRIES_PER_MINUTE = 10;
const limitTries = (actor: Actor) => rateLimit(`invite:${actor.id}`, TRIES_PER_MINUTE, 60);

/** A malformed code can never match one, so it is a plain "not found". */
function parseCode(value: string) {
  const result = inviteCodeSchema.safeParse(value);
  if (!result.success) throw notFound('Invite');
  return result.data;
}

/** Tries a few random codes. A clash is astronomically rare, but the database decides, not luck. */
async function withFreshCode(make: (code: string) => Promise<InviteDto>): Promise<InviteDto> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      return await make(generateInviteCode());
    } catch (error) {
      if (!uniqueViolation(error)) throw error;
    }
  }
  throw new Error('Could not make a unique invite code.');
}

/** The band's current code. The first request after it expired, or the first ever, makes a new one. */
export async function getInvite(actor: Actor, bandId: string): Promise<InviteDto> {
  await requireBandPermission(actor, bandId, 'invite:read');
  return (await repository.findActive(bandId)) ?? withFreshCode((code) => repository.create(bandId, actor.id, code));
}

/** Stops the old code and starts a new one, for when it leaked. */
export async function replaceInvite(actor: Actor, bandId: string): Promise<InviteDto> {
  await requireBandPermission(actor, bandId, 'invite:create');
  return withFreshCode((code) => repository.replace(bandId, actor.id, code));
}

export async function previewInvite(actor: Actor, rawCode: string): Promise<InvitePreviewDto> {
  await limitTries(actor);
  const found = await repository.findBandByCode(parseCode(rawCode), actor.id);
  if (!found) throw notFound('Invite');
  const { band, memberCount, alreadyMember } = found;
  return {
    band: { name: band.name, genre: band.genre, city: band.city, color: band.color, avatarUrl: band.avatarUrl },
    memberCount,
    alreadyMember,
  };
}

export async function joinWithInvite(actor: Actor, rawCode: string): Promise<BandSummaryDto> {
  await limitTries(actor);
  const found = await repository.findBandByCode(parseCode(rawCode), actor.id);
  if (!found) throw notFound('Invite');

  const result = await repository.addMember(found.band.id, actor.id);
  if (result === 'full') throw conflict('This band is full.');

  const band = await bands.detail(found.band.id, actor.id);
  if (!band) throw notFound('Band');
  const { members: _members, ...summary } = band;
  return summary;
}
