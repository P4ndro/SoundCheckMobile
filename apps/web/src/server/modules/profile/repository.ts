import type { ProfileDto, ProfileInput } from '@soundcheck/shared';
import { eq, sql } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers, users } from '@/server/db/schema';

type UserRow = typeof users.$inferSelect;

const toDto = (row: UserRow): ProfileDto => ({
  id: row.id,
  name: row.name,
  instrument: row.instrument,
  bio: row.bio,
  avatarUrl: row.avatarUrl,
  onboarded: row.onboardedAt !== null,
});

export async function find(userId: string) {
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return row ? toDto(row) : undefined;
}

/**
 * Saving the profile also marks the person as onboarded, the first time only.
 * The instrument is copied to every band the person is in, so bandmates always see the current one.
 */
export async function update(userId: string, input: ProfileInput) {
  const [[row]] = await db.batch([
    db
      .update(users)
      .set({ ...input, onboardedAt: sql`coalesce(${users.onboardedAt}, now())` })
      .where(eq(users.id, userId))
      .returning(),
    db.update(bandMembers).set({ instrument: input.instrument }).where(eq(bandMembers.userId, userId)),
  ]);
  return row ? toDto(row) : undefined;
}

/** Returns the picture it replaced, so the caller can delete the old file. */
export async function setAvatar(userId: string, avatarUrl: string | null) {
  const [previous] = await db.select({ avatarUrl: users.avatarUrl }).from(users).where(eq(users.id, userId)).limit(1);
  const [row] = await db.update(users).set({ avatarUrl }).where(eq(users.id, userId)).returning();
  return row ? { profile: toDto(row), previousUrl: previous?.avatarUrl ?? null } : undefined;
}
