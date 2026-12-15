import { createClerkClient } from '@clerk/backend';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';

import { db } from '@/server/db/client';
import { users } from '@/server/db/schema';
import type { ClerkEnv } from '@/server/env';
import { unauthorized } from '@/server/http/errors';

import { displayName } from './display-name';

let client: ReturnType<typeof createClerkClient> | undefined;

function clerk(env: ClerkEnv) {
  client ??= createClerkClient({
    secretKey: env.CLERK_SECRET_KEY,
    publishableKey: env.CLERK_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  });
  return client;
}

/** The Clerk user id behind the request's bearer token. Anything else is a 401. */
async function verifiedClerkId(env: ClerkEnv) {
  const authorization = (await headers()).get('authorization');
  if (!authorization?.startsWith('Bearer ')) throw unauthorized();

  const authorizedParties = env.CLERK_AUTHORIZED_PARTIES?.split(',')
    .map((party) => party.trim())
    .filter(Boolean);
  // Only the header is passed on, so cookies can never stand in for a token.
  const state = await clerk(env).authenticateRequest(new Request('https://api.invalid/', { headers: { authorization } }), {
    authorizedParties,
  });
  if (!state.isAuthenticated) {
    // The reason is for us. The caller only learns that they are not signed in.
    console.warn(JSON.stringify({ event: 'auth_rejected', reason: state.reason }));
    throw unauthorized();
  }
  const { userId } = state.toAuth();
  if (!userId) throw unauthorized();
  return userId;
}

/** Our own user for a Clerk id. Made on the first request, starting from the name Clerk has. */
async function userFor(env: ClerkEnv, authId: string) {
  const find = () => db.select({ id: users.id }).from(users).where(eq(users.authId, authId)).limit(1);
  const [existing] = await find();
  if (existing) return existing;

  const name = await clerk(env)
    .users.getUser(authId)
    .then(displayName)
    .catch(() => displayName({ firstName: null, lastName: null, username: null }));
  // Two first requests at once: one insert wins, both then read the same row.
  await db.insert(users).values({ authId, name }).onConflictDoNothing({ target: users.authId });
  const [created] = await find();
  if (!created) throw unauthorized();
  return created;
}

export async function clerkActor(env: ClerkEnv) {
  return userFor(env, await verifiedClerkId(env));
}
