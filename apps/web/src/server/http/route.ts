import type { NextRequest } from 'next/server';
import { ZodError } from 'zod';

import { ApiError } from './errors';
import { formatIssues } from './validate';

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
