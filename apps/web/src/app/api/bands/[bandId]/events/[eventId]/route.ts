import { eventInputSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { deleteEvent, getEvent, updateEvent } from '@/server/modules/events/service';

type Params = { bandId: string; eventId: string };

async function ids({ params }: { params: Promise<Params> }) {
  const { bandId, eventId } = await params;
  return { bandId: parseId(bandId, 'Band'), eventId: parseId(eventId, 'Event') };
}

export const GET = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, eventId } = await ids(context);
  return Response.json(await getEvent(actor, bandId, eventId));
});

export const PUT = route<Params>(async (request, context) => {
  const actor = await requireActor();
  const { bandId, eventId } = await ids(context);
  return Response.json(await updateEvent(actor, bandId, eventId, await readJson(request, eventInputSchema)));
});

export const DELETE = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, eventId } = await ids(context);
  await deleteEvent(actor, bandId, eventId);
  return new Response(null, { status: 204 });
});
