import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { joinWithInvite } from '@/server/modules/invites/service';

/** Joins the band the code leads to. Joining again is harmless. */
export const POST = route<{ code: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await joinWithInvite(actor, (await params).code));
});
