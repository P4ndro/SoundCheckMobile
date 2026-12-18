import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId } from '@/server/http/validate';
import { getInvite, replaceInvite } from '@/server/modules/invites/service';

/** The band's invite code. Any member may read it. */
export const GET = route<{ bandId: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await getInvite(actor, parseId((await params).bandId, 'Band')));
});

/** Replaces the code with a new one. Owners and admins only. */
export const POST = route<{ bandId: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await replaceInvite(actor, parseId((await params).bandId, 'Band')), { status: 201 });
});
