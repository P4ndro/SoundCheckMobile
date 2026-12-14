import type { SongDto, SongInput } from '@soundcheck/shared';
import { and, asc, eq, gte, inArray, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { setlistSongs, setlists, songs } from '@/server/db/schema';
import { conflict } from '@/server/http/errors';

type SongRow = typeof songs.$inferSelect;

/** Most songs one response may carry. `hasMore` tells the device to ask again. */
export const PAGE_SIZE = 500;

export function toDto(row: SongRow): SongDto {
  return {
    id: row.id,
    bandId: row.bandId,
    title: row.title,
    genre: row.genre,
    status: row.status,
    durationSeconds: row.durationSeconds,
    key: row.key,
    bpm: row.bpm,
    tuning: row.tuning,
    lyrics: row.lyrics,
    notes: row.notes,
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

// Every query below names the band as well as the song, so an id from another band matches nothing.

/**
 * Without `since`: the band's songs. With it: everything changed from that moment on,
 * deleted songs included, so devices can sync. The bound is inclusive; devices dedupe by id.
 */
export async function list(bandId: string, since?: Date) {
  const rows = await db
    .select()
    .from(songs)
    .where(
      since
        ? and(eq(songs.bandId, bandId), gte(songs.updatedAt, since))
        : and(eq(songs.bandId, bandId), isNull(songs.deletedAt)),
    )
    .orderBy(asc(songs.updatedAt), asc(songs.id))
    .limit(PAGE_SIZE + 1);
  return { rows: rows.slice(0, PAGE_SIZE), hasMore: rows.length > PAGE_SIZE };
}

export async function find(bandId: string, songId: string) {
  const [row] = await db
    .select()
    .from(songs)
    .where(and(eq(songs.id, songId), eq(songs.bandId, bandId), isNull(songs.deletedAt)))
    .limit(1);
  return row;
}

/** Creating twice with the same id returns the first song, but only for the same person and band. */
export async function insert(bandId: string, actorId: string, input: SongInput, id?: string) {
  const [created] = await db
    .insert(songs)
    .values({ ...input, ...(id ? { id } : {}), bandId, createdBy: actorId })
    .onConflictDoNothing({ target: songs.id })
    .returning();
  if (created) return { row: created, created: true };

  const [existing] = id ? await db.select().from(songs).where(eq(songs.id, id)).limit(1) : [];
  if (!existing || existing.bandId !== bandId || existing.createdBy !== actorId) {
    throw conflict('That id is already in use.');
  }
  return { row: existing, created: false };
}

export async function update(bandId: string, songId: string, input: SongInput) {
  const [row] = await db
    .update(songs)
    .set(input)
    .where(and(eq(songs.id, songId), eq(songs.bandId, bandId), isNull(songs.deletedAt)))
    .returning();
  return row;
}

/**
 * Soft delete: the row stays so devices that were offline learn about it. The song also leaves
 * every setlist, and those setlists are marked changed, all in one transaction.
 */
export async function remove(bandId: string, songId: string) {
  // Checked first, so another band's song id can never reach the statements below.
  if (!(await find(bandId, songId))) return undefined;
  const now = new Date();
  await db.batch([
    db
      .update(setlists)
      .set({ updatedAt: now })
      .where(
        and(
          eq(setlists.bandId, bandId),
          inArray(setlists.id, db.select({ id: setlistSongs.setlistId }).from(setlistSongs).where(eq(setlistSongs.songId, songId))),
        ),
      ),
    db.delete(setlistSongs).where(eq(setlistSongs.songId, songId)),
    db
      .update(songs)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(songs.id, songId), eq(songs.bandId, bandId))),
  ]);
  return { id: songId };
}
