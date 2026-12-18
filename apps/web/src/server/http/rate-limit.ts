import { lt, sql } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { rateLimits } from '@/server/db/schema';

import { ApiError } from './errors';

/**
 * Lets `key` act at most `limit` times per window. The count is one atomic statement in the
 * database, so it holds across serverless instances. Throws a 429 once the limit is passed.
 */
export async function rateLimit(key: string, limit: number, windowSeconds: number) {
  const windowMs = windowSeconds * 1000;
  const windowStart = new Date(Math.floor(Date.now() / windowMs) * windowMs);

  const [, [row]] = await db.batch([
    db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(Date.now() - 60 * 60 * 1000))),
    db
      .insert(rateLimits)
      .values({ key, windowStart, count: 1 })
      .onConflictDoUpdate({ target: [rateLimits.key, rateLimits.windowStart], set: { count: sql`${rateLimits.count} + 1` } })
      .returning({ count: rateLimits.count }),
  ]);

  if ((row?.count ?? 0) > limit) {
    throw new ApiError(429, 'rate_limited', 'Too many tries. Wait a minute and try again.');
  }
}
