import { randomUUID } from 'node:crypto';

import {
  BAND_COLORS,
  type BandDetailDto,
  type BandInput,
  type BandMemberDto,
  type BandSummaryDto,
  type BandUpdate,
} from '@soundcheck/shared';
import { and, asc, count, eq, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers, bands, users } from '@/server/db/schema';

type BandRow = typeof bands.$inferSelect;
type Role = typeof bandMembers.$inferSelect.role;

function toSummary(row: BandRow, role: Role): BandSummaryDto {
  return {
    id: row.id,
    name: row.name,
    genre: row.genre,
    city: row.city,
    bio: row.bio,
    color: row.color,
    avatarUrl: row.avatarUrl,
    role,
  };
}

export async function listForUser(userId: string): Promise<BandSummaryDto[]> {
  const rows = await db
    .select({ band: bands, role: bandMembers.role })
    .from(bandMembers)
    .innerJoin(bands, eq(bands.id, bandMembers.bandId))
    .where(and(eq(bandMembers.userId, userId), isNull(bands.deletedAt)))
    .orderBy(asc(bands.name));
  return rows.map(({ band, role }) => toSummary(band, role));
}

export async function detail(bandId: string, userId: string): Promise<BandDetailDto | undefined> {
  const [row] = await db
    .select({ band: bands, role: bandMembers.role })
    .from(bandMembers)
    .innerJoin(bands, eq(bands.id, bandMembers.bandId))
    .where(and(eq(bandMembers.bandId, bandId), eq(bandMembers.userId, userId), isNull(bands.deletedAt)))
    .limit(1);
  if (!row) return undefined;

  const rows = await db
    .select({
      userId: users.id,
      name: users.name,
      instrument: bandMembers.instrument,
      bio: users.bio,
      avatarUrl: users.avatarUrl,
      role: bandMembers.role,
      joinedAt: bandMembers.joinedAt,
    })
    .from(bandMembers)
    .innerJoin(users, eq(users.id, bandMembers.userId))
    .where(eq(bandMembers.bandId, bandId))
    .orderBy(asc(bandMembers.joinedAt));
  const members: BandMemberDto[] = rows.map((member) => ({ ...member, joinedAt: member.joinedAt.toISOString() }));
  return { ...toSummary(row.band, row.role), members };
}

/** Makes the band and its owner in one transaction, so a band never exists without one. */
export async function create(userId: string, input: BandInput): Promise<BandSummaryDto> {
  const [[owned], [user]] = await Promise.all([
    db.select({ value: count() }).from(bandMembers).where(eq(bandMembers.userId, userId)),
    db.select({ instrument: users.instrument }).from(users).where(eq(users.id, userId)).limit(1),
  ]);
  const id = randomUUID();
  const color = BAND_COLORS[(owned?.value ?? 0) % BAND_COLORS.length] ?? BAND_COLORS[0];

  const [[band]] = await db.batch([
    db.insert(bands).values({ ...input, id, color }).returning(),
    db.insert(bandMembers).values({ bandId: id, userId, role: 'owner', instrument: user?.instrument ?? '' }),
  ]);
  if (!band) throw new Error('The band was not created.');
  return toSummary(band, 'owner');
}

export async function update(bandId: string, input: BandUpdate, role: Role): Promise<BandSummaryDto | undefined> {
  const [row] = await db
    .update(bands)
    .set(input)
    .where(and(eq(bands.id, bandId), isNull(bands.deletedAt)))
    .returning();
  return row ? toSummary(row, role) : undefined;
}

/** Returns the picture it replaced, so the caller can delete the old file. */
export async function setAvatar(bandId: string, avatarUrl: string | null, role: Role) {
  const [previous] = await db.select({ avatarUrl: bands.avatarUrl }).from(bands).where(eq(bands.id, bandId)).limit(1);
  const [row] = await db
    .update(bands)
    .set({ avatarUrl })
    .where(and(eq(bands.id, bandId), isNull(bands.deletedAt)))
    .returning();
  return row ? { band: toSummary(row, role), previousUrl: previous?.avatarUrl ?? null } : undefined;
}
