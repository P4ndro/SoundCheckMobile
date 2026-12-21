import { z } from 'zod';

export const MESSAGE_MAX_LENGTH = 4_000;

export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 6;
export const POLL_OPTION_MAX_LENGTH = 60;

/** A poll turns the message into a question, with the message text as the question itself. */
export const pollInputSchema = z.strictObject({
  options: z.array(z.string().trim().min(1).max(POLL_OPTION_MAX_LENGTH)).min(POLL_MIN_OPTIONS).max(POLL_MAX_OPTIONS),
  /** Whether people may pick more than one answer. */
  multiple: z.boolean().default(false),
});
export type PollInput = z.infer<typeof pollInputSchema>;

export const messageInputSchema = z.strictObject({
  text: z.string().trim().min(1).max(MESSAGE_MAX_LENGTH),
  /** Turns the message into a reminder for the band. */
  remindAt: z.iso.datetime().nullable().default(null),
  /** The message this one answers, if any. It must be in the same band. */
  replyToId: z.uuid().nullable().default(null),
  /** Makes the message a poll. A message is a poll or a reminder, never both. */
  poll: pollInputSchema.nullable().default(null),
});
export type MessageInput = z.infer<typeof messageInputSchema>;

/** Creating accepts an id made on the device, so a retry cannot send the message twice. */
export const createMessageSchema = messageInputSchema.extend({ id: z.uuid().optional() });

/** Ticks a reminder off for the caller, or takes the tick back. Sending the same value twice changes nothing. */
export const reminderDoneSchema = z.strictObject({ done: z.boolean() });

/** Puts the caller's heart on a message, or takes it back. Sending the same value twice changes nothing. */
export const messageHeartSchema = z.strictObject({ on: z.boolean() });

/** The caller's whole answer: the options they pick, or none to take their vote back. */
export const pollVoteSchema = z.strictObject({ optionIds: z.array(z.uuid()).max(POLL_MAX_OPTIONS) });

export type PollDto = {
  multiple: boolean;
  options: { id: string; label: string; /** Ids of the members who picked it, oldest first. */ voters: string[] }[];
};

export type MessageDto = {
  id: string;
  bandId: string;
  authorId: string;
  /** Empty once the message is deleted. */
  text: string;
  /** The message this one answers. May be an older message the device has not loaded. */
  replyToId: string | null;
  /** Position of its latest change in the band's chat. Only the server hands these out. */
  seq: number;
  createdAt: string;
  reminder: { remindAt: string; doneBy: string[] } | null;
  /** Ids of the members who put a heart on it, oldest first. */
  hearts: string[];
  /** Set when the message is a poll. */
  poll: PollDto | null;
  updatedAt: string;
  deletedAt: string | null;
};

/** A page of messages. `cursor` is what to send as `after` next time to continue from here. */
export type MessagesPageDto = {
  messages: MessageDto[];
  /** More messages exist: older ones for a history page, newer changes for a sync page. */
  hasMore: boolean;
  cursor: number;
};
