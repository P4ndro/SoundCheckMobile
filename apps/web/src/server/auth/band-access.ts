import { and, eq, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers, bands } from '@/server/db/schema';
import { forbidden, notFound } from '@/server/http/errors';

import type { Actor } from './actor';
import { can, type BandRole, type Permission } from './permissions';

/**
 * The one gate in front of every band's data. A band the actor is not in looks
 * exactly like a band that does not exist, so ids cannot be probed.
 */
export async function requireBandPermission(actor: Actor, bandId: string, permission: Permission): Promise<BandRole> {
  const [membership] = await db
    .select({ role: bandMembers.role })
    .from(bandMembers)
    .innerJoin(bands, eq(bands.id, bandMembers.bandId))
    .where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, actor.id), isNull(bands.deletedAt)))
    .limit(1);

  if (!membership) throw notFound('Band');
  if (!can(membership.role, permission)) throw forbidden();
  return membership.role;
}
