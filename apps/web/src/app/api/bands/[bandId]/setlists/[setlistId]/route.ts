import { setlistInputSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { deleteSetlist, getSetlist, updateSetlist } from '@/server/modules/setlists/service';

type Params = { bandId: string; setlistId: string };

async function ids({ params }: { params: Promise<Params> }) {
  const { bandId, setlistId } = await params;
  return { bandId: parseId(bandId, 'Band'), setlistId: parseId(setlistId, 'Setlist') };
}

export const GET = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, setlistId } = await ids(context);
  return Response.json(await getSetlist(actor, bandId, setlistId));
});

/** Renames and pins. The songs have their own route. */
export const PUT = route<Params>(async (request, context) => {
  const actor = await requireActor();
  const { bandId, setlistId } = await ids(context);
  return Response.json(await updateSetlist(actor, bandId, setlistId, await readJson(request, setlistInputSchema)));
});

export const DELETE = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, setlistId } = await ids(context);
  await deleteSetlist(actor, bandId, setlistId);
  return new Response(null, { status: 204 });
});
