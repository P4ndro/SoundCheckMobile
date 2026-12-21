import { pollVoteSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { votePoll } from '@/server/modules/chat/service';

type Params = { bandId: string; messageId: string };

/** Sets the caller's answer to a poll. Sending the same answer twice changes nothing; an empty list takes the vote back. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, messageId } = await params;
  const { optionIds } = await readJson(request, pollVoteSchema);
  return Response.json(await votePoll(actor, parseId(bandId, 'Band'), parseId(messageId, 'Message'), optionIds));
});
