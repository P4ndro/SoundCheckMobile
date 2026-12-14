import { reminderDoneSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { markReminderDone } from '@/server/modules/chat/service';

type Params = { bandId: string; messageId: string };

/** Ticks a reminder off for the caller, or takes the tick back. Sending the same value twice changes nothing. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, messageId } = await params;
  const { done } = await readJson(request, reminderDoneSchema);
  return Response.json(await markReminderDone(actor, parseId(bandId, 'Band'), parseId(messageId, 'Message'), done));
});
