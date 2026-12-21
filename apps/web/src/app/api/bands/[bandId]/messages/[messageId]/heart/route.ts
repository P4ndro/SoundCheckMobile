import { messageHeartSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { setMessageHeart } from '@/server/modules/chat/service';

type Params = { bandId: string; messageId: string };

/** Puts the caller's heart on a message, or takes it back. Sending the same value twice changes nothing. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, messageId } = await params;
  const { on } = await readJson(request, messageHeartSchema);
  return Response.json(await setMessageHeart(actor, parseId(bandId, 'Band'), parseId(messageId, 'Message'), on));
});
