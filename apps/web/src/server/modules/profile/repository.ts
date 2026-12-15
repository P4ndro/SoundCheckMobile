import type { ProfileDto, ProfileInput } from '@soundcheck/shared';
import { eq, sql } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { users } from '@/server/db/schema';

type UserRow = typeof users.$inferSelect;

const toDto = (row: UserRow): ProfileDto => ({
  id: row.id,
  name: row.name,
  instrument: row.instrument,
  onboarded: row.onboardedAt !== null,
});

export async function find(userId: string) {
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return row ? toDto(row) : undefined;
}

/** Saving the profile also marks the person as onboarded, the first time only. */
export async function update(userId: string, input: ProfileInput) {
  const [row] = await db
    .update(users)
    .set({ ...input, onboardedAt: sql`coalesce(${users.onboardedAt}, now())` })
    .where(eq(users.id, userId))
    .returning();
  return row ? toDto(row) : undefined;
}
