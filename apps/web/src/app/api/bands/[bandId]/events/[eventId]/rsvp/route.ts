import { rsvpSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { respondToEvent } from '@/server/modules/events/service';

type Params = { bandId: string; eventId: string };

/** The caller's own answer: going, maybe or no. Sending the same answer twice changes nothing. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, eventId } = await params;
  const { status } = await readJson(request, rsvpSchema);
  return Response.json(await respondToEvent(actor, parseId(bandId, 'Band'), parseId(eventId, 'Event'), status));
});
