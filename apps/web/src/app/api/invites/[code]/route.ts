import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { previewInvite } from '@/server/modules/invites/service';

/** What a code leads to, shown before the person decides to join. */
export const GET = route<{ code: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await previewInvite(actor, (await params).code));
});
