import { songInputSchema } from '@soundcheck/shared';

import { requireActor } from '@/server/auth/actor';
import { route } from '@/server/http/route';
import { parseId, readJson } from '@/server/http/validate';
import { deleteSong, getSong, updateSong } from '@/server/modules/songs/service';

type Params = { bandId: string; songId: string };

async function ids({ params }: { params: Promise<Params> }) {
  const { bandId, songId } = await params;
  return { bandId: parseId(bandId, 'Band'), songId: parseId(songId, 'Song') };
}

export const GET = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, songId } = await ids(context);
  return Response.json(await getSong(actor, bandId, songId));
});

export const PUT = route<Params>(async (request, context) => {
  const actor = await requireActor();
  const { bandId, songId } = await ids(context);
  return Response.json(await updateSong(actor, bandId, songId, await readJson(request, songInputSchema)));
});

export const DELETE = route<Params>(async (_request, context) => {
  const actor = await requireActor();
  const { bandId, songId } = await ids(context);
  await deleteSong(actor, bandId, songId);
  return new Response(null, { status: 204 });
});
