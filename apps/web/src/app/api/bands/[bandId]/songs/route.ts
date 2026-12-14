import { createSongSchema } from '@soundcheck/shared';
import { z } from 'zod';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, parseQuery, readJson } from '@/server/http/validate';
import { createSong, listSongs } from '@/server/modules/songs/service';

type Params = { bandId: string };

const querySchema = z.strictObject({ updatedSince: z.iso.datetime().optional() });

export const GET = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  const { updatedSince } = parseQuery(request.nextUrl.searchParams, querySchema);
  return Response.json(await listSongs(actor, bandId, updatedSince ? new Date(updatedSince) : undefined));
});

export const POST = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  const { id, ...input } = await readJson(request, createSongSchema);
  const { song, created } = await createSong(actor, bandId, input, id);
  return Response.json(song, { status: created ? 201 : 200 });
});
