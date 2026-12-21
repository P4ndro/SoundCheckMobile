import type { PollDto, PollInput } from '@soundcheck/shared';

export type Attachment =
  | { kind: 'image'; uri: string; width: number; height: number }
  | { kind: 'file'; uri: string; name: string; size: number | null };

export type Reminder = {
  /** ISO timestamp. */
  remindAt: string;
  /** Ids of the members who ticked it off. */
  doneBy: string[];
};

export type Message = {
  id: string;
  bandId: string;
  authorId: string;
  /** The author's name, for display. */
  author: string;
  /** The author's picture, or null for initials. */
  authorAvatar: string | null;
  /** ISO timestamp. */
  createdAt: string;
  text: string;
  /** The message this one answers. It may be older than what is loaded. */
  replyToId: string | null;
  /** Not stored yet: sharing photos and files needs file storage. */
  attachment?: Attachment;
  reminder?: Reminder;
  /** Set when the message is a poll. The text is the question. */
  poll?: PollDto;
  /** Ids of the members who put a heart on it. */
  hearts: string[];
  /** `sending` while it travels, `failed` when it did not arrive and waits for a resend. Others' messages are `sent`. */
  status: 'sent' | 'sending' | 'failed';
};

/** What the sender provides; the rest is filled in. */
export type MessageInput = { text: string; remindAt?: string | null; replyToId?: string | null; poll?: PollInput | null };
