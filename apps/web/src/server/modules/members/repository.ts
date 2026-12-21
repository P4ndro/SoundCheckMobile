import type { BandRole } from '@soundcheck/shared';
import { and, eq, sql } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers } from '@/server/db/schema';

export async function findRole(bandId: string, userId: string): Promise<BandRole | undefined> {
  const [row] = await db
    .select({ role: bandMembers.role })
    .from(bandMembers)
    .where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, userId)))
    .limit(1);
  return row?.role;
}

export async function remove(bandId: string, userId: string) {
  await db.delete(bandMembers).where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, userId)));
}

export async function setRole(bandId: string, userId: string, role: 'admin' | 'member') {
  await db
    .update(bandMembers)
    .set({ role })
    .where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, userId)));
}

/**
 * Swaps the roles of the current owner and another member in ONE statement, so the band never has two
 * owners or none, even when two requests race. It changes nothing unless `fromId` is still the owner and
 * `toId` is still a member. Returns whether the swap happened.
 */
export async function transferOwnership(bandId: string, fromId: string, toId: string) {
  const result = await db.execute(sql`
    update band_members
    set role = case when user_id = ${toId}::uuid then 'owner'::band_role else 'admin'::band_role end
    where band_id = ${bandId}::uuid
      and user_id in (${toId}::uuid, ${fromId}::uuid)
      and exists (select 1 from band_members where band_id = ${bandId}::uuid and user_id = ${fromId}::uuid and role = 'owner')
      and exists (select 1 from band_members where band_id = ${bandId}::uuid and user_id = ${toId}::uuid)
    returning user_id
  `);
  return result.rows.length === 2;
}
