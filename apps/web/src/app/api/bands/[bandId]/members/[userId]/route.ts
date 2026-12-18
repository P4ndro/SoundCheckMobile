import { memberRoleSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { changeRole, removeMember } from '@/server/modules/members/service';

type Params = { bandId: string; userId: string };

/** A person leaves the band (their own id), or an owner or admin removes someone. */
export const DELETE = route<Params>(async (_request, { params }) => {
  const actor = await requireActor();
  const { bandId, userId } = await params;
  await removeMember(actor, parseId(bandId, 'Band'), parseId(userId, 'Member'));
  return new Response(null, { status: 204 });
});

/** The owner makes a member an admin, or an admin a member again. */
export const PUT = route<Params>(async (request, { params }) => {
  const actor = await requireActor();
  const { bandId, userId } = await params;
  return Response.json(
    await changeRole(actor, parseId(bandId, 'Band'), parseId(userId, 'Member'), await readJson(request, memberRoleSchema)),
  );
});
