import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { removeMyAvatar, replaceMyAvatar } from '@/server/modules/profile/service';

/** The body is the picture itself (JPEG, PNG or WebP, up to 2 MB). */
export const PUT = route(async (request) => {
  const actor = await requireActor();
  return Response.json(await replaceMyAvatar(actor, request));
});

export const DELETE = route(async () => {
  const actor = await requireActor();
  return Response.json(await removeMyAvatar(actor));
});
