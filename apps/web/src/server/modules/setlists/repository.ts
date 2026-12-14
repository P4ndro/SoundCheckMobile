import { randomUUID } from 'node:crypto';

import type { SetlistDto, SetlistInput } from '@soundcheck/shared';
import { and, asc, eq, gte, inArray, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { uniqueViolation } from '@/server/db/errors';
import { events, goals, setlistSongs, setlists, songs } from '@/server/db/schema';
import { conflict, invalid } from '@/server/http/errors';

type SetlistRow = typeof setlists.$inferSelect;

const NAME_INDEX = 'setlists_band_name_idx';
const NAME_TAKEN = 'You already have a setlist with this name.';

/** Most setlists one response may carry. `hasMore` tells the device to ask again. */
export const PAGE_SIZE = 500;

function toDto(row: SetlistRow, songIds: string[]): SetlistDto {
  return {
    id: row.id,
    bandId: row.bandId,
    name: row.name,
    pinned: row.pinned,
    songIds,
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

/** Song ids per setlist, in playing order. */
async function songIdsFor(setlistIds: string[]) {
  const byList = new Map<string, string[]>();
  if (setlistIds.length === 0) return byList;
  const links = await db
    .select({ setlistId: setlistSongs.setlistId, songId: setlistSongs.songId })
    .from(setlistSongs)
    .where(inArray(setlistSongs.setlistId, setlistIds))
    .orderBy(asc(setlistSongs.position));
  for (const { setlistId, songId } of links) byList.set(setlistId, [...(byList.get(setlistId) ?? []), songId]);
  return byList;
}

// Every query below names the band as well as the setlist, so an id from another band matches nothing.

/** Same rules as songs: with `since` it includes deleted setlists, and the bound is inclusive. */
export async function list(bandId: string, since?: Date) {
  const rows = await db
    .select()
    .from(setlists)
    .where(
      since
        ? and(eq(setlists.bandId, bandId), gte(setlists.updatedAt, since))
        : and(eq(setlists.bandId, bandId), isNull(setlists.deletedAt)),
    )
    .orderBy(asc(setlists.updatedAt), asc(setlists.id))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  const songIds = await songIdsFor(page.map((row) => row.id));
  return { setlists: page.map((row) => toDto(row, songIds.get(row.id) ?? [])), hasMore: rows.length > PAGE_SIZE };
}

export async function find(bandId: string, setlistId: string) {
  const [row] = await db
    .select()
    .from(setlists)
    .where(and(eq(setlists.id, setlistId), eq(setlists.bandId, bandId), isNull(setlists.deletedAt)))
    .limit(1);
  if (!row) return undefined;
  return toDto(row, (await songIdsFor([row.id])).get(row.id) ?? []);
}

/** Every song must belong to this band and still exist. */
async function assertSongsInBand(bandId: string, songIds: string[]) {
  if (songIds.length === 0) return;
  const found = await db
    .select({ id: songs.id })
    .from(songs)
    .where(and(eq(songs.bandId, bandId), isNull(songs.deletedAt), inArray(songs.id, songIds)));
  if (found.length !== songIds.length) {
    throw invalid([{ path: 'songIds', message: 'Some songs are not in this band.' }]);
  }
}

/** A linked setlist must be a live one in this band. Null means no link. */
export async function assertInBand(bandId: string, setlistId: string | null) {
  if (!setlistId) return;
  const [row] = await db
    .select({ id: setlists.id })
    .from(setlists)
    .where(and(eq(setlists.id, setlistId), eq(setlists.bandId, bandId), isNull(setlists.deletedAt)))
    .limit(1);
  if (!row) throw invalid([{ path: 'setlistId', message: 'That setlist is not in this band.' }]);
}

/** A repeated create with the same id returns the first setlist, but only for the same person and band. */
async function earlierCreate(bandId: string, actorId: string, id: string) {
  const [existing] = await db.select().from(setlists).where(eq(setlists.id, id)).limit(1);
  if (!existing || existing.bandId !== bandId || existing.createdBy !== actorId) {
    throw conflict('That id is already in use.');
  }
  return toDto(existing, (await songIdsFor([existing.id])).get(existing.id) ?? []);
}

export async function insert(bandId: string, actorId: string, input: SetlistInput, songIds: string[], id?: string) {
  if (id) {
    const [taken] = await db.select({ id: setlists.id }).from(setlists).where(eq(setlists.id, id)).limit(1);
    if (taken) return { setlist: await earlierCreate(bandId, actorId, id), created: false };
  }
  await assertSongsInBand(bandId, songIds);

  const setlistId = id ?? randomUUID();
  const create = db.insert(setlists).values({ ...input, id: setlistId, bandId, createdBy: actorId });
  try {
    if (songIds.length === 0) await create;
    else await db.batch([create, db.insert(setlistSongs).values(songIds.map((songId, position) => ({ setlistId, songId, position })))]);
  } catch (error) {
    const violation = uniqueViolation(error);
    if (!violation) throw error;
    if (violation.constraint === NAME_INDEX) throw conflict(NAME_TAKEN);
    // Two identical creates raced; the other one won.
    return { setlist: await earlierCreate(bandId, actorId, setlistId), created: false };
  }
  const setlist = await find(bandId, setlistId);
  if (!setlist) throw new Error('The setlist was not created.');
  return { setlist, created: true };
}

export async function updateDetails(bandId: string, setlistId: string, input: SetlistInput) {
  try {
    const [row] = await db
      .update(setlists)
      .set(input)
      .where(and(eq(setlists.id, setlistId), eq(setlists.bandId, bandId), isNull(setlists.deletedAt)))
      .returning({ id: setlists.id });
    return row ? find(bandId, setlistId) : undefined;
  } catch (error) {
    if (uniqueViolation(error)?.constraint === NAME_INDEX) throw conflict(NAME_TAKEN);
    throw error;
  }
}

/** Replaces the whole ordered list in one transaction and marks the setlist changed. */
export async function replaceSongs(bandId: string, setlistId: string, songIds: string[]) {
  if (!(await find(bandId, setlistId))) return undefined;
  await assertSongsInBand(bandId, songIds);

  const clear = db.delete(setlistSongs).where(eq(setlistSongs.setlistId, setlistId));
  const touch = db.update(setlists).set({ updatedAt: new Date() }).where(and(eq(setlists.id, setlistId), eq(setlists.bandId, bandId)));
  if (songIds.length === 0) await db.batch([clear, touch]);
  else {
    const rows = songIds.map((songId, position) => ({ setlistId, songId, position }));
    await db.batch([clear, db.insert(setlistSongs).values(rows), touch]);
  }
  return find(bandId, setlistId);
}

/**
 * Soft delete: the row stays so devices that were offline learn about it. Events and goals that
 * pointed at the setlist lose the link, and are marked changed, in the same transaction.
 */
export async function remove(bandId: string, setlistId: string) {
  if (!(await find(bandId, setlistId))) return undefined;
  const now = new Date();
  await db.batch([
    db
      .update(events)
      .set({ setlistId: null, updatedAt: now })
      .where(and(eq(events.bandId, bandId), eq(events.setlistId, setlistId))),
    db
      .update(goals)
      .set({ setlistId: null, updatedAt: now })
      .where(and(eq(goals.bandId, bandId), eq(goals.setlistId, setlistId))),
    db.delete(setlistSongs).where(eq(setlistSongs.setlistId, setlistId)),
    db
      .update(setlists)
      .set({ deletedAt: now, updatedAt: now })
      .where(and(eq(setlists.id, setlistId), eq(setlists.bandId, bandId))),
  ]);
  return { id: setlistId };
}
