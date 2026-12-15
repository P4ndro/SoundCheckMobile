import { eq } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { users } from '@/server/db/schema';
import { env } from '@/server/env';
import { unauthorized } from '@/server/http/errors';

import { clerkActor } from './clerk';

/** The signed-in person making the request. */
export type Actor = { id: string };

/**
 * Who is calling. With Clerk, it is the person the bearer token proves. In development mode it is
 * one fixed identity from the environment, never anything the caller sends. Routes only call this.
 */
export async function requireActor(): Promise<Actor> {
  if (env.AUTH_MODE === 'clerk') return clerkActor(env);

  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.authId, env.DEV_AUTH_ID)).limit(1);
  if (!user) throw unauthorized();
  return user;
}
