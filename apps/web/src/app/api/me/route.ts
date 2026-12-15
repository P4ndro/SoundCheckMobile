import { profileInputSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { readJson } from '@/server/http/validate';
import { getMyProfile, saveMyProfile } from '@/server/modules/profile/service';

export const GET = route(async () => {
  const actor = await requireActor();
  return Response.json(await getMyProfile(actor));
});

/** Saves the profile. The first save also marks the person as onboarded. */
export const PUT = route(async (request) => {
  const actor = await requireActor();
  return Response.json(await saveMyProfile(actor, await readJson(request, profileInputSchema)));
});
