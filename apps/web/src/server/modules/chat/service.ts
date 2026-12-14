import type { MessageInput } from '@soundcheck/shared';

import type { Actor } from '@/server/auth/actor';
import { requireBandPermission } from '@/server/auth/band-access';
import { can } from '@/server/auth/permissions';
import { forbidden, notFound } from '@/server/http/errors';

import * as repository from './repository';

export async function listMessages(actor: Actor, bandId: string, query: { updatedSince?: Date; before?: string }) {
  await requireBandPermission(actor, bandId, 'message:read');
  return query.updatedSince
    ? repository.listChanged(bandId, query.updatedSince)
    : repository.listHistory(bandId, query.before);
}

export async function sendMessage(actor: Actor, bandId: string, input: MessageInput, id?: string) {
  await requireBandPermission(actor, bandId, 'message:write');
  return repository.insert(bandId, actor.id, input, id);
}

export async function markReminderDone(actor: Actor, bandId: string, messageId: string, done: boolean) {
  await requireBandPermission(actor, bandId, 'message:write');
  const message = await repository.setDone(bandId, messageId, actor.id, done);
  if (!message) throw notFound('Message');
  return message;
}

/** Authors delete their own messages. Owners and admins can delete anyone's. */
export async function deleteMessage(actor: Actor, bandId: string, messageId: string) {
  const role = await requireBandPermission(actor, bandId, 'message:write');
  const authorId = await repository.authorOf(bandId, messageId);
  if (!authorId) throw notFound('Message');
  if (authorId !== actor.id && !can(role, 'message:moderate')) throw forbidden();
  await repository.remove(bandId, messageId);
}
