import type { MemberRoleInput, TransferOwnerInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { canRemoveMember } from '@/server/auth/permissions';
import { conflict, forbidden, notFound } from '@/server/http/errors';

import * as repository from './repository';

/** Leaving is always allowed, except for the owner. Removing someone else follows `canRemoveMember`. */
export async function removeMember(actor: Actor, bandId: string, userId: string) {
  const actorRole = await requireBandPermission(actor, bandId, 'band:read');
  const targetRole = await repository.findRole(bandId, userId);
  if (!targetRole) throw notFound('Member');

  if (userId === actor.id) {
    if (actorRole === 'owner') throw conflict('The owner cannot leave the band.');
  } else if (!canRemoveMember(actorRole, targetRole)) {
    throw forbidden();
  }
  await repository.remove(bandId, userId);
}

/** Owners make people admins, or take that back. The owner's own role never changes. */
export async function changeRole(actor: Actor, bandId: string, userId: string, input: MemberRoleInput) {
  await requireBandPermission(actor, bandId, 'member:role');
  const targetRole = await repository.findRole(bandId, userId);
  if (!targetRole) throw notFound('Member');
  if (targetRole === 'owner') throw forbidden();
  await repository.setRole(bandId, userId, input.role);
  return { userId, role: input.role };
}

/** The owner gives the band to another member. They stay on as an admin. */
export async function transferOwnership(actor: Actor, bandId: string, input: TransferOwnerInput) {
  await requireBandPermission(actor, bandId, 'band:transfer');
  if (input.userId === actor.id) throw conflict('You already own this band.');
  if (!(await repository.findRole(bandId, input.userId))) throw notFound('Member');
  if (!(await repository.transferOwnership(bandId, actor.id, input.userId))) {
    throw conflict('Ownership changed while you were doing this. Reload and try again.');
  }
}
