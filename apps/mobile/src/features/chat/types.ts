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
  /** ISO timestamp. */
  createdAt: string;
  text: string;
  /** Not stored yet: sharing photos and files needs file storage. */
  attachment?: Attachment;
  reminder?: Reminder;
};

/** What the sender provides; the rest is filled in. */
export type MessageInput = { text: string; remindAt?: string | null };
