import { z } from 'zod';

import { ApiError, invalid, notFound } from './errors';

const MAX_BODY_CHARACTERS = 256 * 1024;

export function formatIssues(error: z.ZodError) {
  return error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

/** Reads a JSON body and checks it. Never trusts the content length header, only what arrived. */
export async function readJson<S extends z.ZodType>(request: Request, schema: S): Promise<z.infer<S>> {
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    throw new ApiError(415, 'unsupported_media_type', 'Send the body as JSON.');
  }
  const text = await request.text();
  if (text.length > MAX_BODY_CHARACTERS) throw new ApiError(413, 'payload_too_large', 'The request body is too large.');

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ApiError(400, 'invalid_json', 'The body is not valid JSON.');
  }
  const result = schema.safeParse(data);
  if (!result.success) throw invalid(formatIssues(result.error));
  return result.data;
}

/** A malformed id can never match a row, so it is a plain "not found". */
export function parseId(value: string, what: string) {
  if (!z.uuid().safeParse(value).success) throw notFound(what);
  return value;
}

export function parseQuery<S extends z.ZodType>(params: URLSearchParams, schema: S): z.infer<S> {
  const result = schema.safeParse(Object.fromEntries(params));
  if (!result.success) throw invalid(formatIssues(result.error));
  return result.data;
}
