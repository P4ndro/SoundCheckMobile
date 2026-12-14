import { setlistSongsSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { setSetlistSongs } from '@/server/modules/setlists/service';

type Params = { bandId: string; setlistId: string };

/** Replaces the ordered list of songs. Adding, removing and reordering are all this one call. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, setlistId } = await params;
  const { songIds } = await readJson(request, setlistSongsSchema);
  return Response.json(await setSetlistSongs(actor, parseId(bandId, 'Band'), parseId(setlistId, 'Setlist'), songIds));
});
