import { INVITE_LIFETIME_DAYS, MAX_BAND_MEMBERS, type InviteDto } from '@soundcheck/shared';
import { and, count, desc, eq, gt, isNull, sql } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandInvites, bandMembers, bands } from '@/server/db/schema';

type InviteRow = typeof bandInvites.$inferSelect;

const toDto = (row: InviteRow): InviteDto => ({ code: row.code, expiresAt: row.expiresAt.toISOString() });
const expiry = () => new Date(Date.now() + INVITE_LIFETIME_DAYS * 24 * 60 * 60 * 1000);

/** The band's code that still works, if it has one. */
export async function findActive(bandId: string): Promise<InviteDto | undefined> {
  const [row] = await db
    .select()
    .from(bandInvites)
    .where(and(eq(bandInvites.bandId, bandId), isNull(bandInvites.revokedAt), gt(bandInvites.expiresAt, new Date())))
    .orderBy(desc(bandInvites.createdAt))
    .limit(1);
  return row ? toDto(row) : undefined;
}

/** Makes a new code. Throws the database's unique violation if the code is taken, so the caller can try another. */
export async function create(bandId: string, userId: string, code: string): Promise<InviteDto> {
  const [row] = await db.insert(bandInvites).values({ bandId, code, createdBy: userId, expiresAt: expiry() }).returning();
  if (!row) throw new Error('The invite was not created.');
  return toDto(row);
}

/** Makes the old codes stop working and the new one start, together. */
export async function replace(bandId: string, userId: string, code: string): Promise<InviteDto> {
  const [, [row]] = await db.batch([
    db
      .update(bandInvites)
      .set({ revokedAt: new Date() })
      .where(and(eq(bandInvites.bandId, bandId), isNull(bandInvites.revokedAt))),
    db.insert(bandInvites).values({ bandId, code, createdBy: userId, expiresAt: expiry() }).returning(),
  ]);
  if (!row) throw new Error('The invite was not created.');
  return toDto(row);
}

/** The band a working code leads to, with how many people are in it. Undefined for unknown, expired or replaced codes. */
export async function findBandByCode(code: string, userId: string) {
  const [row] = await db
    .select({ band: bands })
    .from(bandInvites)
    .innerJoin(bands, eq(bands.id, bandInvites.bandId))
    .where(
      and(eq(bandInvites.code, code), isNull(bandInvites.revokedAt), gt(bandInvites.expiresAt, new Date()), isNull(bands.deletedAt)),
    )
    .limit(1);
  if (!row) return undefined;

  const [[members], [membership]] = await Promise.all([
    db.select({ value: count() }).from(bandMembers).where(eq(bandMembers.bandId, row.band.id)),
    db
      .select({ userId: bandMembers.userId })
      .from(bandMembers)
      .where(and(eq(bandMembers.bandId, row.band.id), eq(bandMembers.userId, userId)))
      .limit(1),
  ]);
  return { band: row.band, memberCount: members?.value ?? 0, alreadyMember: Boolean(membership) };
}

export type JoinResult = 'joined' | 'already_member' | 'full';

/**
 * Adds the person as a member in one statement that also checks the size limit, so two people
 * joining at once cannot go past it. Joining twice is not an error.
 */
export async function addMember(bandId: string, userId: string): Promise<JoinResult> {
  const inserted = await db.execute(sql`
    insert into band_members (band_id, user_id, role, instrument)
    select ${bandId}::uuid, ${userId}::uuid, 'member', coalesce((select instrument from users where id = ${userId}::uuid), '')
    where (select count(*) from band_members where band_id = ${bandId}::uuid) < ${MAX_BAND_MEMBERS}
    on conflict do nothing
    returning user_id
  `);
  if (inserted.rows.length > 0) return 'joined';

  const [membership] = await db
    .select({ userId: bandMembers.userId })
    .from(bandMembers)
    .where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, userId)))
    .limit(1);
  return membership ? 'already_member' : 'full';
}
