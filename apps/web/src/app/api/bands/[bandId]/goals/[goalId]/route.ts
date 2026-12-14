import { goalInputSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { deleteGoal, getGoal, updateGoal } from '@/server/modules/goals/service';

type Params = { bandId: string; goalId: string };

async function ids({ params }: { params: Promise<Params> }) {
  const { bandId, goalId } = await params;
  return { bandId: parseId(bandId, 'Band'), goalId: parseId(goalId, 'Goal') };
}

export const GET = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, goalId } = await ids(context);
  return Response.json(await getGoal(actor, bandId, goalId));
});

/** Replaces the whole goal: new progress, ticked tasks and all. The last write wins. */
export const PUT = route<Params>(async (request, context) => {
  const actor = await requireActor();
  const { bandId, goalId } = await ids(context);
  return Response.json(await updateGoal(actor, bandId, goalId, await readJson(request, goalInputSchema)));
});

export const DELETE = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, goalId } = await ids(context);
  await deleteGoal(actor, bandId, goalId);
  return new Response(null, { status: 204 });
});
