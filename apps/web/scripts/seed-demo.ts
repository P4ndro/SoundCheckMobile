import { and, eq, inArray, isNull } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers, bands, events, setlists, setlistSongs, songs } from '@/server/db/schema';

// Fills a band with believable setlists, events and one fully written chord chart, for screenshots and demos.
// Run `npm run db:seed-songs` first. The chart below is an original song written for this demo.
const DEMO_SONG = {
  title: 'Soundcheck Blues',
  genre: 'Blues',
  status: 'rehearsing' as const,
  durationSeconds: 215,
  key: 'Em',
  bpm: 92,
  tuning: 'Standard',
  notes: 'Original, written for the demo. Slow build into the last chorus.',
  lyrics: [
    '# Verse',
    '[Em]Check one, check two, the [Am]room is cold',
    '[Em]Cables on the floor, the [B7]amp is old',
    '[Em]Nobody here but the [Am]sound guy and me',
    '[B7]Playing it low till the [Em]crowd comes in',
    '',
    '# Chorus',
    '[G]Turn it up, [D]turn it up, [Am]let the [Em]night begin',
    '[G]Turn it up, [D]turn it up, [B7]we are [Em]tuned in',
  ].join('\n'),
};

const SETLISTS = [
  { name: 'Friday Night Gig', pinned: true, songs: ['Soundcheck Blues', 'Come Together', 'Here Comes the Sun', 'Wish You Were Here', 'Money', 'Comfortably Numb'] },
  { name: 'Rehearsal Run', pinned: false, songs: ['Time', 'Tom Sawyer', 'While My Guitar Gently Weeps', 'A Day in the Life'] },
];

const DAY = 24 * 60 * 60 * 1000;

/** Usage: npm run db:seed-demo -- [bandId]. Without an id, the band must be the only one named Magistros. */
async function seedDemo() {
  const bandId = process.argv[2];
  const candidates = await db
    .select({ id: bands.id, name: bands.name })
    .from(bands)
    .where(bandId ? and(eq(bands.id, bandId), isNull(bands.deletedAt)) : and(eq(bands.name, 'Magistros'), isNull(bands.deletedAt)));
  if (candidates.length !== 1) {
    console.error(candidates.length === 0 ? 'No matching band.' : 'More than one band matches. Pass a band id.');
    process.exit(1);
  }
  const band = candidates[0]!;
  const [owner] = await db
    .select({ userId: bandMembers.userId })
    .from(bandMembers)
    .where(and(eq(bandMembers.bandId, band.id), eq(bandMembers.role, 'owner')))
    .limit(1);
  const createdBy = owner?.userId ?? null;

  const live = (title: string) => and(eq(songs.bandId, band.id), eq(songs.title, title), isNull(songs.deletedAt));
  const [hasDemoSong] = await db.select({ id: songs.id }).from(songs).where(live(DEMO_SONG.title)).limit(1);
  if (!hasDemoSong) await db.insert(songs).values({ ...DEMO_SONG, bandId: band.id, createdBy });

  const wanted = [...new Set(SETLISTS.flatMap((setlist) => setlist.songs))];
  const found = await db
    .select({ id: songs.id, title: songs.title })
    .from(songs)
    .where(and(eq(songs.bandId, band.id), isNull(songs.deletedAt), inArray(songs.title, wanted)));
  const idOf = new Map(found.map((song) => [song.title, song.id]));

  const existing = await db.select({ name: setlists.name }).from(setlists).where(and(eq(setlists.bandId, band.id), isNull(setlists.deletedAt)));
  const have = new Set(existing.map((setlist) => setlist.name));
  const ids = new Map<string, string>();

  for (const setlist of SETLISTS.filter((item) => !have.has(item.name))) {
    const [created] = await db.insert(setlists).values({ bandId: band.id, name: setlist.name, pinned: setlist.pinned, createdBy }).returning({ id: setlists.id });
    if (!created) continue;
    ids.set(setlist.name, created.id);
    const rows = setlist.songs.flatMap((title) => (idOf.has(title) ? [{ songId: idOf.get(title)!, title }] : []));
    if (rows.length > 0) {
      await db.insert(setlistSongs).values(rows.map((row, position) => ({ setlistId: created.id, songId: row.songId, position })));
    }
  }

  const [hasEvents] = await db.select({ id: events.id }).from(events).where(and(eq(events.bandId, band.id), isNull(events.deletedAt))).limit(1);
  if (!hasEvents) {
    const at = (days: number, hour: number) => {
      const date = new Date(Date.now() + days * DAY);
      date.setUTCHours(hour, 0, 0, 0);
      return date;
    };
    await db.insert(events).values([
      { bandId: band.id, title: 'Rehearsal', kind: 'rehearsal', startsAt: at(2, 16), location: 'Studio 7', notes: 'Run the Friday set twice.', setlistId: ids.get('Rehearsal Run') ?? null, reminderMinutes: 60, createdBy },
      { bandId: band.id, title: 'Friday Night Gig', kind: 'gig', startsAt: at(5, 17), location: 'Cafe Gallery', notes: 'Soundcheck at 18:00.', setlistId: ids.get('Friday Night Gig') ?? null, reminderMinutes: 120, createdBy },
      { bandId: band.id, title: 'Plan the autumn tour', kind: 'meeting', startsAt: at(9, 15), location: 'Online', notes: '', setlistId: null, reminderMinutes: null, createdBy },
    ]);
  }
  console.log(`Demo data is ready in ${band.name} (${band.id}).`);
}

seedDemo().catch((error) => {
  console.error(error);
  process.exit(1);
});
