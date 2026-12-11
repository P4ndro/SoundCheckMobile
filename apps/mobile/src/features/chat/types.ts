export type Attachment =
  | { kind: 'image'; uri: string; width: number; height: number }
  | { kind: 'file'; uri: string; name: string; size: number | null };

export type Reminder = {
  /** ISO timestamp. */
  remindAt: string;
  /** Names of the members who ticked it off. */
  doneBy: string[];
};

export type Message = {
  id: string;
  bandId: string;
  author: string;
  /** ISO timestamp. */
  createdAt: string;
  text: string;
  attachment?: Attachment;
  reminder?: Reminder;
};

/** What the sender provides; the rest is filled in. */
export type MessageInput = Pick<Message, 'text' | 'attachment' | 'reminder'>;
