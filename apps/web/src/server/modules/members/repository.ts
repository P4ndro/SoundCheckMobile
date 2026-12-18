import type { BandRole } from '@soundcheck/shared';
import { and, eq } from 'drizzle-orm';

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
