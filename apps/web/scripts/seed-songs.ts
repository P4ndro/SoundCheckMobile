import { and, eq, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers, bands, songs } from '@/server/db/schema';

// Reference data for demos: prog rock, Pink Floyd and Beatles songs, without lyrics. Key and tempo are approximate; a missing tempo means not sure.
const SONGS = [
  { title: 'Comfortably Numb', artist: 'Pink Floyd', genre: 'Prog Rock', status: 'ready', durationSeconds: 383, key: 'Bm', bpm: 64 },
  { title: 'Time', artist: 'Pink Floyd', genre: 'Prog Rock', status: 'rehearsing', durationSeconds: 413, key: 'F#m', bpm: 120 },
  { title: 'Wish You Were Here', artist: 'Pink Floyd', genre: 'Prog Rock', status: 'ready', durationSeconds: 334, key: 'G', bpm: 60 },
  { title: 'Money', artist: 'Pink Floyd', genre: 'Prog Rock', status: 'rehearsing', durationSeconds: 382, key: 'Bm', bpm: 123 },
  { title: 'Another Brick in the Wall, Pt. 2', artist: 'Pink Floyd', genre: 'Prog Rock', status: 'ready', durationSeconds: 239, key: 'Dm', bpm: 104 },
  { title: 'Shine On You Crazy Diamond (Parts I-V)', artist: 'Pink Floyd', genre: 'Prog Rock', status: 'idea', durationSeconds: 810, key: 'Gm', bpm: null },
  { title: 'Come Together', artist: 'The Beatles', genre: 'Rock', status: 'ready', durationSeconds: 260, key: 'Dm', bpm: 82 },
  { title: 'Something', artist: 'The Beatles', genre: 'Rock', status: 'rehearsing', durationSeconds: 183, key: 'C', bpm: null },
  { title: 'Eleanor Rigby', artist: 'The Beatles', genre: 'Rock', status: 'idea', durationSeconds: 128, key: 'Em', bpm: 137 },
  { title: 'Tomorrow Never Knows', artist: 'The Beatles', genre: 'Rock', status: 'idea', durationSeconds: 180, key: 'C', bpm: null },
  { title: 'A Day in the Life', artist: 'The Beatles', genre: 'Rock', status: 'rehearsing', durationSeconds: 338, key: 'G', bpm: null },
  { title: 'Here Comes the Sun', artist: 'The Beatles', genre: 'Rock', status: 'ready', durationSeconds: 185, key: 'A', bpm: 129 },
  { title: 'While My Guitar Gently Weeps', artist: 'The Beatles', genre: 'Rock', status: 'rehearsing', durationSeconds: 285, key: 'Am', bpm: 116 },
  { title: 'Tom Sawyer', artist: 'Rush', genre: 'Prog Rock', status: 'rehearsing', durationSeconds: 273, key: 'Em', bpm: 88 },
  { title: '21st Century Schizoid Man', artist: 'King Crimson', genre: 'Prog Rock', status: 'idea', durationSeconds: 444, key: 'Em', bpm: null },
  { title: 'Roundabout', artist: 'Yes', genre: 'Prog Rock', status: 'idea', durationSeconds: 509, key: 'Em', bpm: null },
] as const;

/** Usage: npm run db:seed-songs -- [bandId]. Without an id, the band must be the only one named Magistros. */
async function seedSongs() {
  const bandId = process.argv[2];
  const candidates = await db
    .select({ id: bands.id, name: bands.name, createdAt: bands.createdAt })
    .from(bands)
    .where(bandId ? and(eq(bands.id, bandId), isNull(bands.deletedAt)) : and(eq(bands.name, 'Magistros'), isNull(bands.deletedAt)));

  if (candidates.length !== 1) {
    console.error(candidates.length === 0 ? 'No matching band.' : 'More than one band matches. Run again with one of these ids:');
    for (const band of candidates) console.error(`  ${band.id}  ${band.name}  created ${band.createdAt.toISOString()}`);
    process.exit(1);
  }
  const band = candidates[0]!;

  const [owner] = await db
    .select({ userId: bandMembers.userId })
    .from(bandMembers)
    .where(and(eq(bandMembers.bandId, band.id), eq(bandMembers.role, 'owner')))
    .limit(1);

  const existing = await db
    .select({ title: songs.title })
    .from(songs)
    .where(and(eq(songs.bandId, band.id), isNull(songs.deletedAt)));
  const have = new Set(existing.map((song) => song.title));
  const fresh = SONGS.filter((song) => !have.has(song.title));

  if (fresh.length === 0) {
    console.log(`Band ${band.id} already has all of them.`);
    return;
  }
  await db.insert(songs).values(
    fresh.map(({ artist, ...song }) => ({
      ...song,
      bandId: band.id,
      tuning: 'Standard',
      lyrics: '',
      notes: `Artist: ${artist}`,
      createdBy: owner?.userId ?? null,
    })),
  );
  console.log(`Added ${fresh.length} songs to ${band.name} (${band.id}).`);
}

seedSongs().catch((error) => {
  console.error(error);
  process.exit(1);
});
