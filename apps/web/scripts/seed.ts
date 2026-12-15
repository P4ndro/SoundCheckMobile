import { eq } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { bandMembers, bands, users } from '@/server/db/schema';
import { env } from '@/server/env';

// Development data: one person, one band they own. Safe to run again.
async function seed() {
  if (env.AUTH_MODE !== 'dev') throw new Error('Seeding needs AUTH_MODE=dev.');
  const authId = env.DEV_AUTH_ID;
  const [existing] = await db.select().from(users).where(eq(users.authId, authId)).limit(1);
  const user =
    existing ??
    (await db.insert(users).values({ authId, name: 'Sandro', instrument: 'Bass', onboardedAt: new Date() }).returning())[0];
  if (!user) throw new Error('Could not create the development user.');

  const [membership] = await db.select().from(bandMembers).where(eq(bandMembers.userId, user.id)).limit(1);
  if (membership) {
    console.log(`Already seeded. User ${user.id}, band ${membership.bandId}`);
    return;
  }

  const [band] = await db.insert(bands).values({ name: 'Magistros', color: '#9d6bff' }).returning();
  if (!band) throw new Error('Could not create the band.');
  await db.insert(bandMembers).values({ bandId: band.id, userId: user.id, role: 'owner', instrument: 'Bass' });
  console.log(`Seeded. User ${user.id}, band ${band.id}`);
}

seed().catch((error) => {
  console.error(error);
  process.exit(1);
});
