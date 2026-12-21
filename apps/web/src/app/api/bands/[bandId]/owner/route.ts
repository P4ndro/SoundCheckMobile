import { transferOwnerSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { transferOwnership } from '@/server/modules/members/service';

type Params = { bandId: string };

/** The owner hands the band to another member. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId } = await params;
  await transferOwnership(actor, parseId(bandId, 'Band'), await readJson(request, transferOwnerSchema));
  return new Response(null, { status: 204 });
});
