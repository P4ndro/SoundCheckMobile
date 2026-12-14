import { createSetlistSchema } from '@soundcheck/shared';
import { z } from 'zod';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, parseQuery, readJson } from '@/server/http/validate';
import { createSetlist, listSetlists } from '@/server/modules/setlists/service';

type Params = { bandId: string };

const querySchema = z.strictObject({ updatedSince: z.iso.datetime().optional() });

export const GET = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  const { updatedSince } = parseQuery(request.nextUrl.searchParams, querySchema);
  return Response.json(await listSetlists(actor, bandId, updatedSince ? new Date(updatedSince) : undefined));
});

export const POST = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  const { id, songIds, ...input } = await readJson(request, createSetlistSchema);
  const { setlist, created } = await createSetlist(actor, bandId, input, songIds, id);
  return Response.json(setlist, { status: created ? 201 : 200 });
});
