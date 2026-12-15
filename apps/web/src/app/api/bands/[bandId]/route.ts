import { bandUpdateSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { getBand, updateBand } from '@/server/modules/bands/service';

export const GET = route<{ bandId: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await getBand(actor, parseId((await params).bandId, 'Band')));
});

/** Owners and admins change the band's name, genre, city, bio and color. */
export const PUT = route<{ bandId: string }>(async (request, { params }) => {
  const actor = await requireActor();
  const bandId = parseId((await params).bandId, 'Band');
  return Response.json(await updateBand(actor, bandId, await readJson(request, bandUpdateSchema)));
});
