import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId } from '@/server/http/validate';
import { getBand } from '@/server/modules/bands/service';

export const GET = route<{ bandId: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await getBand(actor, parseId((await params).bandId, 'Band')));
});
