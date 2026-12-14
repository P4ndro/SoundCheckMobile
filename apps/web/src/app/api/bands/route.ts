import { bandInputSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { readJson } from '@/server/http/validate';
import { createBand, listMyBands } from '@/server/modules/bands/service';

export const GET = route(async () => {
  const actor = await requireActor();
  return Response.json({ bands: await listMyBands(actor) });
});

export const POST = route(async (request) => {
  const actor = await requireActor();
  return Response.json(await createBand(actor, await readJson(request, bandInputSchema)), { status: 201 });
});
