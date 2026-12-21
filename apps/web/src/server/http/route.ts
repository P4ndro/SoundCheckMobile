import type { NextRequest } from 'next/server';
import { ZodError } from 'zod';

import { ApiError } from './errors';
import { rateLimit } from './rate-limit';
import { formatIssues } from './validate';

/** Changes allowed per client address each minute. Generous, because a band shares one rehearsal-room network. */
const WRITES_PER_MINUTE = 120;
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** The caller's address. Vercel sets this header itself, so a client cannot choose it. */
const clientAddress = (request: NextRequest) => request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

type Handler<Params> = (request: NextRequest, context: { params: Promise<Params> }) => Promise<Response>;

/**
 * Wraps every route handler: one error shape, no leaked internals, never cached.
 * The request id is made after the handler ran, so it can be matched with a log line.
 */
export function route<Params>(handler: Handler<Params>): Handler<Params> {
  return async (request, context) => {
    let response: Response;
    let requestId: string | undefined;
    try {
      // Reads are never counted, so chat sync stays fast. Every change is, before it reaches any module.
      if (!SAFE_METHODS.has(request.method)) await rateLimit(`write:${clientAddress(request)}`, WRITES_PER_MINUTE, 60);
      response = await handler(request, context);
    } catch (error) {
      requestId = crypto.randomUUID();
      if (error instanceof ApiError) {
        response = Response.json(
          { error: { code: error.code, message: error.message, details: error.details, requestId } },
          { status: error.status },
        );
      } else if (error instanceof ZodError) {
        response = Response.json(
          { error: { code: 'validation_failed', message: 'The request is not valid.', details: formatIssues(error), requestId } },
          { status: 422 },
        );
      } else {
        // Log the cause for us, tell the caller nothing about it.
        console.error(JSON.stringify({ requestId, method: request.method, path: request.nextUrl.pathname, error: String(error) }));
        response = Response.json(
          { error: { code: 'internal_error', message: 'Something went wrong.', requestId } },
          { status: 500 },
        );
      }
    }
    response.headers.set('Cache-Control', 'no-store');
    if (requestId) response.headers.set('X-Request-Id', requestId);
    return response;
  };
}
