import { randomUUID } from 'node:crypto';

import type { MessageDto, MessageInput, MessagesPageDto, PollDto } from '@soundcheck/shared';
import { and, asc, desc, eq, gt, inArray, isNull, lt, or, sql } from 'drizzle-orm';

import { db } from '@/server/db/client';
import { uniqueViolation } from '@/server/db/errors';
import { bands, messageHearts, messagePolls, messageReminderDone, messages, pollOptions, pollVotes } from '@/server/db/schema';
import { conflict, invalid, notFound } from '@/server/http/errors';

type MessageRow = typeof messages.$inferSelect;

/** Most changed messages one sync response may carry. */
export const PAGE_SIZE = 500;
/** Messages per page of history. */
export const HISTORY_SIZE = 50;

/*
 * How changes are numbered
 *
 * Every change to a message (new, deleted, reminder ticked) takes the next number from its band.
 * Devices ask for "everything after N", so nothing can be missed or seen twice, whatever the clocks say.
 *
 * Each write is ONE statement that bumps the band's counter and writes the message together. The counter
 * update holds a lock on the band's row until the statement commits, so two writes in the same band take
 * turns, and numbers become visible in the order they were handed out. A device that has seen number N
 * has therefore seen everything below N.
 */
const nextSeq = (bandId: string) =>
  sql`next as (update bands set chat_seq = chat_seq + 1 where id = ${bandId}::uuid returning chat_seq)`;

function toDto(row: MessageRow, doneBy: string[], hearts: string[], poll: PollDto | null): MessageDto {
  return {
    id: row.id,
    bandId: row.bandId,
    authorId: row.authorId,
    text: row.text,
    replyToId: row.replyToId,
    seq: row.seq,
    createdAt: row.createdAt.toISOString(),
    reminder: row.remindAt && !row.deletedAt ? { remindAt: row.remindAt.toISOString(), doneBy } : null,
    hearts: row.deletedAt ? [] : hearts,
    poll: row.deletedAt ? null : poll,
    updatedAt: row.updatedAt.toISOString(),
    deletedAt: row.deletedAt?.toISOString() ?? null,
  };
}

/** Who ticked each reminder off and who put a heart on each message, oldest first. */
async function withPeople(rows: MessageRow[]): Promise<MessageDto[]> {
  const reminderIds = rows.filter((row) => row.remindAt).map((row) => row.id);
  const ids = rows.map((row) => row.id);
  const [ticks, hearts, polls, options, votes] = await Promise.all([
    reminderIds.length > 0
      ? db
          .select({ messageId: messageReminderDone.messageId, userId: messageReminderDone.userId })
          .from(messageReminderDone)
          .where(inArray(messageReminderDone.messageId, reminderIds))
          .orderBy(asc(messageReminderDone.doneAt), asc(messageReminderDone.userId))
      : [],
    ids.length > 0
      ? db
          .select({ messageId: messageHearts.messageId, userId: messageHearts.userId })
          .from(messageHearts)
          .where(inArray(messageHearts.messageId, ids))
          .orderBy(asc(messageHearts.createdAt), asc(messageHearts.userId))
      : [],
    ids.length > 0 ? db.select().from(messagePolls).where(inArray(messagePolls.messageId, ids)) : [],
    ids.length > 0
      ? db.select().from(pollOptions).where(inArray(pollOptions.messageId, ids)).orderBy(asc(pollOptions.position))
      : [],
    ids.length > 0
      ? db.select().from(pollVotes).where(inArray(pollVotes.messageId, ids)).orderBy(asc(pollVotes.createdAt), asc(pollVotes.userId))
      : [],
  ]);
  const votersOf = new Map<string, string[]>();
  for (const vote of votes) votersOf.set(vote.optionId, [...(votersOf.get(vote.optionId) ?? []), vote.userId]);
  const pollOf = new Map<string, PollDto>(
    polls.map((poll) => [
      poll.messageId,
      {
        multiple: poll.multiple,
        options: options
          .filter((option) => option.messageId === poll.messageId)
          .map((option) => ({ id: option.id, label: option.label, voters: votersOf.get(option.id) ?? [] })),
      },
    ]),
  );
  const group = (pairs: { messageId: string; userId: string }[]) => {
    const byMessage = new Map<string, string[]>();
    for (const { messageId, userId } of pairs) byMessage.set(messageId, [...(byMessage.get(messageId) ?? []), userId]);
    return byMessage;
  };
  const doneBy = group(ticks);
  const heartedBy = group(hearts);
  return rows.map((row) => toDto(row, doneBy.get(row.id) ?? [], heartedBy.get(row.id) ?? [], pollOf.get(row.id) ?? null));
}

// Every query names the band as well as the message, so an id from another band matches nothing.
const live = (bandId: string, messageId: string) =>
  and(eq(messages.id, messageId), eq(messages.bandId, bandId), isNull(messages.deletedAt));

async function headSeq(bandId: string) {
  const [row] = await db.select({ seq: bands.chatSeq }).from(bands).where(eq(bands.id, bandId)).limit(1);
  return row?.seq ?? 0;
}

/** Everything that changed after `after`, oldest change first, deleted messages included. */
export async function listChanged(bandId: string, after: number): Promise<MessagesPageDto> {
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.bandId, bandId), gt(messages.seq, after)))
    .orderBy(asc(messages.seq))
    .limit(PAGE_SIZE + 1);
  const page = rows.slice(0, PAGE_SIZE);
  return { messages: await withPeople(page), hasMore: rows.length > PAGE_SIZE, cursor: page.at(-1)?.seq ?? after };
}

/**
 * One page of history, oldest first, ending just before `beforeId` (or at the newest message).
 * `hasMore` means there are older messages. `cursor` is where to start syncing from afterwards: it is read
 * before the messages, so a message that arrives in between shows up twice (harmless) instead of never.
 */
export async function listHistory(bandId: string, beforeId?: string): Promise<MessagesPageDto> {
  const cursor = await headSeq(bandId);
  let older;
  if (beforeId) {
    const [anchor] = await db
      .select({ createdAt: messages.createdAt, id: messages.id })
      .from(messages)
      .where(and(eq(messages.id, beforeId), eq(messages.bandId, bandId)))
      .limit(1);
    if (!anchor) throw notFound('Message');
    older = or(lt(messages.createdAt, anchor.createdAt), and(eq(messages.createdAt, anchor.createdAt), lt(messages.id, anchor.id)));
  }
  const rows = await db
    .select()
    .from(messages)
    .where(and(eq(messages.bandId, bandId), isNull(messages.deletedAt), older))
    .orderBy(desc(messages.createdAt), desc(messages.id))
    .limit(HISTORY_SIZE + 1);
  const page = rows.slice(0, HISTORY_SIZE).reverse();
  return { messages: await withPeople(page), hasMore: rows.length > HISTORY_SIZE, cursor };
}

export async function find(bandId: string, messageId: string) {
  const [row] = await db.select().from(messages).where(live(bandId, messageId)).limit(1);
  return row ? (await withPeople([row]))[0] : undefined;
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

/** A reply may only point at a message of the same band, so one band can never reach into another's. */
async function requireReplyTarget(bandId: string, replyToId: string) {
  const [row] = await db
    .select({ id: messages.id })
    .from(messages)
    .where(and(eq(messages.id, replyToId), eq(messages.bandId, bandId)))
    .limit(1);
  if (!row) throw invalid([{ path: 'replyToId', message: 'The message you are replying to was not found.' }]);
}

export async function insert(bandId: string, authorId: string, input: MessageInput, id?: string) {
  const messageId = id ?? randomUUID();
  if (input.replyToId) await requireReplyTarget(bandId, input.replyToId);
  // Set here, in whole milliseconds, so the history cursor compares exactly.
  const now = new Date().toISOString();
  try {
    // One statement: the number, the message and its poll are written together or not at all.
    const poll = input.poll
      ? sql`,
        poll as (insert into message_polls (message_id, multiple) values (${messageId}::uuid, ${input.poll.multiple})),
        options as (
          insert into poll_options (message_id, position, label)
          values ${sql.join(
            input.poll.options.map((label, position) => sql`(${messageId}::uuid, ${position}, ${label})`),
            sql`, `,
          )}
        )`
      : sql``;
    await db.execute(sql`
      with ${nextSeq(bandId)},
      message as (
        insert into messages (id, band_id, author_id, text, remind_at, reply_to_id, created_at, updated_at, seq)
        select ${messageId}::uuid, ${bandId}::uuid, ${authorId}::uuid, ${input.text}, ${input.remindAt}::timestamptz,
               ${input.replyToId}::uuid, ${now}::timestamptz, ${now}::timestamptz, chat_seq
        from next
      )${poll}
      select 1
    `);
  } catch (error) {
    if (!id || !uniqueViolation(error)) throw error;
    return { message: await retryOf(bandId, authorId, messageId), created: false };
  }
  const message = await find(bandId, messageId);
  if (!message) throw new Error('The message was not created.');
  return { message, created: true };
}

/** Ticks a reminder off for one person, or takes it back, and numbers the change so other devices see it. */
export async function setDone(bandId: string, messageId: string, userId: string, done: boolean) {
  const [row] = await db.select({ remindAt: messages.remindAt }).from(messages).where(live(bandId, messageId)).limit(1);
  if (!row) return undefined;
  if (!row.remindAt) throw invalid([{ path: 'done', message: 'This message is not a reminder.' }]);

  const tick = done
    ? sql`tick as (insert into message_reminder_done (message_id, user_id) values (${messageId}::uuid, ${userId}::uuid) on conflict do nothing)`
    : sql`tick as (delete from message_reminder_done where message_id = ${messageId}::uuid and user_id = ${userId}::uuid)`;
  await db.execute(sql`
    with ${nextSeq(bandId)}, ${tick}
    update messages set seq = (select chat_seq from next), updated_at = now()
    where id = ${messageId}::uuid and band_id = ${bandId}::uuid and deleted_at is null
  `);
  return find(bandId, messageId);
}

/** Puts the caller's heart on a live message, or takes it back, and numbers the change so other devices see it. */
export async function setHeart(bandId: string, messageId: string, userId: string, on: boolean) {
  const [row] = await db.select({ id: messages.id }).from(messages).where(live(bandId, messageId)).limit(1);
  if (!row) return undefined;

  const heart = on
    ? sql`heart as (insert into message_hearts (message_id, user_id) values (${messageId}::uuid, ${userId}::uuid) on conflict do nothing)`
    : sql`heart as (delete from message_hearts where message_id = ${messageId}::uuid and user_id = ${userId}::uuid)`;
  await db.execute(sql`
    with ${nextSeq(bandId)}, ${heart}
    update messages set seq = (select chat_seq from next), updated_at = now()
    where id = ${messageId}::uuid and band_id = ${bandId}::uuid and deleted_at is null
  `);
  return find(bandId, messageId);
}

/**
 * Replaces the caller's answer to a poll with exactly `optionIds`, and numbers the change so other devices see it.
 * Votes are only ever added or removed for the caller, so people cannot affect each other's answers.
 */
export async function setVotes(bandId: string, messageId: string, userId: string, optionIds: string[]) {
  const [row] = await db.select({ id: messages.id }).from(messages).where(live(bandId, messageId)).limit(1);
  if (!row) return undefined;
  const [poll] = await db.select().from(messagePolls).where(eq(messagePolls.messageId, messageId)).limit(1);
  if (!poll) throw invalid([{ path: 'optionIds', message: 'This message is not a poll.' }]);

  const options = await db.select({ id: pollOptions.id }).from(pollOptions).where(eq(pollOptions.messageId, messageId));
  const valid = new Set(options.map((option) => option.id));
  const picked = [...new Set(optionIds)];
  if (!picked.every((id) => valid.has(id))) throw invalid([{ path: 'optionIds', message: 'Pick from the options of this poll.' }]);
  if (!poll.multiple && picked.length > 1) throw invalid([{ path: 'optionIds', message: 'This poll takes one answer.' }]);

  const keep = picked.length > 0 ? sql`and option_id not in (${sql.join(picked.map((id) => sql`${id}::uuid`), sql`, `)})` : sql``;
  const add =
    picked.length > 0
      ? sql`, added as (
          insert into poll_votes (option_id, message_id, user_id)
          values ${sql.join(picked.map((id) => sql`(${id}::uuid, ${messageId}::uuid, ${userId}::uuid)`), sql`, `)}
          on conflict do nothing
        )`
      : sql``;
  await db.execute(sql`
    with ${nextSeq(bandId)},
    removed as (delete from poll_votes where message_id = ${messageId}::uuid and user_id = ${userId}::uuid ${keep})${add}
    update messages set seq = (select chat_seq from next), updated_at = now()
    where id = ${messageId}::uuid and band_id = ${bandId}::uuid and deleted_at is null
  `);
  return find(bandId, messageId);
}

/** Soft delete. The text is wiped, so a deleted message cannot come back through sync. */
export async function remove(bandId: string, messageId: string) {
  const result = await db.execute(sql`
    with ${nextSeq(bandId)}
    update messages set text = '', deleted_at = now(), updated_at = now(), seq = (select chat_seq from next)
    where id = ${messageId}::uuid and band_id = ${bandId}::uuid and deleted_at is null
    returning id
  `);
  return result.rows[0];
}
