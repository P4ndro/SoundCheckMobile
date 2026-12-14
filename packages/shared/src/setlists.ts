import { z } from 'zod';

const songIds = z
  .array(z.uuid())
  .max(200)
  .refine((ids) => new Set(ids).size === ids.length, 'A song can be in a setlist only once.');

export const setlistInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(40),
  pinned: z.boolean(),
});
export type SetlistInput = z.infer<typeof setlistInputSchema>;

/** Creating accepts an id made on the device, and the songs to start with. */
export const createSetlistSchema = setlistInputSchema.extend({
  id: z.uuid().optional(),
  songIds: songIds.default([]),
});

/** The whole ordered list, which replaces the old one. Sending the same list twice changes nothing. */
export const setlistSongsSchema = z.strictObject({ songIds });

export type SetlistDto = SetlistInput & {
  id: string;
  bandId: string;
  /** In playing order. */
  songIds: string[];
  updatedAt: string;
  deletedAt: string | null;
};
