import { randomUUID } from 'node:crypto';

import type { MessageDto, MessageInput } from '@soundcheck/shared';
import { and, asc, desc, eq, gte, inArray, isNull, lt, or } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { uniqueViolation } from '@/server/db/errors';
import { messageReminderDone, messages } from '@/server/db/schema';
import { conflict, invalid, notFound } from '@/server/http/errors';

type MessageRow = typeof messages.$inferSelect;

/** Most changed messages one sync response may carry. */
export const PAGE_SIZE = 500;
/** Messages per page of history. */
export const HISTORY_SIZE = 50;

function toDto(row: MessageRow, doneBy: string[]): MessageDto {
  return {
    id: row.id,
    bandId: row.bandId,
    authorId: row.authorId,
    text: row.text,
    createdAt: row.createdAt.toISOString(),
    reminder: row.remindAt && !row.deletedAt ? { remindAt: row.remindAt.toISOString(), doneBy } : null,
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

/** Who ticked each reminder off, oldest tick first. */
async function withDoneBy(rows: MessageRow[]): Promise<MessageDto[]> {
  const ids = rows.filter((row) => row.remindAt).map((row) => row.id);
  const byMessage = new Map<string, string[]>();
  if (ids.length > 0) {
    const ticks = await db
      .select({ messageId: messageReminderDone.messageId, userId: messageReminderDone.userId })
      .from(messageReminderDone)
      .where(inArray(messageReminderDone.messageId, ids))
      .orderBy(asc(messageReminderDone.doneAt), asc(messageReminderDone.userId));
    for (const { messageId, userId } of ticks) byMessage.set(messageId, [...(byMessage.get(messageId) ?? []), userId]);
  }
  return rows.map((row) => toDto(row, byMessage.get(row.id) ?? []));
}

// Every query names the band as well as the message, so an id from another band matches nothing.
const live = (bandId: string, messageId: string) =>
  and(eq(messages.id, messageId), eq(messages.bandId, bandId), isNull(messages.deletedAt));

/** Changes since a time, oldest first, deleted messages included. The bound is inclusive. */
export async function listChanged(bandId: string, since: Date) {
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.bandId, bandId), gte(messages.updatedAt, since)))
    .orderBy(asc(messages.updatedAt), asc(messages.id))
    .limit(PAGE_SIZE + 1);
  return { messages: await withDoneBy(rows.slice(0, PAGE_SIZE)), hasMore: rows.length > PAGE_SIZE };
}

/**
 * One page of history, oldest first, ending just before `beforeId` (or at the newest message).
 * `hasMore` means there are older messages to ask for.
 */
export async function listHistory(bandId: string, beforeId?: string) {
  let older;
  if (beforeId) {
    const [cursor] = await db
      .select({ createdAt: messages.createdAt, id: messages.id })
      .from(messages)
      .where(and(eq(messages.id, beforeId), eq(messages.bandId, bandId)))
      .limit(1);
    if (!cursor) throw notFound('Message');
    older = or(lt(messages.createdAt, cursor.createdAt), and(eq(messages.createdAt, cursor.createdAt), lt(messages.id, cursor.id)));
  }
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.bandId, bandId), isNull(messages.deletedAt), older))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(HISTORY_SIZE + 1);
  const page = rows.slice(0, HISTORY_SIZE).reverse();
  return { messages: await withDoneBy(page), hasMore: rows.length > HISTORY_SIZE };
}

export async function find(bandId: string, messageId: string) {
  const [row] = await db.select().from(messages).where(live(bandId, messageId)).limit(1);
  return row ? (await withDoneBy([row]))[0] : undefined;
}

/** The author of a live message, for deciding who may delete it. */
export async function authorOf(bandId: string, messageId: string) {
  const [row] = await db.select({ authorId: messages.authorId }).from(messages).where(live(bandId, messageId)).limit(1);
  return row?.authorId;
}

/** An id that is already taken is a retry only when the same person sent it in the same band. */
async function retryOf(bandId: string, authorId: string, messageId: string) {
  const message = (await authorOf(bandId, messageId)) === authorId ? await find(bandId, messageId) : undefined;
  if (!message) throw conflict('That id is already in use.');
  return message;
}

export async function insert(bandId: string, authorId: string, input: MessageInput, id?: string) {
  const messageId = id ?? randomUUID();
  try {
    const [row] = await db
      .insert(messages)
      .values({
        id: messageId,
        bandId,
        authorId,
        text: input.text,
        remindAt: input.remindAt ? new Date(input.remindAt) : null,
        // Set here, in whole milliseconds, so the history cursor compares exactly.
        createdAt: new Date(),
      })
      .returning();
    if (!row) throw new Error('The message was not created.');
    return { message: toDto(row, []), created: true };
  } catch (error) {
    if (!id || !uniqueViolation(error)) throw error;
    return { message: await retryOf(bandId, authorId, messageId), created: false };
  }
}

/** Ticks a reminder off for one person, or takes it back. Marks the message changed for other devices. */
export async function setDone(bandId: string, messageId: string, userId: string, done: boolean) {
  const [row] = await db.select({ remindAt: messages.remindAt }).from(messages).where(live(bandId, messageId)).limit(1);
  if (!row) return undefined;
  if (!row.remindAt) throw invalid([{ path: 'done', message: 'This message is not a reminder.' }]);

  const tick = done
    ? db.insert(messageReminderDone).values({ messageId, userId }).onConflictDoNothing()
    : db
        .delete(messageReminderDone)
        .where(and(eq(messageReminderDone.messageId, messageId), eq(messageReminderDone.userId, userId)));
  await db.batch([tick, db.update(messages).set({ updatedAt: new Date() }).where(eq(messages.id, messageId))]);
  return find(bandId, messageId);
}

/** Soft delete. The text is wiped, so a deleted message cannot come back through sync. */
export async function remove(bandId: string, messageId: string) {
  const now = new Date();
  const [row] = await db
    .update(messages)
    .set({ text: '', deletedAt: now, updatedAt: now })
    .where(live(bandId, messageId))
    .returning({ id: messages.id });
  return row;
}
