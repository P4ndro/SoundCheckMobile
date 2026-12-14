import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId } from '@/server/http/validate';
import { deleteMessage } from '@/server/modules/chat/service';

type Params = { bandId: string; messageId: string };

/** Authors can delete their own messages. Owners and admins can delete anyone's. */
export const DELETE = route<Params>(async (_request, { params }) => {
  const actor = await requireActor();
  const { bandId, messageId } = await params;
  await deleteMessage(actor, parseId(bandId, 'Band'), parseId(messageId, 'Message'));
  return new Response(null, { status: 204 });
});
