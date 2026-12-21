import { favoriteSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { setFavorite } from '@/server/modules/favorites/service';

type Params = { bandId: string; songId: string };

/** Marks a song as a favorite for the caller, or takes it back. Sending the same value twice changes nothing. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, songId } = await params;
  const { on } = await readJson(request, favoriteSchema);
  await setFavorite(actor, parseId(bandId, 'Band'), parseId(songId, 'Song'), on);
  return new Response(null, { status: 204 });
});
