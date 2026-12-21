import { and, eq, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { songFavorites, songs } from '@/server/db/schema';

/** The live songs of one band that this person marked, oldest mark first. */
export async function listIds(bandId: string, userId: string) {
  const rows = await db
    .select({ songId: songFavorites.songId })
    .from(songFavorites)
    .innerJoin(songs, eq(songs.id, songFavorites.songId))
    .where(and(eq(songFavorites.userId, userId), eq(songs.bandId, bandId), isNull(songs.deletedAt)))
    .orderBy(songFavorites.createdAt, songFavorites.songId);
  return rows.map((row) => row.songId);
}

/**
 * Marks or unmarks a song. The song must be a live song of this band, so an id from another band matches
 * nothing. Returns false when there is no such song.
 */
export async function set(bandId: string, songId: string, userId: string, on: boolean) {
  const [song] = await db
    .select({ id: songs.id })
    .from(songs)
    .where(and(eq(songs.id, songId), eq(songs.bandId, bandId), isNull(songs.deletedAt)))
    .limit(1);
  if (!song) return false;
  if (on) await db.insert(songFavorites).values({ songId, userId }).onConflictDoNothing();
  else await db.delete(songFavorites).where(and(eq(songFavorites.songId, songId), eq(songFavorites.userId, userId)));
  return true;
}
