import { createMessageSchema } from '@soundcheck/shared';
import { z } from 'zod';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, parseQuery, readJson } from '@/server/http/validate';
import { listMessages, sendMessage } from '@/server/modules/chat/service';

type Params = { bandId: string };

/**
 * With `after` (a change number from an earlier page's `cursor`) it returns everything that changed since,
 * deleted messages included, for keeping a device in sync. Otherwise it returns the newest page, or the page
 * just before the message named by `before`.
 */
const querySchema = z
  .strictObject({ after: z.coerce.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(), before: z.uuid().optional() })
  .refine((query) => !(query.after !== undefined && query.before), 'Use either after or before, not both.');

export const GET = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  return Response.json(await listMessages(actor, bandId, parseQuery(request.nextUrl.searchParams, querySchema)));
});

export const POST = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  const { id, ...input } = await readJson(request, createMessageSchema);
  const { message, created } = await sendMessage(actor, bandId, input, id);
  return Response.json(message, { status: created ? 201 : 200 });
});
