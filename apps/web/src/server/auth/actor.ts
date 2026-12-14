import { eq } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { env } from '@/server/env';
import { unauthorized } from '@/server/http/errors';

/** The signed-in person making the request. */
export type Actor = { id: string };

/**
 * Who is calling. Development uses one fixed identity from the environment,
 * never anything the caller sends. Clerk replaces this function, and only this one.
 */
export async function requireActor(): Promise<Actor> {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.authId, env.DEV_AUTH_ID)).limit(1);
  if (!user) throw unauthorized();
  return user;
}
