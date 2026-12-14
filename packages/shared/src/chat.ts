import { z } from 'zod';

export const MESSAGE_MAX_LENGTH = 4_000;

export const messageInputSchema = z.strictObject({
  text: z.string().trim().min(1).max(MESSAGE_MAX_LENGTH),
  /** Turns the message into a reminder for the band. */
  remindAt: z.iso.datetime().nullable().default(null),
});
export type MessageInput = z.infer<typeof messageInputSchema>;

/** Creating accepts an id made on the device, so a retry cannot send the message twice. */
export const createMessageSchema = messageInputSchema.extend({ id: z.uuid().optional() });

/** Ticks a reminder off for the caller, or takes the tick back. Sending the same value twice changes nothing. */
export const reminderDoneSchema = z.strictObject({ done: z.boolean() });

export type MessageDto = {
  id: string;
  bandId: string;
  authorId: string;
  /** Empty once the message is deleted. */
  text: string;
  createdAt: string;
  reminder: { remindAt: string; doneBy: string[] } | null;
  updatedAt: string;
  deletedAt: string | null;
};
