import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId } from '@/server/http/validate';
import { removeBandAvatar, replaceBandAvatar } from '@/server/modules/bands/service';

/** Owners and admins set the band picture. The body is the picture itself (JPEG, PNG or WebP, up to 2 MB). */
export const PUT = route<{ bandId: string }>(async (request, { params }) => {
  const actor = await requireActor();
  return Response.json(await replaceBandAvatar(actor, parseId((await params).bandId, 'Band'), request));
});

export const DELETE = route<{ bandId: string }>(async (_request, { params }) => {
  const actor = await requireActor();
  return Response.json(await removeBandAvatar(actor, parseId((await params).bandId, 'Band')));
});
