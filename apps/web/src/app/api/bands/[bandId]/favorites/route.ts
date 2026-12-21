import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId } from '@/server/http/validate';
import { listFavorites } from '@/server/modules/favorites/service';

type Params = { bandId: string };

/** The songs the caller has marked as favorites in this band. */
export const GET = route<Params>(async (_request, { params }) => {
  const actor = await requireActor();
  const { bandId } = await params;
  return Response.json(await listFavorites(actor, parseId(bandId, 'Band')));
});
